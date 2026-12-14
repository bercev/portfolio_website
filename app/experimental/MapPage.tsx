"use client";

/* The Globe direction (2026-12-13: "make the map so it's like a globe
   and you can turn the globe with your mouse to rotate it, and at
   different points in the globe it's just like my history — make it
   3D"). The 14 entries sit at lat/long points on a dither-dot sphere,
   clustered by their five Index zones; drag to spin it (inertia on
   release), slow idle rotation, rail/nav rotate a zone to the front,
   click a point for the Liquid Glass detail panel. Canvas orthographic
   projection — no new dependencies; node labels are real DOM buttons
   positioned by the same projection each frame, so the keyboard path
   is the visual path. The static Index below (server-rendered) stays
   the accessible / no-JS / print reading of the same content. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { GlassCard } from "@/components/liquid-glass/glass-card";
import { BibButton } from "./islands";
import {
  EMAIL_HREF, GITHUB_HREF, LINKS, LINKEDIN_HREF, NODES,
  RESUME_HREF, STATS, ZONES, type MapNode, type ZoneId,
} from "./data";

const byId = Object.fromEntries(NODES.map((n) => [n.id, n])) as Record<string, MapNode>;
/* Panel prev/next follows the printed Index numbering, not layout order. */
const ORDERED = [...NODES].sort((a, b) => a.idx.localeCompare(b.idx));
const zoneOf = (id: ZoneId) => ZONES.find((z) => z.id === id)!;

const D2R = Math.PI / 180;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

interface Vec { x: number; y: number; z: number }
const llToVec = (lat: number, lon: number): Vec => {
  const la = lat * D2R, lo = lon * D2R;
  return { x: Math.cos(la) * Math.sin(lo), y: Math.sin(la), z: Math.cos(la) * Math.cos(lo) };
};
const NODE_VEC: Record<string, Vec> = Object.fromEntries(NODES.map((n) => [n.id, llToVec(n.lat, n.lon)]));

/* Zone centroid on the sphere — the rail rotates this to front-centre. */
const ZONE_CENTRE: Record<string, { lat: number; lon: number }> = {};
for (const z of ZONES) {
  const vs = NODES.filter((n) => n.zone === z.id).map((n) => NODE_VEC[n.id]);
  const m = vs.reduce((a, v) => ({ x: a.x + v.x, y: a.y + v.y, z: a.z + v.z }), { x: 0, y: 0, z: 0 });
  const len = Math.hypot(m.x, m.y, m.z) || 1;
  ZONE_CENTRE[z.id] = {
    lat: Math.asin(m.y / len) / D2R,
    lon: Math.atan2(m.x, m.z) / D2R,
  };
}

/* Arcs: sequential within each zone (the history path) + the meaningful
   cross-links, which get the paired human/model treatment. */
interface Arc { id: string; a: string; b: string; cross: boolean }
const ARCS: Arc[] = [];
for (const z of ZONES) {
  const ns = ORDERED.filter((n) => n.zone === z.id);
  for (let i = 0; i + 1 < ns.length; i++)
    ARCS.push({ id: `${ns[i].id}>${ns[i + 1].id}`, a: ns[i].id, b: ns[i + 1].id, cross: false });
}
for (const [a, b] of LINKS) ARCS.push({ id: `${a}|${b}`, a, b, cross: true });

/* Dither-dot sphere surface: fibonacci distribution, his dot identity
   wrapped on the globe. */
const DOTS: Vec[] = (() => {
  const N = 2600, out: Vec[] = [], ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const t = ga * i;
    out.push({ x: Math.cos(t) * r, y, z: Math.sin(t) * r });
  }
  return out;
})();

const HOME = { yaw: -0.1, pitch: 0.26, zoom: 1 };
const INK = "26,23,18";
const LOUD = "11,122,67"; /* deep green — red is out by his order */

export default function MapPage() {
  const secRef = useRef<HTMLElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const coordsRef = useRef<HTMLSpanElement>(null);
  const labelRefs = useRef(new Map<string, HTMLButtonElement>());

  const rot = useRef({ ...HOME });
  const vel = useRef({ yaw: 0, pitch: 0 });
  const anim = useRef(0);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const dragMoved = useRef(0);
  const lastPinch = useRef(0);
  const interacted = useRef(false);
  const lastInteract = useRef(0);
  const hoverGlobe = useRef(false);
  const focusWithin = useRef(false);
  const reduced = useRef(false);
  const visible = useRef(true);
  const zoneRef = useRef<string | null>(null);

  const [mounted, setMounted] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [railOn, setRailOn] = useState<string>("overview");
  const [dragging, setDragging] = useState(false);
  const railRef = useRef<HTMLElement>(null);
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

  const pulses = useRef<{ arc: Arc; t: number; v: number; loud: boolean }[]>([]);
  const pointer = useRef({ x: -9999, y: -9999, t: 0 });

  /* ---------- geometry ---------- */
  const geom = useCallback(() => {
    const view = viewRef.current;
    const r = view ? view.getBoundingClientRect() : { width: 1280, height: 800 };
    const w = r.width, h = r.height;
    let cx: number, cy: number, R: number;
    if (h < 520 && w > 760) { cx = w * 0.69; cy = h * 0.55; R = Math.min(h * 0.35, w * 0.23); }
    else if (w > 1020) { cx = w * 0.675; cy = h * 0.525; R = Math.min(h * 0.365, w * 0.272); }
    else if (w > 760) { cx = w * 0.5; cy = h * 0.635; R = Math.min(h * 0.23, w * 0.38); }
    else { cx = w * 0.5; cy = h * 0.655; R = Math.min(w * 0.45, h * 0.19); }
    return { w, h, cx, cy, R: R * rot.current.zoom };
  }, []);

  const project = useCallback((v: Vec) => {
    const { yaw, pitch } = rot.current;
    const cy1 = Math.cos(yaw), sy1 = Math.sin(yaw);
    const x1 = v.x * cy1 + v.z * sy1;
    const z1 = -v.x * sy1 + v.z * cy1;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const y2 = v.y * cp - z1 * sp;
    const z2 = v.y * sp + z1 * cp;
    return { x: x1, y: y2, z: z2 };
  }, []);

  /* ---------- drawing ---------- */
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { w, h, cx, cy, R } = geom();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const now = performance.now();
    const focusId = hoverRef.current || selectedRef.current;
    const pAge = now - pointer.current.t;
    const pActive = !reduced.current && pAge < 1200;
    const pStr = pActive ? Math.min(1, (1200 - pAge) / 450) : 0;

    /* ground shadow — the globe sits on the paper, not in a void */
    ctx.save();
    ctx.translate(cx, cy + R * 1.04);
    ctx.scale(1, 0.16);
    const sh = ctx.createRadialGradient(0, 0, R * 0.1, 0, 0, R * 1.02);
    sh.addColorStop(0, "rgba(80,66,44,.30)");
    sh.addColorStop(0.7, "rgba(80,66,44,.13)");
    sh.addColorStop(1, "rgba(80,66,44,0)");
    ctx.fillStyle = sh;
    ctx.beginPath(); ctx.arc(0, 0, R * 1.02, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    /* sphere body: lit from upper-left, warm falloff to the limb */
    const body = ctx.createRadialGradient(cx - R * 0.42, cy - R * 0.46, R * 0.1, cx, cy, R * 1.02);
    body.addColorStop(0, "#fffefb");
    body.addColorStop(0.55, "#fbf7ec");
    body.addColorStop(0.86, "#f0e8d5");
    body.addColorStop(1, "#e4dabf");
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = body; ctx.fill();

    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();

    const arcPoint = (a: Vec, b: Vec, t: number): Vec => {
      const dot = clamp(a.x * b.x + a.y * b.y + a.z * b.z, -1, 1);
      const om = Math.acos(dot);
      if (om < 0.001) return a;
      const so = Math.sin(om);
      const ka = Math.sin((1 - t) * om) / so, kb = Math.sin(t * om) / so;
      /* lift the arc off the surface so it reads as a route, not a seam */
      const lift = 1 + 0.055 * Math.sin(Math.PI * t);
      return {
        x: (a.x * ka + b.x * kb) * lift,
        y: (a.y * ka + b.y * kb) * lift,
        z: (a.z * ka + b.z * kb) * lift,
      };
    };
    const drawArc = (arc: Arc, style: string, width: number, off: number) => {
      const A = NODE_VEC[arc.a], B = NODE_VEC[arc.b];
      ctx.beginPath();
      let pen = false;
      for (let i = 0; i <= 42; i++) {
        const p = project(arcPoint(A, B, i / 42));
        const liftR = R * (off ? 1 + off : 1);
        const sx = cx + p.x * liftR, sy = cy - p.y * liftR;
        if (p.z > -0.02) {
          if (!pen) { ctx.moveTo(sx, sy); pen = true; } else ctx.lineTo(sx, sy);
        } else pen = false;
      }
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.stroke();
    };

    /* backside ghost markers — history on the far side, hinted through
       the sphere so rotation feels like it reveals, not invents */
    for (const n of NODES) {
      const p = project(NODE_VEC[n.id]);
      if (p.z >= 0) continue;
      ctx.beginPath();
      ctx.arc(cx + p.x * R, cy - p.y * R, 3, 0, Math.PI * 2);
      ctx.fillStyle = n.plate ? `rgba(${LOUD},.20)` : `rgba(${INK},.14)`;
      ctx.fill();
    }

    /* graticule */
    ctx.lineWidth = 1;
    for (let lat = -60; lat <= 60; lat += 20) {
      ctx.beginPath();
      let pen = false;
      for (let lon = -180; lon <= 180; lon += 4) {
        const p = project(llToVec(lat, lon));
        if (p.z > 0.01) {
          const sx = cx + p.x * R, sy = cy - p.y * R;
          if (!pen) { ctx.moveTo(sx, sy); pen = true; } else ctx.lineTo(sx, sy);
        } else pen = false;
      }
      ctx.strokeStyle = `rgba(${INK},${lat === 0 ? 0.16 : 0.09})`;
      ctx.stroke();
    }
    for (let lon = -180; lon < 180; lon += 30) {
      ctx.beginPath();
      let pen = false;
      for (let lat = -84; lat <= 84; lat += 4) {
        const p = project(llToVec(lat, lon));
        if (p.z > 0.01) {
          const sx = cx + p.x * R, sy = cy - p.y * R;
          if (!pen) { ctx.moveTo(sx, sy); pen = true; } else ctx.lineTo(sx, sy);
        } else pen = false;
      }
      ctx.strokeStyle = `rgba(${INK},.09)`;
      ctx.stroke();
    }

    /* dither dots — the sphere's surface. Alpha + size by depth, limb
       falloff, pointer stir brightens green nearby. */
    for (const d of DOTS) {
      const p = project(d);
      if (p.z <= 0.015) continue;
      let sx = cx + p.x * R, sy = cy - p.y * R;
      const limb = Math.sqrt(Math.max(0, 1 - p.x * p.x - p.y * p.y));
      let a = 0.14 + 0.55 * p.z * p.z;
      let rad = 0.8 + 1.3 * p.z;
      let loud = 0;
      if (pStr > 0) {
        const dx = sx - pointer.current.x, dy = sy - pointer.current.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 150 && dist > 0.01) {
          const f = (1 - dist / 150) * pStr;
          sx += (dx / dist) * f * 9;
          sy += (dy / dist) * f * 9;
          a += f * 0.5; rad += f * 1.1; loud = f;
        }
      }
      a *= 0.35 + 0.65 * limb;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.fillStyle = loud > 0.05 ? `rgba(${LOUD},${a})` : `rgba(${INK},${a})`;
      ctx.fill();
    }

    /* arcs */
    for (const arc of ARCS) {
      const lit = focusId && (arc.a === focusId || arc.b === focusId);
      if (arc.cross) {
        drawArc(arc, `rgba(${INK},${lit ? 0.75 : 0.30})`, lit ? 2 : 1.4, -0.012);
        drawArc(arc, `rgba(${LOUD},${lit ? 0.9 : 0.42})`, lit ? 2 : 1.4, 0.012);
      } else {
        drawArc(arc, lit ? `rgba(${LOUD},.65)` : `rgba(${INK},.20)`, lit ? 1.8 : 1.2, 0);
      }
    }

    /* pulses riding the arcs: ink one way (human), green back (model) */
    pulses.current = pulses.current.filter((p) => p.t <= 1.05);
    for (const p of pulses.current) {
      p.t += p.v;
      for (let k = 0; k < 5; k++) {
        const tt = p.loud ? p.t - k * 0.014 : 1 - p.t + k * 0.014;
        if (tt < 0 || tt > 1) continue;
        const v = arcPoint(NODE_VEC[p.arc.a], NODE_VEC[p.arc.b], tt);
        const pr = project(v);
        if (pr.z <= 0) continue;
        const fade = (1 - k / 5) * 0.95;
        ctx.beginPath();
        ctx.arc(cx + pr.x * R, cy - pr.y * R, k === 0 ? 3.4 : 2.4, 0, Math.PI * 2);
        ctx.fillStyle = p.loud ? `rgba(${LOUD},${fade})` : `rgba(${INK},${fade})`;
        ctx.fill();
      }
    }

    /* terminator shading, lower-right */
    const term = ctx.createRadialGradient(cx + R * 0.75, cy + R * 0.8, R * 0.2, cx + R * 0.4, cy + R * 0.45, R * 1.25);
    term.addColorStop(0, "rgba(96,78,48,.20)");
    term.addColorStop(0.55, "rgba(96,78,48,.05)");
    term.addColorStop(1, "rgba(96,78,48,0)");
    ctx.fillStyle = term;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    ctx.restore();

    /* rim */
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(${INK},.42)`;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, R - 1.5, Math.PI * 0.95, Math.PI * 1.65);
    ctx.strokeStyle = "rgba(255,255,255,.85)";
    ctx.lineWidth = 2.4;
    ctx.stroke();

    /* front markers */
    for (const n of NODES) {
      const p = project(NODE_VEC[n.id]);
      if (p.z <= 0) continue;
      const sx = cx + p.x * R, sy = cy - p.y * R;
      const s = 0.65 + 0.45 * p.z;
      const isFocus = focusId === n.id;
      if (isFocus) {
        const breathe = reduced.current ? 0 : Math.sin(now / 420) * 3;
        ctx.beginPath();
        ctx.arc(sx, sy, (n.tier === 1 ? 17 : 14) * s + breathe, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${LOUD},.55)`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(sx, sy, (n.plate ? 8.5 : n.tier === 1 ? 7 : 5.5) * s, 0, Math.PI * 2);
      ctx.fillStyle = n.plate || n.now ? `rgb(${LOUD})` : "#fffdf6";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = n.plate ? "#fffdf6" : `rgb(${INK})`;
      ctx.stroke();
      if (n.plate) {
        ctx.beginPath();
        ctx.arc(sx, sy, 3 * s, 0, Math.PI * 2);
        ctx.fillStyle = "#fffdf6";
        ctx.fill();
      }
    }

    /* position DOM labels + zone chips by the same projection */
    for (const n of NODES) {
      const el = labelRefs.current.get(n.id);
      if (!el) continue;
      const p = project(NODE_VEC[n.id]);
      const sx = cx + p.x * R, sy = cy - p.y * R;
      const ux = p.x, uy = -p.y;
      const ul = Math.hypot(ux, uy) || 1;
      const off = 26;
      const scale = 0.8 + 0.28 * Math.max(0, p.z);
      const op = p.z <= 0.02 ? 0 : clamp((p.z - 0.02) / 0.22, 0, 1);
      /* keep the pill on screen at the limb — a label half off the
         edge reads broken even when its point is legitimately there */
      const half = (el.offsetWidth * scale) / 2;
      const lx = clamp(sx + (ux / ul) * off, half + 6, w - half - 6);
      const ly = clamp(sy + (uy / ul) * off, 84, h - (w < 760 ? 168 : 104));
      el.style.transform =
        `translate(${lx}px,${ly}px) translate(-50%,-50%) scale(${scale})`;
      el.style.opacity = String(op);
      el.style.zIndex = String(10 + Math.round(p.z * 20));
      el.style.pointerEvents = op > 0.35 ? "auto" : "none";
    }

    if (coordsRef.current) {
      const latC = rot.current.pitch / D2R;
      let lonC = -rot.current.yaw / D2R;
      lonC = ((lonC + 540) % 360) - 180;
      coordsRef.current.textContent =
        `${Math.abs(latC).toFixed(1)}°${latC >= 0 ? "N" : "S"} · ${Math.abs(lonC).toFixed(1)}°${lonC >= 0 ? "E" : "W"}`;
    }
  }, [geom, project]);

  /* ---------- motion loop ---------- */
  const rafId = useRef(0);
  const loopRunning = useRef(false);
  const loopGen = useRef(0);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | 0>(0);
  const kick = useCallback(() => {
    if (loopRunning.current) return;
    if (idleTimer.current) { clearTimeout(idleTimer.current); idleTimer.current = 0; }
    loopRunning.current = true;
    /* Generation guard: a chain that ended (loopRunning=false) while a
       sibling chain was still scheduled let the next kick start a
       second chain — inertia and auto-rotation then applied 2-3x per
       frame and a 240px drag spun the globe 130 degrees. Only the
       newest chain may run. */
    const gen = ++loopGen.current;
    const step = () => {
      if (gen !== loopGen.current) return;
      const idleFor = performance.now() - lastInteract.current;
      const canAuto = !reduced.current && visible.current && !document.hidden &&
        !selectedRef.current && !hoverGlobe.current && !focusWithin.current &&
        pointers.current.size === 0 && idleFor > 2600;
      let busy = false;
      if (canAuto) { rot.current.yaw += 0.00042; busy = true; }
      /* inertia only after release: applying it during the drag too
         double-rotated (move handler + loop both turning the globe) */
      if (pointers.current.size === 0 &&
          (Math.abs(vel.current.yaw) > 0.00004 || Math.abs(vel.current.pitch) > 0.00004)) {
        rot.current.yaw += vel.current.yaw;
        rot.current.pitch = clamp(rot.current.pitch + vel.current.pitch, -1.15, 1.15);
        vel.current.yaw *= 0.88;
        vel.current.pitch *= 0.88;
        busy = true;
      }
      if (pulses.current.length) busy = true;
      if (performance.now() - pointer.current.t < 1200 && !reduced.current) busy = true;
      if (hoverRef.current && !reduced.current) busy = true; /* halo breathing */
      draw();
      if (busy || pointers.current.size > 0) {
        rafId.current = requestAnimationFrame(step);
      } else {
        /* idle: one last frame drawn; wake on interaction, or when the
           auto-rotation grace period expires */
        loopRunning.current = false;
        if (!reduced.current && visible.current && !selectedRef.current) {
          const wait = Math.max(60, 2650 - idleFor);
          idleTimer.current = setTimeout(() => { idleTimer.current = 0; kick(); }, wait);
        }
      }
    };
    rafId.current = requestAnimationFrame(step);
  }, [draw]);

  const spawnPulse = useCallback((arc?: Arc, loud?: boolean) => {
    if (reduced.current) return;
    const a = arc || ARCS[Math.floor(Math.random() * ARCS.length)];
    pulses.current.push({ arc: a, t: 0, v: 0.006 + Math.random() * 0.004, loud: loud ?? Math.random() > 0.5 });
    kick();
  }, [kick]);

  const burst = useCallback((id: string) => {
    for (const arc of ARCS) {
      if (arc.a === id || arc.b === id) { spawnPulse(arc, true); spawnPulse(arc, false); }
    }
  }, [spawnPulse]);

  /* ---------- camera flights ---------- */
  const flyTo = useCallback((yaw: number, pitch: number, zoom: number, dur = 1150) => {
    if (reduced.current) dur = 0;
    cancelAnimationFrame(anim.current);
    vel.current = { yaw: 0, pitch: 0 };
    const from = { ...rot.current };
    let dyaw = yaw - from.yaw;
    dyaw = ((dyaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    const t0 = performance.now();
    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const step = (now: number) => {
      const t = dur ? Math.min(1, (now - t0) / dur) : 1;
      const e = ease(t);
      rot.current.yaw = from.yaw + dyaw * e;
      rot.current.pitch = clamp(from.pitch + (pitch - from.pitch) * e, -1.15, 1.15);
      rot.current.zoom = from.zoom + (clamp(zoom, 0.72, 1.5) - from.zoom) * e;
      draw();
      if (t < 1) anim.current = requestAnimationFrame(step);
      else kick();
    };
    anim.current = requestAnimationFrame(step);
  }, [draw, kick]);

  const goHome = useCallback((dur = 1150) => {
    zoneRef.current = "overview";
    setRailOn("overview");
    flyTo(HOME.yaw, HOME.pitch, HOME.zoom, dur);
  }, [flyTo]);

  const select = useCallback((id: string | null, move = true) => {
    setSelected(id);
    selectedRef.current = id;
    lastInteract.current = performance.now();
    if (!id) { kick(); return; }
    burst(id);
    setRailOn(byId[id].zone);
    if (move) {
      const n = byId[id];
      const phone = window.innerWidth < 760;
      /* offset so the panel (right / bottom sheet) never covers the point */
      flyTo(
        -n.lon * D2R + (phone ? 0 : -0.42),
        clamp(n.lat * D2R + (phone ? -0.34 : 0), -1.15, 1.15),
        1.14, 1150,
      );
    } else kick();
  }, [burst, flyTo, kick]);

  const goZone = useCallback((id: string) => {
    interacted.current = true;
    lastInteract.current = performance.now();
    setMenuOpen(false);
    select(null, false);
    if (id === "overview") { goHome(1150); return; }
    zoneRef.current = id;
    setRailOn(id);
    const c = ZONE_CENTRE[id];
    flyTo(-c.lon * D2R, clamp(c.lat * D2R, -1.15, 1.15), 1.12, 1250);
  }, [flyTo, goHome, select]);

  /* ---------- lifecycle ---------- */
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduced.current = mq.matches;
    const onMq = () => { reduced.current = mq.matches; kick(); };
    mq.addEventListener("change", onMq);
    setMounted(true);
    lastInteract.current = performance.now();
    draw();
    /* intro: settle in from a slightly turned, closer globe */
    if (!reduced.current) {
      rot.current = { yaw: HOME.yaw - 0.55, pitch: HOME.pitch + 0.18, zoom: 0.86 };
      draw();
      requestAnimationFrame(() => flyTo(HOME.yaw, HOME.pitch, HOME.zoom, 1500));
    }
    kick();
    const spawnTimer = setInterval(() => {
      if (visible.current && !document.hidden) spawnPulse();
    }, 2600);
    spawnPulse(); spawnPulse();
    const io = new IntersectionObserver(
      (es) => { visible.current = es[0].isIntersecting; if (visible.current) kick(); },
      { threshold: 0.05 },
    );
    if (secRef.current) io.observe(secRef.current);
    const onResize = () => draw();
    window.addEventListener("resize", onResize);
    return () => {
      mq.removeEventListener("change", onMq);
      window.removeEventListener("resize", onResize);
      clearInterval(spawnTimer);
      cancelAnimationFrame(anim.current);
      cancelAnimationFrame(rafId.current);
      loopRunning.current = false;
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
      else if (e.key === "+" || e.key === "=") flyTo(rot.current.yaw, rot.current.pitch, rot.current.zoom * 1.25, 520);
      else if (e.key === "-") flyTo(rot.current.yaw, rot.current.pitch, rot.current.zoom / 1.25, 520);
      else if (e.key === "0") { select(null, false); goHome(1000); }
      else if (t.closest(".mapsec") && e.key.startsWith("Arrow")) {
        e.preventDefault();
        lastInteract.current = performance.now();
        const d = 0.32;
        if (e.key === "ArrowLeft") flyTo(rot.current.yaw + d, rot.current.pitch, rot.current.zoom, 450);
        if (e.key === "ArrowRight") flyTo(rot.current.yaw - d, rot.current.pitch, rot.current.zoom, 450);
        if (e.key === "ArrowUp") flyTo(rot.current.yaw, rot.current.pitch + d * 0.7, rot.current.zoom, 450);
        if (e.key === "ArrowDown") flyTo(rot.current.yaw, rot.current.pitch - d * 0.7, rot.current.zoom, 450);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flyTo, goHome, select]);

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

  /* ---------- pointer: drag-spin / pinch / wheel ---------- */
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const onWheel = (e: WheelEvent) => {
      /* only zoom the globe when the pointer is over it — elsewhere the
         page scrolls to the Index as usual */
      const { cx, cy, R } = geom();
      const r = view.getBoundingClientRect();
      if (Math.hypot(e.clientX - r.left - cx, e.clientY - r.top - cy) > R * 1.15) return;
      e.preventDefault();
      interacted.current = true;
      lastInteract.current = performance.now();
      cancelAnimationFrame(anim.current);
      rot.current.zoom = clamp(rot.current.zoom * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), 0.72, 1.5);
      draw();
      kick();
    };
    view.addEventListener("wheel", onWheel, { passive: false });
    return () => view.removeEventListener("wheel", onWheel);
  }, [draw, geom, kick]);

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("a,button")) return;
    interacted.current = true;
    lastInteract.current = performance.now();
    try { viewRef.current?.setPointerCapture(e.pointerId); } catch { /* synthetic pointers */ }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragMoved.current = 0;
    vel.current = { yaw: 0, pitch: 0 };
    cancelAnimationFrame(anim.current);
    setDragging(true);
    kick();
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const view = viewRef.current;
    if (view) {
      const r = view.getBoundingClientRect();
      pointer.current = { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() };
      if (pointers.current.size === 0) kick();
    }
    if (!pointers.current.has(e.pointerId)) return;
    const prev = pointers.current.get(e.pointerId)!;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    lastInteract.current = performance.now();
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (lastPinch.current)
        rot.current.zoom = clamp(rot.current.zoom * (d / lastPinch.current), 0.72, 1.5);
      lastPinch.current = d;
      dragMoved.current += 10;
      draw();
      return;
    }
    const { R } = geom();
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    dragMoved.current += Math.abs(dx) + Math.abs(dy);
    const dyaw = dx / R, dpitch = dy / R;
    rot.current.yaw += dyaw;
    rot.current.pitch = clamp(rot.current.pitch + dpitch, -1.15, 1.15);
    vel.current.yaw = clamp(vel.current.yaw * 0.55 + dyaw * 0.45, -0.022, 0.022);
    vel.current.pitch = clamp(vel.current.pitch * 0.55 + dpitch * 0.45, -0.02, 0.02);
    draw();
  };
  const endPointer = (e: React.PointerEvent) => {
    const wasDrag = dragMoved.current > 6;
    pointers.current.delete(e.pointerId);
    lastPinch.current = 0;
    if (pointers.current.size) return;
    setDragging(false);
    lastInteract.current = performance.now();
    if (!wasDrag && !(e.target as HTMLElement).closest("a,button")) select(null);
    kick(); /* inertia + idle rotation resume through the loop */
  };

  const focusId = hover || selected;
  const dimNodes = useMemo(() => {
    if (!focusId) return null;
    const keep = new Set([focusId]);
    for (const [a, b] of LINKS) {
      if (a === focusId) keep.add(b);
      if (b === focusId) keep.add(a);
    }
    return keep;
  }, [focusId]);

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
      className={`mapsec globesec${mounted ? " mounted" : ""}${selected ? " panel-open" : ""}`}
      id="map"
      aria-label="Globe of Berat Ercevik's papers, roles, and projects — drag to rotate"
      onFocus={() => { focusWithin.current = true; }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) focusWithin.current = false; }}
    >
      <div
        ref={viewRef}
        className={`map-view${dragging ? " dragging" : ""}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onPointerEnter={() => { hoverGlobe.current = true; }}
        onPointerLeave={() => { hoverGlobe.current = false; lastInteract.current = performance.now(); kick(); }}
      >
        <canvas ref={canvasRef} className="globe-canvas" aria-hidden="true" />


        {NODES.map((n) => (
          <button
            key={n.id}
            ref={(el) => { if (el) labelRefs.current.set(n.id, el); }}
            type="button"
            className={`globe-node tier${n.tier}${n.plate ? " plate" : ""}${selected === n.id ? " sel" : ""}${dimNodes && !dimNodes.has(n.id) ? (selected ? " dim" : " dim-soft") : ""}`}
            aria-label={`${n.title} — ${n.kind}, ${n.when}`}
            aria-pressed={selected === n.id}
            onClick={() => { interacted.current = true; select(n.id); }}
            onPointerEnter={() => { setHover(n.id); burst(n.id); kick(); }}
            onPointerLeave={() => setHover(null)}
            onFocus={(e) => {
              setHover(n.id);
              if (e.currentTarget.matches(":focus-visible")) {
                interacted.current = true;
                lastInteract.current = performance.now();
                flyTo(-n.lon * D2R, clamp(n.lat * D2R, -1.15, 1.15),
                  Math.max(rot.current.zoom, 1.05), reduced.current ? 0 : 700);
              }
            }}
            onBlur={() => setHover(null)}
          >
            <span className="gn-idx">{n.idx}</span>
            <span className="gn-title">{n.title}</span>
            {n.now && <span className="gn-now">NOW</span>}
            {n.tier === 1 && !n.now && <span className="gn-meta">{n.kind}</span>}
          </button>
        ))}

        <div className="globe-hero">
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
      </div>
      <div className="map-vignette" aria-hidden="true" />

      {/* ---------- chrome ---------- */}
      <header className="map-nav">
        <GlassCard live tint={0.97} blur={5} className="navshell">
          <nav aria-label="Globe">
            <button type="button" className="brand" onClick={() => goZone("overview")}>
              Berat Ercevik <span className="brand-map">/ Globe</span>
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
              className="menu-btn bg-[#1a1712] text-[#f6f2e7]"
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
        aria-label="Globe index"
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

      <div className="map-coords" aria-hidden="true">
        <span ref={coordsRef}>14.9°N · 5.7°E</span>
      </div>
      <div className="map-dock">
        <div className="zoomctl">
          <button type="button" aria-label="Zoom out" onClick={() => flyTo(rot.current.yaw, rot.current.pitch, rot.current.zoom / 1.25, 520)}>−</button>
          <button type="button" aria-label="Zoom in" onClick={() => flyTo(rot.current.yaw, rot.current.pitch, rot.current.zoom * 1.25, 520)}>+</button>
          <button type="button" className="wide" onClick={() => { select(null, false); goHome(1000); }}>FIT</button>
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
                  <GlassButton asChild size="md" material="tinted" className="bg-[#0b7a43] font-semibold text-white">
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
