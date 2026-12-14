"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

/*
  The prayer widgets and the Live Activity (src/widgets/layouts.tsx), drawn
  on the sky of the hour (tokens.ts WIDGET_SKIES): night before Fajr, then
  Fajr, Dhuhr, Asr, Maghrib and Isha. Pick an hour and the whole section
  takes that sky, the way the widget does through the day. It opens on the
  hour it is where you are.

  The times are an example day, not a prayer timetable.
*/
const SKIES = [
  { top: "#1b1f45", low: "#33326b", ink: "#f4f2fb", soft: "#b9b6dc", glow: "#f1d27a" },
  { top: "#97a3d2", low: "#f1d2c2", ink: "#16203a", soft: "#3f4a68", glow: "#9c454d" },
  { top: "#7fa9e4", low: "#dce8f2", ink: "#16202e", soft: "#4c5868", glow: "#2a4a8b" },
  { top: "#f0d08e", low: "#c9d2b4", ink: "#1f2116", soft: "#4e513f", glow: "#8c6216" },
  { top: "#e7a9a6", low: "#7c76b4", ink: "#221a2a", soft: "#4f4459", glow: "#f6f4ef" },
  { top: "#2b2d63", low: "#4b4888", ink: "#f7f5fc", soft: "#d9d6ee", glow: "#f1d27a" },
];
const HOURS = ["Before Fajr", "Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
const NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
const ARABIC = ["الفجر", "الظهر", "العصر", "المغرب", "العشاء"];
/* Minutes after midnight, an example winter day. */
const TIMES = [6 * 60 + 8, 11 * 60 + 58, 13 * 60 + 39, 15 * 60 + 54, 17 * 60 + 40];
/* How long until the next prayer when each hour opens, in seconds, so the countdown has something real to count. */
const LEFT = [
  2 * 3600 + 41 * 60 + 12,
  3 * 3600 + 12 * 60 + 40,
  1 * 3600 + 18 * 60 + 5,
  42 * 60 + 31,
  1 * 3600 + 23 * 60 + 9,
  9 * 3600 + 4 * 60 + 50,
];

const clock = (m: number) => {
  const h = Math.floor(m / 60) % 24;
  return `${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
const span = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const x = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}` : `${m}:${String(x).padStart(2, "0")}`;
};

/* The SF Symbols the widget uses for each prayer, drawn plainly. */
function Symbol({ i, size = 13 }: { i: number; size?: number }) {
  const p: ReactNode[] = [
    <g key="0">
      <path d="M3 18h18" />
      <path d="M7 18a5 5 0 0 1 10 0z" fill="currentColor" />
      <path d="M12 5v3M5.6 9.6l1.6 1.6M18.4 9.6l-1.6 1.6" />
    </g>,
    <g key="1">
      <circle cx="12" cy="12" r="4.5" fill="currentColor" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" />
    </g>,
    <g key="2">
      <circle cx="12" cy="10" r="4" fill="currentColor" />
      <path d="M12 2.5v1.5M4.5 10H6M18 10h1.5M6.7 4.7l1 1M17.3 4.7l-1 1M4 17h16M6 20.5h12" />
    </g>,
    <g key="3">
      <path d="M3 17h18M7 17a5 5 0 0 1 10 0z" fill="currentColor" />
      <path d="M12 4v4M9.5 6.5L12 9l2.5-2.5" />
      <path d="M6 20.5h12" />
    </g>,
    <g key="4">
      <path d="M17.5 14A7 7 0 1 1 10 4.5a5.5 5.5 0 0 0 7.5 9.5z" fill="currentColor" />
      <path d="M18 3.5v3M16.5 5h3M20.5 9v2M19.5 10h2" />
    </g>,
  ];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {p[i]}
    </svg>
  );
}

function hourNow(): number {
  const d = new Date();
  const m = d.getHours() * 60 + d.getMinutes();
  let h = 0;
  TIMES.forEach((t, i) => {
    if (m >= t) h = i + 1;
  });
  return h;
}

export function WidgetsSection({ children }: { children: ReactNode }) {
  const [hour, setHour] = useState(4);
  const [left, setLeft] = useState(LEFT[4]);
  const [still, setStill] = useState(true);
  const [hijri, setHijri] = useState("");

  /* The visitor's own hour and date are only known in the browser, so they land one frame after hydration. */
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const h = hourNow();
      setHour(h);
      setLeft(LEFT[h]);
      setStill(matchMedia("(prefers-reduced-motion: reduce)").matches);
      /* The Lock Screen widget's first line is the Hijri date (src/lib/time.ts). */
      try {
        setHijri(
          new Intl.DateTimeFormat("en-GB-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric" })
            .format(new Date())
            .replace(/\s*AH$/, ""),
        );
      } catch {}
    });
    return () => cancelAnimationFrame(id);
  }, []);
  useEffect(() => {
    if (still) return;
    const id = setInterval(() => setLeft((s) => (s > 1 ? s - 1 : LEFT[hour])), 1000);
    return () => clearInterval(id);
  }, [still, hour]);

  const sky = SKIES[hour];
  const current = hour - 1;
  const next = hour === 5 ? 0 : hour;
  const style = { "--w-top": sky.top, "--w-low": sky.low, "--w-ink": sky.ink, "--w-soft": sky.soft, "--w-glow": sky.glow } as CSSProperties;

  return (
    <section id="widgets" className="sky-sec" style={style} aria-labelledby="widgets-title">
      <div className="wrap split">
        <div className="split__text">
          {children}
          <div className="hours" role="group" aria-label="Show the widgets at">
            {HOURS.map((h, i) => (
              <button
                key={h}
                type="button"
                aria-pressed={i === hour}
                onClick={() => {
                  setHour(i);
                  setLeft(LEFT[i]);
                }}
              >
                {h}
              </button>
            ))}
          </div>
        </div>

        <div
          className="wg-stage"
          role="img"
          aria-label={`The Durus prayer widgets at ${HOURS[hour]}: next prayer ${NAMES[next]} at ${clock(TIMES[next])}, with a countdown, today's five times, and the Live Activity in the Dynamic Island`}
        >
          <div className="wg wg--m" aria-hidden="true">
            <div className="wg__next">
              <span className="wg__place">
                <Symbol i={next} />
                LONDON
              </span>
              <span className="wg__name">{NAMES[next]}</span>
              <span className="wg__time">{clock(TIMES[next])}</span>
              <span className="wg__count">{span(left)}</span>
              <span className="wg__dots">
                {NAMES.map((n, i) => (
                  <i key={n} data-past={i <= current && i !== next} data-next={i === next} />
                ))}
              </span>
            </div>
            <div className="wg__list">
              {NAMES.map((n, i) => (
                <span key={n} className="wg__row" data-next={i === next} data-past={i <= current && i !== next}>
                  <span>{n}</span>
                  <time>{clock(TIMES[i])}</time>
                </span>
              ))}
            </div>
          </div>

          <div
            className="wg wg--s"
            aria-hidden="true"
            style={{
              alignItems: "center",
              textAlign: "center",
              justifyContent: "center",
              gap: 4,
              background: "linear-gradient(160deg, var(--w-top), var(--w-low))",
            }}
          >
            <span style={{ color: "var(--w-glow)" }}>
              <Symbol i={next} size={18} />
            </span>
            <span className="wg__ar" style={{ marginTop: 0, textAlign: "center", fontSize: 38 }} lang="ar">
              {ARABIC[next]}
            </span>
            <span className="wg__time" style={{ fontSize: 13 }}>
              {NAMES[next]} {clock(TIMES[next])}
            </span>
            <span className="wg__count" style={{ fontSize: 18 }}>
              {span(left)}
            </span>
          </div>

          <div className="lock" aria-hidden="true">
            <span className="lock__clock">{clock((TIMES[next] - Math.ceil(left / 60) + 1440) % 1440).replace(/ [AP]M$/, "")}</span>
            <span className="lock__rect">
              <b>{hijri || NAMES[next]}</b>
              <span>
                {NAMES[next]} at {clock(TIMES[next])}
              </span>
              <span>
                in{" "}
                {Math.floor(left / 3600) > 0
                  ? `${Math.floor(left / 3600)} hr ${Math.floor((left % 3600) / 60)} min`
                  : `${Math.ceil(left / 60)} min`}
              </span>
            </span>
          </div>

          <div className="island" aria-hidden="true">
            <Symbol i={next} size={16} />
            <span>{NAMES[next]}</span>
            <time>{span(left)}</time>
          </div>
        </div>
      </div>
    </section>
  );
}
