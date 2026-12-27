export const percent = (x) => Number.isFinite(x) && x >= 0 && x <= 100;
export const defaults = { soil: 35, rain: 55, crop: "Tomato", type: "Loam" };
export const validTime = (t) =>
  Number.isSafeInteger(t) && t >= 0 && t <= 8640000000000000;
const errors = new Set([
  "missing",
  "config",
  "invalid",
  "stale",
  "offline",
  "denied",
  "notfound",
  "quota",
]);
export const isRecord = (x) =>
  x !== null && typeof x === "object" && !Array.isArray(x);
export function validProfile(p) {
  return !!(
    isRecord(p) &&
    [p.soil, p.rain].every((v) => Number.isInteger(v) && v >= 1 && v <= 100) &&
    [p.crop, p.type].every(
      (s) => typeof s === "string" && s.trim() && s.length <= 32,
    )
  );
}
export function fieldValues(d) {
  return (
    isRecord(d) &&
    percent(d.soil) &&
    percent(d.humidity) &&
    Number.isFinite(d.temp) &&
    d.temp >= 0 &&
    d.temp <= 50
  );
}
function observationTime(d, t) {
  return (
    isRecord(d) && validTime(t) && validTime(d.time) && d.time <= t + 30000
  );
}
export function validHistoryRow(d, t) {
  return fieldValues(d) && observationTime(d, t);
}
// History is independent of freshness; no future or malformed reading is plotted.
export function cleanHistory(rows, t) {
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((v) => validHistoryRow(v, t))
    .map((v) => ({
      time: v.time,
      soil: v.soil,
      temp: v.temp,
      humidity: v.humidity,
      raw:
        Number.isInteger(v.raw) && v.raw >= 0 && v.raw <= 4095 ? v.raw : null,
    }))
    .sort((a, b) => a.time - b.time);
}
export function status(d, t) {
  if (d == null) return "missing";
  if (!isRecord(d)) return "invalid";
  if ("error" in d) return errors.has(d.error) ? d.error : "invalid";
  if (!observationTime(d, t)) return "invalid";
  if ("history" in d) {
    if (!Array.isArray(d.history) || !fieldValues(d)) return "invalid";
    return t - d.time > 120000 ? "stale" : "ok";
  }
  const current = currentStatus(d, t);
  if (current !== "ok") return current;
  if (
    !Array.isArray(d.slots) ||
    !d.slots.length ||
    !d.slots.every(
      (x, i) =>
        isRecord(x) &&
        percent(x.pop) &&
        validTime(x.time) &&
        x.time <= t + (i + 1) * 10800000 + 30000 &&
        (!i || x.time - d.slots[i - 1].time === 10800000),
    )
  )
    return "invalid";
  return d.slots[0].time <= t ? "stale" : "ok";
}
export function currentStatus(d, t) {
  if (
    !observationTime(d, t) ||
    !percent(d.humidity) ||
    !Number.isFinite(d.temp) ||
    Math.abs(d.temp) > 90 ||
    !Number.isFinite(d.wind) ||
    d.wind < 0 ||
    d.wind > 500
  )
    return "invalid";
  return t - d.time > 5400000 ? "stale" : "ok";
}
export function decide(f, w, p, t) {
  if (
    !validProfile(p) ||
    !Array.isArray(f?.history) ||
    !Array.isArray(w?.slots) ||
    [f, w].some((x) => status(x, t) !== "ok")
  )
    return "hold";
  if (w.slots[0].pop >= p.rain) return "rain";
  return f.soil < p.soil ? "water" : "enough";
}
// Scale the decimal probability by moving its decimal point (0.57 -> 57 exactly).
// Reject invalid inputs before conversion; preserve precision near a limit.
export function probabilityPercent(value) {
  if (!Number.isFinite(value) || value < 0 || value > 1) return NaN;
  const [mantissa, exponent = "0"] = String(value).split("e");
  return Number(mantissa + "e" + (Number(exponent) + 2));
}
export function displayNumber(n, limit) {
  if (!Number.isFinite(n)) return "—";
  const rounded = Number(n.toFixed(2));
  // Avoid showing a value as equal to the irrigation limit when it is below it.
  return Number.isFinite(limit) && n < limit && rounded >= limit
    ? "<" + limit
    : rounded;
}
// Validate the client/server boundary as well as the upstream provider boundary.
export function dashboardPayload(value) {
  if (!isRecord(value) || !validTime(value.now))
    throw Error("Invalid dashboard response");
  const now = value.now;
  const f = value.field,
    w = value.weather;
  let field = { error: f == null ? "missing" : "invalid" },
    weather = { error: w == null ? "missing" : "invalid" };
  if (isRecord(f)) {
    const history = cleanHistory(f.history, now);
    const badHistory =
      Array.isArray(f.history) && history.length !== f.history.length;
    const result = status(f, now);
    if (result === "ok" || (result === "stale" && !f.error)) {
      field = badHistory
        ? { error: "invalid", history }
        : {
            time: f.time,
            soil: f.soil,
            temp: f.temp,
            humidity: f.humidity,
            history,
          };
    } else
      field = {
        error: result,
        history,
        ...(validTime(f.time) && { time: f.time }),
      };
  }
  if (isRecord(w)) {
    const result = status(w, now);
    const currentOk = ["ok", "stale"].includes(currentStatus(w, now));
    const city =
      typeof w.city === "string" && w.city.trim()
        ? w.city.trim().slice(0, 120)
        : null;
    const current =
      currentOk && city
        ? {
            city,
            time: w.time,
            temp: w.temp,
            humidity: w.humidity,
            wind: w.wind,
            condition: typeof w.condition === "string" ? w.condition : null,
            description:
              typeof w.description === "string"
                ? w.description.slice(0, 100)
                : null,
          }
        : {};
    if (
      !w.error &&
      city &&
      ["ok", "stale"].includes(result) &&
      Array.isArray(w.slots) &&
      w.slots.length &&
      w.slots.every((x) => isRecord(x) && percent(x.pop) && validTime(x.time))
    ) {
      weather = {
        ...current,
        slots: w.slots.map((x) => ({ time: x.time, pop: x.pop })),
      };
    } else
      weather = { ...current, error: result === "ok" ? "invalid" : result };
  }
  return { now, field, weather };
}
