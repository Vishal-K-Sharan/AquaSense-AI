# AquaSense AI — Quick wiring reference

Use one controller board at a time. Disconnect USB power before changing wiring.

## ESP32 DevKit (matches `AquaSense_ESP32.ino`)

| Component | Pin / wire | ESP32 connection |
|---|---|---|
| Capacitive soil sensor | VCC | 3V3 |
| Capacitive soil sensor | GND | GND |
| Capacitive soil sensor | AO | GPIO 34 |
| DHT11 module | VCC | 3V3 (or module-rated supply) |
| DHT11 module | DATA | GPIO 4 |
| DHT11 module | GND | GND |

Use an analog sensor output that stays within the ESP32 ADC input range. Do not connect a 5 V analog output directly to an ESP32 pin. A bare DHT11 sensor may need a pull-up resistor on DATA; many breakout modules already include one.

## NodeMCU ESP8266 (matches `AquaSense_ESP8266.ino`)

| Component | Pin / wire | NodeMCU connection |
|---|---|---|
| Capacitive soil sensor | VCC | 3V3 |
| Capacitive soil sensor | GND | GND |
| Capacitive soil sensor | AO | A0 (verify your board's input range) |
| DHT11 module | VCC | 3V3 (or module-rated supply) |
| DHT11 module | DATA | D2 / GPIO 4 |
| DHT11 module | GND | GND |

Important: ESP8266 bare-chip ADC input is lower-voltage than some NodeMCU development-board A0 inputs. Check the exact board schematic/specification and scale the sensor output if necessary. Never assume A0 accepts 3.3 V.

## Pump / relay demonstration

The included firmware intentionally does not switch a physical pump. For a real low-voltage pump demo, have the relay/MOSFET driver, separate pump supply, current rating, flyback protection (where applicable), isolation, fuse, enclosure and emergency-stop arrangement reviewed by a qualified instructor before powering it. Never power a pump from a microcontroller GPIO or its 3.3 V pin. The browser prototype's pump controls are UI-only simulations.

## Calibration

1. Record the raw ADC reading with the probe in representative dry soil.
2. Record the raw ADC reading in thoroughly wet soil.
3. Put those values into `SOIL_RAW_DRY` and `SOIL_RAW_WET` in the matching sketch.
4. Compare percentage readings against a reliable reference and repeat at the actual sensor depth.
5. Adjust the dashboard's example decision thresholds only after crop/soil testing.
