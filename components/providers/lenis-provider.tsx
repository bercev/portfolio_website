"use client";

import Lenis from "lenis";
import { useEffect } from "react";

import { REDUCED_MOTION_QUERY } from "@/lib/effect-policy";

/**
 * Butter-smooth scroll driving the whole page — including the scroll-scrubbed
 * Journey camera, which reads native scroll position. Disabled entirely under
 * prefers-reduced-motion (the static effect profile).
 */
export function LenisProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return;
    const lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
    });
    let raf = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    /* Modal overlays (the /experimental menu sheet) lock page
       scroll with overflow:hidden — but Lenis scrolls the window
       programmatically on wheel, straight past that lock
       (measured scrollY 889 with the sheet open). Overlays
       dispatch muse:scroll-lock; stop/start here is the half of
       the lock overflow cannot provide. */
    const onLock = (e: Event) => {
      if ((e as CustomEvent<boolean>).detail) lenis.stop();
      else lenis.start();
    };
    window.addEventListener("muse:scroll-lock", onLock);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("muse:scroll-lock", onLock);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
