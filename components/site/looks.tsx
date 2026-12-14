"use client";

import { LOOKS, type Look } from "./config";
import { LOOK_LABEL, LookIcon, setLook, useLook } from "./look";

/*
  Choose your look, as the app's onboarding asks it (src/onboarding/
  ThemePick.tsx): each look drawn as a tiny Search tab, the chosen card
  lifted and ringed in lapis. Picking one recolours this whole page, as
  picking one in the app recolours the app.

  Each drawing keeps its own look's colours whatever the page is in, so
  they are written here from tokens.ts rather than read from the page.
*/
const PAL = {
  light: {
    paper: "#f6f4ef",
    surface: "#fcfbf8",
    ink: "#1e356f",
    inkSoft: "#56679a",
    inkFaint: "#98a3c0",
    lapis: "#2a4a8b",
    verdigris: "#34705f",
  },
  dark: {
    paper: "#131722",
    surface: "#1b2130",
    ink: "#e9e7e1",
    inkSoft: "#a2a9b8",
    inkFaint: "#6b7385",
    lapis: "#7fa0dc",
    verdigris: "#6fb6a4",
  },
};
const FLOWER = { top: "#a9b3dc", mid: "#d2cee7", low: "#f3dccf", ink: "#172457", soft: "#454f82", card: "#fbf7f2" };
const FLOWERS = ["#FBF7EE", "#C9B8EE", "#F4C7D0", "#8B7BD8", "#F5CF7A"];
const WORDS = [
  { word: "بيت", top: 0.03, left: 0.06, size: 13 },
  { word: "مسجد", top: 0.27, left: 0.6, size: 14 },
  { word: "قلم", top: 0.62, left: 0.08, size: 12 },
  { word: "نجم", top: 0.76, left: 0.64, size: 13 },
];
const LINES: Record<Look, string> = {
  flower: "Soft skies and a garden",
  light: "Calm paper and ink",
  dark: "Easy on the eyes at night",
};

function Mini({ look }: { look: Look }) {
  const w = 100;
  const h = 190;
  const pal = look === "dark" ? PAL.dark : PAL.light;
  const ink = look === "flower" ? FLOWER.ink : pal.ink;
  const soft = look === "flower" ? FLOWER.soft : pal.inkFaint;
  const bar = look === "flower" ? "rgba(251,247,242,0.7)" : pal.surface;
  const id = `mini-${look}`;
  const peak = look === "dark" ? 0.26 : 0.42;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={look === "flower" ? FLOWER.top : pal.paper} />
          <stop offset="0.6" stopColor={look === "flower" ? FLOWER.mid : pal.paper} />
          <stop offset="1" stopColor={look === "flower" ? FLOWER.low : pal.paper} />
        </linearGradient>
        {(
          [
            ["lapis", pal.lapis],
            ["mist", pal.inkSoft],
            ["teal", pal.verdigris],
          ] as const
        ).map(([k, c]) => (
          <radialGradient key={k} id={`${id}-${k}`} cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor={c} stopOpacity={peak} />
            <stop offset="0.6" stopColor={c} stopOpacity={peak * 0.36} />
            <stop offset="1" stopColor={c} stopOpacity={0} />
          </radialGradient>
        ))}
      </defs>
      <rect width={w} height={h} fill={`url(#${id})`} />
      {look === "flower" ? null : (
        <>
          <circle cx={w * 0.15} cy={h * 0.02} r={w * 0.85} fill={`url(#${id}-lapis)`} />
          <circle cx={w * 0.95} cy={h * 0.92} r={w * 0.75} fill={`url(#${id}-mist)`} />
          <circle cx={-w * 0.05} cy={h * 0.5} r={w * 0.5} fill={`url(#${id}-teal)`} />
          {WORDS.map((x) => (
            <text
              key={x.word}
              x={x.left * w}
              y={x.top * h + x.size * 0.9}
              fontSize={x.size * 0.5}
              fill={pal.lapis}
              opacity={look === "dark" ? 0.16 : 0.2}
              fontFamily="var(--font-amiri), serif"
            >
              {x.word}
            </text>
          ))}
        </>
      )}
      <rect x={w * 0.22} y={h * 0.08} width={w * 0.56} height={2.5} rx={1.25} fill={ink} opacity={0.75} />
      <rect x={w * 0.34} y={h * 0.08 + 4.5} width={w * 0.32} height={1.75} rx={0.9} fill={soft} opacity={0.7} />
      <rect x={w * 0.08} y={h * 0.18} width={w * 0.84} height={h * 0.07} rx={h * 0.035} fill={bar} />
      <circle cx={w * 0.16} cy={h * 0.215} r={1.6} stroke={soft} strokeWidth={0.6} fill="none" />
      {[0, 1, 2].map((i) => {
        const y = h * (0.33 + i * 0.15);
        return (
          <g key={i}>
            <rect x={w * 0.1} y={y} width={w * 0.5} height={1.75} rx={0.9} fill={look === "dark" ? pal.lapis : ink} opacity={0.55} />
            <rect x={w * 0.25} y={y + 4.5} width={w * 0.65} height={2.5} rx={1.25} fill={ink} opacity={0.8} />
            <rect x={w * 0.1} y={y + 10} width={w * 0.3} height={1.5} rx={0.75} fill={soft} opacity={0.6} />
          </g>
        );
      })}
      {look === "flower"
        ? [0.12, 0.3, 0.5, 0.7, 0.88].map((x, i) => {
            const cx = w * x;
            const cy = h * (0.86 - (i % 2) * 0.03);
            const r = w * 0.06;
            return (
              <g key={x}>
                <path d={`M${cx} ${cy}L${cx} ${h}`} stroke="#5E8B4A" strokeWidth={0.5} />
                {[0, 72, 144, 216, 288].map((a) => (
                  <ellipse
                    key={a}
                    cx={cx}
                    cy={cy - r * 0.55}
                    rx={r * 0.42}
                    ry={r * 0.58}
                    fill={FLOWERS[i]}
                    transform={`rotate(${a} ${cx} ${cy})`}
                  />
                ))}
                <circle cx={cx} cy={cy} r={r * 0.2} fill="#E39A2E" />
              </g>
            );
          })
        : null}
      <rect x={w * 0.08} y={h * 0.9} width={w * 0.84} height={h * 0.06} rx={h * 0.03} fill={bar} opacity={0.95} />
    </svg>
  );
}

export function LookCards() {
  const look = useLook();
  return (
    <div className="looks" role="radiogroup" aria-label="Look">
      {LOOKS.map((l) => (
        <button key={l} type="button" role="radio" aria-checked={look === l} className="look-card" onClick={() => setLook(l)}>
          <span className="look-card__frame">
            <span className="look-card__mini" style={{ display: "block" }}>
              <Mini look={l} />
            </span>
          </span>
          <span className="look-card__name">
            <LookIcon look={l} size={16} />
            {LOOK_LABEL[l]}
          </span>
          <span className="look-card__line">{LINES[l]}</span>
        </button>
      ))}
    </div>
  );
}
