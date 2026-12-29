"use client";

/* Small client islands shared by the map panel and the static Index:
   the BibTeX copy button and the panel's copy-link button.
   Everything else interactive lives in MapPage. */
import { useEffect, useRef, useState } from "react";
import {
  AUTHORED_PRESENT, NODES, caseKeepParts, clockYearOf, departuresOf,
  handoverW, inkW, presentOf,
} from "./data";
import { CalmButton } from "./CalmButton";

/* CASE IS CONTENT (wave 130): kicker text renders under
   text-transform:uppercase, but arXiv/iOS carry their casing as
   the name — case-keep tokens keep authored case inside the
   uppercase register (data.ts caseKeepParts). */
export function CaseKeep({ text }: { text: string }) {
  return <>{caseKeepParts(text).map((p, i) =>
    p.keep ? <span key={i} className="case-keep">{p.text}</span>
            : p.text)}</>;
}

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

/* LAST DEPARTURE (wave 98): the departure line is server-
   rendered from the authored present, so it cannot know the
   visitor's date at build time. Mounted on all 12 real
   entries — education/orchestrade/tutor render no line today,
   so mounting only where a line already prints would leave
   the Jan-2027 terminals nothing to hydrate. First paint is
   the authored result (7 lines + 5 nulls, byte-identical);
   the effect re-derives from the visitor's present, and the
   "last departure" superlative prints only while exactly one
   terminal exists — from 2027 four entries end the thread,
   so the superlative goes quiet instead of lying, and no
   replacement copy is invented. No-JS/print keep the authored
   line beside its dated kicker — record, not a live claim,
   the NowChip stance. The anchor's aria-label names both
   ends of the handover (wave 101): bare next-title repeats
   across lane/see-also/skill-ref relations in a links list. */
export function DepartureLine({ id }: { id: string }) {
  const [present, setPresent] = useState(AUTHORED_PRESENT);
  useEffect(() => {
    setPresent(presentOf(clockYearOf(new Date())));
  }, []);
  const departures = departuresOf(present);
  if (!departures.has(id)) return null;
  const nextId = departures.get(id);
  const next = nextId ? NODES.find((m) => m.id === nextId) : null;
  const source = NODES.find((m) => m.id === id)!;
  const terminals =
    [...departures.values()].filter((v) => v === null).length;
  if (!next && terminals !== 1) return null;
  return (
    <div className="idx-departure">
      {next ? (
        <>next to join <span style={{ fontWeight: handoverW(next.span[0] - source.span[1]) }}>→</span>{" "}
          {/* title ink (wave 146): destination mass, as its h3 */}
          <a href={`#idx-${next.id}`} style={{ fontWeight: inkW(next.id) }}
            aria-label={`Next to join after ${source.title}: ${next.title}`}>
            {next.title}
          </a>
        </>
      ) : (
        "last departure"
      )}
    </div>
  );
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
