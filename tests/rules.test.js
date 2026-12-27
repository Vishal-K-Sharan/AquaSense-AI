import test from "node:test";
import assert from "node:assert/strict";
import { decide, defaults, status } from "../rules.js";
import { scenario } from "../demo.js";
import { sources } from "../providers.js";
const t = Date.now(),
  { field, weather } = scenario("dry", t);
function check(f = field, w = weather, p = defaults) {
  return decide(f, w, p, t);
}
for (const [key, value] of Object.entries({
  dry: "water",
  wet: "rain",
  healthy: "enough",
  cloudy: "rain",
  fault: "hold",
})) {
  test(key, () => {
    const d = scenario(key, t);
    assert.equal(check(d.field, d.weather), value);
  });
}
test("exact limits and custom limits", () => {
  assert.equal(check({ ...field, soil: 35 }), "enough");
  assert.equal(
    check(field, { ...weather, slots: [{ time: t + 1000, pop: 55 }] }),
    "rain",
  );
  assert.equal(check(field, weather, { ...defaults, soil: 20 }), "enough");
  assert.equal(check(field, weather, { ...defaults, rain: 5 }), "rain");
});
test("bad fields block", () => {
  for (const k of ["temp", "soil", "humidity"])
    for (const v of [null, NaN, "", -1, 101, Infinity])
      assert.equal(check({ ...field, [k]: v }), "hold");
});
test("expired, future or absent sources block", () => {
  for (const f of [
    null,
    { ...field, time: t - 120001 },
    { ...field, time: t + 50000 },
  ])
    assert.equal(check(f), "hold");
  for (const w of [
    null,
    { ...weather, time: t - 5400001 },
    { ...weather, slots: [] },
    { ...weather, slots: [{ pop: 0, time: t }] },
  ])
    assert.equal(check(field, w), "hold");
});
const env = {
  THINGSPEAK_CHANNEL_ID: "123",
  THINGSPEAK_READ_KEY: "private-test",
  OPENWEATHER_KEY: "secret-test",
};
function fixture(change = {}, fail = "none") {
  const row = {
    created_at: new Date(t).toISOString(),
    field1: "12",
    field2: "31",
    field3: "45",
  };
  const responses = {
    feeds: { feeds: [row] },
    weather: {
      dt: Math.floor(t / 1000),
      name: "Test",
      main: { temp: 25, humidity: 40 },
      wind: { speed: 3 },
    },
    forecast: { list: [{ dt: Math.floor(t / 1000) + 2000, pop: 0.15 }] },
    ...change,
  };
  return sources(env, async (url) => {
    const key = new URL(url).pathname.split("/").pop().split(".")[0];
    if (fail === key) return { ok: false };
    if (fail === "timeout") throw Error("private-test");
    return { ok: true, json: async () => responses[key] };
  });
}
test("mock provider separation, units and key omission", async () => {
  const d = await fixture()();
  assert.equal(d.field.temp, 31);
  assert.equal(d.weather.temp, 25);
  assert.equal(d.weather.slots[0].pop, 15);
  assert.equal(d.weather.wind, 10.8);
  assert.equal(check(d.field, d.weather), "water");
  assert.doesNotMatch(JSON.stringify(d), /private-test|secret-test/);
});
test("bad forecast is not zero rain", async () => {
  for (const pop of [null, undefined, "", 2, -1]) {
    const d = await fixture({
      forecast: { list: [{ dt: Math.floor(t / 1000) + 200, pop }] },
    })();
    assert.equal(d.weather.error, "invalid");
  }
});
test("latest incomplete row never falls back", async () => {
  const row = {
    field1: "10",
    field2: "21",
    field3: "32",
    created_at: new Date(t).toISOString(),
  };
  const d = await fixture({
    feeds: { feeds: [row, { ...row, field1: null }] },
  })();
  assert.equal(d.field.error, "invalid");
});
test("HTTP errors and transport failure", async () => {
  for (const key of ["feeds", "weather", "forecast", "timeout"]) {
    const d = await fixture({}, key)();
    assert.equal(check(d.field, d.weather), "hold");
    assert.doesNotMatch(JSON.stringify(d), /private-test/);
  }
});
test("unconfigured server never fetches", async () => {
  const d = await sources({}, () => assert.fail())();
  assert.equal(status(d.field, t), "config");
  assert.equal(d.weather.error, "config");
});
test("cache deduplicates concurrent dashboard requests", async () => {
  let count = 0;
  const load = sources(env, async () => {
    count++;
    return { ok: false };
  });
  await Promise.all([load(), load(), load()]);
  assert.equal(count, 3);
});
test("wrong city, corrupt JSON and missing feeds fail closed", async () => {
  const d = await fixture({
    weather: { id: 123, name: "Wrong" },
    feeds: { feeds: [] },
  })();
  assert.equal(d.field.error, "missing");
  assert.equal(d.weather.error, "invalid");
  const malformed = await sources(env, async () => ({
    ok: true,
    json: async () => JSON.parse("{"),
  }))();
  assert.equal(check(malformed.field, malformed.weather), "hold");
});
test("current weather stays available when forecast transport fails", async () => {
  const d = await fixture({}, "forecast")();
  assert.equal(d.weather.temp, 25);
  assert.equal(d.weather.error, "offline");
  assert.equal(check(d.field, d.weather), "hold");
});
test("provider errors identify action without leaking secrets", async () => {
  for (const [code, reason] of [
    [401, "denied"],
    [403, "denied"],
    [404, "notfound"],
    [429, "quota"],
  ]) {
    const d = await sources(env, async () => ({ ok: false, status: code }))();
    assert.equal(d.field.error, reason);
    assert.equal(d.weather.error, reason);
    assert.equal(check(d.field, d.weather), "hold");
  }
});
test("valid history remains available when latest observation fails", async () => {
  const row = {
    created_at: new Date(t).toISOString(),
    field1: "22",
    field2: "34",
    field3: "38",
    field4: "2357",
  };
  const d = await fixture({
    feeds: { feeds: [row, { ...row, field3: null }] },
  })();
  assert.equal(d.field.history.length, 1);
  assert.equal(d.field.history[0].raw, 2357);
  assert.equal(check(d.field, d.weather), "hold");
});
