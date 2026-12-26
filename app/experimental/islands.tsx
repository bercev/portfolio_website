"use client";

/* Small client islands shared by the map panel and the static Index:
   the BibTeX copy button and the panel's copy-link button.
   Everything else interactive lives in MapPage. */
import { useEffect, useRef, useState } from "react";
import { clockYearOf, presentOf } from "./data";
import { CalmButton } from "./CalmButton";

/* Copy with immediate feedback (60fps pattern): the clipboard write
   can sit pending for seconds behind a permission prompt (measured
   2.7s), and a label that only swaps after it settles reads as a
   dead press and invites a second click. Say "Copying" in the same
   paint, race the write so a hung promise falls back instead of
   hanging the label with it, then hold the result long enough to
   read after the letter swap (.4s); a second click restarts the
   hold instead of the first click's timer reverting mid-read. */
function useCopyLabel(rest: string) {
  const [label, setLabel] = useState(rest);
  const revert = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copy = async (text: string) => {
    if (revert.current) clearTimeout(revert.current);
    setLabel("Copying");
    // Clipboard API needs a secure context; fall back to a temporary
    // textarea so the button never silently does nothing.
    let ok = false;
    try {
      await Promise.race([
        navigator.clipboard.writeText(text),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error("clipboard timeout")), 800),
        ),
      ]);
      ok = true;
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand("copy"); } catch { ok = false; }
      ta.remove();
    }
    setLabel(ok ? "Copied" : "Copy failed");
    if (revert.current) clearTimeout(revert.current);
    revert.current = setTimeout(() => setLabel(rest), 2600);
  };
  return { label, copy };
}

/* THE PRESENT EXPIRES (wave 94): the Index NOW chip is server-
   rendered, so it cannot know the visitor's date at build time.
   Render the authored chip (SSR/first paint byte-identical), then
   hide it once the real present passes the ending year. No-JS/print
   keep the authored chip beside its dated kicker — record, not a
   live claim; forcing the page dynamic would cost the static
   Index its cache. */
export function NowChip({ end }: { end: number }) {
  const [live, setLive] = useState(true);
  useEffect(() => {
    if (presentOf(clockYearOf(new Date())) >= Math.floor(end) + 1)
      setLive(false);
  }, [end]);
  return live ? <span className="now-chip">NOW</span> : null;
}

export function BibButton({ bib, tint = 0.42 }: { bib: string; tint?: number }) {
  const { label, copy } = useCopyLabel("BibTeX");
  return (
    <>
      {/* Same clear-glass family as every other button; the panel's
          frosted face behind it keeps the label readable. */}
      <CalmButton size="md" tint={tint} onClick={() => copy(bib)}>
        {label}
      </CalmButton>
      {/* The label swap is visual only; announce the result too. */}
      <span className="sr" role="status">
        {label === "BibTeX" || label === "Copying" ? "" : label === "Copied" ? "BibTeX copied to clipboard" : "Copy failed"}
      </span>
    </>
  );
}

/* The panel's deep link (#entry, synced in MapPage) is only useful
   if it can be grabbed — on a phone there is no visible address bar
   to copy from. One quiet mono text button beside the close
   button, the hero-social text-link family, not another pill. */
export function CopyLinkButton({ id }: { id: string }) {
  const { label, copy } = useCopyLabel("Copy link");
  return (
    <>
      <button
        type="button"
        className="plink-copy"
        onClick={() =>
          copy(`${window.location.origin}${window.location.pathname}#${id}`)}
      >
        {label}
      </button>
      <span className="sr" role="status">
        {label === "Copy link" || label === "Copying" ? "" : label === "Copied" ? "Link copied to clipboard" : "Copy failed"}
      </span>
    </>
  );
}
