"use client";

import { useEffect, useRef } from "react";
import { SAMPLE } from "@/lib/site/quran-sample";

/*
  The Ayah Field from the Progress tab: every ayah of the Quran as one
  square dot, in mushaf order, each juz starting on a fresh row with a
  small gap above it. layoutField is the app's src/onboarding/field.ts,
  line for line. Colours are the app's: rule for not yet, saffron for
  memorized, teal for understood.

  Drawn on a canvas (6,236 dots), redrawn on resize and when the look
  changes. The marked surahs are an example learner: Al-Faatiha, Al-Kahf,
  Yaseen, Al-Mulk and Juz 30 memorized, the last twelve surahs and
  Al-Faatiha also understood.
*/

function juzSizes(starts: readonly number[], total: number): number[] {
  return starts.map((s, i) => (i + 1 < starts.length ? starts[i + 1] : total) - s);
}
function heightFor(sizes: number[], cols: number, pitch: number, gap: number) {
  let rows = 0;
  for (const n of sizes) rows += Math.ceil(n / cols);
  return rows * pitch + (sizes.length - 1) * gap;
}
function layoutField(width: number, height: number, starts: readonly number[], total: number) {
  const sizes = juzSizes(starts, total);
  let pitch = 12;
  let cols = 1;
  let gap = 0;
  for (; pitch > 1; pitch -= 0.25) {
    cols = Math.max(1, Math.floor(width / pitch));
    gap = Math.max(1, pitch * 0.9);
    if (heightFor(sizes, cols, pitch, gap) <= height) break;
  }
  const dot = Math.max(1, pitch * 0.72);
  const left = (width - cols * pitch) / 2 + pitch / 2;
  const x = new Float32Array(total);
  const y = new Float32Array(total);
  let top = pitch / 2;
  let i = 0;
  sizes.forEach((n, j) => {
    if (j > 0) top += gap;
    for (let k = 0; k < n; k++, i++) {
      x[i] = left + (k % cols) * pitch;
      y[i] = top + Math.floor(k / cols) * pitch;
    }
    top += Math.ceil(n / cols) * pitch;
  });
  return { dot, x, y };
}

const range = (n: number) => {
  const s = SAMPLE.surahs[n - 1];
  return [s.start, s.start + s.ayahs] as const;
};
const MEMORIZED = [range(1), range(18), range(36), range(67), [SAMPLE.juzStarts[29], SAMPLE.total] as const];
const UNDERSTOOD = [range(1), [SAMPLE.surahs[102].start, SAMPLE.total] as const];
const inAny = (i: number, rs: readonly (readonly [number, number])[]) => rs.some(([a, b]) => i >= a && i < b);

export function AyahField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const draw = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const css = getComputedStyle(canvas);
      const colors = {
        base: css.getPropertyValue("--rule").trim(),
        m: css.getPropertyValue("--saffron").trim(),
        u: css.getPropertyValue("--verdigris").trim(),
      };
      const L = layoutField(width, height, SAMPLE.juzStarts, SAMPLE.total);
      const h = L.dot / 2;
      for (const key of ["base", "m", "u"] as const) {
        ctx.fillStyle = colors[key];
        ctx.beginPath();
        for (let i = 0; i < SAMPLE.total; i++) {
          const pick = key === "base" ? true : key === "m" ? inAny(i, MEMORIZED) : inAny(i, UNDERSTOOD);
          if (pick) ctx.rect(L.x[i] - h, L.y[i] - h, L.dot, L.dot);
        }
        ctx.fill();
      }
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    const mo = new MutationObserver(() => requestAnimationFrame(draw));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-look"] });
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label="The Ayah Field: all 6,236 ayahs of the Quran as small squares grouped by juz, with Al-Faatiha, Al-Kahf, Yaseen, Al-Mulk and Juz 30 marked memorized"
    />
  );
}
