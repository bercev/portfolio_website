"use client";

import { useEffect } from "react";

/* Starts the scroll27 canvas engines in the same order the mockup's
   <script> blocks ran, after the markup has mounted. Glass is no longer
   an engine here: the Liquid Glass components (components/liquid-glass)
   run their own shared WebGL2 engine. */
export default function Engines() {
  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    if (w.__xpBooted) return;
    w.__xpBooted = true;
    (async () => {
      await import("./engines/director.js");
      await import("./engines/gpu-layer.js");
      await import("./engines/gpu-assets.js");
      await import("./engines/fx.js");
      await import("./engines/strand.js");
    })();
  }, []);
  return null;
}
