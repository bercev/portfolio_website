"use client";

/* The interactive islands of /experimental. Everything else on the page is
   static markup rendered by the server component in Experimental.tsx, so
   the section text no longer ships in the client JS bundle. */
import { useEffect, useState } from "react";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { GlassCard } from "@/components/liquid-glass/glass-card";

const RESUME_HREF = "/assets/documents/resume.pdf";

export function BibButton({ bib }: { bib: string }) {
  const [label, setLabel] = useState("BibTeX");
  return (
    <>
    <GlassButton
      size="md"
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
    <span className="sr" role="status">{label === "BibTeX" ? "" : label === "Copied" ? "BibTeX copied to clipboard" : "Copy failed"}</span>
    </>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  useEffect(() => {
    if (!open) return;
    // The menu just mounted, after the scroll director last applied the
    // active-section class — copy it from the desktop nav so the menu
    // shows where the reader is. Later section changes are applied by
    // the director, which queries menu links fresh.
    const cur = document.querySelector("header nav a.active")?.getAttribute("href");
    document.querySelectorAll(".m-menu a").forEach((a) =>
      a.classList.toggle("active", !!cur && a.getAttribute("href") === cur));
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      (document.querySelector(".menu-btn") as HTMLElement | null)?.focus();
    };
    // Tapping the page behind the open menu left it floating over the
    // content — only the button, Escape, or a link closed it. Same for
    // rotating/resizing past the breakpoint: CSS hid the menu but the
    // open state (and aria-expanded) survived, so it reappeared open
    // on rotating back.
    const onPointer = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest("header")) setOpen(false);
    };
    const onResize = () => { if (window.innerWidth > 640) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);
  return (
    <>
{/* Skip past the nav to the hero — #about also skipped the hero CTAs. */}
<a className="skip" href="#main">Skip to content</a>
<div id="scrollProg" aria-hidden="true"></div>
<header>
  <GlassCard live className="navshell">
  <nav>
    <a className="brand" href="#s-hero">Berat Ercevik</a>
    <div className="links">
      <a href="#about">About</a>
      <a href="#pubs">Publications</a>
      <a href="#exp">Experience</a>
      <a href="#proj">Projects</a>
      <a href="#skills">Skills</a>
      <a href="#edu">Education</a>
      <GlassButton asChild size="md" className="nav-resume"><a href={RESUME_HREF} target="_blank" rel="noreferrer">Resume</a></GlassButton>
    </div>
    <GlassButton size="sm" material="tinted" className="menu-btn bg-[#141d2e] text-white" aria-expanded={open} aria-controls="m-menu" aria-label="Toggle navigation menu" onClick={() => setOpen(!open)}>{open ? "✕" : "☰"}</GlassButton>
  </nav>
  </GlassCard>
  {open && (
    <GlassCard live tint={0.97} blur={5} className="m-menu" id="m-menu">
      <a href="#about" onClick={close}>About</a>
      <a href="#pubs" onClick={close}>Publications</a>
      <a href="#exp" onClick={close}>Experience</a>
      <a href="#proj" onClick={close}>Projects</a>
      <a href="#skills" onClick={close}>Skills</a>
      <a href="#edu" onClick={close}>Education</a>
      <a href={RESUME_HREF} target="_blank" rel="noreferrer" onClick={close}>Resume</a>
    </GlassCard>
  )}
</header>
    </>
  );
}

/* Keyboard focus inside the pinned scenes: the browser can't scroll a
   transformed card/panel into view, so tabbing landed on invisible links.
   When focus arrives by keyboard and the target isn't fully on screen,
   scroll the scene to the progress where that card/panel is settled. */
export function SceneFocus() {
  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      const t = e.target as HTMLElement;
      if (!t.matches?.(":focus-visible") || window.innerWidth <= 640) return;
      /* Short viewports (landscape phones) use the static stack for
         pubs/projects like mobile does — native focus reveal works
         there, and the pinned-scene progress jumps would land wrong.
         The closing scene stays pinned, so its jump still applies. */
      const staticStack = window.innerHeight <= 500;
      const vh = window.innerHeight;
      const r = t.getBoundingClientRect();
      // Already comfortably on screen (e.g. tabbing within a settled card):
      // leave the scroll alone. A sliver at the viewport edge still counts
      // as not settled — the card is mid-arrival there.
      if (r.top >= 70 && r.bottom <= vh - 120 && r.left >= 0 && r.right <= window.innerWidth) return;
      const sceneY = (el: HTMLElement, p: number) =>
        el.offsetTop + p * Math.max(1, el.offsetHeight - vh);
      let y: number | null = null;
      const pubs = document.getElementById("pubs");
      const proj = document.getElementById("proj");
      const close = document.getElementById("close");
      if (!staticStack && pubs && t.closest("#card1")) y = sceneY(pubs, 0.12);
      else if (!staticStack && pubs && t.closest("#card2")) y = sceneY(pubs, 0.62);
      else if (close && t.closest("#closeInner")) y = sceneY(close, 0.75);
      else if (!staticStack && proj) {
        const panel = t.closest(".h-panel") as HTMLElement | null;
        const track = document.getElementById("hTrack");
        if (panel && track) {
          const max = Math.max(1, track.scrollWidth - window.innerWidth * 0.94);
          const p = (panel.offsetLeft + panel.offsetWidth / 2 - window.innerWidth / 2) / max;
          y = sceneY(proj, Math.min(1, Math.max(0, p)));
        }
      }
      // Next frame, so the browser's own instant focus-reveal can't cancel it.
      // Instant, not smooth: a keyboard jump across scenes glided for
      // ~1s with the focused link thousands of px off-screen (measured:
      // "View code" focused at top:3291 in an 800px viewport), and a
      // fast tabber outran the scroll entirely. Focus must be visible
      // the moment it lands.
      if (y !== null) requestAnimationFrame(() => window.scrollTo({ top: y, behavior: "auto" }));
    };
    document.addEventListener("focusin", onFocusIn);
    return () => document.removeEventListener("focusin", onFocusIn);
  }, []);
  return null;
}
