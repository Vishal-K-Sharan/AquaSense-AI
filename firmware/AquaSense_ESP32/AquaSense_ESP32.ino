/*
  AquaSense AI - ESP32 sensor telemetry starter
  Board: ESP32 DevKit (default pin map below)
  Sensors: capacitive soil-moisture sensor (analog), DHT11
  Cloud: ThingSpeak

  ThingSpeak field mapping:
    field1 = soil moisture percentage
    field2 = air temperature in Celsius
    field3 = relative humidity percentage
    field4 = raw soil ADC reading (useful for calibration)

  IMPORTANT:
  - This starter sends sensor readings only. It does NOT energize a pump.
  - The web prototype's pump switch is a simulation, not a physical control.
  - Add a properly isolated driver/relay, fuse, enclosure and a reviewed
    safety design before controlling any real pump. Never drive a pump directly
    from an ESP32 GPIO pin.
*/

#include <WiFi.h>
#include <ThingSpeak.h>
#include "DHT.h"

// ---- Fill in your own credentials ----
#include "secrets.h"

// ---- ESP32 pin assignments ----
#define SOIL_PIN 34
#define DHT_PIN  4
#define DHT_TYPE DHT11

// Calibrate these using your own sensor and soil sample.
// Typical capacitive sensor ADC: dry soil often has a higher raw reading,
// wet soil a lower raw reading, but verify the direction for your module.
const int SOIL_RAW_DRY = 3200;
const int SOIL_RAW_WET = 1400;

// ThingSpeak free channels generally need an interval of at least 15 seconds.
const unsigned long UPLOAD_INTERVAL_MS = 20000;

WiFiClient client;
DHT dht(DHT_PIN, DHT_TYPE);
unsigned long lastUpload = 0;

int soilPercentFromRaw(int raw) {
  // For the common capacitive sensor polarity: high raw=dry, low raw=wet.
  // constrain() keeps the output in 0..100 even outside calibration points.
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
  analogReadResolution(12); // ESP32 ADC range 0..4095
  dht.begin();
  ThingSpeak.begin(client);
  connectWiFi();
  Serial.println("AquaSense AI sensor node ready.");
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
  if (response != 200) {
    Serial.println("Upload failed. Check channel ID, write key and network.");
  }
}
