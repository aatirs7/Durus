import { SAMPLE } from "@/lib/site/quran-sample";
import { Phone, TabBar, TopBar } from "./phone";
import { Typewriter } from "./typewriter";

/*
  The app's screens, rebuilt from its source (src/app/(tabs)/home.tsx,
  src/app/surah/[n].tsx, src/app/(tabs)/barakah.tsx). Quran text is
  Tanzil's, translations and word meanings are Quran.com's, the search
  answer is the app's stored one (lib/site/quran-sample.ts). The words on
  each screen are the app's own. What a learner would have done (the
  prayer times, the place, 2 of 4 practices, Continue Al-Mulk, the reading
  goal) is an example day, not data.
*/

/* The app's Hijri line (src/lib/time.ts), for today. */
function hijriToday(): string | null {
  try {
    return new Intl.DateTimeFormat("en-GB-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric" })
      .format(new Date())
      .replace(/\s*AH$/, "");
  } catch {
    return null;
  }
}

function SearchGlyph() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </svg>
  );
}
function Mic() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3z" />
      <path d="M6 11a6 6 0 0 0 12 0M12 17v3.5" />
    </svg>
  );
}
function Wave() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="var(--lapis)"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M3.5 10.5v3M7.5 7v10M11.5 4v16M15.5 8v8M19.5 10.5v3" />
    </svg>
  );
}
function Play() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
      <path d="M3 1.8v8.4c0 .5.5.8.9.5l6.3-4.2a.6.6 0 0 0 0-1L3.9 1.3c-.4-.3-.9 0-.9.5z" />
    </svg>
  );
}

/* Search, idle: the app opens here. Example searches type themselves into the bar. */
export function SearchIdleScreen() {
  return (
    <Phone label="Durus on iPhone, the Search tab: a search bar under the words What would you like to read?">
      <TopBar title="Assalamu alaikum" sub={hijriToday()} />
      <div className="srch-idle">
        <div className="srch-head">
          <span className="mark" lang="ar">
            دُرُوس
          </span>
          <p>What would you like to read?</p>
        </div>
        <div className="srch-bar glass">
          <SearchGlyph />
          <span className="srch-bar__text" data-hint>
            <Typewriter />
          </span>
          <Wave />
          <Mic />
        </div>
        <span className="pill glass" style={{ marginTop: 16 }}>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--lapis)"
            strokeWidth="1.7"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3.5 5.5c3-1 6-1 8.5 1v13c-2.5-2-5.5-2-8.5-1zM20.5 5.5c-3-1-6-1-8.5 1v13c2.5-2 5.5-2 8.5-1z" />
          </svg>
          Continue Al-Mulk
          <span style={{ color: "var(--ink-faint)" }}>67:1</span>
        </span>
      </div>
      <TabBar on="search" />
    </Phone>
  );
}

/* Search, answered: the stored answer for "I feel anxious". */
export function SearchResultsScreen() {
  const s = SAMPLE.search;
  const [surah, ayah] = s.results;
  return (
    <Phone label="The Search tab answering I feel anxious: Surah Ash-Sharh and ayah 13:28 of Ar-Ra'd, each with a one line reason, Arabic and English">
      <TopBar title="Assalamu alaikum" sub={hijriToday()} />
      <div className="srch-bar glass" style={{ marginTop: 14 }}>
        <SearchGlyph />
        <span className="srch-bar__text">{s.query}</span>
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="var(--ink-faint)" opacity="0.5" />
          <path d="M9 9l6 6M15 9l-6 6" stroke="var(--surface)" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </div>
      <p className="srch-cap">
        <b>✦</b>
        {"  "}
        {s.line.replace(/[:\s]+$/, "")}
      </p>
      <div className="res res--surah">
        <div style={{ flex: 1, display: "grid", gap: 2 }}>
          <span className="res__why">{surah.reason}</span>
          <span>{surah.kind === "surah" ? surah.en : ""}</span>
          <span className="res__meta">{surah.kind === "surah" ? `Surah ${surah.n}, ${surah.meaning}, ${surah.ayahs} ayahs` : ""}</span>
        </div>
        <span className="quran" lang="ar">
          {surah.kind === "surah" ? surah.ar : ""}
        </span>
      </div>
      {ayah.kind === "ayah" ? (
        <div className="res">
          <span className="res__why">{ayah.reason}</span>
          <p className="quran res__ayah" lang="ar">
            {ayah.arabic}
          </p>
          <p className="res__en">{ayah.english}</p>
          <div className="res__foot">
            <span>{`${ayah.en} ${ayah.key}`}</span>
            <span className="res__play">
              <Play />
            </span>
          </div>
        </div>
      ) : null}
      <p className="srch-cap" style={{ fontSize: 12, color: "var(--ink-faint)" }}>
        Places suggested with AI. The Quran text and translation are never AI.
      </p>
      <TabBar on="search" />
    </Phone>
  );
}

/* The surah reader on Al-Faatiha in its Word by word layer (QuranLayers.tsx WordGrid), with the reader's top bar and QuickBar. */
export function ReaderScreen() {
  const f = SAMPLE.fatiha;
  return (
    <Phone calm label="The surah reader on Al-Faatiha in the Word by word layer: every Arabic word with its meaning under it">
      <div className="rd-top">
        <span className="rd-btn glass">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M15 6l-6 6 6 6" />
          </svg>
        </span>
        <span className="pill glass rd-pill">{`${f.en}, Juz 1`}</span>
        <span className="rd-btn glass" style={{ fontSize: 16 }}>
          Aa
        </span>
      </div>
      <div style={{ marginTop: 18 }}>
        {f.ayahs.slice(0, 6).map((a) => (
          <div key={a.ayah} className="rd-ayah">
            <div className="wbw" lang="ar">
              {(a.words ?? []).map((w, i) => (
                <span key={i} className="wbw__w">
                  <span className="quran">{w.ar}</span>
                  <span className="wbw__m">{w.meaning}</span>
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="qb glass">
        <span className="qb__b qb__b--on">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--lapis)"
            strokeWidth="1.7"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4" />
          </svg>
        </span>
        <span className="qb__b">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--lapis)"
            strokeWidth="1.7"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v3.5" />
          </svg>
        </span>
        <span className="qb__b qb__b--wide">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--lapis)"
            strokeWidth="1.7"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3 3.6M6.6 7.6A17 17 0 0 0 2.5 12s3.5 6 9.5 6a9.3 9.3 0 0 0 4.4-1.1" />
          </svg>
          Reveal
        </span>
        <span className="qb__b qb__b--wide qb__b--layer">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M4 6h10M9 6v12M14 12h6M17 12v6" />
          </svg>
          Word by word
        </span>
      </div>
    </Phone>
  );
}

function Tick() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

/* The day's ring: one arc per practice, done in teal. */
function Ring({ done, of }: { done: number; of: number }) {
  const r = 50;
  const c = 2 * Math.PI * r;
  const gap = 6;
  const seg = c / of - gap;
  return (
    <svg width="112" height="112" viewBox="0 0 112 112" aria-hidden="true">
      {Array.from({ length: of }, (_, i) => (
        <circle
          key={i}
          cx="56"
          cy="56"
          r={r}
          fill="none"
          strokeWidth="11"
          strokeLinecap="round"
          stroke={i < done ? "var(--verdigris)" : "var(--surface-sunk)"}
          strokeDasharray={`${seg} ${c - seg}`}
          strokeDashoffset={-(i * (seg + gap)) + c / 4}
        />
      ))}
    </svg>
  );
}

const PRAYERS = [
  ["Fajr", "6:08", 1],
  ["Dhuhr", "11:58", 1],
  ["Asr", "1:39", 0.5],
  ["Maghrib", "3:54", 0],
  ["Isha", "5:40", 0],
] as const;

/* Barakah: the day's ring and week, the five prayers, the practices as tiles. */
export function BarakahScreen() {
  const tiles = [
    { title: "Fajr on time", line: "Within its time", done: true, chip: null, icon: "sun" },
    { title: "Daily Quran portion", line: "6 of 10 ayahs", done: false, chip: "Read", icon: "book" },
    { title: "Morning adhkar", line: "22 adhkar, done", done: true, chip: "Guide", icon: "sunrise" },
    { title: "Evening adhkar", line: "21 adhkar, guided", done: false, chip: "Guide", icon: "moon" },
  ];
  return (
    <Phone label="The Barakah tab: two of four practices done today, the five prayers marked, and tiles for Fajr on time, the daily Quran portion and the morning and evening adhkar">
      <TopBar title="Barakah" sub="Small daily practices" />
      <div className="bk-day">
        <span aria-hidden="true">‹</span>
        <span style={{ color: "var(--ink)" }}>Today</span>
        <span aria-hidden="true" style={{ opacity: 0.35 }}>
          ›
        </span>
      </div>
      <div className="bk-hero">
        <div className="bk-ring">
          <Ring done={2} of={4} />
          <div className="bk-ring__n">
            <b>2</b>
            <span>of 4</span>
          </div>
        </div>
        <div className="bk-sum">
          <b>2 of 4 done today</b>
          <span>Consistency starts counting today</span>
          <div className="bk-week">
            {[0, 0, 0, 0, 0, 0, 1].map((v, i) => (
              <i
                key={i}
                style={
                  v ? { background: "var(--verdigris)", opacity: 0.7, outline: "2px solid var(--verdigris)", outlineOffset: 2 } : undefined
                }
              />
            ))}
          </div>
        </div>
      </div>
      <div className="bk-prayers glass">
        {PRAYERS.map(([n, t, v], k) => (
          <div key={n}>
            <span className="bk-dot" data-v={String(v)}>
              {v === 1 ? <Tick /> : null}
            </span>
            <b data-done={String(v > 0)}>{n}</b>
            <time data-next={String(k === 3)}>{t}</time>
          </div>
        ))}
      </div>
      <div className="bk-tiles">
        {tiles.map((t) => (
          <div key={t.title} className="bk-tile glass">
            <div className="bk-tile__top">
              <span className="bk-check" data-on={t.done}>
                {t.done ? <Tick /> : null}
              </span>
              {t.chip ? (
                <span className="bk-chip">
                  {t.chip}
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                </span>
              ) : null}
            </div>
            <div className="bk-tile__body">
              <PracticeIcon name={t.icon} on={t.done} />
              <b>{t.title}</b>
              <span>{t.line}</span>
            </div>
          </div>
        ))}
      </div>
      <TabBar on="barakah" />
    </Phone>
  );
}

function PracticeIcon({ name, on }: { name: string; on: boolean }) {
  const d: Record<string, React.ReactNode> = {
    sun: (
      <>
        <path d="M4 17h16M7 17a5 5 0 0 1 10 0" />
        <path d="M12 6.5v2M6.3 9.3l1.4 1.4M17.7 9.3l-1.4 1.4" />
      </>
    ),
    book: <path d="M3.5 5.5c3-1 6-1 8.5 1v13c-2.5-2-5.5-2-8.5-1zM20.5 5.5c-3-1-6-1-8.5 1v13c2.5-2 5.5-2 8.5-1z" />,
    sunrise: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4" />
      </>
    ),
    moon: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />,
  };
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      data-on={on}
      aria-hidden="true"
    >
      {d[name]}
    </svg>
  );
}
