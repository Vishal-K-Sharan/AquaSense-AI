# AquaSense AI | Software requirements audit

Compared the supplied 13-slide pitch deck, project report and original HTML and firmware with the prior React package. The report’s functional requirements, demonstration plan and methodology govern the prototype. This revision retains the rule, field mapping, sensor sketches and documented scenario inputs.

## Traceability

| Source | Finding and implementation | Evidence |
|---|---|---|
| Slides 1–2 and 13 | Cover, team and closing slide. No application behavior specified. | Document review |
| Slides 3–8, 10 and report chapters 1–2 | The Kolar grower needs a decision at a glance. Advice, reasons, field metrics, forecast and field alerts appear together. Tomato, loam and Kolar are examples. Removed automatic inheritance of demo profile labels and limits in Live. | Profile isolation browser test |
| Slide 9, slide 11 ideas 1–5, FR-01 | Soil, local DHT temperature and humidity stay separate from city measurements. Low moisture and likely rain produce visible alerts. Sensor failure in Demo now identifies the simulation. | Three exact scenario inputs and mocked live cards checked |
| FR-02 and section 6.1 | Chart and table support moisture, temperature and humidity. Added 6.5-second changes, pause and resume. Valid history survives an incomplete final row. Optional ADC field 4 appears when supplied. | Offline timer, live rows and sensor selector tests |
| FR-03, sections 5.1–5.2, Appendix B | ThingSpeak server adapter uses up to 60 rows instead of the original 18. Fields 1–3 must come from the latest row. No fallback to an older decision. Added permission, quota and lookup diagnostics. | T-06 simulated through local Express and fixture feeds |
| FR-04 and section 5.3 | Replaced the fixed weather symbol with provider conditions and description. Wind converts to km/h. First precipitation probability drives the rule. Up to four forecast slots are displayed. Missing forecast preserves valid current observations but pauses advice. | T-07 simulated through local Express with complete and incomplete forecasts |
| FR-05 and section 5.4 | Both moisture and forecast must be strictly below the illustrative 35% and 55% limits. Thresholds remain configurable. Equality, unavailable sources and stale readings tested. | Rule tests and browser states |
| FR-06, section 5.5 and Appendix C | Restored a double-click offline application. Pause then select Dry soil, After rainfall or Healthy field to hold Table 5.2 values. Added dry with likely rain and sensor failure demonstrations. | T-01 through T-04 |
| FR-07, slide 9 and slide 11 idea 7 | Automatic follows valid advice. Manual supports Start and Stop. Pressing the active mode again previously cleared the manual state. Fixed that behavior. Missing inputs still stop simulation. | T-05 and reselect test |
| Sections 2.6, 6.1 and 8 | Closing settings retained edits in the previous form. Close or Escape now discards them. Added Connections and last check time. Keys stay in server environment variables instead of a browser credential form. Live starts the connection and Refresh rechecks the dashboard with server caching. | Cancel, save, reset, refresh, outage and recovery checks |
| Slide 12, FR-08, sections 6.2–6.4 | ESP32 and ESP8266 sketches include 20-second telemetry, invalid DHT skip, calibration and ADC. Credentials use local secrets.h templates. No physical board was connected. | Source review only. T-08 through T-10 pending |
| Slide 11 ideas 6 and 8, FR-09, Appendix A | Relay, pump driver and enclosure need supervised physical design. Pump state is confined to the browser. There is no command endpoint. | Excluded from actuation by project scope |

## Placeholder inventory and remaining validation

- Demo field measurements, current weather, forecast, history and timestamps are synthetic. The demonstration controls cannot mix those values with Live. The time series fluctuates around fixed scene values for presentation only.
- Live reads configured providers. Missing credentials produce a setup message. Crop and soil names are supplied by the operator. No crop database, measured water savings, trained predictor or guaranteed watering outcome is claimed.
- Example configuration and firmware templates intentionally omit real credentials. Kolar,IN is a location default that must match the actual test site. The two moisture and rain limits require field calibration.
- The deck mentions design tools and a mobile app. The responsive browser application delivers the software workflow. Native app packaging, farmer surveys, field validation and physical fabrication are outside this revision.
- See TESTS.md for which checks used local services and simulated responses. Use README.md for installation, provider setup, deployment and the presentation sequence.

## QA revision

The application underwent a broader production build, browser control, provider fault and freshness test pass. Repaired issues and reproducible test instructions are in TESTS.md. Threshold conversion and validation, malformed API handling, history filtering, timeout/refresh cleanup and clock-safe expiry were strengthened. The firmware and physical integration boundary remain unchanged.
