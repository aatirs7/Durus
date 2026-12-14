"use client";

import { useRef, useState } from "react";

/*
  One Quranic Words question, as src/app/words.tsx asks it: the Arabic,
  "Think of the meaning first", then the meanings to choose from; the
  answer turns teal, a wrong pick clay, and the line under says where the
  word was heard.

  The word is the app's lemma 12, رَبِّ, its first ayah Al-Faatiha 1:2.
  The meanings are each lemma's gloss as the app resolves it, Quran.com's
  word by word meaning at the lemma's gloss reference (12: 26:109:10,
  261: 31:25:10, 154: 2:131:9, 94: 7:70:9). The sound is the app's own
  file for the word, from Quran.com's audio.
*/
const WORD = { face: "رَبِّ", heard: "Al-Faatiha 1:2", audio: "https://audio.qurancdn.com/wbw/026_109_010.mp3" };
const OPTIONS = [
  { id: 261, text: "All praises" },
  { id: 12, text: "(the) Lord" },
  { id: 154, text: "(of) the worlds" },
  { id: 94, text: "worship" },
];
const ANSWER = 12;

export function LearnQuiz() {
  const [shown, setShown] = useState(false);
  const [chosen, setChosen] = useState<number | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);

  const listen = () => {
    audio.current ??= new Audio(WORD.audio);
    audio.current.currentTime = 0;
    void audio.current.play().catch(() => undefined);
  };

  return (
    <div className="ln">
      <span className="ln__back">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M15 5l-7 7 7 7" />
        </svg>
        Leave
      </span>
      <div className="ln__q">
        <span className="ln__eyebrow">What does this mean?</span>
        <span className="ln__face" lang="ar">
          {WORD.face}
        </span>
        <button type="button" className="pill glass ln__listen" onClick={listen} style={{ cursor: "pointer" }}>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--lapis)"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4z" />
            <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
          </svg>
          Listen
        </button>
        {shown ? (
          <div className="ln__opts" role="group" aria-label="Meanings">
            {OPTIONS.map((o) => {
              const tint = chosen === null ? undefined : o.id === ANSWER ? "right" : o.id === chosen ? "wrong" : undefined;
              return (
                <button
                  key={o.id}
                  type="button"
                  className="ln__opt glass"
                  data-tint={tint}
                  disabled={chosen !== null}
                  onClick={() => setChosen(o.id)}
                >
                  {o.text}
                </button>
              );
            })}
          </div>
        ) : (
          <p style={{ color: "var(--ink-faint)" }}>Think of the meaning first.</p>
        )}
        <p className="ln__heard" aria-live="polite">
          {chosen !== null ? `Heard in ${WORD.heard}` : ""}
        </p>
      </div>
      <div className="ln__foot">
        {!shown ? (
          <button type="button" className="ln__cta ln__cta--primary" onClick={() => setShown(true)}>
            Show the meanings
          </button>
        ) : chosen === null ? (
          <button type="button" className="ln__cta glass" disabled style={{ color: "var(--ink-faint)", cursor: "default" }}>
            Choose one
          </button>
        ) : (
          <button
            type="button"
            className="ln__cta ln__cta--primary"
            onClick={() => {
              setChosen(null);
              setShown(false);
            }}
          >
            Continue
          </button>
        )}
        <span className="ln__credit">Quran data provided by Quran Foundation</span>
      </div>
    </div>
  );
}
