"use client";

import { useEffect } from "react";

/* Starts the scroll27 canvas engines after the markup has mounted. Glass
   is no longer an engine here: the Liquid Glass components
   (components/liquid-glass) run their own shared WebGL2 engine.
   The three engines are init-independent (the director's only cross-call,
   window.__pop, is guarded), so fetch them in parallel instead of the old
   sequential await waterfall — the particle name and strand are
   hero-critical and were waiting on two extra round trips. */
export default function Engines() {
  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    if (w.__xpBooted) return;
    w.__xpBooted = true;
    void Promise.all([
      import("./engines/director.js"),
      import("./engines/fx.js"),
      import("./engines/strand.js"),
    ]);
  }, []);
  return null;
}
