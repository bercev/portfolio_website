"use client";

/* Starts the scroll27 canvas engines. Glass is no longer an engine
   here: the Liquid Glass components (components/liquid-glass) run
   their own shared WebGL2 engine.
   The engines used to start in useEffect, so the hero name stage sat
   empty through framework download + hydration + a chunk round trip.
   (webpackPreload/webpackPrefetch magic comments emit nothing under
   Next's webpack config — verified in the built chunks.) Instead the
   imports start at module scope, gated on DOMContentLoaded: the page
   chunk is an async head script and can evaluate before the SSR
   markup is parsed, but DCL still lands well before hydration
   finishes, so the engine chunks fetch in parallel with it. The
   engines only write inline styles/classes React doesn't manage, so
   hydration reuses the DOM untouched. The three engines are
   init-independent (the director's only cross-call, window.__pop, is
   guarded), so they load in parallel instead of the old sequential
   await waterfall. */
if (typeof window !== "undefined") {
  const w = window as unknown as Record<string, unknown>;
  if (!w.__xpBooted) {
    w.__xpBooted = true;
    const boot = () => {
      void Promise.all([
        import("./engines/director.js"),
        import("./engines/fx.js"),
        import("./engines/strand.js"),
      ]);
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", boot, { once: true });
    } else {
      boot();
    }
  }
}

export default function Engines() {
  return null;
}
