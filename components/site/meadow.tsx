import type { CSSProperties } from "react";

/*
  The app's garden, for the web. Ported from the iOS app's onboarding
  (src/onboarding/Quiet.tsx STEMS, Stem, Petal; Garden.tsx Flower, Bell,
  GlassGrid; Hybrid.tsx Meadow), with the same formulas and the same
  numbers, so the field stands where it stands in the app.

  Drawn on the server as plain SVG and moved by CSS: each stem grows up
  out of the ground once, the whole meadow sways on a slow sine, petals
  drift down. The one moving part that needs script, a soft stir where the
  pointer passes, is ./wind.tsx. Under reduced motion every stem is fully
  grown and still, and no petals fall.

  Colours are CSS variables (--m0 to --m5, --stem, --heart, --pollen,
  --bell), so the meadow takes each look's colours.
*/

/* Quiet.tsx STEMS, extended past the app's 35 with the same formula, for wider screens. */
export function stem(k: number) {
  const r1 = ((k * 7919) % 97) / 97;
  const r2 = ((k * 104729) % 89) / 89;
  const r3 = ((k * 1299709) % 83) / 83;
  return {
    x: 0.04 + ((k * 0.381966) % 1) * 0.92,
    tall: 0.1 + r1 * 0.3,
    r: 11 + r2 * 16,
    rot: r3 * 60 - 30,
    color: k % 6,
    bell: k % 3 === 1,
  };
}

/* Garden.tsx Flower: five petals, a pale heart and six short strokes. */
function FlowerHead({ r, rot, color }: { r: number; rot: number; color: number }) {
  const fill = `var(--m${color})`;
  return (
    <g transform={`rotate(${rot.toFixed(1)})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse
          key={a}
          cx={0}
          cy={-r * 0.55}
          rx={r * 0.42}
          ry={r * 0.58}
          fill={fill}
          stroke={fill}
          strokeWidth={0.6}
          transform={`rotate(${a})`}
        />
      ))}
      <circle r={r * 0.16} fill="var(--pollen)" />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <path
          key={a}
          d={`M0 0L0 ${(-r * 0.3).toFixed(2)}`}
          stroke="var(--heart)"
          strokeWidth={1.4}
          strokeLinecap="round"
          transform={`rotate(${a})`}
        />
      ))}
    </g>
  );
}

/* Quiet.tsx Stem's bell. */
function BellHead({ r, rot, color }: { r: number; rot: number; color: number }) {
  return (
    <g transform={`rotate(${rot.toFixed(1)})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse
          key={a}
          cx={0}
          cy={-r * 0.5}
          rx={r * 0.46}
          ry={r * 0.56}
          fill={`var(--m${color})`}
          opacity={0.9}
          transform={`rotate(${a})`}
        />
      ))}
      <circle r={r * 0.2} fill="var(--bell)" />
    </g>
  );
}

export function Head({ k, size }: { k: number; size?: number }) {
  const s = stem(k);
  const r = size ?? s.r;
  const box = r * 2.4;
  return (
    <svg className="st__head" viewBox={`${-box / 2} ${-box / 2} ${box} ${box}`} aria-hidden="true">
      {s.bell ? <BellHead r={r} rot={s.rot} color={s.color} /> : <FlowerHead r={r} rot={s.rot} color={s.color} />}
    </svg>
  );
}

/*
  One stem. Its height is a share of the box the meadow stands in (a
  container, so 100cqh is that box), exactly as the app's is a share of
  the screen: tall x short x height.
*/
function Stem({ k, short }: { k: number; short: number }) {
  const s = stem(k);
  const style = {
    "--x": s.x.toFixed(4),
    "--r": s.r.toFixed(2),
    "--stem-h": (s.tall * short).toFixed(4),
    "--delay": `${(k % 7) * 110}ms`,
    "--k": k,
  } as CSSProperties;
  const lean = k % 2 ? 6 : -6;
  return (
    <div className={`st${k >= 70 ? " st--t3" : k >= 35 ? " st--t2" : ""}`} style={style} data-stem={k}>
      <div className="st__grow">
        <svg className="st__stalk" viewBox="0 0 20 100" preserveAspectRatio="none" aria-hidden="true">
          <path d={`M10 100Q${10 + lean} 50 10 0`} vectorEffect="non-scaling-stroke" />
        </svg>
        <Head k={k} />
      </div>
    </div>
  );
}

/* Quiet.tsx PETALS. */
const PETAL_COLORS = ["var(--p0)", "var(--p1)", "var(--p2)", "var(--p3)"];
function Petal({ k }: { k: number }) {
  const ms = 9000 + ((k * 3779) % 7000);
  const size = 9 + ((k * 31) % 9);
  const style = {
    "--x": (((k * 0.618034) % 1) * 1.1 - 0.05).toFixed(4),
    "--ms": `${ms}ms`,
    "--sway": `${ms / 4}ms`,
    "--delay": `${(k * 1373) % 9000}ms`,
    "--spin": k % 2 ? "540deg" : "-540deg",
    "--size": `${size}px`,
  } as CSSProperties;
  return (
    <span className="pt" style={style} aria-hidden="true">
      <span className="pt__sway">
        <svg width={size * 2} height={size * 2} viewBox={`0 0 ${size * 2} ${size * 2}`}>
          <ellipse cx={size} cy={size} rx={size * 0.55} ry={size} fill={PETAL_COLORS[k % 4]} />
        </svg>
      </span>
    </span>
  );
}

/*
  The meadow and its sky. `stems`: how many stand (35 is the app's
  onboarding meadow; 21 is the Flower theme's ground; the hero adds two
  more tiers that only show on wider screens). `short`: the app's height
  share. `petals`: how many drift. `wind`: answer the pointer.
*/
export function Meadow({
  stems = 35,
  short = 0.46,
  petals = 9,
  wind = false,
  tiles = true,
  className = "",
}: {
  stems?: number;
  short?: number;
  petals?: number;
  wind?: boolean;
  tiles?: boolean;
  className?: string;
}) {
  return (
    <div className={`garden ${className}`} aria-hidden="true">
      <div className="garden__sky" />
      <div className="garden__petals">
        {Array.from({ length: petals }, (_, k) => (
          <Petal key={k} k={k} />
        ))}
      </div>
      <div className="garden__meadow" data-meadow={wind ? "wind" : undefined}>
        {Array.from({ length: stems }, (_, k) => (
          <Stem key={k} k={k} short={short} />
        ))}
      </div>
      {tiles ? <div className="garden__tiles" /> : null}
    </div>
  );
}
