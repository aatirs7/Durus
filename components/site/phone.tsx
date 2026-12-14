import type { ReactNode } from "react";
import { Meadow } from "./meadow";

/*
  An iPhone, drawn in HTML: the app's screens are rebuilt from the app's
  source at the phone's true size (390 x 844 points) and scaled down, so
  type and spacing keep the app's own proportions.

  The ground behind each screen is the app's: in Flower the dawn sky, the
  glass tiles and a low meadow (components/FlowerGround.tsx, 21 stems at
  0.46); in Light and Dark the breathing washes (components/Breath.tsx).
*/
export function Phone({
  children,
  label,
  calm = false,
  small = false,
  className = "",
  interactive = false,
}: {
  children: ReactNode;
  label: string;
  /* The reader's ground: the sky without the meadow, as in the app. */
  calm?: boolean;
  small?: boolean;
  className?: string;
  /* A screen you can use (Learn) stays in the accessibility tree; the others are one picture each. */
  interactive?: boolean;
}) {
  const a11y = interactive ? { role: "group", "aria-label": label } : { role: "img", "aria-label": label };
  return (
    <div className={`phone${small ? " phone--sm" : ""} ${className}`} {...a11y}>
      <div className="screen" aria-hidden={interactive ? undefined : true}>
        <div className="screen__breath" />
        <Meadow stems={calm ? 0 : 21} short={0.46} petals={calm ? 0 : 5} />
        <StatusBar />
        <div className="screen__body">{children}</div>
      </div>
    </div>
  );
}

export function StatusBar() {
  return (
    <div className="sb">
      <span>9:41</span>
      <span className="sb__island" />
      <span className="sb__icons" aria-hidden="true">
        <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor">
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
          <rect x="10" y="3" width="3" height="9" rx="1" />
          <rect x="15" y="0" width="3" height="12" rx="1" />
        </svg>
        <svg width="16" height="12" viewBox="0 0 16 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M1.5 4.3a9.5 9.5 0 0 1 13 0M4 7a5.8 5.8 0 0 1 8 0" />
          <circle cx="8" cy="10" r="1.2" fill="currentColor" stroke="none" />
        </svg>
        <svg width="27" height="13" viewBox="0 0 27 13" fill="none">
          <rect x="0.5" y="0.5" width="23" height="12" rx="3.8" stroke="currentColor" opacity="0.4" />
          <rect x="2.5" y="2.5" width="17" height="8" rx="2.2" fill="currentColor" />
          <path d="M25.5 4.5v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.45" />
        </svg>
      </span>
    </div>
  );
}

const ICON = {
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </>
  ),
  read: <path d="M3.5 5.5c3-1 6-1 8.5 1v13c-2.5-2-5.5-2-8.5-1zM20.5 5.5c-3-1-6-1-8.5 1v13c2.5-2 5.5-2 8.5-1z" />,
  progress: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5V12h8.5" />
    </>
  ),
  learn: (
    <>
      <path d="M6 3.5h11.5v17H6a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 6 3.5z" />
      <path d="M8.5 14.5l2.5-7 2.5 7M9.4 12h3.2" />
    </>
  ),
  barakah: (
    <>
      <path d="M5 19c0-8 5-13.5 14.5-14-0.5 9.5-6 14.5-14 14.5z" />
      <path d="M5 19c3-4 6-6.5 9.5-8.5" />
    </>
  ),
} as const;

export type Tab = keyof typeof ICON;
const TABS: [Tab, string][] = [
  ["search", "Search"],
  ["read", "Read"],
  ["progress", "Progress"],
  ["learn", "Learn"],
  ["barakah", "Barakah"],
];

export function TabIcon({ tab, size = 24 }: { tab: Tab; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICON[tab]}
    </svg>
  );
}

/* The system tab bar, Liquid Glass on iOS 26: Search, Read, Progress, Learn, Barakah. */
export function TabBar({ on }: { on: Tab }) {
  return (
    <div className="tabbar glass">
      {TABS.map(([k, label]) => (
        <span key={k} className="tabbar__item" data-on={k === on}>
          <TabIcon tab={k} />
          {label}
        </span>
      ))}
    </div>
  );
}

export function TopBar({ title, sub }: { title: string; sub?: string | null }) {
  return (
    <div className="topbar">
      <span className="topbar__title">{title}</span>
      {sub ? <span className="topbar__sub">{sub}</span> : null}
    </div>
  );
}
