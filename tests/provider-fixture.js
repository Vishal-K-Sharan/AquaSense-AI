// Run only from the integration test. No requests can leave this process.
import assert from "node:assert/strict";
Object.assign(process.env, {
  PORT: "3101",
  THINGSPEAK_CHANNEL_ID: "456",
  THINGSPEAK_READ_KEY: "fixture-read",
  OPENWEATHER_KEY: "fixture-weather",
  WEATHER_CITY: "Fixture,IN",
});
globalThis.fetch = async (input) => {
  const { hostname, pathname, searchParams: q } = new URL(input);
  const now = Math.floor(Date.now() / 1000);
  if (hostname === "api.thingspeak.com") {
    assert.equal(pathname, "/channels/456/feeds.json");
    assert.equal(q.get("api_key"), "fixture-read");
    return Response.json({
      feeds: [1, 0].map((i) => ({
        created_at: new Date((now - i * 20) * 1000).toISOString(),
        field1: String(19 + i),
        field2: "34",
        field3: "41",
        field4: "2431",
      })),
    });
  }
  assert.equal(hostname, "api.openweathermap.org");
  assert.equal(q.get("appid"), "fixture-weather");
  assert.equal(q.get("q"), "Fixture,IN");
  assert.equal(q.get("units"), "metric");
  if (pathname === "/data/2.5/weather")
    return Response.json({
      id: 22,
      name: "Fixture",
      dt: now,
      wind: { speed: 3 },
      main: { temp: 24, humidity: 68 },
      weather: [{ main: "Clouds", description: "broken clouds" }],
    });
  assert.equal(pathname, "/data/2.5/forecast");
  return Response.json({
    city: { id: 22 },
    list: [0, 1, 2, 3].map((i) => ({
      dt: now + 1800 + 10800 * i,
      pop: process.env.NO_FORECAST ? undefined : 0.18 + i / 10,
    })),
  });
};
await import("../server.js");
