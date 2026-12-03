"use client";

import { useEffect } from "react";

/* Starts the scroll27 canvas engines in the same order the mockup's
   <script> blocks ran, after the markup has mounted. The glass boot
   (WebGPU first, WebGL2 fallback) runs last, as in the mockup. */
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
      await import("./engines/fluid.js");
      await import("./engines/strand.js");
      await import("./engines/glass-svg.js");
      await import("./engines/glass-gpu.js");
      await import("./engines/lens.js");
      let ok = false;
      try {
        ok = await (w.__startWebGPUGlass as () => Promise<boolean>)();
      } catch {
        ok = false;
      }
      if (!ok) (w.__startWebGLGlass as () => void)();
    })();
  }, []);
  return null;
}
