import Link from "next/link";
import type { ReactNode } from "react";
import { Amiri_Quran } from "next/font/google";
import { CONTACT_EMAIL } from "@/lib/contact";
import { LOOK_KEY } from "./config";
import { LookKeeper, LookSwitch } from "./look";
import { HeaderState } from "./header-state";
import { WebButton } from "./buttons";
import "./site.css";

/*
  The public site's frame: header, the look, and the credits.

  Amiri Quran is the cut the app sets Quran text in. It is loaded here, so
  only the public pages pay for it.
*/
const amiriQuran = Amiri_Quran({
  variable: "--font-amiri-quran",
  subsets: ["arabic"],
  weight: "400",
  display: "swap",
  preload: false,
});

/*
  Runs before first paint: the stored look, else Dark when the system is
  dark, else Flower. Also marks that a later change should fade.
*/
const LOOK_SCRIPT = `(function(){try{var d=document.documentElement,v=localStorage.getItem(${JSON.stringify(LOOK_KEY)});if(v!=="flower"&&v!=="light"&&v!=="dark"){v=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"flower"}d.setAttribute("data-look",v)}catch(e){}})()`;

const NAV = [
  ["Search", "/#search"],
  ["Read", "/#read"],
  ["Learn", "/#learn"],
  ["Barakah", "/#barakah"],
  ["Widgets", "/#widgets"],
  ["Privacy", "/#privacy"],
] as const;

export function Brand() {
  return (
    <Link href="/" className="s-brand" aria-label="Durus, home">
      <span className="mark" lang="ar" dir="rtl" aria-hidden="true">
        دروس
      </span>
      <span>Durus</span>
    </Link>
  );
}

export function SiteShell({ children, nav = true }: { children: ReactNode; nav?: boolean }) {
  return (
    <div className={`site ${amiriQuran.variable}`}>
      <script dangerouslySetInnerHTML={{ __html: LOOK_SCRIPT }} />
      <LookKeeper />
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="s-head" data-scrolled="false">
        <div className="wrap s-head__row">
          <Brand />
          {nav ? (
            <nav className="s-nav" aria-label="Sections">
              {NAV.map(([label, href]) => (
                <a key={href} href={href}>
                  {label}
                </a>
              ))}
            </nav>
          ) : null}
          <div className="s-head__end">
            <LookSwitch />
            <WebButton className="btn--glass s-head__web" />
          </div>
        </div>
      </header>
      <HeaderState />
      {children}
    </div>
  );
}

/* The credit line the app carries, with the link Tanzil's terms ask for. */
export function Credits() {
  return (
    <p className="foot__credit">
      Quran text from the{" "}
      <a href="https://tanzil.net" rel="noopener">
        Tanzil Project
      </a>
      . Translation, word meanings and recitation from{" "}
      <a href="https://quran.com" rel="noopener">
        Quran.com
      </a>
      , provided by Quran Foundation. Satoshi by the Indian Type Foundry.
    </p>
  );
}

export function FootLinks() {
  return (
    <nav className="foot__links" aria-label="Footer">
      <Link href="/privacy">Privacy</Link>
      <Link href="/support">Support</Link>
      <a href={`mailto:${CONTACT_EMAIL}`}>Email us</a>
    </nav>
  );
}

/* The plain footer under the documents. */
export function DocFooter() {
  return (
    <footer className="doc-foot">
      <div className="wrap">
        <div className="foot__row glass">
          <Brand />
          <FootLinks />
          <Credits />
        </div>
      </div>
    </footer>
  );
}
