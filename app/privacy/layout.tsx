import type { Viewport } from "next";
import type { ReactNode } from "react";
import { DocFooter, SiteShell } from "@/components/site/shell";

/*
  The public site's frame around this page: its header, its three looks and
  its footer. The page itself is unchanged; it is written with the palette
  utilities, so it takes whichever look is chosen.
*/
export const viewport: Viewport = { maximumScale: 5, userScalable: true };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <SiteShell>
      <div className="doc" id="main">
        {children}
      </div>
      <DocFooter />
    </SiteShell>
  );
}
