import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { AppStoreButton, WebButton } from "@/components/site/buttons";
import { WEB_APP_URL } from "@/components/site/config";
import { AyahField } from "@/components/site/field";
import { LearnQuiz } from "@/components/site/learn";
import { LookCards } from "@/components/site/looks";
import { Meadow } from "@/components/site/meadow";
import { Phone } from "@/components/site/phone";
import { BarakahScreen, ReaderScreen, SearchIdleScreen, SearchResultsScreen } from "@/components/site/screens";
import { Brand, Credits, FootLinks, SiteShell } from "@/components/site/shell";
import { WidgetsSection } from "@/components/site/widgets";
import { Wind } from "@/components/site/wind";

/*
  durus.space: the public home of Durus, the iOS app for reading,
  memorizing and understanding the Quran.

  What it says comes from the app's App Store text (DurusIOS
  docs/app-store-metadata.md) and its source; the screens are rebuilt from
  that source (components/site/screens.tsx); the garden and the three
  looks are the app's own (components/site/meadow.tsx, look.tsx).
*/

const DESCRIPTION =
  "Durus is a free iPhone app for the Quran. Search it in your own words, read it word by word, learn its Arabic and keep your daily prayers. No account needed.";

export const metadata: Metadata = {
  metadataBase: new URL("https://durus.space"),
  title: "Durus, an app to read, memorize and understand the Quran",
  description: DESCRIPTION,
  openGraph: {
    title: "Durus, an app to read, memorize and understand the Quran",
    description: DESCRIPTION,
    url: "https://durus.space",
    siteName: "Durus",
    type: "website",
  },
  /* The picture is app/opengraph-image.png; without this card a shared link shows only a small square. */
  twitter: { card: "summary_large_image" },
};

/* The old web app pins zoom for its drills; the public pages let people zoom. */
export const viewport: Viewport = { maximumScale: 5, userScalable: true };

function Point({ children }: { children: ReactNode }) {
  return (
    <li>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx={12} cy={8.4} rx={2.3} ry={3.4} transform={`rotate(${a} 12 12)`} />
        ))}
        <circle cx={12} cy={12} r={1.4} fill="currentColor" stroke="none" />
      </svg>
      <span>{children}</span>
    </li>
  );
}

function Section({ id, band, children }: { id: string; band?: boolean; children: ReactNode }) {
  return (
    <section id={id} className={`sec${band ? " sec--band" : ""}`} aria-labelledby={`${id}-title`}>
      {children}
    </section>
  );
}

function FactIcon({ d }: { d: ReactNode }) {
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
      aria-hidden="true"
    >
      {d}
    </svg>
  );
}

export default function Home() {
  return (
    <SiteShell>
      <Wind />
      <main id="main" className="home">
        {/* ---------- Hero: the app's garden ---------- */}
        <section className="hero" aria-labelledby="hero-title">
          {/* The hero meadow stands in its own band (site.css .hero), so its heights are a share of that band. */}
          <Meadow stems={70} short={1.7} petals={12} wind />
          <div className="wrap">
            <div className="hero__text" data-enter>
              <span className="label">Out now on the App Store. Free, no ads.</span>
              <h1 id="hero-title">Read, memorize and understand the Quran.</h1>
              <p className="lead">{DESCRIPTION}</p>
              <div className="actions">
                <AppStoreButton />
                <WebButton />
              </div>
            </div>
            <div className="hero__phone" data-rise>
              <SearchIdleScreen />
            </div>
          </div>
        </section>

        {/* ---------- Search ---------- */}
        <Section id="search">
          <div className="wrap split">
            <div className="split__text">
              <span className="label">Search</span>
              <h2 id="search-title">Search the Quran in your own words.</h2>
              <p className="lead">
                Say what is on your mind, a feeling, a topic or a story, and Durus points you to the places in the Quran that speak to it,
                each with a one line reason. Type it or say it.
              </p>
              <ul className="points">
                <Point>Go straight to any surah or ayah, like 2:255 or kahf 10.</Point>
                <Point>
                  The places are suggested with AI.{" "}
                  <strong>The Quran text and translation always come from a verified source, never from the AI.</strong>
                </Point>
                <Point>Durus does not give religious rulings. For a ruling, ask a scholar.</Point>
              </ul>
            </div>
            <SearchResultsScreen />
          </div>
        </Section>

        {/* ---------- Read and listen ---------- */}
        <Section id="read" band>
          <div className="wrap split split--flip">
            <div className="split__text">
              <span className="label">Read and listen</span>
              <h2 id="read-title">The whole Quran, word by word.</h2>
              <p className="lead">
                The Uthmani script with translation, word by word meanings and transliteration, one tap apart. Press and hold any ayah to
                see every word and hear it recited.
              </p>
              <ul className="points">
                <Point>Recite along and Durus follows you. Your voice is heard on your phone and never uploaded.</Point>
                <Point>Hide the page with Reveal and test your memory.</Point>
                <Point>Pick your Arabic typeface and size, and pick up where you left off.</Point>
              </ul>
            </div>
            <ReaderScreen />
          </div>
        </Section>

        {/* ---------- Progress ---------- */}
        <Section id="progress">
          <div className="wrap split">
            <div className="split__text">
              <span className="label">Progress</span>
              <h2 id="progress-title">Every ayah as one dot.</h2>
              <p className="lead">
                The Quran&apos;s 6,236 ayahs on a single map, grouped by juz. Mark what you have memorized and watch the map fill in, surah
                by surah. A quiet record of what you carry with you.
              </p>
              <div className="legend" aria-hidden="true">
                <span>
                  <i style={{ background: "var(--saffron)" }} />
                  Memorized
                </span>
                <span>
                  <i style={{ background: "var(--verdigris)" }} />
                  Understood
                </span>
                <span>
                  <i style={{ background: "var(--rule)" }} />
                  Not yet
                </span>
              </div>
            </div>
            <div className="field glass">
              <AyahField />
            </div>
          </div>
        </Section>

        {/* ---------- Learn ---------- */}
        <Section id="learn" band>
          <div className="wrap split split--flip">
            <div className="split__text">
              <span className="label">Learn the words</span>
              <h2 id="learn-title">The Arabic of the Quran, a word at a time.</h2>
              <p className="lead">
                Start with Al-Faatiha and the words you hear most. Each word comes back just before you would forget it, and the question
                gets harder as the word gets easier: choose the meaning, then type it, then give the Arabic yourself.
              </p>
              <ul className="points">
                <Point>Try one here. Tap Show the meanings, then choose.</Point>
                <Point>When you want grammar and full sentences, the Arabic Course goes deeper.</Point>
              </ul>
            </div>
            <Phone interactive calm label="A Learn question from Durus">
              <LearnQuiz />
            </Phone>
          </div>
        </Section>

        {/* ---------- Barakah ---------- */}
        <Section id="barakah">
          <div className="wrap split">
            <div className="split__text">
              <span className="label">Barakah and prayer times</span>
              <h2 id="barakah-title">Small daily practices, kept up.</h2>
              <p className="lead">
                The five prayers, the morning and evening adhkar and your daily portion of Quran, with a guide for each dhikr. Durus shows
                how consistent you have been. No streaks to protect, no badges.
              </p>
              <ul className="points">
                <Point>Prayer times for where you are, worked out on your phone with the method that fits your country.</Point>
                <Point>Your location stays on your phone. Durus never receives it.</Point>
                <Point>Only the reminders you turn on.</Point>
              </ul>
            </div>
            <BarakahScreen />
          </div>
        </Section>

        {/* ---------- Widgets ---------- */}
        <WidgetsSection>
          <span className="label">Widgets</span>
          <h2 id="widgets-title">The next prayer on your Lock Screen.</h2>
          <p className="lead">
            Home Screen and Lock Screen widgets show the next prayer and a live countdown, on the sky of the hour. Turn on the Live Activity
            to keep it in the Dynamic Island.
          </p>
        </WidgetsSection>

        {/* ---------- Looks ---------- */}
        <section id="looks" className="sec" aria-labelledby="looks-title">
          <div className="wrap">
            <div className="split__text" style={{ marginInline: "auto", textAlign: "center", alignItems: "center", maxWidth: 680 }}>
              <span className="label">Themes</span>
              <h2 id="looks-title">Three looks: Flower, Light and Dark.</h2>
              <p className="lead" style={{ textAlign: "center" }}>
                Flower is a soft garden that drifts behind your pages. Pick one here and this page changes with it, as the app does.
              </p>
            </div>
            <LookCards />
          </div>
        </section>

        {/* ---------- Privacy ---------- */}
        <Section id="privacy" band>
          <div className="wrap">
            <div className="split__text">
              <span className="label">Privacy</span>
              <h2 id="privacy-title">Durus works without an account.</h2>
              <p className="lead">
                Every feature works signed out. Make an account only if you want your Arabic lessons kept across phones, and delete it from
                inside the app at any time.
              </p>
            </div>
            <div className="facts">
              <div className="fact">
                <FactIcon
                  d={
                    <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" />
                  }
                />
                <h3>Your location stays on your phone</h3>
                <p>Prayer times are worked out on the phone. Durus never receives where you are.</p>
              </div>
              <div className="fact">
                <FactIcon
                  d={
                    <>
                      <path d="M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3z" />
                      <path d="M6 11a6 6 0 0 0 12 0M12 17v3.5" />
                    </>
                  }
                />
                <h3>Recitation is never uploaded</h3>
                <p>When you recite along, your voice is heard on the phone and goes nowhere else.</p>
              </div>
              <div className="fact">
                <FactIcon
                  d={
                    <>
                      <circle cx="11" cy="11" r="6.5" />
                      <path d="M16 16l4.5 4.5" />
                    </>
                  }
                />
                <h3>Searches carry no name</h3>
                <p>What you type in Search goes to an AI service to find places, without your account or any device identifier.</p>
              </div>
              <div className="fact">
                <FactIcon
                  d={
                    <>
                      <path d="M4 12h16" />
                      <circle cx="12" cy="12" r="8.5" />
                    </>
                  }
                />
                <h3>Nothing follows you</h3>
                <p>
                  Durus does not track you across apps and collects no analytics or usage data.{" "}
                  <Link className="link" href="/privacy">
                    Read the privacy policy
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </Section>
      </main>

      {/* ---------- Close and footer ---------- */}
      <div className="close home">
        <Meadow stems={70} short={0.4} petals={6} tiles={false} />
        <section className="wrap close__main" aria-labelledby="close-title">
          <span className="mark" lang="ar" aria-hidden="true">
            دروس
          </span>
          <h2 id="close-title">Durus is free on iPhone.</h2>
          <p className="lead">
            Open it and start reading, no sign up first.
            {WEB_APP_URL ? " Durus also runs in your browser on a computer." : null}
          </p>
          <div className="actions">
            <AppStoreButton />
            <WebButton />
          </div>
        </section>
        <footer className="foot">
          <div className="wrap">
            <div className="foot__row glass">
              <Brand />
              <FootLinks />
              <Credits />
            </div>
          </div>
        </footer>
      </div>
    </SiteShell>
  );
}
