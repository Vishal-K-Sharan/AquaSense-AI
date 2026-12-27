// LOCAL QA ONLY. The production Express server is used, with upstream fetch replaced.
// All timestamps/values are fixtures, never real observations.
import assert from "node:assert/strict";
Object.assign(process.env, {
  PORT: "3102",
  THINGSPEAK_CHANNEL_ID: "456",
  THINGSPEAK_READ_KEY: "qa-sensor-key",
  OPENWEATHER_KEY: "qa-weather-key",
  WEATHER_CITY: "Fixture,IN",
});
const kind = process.env.QA_CASE || "valid";
const now = Math.floor(Date.now() / 1000);
const response = (body) => Response.json(body);
const http = (status) => new Response("upstream failure", { status });
globalThis.fetch = async (input, { signal } = {}) => {
  const { hostname, pathname, searchParams: q } = new URL(input);
  if (hostname === "api.thingspeak.com") {
    assert.equal(pathname, "/channels/456/feeds.json");
    assert.equal(q.get("api_key"), "qa-sensor-key");
    if (kind === "sensor401") return http(401);
    if (kind === "sensor403") return http(403);
    if (kind === "sensor404") return http(404);
    if (kind === "sensor500") return http(500);
    if (kind === "sensorTimeout")
      return new Promise((_, reject) =>
        signal.addEventListener("abort", () => reject(signal.reason), {
          once: true,
        }),
      );
    if (kind === "sensorNetwork") throw Error("fixture connection error");
    if (kind === "sensorBadJson")
      return new Response("{broken", { status: 200 });
    if (kind === "sensorEmpty") return response({ feeds: [] });
    let t = now - (kind === "sensorStale" ? 131 : 0);
    if (kind === "sensorFuture") t += 120;
    const row = (seconds) => ({
      created_at: new Date(seconds * 1000).toISOString(),
      field1: "19",
      field2: "34",
      field3: "41",
      field4: "2431",
    });
    const rows = [row(t - 140), row(t)];
    if (kind === "sensorNull") rows[1] = null;
    if (kind === "sensorMissing") rows[1].field2 = null;
    if (kind === "sensorInvalid") rows[1].field1 = "101";
    if (kind === "sensorBadTimestamp")
      rows[1].created_at = "2026-02-30T12:00:00Z";
    if (kind === "sensorOrder") rows.reverse();
    if (kind === "zero")
      Object.assign(rows[1], {
        field1: "0",
        field2: "0",
        field3: "0",
        field4: "0",
      });
    return response({ feeds: rows });
  }
  assert.equal(hostname, "api.openweathermap.org");
  assert.equal(q.get("q"), "Fixture,IN");
  assert.equal(q.get("appid"), "qa-weather-key");
  assert.equal(q.get("units"), "metric");
  if (pathname === "/data/2.5/weather") {
    if (kind === "weather401") return http(401);
    const current = {
      id: 22,
      name: "Fixture",
      dt: now - (kind === "weatherStale" ? 5500 : 0),
      wind: { speed: 3 },
      main: { temp: 24, humidity: 68 },
      weather: [{ main: "Clouds", description: "broken clouds" }],
    };
    if (kind === "weatherMissing") delete current.main.humidity;
    if (kind === "weatherMalformed") return response(null);
    return response(current);
  }
  assert.equal(pathname, "/data/2.5/forecast");
  if (kind === "forecast429") return http(429);
  if (kind === "forecast500") return http(500);
  if (kind === "forecastBadJson")
    return new Response("no json", { status: 200 });
  const slots = [0, 1, 2, 3].map((i) => ({
    dt: (kind === "forecastExpired" ? now - 5 : now + 1800) + 10800 * i,
    pop: kind === "boundary57" ? 0.57 : kind === "zero" ? 0 : 0.18 + i * 0.1,
  }));
  if (kind === "forecastMissing") delete slots[0].pop;
  if (kind === "forecastGap") slots[1].dt += 60;
  return response({
    city: { id: kind === "forecastWrongCity" ? 99 : 22 },
    list: kind === "forecastEmpty" ? [] : slots,
  });
};
await import("../server.js");
