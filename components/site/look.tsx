"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { LOOKS, LOOK_KEY, type Look } from "./config";

/*
  The site's three looks, the app's own: Flower, Light and Dark.

  The look lives on <html data-look>, set before first paint by the inline
  script in shell.tsx (stored choice, else Dark when the system is dark,
  else Flower). Every colour on the site reads CSS variables keyed on that
  attribute, so changing the look is one attribute write: no re-render.

  Kept apart from next-themes on purpose: that one still serves the old
  web app's light and dark, and its cookie only knows those two.
*/

function read(): Look {
  const v = document.documentElement.getAttribute("data-look");
  return (LOOKS as readonly string[]).includes(v ?? "") ? (v as Look) : "flower";
}

const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

let fade: ReturnType<typeof setTimeout> | undefined;
export function setLook(look: Look) {
  const html = document.documentElement;
  html.classList.add("look-fade");
  clearTimeout(fade);
  fade = setTimeout(() => html.classList.remove("look-fade"), 600);
  html.setAttribute("data-look", look);
  try {
    localStorage.setItem(LOOK_KEY, look);
  } catch {
    /* Private mode: the look still applies for this visit. */
  }
  listeners.forEach((fn) => fn());
}

/* The current look, kept in step with every picker on the page. Null on the server. */
export function useLook(): Look | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

/*
  Leaving the site for /sign-in by a client navigation would carry the
  attribute along, so the shell takes it off when it unmounts and puts the
  stored look back when it mounts again.
*/
export function LookKeeper() {
  useEffect(() => {
    const html = document.documentElement;
    if (!html.hasAttribute("data-look")) {
      let v: string | null = null;
      try {
        v = localStorage.getItem(LOOK_KEY);
      } catch {}
      html.setAttribute(
        "data-look",
        (LOOKS as readonly string[]).includes(v ?? "")
          ? (v as string)
          : matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "flower",
      );
      listeners.forEach((fn) => fn());
    }
    return () => html.removeAttribute("data-look");
  }, []);
  return null;
}

export const LOOK_LABEL: Record<Look, string> = { flower: "Flower", light: "Light", dark: "Dark" };

/* The app's LookIcon: five petals, a sun, a moon. */
export function LookIcon({ look, size = 18 }: { look: Look; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
      {look === "flower" ? (
        <>
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx={12} cy={7.2} rx={3.1} ry={4.4} strokeWidth={1.5} transform={`rotate(${a} 12 12)`} />
          ))}
          <circle cx={12} cy={12} r={1.8} fill="currentColor" stroke="none" />
        </>
      ) : look === "light" ? (
        <>
          <circle cx={12} cy={12} r={4.5} strokeWidth={1.6} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <path key={a} d="M12 2.5v2.5" strokeWidth={1.6} strokeLinecap="round" transform={`rotate(${a} 12 12)`} />
          ))}
        </>
      ) : (
        <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" strokeWidth={1.6} strokeLinejoin="round" />
      )}
    </svg>
  );
}

/* The small switch in the header: three icon buttons, one pressed. */
export function LookSwitch() {
  const look = useLook();
  const pick = useCallback((l: Look) => setLook(l), []);
  return (
    <div className="s-switch" role="radiogroup" aria-label="Look">
      {LOOKS.map((l) => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={look === l}
          aria-label={LOOK_LABEL[l]}
          title={LOOK_LABEL[l]}
          className="s-switch__btn"
          onClick={() => pick(l)}
        >
          <LookIcon look={l} />
        </button>
      ))}
    </div>
  );
}
