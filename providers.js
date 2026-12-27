import {
  status,
  currentStatus,
  cleanHistory,
  validTime,
  probabilityPercent,
  isRecord,
} from "./rules.js";
function num(x) {
  if (typeof x === "number") return x;
  return typeof x === "string" && /^-?\d+(\.\d+)?$/.test(x) ? Number(x) : NaN;
}
function timestamp(iso) {
  const m =
    typeof iso === "string" &&
    iso.match(
      /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(\.\d+)?(Z|[+-]\d\d:\d\d)$/,
    );
  if (!m) return NaN;
  const [, year, month, day, hour, minute, second] = m.map((x, i) =>
    i >= 1 && i <= 6 ? Number(x) : x,
  );
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day >
      [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  )
    return NaN;
  return Date.parse(iso);
}
function field(row) {
  return {
    time: timestamp(row?.created_at),
    soil: num(row?.field1),
    raw:
      Number.isInteger(num(row?.field4)) &&
      num(row.field4) >= 0 &&
      num(row.field4) <= 4095
        ? num(row.field4)
        : null,
    temp: num(row?.field2),
    humidity: num(row?.field3),
  };
}
export function sources(env, get = fetch) {
  async function read(url, params) {
    const r = await get(url + "?" + new URLSearchParams(params), {
      signal: AbortSignal.timeout(7000),
      redirect: "error",
    });
    if (!r.ok)
      throw Object.assign(Error(), {
        code:
          { 401: "denied", 403: "denied", 404: "notfound", 429: "quota" }[
            r.status
          ] || "offline",
      });
    try {
      return await r.json();
    } catch {
      throw Object.assign(Error(), { code: "invalid" });
    }
  }
  async function sensor() {
    const id = env.THINGSPEAK_CHANNEL_ID,
      key = env.THINGSPEAK_READ_KEY;
    if (!/^\d+$/.test(id)) return { error: "config" };
    const body = await read(
      "https://api.thingspeak.com/channels/" + id + "/feeds.json",
      { results: 60, ...(key && { api_key: key }) },
    );
    if (!isRecord(body) || !Array.isArray(body.feeds))
      return { error: "invalid" };
    if (!body.feeds.length) return { error: "missing" };
    const received = Date.now(),
      rows = body.feeds.map(field),
      history = cleanHistory(rows, received);
    if (
      rows.some(
        (v, i) =>
          !validTime(v.time) ||
          v.time > received + 30000 ||
          (i && v.time < rows[i - 1].time),
      )
    ) {
      return { error: "invalid", history };
    }
    return { ...rows.at(-1), history };
  }
  async function weather() {
    if (!env.OPENWEATHER_KEY) return { error: "config" };
    const query = {
      appid: env.OPENWEATHER_KEY,
      q: env.WEATHER_CITY || "Kolar,IN",
      units: "metric",
    };
    const call = (path) =>
      read("https://api.openweathermap.org/data/2.5/" + path, query);
    const [c, f] = await Promise.all([
      call("weather"),
      call("forecast").catch((e) => ({ failure: e })),
    ]);
    if (!isRecord(c) || typeof c.name !== "string" || !c.name.trim())
      return { error: "invalid" };
    const current = {
      city: c.name,
      description:
        typeof c.weather?.[0]?.description === "string"
          ? c.weather[0].description.trim().slice(0, 100)
          : null,
      condition: [
        "Clear",
        "Clouds",
        "Rain",
        "Snow",
        "Thunderstorm",
        "Drizzle",
        "Mist",
      ].includes(c.weather?.[0]?.main)
        ? c.weather[0].main
        : "unknown",
      time: num(c.dt) * 1000,
      temp: num(c.main?.temp),
      humidity: num(c.main?.humidity),
      wind: num(c.wind?.speed) * 3.6,
    };
    const good = currentStatus(current, Date.now()) === "ok";
    const partial = (error) => (good ? { ...current, error } : { error });
    if (f?.failure) return partial(errorCode(f.failure));
    if (
      !Array.isArray(f?.list) ||
      !f.list.length ||
      (c.id && f.city?.id !== c.id)
    )
      return partial("invalid");
    const slots = f.list.slice(0, 4).map((x) => ({
      time: num(x?.dt) * 1000,
      pop: probabilityPercent(num(x?.pop)),
    }));
    const result = { ...current, slots };
    return status(result, Date.now()) === "invalid"
      ? partial("invalid")
      : result;
  }
  function errorCode(e) {
    return ["denied", "notfound", "quota", "invalid"].includes(e?.code)
      ? e.code
      : "offline";
  }
  function cached(fn, ttl) {
    let until = 0,
      pending;
    return () => {
      if (Date.now() >= until) {
        until = Date.now() + ttl;
        pending = fn()
          .catch((e) => ({ error: errorCode(e) }))
          .then((d) => {
            if (!d.error && status(d, Date.now()) === "invalid") {
              until = Date.now() + 10000;
              return {
                error: "invalid",
                ...(d.history && { history: d.history }),
                ...(validTime(d.time) && { time: d.time }),
              };
            }
            if (d.error || status(d, Date.now()) === "stale")
              until = Date.now() + 10000;
            else if (d.slots)
              until = Math.min(until, d.slots[0].time, d.time + 5400000);
            return d;
          });
      }
      return pending;
    };
  }
  const fieldData = cached(sensor, 15000),
    sky = cached(weather, 300000);
  return async () => {
    const [field, weather] = await Promise.all([fieldData(), sky()]);
    return { field, weather, now: Date.now() };
  };
}
