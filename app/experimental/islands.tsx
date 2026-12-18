"use client";

/* Small client islands shared by the map panel and the static Index:
   the BibTeX copy button. Everything else interactive lives in MapPage. */
import { useState } from "react";
import { GlassButton } from "@/components/liquid-glass/glass-button";

export function BibButton({ bib }: { bib: string }) {
  const [label, setLabel] = useState("BibTeX");
  return (
    <>
      {/* Same clear-glass family as every other button; the panel's
          frosted face behind it keeps the label readable. */}
      <GlassButton
        size="md"
        tint={0.42}
        onClick={async () => {
          // Clipboard API needs a secure context; fall back to a temporary
          // textarea so the button never silently does nothing.
          let ok = false;
          try {
            await navigator.clipboard.writeText(bib);
            ok = true;
          } catch {
            const ta = document.createElement("textarea");
            ta.value = bib;
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            try { ok = document.execCommand("copy"); } catch { ok = false; }
            ta.remove();
          }
          setLabel(ok ? "Copied" : "Copy failed");
          setTimeout(() => setLabel("BibTeX"), 1600);
        }}
      >
        {label}
      </GlassButton>
      {/* The label swap is visual only; announce the result too. */}
      <span className="sr" role="status">
        {label === "BibTeX" ? "" : label === "Copied" ? "BibTeX copied to clipboard" : "Copy failed"}
      </span>
    </>
  );
}
