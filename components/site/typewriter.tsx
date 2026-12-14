"use client";

import { useEffect, useState } from "react";

/*
  The search bar's example searches, typing themselves in: the app's
  components/Typewriter.tsx, with its timings and the first of its
  examples in order. Under reduced motion it holds the first one.
*/
const EXAMPLES = [
  "Surah about the battle of Badr",
  "I feel anxious",
  "The story of Yusuf",
  "When I can't sleep",
  "Verses about patience",
  "2:255",
  "Feeling far from Allah",
  "Verses about my parents",
  "Surah Al-Mulk",
  "When I'm grieving",
  "The last ten surahs",
  "Verses about gratitude",
];

const TYPE_MS = 55;
const ERASE_MS = 28;
const HOLD_MS = 1500;

export function Typewriter() {
  const [still, setStill] = useState(true);
  const [i, setI] = useState(0);
  const [n, setN] = useState(EXAMPLES[0].length);
  const [erasing, setErasing] = useState(false);

  useEffect(() => {
    const q = matchMedia("(prefers-reduced-motion: reduce)");
    const set = () => setStill(q.matches);
    set();
    q.addEventListener("change", set);
    return () => q.removeEventListener("change", set);
  }, []);

  useEffect(() => {
    if (still) return;
    const text = EXAMPLES[i];
    let id: ReturnType<typeof setTimeout>;
    if (!erasing && n < text.length) id = setTimeout(() => setN(n + 1), TYPE_MS);
    else if (!erasing) id = setTimeout(() => setErasing(true), HOLD_MS);
    else if (n > 0) id = setTimeout(() => setN(n - 1), ERASE_MS);
    else
      id = setTimeout(() => {
        setErasing(false);
        setI((i + 1) % EXAMPLES.length);
      }, 300);
    return () => clearTimeout(id);
  }, [still, i, n, erasing]);

  return (
    <>
      {EXAMPLES[i].slice(0, n)}
      {still ? null : <span className="caret" />}
    </>
  );
}
