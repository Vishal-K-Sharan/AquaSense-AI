/*
  AquaSense AI - ESP8266 sensor telemetry starter
  Board: NodeMCU ESP8266
  Sensors: capacitive soil-moisture sensor (analog), DHT11
  Cloud: ThingSpeak

  ThingSpeak field mapping:
    field1 = soil moisture percentage
    field2 = air temperature in Celsius
    field3 = relative humidity percentage
    field4 = raw soil ADC reading

  IMPORTANT: telemetry only. This sketch does not operate a pump.
  Do not connect a pump directly to a GPIO. Real pump control requires a
  separately engineered, isolated and protected relay/driver and fail-safe.
*/

#include <ESP8266WiFi.h>
#include <ThingSpeak.h>
#include "DHT.h"

#include "secrets.h"

// NodeMCU labels: D5 = GPIO14, D2 = GPIO4. A0 is the analog input.
#define SOIL_PIN A0
#define DHT_PIN  D2
#define DHT_TYPE DHT11

// Calibrate these from your specific sensor. ESP8266 A0 range is board-dependent;
// many NodeMCU boards accept 0..3.3V and expose a 10-bit 0..1023 ADC reading.
const int SOIL_RAW_DRY = 820;
const int SOIL_RAW_WET = 420;
const unsigned long UPLOAD_INTERVAL_MS = 20000;

WiFiClient client;
DHT dht(DHT_PIN, DHT_TYPE);
unsigned long lastUpload = 0;

int soilPercentFromRaw(int raw) {
  long pct = map(raw, SOIL_RAW_DRY, SOIL_RAW_WET, 0, 100);
  return (int)constrain(pct, 0, 100);
}

void connectWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting to Wi-Fi");
  unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < 20000) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("Connected. IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("Wi-Fi not connected; will retry later.");
  }
}

void setup() {
  Serial.begin(115200);
  delay(500);
  dht.begin();
  ThingSpeak.begin(client);
  connectWiFi();
  Serial.println("AquaSense AI ESP8266 sensor node ready.");
}

void loop() {
  if (millis() - lastUpload < UPLOAD_INTERVAL_MS) {
    delay(100);
    return;
  }
  lastUpload = millis();
  connectWiFi();
  if (WiFi.status() != WL_CONNECTED) return;

  int rawSoil = analogRead(SOIL_PIN);
  int soilPct = soilPercentFromRaw(rawSoil);
  float humidity = dht.readHumidity();
  float temperature = dht.readTemperature();
  if (isnan(humidity) || isnan(temperature)) {
    Serial.println("DHT11 read failed; skipping this upload.");
    return;
  }

  ThingSpeak.setField(1, soilPct);
  ThingSpeak.setField(2, temperature);
  ThingSpeak.setField(3, humidity);
  ThingSpeak.setField(4, rawSoil);
  int response = ThingSpeak.writeFields(THINGSPEAK_CHANNEL_ID,
                                       THINGSPEAK_WRITE_API_KEY);

  Serial.printf("Soil: %d%% (raw %d) | Temp: %.1f C | Humidity: %.1f%% | ThingSpeak: %d\n",
                soilPct, rawSoil, temperature, humidity, response);
  if (response != 200) Serial.println("Upload failed; check channel, key and network.");
}
