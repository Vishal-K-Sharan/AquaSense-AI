import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Droplets,
  CloudRain,
  Sun,
  Globe,
  MapPin,
  SlidersHorizontal,
  RefreshCw,
  Thermometer,
  Wind,
  Sprout,
  Bell,
  Power,
  Cloud,
  CloudLightning,
  CloudFog,
  Snowflake,
  CloudDrizzle,
  Radio,
  FlaskConical,
  Pause,
  Play,
  CircleAlert,
  CheckCircle2,
  Activity,
  Info,
  Waves,
} from "lucide-react";
import {
  decide,
  defaults,
  status,
  validProfile,
  currentStatus,
  validTime,
  dashboardPayload,
  displayNumber as fmt,
} from "./rules";
import { scenario, scenes, advance } from "./demo";
import { translator } from "./language";
import "./style.css";
const units = { soil: "%", temp: "°C", humidity: "%", pop: "%" };
const offline = location.protocol === "file:";
const icons = {
  Clear: Sun,
  Clouds: Cloud,
  Rain: CloudRain,
  Thunderstorm: CloudLightning,
  Mist: CloudFog,
  Snow: Snowflake,
  Drizzle: CloudDrizzle,
};
function saved(live = false) {
  try {
    const p = JSON.parse(localStorage[live ? "fieldProfile" : "profile"]);
    if (validProfile(p)) return p;
  } catch {}
  return live ? { ...defaults, crop: "", type: "" } : defaults;
}
function History({ rows, t, clock, p }) {
  const [k, set] = useState("soil");
  const top = k === "temp" ? 50 : 100;
  const start = rows[0]?.time,
    end = rows.at(-1)?.time;
  const points = rows.map((v) => [
    end === start ? 300 : (600 * (v.time - start)) / (end - start),
    150 - (150 * v[k]) / top,
  ]);
  const path = points.map((a) => a.join(",")).join(" ");
  return (
    <section className="history panel" aria-labelledby="history-title">
      <div className="line">
        <h2 id="history-title">{t("history")}</h2>
        <select
          aria-label={t("history")}
          value={k}
          onChange={(e) => set(e.target.value)}
        >
          {Object.keys(units)
            .slice(0, 3)
            .map((a) => (
              <option key={a} value={a}>
                {t(a)} ({units[a]})
              </option>
            ))}
        </select>
      </div>
      {!points.length ? (
        <p>{t("missing")}</p>
      ) : (
        <>
          <div className="chart-legend">
            <span>
              <span className="legend-dot" />
              {t(k)} ({units[k]})
            </span>
            {k === "soil" && (
              <span>
                <span className="legend-dash" />
                {t("limit")} {p.soil}%
              </span>
            )}
          </div>
          <div className="plot">
            <div className="axis">
              {[1, 0.75, 0.5, 0.25, 0].map((x) => (
                <span key={x}>{top * x}</span>
              ))}
            </div>
            <svg
              viewBox="0 0 600 150"
              preserveAspectRatio="none"
              role="img"
              aria-label={t(k)}
            >
              <defs>
                <linearGradient id="fill" x2="0" y2="1">
                  <stop stopColor="#55c592" stopOpacity=".4" />
                  <stop offset="1" stopColor="#55c592" stopOpacity=".02" />
                </linearGradient>
              </defs>
              {[0, 1, 2, 3, 4].map((i) => (
                <path
                  key={i}
                  d={"M0 " + i * 37.5 + "H600"}
                  stroke="#e7ebe5"
                  strokeDasharray="5 4"
                />
              ))}
              <polygon
                visibility={end > start ? "visible" : "hidden"}
                points={
                  points[0][0] +
                  ",150 " +
                  path +
                  " " +
                  points.at(-1)[0] +
                  ",150"
                }
                fill="url(#fill)"
              />
              {k === "soil" && (
                <path
                  d={"M0 " + (150 - p.soil * 1.5) + "H600"}
                  stroke="#a66e24"
                  vectorEffect="non-scaling-stroke"
                  strokeWidth="2"
                  strokeDasharray="7 6"
                />
              )}
              <polyline
                points={path}
                fill="none"
                stroke="#247857"
                strokeWidth="2.5"
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="round"
              />
              {points.map(([x, y], i) => (
                <path
                  key={i}
                  d={"M" + x + " " + y + "h0.01"}
                  stroke="#247857"
                  strokeWidth="5"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                >
                  <title>
                    {clock(rows[i].time)} ·{" "}
                    {fmt(rows[i][k], k === "soil" ? p.soil : undefined)}
                    {units[k]}
                  </title>
                </path>
              ))}
            </svg>
          </div>
          <div className="line ticks">
            {[
              ...new Set([
                rows[0]?.time,
                rows[Math.floor(rows.length / 2)]?.time,
                rows.at(-1)?.time,
              ]),
            ].map((i) => (
              <span key={i}>{new Date(i).toLocaleTimeString("en-GB")}</span>
            ))}
          </div>
          <details>
            <summary>
              {t("readings")} ({rows.length}){" "}
            </summary>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>{t("time")}</th>
                    <th>{t(k)}</th>
                    {rows.some((v) => v.raw != null) && <th>{t("adc")}</th>}
                  </tr>
                </thead>
                <tbody>
                  {rows
                    .slice()
                    .reverse()
                    .map((v, i) => (
                      <tr key={i}>
                        <td>{clock(v.time, true)}</td>
                        <td>
                          {fmt(v[k], k === "soil" ? p.soil : undefined)}
                          {units[k]}
                        </td>
                        {rows.some((r) => r.raw != null) && (
                          <td>{v.raw ?? "—"}</td>
                        )}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  );
}
function App() {
  const [lang, L] = useState(() => {
      try {
        return [0, 1, 2].includes(+localStorage.language)
          ? +localStorage.language
          : 0;
      } catch {
        return 0;
      }
    }),
    [snapshot, updateDemo] = useState(() => scenario("dry", Date.now())),
    [paused, setPaused] = useState(false),
    [live, M] = useState(false),
    [scene, S] = useState("dry"),
    [p, P] = useState(saved),
    [auto, A] = useState(true),
    [manual, B] = useState(false),
    [data, D] = useState(null),
    [now, N] = useState(Date.now),
    [cycle, C] = useState(0),
    [busy, U] = useState(false);
  const dialog = useRef(),
    connection = useRef(),
    t = translator(lang);
  const locale = ["en-IN", "hi-IN", "kn-IN"][lang];
  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      localStorage.language = String(lang);
    } catch {}
  }, [locale]);
  useEffect(() => {
    if (!live) {
      if (paused) return;
      const timer = setInterval(() => {
        const time = Date.now();
        updateDemo((old) => advance(old, scene, time));
        N(time);
      }, 6500);
      return () => clearInterval(timer);
    }
    let active = true,
      controller = null,
      timeout;
    // Keep freshness advancing even if the user's wall clock is moved backwards.
    let serverAt = Date.now(),
      wallAt = Date.now(),
      monoAt = performance.now(),
      lastEstimate = serverAt;
    const estimatedNow = () =>
      (lastEstimate = Math.max(
        lastEstimate,
        Math.trunc(
          serverAt +
            Math.max(0, Date.now() - wallAt, performance.now() - monoAt),
        ),
      ));
    function anchor(time) {
      serverAt = time;
      lastEstimate = time;
      wallAt = Date.now();
      monoAt = performance.now();
    }
    async function refresh() {
      if (controller) return; // one request at a time
      U(true);
      controller = new AbortController();
      timeout = setTimeout(() => controller?.abort(), 11000);
      let error = "offline";
      try {
        const res = await fetch("/api/dashboard", {
          signal: controller.signal,
        });
        if (!res.ok) throw Error();
        error = "invalid"; // a successful HTTP response must still contain valid JSON
        const v = dashboardPayload(await res.json());
        if (active) {
          anchor(v.now);
          N(v.now);
          D(v);
        }
      } catch {
        if (active) {
          const now = estimatedNow();
          N(now);
          D({ now, field: { error }, weather: { error } });
        }
      } finally {
        clearTimeout(timeout);
        controller = null;
        if (active) U(false);
      }
    }
    refresh();
    const timer = setInterval(refresh, 30000),
      tick = setInterval(() => N(estimatedNow()), 1000);
    return () => {
      active = false;
      controller?.abort();
      clearTimeout(timeout);
      clearInterval(timer);
      clearInterval(tick);
    };
  }, [live, cycle, scene, paused]);
  const { field: f, weather: w } = live ? data || {} : snapshot;
  const IconWeather = Object.hasOwn(icons, w?.condition)
    ? icons[w.condition]
    : null;
  const profile = validProfile(p) ? p : defaults;
  const fs = f ? status(f, now) : "loading",
    ws = w ? status(w, now) : "loading";
  const action = decide(f, w, profile, now),
    blocked = action === "hold",
    on = !blocked && (auto ? action === "water" : manual);
  useEffect(() => {
    if (blocked) B(false);
  }, [blocked]);
  const pop = w?.slots?.[0]?.pop,
    low = f?.soil < p.soil,
    rain = pop >= p.rain;
  function clock(x, full = false) {
    return validTime(x)
      ? new Date(x).toLocaleString(locale, {
          hour: "2-digit",
          minute: "2-digit",
          hourCycle: "h23",
          ...(full && { day: "numeric", month: "short", second: "2-digit" }),
        })
      : "—";
  }
  function switchMode(b) {
    if (live === b) return;
    if (b && offline) {
      connection.current.showModal();
      return;
    }
    P(saved(b));
    if (!b) {
      updateDemo(scenario(scene, Date.now()));
      setPaused(false);
    }
    M(b);
    D(null);
    B(false);
    A(true);
    U(false);
    N(Date.now());
  }
  function group(items, current, set) {
    return (
      <div className="group">
        {items.map(([v, label]) => (
          <button
            key={String(v)}
            aria-pressed={current === v}
            onClick={() => {
              if (current !== v) set(v);
            }}
          >
            {label}
          </button>
        ))}
      </div>
    );
  }
  const alerts = [
    fs !== "ok"
      ? (live ? "ThingSpeak" : t("demo")) + " · " + t(fs)
      : low
        ? t("low")
        : "",
    ws !== "ok" ? "OpenWeather · " + t(ws) : rain ? t("likely") : "",
  ].filter(Boolean);
  const source = (s, name) => (s !== "ok" ? t(s) : live ? name : t("demo"));
  return (
    <>
      <header className="topbar">
        <nav aria-label={t("title")}>
          <div className="brand">
            <span className="logo">
              <Droplets size={26} />
            </span>
            <div>
              <strong>
                AquaSense <b>AI</b>
              </strong>
              <small>{t("tagline")}</small>
            </div>
          </div>
          {group(
            [
              [
                false,
                <>
                  <FlaskConical />
                  {t("demo")}
                </>,
              ],
              [
                true,
                <>
                  <Radio />
                  {t("live")}
                </>,
              ],
            ],
            live,
            switchMode,
          )}
          <label className="language">
            <Globe />
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => L(+e.target.value)}
            >
              <option value="0">English</option>
              <option value="1">हिन्दी</option>
              <option value="2">ಕನ್ನಡ</option>
            </select>
          </label>
          <button
            className="settings-button"
            aria-label={t("settings")}
            onClick={() => dialog.current.showModal()}
          >
            <SlidersHorizontal />
            <span>{t("settings")}</span>
          </button>
        </nav>
      </header>
      <main>
        <div className="heading">
          <div className="page-intro">
            <div>
              <h1>{t("title")}</h1>
              <div className="sub">
                <MapPin />
                {w?.city || "—"}
                <span className="meta-separator">·</span>
                {p.crop
                  ? (live || p.crop !== "Tomato" ? p.crop : t("tomato")) +
                    " · " +
                    (live || p.type !== "Loam" ? p.type : t("loam"))
                  : t("setfield")}
              </div>
            </div>
            <div
              className={"mode-badge " + (live ? "live-badge" : "demo-badge")}
            >
              <span className="status-dot" />
              {live ? t("live") : t("sim")}
            </div>
          </div>
          {live ? (
            <div className="toolbar live-toolbar">
              <div className="provider-states">
                <span>
                  <span
                    className={
                      "status-dot " +
                      (fs === "ok" ? "healthy-dot" : "warning-dot")
                    }
                  />
                  ThingSpeak · {t(fs)}
                </span>
                <span>
                  <span
                    className={
                      "status-dot " +
                      (ws === "ok" ? "healthy-dot" : "warning-dot")
                    }
                  />
                  OpenWeather · {t(ws)}
                </span>
              </div>
              <small className="last-check">
                {busy
                  ? t("loading")
                  : t("checked") + " · " + clock(data?.now, true)}
              </small>
              <button
                className="button-secondary"
                disabled={busy}
                onClick={() => {
                  D(null);
                  C(cycle + 1);
                }}
                aria-label={t("refresh")}
              >
                <RefreshCw className={busy ? "spin" : ""} />
                {t("refresh")}
              </button>
              <button
                className="button-secondary"
                onClick={() => connection.current.showModal()}
              >
                <Radio />
                {t("connections")}
              </button>
            </div>
          ) : (
            <div className="toolbar demo-toolbar">
              <label className="scenario-picker">
                <span>{t("scene")}</span>
                <select
                  aria-label={t("scene")}
                  value={scene}
                  onChange={(e) => {
                    S(e.target.value);
                    const time = Date.now();
                    updateDemo(scenario(e.target.value, time));
                    N(time);
                    B(false);
                  }}
                >
                  {Object.keys(scenes).map((k) => (
                    <option key={k} value={k}>
                      {t(k)}
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="button-secondary"
                onClick={() => setPaused(!paused)}
              >
                {paused ? <Play /> : <Pause />}
                {t(paused ? "resume" : "pause")}
              </button>
              <small className="update-note">
                <span
                  className={
                    "status-dot " + (paused ? "warning-dot" : "healthy-dot")
                  }
                />
                {t(paused ? "paused" : "demoUpdating")}
              </small>
            </div>
          )}
        </div>
        <div className="dashboard">
          <article className={"recommendation " + action}>
            <div className="field-image" aria-hidden="true" />
            <div className="advice-content">
              <div className="advice-label">
                <Sprout size={19} />
                {t("advice")}
              </div>
              <h2 aria-live="polite">{t(action)}</h2>
              {blocked ? (
                <p className="advice-reason">{t("reason")}</p>
              ) : (
                <div className="reason-list">
                  <div className="reason-item">
                    <Droplets />
                    {t(low ? "low" : "good")}{" "}
                    <span>
                      {fmt(f.soil, p.soil)}% · {t("limit")} {p.soil}%
                    </span>
                  </div>
                  <div className="reason-item">
                    <CloudRain />
                    {t(rain ? "likely" : "unlikely")}{" "}
                    <span>
                      {fmt(pop, p.rain)}% · {t("limit")} {p.rain}%
                    </span>
                  </div>
                </div>
              )}
              <div className="advice-note">
                <Info size={17} />
                <small>
                  {t("illustration")} {t("review")}
                </small>
              </div>
            </div>
          </article>
          <div className="metric-area">
            <div className="metric-heading">
              <h2>{t("measurements")}</h2>
              <small>
                <Activity />
                {t("sensorAndForecast")}
              </small>
            </div>
            <div className="cards">
              {[
                ["soil", Droplets],
                ["temp", Thermometer],
                ["humidity", Waves],
                ["pop", CloudRain],
              ].map(([k, Icon]) => {
                const sky = k === "pop",
                  s = sky ? ws : fs,
                  val = sky ? pop : f?.[k],
                  limit = k === "soil" ? p.soil : sky ? p.rain : null;
                const condition =
                  s !== "ok"
                    ? t(s)
                    : k === "soil"
                      ? t(low ? "low" : "good")
                      : sky
                        ? t(rain ? "likely" : "unlikely")
                        : null;
                return (
                  <section className={"metric panel metric-" + k} key={k}>
                    <div className="metric-top">
                      <span className="metric-icon">
                        <Icon />
                      </span>
                      <span className="metric-source">
                        {sky ? t("forecast") : t("fieldSensor")}
                      </span>
                    </div>
                    <div className="metric-label">{t(k)}</div>
                    <h2>
                      {s === "ok" ? fmt(val, limit) : "—"}
                      <small>{units[k]}</small>
                    </h2>
                    {limit !== null && s === "ok" && (
                      <div className="metric-gauge" aria-hidden="true">
                        <span style={{ width: val + "%" }} />
                        <i style={{ left: limit + "%" }} />
                      </div>
                    )}
                    {condition && (
                      <div
                        className={
                          "metric-condition " +
                          (s !== "ok" || (k === "soil" && low) || (sky && rain)
                            ? "attention"
                            : "")
                        }
                      >
                        {condition}
                        {limit !== null && s === "ok" && (
                          <span>
                            {" "}
                            · {t("limit")} {limit}%
                          </span>
                        )}
                      </div>
                    )}
                    <div className="metric-time">
                      <small>
                        {source(s, sky ? "OpenWeather" : "ThingSpeak")}
                      </small>
                      <small>
                        {clock(sky ? w?.slots?.[0]?.time : f?.time, true)}
                      </small>
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
          <section className="pump panel">
            <div className="panel-title">
              <h2>
                <Power />
                {t("pump")}
              </h2>
            </div>
            <div
              className={"pump-display " + (on ? "is-running" : "is-stopped")}
            >
              <div className="pump-icon">
                <Power size={29} />
              </div>
              <div>
                <small>{t("pumpState")}</small>
                <b role="status">{t(on ? "on" : "off")}</b>
              </div>
              <span className="status-dot" />
            </div>
            {group(
              [
                [true, t("auto")],
                [false, t("manual")],
              ],
              auto,
              (v) => {
                A(v);
                B(false);
              },
            )}
            {!auto && (
              <button
                className={"pump-action " + (on ? "stop" : "start")}
                disabled={blocked}
                onClick={() => B(!manual)}
              >
                <Power />
                {t(on ? "stop" : "start")}
              </button>
            )}
            <p className="simulation-note">
              <Info />
              {t("notice")}
            </p>
          </section>
          <section className="weather-panel panel">
            <div className="panel-title">
              <h2>{t("weather")}</h2>
            </div>
            <small className="panel-subtitle">
              {live ? "OpenWeather" : t("sim")} · {clock(w?.time, true)}
            </small>
            {currentStatus(w, now) === "ok" ? (
              <>
                <div className="weather">
                  <div className="weather-main">
                    {IconWeather && <IconWeather size={40} />}
                    <b>{fmt(w.temp)}°C</b>
                  </div>
                  <small className="weather-details">
                    <span>
                      {t("air")} <strong>{fmt(w.humidity)}%</strong>
                    </span>
                    <span>
                      {t("wind")} <strong>{fmt(w.wind)} km/h</strong>
                    </span>
                  </small>
                </div>
                <p className="weather-condition">
                  {(lang === 0 && w.description) ||
                    t(IconWeather ? w.condition : "unknown")}
                </p>
                <div className="forecast-header">
                  <strong>{t("forecast")}</strong>
                  <small>{t("nextHours")}</small>
                </div>
                {ws === "ok" ? (
                  <div className="slots">
                    {w.slots.map((v, i) => (
                      <div key={v.time} className={i === 0 ? "next-slot" : ""}>
                        <small>{clock(v.time)}</small>
                        <CloudRain />
                        <b>{fmt(v.pop, p.rain)}%</b>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="empty-state">{t(ws)}</p>
                )}
              </>
            ) : (
              <p className="empty-state">{t(ws)}</p>
            )}
          </section>
          <History
            rows={Array.isArray(f?.history) ? f.history : []}
            t={t}
            clock={clock}
            p={p}
          />
          <section className="alerts panel">
            <div className="alerts-title">
              <h2>
                <Bell />
                {t("alerts")}
              </h2>
            </div>
            <div className="alerts-list">
              {alerts.length ? (
                alerts.map((a) => (
                  <p key={a}>
                    <CircleAlert />
                    {a}
                  </p>
                ))
              ) : (
                <p className="alert-good">
                  <CheckCircle2 />
                  {t("clear")}
                </p>
              )}
            </div>
            <div className="tools">
              <button
                className="button-secondary"
                onClick={() => connection.current.showModal()}
              >
                <Radio />
                {t("connections")}
              </button>
              <button
                className="button-secondary"
                onClick={() => dialog.current.showModal()}
              >
                <SlidersHorizontal />
                {t("settings")}
              </button>
            </div>
          </section>
        </div>
      </main>
      <footer>
        <span>AquaSense AI</span>
        <span>{t("prototype")}</span>
      </footer>
      <dialog
        className="connection-dialog"
        ref={connection}
        aria-label={t("connections")}
      >
        <h2>{t("connections")}</h2>
        <p>{offline ? t("standalone") : t("setup")}</p>
        <div className="connection-block">
          <strong>ThingSpeak · {live ? t(fs) : t("demo")}</strong>
          <p>
            THINGSPEAK_CHANNEL_ID
            <br />
            THINGSPEAK_READ_KEY
          </p>
        </div>
        <div className="connection-block">
          <strong>OpenWeather · {live ? t(ws) : t("demo")}</strong>
          <p>
            OPENWEATHER_KEY
            <br />
            WEATHER_CITY
          </p>
        </div>
        <div className="tools">
          <button onClick={() => connection.current.close()}>
            {t("close")}
          </button>
          {!offline && (
            <button
              className="save"
              disabled={busy}
              onClick={() => {
                connection.current.close();
                if (live) {
                  D(null);
                  C(cycle + 1);
                } else switchMode(true);
              }}
            >
              {live ? t("refresh") : t("live")}
            </button>
          )}
        </div>
      </dialog>
      <dialog
        onClose={(e) => e.currentTarget.querySelector("form").reset()}
        ref={dialog}
        aria-label={t("settings")}
      >
        <form
          key={JSON.stringify(p)}
          onSubmit={(e) => {
            e.preventDefault();
            const a = Object.fromEntries(new FormData(e.target));
            a.soil = +a.soil;
            a.rain = +a.rain;
            a.crop = a.crop.trim();
            a.type = a.type.trim();
            if (validProfile(a)) {
              P(a);
              B(false);
              dialog.current.close();
              try {
                localStorage[live ? "fieldProfile" : "profile"] =
                  JSON.stringify(a);
              } catch {}
            }
          }}
        >
          <h2>
            {t("settings")} · {live ? t("live") : t("demo")}
          </h2>
          <p>
            {t("illustration")} {t("rule")}
          </p>
          {["crop", "type", "soil", "rain"].map((k) => (
            <label key={k}>
              {k === "rain" ? t("pop") : t(k)}
              {["soil", "rain"].includes(k) ? " · " + t("limit") : ""}{" "}
              {["soil", "rain"].includes(k) && " (%)"}
              <input
                required
                name={k}
                defaultValue={p[k]}
                {...(typeof p[k] === "number"
                  ? { type: "number", min: 1, max: 100, step: 1 }
                  : { maxLength: 32, pattern: ".*\\S.*" })}
              />
            </label>
          ))}
          <div className="tools">
            <button className="save">{t("save")}</button>
            <button
              type="button"
              onClick={(e) => {
                for (const k in defaults)
                  e.target.form.elements[k].value =
                    live && ["crop", "type"].includes(k) ? p[k] : defaults[k];
              }}
            >
              {t("reset")}
            </button>
            <button type="button" onClick={() => dialog.current.close()}>
              {t("close")}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
