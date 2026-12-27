import test from "node:test";
import assert from "node:assert/strict";
import { scenario, advance } from "../demo.js";
import { sources } from "../providers.js";
import {
  decide,
  defaults,
  status,
  currentStatus,
  dashboardPayload,
  displayNumber,
  probabilityPercent,
  validProfile,
} from "../rules.js";
const time = Date.now(),
  dry = scenario("dry", time),
  f = dry.field,
  w = dry.weather;
const env = {
  THINGSPEAK_CHANNEL_ID: "123",
  OPENWEATHER_KEY: "fixture",
  THINGSPEAK_READ_KEY: "secret-test",
};
const makeRow = (changes = {}) => ({
  created_at: new Date(time).toISOString(),
  field1: "22",
  field2: "34",
  field3: "38",
  field4: "2000",
  ...changes,
});
const weather = {
  id: 1,
  name: "Fixture",
  dt: Math.floor(time / 1000),
  main: { temp: 24, humidity: 68 },
  wind: { speed: 3 },
};
const forecast = {
  city: { id: 1 },
  list: [{ dt: Math.floor(time / 1000) + 1800, pop: 0.57 }],
};
const load = (feeds, wx = weather, fc = forecast) =>
  sources(env, async (url) =>
    Response.json(
      url.includes("/feeds.json")
        ? { feeds }
        : url.includes("/weather?")
          ? wx
          : fc,
    ),
  )();
test("every whole-number probability converts exactly, including 57%", () => {
  for (let i = 0; i <= 100; i++) assert.equal(probabilityPercent(i / 100), i);
  for (const invalid of [-0.01, 1.000001, NaN, Infinity, null, "0.5"])
    assert.ok(Number.isNaN(probabilityPercent(invalid)));
  assert.ok(probabilityPercent(0.5699999999999998) < 57);
});
test("57% threshold blocks equal OpenWeather probability end-to-end", async () => {
  const data = await load([makeRow()]);
  assert.equal(data.weather.slots[0].pop, 57);
  assert.equal(
    decide(data.field, data.weather, { ...defaults, rain: 57 }, data.now),
    "rain",
  );
  assert.equal(
    decide(data.field, data.weather, { ...defaults, rain: 58 }, data.now),
    "water",
  );
});
test("soil and rain comparison matrix covers all equality and bounds", () => {
  for (const soil of [0, 34.999, 35, 35.001, 100])
    for (const pop of [0, 54.999, 55, 55.001, 100]) {
      const res = decide(
        { ...f, soil },
        { ...w, slots: [{ time: time + 1, pop }] },
        defaults,
        time,
      );
      assert.equal(res, pop >= 55 ? "rain" : soil < 35 ? "water" : "enough");
    }
});
test("freshness exact cutoffs and future tolerance", () => {
  for (const [age, result] of [
    [120000, "ok"],
    [120001, "stale"],
    [-30000, "ok"],
    [-30001, "invalid"],
  ])
    assert.equal(status({ ...f, time: time - age }, time), result);
  assert.equal(currentStatus({ ...w, time: time - 5400000 }, time), "ok");
  assert.equal(currentStatus({ ...w, time: time - 5400001 }, time), "stale");
  assert.equal(status({ ...w, slots: [{ time, pop: 0 }] }, time), "stale");
  assert.equal(
    status({ ...w, slots: [{ time: time + 1, pop: 0 }] }, time),
    "ok",
  );
  assert.equal(
    status({ ...w, slots: [{ time: time + 10830001, pop: 0 }] }, time),
    "invalid",
  );
});
test("null latest row and impossible timestamps preserve prior valid history", async () => {
  for (const bad of [
    null,
    {},
    makeRow({ created_at: "2026-02-30T12:00:00Z" }),
    makeRow({ created_at: new Date(time + 120000).toISOString() }),
  ]) {
    const data = await load([makeRow(), bad]);
    assert.equal(data.field.error, "invalid");
    assert.equal(data.field.history.length, 1);
    assert.equal(data.field.history[0].time, time);
  }
});
test("out-of-order sensor feed cannot use an older final row for advice", async () => {
  const data = await load([
    makeRow(),
    makeRow({ created_at: new Date(time - 10000).toISOString() }),
  ]);
  assert.equal(data.field.error, "invalid");
  assert.deepEqual(
    data.field.history.map((r) => r.time),
    [time - 10000, time],
  );
});
test("zero readings remain valid; missing readings and malformed weather are rejected", async () => {
  const z = await load(
    [makeRow({ field1: "0", field2: "0", field3: "0", field4: "0" })],
    weather,
    { city: { id: 1 }, list: [{ dt: Math.floor(time / 1000) + 1800, pop: 0 }] },
  );
  assert.equal(decide(z.field, z.weather, defaults, z.now), "water");
  assert.deepEqual(
    [
      z.field.soil,
      z.field.temp,
      z.field.humidity,
      z.field.raw,
      z.weather.slots[0].pop,
    ],
    [0, 0, 0, 0, 0],
  );
  for (const key of ["field1", "field2", "field3"]) {
    const d = await load([makeRow({ [key]: null })]);
    assert.equal(d.field.error, "invalid");
  }
  for (const wx of [
    null,
    {},
    { ...weather, main: { temp: 24 } },
    { ...weather, wind: { speed: -1 } },
  ]) {
    const d = await load([makeRow()], wx);
    assert.equal(d.weather.error, "invalid");
  }
});
test("client payload validation safely rejects malformed history and UI values", () => {
  for (const value of [null, {}, { now: NaN }, { now: 1e99 }])
    assert.throws(() => dashboardPayload(value));
  let d = dashboardPayload({
    now: time,
    field: { ...f, history: [f, null] },
    weather: w,
  });
  assert.equal(d.field.error, "invalid");
  assert.equal(d.field.history.length, 1);
  assert.equal(decide(d.field, d.weather, defaults, time), "hold");
  d = dashboardPayload({
    now: time,
    field: { error: { unsafe: true } },
    weather: { ...w, city: { unsafe: true } },
  });
  assert.equal(d.field.error, "invalid");
  assert.equal(d.weather.error, "invalid");
  d = dashboardPayload({
    now: time,
    field: f,
    weather: { ...w, slots: [null] },
  });
  assert.equal(d.weather.error, "invalid");
  assert.equal(currentStatus(d.weather, time), "ok");
});
test("formatting respects decision boundaries without mislabeling other readings", () => {
  assert.equal(displayNumber(34.999, 35), "<35");
  assert.equal(displayNumber(33.999), 34);
  assert.equal(displayNumber(35, 35), 35);
  assert.equal(displayNumber(NaN), "—");
});
test("whole-number limits and required profile names are enforced consistently", () => {
  for (const bad of [0, 101, 35.5, NaN, "35", null])
    assert.equal(validProfile({ ...defaults, soil: bad }), false);
  for (const bad of ["", "   ", "x".repeat(33), null])
    assert.equal(validProfile({ ...defaults, crop: bad }), false);
  assert.equal(validProfile({ ...defaults, soil: 1, rain: 100 }), true);
});
test("demo history resets when clock goes backwards and remains bounded", () => {
  let d = scenario("wet", time);
  for (let i = 1; i < 40; i++) {
    d = advance(d, "wet", time + i * 6500);
    assert.equal(status(d.field, time + i * 6500), "ok");
    assert.ok(d.field.history.length <= 18);
  }
  d = advance(d, "wet", time - 1000);
  assert.equal(d.field.time, time - 1000);
  assert.ok(d.field.history.every((r) => r.time <= time - 1000));
});
test("forecast gap and city mismatch do not produce advice; current data retained", async () => {
  for (const fc of [
    { city: { id: 2 }, list: forecast.list },
    {
      ...forecast,
      list: [forecast.list[0], { dt: forecast.list[0].dt + 60, pop: 0.5 }],
    },
    { ...forecast, list: [{ ...forecast.list[0], pop: null }] },
  ]) {
    const d = await load([makeRow()], weather, fc);
    assert.equal(d.weather.error, "invalid");
    assert.equal(d.weather.temp, 24);
    assert.equal(decide(d.field, d.weather, defaults, d.now), "hold");
  }
});
