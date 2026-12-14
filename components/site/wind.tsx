"use client";

import { useEffect } from "react";

/*
  Run the pointer through the flowers and they stir: the app's Rustle
  (components/FlowerGround.tsx) and Stem wind (onboarding/Quiet.tsx), with
  the same numbers. While the pointer moves over the meadow's band, stems
  near it sway a few degrees, each at its own pace and phase, more the
  nearer they stand; when it stops they settle over a couple of seconds.

  Nothing runs until the pointer is in the band, and the frame loop stops
  once the flowers are still again. Off under reduced motion.
*/
const BAND = 0.32;

type S = { el: HTMLElement; x: number; give: number; pace: number; phase: number };

export function Wind() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const meadows = Array.from(document.querySelectorAll<HTMLElement>('[data-meadow="wind"]'));
    const offs: (() => void)[] = [];

    for (const meadow of meadows) {
      const host = meadow.closest<HTMLElement>("section") ?? meadow;
      let stems: S[] = [];
      let windX = -1000;
      let targetX = -1000;
      let stir = 0;
      let stirTo = 0;
      let t = 0;
      let last = 0;
      let raf = 0;
      let lastMove = 0;

      const measure = () => {
        const box = meadow.getBoundingClientRect();
        stems = Array.from(meadow.querySelectorAll<HTMLElement>("[data-stem]"))
          .filter((el) => el.offsetParent !== null)
          .map((el) => {
            const k = Number(el.dataset.stem);
            const r = el.getBoundingClientRect();
            return {
              el,
              x: r.left + r.width / 2 - box.left,
              give: 3 + ((k * 37) % 5),
              pace: 4.5 + ((k * 53) % 7) * 0.45,
              phase: (k * 2.399) % 6.283,
            };
          });
      };

      const frame = (now: number) => {
        const dt = Math.min(0.05, (now - (last || now)) / 1000);
        last = now;
        if (now - lastMove > 250) stirTo = 0;
        /* Rises over about 0.7 s, settles over about 2.6 s, as in the app. */
        stir += (stirTo - stir) * (1 - Math.exp(-dt / (stirTo > stir ? 0.25 : 0.9)));
        windX += (targetX - windX) * (1 - Math.exp(-dt / 0.18));
        t += dt;
        for (const s of stems) {
          const d = (s.x - windX) / 120;
          const near = Math.exp(-d * d);
          s.el.style.setProperty("--w", `${(stir * near * s.give * Math.sin(t * s.pace + s.phase)).toFixed(2)}deg`);
        }
        if (stir < 0.002 && stirTo === 0) {
          for (const s of stems) s.el.style.removeProperty("--w");
          raf = 0;
          last = 0;
          return;
        }
        raf = requestAnimationFrame(frame);
      };

      const move = (e: PointerEvent) => {
        const box = meadow.getBoundingClientRect();
        if (e.clientY < box.bottom - box.height * BAND || e.clientY > box.bottom) return;
        const x = e.clientX - box.left;
        if (!raf) {
          measure();
          if (stir < 0.01) windX = x;
          raf = requestAnimationFrame(frame);
        }
        targetX = x;
        stirTo = 0.8;
        lastMove = performance.now();
      };

      host.addEventListener("pointermove", move, { passive: true });
      offs.push(() => {
        host.removeEventListener("pointermove", move);
        if (raf) cancelAnimationFrame(raf);
      });
    }
    return () => offs.forEach((f) => f());
  }, []);
  return null;
}
