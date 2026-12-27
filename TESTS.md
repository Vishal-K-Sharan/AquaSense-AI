# AquaSense AI — application QA record

**Scope**: the production Vite build running on the actual local Express server in headless Chromium and the standalone offline HTML. The test environment uses Node 24 and Python Playwright. No real ThingSpeak channel or OpenWeather key was configured. A separate loopback Express fixture server replaces only upstream provider fetches, so the production provider adapters, API endpoint, UI, and decision logic still run. Browser-only fault injection is also used for malformed dashboard payloads and time control. No physical sensor or pump was actuated.

## Results

The complete suite passed in the working directory and again after extracting the source into a fresh directory and running npm ci. The clean-run log is included as QA-LOG.txt. The observed sensor timeout returned to the UI after 7.8 seconds (7-second provider deadline plus local browser response/polling overhead). npm emitted nonfatal environment/install-script notices; the production build and tests succeeded.

| Suite | Coverage | Result |
|---|---|---|
| Clean installation and production build | Fresh archive extraction, npm ci, Vite compilation, offline single-file generation, Express boot | PASS |
| Node automated tests | 18 previous + 12 regression tests, including all 101 whole-number rain probabilities, exact decision limits, input ranges, timestamps, schema, history and demo updates | 30/30 PASS |
| Browser regression | Five scenarios, controls, settings, chart selectors/table, locale, live setup, automatic refresh and recovery | PASS |
| Offline and integration | Direct file URL, pause/resume, controls, real local Express with success and incomplete forecast fixtures | PASS |
| Control and client fault tests | Both settings and connection entry points, save/reset/cancel/Escape, input validation, threshold equality, language persistence, auto/manual/start/stop, disabled start, chart details, client timeout, corrupt JSON/shapes, HTTP 503 and late-response isolation | PASS |
| Freshness transitions | Starting with valid data, automatic telemetry expiry after 120 s, weather expiry after 90 min, first forecast expiry, clock changes, valid refresh and manual stop/recovery | PASS |
| Provider fault matrix | 29 browser-to-Express cases (27 failures, two valid boundary/zero cases). Simulated 401, 403, 404, 429, 500, network rejection, actual seven-second timeout, malformed JSON, empty/missing/invalid/stale/future sensor and weather data, invalid forecast timing and wrong city | 29/29 PASS |
| Responsive geometry | 8 viewport widths (320, 360, 390, 430, 768, 1024, 1280, 1440 px), three languages and all five demo scenarios | 120/120 PASS |
| Live setup/failure layout | 4 widths × 3 languages | 12/12 PASS |
| Interaction targets | Visible buttons/selects at least 44 CSS px high, settings dialogs fit in every tested viewport/language | PASS |
| Offline visual assets | Embedded WebP and zero external HTTP requests | PASS |
| Exposure checks | No fixture keys in dashboard response, cache-control no-store, /.env and POST /api/pump return 404 | PASS |

## Reproduced defects and repairs

| Finding | Correction and regression evidence |
|---|---|
| OpenWeather 0.57 × 100 became 56.99999999999999, incorrectly passing a configured 57% rain limit | Shift decimal point without the multiplication artifact. Exactly 57% now blocks irrigation. Tested every whole-number probability and equality in the actual UI. |
| Null final sensor row threw an exception, showed unavailable and lost all previous history | Treat malformed row as invalid, retain verified earlier rows, never use older values for advice. |
| Future-dated row could make it into history even when advice was paused | Filter history by validity and allowed clock skew; reject invalid calendar dates, future dates beyond tolerance, and out-of-order feed timestamps. |
| Corrupt API history (e.g. [null]) caused the React dashboard to disappear | Validate the dashboard response at the frontend boundary, sanitize rows, city, conditions and errors; show invalid/no-data states without crashing. |
| Browser wall-clock changes could allow expired irrigation advice to reappear | Track monotonic elapsed time and a nondecreasing estimate until valid server reanchor. Assert that time corrections alone cannot restart simulation. |
| Stored fractional thresholds passed validation even though the settings require whole percentages | Apply identical 1–100 integer and name constraints in storage validation, rule engine and form. |
| Display rounding could mark normal temperatures using an unexpected less-than prefix; near a threshold rounding could appear contradictory | Normal two-decimal formatting; less-than display only when rounding would obscure a below-limit value. |
| Duplicate timestamps could shade the entire trend despite no elapsed time | Hide the area fill when no time span exists, deduplicate tick labels, retain every valid row in the accessible table. |
| Corrupt upstream JSON looked like a general connection failure; failed refresh had no last-check time | Distinguish malformed JSON from transport failure, preserve current weather on forecast-only failure and record the latest failed check. |
| Request/clock edge cases | Explicit abort deadline, only one update in flight, cleanup on mode changes and bounded demo timeline after a clock correction. |

## Reproduce

From AquaSense after installing Node.js 24 and Python:

    npm ci
    python -m pip install playwright
    python -m playwright install chromium
    python tests/run_qa.py

The runner builds the project, executes Node tests, starts the real local backend with blank credentials, runs all five browser suites, then stops its service. Ports 3000, 3101 and 3102 must be free. CHROME can identify an installed Chromium executable. The tests intentionally prevent fixture requests from reaching external providers. See the supplied QA log for the observed run.

## Remaining limitations

No live third-party API success, firmware compilation, physical ESP sensor calibration, pump operation, public deployment, real-device/touch hardware testing, native-speaker review, full contrast or assistive technology audit was performed. Fixture values and timing are controlled. The thresholds are illustrative and the simulator is browser state only. These tests cover representative normal and adverse paths; they cannot establish agricultural performance or rule out every possible future defect.
