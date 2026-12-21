"use client";

/* Small client islands shared by the map panel and the static Index:
   the BibTeX copy button. Everything else interactive lives in MapPage. */
import { useRef, useState } from "react";
import { CalmButton } from "./CalmButton";

export function BibButton({ bib, tint = 0.42 }: { bib: string; tint?: number }) {
  const [label, setLabel] = useState("BibTeX");
  const revert = useRef<ReturnType<typeof setTimeout> | null>(null);
  return (
    <>
      {/* Same clear-glass family as every other button; the panel's
          frosted face behind it keeps the label readable. */}
      <CalmButton
        size="md"
        tint={tint}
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
          /* Hold long enough to read after the letter swap (.4s);
             a second click restarts the hold instead of the first
             click's timer reverting the label mid-read. */
          if (revert.current) clearTimeout(revert.current);
          revert.current = setTimeout(() => setLabel("BibTeX"), 2600);
        }}
      >
        {label}
      </CalmButton>
      {/* The label swap is visual only; announce the result too. */}
      <span className="sr" role="status">
        {label === "BibTeX" ? "" : label === "Copied" ? "BibTeX copied to clipboard" : "Copy failed"}
      </span>
    </>
  );
}
