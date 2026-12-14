"use client";

/* The Map direction (picked 2026-12-12: "build the map but keep elements
   of index and organize the graph more" + "add a better reactive bg").
   Organized graph: five numbered zones on a legible structure — Research
   NW, Work as an aligned east column, Projects SW, Education north,
   Contact south — hairline zone frames, Index numbering on every node,
   @GrokSet as the full-loud plate. Reactive background: a dither dot
   field that parts around the pointer, strand pulses (white = human,
   loud = model) travelling the edges, parallax with the camera.
   The static Index section below the map (server-rendered) is the
   accessible / no-JS path; this component is the interactive layer. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { GlassCard } from "@/components/liquid-glass/glass-card";
import { BibButton } from "./islands";
import {
  CENTRE, EMAIL_HREF, GITHUB_HREF, LINKS, LINKEDIN_HREF, NODES,
  RESUME_HREF, STATS, WORLD, ZONES, type MapNode, type ZoneId,
} from "./data";

const byId = Object.fromEntries(NODES.map((n) => [n.id, n])) as Record<string, MapNode>;
/* NODES is in map-layout order (04.1 sits third, 04.2 near the end);
   panel prev/next follows the printed Index numbering instead, so
   stepping through entries never jumps 01.2 -> 04.1 -> 02.1. */
const ORDERED = [...NODES].sort((a, b) => a.idx.localeCompare(b.idx));
const zoneOf = (id: ZoneId) => ZONES.find((z) => z.id === id)!;

interface Edge {
  id: string; /* node id, or "a|b" for cross-links */
  x1: number; y1: number; cx: number; cy: number; x2: number; y2: number;
  cross: boolean;
}

function buildEdges(): Edge[] {
  const edges: Edge[] = [];
  const mk = (id: string, x1: number, y1: number, x2: number, y2: number, bow: number, cross: boolean): Edge => {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    const px = -dy / len, py = dx / len, bend = bow * len;
    return { id, x1, y1, cx: mx + px * bend, cy: my + py * bend, x2, y2, cross };
  };
  for (const n of NODES) {
    const dx = n.x - CENTRE.x, dy = n.y - CENTRE.y, len = Math.hypot(dx, dy);
    const ux = dx / len, uy = dy / len;
    /* strand starts at the hero's edge, never under the name */
    const r = 1 / Math.hypot(ux / 560, uy / 380);
    edges.push(mk(n.id, CENTRE.x + ux * r, CENTRE.y + uy * r, n.x, n.y, n.x < CENTRE.x ? 0.1 : -0.1, false));
  }
  for (const [a, b] of LINKS) {
    const A = byId[a], B = byId[b];
    edges.push(mk(`${a}|${b}`, A.x, A.y, B.x, B.y, 0.06, true));
  }
  return edges;
}

const EDGES = buildEdges();
const clampS = (s: number) => Math.min(2.4, Math.max(0.14, s));
/* Semantic-zoom cutoff: below it node cards are title-only. */
const farThreshold = () => (window.innerWidth < 760 ? 0.95 : 0.55);

export default function MapPage() {
  const secRef = useRef<HTMLElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mmRectRef = useRef<SVGRectElement>(null);
  const cam = useRef({ x: CENTRE.x, y: CENTRE.y, s: 0.45 });
  const anim = useRef(0);
  const inertia = useRef(0);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const dragMoved = useRef(0);
  const lastPinch = useRef(0);
  const vel = useRef({ x: 0, y: 0 });
  const interacted = useRef(false);
  /* Zone the camera was explicitly flown to. The rail highlight used to
     infer it from the nearest zone cam, which breaks once framing is
     biased (Work's column sits right of centre with the hero as left
     context — the camera centre then sits nearer Education's cam than
     Work's). Explicit until a manual pan/zoom hands it back to the
     nearest-centre inference. */
  const zoneRef = useRef<string | null>(null);
  const reduced = useRef(false);
  const [mounted, setMounted] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [railOn, setRailOn] = useState<string>("overview");
  /* Semantic-zoom tier as state, not a classList toggle: the section's
     className is React-rendered, so any re-render (hover above all)
     wiped an imperatively-toggled "far" until the next camera move —
     hovering one card at overview swapped every kicker to its date at
     far size, ellipsized, and popped the chips row in. */
  const [far, setFar] = useState(true);
  /* Same lesson as far: the view's className is React-rendered, and a
     pan re-renders (rail highlight, tier crossing), which wiped an
     imperatively-added "dragging" and flipped the cursor back to grab
     mid-drag. */
  const [dragging, setDragging] = useState(false);
  const railRef = useRef<HTMLElement>(null);
  /* Bottom-row rail (phone/tablet/landscape) holds ~970px of items in
     as little as 364px with the scrollbar hidden — nothing said it
     scrolls, and the active zone could sit off-screen after a pan.
     Edge fades mark the side with more items; the active item scrolls
     itself into view when the highlight moves out of the row. */
  const [railFade, setRailFade] = useState({ l: false, r: false });
  const syncRailFade = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    const l = rail.scrollLeft > 4;
    const r = rail.scrollLeft < rail.scrollWidth - rail.clientWidth - 4;
    setRailFade((prev) => (prev.l === l && prev.r === r ? prev : { l, r }));
  }, []);
  const selectedRef = useRef<string | null>(null);
  selectedRef.current = selected;
  const hoverRef = useRef<string | null>(null);
  hoverRef.current = hover;

  /* ---------- reactive background ---------- */
  const bg = useRef({
    raf: 0, running: false, visible: true,
    pointer: { x: -9999, y: -9999, t: 0 },
    pulses: [] as { e: Edge; t: number; v: number; lime: boolean }[],
    spawnTimer: 0 as ReturnType<typeof setTimeout> | 0,
  });

  const wakeBg = useCallback(() => {
    const b = bg.current;
    if (b.running || !b.visible) return;
    b.running = true;
    const draw = () => {
      const canvas = canvasRef.current, view = viewRef.current;
      if (!canvas || !view) { b.running = false; return; }
      const r = view.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(r.width * dpr) || canvas.height !== Math.round(r.height * dpr)) {
        canvas.width = Math.round(r.width * dpr);
        canvas.height = Math.round(r.height * dpr);
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) { b.running = false; return; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, r.width, r.height);
      const c = cam.current;
      const now = performance.now();
      const pAge = now - b.pointer.t;
      const pActive = !reduced.current && pAge < 1400;
      const pStrength = pActive ? Math.min(1, (1400 - pAge) / 500) : 0;

      /* dither dot field, parallaxed against the camera, parting
         around the pointer and brightening loud near it */
      const spacing = 44;
      const ox = ((-c.x * c.s * 0.35) % spacing + spacing) % spacing;
      const oy = ((-c.y * c.s * 0.35) % spacing + spacing) % spacing;
      const R = 185;
      for (let gx = ox - spacing; gx < r.width + spacing; gx += spacing) {
        for (let gy = oy - spacing; gy < r.height + spacing; gy += spacing) {
          let x = gx, y = gy, a = 0.13, rad = 1.35, lime = 0;
          if (pStrength > 0) {
            const dx = gx - b.pointer.x, dy = gy - b.pointer.y;
            const d = Math.hypot(dx, dy);
            if (d < R && d > 0.01) {
              const f = (1 - d / R) * pStrength;
              x += (dx / d) * f * 17;
              y += (dy / d) * f * 17;
              a += f * 0.55; rad += f * 1.5; lime = f;
            }
          }
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, Math.PI * 2);
          ctx.fillStyle = lime > 0.04
            ? `rgba(255,230,0,${a})`
            : `rgba(220,214,200,${a})`;
          ctx.fill();
        }
      }

      /* strand pulses travelling the edges: white one way (human),
         lime back (model) — his research, as traffic on the map */
      const toScreen = (wx: number, wy: number) => [
        r.width / 2 + (wx - c.x) * c.s,
        r.height / 2 + (wy - c.y) * c.s,
      ] as const;
      const bez = (e: Edge, t: number) => {
        const u = 1 - t;
        return [
          u * u * e.x1 + 2 * u * t * e.cx + t * t * e.x2,
          u * u * e.y1 + 2 * u * t * e.cy + t * t * e.y2,
        ] as const;
      };
      b.pulses = b.pulses.filter((p) => p.t <= 1.05);
      for (const p of b.pulses) {
        p.t += p.v;
        for (let k = 0; k < 5; k++) {
          const tt = p.lime ? p.t - k * 0.012 : 1 - p.t + k * 0.012;
          if (tt < 0 || tt > 1) continue;
          const [wx, wy] = bez(p.e, tt);
          const [sx, sy] = toScreen(wx, wy);
          const fade = (1 - k / 5) * 0.9;
          ctx.beginPath();
          ctx.arc(sx, sy, k === 0 ? 3.4 : 2.4, 0, Math.PI * 2);
          ctx.fillStyle = p.lime
            ? `rgba(255,230,0,${fade})`
            : `rgba(244,241,234,${fade})`;
          ctx.shadowBlur = k === 0 ? 14 : 0;
          ctx.shadowColor = p.lime ? "#ffe600" : "#f4f1ea";
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }

      /* hover / selection halo on the node, breathing */
      const focusId = hoverRef.current || selectedRef.current;
      if (focusId && byId[focusId]) {
        const n = byId[focusId];
        const [sx, sy] = toScreen(n.x, n.y);
        const breathe = reduced.current ? 0 : Math.sin(now / 420) * 6;
        const rad = (n.w / 2 + 26) * c.s + breathe;
        const g = ctx.createRadialGradient(sx, sy, rad * 0.35, sx, sy, rad);
        g.addColorStop(0, "rgba(255,230,0,0.12)");
        g.addColorStop(1, "rgba(255,230,0,0)");
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();
      }

      const busy = b.pulses.length > 0 || pActive || !!focusId;
      if (busy && b.visible && !document.hidden) {
        b.raf = requestAnimationFrame(draw);
      } else {
        b.running = false;
      }
    };
    b.raf = requestAnimationFrame(draw);
  }, []);

  const spawnPulse = useCallback((edge?: Edge, lime?: boolean) => {
    if (reduced.current) return;
    const e = edge || EDGES[Math.floor(Math.random() * (EDGES.length - LINKS.length))];
    bg.current.pulses.push({
      e, t: 0, v: 0.0045 + Math.random() * 0.003,
      lime: lime ?? Math.random() > 0.5,
    });
    wakeBg();
  }, [wakeBg]);

  const burst = useCallback((id: string) => {
    for (const e of EDGES) {
      if (e.id === id || e.id.split("|").includes(id)) {
        spawnPulse(e, true);
        spawnPulse(e, false);
      }
    }
  }, [spawnPulse]);

  /* ---------- camera ---------- */
  const fitCam = useCallback(() => {
    const view = viewRef.current;
    const r = view ? view.getBoundingClientRect() : { width: 1280, height: 800 };
    if (r.width < 920 || r.height <= 560) {
      /* Hero-centred framing (narrow, or short enough that fitting the
         whole map turns it microscopic — a landscape phone got a 37px
         name with the top row ghosting through the nav glass, and at
         360px the bottom rail sat on the hero's second row of links).
         Scale and centre so the hero box itself clears the nav above
         and the bottom chrome below; nodes peeking past the edges is
         the map inviting a pan, chrome covering the hero is not. */
      const heroH = r.width < 760 ? 860 : 732; /* world height of .map-hero */
      const bandTop = 84;
      const bandBottom = r.height <= 500 ? r.height - 78
        : r.width < 920 ? r.height - 152 : r.height - 24;
      /* On a portrait phone, frame hero + contact as one box (hero top
         470 to Say hello's bottom ~1661): centring the hero alone left
         the card's title behind the bottom rail and its email peeking
         between rail and dock — chrome covering a card reads broken,
         where a card cropped by the screen edge invites a pan. The
         frame centre sits 165 world units below the hero centre.
         Landscape phones keep hero-only framing: the band is too short
         to carry both without shrinking the name to nothing. */
      const phone = r.width < 760 && r.height > 500;
      const frameH = phone ? 1190 : heroH;
      const frameCentre = CENTRE.y + (phone ? 165 : 0);
      const s = Math.min(r.width < 760 ? 0.54 : 0.5, (bandBottom - bandTop) / frameH);
      /* Centre the frame in the band, don't just clamp it inside: when
         the scale cap left slack (phone, tablet) the hero sat low and
         the contact zone tab + Say hello card slid under the bottom
         rail/dock. s already guarantees frameH*s fits the band, so
         centring can never push the frame into the chrome. */
      const y = frameCentre - ((bandTop + bandBottom) / 2 - r.height / 2) / s;
      return { x: CENTRE.x, y, s };
    }
    const L = 228, R = 28, T = 92, B = 108; /* clear of rail / nav / dock */
    const bx0 = 230, bx1 = 2520, by0 = 80, by1 = 1720;
    const s = Math.min((r.width - L - R) / (bx1 - bx0), (r.height - T - B) / (by1 - by0));
    return {
      x: (bx0 + bx1) / 2 - ((L + (r.width - L - R) / 2) - r.width / 2) / s,
      y: (by0 + by1) / 2 - ((T + (r.height - T - B) / 2) - r.height / 2) / s,
      s,
    };
  }, []);

  const apply = useCallback(() => {
    const view = viewRef.current, world = worldRef.current;
    if (!view || !world) return;
    const r = view.getBoundingClientRect();
    const c = cam.current;
    world.style.transform =
      `translate(${r.width / 2 - c.x * c.s}px,${r.height / 2 - c.y * c.s}px) scale(${c.s})`;
    /* semantic zoom: kind kickers when far, dates + chips when near */
    setFar(c.s < farThreshold());
    const mm = mmRectRef.current;
    if (mm) {
      /* Clamp to the world (inset by half the stroke): at fit zoom the
         viewport extends past the world on every side, so the unclamped
         rect's stroke fell outside the minimap and the overview showed
         no viewport at all. Clamped, fit reads as a bone frame around
         the whole map — "you see everything" — and zooming in shrinks
         it truthfully. */
      const x0 = Math.max(12, c.x - r.width / 2 / c.s);
      const y0 = Math.max(12, c.y - r.height / 2 / c.s);
      const x1 = Math.min(WORLD.w - 12, c.x + r.width / 2 / c.s);
      const y1 = Math.min(WORLD.h - 12, c.y + r.height / 2 / c.s);
      mm.setAttribute("x", String(x0));
      mm.setAttribute("y", String(y0));
      mm.setAttribute("width", String(Math.max(0, x1 - x0)));
      mm.setAttribute("height", String(Math.max(0, y1 - y0)));
    }
    /* rail highlight: selected node's zone, else nearest zone centre */
    let on = "overview";
    const sel = selectedRef.current;
    if (sel) on = byId[sel].zone;
    else if (zoneRef.current) on = zoneRef.current;
    else {
      let bd = Infinity;
      const f = fitCam();
      const dOver = Math.abs(c.s - f.s) * 700 + Math.hypot(c.x - f.x, c.y - f.y) * 0.4;
      bd = dOver;
      for (const z of ZONES) {
        const d = Math.hypot(c.x - z.cam.x, c.y - z.cam.y);
        if (d < bd) { bd = d; on = z.id; }
      }
    }
    setRailOn((prev) => (prev === on ? prev : on));
    wakeBg();
  }, [fitCam, wakeBg]);

  const flyTo = useCallback((x: number, y: number, s: number, dur = 1150) => {
    if (reduced.current) dur = 0;
    cancelAnimationFrame(anim.current);
    const from = { ...cam.current };
    const t0 = performance.now();
    const dist = Math.hypot(x - from.x, y - from.y);
    const dip = Math.min(0.3, dist / 5200); /* long jumps pull back, then dive */
    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const step = (now: number) => {
      const t = dur ? Math.min(1, (now - t0) / dur) : 1;
      const e = ease(t);
      cam.current.x = from.x + (x - from.x) * e;
      cam.current.y = from.y + (y - from.y) * e;
      cam.current.s =
        Math.exp(Math.log(from.s) + (Math.log(clampS(s)) - Math.log(from.s)) * e) *
        (1 - dip * Math.sin(Math.PI * e));
      apply();
      if (t < 1) anim.current = requestAnimationFrame(step);
    };
    anim.current = requestAnimationFrame(step);
  }, [apply]);

  const fit = useCallback((dur = 1150) => {
    zoneRef.current = "overview";
    const f = fitCam();
    flyTo(f.x, f.y, f.s, dur);
  }, [fitCam, flyTo]);

  const select = useCallback((id: string | null, move = true) => {
    setSelected(id);
    selectedRef.current = id;
    if (!id) { apply(); return; }
    burst(id);
    if (move) {
      const n = byId[id];
      const phone = window.innerWidth < 760;
      const s = phone ? 0.68 : Math.max(cam.current.s, 0.88);
      /* shift centre so the panel (right / bottom sheet) never covers the node */
      flyTo(n.x + (phone ? 0 : 250 / s * 0.88), n.y + (phone ? 320 : 0), s, 1150);
    } else apply();
  }, [apply, burst, flyTo]);

  const goZone = useCallback((id: string) => {
    interacted.current = true;
    setMenuOpen(false);
    select(null, false);
    if (id === "overview") { fit(1150); return; }
    const z = zoneOf(id as ZoneId);
    const vw = window.innerWidth;
    const phone = vw < 760;
    let s = phone ? (z.cam.sm ?? Math.max(z.cam.s, 0.62)) : z.cam.s;
    if (phone && z.frame.w > z.frame.h) {
      /* Wide zone on a phone (Research's two side-by-side papers):
         framing the whole frame shrinks both cards to miniatures, and
         the old fixed scale cropped both. Frame the lead node at a
         readable scale instead — the next card peeks past the edge,
         the zone tab still reads, same language as the hero framing. */
      const lead = NODES.find((n) => n.zone === z.id)!;
      zoneRef.current = z.id;
      flyTo(lead.x, lead.y, Math.min(s, 0.7), 1250);
      return;
    }
    zoneRef.current = z.id;
    /* Never wider than the usable width (rail on desktop, margins
       elsewhere), and centre in that usable band, not the raw
       viewport — at tablet width the Research frame used to slide
       under the rail, and on desktop every zone sat left of centre
       in the space the rail leaves. Same vertically: the frame must
       fit between nav and bottom chrome, centred in that band —
       Work's tall frame centred on the raw viewport put its zone
       tab behind the nav on desktop, and on phone the first card
       sat under the nav while the last hid behind the rail. The
       height cap floors at 0.41 on phone so Work's six cards stay
       readable titles rather than miniatures (0.44 left the last
       title behind the bottom rail at 390×844); a frame still taller
       than the band top-aligns under the nav instead of centring
       under both chromes. Landscape phones (short viewport) keep
       the old centre-crop — capping there shrinks zones to stamps. */
    const vh = window.innerHeight;
    const L = vw > 920 ? 228 : 16, R = vw > 920 ? 28 : 16;
    const T = phone ? 76 : 92, B = phone ? 164 : 28;
    s = Math.min(s, (vw - L - R) / z.frame.w);
    if (vh > 500) s = Math.min(s, Math.max((vh - T - B) / z.frame.h, phone ? 0.41 : 0));
    /* A tall narrow zone (Work) centred in the band leaves a void on
       the outer side and crops the hero under the rail; bias it
       outward so the name and stats read as left context and the
       strands between them and the column stay in frame. */
    const bias = vw > 920 && z.frame.h > z.frame.w * 2
      ? Math.min(240, Math.max(0, (vw - 1100) * 0.35)) : 0;
    const x = z.cam.x - ((L + (vw - L - R) / 2 + bias) - vw / 2) / s;
    let y = z.cam.y;
    if (vh > 500) {
      y = z.frame.h * s > vh - T - B
        ? z.frame.y + (vh / 2 - T) / s
        : z.cam.y - ((T + (vh - T - B) / 2) - vh / 2) / s;
    }
    flyTo(x, y, s, 1250);
  }, [fit, flyTo, select]);

  /* ---------- lifecycle ---------- */
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduced.current = mq.matches;
    const onMq = () => { reduced.current = mq.matches; wakeBg(); };
    mq.addEventListener("change", onMq);

    const f = fitCam();
    /* Intro starts 22% closer and settles to fit — but never across the
       semantic-zoom cutoff: on tablet and large desktops fit is title-only
       while fit*1.22 is not, so every card visibly collapsed mid-intro. */
    const startS = f.s < farThreshold()
      ? Math.min(f.s * 1.22, farThreshold() * 0.98)
      : f.s * 1.22;
    cam.current = { x: CENTRE.x, y: CENTRE.y - 90, s: startS };
    setMounted(true);
    apply();
    const intro = requestAnimationFrame(() => fit(reduced.current ? 0 : 1350));

    /* ambient strand traffic, only while the map is on screen */
    const b = bg.current;
    const spawnLoop = () => {
      b.spawnTimer = setTimeout(() => {
        if (b.visible && !document.hidden) spawnPulse();
        spawnLoop();
      }, 2100 + Math.random() * 1600);
    };
    spawnLoop();
    spawnPulse(); spawnPulse();

    const io = new IntersectionObserver(
      (es) => { b.visible = es[0].isIntersecting; if (b.visible) wakeBg(); },
      { threshold: 0.05 },
    );
    if (secRef.current) io.observe(secRef.current);

    const onResize = () => {
      if (!interacted.current) { const ff = fitCam(); cam.current = ff; }
      apply();
    };
    window.addEventListener("resize", onResize);
    return () => {
      mq.removeEventListener("change", onMq);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(intro);
      cancelAnimationFrame(anim.current);
      cancelAnimationFrame(inertia.current);
      if (b.spawnTimer) clearTimeout(b.spawnTimer);
      io.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement;
      if (t.closest("input,textarea,select")) return;
      if (e.key === "Escape") { select(null); setMenuOpen(false); }
      else if (e.key === "+" || e.key === "=") flyTo(cam.current.x, cam.current.y, cam.current.s * 1.45, 520);
      else if (e.key === "-") flyTo(cam.current.x, cam.current.y, cam.current.s / 1.45, 520);
      else if (e.key === "0") { select(null, false); fit(1000); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fit, flyTo, select]);

  useEffect(() => {
    syncRailFade();
    window.addEventListener("resize", syncRailFade);
    return () => window.removeEventListener("resize", syncRailFade);
  }, [syncRailFade]);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail || rail.scrollWidth <= rail.clientWidth + 4) return;
    const active = rail.querySelector<HTMLElement>(".on");
    if (!active) return;
    const al = active.offsetLeft, ar = al + active.offsetWidth;
    if (al < rail.scrollLeft + 8 || ar > rail.scrollLeft + rail.clientWidth - 8) {
      rail.scrollTo({
        left: al - (rail.clientWidth - active.offsetWidth) / 2,
        behavior: reduced.current ? "auto" : "smooth",
      });
    }
  }, [railOn]);

  /* ---------- pointer: pan / pinch / wheel / reactive bg ---------- */
  const zoomAt = useCallback((cx: number, cy: number, f: number) => {
    const view = viewRef.current;
    if (!view) return;
    const r = view.getBoundingClientRect();
    const c = cam.current;
    const s2 = clampS(c.s * f);
    c.x = c.x + (cx - r.left - r.width / 2) / c.s - (cx - r.left - r.width / 2) / s2;
    c.y = c.y + (cy - r.top - r.height / 2) / c.s - (cy - r.top - r.height / 2) / s2;
    c.s = s2;
    apply();
  }, [apply]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      interacted.current = true;
      zoneRef.current = null;
      cancelAnimationFrame(anim.current);
      zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)));
    };
    view.addEventListener("wheel", onWheel, { passive: false });
    return () => view.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("a,button")) return;
    interacted.current = true;
    viewRef.current?.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragMoved.current = 0;
    cancelAnimationFrame(anim.current);
    cancelAnimationFrame(inertia.current);
    setDragging(true);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const view = viewRef.current;
    if (view) {
      const r = view.getBoundingClientRect();
      bg.current.pointer = { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() };
      wakeBg();
    }
    if (!pointers.current.has(e.pointerId)) return;
    const prev = pointers.current.get(e.pointerId)!;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, bb] = [...pointers.current.values()];
      const d = Math.hypot(a.x - bb.x, a.y - bb.y);
      if (lastPinch.current) zoomAt((a.x + bb.x) / 2, (a.y + bb.y) / 2, d / lastPinch.current);
      lastPinch.current = d;
      dragMoved.current += 10;
      return;
    }
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    dragMoved.current += Math.abs(dx) + Math.abs(dy);
    if (dragMoved.current > 6) zoneRef.current = null;
    cam.current.x -= dx / cam.current.s;
    cam.current.y -= dy / cam.current.s;
    vel.current.x = vel.current.x * 0.6 + (-dx / cam.current.s) * 0.4;
    vel.current.y = vel.current.y * 0.6 + (-dy / cam.current.s) * 0.4;
    apply();
  };
  const endPointer = (e: React.PointerEvent) => {
    const wasDrag = dragMoved.current > 6;
    pointers.current.delete(e.pointerId);
    lastPinch.current = 0;
    if (pointers.current.size) return;
    setDragging(false);
    if (wasDrag && Math.hypot(vel.current.x, vel.current.y) > 2 && !reduced.current) {
      let vx = Math.max(-16, Math.min(16, vel.current.x));
      let vy = Math.max(-16, Math.min(16, vel.current.y));
      const glide = () => {
        vx *= 0.88; vy *= 0.88;
        cam.current.x += vx; cam.current.y += vy;
        apply();
        if (Math.hypot(vx, vy) > 0.4) inertia.current = requestAnimationFrame(glide);
      };
      inertia.current = requestAnimationFrame(glide);
    } else if (!wasDrag && !(e.target as HTMLElement).closest("a,button,.map-hero")) {
      select(null);
    }
    vel.current = { x: 0, y: 0 };
  };

  /* ---------- render helpers ---------- */
  const focusId = hover || selected;
  const litEdges = useMemo(() => {
    if (!focusId) return null;
    return new Set(EDGES.filter((e) => e.id === focusId || e.id.split("|").includes(focusId)).map((e) => e.id));
  }, [focusId]);
  const dimNodes = useMemo(() => {
    if (!focusId) return null;
    const keep = new Set([focusId]);
    for (const [a, b] of LINKS) {
      if (a === focusId) keep.add(b);
      if (b === focusId) keep.add(a);
    }
    return keep;
  }, [focusId]);

  const strandPath = (e: Edge, off: number) => {
    const dx = e.x2 - e.x1, dy = e.y2 - e.y1, len = Math.hypot(dx, dy) || 1;
    const px = -dy / len, py = dx / len;
    return `M ${e.x1 + px * off} ${e.y1 + py * off} Q ${e.cx + px * off} ${e.cy + py * off} ${e.x2 + px * off} ${e.y2 + py * off}`;
  };

  const sel = selected ? byId[selected] : null;
  const selIdx = sel ? ORDERED.indexOf(sel) : -1;
  const prevNode = sel ? ORDERED[(selIdx - 1 + ORDERED.length) % ORDERED.length] : null;
  const nextNode = sel ? ORDERED[(selIdx + 1) % ORDERED.length] : null;

  const railItems = [
    { id: "overview", num: "00", label: "Overview", count: "" },
    ...ZONES.map((z) => ({ id: z.id as string, num: z.num, label: z.label, count: z.count })),
  ];

  return (
    <section
      ref={secRef}
      className={`mapsec${mounted ? " mounted" : ""}${far ? " far" : ""}${selected ? " panel-open" : ""}${hover && !selected ? " hovering" : ""}`}
      id="map"
      aria-label="Map of Berat Ercevik's papers, roles, and projects"
    >
      <canvas ref={canvasRef} className="map-bg" aria-hidden="true" />
      <div
        ref={viewRef}
        className={`map-view${dragging ? " dragging" : ""}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
      >
        <div ref={worldRef} className="map-world">
          <div className="dither d1" aria-hidden="true" />
          <div className="dither d2" aria-hidden="true" />
          <div className="dither d3" aria-hidden="true" />

          {ZONES.map((z) => (
            <div
              key={z.id}
              className={`zone-frame${railOn === z.id ? " on" : ""}`}
              style={{ left: z.frame.x, top: z.frame.y, width: z.frame.w, height: z.frame.h }}
              aria-hidden="true"
            >
              <span className="zone-tab">
                <b>{z.num}</b> {z.label.toUpperCase()}
                {z.count ? <i>{z.count} {z.count === "1" ? "entry" : "entries"}</i> : null}
              </span>
            </div>
          ))}

          <svg className={`strands${focusId ? " focus" : ""}`} viewBox={`0 0 ${WORLD.w} ${WORLD.h}`} aria-hidden="true">
            {EDGES.map((e) => {
              const lit = litEdges?.has(e.id);
              const cls = `${e.cross ? " xlink" : ""}${lit ? " lit" : ""}`;
              return (
                <g key={e.id}>
                  <path className={`strand human${cls}`} d={strandPath(e, -7)} />
                  <path className={`strand model${cls}`} d={strandPath(e, 7)} />
                  <path className={`strand turns-h${cls}`} d={strandPath(e, -7)} />
                  <path className={`strand turns-m${cls}`} d={strandPath(e, 7)} />
                </g>
              );
            })}
          </svg>

          <div className="map-hero">
            <div className="kick">Berat Ercevik</div>
            <h1>BERAT<br /><span className="cy">ERCEVIK</span></h1>
            <p className="role">Software engineer &amp; <b>LLM researcher</b></p>
            <p className="thesis">
              I study how people really talk to AI in the wild — and how AI
              gets better at the skills they ask for.
            </p>
            <div className="legend" aria-hidden="true">
              <span className="h"><i />human</span>
              <span className="m"><i />model</span>
            </div>
            <div className="hero-stats">
              {STATS.map((s) => (
                <div key={s.num}><b>{s.num}</b><small>{s.short}</small></div>
              ))}
            </div>
            <div className="hero-links">
              <GlassButton asChild size="lg" tint={0.97}>
                <a href={RESUME_HREF} target="_blank" rel="noreferrer">Resume</a>
              </GlassButton>
              <GlassButton asChild size="lg" tint={0.97}><a href={GITHUB_HREF} target="_blank" rel="noreferrer">GitHub</a></GlassButton>
              <GlassButton asChild size="lg" tint={0.97}><a href={LINKEDIN_HREF} target="_blank" rel="noreferrer">LinkedIn</a></GlassButton>
              <GlassButton asChild size="lg" tint={0.97}><a href={EMAIL_HREF}>Email</a></GlassButton>
            </div>
          </div>

          {NODES.map((n) => (
            <button
              key={n.id}
              type="button"
              className={`node tier${n.tier}${n.plate ? " plate" : ""}${selected === n.id ? " sel" : ""}${dimNodes && !dimNodes.has(n.id) ? (selected ? " dim" : " dim-soft") : ""}`}
              style={{ left: n.x, top: n.y, width: n.w }}
              aria-label={`${n.title} — ${n.kind}, ${n.when}`}
              aria-pressed={selected === n.id}
              onClick={() => { interacted.current = true; select(n.id); }}
              onPointerEnter={() => { setHover(n.id); burst(n.id); }}
              onPointerLeave={() => setHover(null)}
              onFocus={(e) => {
                setHover(n.id);
                /* keyboard arrival: bring the node into view, instantly
                   enough that focus is never off-screen */
                if (e.currentTarget.matches(":focus-visible")) {
                  interacted.current = true;
                  flyTo(n.x, n.y, Math.max(cam.current.s, 0.8), reduced.current ? 0 : 650);
                }
              }}
              onBlur={() => setHover(null)}
            >
              <span className="pin" aria-hidden="true" />
              {n.now && <span className="now">NOW</span>}
              <span className="nk">
                <b>{n.idx}</b>
                {/* Semantic zoom swaps the kicker, not just the size:
                    far shows the kind, near shows the date. Kind + date
                    together wrapped to a ragged second line on most
                    cards at near zoom; the zone tab and idx already
                    name the kind, and the panel carries both. */}
                <span className="nk-full">{n.when}</span>
                <span className="nk-short">{n.kind}</span>
              </span>
              <span className="nt">{n.title}</span>
              <span className="nm">
                {n.meta.map((m, i) => (
                  <span key={i} dangerouslySetInnerHTML={{ __html: m }} />
                ))}
              </span>
              <span className="chips" aria-hidden="true">
                {/* narrow cards fit two chips on the single row */}
                {n.tags.slice(0, n.w <= 340 ? 2 : 3).map((t) => <span key={t}>{t}</span>)}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="map-vignette" aria-hidden="true" />

      {/* ---------- chrome ---------- */}
      <header className="map-nav">
        {/* near-opaque face like the panel/menu: clear glass let node
            titles and the lime plate ghost through the nav at near zoom */}
        <GlassCard live tint={0.97} blur={5} className="navshell">
          <nav aria-label="Map">
            <button type="button" className="brand" onClick={() => goZone("overview")}>
              Berat Ercevik <span className="brand-map">/ Map</span>
            </button>
            <div className="links">
              {ZONES.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  className={railOn === z.id ? "active" : ""}
                  onClick={() => goZone(z.id)}
                >
                  <span className="lnum">{z.num}</span> {z.label}
                </button>
              ))}
              <a href="#index" className="nav-index">Index ↓</a>
              <GlassButton asChild size="md" tint={0.97} className="nav-resume">
                <a href={RESUME_HREF} target="_blank" rel="noreferrer">Resume</a>
              </GlassButton>
            </div>
            <GlassButton
              size="sm" material="tinted"
              className="menu-btn bg-[#1d1d1e] text-white"
              aria-expanded={menuOpen}
              aria-controls="map-menu"
              aria-label="Toggle navigation menu"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? "✕" : "☰"}
            </GlassButton>
          </nav>
        </GlassCard>
        {menuOpen && (
          <GlassCard live tint={0.97} blur={5} className="m-menu" id="map-menu">
            {railItems.map((r) => (
              <button key={r.id} type="button" onClick={() => goZone(r.id)}>
                <span className="lnum">{r.num}</span> {r.label}
              </button>
            ))}
            <a href="#index" onClick={() => setMenuOpen(false)}>Index ↓</a>
            <a href={RESUME_HREF} target="_blank" rel="noreferrer" onClick={() => setMenuOpen(false)}>Resume</a>
            <a href={GITHUB_HREF} target="_blank" rel="noreferrer" onClick={() => setMenuOpen(false)}>GitHub</a>
            <a href={LINKEDIN_HREF} target="_blank" rel="noreferrer" onClick={() => setMenuOpen(false)}>LinkedIn</a>
            <a href={EMAIL_HREF} onClick={() => setMenuOpen(false)}>Email</a>
          </GlassCard>
        )}
      </header>

      <nav
        ref={railRef}
        onScroll={syncRailFade}
        className={`map-rail${railFade.l ? " fade-l" : ""}${railFade.r ? " fade-r" : ""}`}
        aria-label="Map index"
      >
        {railItems.map((r) => (
          <button
            key={r.id}
            type="button"
            className={railOn === r.id ? "on" : ""}
            aria-current={railOn === r.id ? "true" : undefined}
            onClick={() => goZone(r.id)}
          >
            <i aria-hidden="true" />
            <span className="rnum">{r.num}</span> {r.label}
            {r.count && <small>{r.count}</small>}
          </button>
        ))}
        <a className="rail-index" href="#index">
          <i aria-hidden="true" />
          <span className="rnum">06</span> Index ↓
        </a>
      </nav>


      <button
          type="button"
          className="minimap"
          aria-label="Minimap — activate to fit the whole map"
          onClick={(e) => {
            const r = (e.currentTarget as HTMLButtonElement).getBoundingClientRect();
            interacted.current = true;
            zoneRef.current = null;
            flyTo(
              ((e.clientX - r.left) / r.width) * WORLD.w,
              ((e.clientY - r.top) / r.height) * WORLD.h,
              Math.max(cam.current.s, fitCam().s * 1.5),
              1050,
            );
          }}
        >
          <svg viewBox={`0 0 ${WORLD.w} ${WORLD.h}`} preserveAspectRatio="none" aria-hidden="true">
            {/* zone plates carry a faint fill + firmer stroke so the
                minimap reads as a miniature of the map's five zones,
                not loose dots; the centre gets a filled bone dot inside
                its ring so the name anchor is findable at a glance */}
            {ZONES.map((z) => (
              <rect key={z.id} x={z.frame.x} y={z.frame.y} width={z.frame.w} height={z.frame.h}
                fill={railOn === z.id ? "rgba(207,201,187,.18)" : "rgba(207,201,187,.06)"}
                stroke={railOn === z.id ? "rgba(244,241,234,.95)" : "rgba(230,224,210,.5)"} strokeWidth="14" />
            ))}
            {/* zone numerals in the rail's numbering — without them the
                plates were anonymous rectangles and the minimap only
                made sense once you already knew the layout */}
            {ZONES.map((z) => (
              <text key={z.id} x={z.frame.x + 48} y={z.frame.y + 150}
                fontFamily="var(--mono)" fontSize="128" fontWeight="700"
                fill={railOn === z.id ? "#f4f1ea" : "rgba(230,224,210,.62)"}>{z.num}</text>
            ))}
            {NODES.map((n) => (
              <circle key={n.id} cx={n.x} cy={n.y} r="54"
                fill={n.plate ? "#ffe600" : n.zone === "research" ? "#f4f1ea" : "#e6e0d2"} opacity=".9" />
            ))}
            <circle cx={CENTRE.x} cy={CENTRE.y} r="78" fill="none" stroke="#f4f1ea" strokeWidth="16" opacity=".85" />
            <circle cx={CENTRE.x} cy={CENTRE.y} r="32" fill="#f4f1ea" />
            {/* viewport rect in bone + faint tangerine wash: the lime fill
                tinted the whole minimap olive at fit zoom and spent the
                one loud color on chrome */}
            <rect ref={mmRectRef} fill="rgba(207,201,187,.07)" stroke="rgba(244,241,234,.85)" strokeWidth="18" />
          </svg>
      </button>
      <div className="map-dock">
        <div className="zoomctl">
          <button type="button" aria-label="Zoom out" onClick={() => { zoneRef.current = null; flyTo(cam.current.x, cam.current.y, cam.current.s / 1.45, 520); }}>−</button>
          <button type="button" aria-label="Zoom in" onClick={() => { zoneRef.current = null; flyTo(cam.current.x, cam.current.y, cam.current.s * 1.45, 520); }}>+</button>
          <button type="button" className="wide" onClick={() => { select(null, false); fit(1000); }}>FIT</button>
        </div>
      </div>

      {/* ---------- detail panel ---------- */}
      <aside className={`map-panel${sel ? " open" : ""}`} aria-live="polite" aria-hidden={!sel}>
        {sel && (
          <GlassCard live tint={0.97} blur={5} className="panel-card">
            <button type="button" className="pclose" aria-label="Close panel" onClick={() => select(null)}>✕</button>
            <div className="pk">
              <b>{sel.idx}</b> · {sel.kind} · {sel.when}
            </div>
            <h2>{sel.title}</h2>
            {sel.authors && (
              <p className="pauthors" dangerouslySetInnerHTML={{ __html: sel.authors }} />
            )}
            <ul className="pb">
              {sel.body.map((b, i) => (
                <li key={i} dangerouslySetInnerHTML={{ __html: b }} />
              ))}
            </ul>
            <div className="ptags">
              {sel.tags.map((t) => <span key={t}>{t}</span>)}
            </div>
            {(sel.link || sel.bib) && (
              <div className="plinks">
                {sel.link && (
                  <GlassButton asChild size="md" material="tinted" className="bg-[#ffe600] font-semibold text-[#242000]">
                    <a href={sel.link.href} target={sel.link.href.startsWith("mailto") ? undefined : "_blank"} rel="noreferrer">
                      {sel.link.label}
                    </a>
                  </GlassButton>
                )}
                {sel.bib && <BibButton bib={sel.bib} />}
              </div>
            )}
            <div className="pnav">
              <button type="button" onClick={() => prevNode && select(prevNode.id)}>
                ‹ {prevNode?.idx} {prevNode?.title}
              </button>
              <button type="button" onClick={() => nextNode && select(nextNode.id)}>
                {nextNode?.idx} {nextNode?.title} ›
              </button>
            </div>
          </GlassCard>
        )}
      </aside>
    </section>
  );
}
