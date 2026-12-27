# AquaSense AI | IDT student prototype

A Kolar tomato grower can compare root-zone moisture with the next forecast before following a routine watering schedule. The transparent rule is the entire decision engine. There is no trained model, measured water saving or real pump control.

## Open the classroom demonstration

Extract the ZIP and double-click offline/index.html. No installation or network connection is needed for that file. It contains only the simulation. For a fixed presentation, click Pause demo and then select a scenario. Resume demo adds readings every 6.5 seconds. The Live button in this file explains how to start the full server version.

## Dashboard design

The recommendation and simulated pump state have priority on desktop. Phones use a stacked layout with two sensor cards per row, a full-width recommendation, and larger touch controls. Every field value retains its source and timestamp. Soil moisture and forecast cards include a gauge with the configured illustrative threshold indicated. Live connections, error states, language selection, settings, alerts, trend charts and the expanded readings table retain the existing functionality.

The farm photograph is AI-generated decorative imagery. It is not a photo of the actual test site or a live sensor feed. The compressed local WebP is embedded in the offline demo; there is no image service dependency.

## Run locally

Use Node.js 24 with npm. Unzip the archive, open a terminal in AquaSense (where package.json lives) and run

    npm ci
    npm run build
    npm start

Visit http://localhost:3000 in a recent browser. Internet access is needed for package installation and live providers. Once built, Demo runs from this server without API keys or external assets. Opening the root source index.html directly won't start the application. Stop the server with Ctrl+C. For development keep the server running on port 3000 and run npm run dev in a second terminal. Vite proxies /api to that port.

## Two-minute presentation

1. Start in Demo, select English, हिन्दी or ಕನ್ನಡ. Open the sliders, choose Reset then Save for documented defaults. The crop and soil are editable labels for separate locally stored Demo and Live profiles. Changing a name does not invent new agronomic limits.
2. Dry soil shows 22% moisture and 8% rain. Automatic simulation runs. Compare the field's 34°C with the separate simulated weather value. Select a different sensor history and expand the table.
3. After rainfall (72%, 78%) stops the simulation. Healthy field (54%, 12%) shows why sufficient soil moisture alone is enough to wait.
4. Dry + rain likely (22%, 75%) shows the rain override. In Manual, Start and Stop change only browser state. Sensor failure pauses guidance and disables starting. Switching scenarios clears manual start. Automatic follows the rule again when inputs recover.
5. Select Live. Without setup each missing provider says Setup required. No simulated values fill the gap. Return to Demo at any time.

All Demo values, time series, timestamps and forecasts are illustrative simulations. Live timestamps use the viewer's local time zone. Use a device set to field time for the presentation. The chart uses actual intervals between accepted samples. A line can bridge gaps, so check the timestamped table. The dashed horizontal line marks the soil limit.

## API configuration

Copy .env.example to .env in this directory (Windows PowerShell command below, or use cp .env.example .env on macOS/Linux).

    Copy-Item .env.example .env

| Variable | Set on server |
|---|---|
| THINGSPEAK_CHANNEL_ID | Numeric ID of your field's channel |
| THINGSPEAK_READ_KEY | Read key for a private channel. Leave empty for public access |
| OPENWEATHER_KEY | Activated key with current weather and 5 day / 3 hour forecast access |
| WEATHER_CITY | City and country code, initially Kolar,IN. Confirm that the returned city corresponds to your sensor location |
| PORT | Optional HTTP port, default 3000 |

Create a ThingSpeak channel with field1 moisture %, field2 DHT11 °C, field3 relative humidity %, field4 optional raw ADC shown in the expanded history table. Upload all first three fields in the same entry. Use only your authorized channel. Get the OpenWeather key from your account's API keys section. Restart the Node process after edits. Never put secrets in React, VITE_ variables, screenshots, version control or provider URLs in logs.

Open Connections under Field alerts to review the environment variables. Choose Live and compare the displayed city, latest time, values and first forecast with both provider accounts. GET /api/dashboard returns normalized field, weather and server time. No key or command is accepted from the browser. ThingSpeak feeds.json requests 60 rows. OpenWeather /data/2.5/weather and /data/2.5/forecast use metric units. Wind converts m/s to km/h. The first returned 3-hour forecast probability drives the rule, with up to four slots displayed. It does not represent confirmed rainfall. Current weather is context, never a substitute for sensors.

The client polls every 30 seconds in Live and offers manual refresh. Server cache per process is 15 seconds for telemetry and up to 5 minutes for weather, shortened at forecast expiry. Refresh respects cache. Provider timeout is 7 seconds, client timeout 11 seconds. Setup required means missing settings. Unavailable means a transport, timeout or HTTP failure. Authorization, rate limits and lookup errors have separate messages. Invalid reading means malformed JSON, missing or invalid required readings, inconsistent field order or timestamps. Nondecreasing browser freshness estimates prevent a changed local wall clock from silently reactivating stale advice; a successful server response reanchors time. Out of date means check upload cadence, clocks and provider update time.

## Decision and limitations

Irrigate only if soil < 35% AND forecast probability < 55%. Equality blocks. Both thresholds are examples. Until a Live profile is saved, crop and soil names are blank and the labelled example limits apply. Settings accepts 1–100% whole values for the current crop/soil. Calibrate with local expertise, rooting depth, growth stage and soil texture. Temperature and humidity must be available but do not change the thresholds. Review field conditions before acting.

A required source failure, invalid latest reading, missing probability, expired first forecast or stale input pauses advice and stops simulation. Prototype limits are 120 seconds for telemetry, 90 minutes for current weather and 30 seconds of future clock tolerance. Field temperature is restricted to 0–50°C for this DHT11 setup, percentages to 0–100. History may show older valid readings while paused. No plausibility check can detect every miscalibrated probe. The farmer retains the decision.

## Optional sensor node

Use one matching sketch folder. Copy secrets.example.h beside that sketch as secrets.h and fill in Wi-Fi, channel ID and the device-only ThingSpeak write key locally. Keep this separate from the web read key. Install the target board support, MathWorks ThingSpeak, Adafruit DHT sensor library and Adafruit Unified Sensor in Arduino IDE. Consult WIRING_GUIDE.md and an instructor before assembly. Check ADC range and calibrate SOIL_RAW_DRY and SOIL_RAW_WET. Sketches attempt telemetry every 20 seconds and skip failed DHT reads. Inspect the serial monitor at 115200 and verify channel data under supervision. The inherited WiFiClient sketches do not enforce TLS. Review secure transport before deploying credentials beyond a controlled lab. No relay endpoint, GPIO actuation or hardware verification is included.

## Deploy

Use a Node web service with outbound HTTPS access to api.thingspeak.com and api.openweathermap.org. Set the project root to AquaSense, Node 24, build command npm ci && npm run build and start command npm start. Set the variables above in the host secret manager and let it supply PORT. Enable HTTPS and check / and /api/dashboard. Serve the built app and API together. Static hosting alone cannot provide the backend. The endpoint is read-only but unauthenticated. Anyone reaching it can view field readings. Restrict private deployments behind access control and rate limits before sharing. Do not publish .env or secrets.h.

## Directory guide

    AquaSense/
      offline/index.html, offline.js              standalone classroom demo and builder
      AUDIT.md                                    requirements review and changes
      index.html, main.jsx, style.css              Responsive React dashboard
      assets/field.webp                           AI-generated decorative farm photograph
      language.js, demo.js                         translations and isolated fixtures
      rules.js                                     decision, validation and freshness
      server.js, providers.js                      Express API, provider adapters and cache
      package.json, package-lock.json, vite.config.js
      .env.example, .gitignore
      tests/rules.test.js, tests/browser.py
      tests/integration.py, tests/provider-fixture.js, tests/layout.py
      tests/regression.test.js, tests/controls.py, tests/faults.py
      tests/fault-provider.js, tests/run_qa.py
      firmware/AquaSense_ESP32/                    sketch and secrets template
      firmware/AquaSense_ESP8266/                  sketch and secrets template
      WIRING_GUIDE.md, README.md, TESTS.md

## Verification

Run npm test. For optional UI tests start the built app on port 3000 without provider variables. In another terminal with Python and Playwright run

    python -m pip install playwright
    python -m playwright install chromium
    python tests/browser.py
    python tests/integration.py
    python tests/layout.py
    python tests/controls.py
    python tests/faults.py

To run the complete QA suite in one command, stop any running local app first, then run `python tests/run_qa.py`. This starts the production backend itself with blank credentials and mocks all upstream provider traffic in integration tests. Ports 3000, 3101 and 3102 must be free. See TESTS.md for evidence and limitations.

CHROME may point to an existing Chromium executable. See TESTS.md for scope and unverified work.
