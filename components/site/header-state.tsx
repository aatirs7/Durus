"use client";

import { useEffect } from "react";

/* The header gains its glass once the page has scrolled off the hero's top. */
export function HeaderState() {
  useEffect(() => {
    const head = document.querySelector<HTMLElement>(".s-head");
    if (!head) return;
    const on = () => head.setAttribute("data-scrolled", String(window.scrollY > 24));
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return null;
}
