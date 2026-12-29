"use client";

/* The Globe, v2 (2026-12-13 18:16: "the center of the screen to be
   the globe... the whole website revolves around the globe... my name
   on top of the globe curved... much bigger, more detail, mini cities
   in it... make it liquidy... kind of like ferrofluid"). The globe is
   dead centre and dominant; BERAT ERCEVIK is a backdrop plane
   behind the planet; the 14 entries are mini cities standing on
   the surface at lat/long points spread across the whole sphere; drag to spin (inertia), slow
   idle rotation, hover/drag pulls the dot surface into ferrofluid
   spikes toward the pointer. Canvas orthographic projection — no new
   dependencies; node labels are real DOM buttons positioned by the
   same projection each frame, so the keyboard path is the visual
   path. The static Index below stays the accessible / no-JS / print
   reading of the same content. */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CalmButton } from "./CalmButton";
import { createFerrofluid, type Ferrofluid } from "./Ferrofluid";
import { GlassCard } from "@/components/liquid-glass/glass-card";
import { canGather, gatherPage, warmLean } from "@/components/liquid-glass/glass-gather";
import { BibButton, CaseKeep, CopyLinkButton } from "./islands";
import {
  AUTHORED_PRESENT, AVENUES, CITY_MASS, EMAIL_HREF, ENTRY_TOKENS, EVIDENCE_ARCS, EVIDENCE_MAX_SHARED, GITHUB_HREF, JOIN_DEPTH, LANE_EXCLUDED,
  LINKS, LINKEDIN_HREF, NODES, THREAD_ORDER,
  QUOTE_MIN_LEN, avenueLen, bearingOf, courierRoute, mediatorOf, planScaleOf,
  RESUME_HREF, RESULT_META, ZONES, ambientArcIndex, prefixFillLen, prefixMatches, prefixNorm, pulseSpeedOf,
  clockYearOf, contentHOf, contentItemsOf, inkW, nowLive, presentOf, readMsOf, REPLY_DECAY, replyWave, quoteMatches, spanOf, stripHtml, tagClass, transferBonus,
  tagRegister, type MapNode, type QuoteHit, type ReplyHit, type ZoneId,
} from "./data";

const byId = Object.fromEntries(NODES.map((n) => [n.id, n])) as Record<string, MapNode>;

/* One plaza radius (wave 65): tier base x planScaleOf (duration).
   Hoisted because the draw site and pill clearance each carried
   their own copy of the tier formula — scaling only one would sit
   pills across the wide cities' towers. */
const plazaR = (n: MapNode, R: number) =>
  R * (n.tier === 1 ? 0.15 : 0.132) * planScaleOf(n);

/* Panel arrival lean (swarm wave 3, 2026-12-22 — Liquid Glass
   gather + 60fps shared-element): on a globe->panel commit the
   globe surface leans in toward the pressed city and lets go
   with one ripple while the pill ghost travels into the panel
   header. The gather picture carries the canvas world only:
   every text surface (pills, backdrop name, corners, nav,
   coords, arriving panel, ghost) is skipped, so the displaced
   picture can never double a label against its live original
   mid-descent — first capture showed exactly that smear with
   pills/name in the picture. The panel is also the gather's
   `keep` element, so the picture never paints over the card.
   Span caps at 320 so the lean stays a local material answer,
   not a whole-screen warp. */
const GATHER_SKIP = [
  "map-panel", "pill-ghost", "globe-node", "globe-name",
  "hero-corner", "map-nav",
];
const gatherSkip = (el: Element) =>
  GATHER_SKIP.some((c) => el.classList.contains(c));
/* GATHER LEANS BY MASS (wave 142): span was mass-blind — the
   arrival lean could not tell @GrokSet from Say hello, the last
   material response ignoring CITY_MASS. Span scales reach AND
   peak displacement together, so sqrt(mass) span = displaced
   area proportional to mass (colophon area law in motion).
   The 220 floor is a viewport floor, applied BEFORE mass: after
   scaling it would floor 6/14 cities identical on desktop and
   every city at 390px. Min span 220*sqrt(0.3125)=123.0 stays
   above the vendored 120 floor; grokset (mass 1) byte-identical
   at every width, rest/Index/RM identical. */
const gatherSpan = (id: string) =>
  Math.min(320, Math.max(220, window.innerWidth * 0.55)) *
  Math.sqrt(CITY_MASS[id]);
/* Idx order survives only where it is invisible: prediction
   tie-breaks/priors and order-free canvas iteration. Every
   reader-facing sequence (Index, arrow walk, chip slide, pill
   Tab) reads THREAD_ORDER (wave 121) — re-pointing tie-breaks
   would re-rank chips at rest, so they stay. */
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

/* GRAVITY CAPTURE (swarm wave 34, 2026-12-23): cities have mass —
   the heavy places in this history bend a flick the way heavy
   topics bend a conversation. Mass is content mass only, derived
   once from data already on the page (no invented counts): tier
   (1 = papers + current role, drawn larger) weighs 3 against 1,
   each documented tag and body bullet adds 0.5, each named
   co-author 0.25; normalised so the heaviest city (@GrokSet,
   182K conversations) is exactly 1. During free spin after a
   release the front-hemisphere cities torque the yaw velocity
   toward their meridians: torque = -GRAV_G * sum(mu * pr.x *
   exp(-dTheta^2 / 2 GRAV_SIGMA^2)), pr the rotated city vector
   (pr.x = cos(lat) sin(lon + yaw), so pr.x > 0 is a city right
   of the centre meridian and the minus sign is the restoring
   pull; dTheta = acos(pr.z), the angle from the sub-viewer
   point). The release speed, sampled once when free spin starts,
   picks the regime, because the 0.88/frame inertia decay is so
   strong (a max flick coasts ~10 degrees today) that a plain
   restoring torque captures every flick — simulated first:
   slow (<= GRAV_MIN_VEL) never arms, byte-identical to today;
   medium (<= GRAV_ESCAPE_VEL) captures, overshooting ~5 degrees
   past the heavy meridian and swinging back to settle within
   ~2 degrees of it; hard (> escape) is a flyby — torque only on
   the approach leg (same sign as velocity), since the decay
   already taxes the receding leg and taxing it twice recaptures
   every hard flick in simulation. Inside a well the friction
   thins (decay 0.88 + GRAV_THIN * well, well = deepest
   mu*gaussian under the viewer): without it the 0.88 decay
   strangles the capture oscillation to a 2.5s creep with no
   visible swing. Armed at most GRAV_MAX_FRAMES frames (ends
   before the 2.6s idle auto-rotation can fight it; auto-rotation
   then resumes normally), disarms early at rest in the well,
   and any pointer-down / panel / menu / QUERY / reduced-motion
   kills the torque instantly. No new chrome, copy, hues, deps;
   the dither-brightening tell was skipped — physics is the slice. */
const GRAV_G = 0.004;
const GRAV_SIGMA = 0.42;
const GRAV_THIN = 0.06;
const GRAV_MIN_VEL = 0.0025;
const GRAV_ESCAPE_VEL = 0.013;
const GRAV_Z_MIN = 0.15;
const GRAV_MAX_FRAMES = 150;
const GRAV_SETTLE_VEL = 0.0004;
const GRAV_SETTLE_TORQUE = 0.00015;

/* RELEASE ARTICULATION (swarm wave 83): release velocity was a
   per-event EMA, so the same hand speed read 4x slower at 240Hz
   than 60Hz (300px/s: flyby at 60, capture at 240 — gravity
   classified the device, not the gesture), and a flick held
   still still flung at full stale velocity. Turn-final prosody:
   how a turn ends is signal. Velocity is re-articulated once at
   release from a timestamped 90ms sample window, scaled to the
   per-frame units inertia/gravity already speak; at steady
   60Hz it reproduces the old EMA fixed point (300px/s ->
   0.0143), clamps unchanged, held-still releases stop. Live-drag
   EMA untouched then; wave 86 (LIVE ARTICULATION) gave it the
   same treatment — see the move handler. */
const RELEASE_WINDOW_MS = 90;
const RELEASE_FRAME_MS = 16.7;
/* WALL-CLOCK TURNS (wave 89): world clocks speak 60Hz frames;
   k = elapsed/FRAME_MS rescales them to wall time (k=1 at 60Hz,
   byte-identical). Cap 250ms bounds tab-switch return. */
const FRAME_MS = 1000 / 60, FRAME_DT_CAP_MS = 250;
/* GRAB POINT TRACKS THE FINGER (swarm wave 103): drag gain was
   dx/R, dy/R wherever the ball was grabbed, but project() gives
   the grabbed surface point screen velocity R*z1*dyaw,
   R*pz*dpitch — a city grabbed at (0.8,0) travelled 58px per
   100px of finger, top limb 37.4px, sliding out from under the
   hand. Denominators are that inverse (marginOwnerAt's own):
   pz = sqrt(1-px^2-py^2), z1 = -py*sin(pitch)+pz*cos(pitch),
   each floored at 0.5 so gain caps at 2x past the silhouette
   (no arcball reversal; top-limb residual slip 25.2px/100px
   declared). Centre yaw gain 1/0.966 = +3.5% is exact tracking.
   Release velocity takes the same denominators or a limb flick
   under-reads by the slip factor. */
const grabDenoms = (px: number, py: number, pitch: number) => {
  const pz = Math.sqrt(Math.max(0, 1 - px * px - py * py));
  const z1 = -py * Math.sin(pitch) + pz * Math.cos(pitch);
  return { yaw: Math.max(z1, 0.5), pitch: Math.max(pz, 0.5) };
};
/* ZOOM KEEPS ITS POINT + CTRL-WHEEL NOTCH CAP (swarm wave
   105): ctrl-wheel/pinch zoomed about disc centre wherever
   the hand pointed — a city at 0.8R drifted 64.8px per
   x1.25 dive and exited the disc entirely by zoom 1.5 —
   and one mouse notch (dy=100) spent e^1 of log, 136% of
   the whole 0.72-1.5 range, slamming 1 -> 1.5 in one tick
   while keyboard +/- steps x1.25 and plain-wheel crank
   already spends exactly one key step per notch. ZOOM_STEP
   caps both zoom verbs at the keyboard step (notch == key
   press); zoomAnchor rotates the surface point under the
   cursor / pinch centroid back under it. Exact solve, not
   linearised (linear leaves 23.4px residual at (0.8,0)
   k=1.25; this leaves 0.00): px,py anchor in R units (py
   up), k the ACTUAL ratio after the zoom clamp, so zoom
   already at its bound rotates nothing. Fade w: limb
   points have no stable surface (pz -> 0), and zoom-OUT
   anchors only the inner disc — retreat recentres toward
   the overview, dive keeps its point (unfaded, (0.8,0)
   k=0.8 demands 28.6deg yaw + 35.9deg pitch to pin a point
   the shrinking disc can no longer hold). Cursor outside
   the disc (the 1.0-1.15R wheel gate band) centre-zooms
   as before; keyboard/flyTo have no pointer point and are
   untouched. Rr/Rr2 guards: on the rotation axis the
   solve is 0/0 — a NaN here would poison yaw permanently. */
const ZOOM_STEP = 1.25;
const zoomAnchor = (px: number, py: number, k: number, pitch: number) => {
  const r2 = px * px + py * py;
  if (k === 1 || r2 >= 1) return { dyaw: 0, dpitch: 0 };
  const pz = Math.sqrt(1 - r2), r = Math.sqrt(r2);
  const w = Math.min(1, pz / 0.5) *
    (k >= 1 ? 1 : clamp((0.85 - r) / 0.2, 0, 1));
  if (!w) return { dyaw: 0, dpitch: 0 };
  /* desired screen offset (old-R units) lerps no-anchor
     k*p -> kept p by the fade */
  const tx = px * (k - w * (k - 1)), ty = py * (k - w * (k - 1));
  let qx = tx / k, qy = ty / k; /* target projected coords */
  const qr = Math.hypot(qx, qy);
  if (qr > 0.98) { qx *= 0.98 / qr; qy *= 0.98 / qr; }
  const y = py * Math.cos(pitch) + pz * Math.sin(pitch);
  const z1 = -py * Math.sin(pitch) + pz * Math.cos(pitch);
  const Rr = Math.hypot(px, z1), phi = Math.atan2(px, z1);
  const a = Math.asin(clamp(qx / Rr, -1, 1));
  const dyaw = Rr < 1e-9 ? 0 :
    Math.abs(a - phi) < Math.abs(Math.PI - a - phi)
      ? a - phi : Math.PI - a - phi; /* branch near 0 */
  const z1n = -px * Math.sin(dyaw) + z1 * Math.cos(dyaw);
  const Rr2 = Math.hypot(y, z1n), psi = Math.atan2(z1n, y);
  const b = Math.acos(clamp(qy / Rr2, -1, 1));
  const dpitch = Rr2 < 1e-9 ? 0 :
    Math.abs(b - psi - pitch) < Math.abs(-b - psi - pitch)
      ? b - psi - pitch : -b - psi - pitch;
  return { dyaw, dpitch };
};
const releaseVel = (
  samples: { t: number; x: number; y: number }[],
  now: number, x: number, y: number, R: number,
  den: { yaw: number; pitch: number },
) => {
  const win = samples.filter((sm) => sm.t >= now - RELEASE_WINDOW_MS);
  if (!win.length) return { yaw: 0, pitch: 0 };
  const s0 = win[0];
  const dt = Math.max(16, now - s0.t);
  return {
    yaw: clamp(((x - s0.x) / (R * den.yaw)) * (RELEASE_FRAME_MS / dt), -0.022, 0.022),
    pitch: clamp(((y - s0.y) / (R * den.pitch)) * (RELEASE_FRAME_MS / dt), -0.02, 0.02),
  };
};
/* HOLDING IS NOT YIELDING (swarm wave 87): the sheet's vy was
   the page's last per-event EMA — flick, hold still 2s, release
   still dismissed at the stale velocity, and the same 50ms flick
   read vy 0.435 at 60Hz (no dismiss) vs 0.597 at 240Hz
   (dismiss). Same law as releaseVel in sheet units: timestamped
   RELEASE_WINDOW_MS window, empty window (held still) = 0,
   thresholds untouched, steady 0.45px/ms still reads 0.45. */
const sheetVy = (
  samples: { t: number; y: number }[], now: number, y: number,
) => {
  const win = samples.filter((sm) => sm.t >= now - RELEASE_WINDOW_MS);
  if (!win.length) return 0;
  const s0 = win[0];
  return (y - s0.y) / Math.max(16, now - s0.t);
};
/* HOLDING IS NOT PRUNING (swarm wave 127, check #282): the chip
   flick reading was the last per-event EMA (vx*.6+inst*.4,
   read stale at release) — the same 0.6px/ms hand read .384/
   .470/.583/.600 at 30/60/120/240Hz (springs at <=60Hz, prunes
   above; minimum pruning hand at dx48 was never@30Hz, 0.638
   @60Hz vs the stated 0.5), and flick-hold-release pruned at
   the stale velocity however long the hold. Third instance of
   the releaseVel/sheetVy law, verbatim in x: timestamped
   RELEASE_WINDOW_MS window, empty window (held still) = 0,
   thresholds untouched, steady hand reads true velocity at
   every rate. Declared edges: late acceleration dilutes
   (sustained, not peak, velocity — sheetVy identical),
   deceleration inside the window still commits (the hand did
   flick, recently; hold >=30ms after a fast flick springs). */
const chipVx = (
  samples: { t: number; x: number }[], now: number, x: number,
) => {
  const win = samples.filter((sm) => sm.t >= now - RELEASE_WINDOW_MS);
  if (!win.length) return 0;
  const s0 = win[0];
  return (x - s0.x) / Math.max(16, now - s0.t);
};
/* CITY_MASS + inkW live in data.ts (wave 110): pill, ghost,
   panel/compare h2 and Index h3 share one mass definition. */

/* THE COURIER SAMPLES (swarm wave 69): seeded route over the
   CITY_MASS potential with tabu fatigue — sampler + audit in
   data.ts (courierRoute). Precomputed once; the walker stays a
   pure function of the orbit clock. Ghost candidate arcs cap
   at COURIER_GHOST_ALPHA so the decision reads under the
   evidence arcs, never over them; warmth rings cap lower —
   a plaza cooling, not a selection state. */
const COURIER_ROUTE = courierRoute(CITY_MASS);
const COURIER_CYCLE =
  COURIER_ROUTE[COURIER_ROUTE.length - 1].start +
  COURIER_ROUTE[COURIER_ROUTE.length - 1].dur;
/* THE COURIER'S FEET TOUCH THE GROUND (swarm wave 128): leg
   travel time is constant but leg angle spans 0.614..pi rad
   (median 1.506, total 103.800 over 64 legs), so ground speed
   varies 5.12x — yet gait was wall-clock sin(now*0.011), a
   1.75Hz metronome on every leg, swinging in place while the
   panel froze his position. Gait phase now rides cumulative
   arc length: stride = cycle/894 (894 integer cycles per
   route cycle = seamless wrap; median-leg cadence stays
   today's 1.75Hz exactly, extremes tell the truth 0.71/3.65Hz).
   Footprints step half a stride — alternating feet, 19.7px
   at R=340 on every leg, not 0.013 of te (2.7..13.9px). */
const COURIER_LEG_ANG = COURIER_ROUTE.map((l) => {
  const a = NODE_VEC[l.from], b = NODE_VEC[l.to];
  return Math.acos(clamp(a.x * b.x + a.y * b.y + a.z * b.z, -1, 1));
});
const COURIER_CUM_ANG = COURIER_LEG_ANG.map((_, i) =>
  COURIER_LEG_ANG.slice(0, i).reduce((sum, x) => sum + x, 0));
const COURIER_CYCLE_ANG = COURIER_LEG_ANG.reduce((sum, x) => sum + x, 0);
const COURIER_STRIDE_RAD = COURIER_CYCLE_ANG / 894;
const COURIER_GHOST_ALPHA = 0.3;
const COURIER_WARM_ALPHA = 0.16;

/* DOWNLINK WINDOW (swarm wave 72): the satellite was a screen
   ellipse with fake pulsing arcs (sin(now*0.0032), drawn whenever
   front, aimed at nothing — and on the front arc they pointed
   away from the planet). It now flies a real circular orbit
   whose plane contains the view axis, tilted 30deg: basis
   SAT_E1/SAT_E2, radius SAT_R, phase u decreasing at the old
   rate. Screen extents 1.23R x 0.71R, counter-tilted against
   the conversation ring; subpoint latitude sweeps -30..+30deg
   so both hemispheres get passes. A city is lit when its
   rotated vector sits inside the cos18deg swath around the
   subpoint with z > DOWNLINK_Z_MIN. Audited over 120k idle
   frames (yaw +0.00042/f, ang +0.0016/f): duty 12.5%, 9 cities
   incl. all 3 tier-1, multi-city 0.28%, mean pass 11.6s, first
   pass @GrokSet ~25s from load; silence (~87.5% of frames) is
   the honest no-link state. SAT_ANG0 is orbit.ang's load value,
   so u = SAT_U0 at load/reduced-motion park: SW front clear
   sky, screen (-1.07R, +0.62R), no target. Beam alpha caps at
   DOWNLINK_ALPHA under focus ring / prediction rank-1 and is
   0 while the panel is open or focus is within. */
const SAT_R = 1.42;
const SAT_E1: [number, number, number] = [0.8660254, 0.5, 0];
const SAT_E2: [number, number, number] = [0, 0, 1];
const SAT_U0 = 2.618;
const SAT_ANG0 = 0.6;
const SAT_RATE = 0.62;
const DOWNLINK_COS = 0.9511;
const DOWNLINK_Z_MIN = 0.35;
const DOWNLINK_ALPHA = 0.45;
const DOWNLINK_PACKETS = 3;
const satDir = (ang: number): Vec => {
  const u = SAT_U0 - (ang - SAT_ANG0) * SAT_RATE;
  const cu = Math.cos(u), su = Math.sin(u);
  return {
    x: cu * SAT_E1[0] + su * SAT_E2[0],
    y: cu * SAT_E1[1] + su * SAT_E2[1],
    z: cu * SAT_E1[2] + su * SAT_E2[2],
  };
};

/* PLUCK THE CITY (swarm wave 39, 2026-12-23; Bencho gesture/sound
   lineage): each city is a string tuned to its content mass — the
   same derived CITY_MASS gravity uses, so the heavy places ring
   higher (@GrokSet, 182K conversations, is the top note) and the
   resume can be heard, not just read. Verb: press a city pill and
   drag RADIALLY outward (away from globe centre); past
   PLUCK_ENGAGE_PX with radial >= PLUCK_RADIAL_RATIO x tangential
   the spin locks and a dither string stretches from the plaza,
   dots thinning as tension rises. Release past PLUCK_FIRE_PX
   after PLUCK_DWELL_MS engaged (a flick is gravity's verb, fenced
   by the dwell) and the string snaps back as a decaying standing
   wave with one soft tone, pitch = PLUCK_BASE_HZ * 2^mass *
   sqrt(1 + stretch/PLUCK_FIRE_PX) — string physics, f ~ sqrt
   tension. Dragging back under PLUCK_CANCEL_PX cancels silently.
   Naive spin drags are tangential and never engage; taps never
   travel. Sound exists only inside the gesture (created lazily
   on first pluck), so no mute chrome is ever added. Keyboard:
   focus a pill, hold ArrowUp to stretch, release to pluck;
   Enter still opens. Reduced motion: no stretch/spring, the
   tone still sounds on release (information without deformation). */
const PLUCK_ENGAGE_PX = 28;
const PLUCK_FIRE_PX = 56;
const PLUCK_CANCEL_PX = 24;
const PLUCK_MAX_PX = 140;
const PLUCK_RADIAL_RATIO = 1.6;
const PLUCK_DWELL_MS = 180;
const PLUCK_BASE_HZ = 196;
/* THE STRING VIBRATES AT ITS PITCH (swarm wave 128): the spring
   dots oscillated at flat sin(age/55) — 345.6ms period for every
   city — while the voice spans 344..733Hz (2.13x). Visual rate
   now scales by pluckHz(sp.id, sp.amp)/PLUCK_VIS_REF_HZ, a
   uniform 135.5x slow-mo of the sounded pitch; the anchor
   (mass 0.5, stretch 56 — four real cities) is bit-identical
   to the old form. Declared: palm-mute t0 -= 500 phase jump
   becomes rate-dependent under x0.124 crushed amplitude. */
const PLUCK_VIS_REF_HZ = PLUCK_BASE_HZ * 2;
const pluckHz = (id: string, stretch: number) =>
  PLUCK_BASE_HZ * Math.pow(2, CITY_MASS[id] ?? 0.5) *
  Math.sqrt(1 + stretch / PLUCK_FIRE_PX);

/* SECOND PLUCK TUNED BY EVIDENCE (swarm wave 70, 2026-12-25):
   a plucked city rang alone, but the record is a conversation —
   the entries that share its vocabulary answer. For each
   evidence arc touching the plucked city (wave 64 graph, max
   degree 3) a sympathetic tone sounds ECHO_STEP_MS apart at
   f1 * 2^(shared/12): the interval in semitones IS the shared-
   token count (data holds {3,4,5,6,8} — minor 3rd to minor
   6th, no perfect fifth), gain scaled by shared/max and decaying
   per answer. A dither pulse travels the real arc and the
   partner plaza rings on arrival, so the answer is visible
   muted. Arcless cities (trustd/retention/discord, skills/
   contact) ring alone — honest islands, audible as silence.
   Above ECHO_CEIL_HZ the answer saturates instead of folding
   (wave 136): the fold dropped the strongest answer (shared 8)
   a full octave at 85.7px stretch, below its source and under
   weaker partners; the ceiling keeps the bound and the shared-
   token ordering, interval compressing 8 to 5.19 semitones at
   max stretch, loudness still encoding stretch (wave 130). Echo fires only from firePluck — the year crank
   reuses pluckTone and must never become a chord machine.
   Reduced motion: tones still sound (wave 39 precedent), the
   arc brightens statically instead of carrying a pulse. */
/* BARGE-IN DUCKING (swarm wave 80): interruption is gain
   staging — a second pluck while the first rings ducks the
   interrupted generation to the reply-wave decay instead of
   stacking at full gain or stopping (palm mute's verb).
   Per-generation buses; crank never ducks. BARGE_DUCK
   DERIVES (wave 138): it spelled the decay as a literal
   while claiming the identity — the last hand copy of the
   engagement datum (wave 136 #303); a datum correction
   would have moved figure and wave but left the duck
   stale, defended by its own pin. Value unchanged. */
const BARGE_DUCK = REPLY_DECAY;
const ECHO_STEP_MS = 160;
/* LATENCY IS AGREEMENT (wave 120): pitch, gain, arc weight and
   answer order all encode shared tokens, but travel was flat
   480ms — the strongest arc (shared 8) arrived as slowly as
   the weakest (shared 3). Travel = 720 - 60*shared: shared 4
   keeps today's 480 exactly (anchor), 8 lands in 240, 3 in
   540. Partners sort shared-desc, so onset gaps are
   160 + 60*deltaShared >= 160 — answers never bunch or swap.
   echoSpanMs is the last onset (step inside it); callers guard
   non-empty. RM onsets stay k*160 — agreement-in-time is
   motion, fenced like motion; pitch/gain still carry it. */
const echoTravelMs = (shared: number) => 720 - 60 * shared;
const echoSpanMs = (partners: { shared: number }[]) =>
  Math.max(...partners.map((p, k) => k * ECHO_STEP_MS + echoTravelMs(p.shared)));
const ECHO_ALPHA = 0.45;
/* THE ANSWER'S INK MATCHES ITS VOICE (wave 143): gain scaled by
   shared/max since wave 70, visual alpha flat — muted, a shared-3
   answer bloomed as loud as shared-8 (2.67x its voice). Ink takes
   the gain's own ratio; shared-8 byte-identical, ceiling under
   prediction rank-1 (0.55) preserved. */
const echoAlphaOf = (shared: number) =>
  ECHO_ALPHA * shared / EVIDENCE_MAX_SHARED;
const ECHO_CEIL_HZ = 990;
const echoPartners = (id: string) => EVIDENCE_ARCS
  .filter((a) => a.a === id || a.b === id)
  .map((a) => ({ id: a.a === id ? a.b : a.a, shared: a.shared }))
  .sort((x, y) => y.shared - x.shared || (x.id < y.id ? -1 : 1));
const echoHz = (f1: number, shared: number) => {
  const f = f1 * Math.pow(2, shared / 12);
  return Math.min(f, ECHO_CEIL_HZ);
};

/* CITIES LAG THE PLANET (swarm wave 55, 2026-12-24): skylines
   were rigidly bolted to the crust — drag the planet and the
   buildings teleported with it, a texture not a place. Each
   skyline now rides a spring: target lag opposite the spin
   velocity, amplitude ∝ CITY_MASS^2 (the same derived mass
   gravity captures with, isostasy sinks under, pluck rings —
   now dynamics), capped inside the plaza ring so no cluster
   escapes its ground. Towers lean into the lag (top travels
   LAG_LEAN further than base); streets/lamps/trees sway with
   the base; plaza disc, pill, territory and hit target stay
   rigid and true. Heavy cities (@GrokSet mass 1) trail ~6px
   mid-flick and overshoot-settle once; Say hello (0.313)
   moves <1px and snaps back. Idle auto-rotation carries no
   vel, so the calm hero at rest is byte-identical; descent
   fades lag out with the dive; reduced motion disables it. */
const LAG_K = 2.2;
const LAG_CAP_R = 0.017;
const LAG_LEAN = 0.6;
const lagTarget = (vy: number, vp: number, R: number, mass: number) => {
  const cap = Math.min(9, R * LAG_CAP_R);
  const k = -LAG_K * R * mass * mass;
  let x = vy * k, y = vp * k;
  const m = Math.hypot(x, y);
  if (m > cap) { x *= cap / m; y *= cap / m; }
  return { x, y };
};
/* THE SKYLINE LEANS INTO THE FIELD (swarm wave 101): the magnet
   moved only the fluid — spikes grow and lean toward it
   (Ferrofluid.ts mag = uMagStr*exp(-md^2*uMagK), k=2.6 at
   rest) while the cities
   standing in that fluid stayed bolted, their only displacement
   spin lag, which knows nothing about the field. Hover beside a
   city and the spikes tilt toward your hand while the skyline
   sits rigid: inclusions that don't feel the magnet. The pull
   is the field GRADIENT, not the field — magnitude
   g(d) = d*sqrt(2k)*exp(-k*d^2+0.5) in disc units (d =
   city-to-magnet screen distance / R, k the shader's own
   uMagK; wave 106 generalises the k=2.6 form
   d*exp(-2.6d^2)/0.2660, max 1 at d = 1/sqrt(2k) for any k),
   direction city->magnet. Scale is the existing lag cap
   min(9, R*LAG_CAP_R) (5.78px at R=340, strength 1; 6.65px at
   press 1.15), times ferro strength — NOT the dwell-boosted
   fStr: dwell is spike tremble, not bulk force — times diveK,
   so the skyline never slides under the open panel (selected
   plaza spikes stay). Pull under 0.01px gates to exact 0, so
   the rest snap and byte-identical idle survive. A centred
   city feels nothing (gradient zero at d=0 — it is held, its
   neighbours lean in); focus magnet (wave 99) and two-hands
   centroid (wave 100) feed the same ferro state, so one term
   serves pointer, keyboard and two hands. Towers/streets/trees
   inherit via the lag draw (top leans 1+LAG_LEAN further);
   plaza disc, pill and hit target stay rigid — lag precedent.
   Query armed/flash own the ferro field (wave 106), so the
   pull reads the entropy width too — call site divides
   strength by sqrt(k/2.6), conserving the gradient's energy
   as the field narrows/widens; reduced motion zeroes the
   lag block. */
const magnetPull = (dx: number, dy: number, R: number,
  strength: number, diveK: number, k: number) => {
  const dist = Math.hypot(dx, dy);
  const d = dist / R;
  const g = d * Math.sqrt(2 * k) * Math.exp(-k * d * d + 0.5);
  const pull = Math.min(9, R * LAG_CAP_R) * strength * diveK * g;
  if (pull < 0.01) return { x: 0, y: 0 };
  return { x: dx / dist * pull, y: dy / dist * pull };
};
/* THE SKYLINES KEEP WALL TIME (wave 92): lagStep was the last
   per-rAF-tick spring — skyline lean settled 4x faster at
   240Hz than at the approved 60Hz, its duration describing
   the display, not the gesture or the city's mass. The step
   is linear: u = [x-t, v], u' = M*u with
   M = [[1-keep*stiff, keep], [-keep*stiff, keep]], det = keep,
   eigenvalues sqrt(keep)*e^{+-i*theta}. By Cayley-Hamilton
   M^k = alpha*M + beta*I exactly, so k-scaling is the closed
   form below — no substepping, no stability question at any
   k, partition-invariant, and k=1 gives alpha=1, beta=0 so
   the 60Hz hero is byte-identical. */
const lagStepK = (
  s: { x: number; y: number; vx: number; vy: number },
  t: { x: number; y: number }, mass: number, k: number,
) => {
  const stiff = 0.16 / (0.45 + mass);
  const keep = 1 - (0.16 + 0.1 * mass);
  const theta = Math.acos((1 - keep * stiff + keep) / (2 * Math.sqrt(keep)));
  const alpha = Math.pow(keep, (k - 1) / 2) * Math.sin(k * theta) / Math.sin(theta);
  const beta = -Math.pow(keep, k / 2) * Math.sin((k - 1) * theta) / Math.sin(theta);
  const axis = (pos: number, vel: number, target: number) => {
    const u = pos - target;
    const mu = (1 - keep * stiff) * u + keep * vel;
    const mv = -keep * stiff * u + keep * vel;
    return { pos: target + alpha * mu + beta * u, vel: alpha * mv + beta * vel };
  };
  const ax = axis(s.x, s.vx, t.x);
  const ay = axis(s.y, s.vy, t.y);
  return { x: ax.pos, y: ay.pos, vx: ax.vel, vy: ay.vel };
};

/* CROSSED POLARIZERS (swarm wave 40, 2026-12-24): the two voices
   are orthogonally polarized and the globe's yaw is the analyzer.
   Malus's law: transmission = cos^2(phi) for the human voice,
   sin^2(phi) for the model, phi = yaw - HOME.yaw + PI/4 so the
   home frame passes both at exactly half (gain normalised to 1
   there — the approved hero does not move). Turn the planet 45
   degrees either way and one voice extinguishes planet-wide:
   its packet, its ring strand and its city windows drain to
   POL_FLOOR while the other voice stands at full — whose turn
   it is, read by rotating the world, the dampening finding as
   optics. Idle auto-rotation sweeps the analyzer slowly, so an
   untouched page breathes between voices in antiphase. The
   packet typing-dot pulse is deleted: dots are steady now,
   their size/alpha is the transmission, not a timer. Reduced
   motion parks yaw at home: both voices half, static. */
const POL_FLOOR = 0.12;
const POL_HOME_YAW = 0.74; /* == HOME.yaw, pinned by check #141 */
const polTransmit = (yaw: number) => {
  const c = Math.cos(yaw - POL_HOME_YAW + Math.PI / 4);
  return { human: c * c, model: 1 - c * c };
};
const polGain = (t: number) =>
  Math.min(1, POL_FLOOR + 2 * (1 - POL_FLOOR) * t);

/* MARGIN MAP (swarm wave 36, 2026-12-23): the planet is a
   classifier. Every surface dot belongs to its nearest city
   (spherical Voronoi over the 14 NODE_VECs, precomputed at
   init) and its colour saturation is the classification
   margin — the cosine gap between the nearest and second-
   nearest city. Deep inside a territory the verdict is
   confident and the dot keeps its full azure/ice; on a
   boundary the two nearest cities tie, the margin is zero,
   and the dot drains toward slate — the map shows where the
   history is ambiguous instead of pretending every point is
   equally claimed. Hovering anywhere saturates that point's
   whole territory and mutes the rest, so the boundary under
   the cursor is visible before any click. A press released
   past a BACKCHANNEL tap (<250ms) and released before it
   becomes a hold classifies the point: where QUERY arms
   (>=450ms) its armed release wins first, so the margin
   window only runs long near pills QUERY fences out. It opens the
   territory's city, no pin-hunting, no new chrome, and the
   two older verbs keep their exact fences. Slate stays
   blue-leaning (g > r); alpha is untouched, so the backdrop
   name band and calm hero do not move. */
const MARGIN_SCALE = 0.18;
const MARGIN_DESAT = 0.85;
const MARGIN_SLATE = [96, 112, 140];
const MARGIN_PRESS_MIN_MS = 250;
const MARGIN_PRESS_MAX_MS = 700;

/* INSERTION SEQUENCE (swarm wave 43): Schegloff's insertion
   sequence — a clarifying question suspends the base sequence
   before it completes. The margin press feigned certainty: on a
   Voronoi boundary the two nearest cities tie, yet it opened
   the nearest anyway, a silent wrong guess half the time. Now a
   low-margin press (normalised margin under INSERT_MARGIN)
   suspends instead: both candidate pills rise with an azure
   ring, both territories saturate, idle rotation stills, and
   the visitor's next activation resumes the base sequence —
   clicking either pill opens it. Ocean tap, drag, or Escape
   lapses the insertion free; nothing is learned from a lapse.
   No new chrome, no copy: the two real pills are the question. */
const INSERT_MARGIN = 0.12;

/* ELIDE THE COMMON GROUND (swarm wave 37): in conversation,
   once a referent is grounded speakers stop re-introducing it
   — full noun phrase first mention, reduced form after. The
   page did the opposite: every city re-introduced itself at
   full volume forever. Opening a city grounds it for the
   session; after that its pill sheds the kind meta, its
   Index entry collapses to title + dates (prose/tags elided,
   hover/focus/print restore — repair is always one gesture
   away), and a revisit skips the ceremony: descent and
   panel kicker elide, known place, no re-introduction.
   Contact never elides — the ask is never common ground.
   Session-only; reload, no-JS and print meet everyone fresh.
   THE CONTEXT WINDOW SLIDES (wave 95): common ground is a
   window, not an archive — grounded held every city ever
   opened (up to 13 collapsed entries, meta-less pills and
   380ms ceremony-skips, permanent for the session) while the
   learn weights decay at a 240s half-life. The window holds
   the RECALL_POOL most recent groundings in Set insertion
   order: a revisit refreshes its slot (delete + add), a new
   grounding evicts the oldest past the cap, and the evicted
   city re-expands and is re-introduced in full next open. */
const ELIDE_DESCENT_MS = 380;
const ELIDE_NEVER = "contact";

/* FOOTING STACK (swarm wave 44): Goffman's participation
   framework — every utterance has an animator (who speaks
   the words), an author (who composed them) and a principal
   (whose position they commit). The backdrop name was one
   flat plane pretending all three are always the same man.
   Now it is three registered layers: at rest they coincide
   exactly (ghosts at opacity 0, hero unmoved); hovering,
   focusing or opening a city shifts footing — the layer
   matching how he speaks in that entry stays registered
   and sharp while the other two shear away and soften.
   Papers are AUTHOR footing and the shear is set by his
   real authorship share parsed from the author list
   (@GrokSet 2nd of 8 shears less than SkillOptimizer 5th
   of 9 — the further from first author, the further the
   other voices stand from the name). Work is ANIMATOR
   (speaking words an organisation owns); projects,
   education and contact are PRINCIPAL (his own position).
   No labels, no chrome: the shear is the information.
   Satellite and walker keep their jobs — this deletes
   only the single-plane fiction. */
const FOOT_SHEAR = 16;
type Footing = "animator" | "author" | "principal";
const footingOf = (n: MapNode): Footing =>
  n.zone === "research" ? "author" : n.zone === "work" ? "animator" : "principal";
const authorShare = (n: MapNode): number => {
  if (!n.authors) return 0;
  const parts = n.authors.split(", ");
  const i = parts.findIndex((p) => p.includes("<b>"));
  return i < 0 ? 0 : (i + 1) / parts.length;
};
const FOOT_VEC: Record<Footing, [number, number]> = {
  animator: [-1, 0.35], author: [0.55, -0.6], principal: [1, 0.35],
};

/* CAPILLARY BRIDGES (swarm wave 45): the history arcs were
   uniform-width laser rules — same stroke whether the route
   spans 65 degrees or 140, clipped dead at the limb. Cities
   are droplets now (Liquid Glass identity; Orchestrade merges
   are the day job): a real arc is a liquid bridge whose neck
   thins with its true angular span — short hops stay fat and
   viscous, long routes neck down to CAP_NECK of their width
   and fade at the middle — and when rotation carries one
   endpoint to the far side the bridge stretches to the limb
   and snaps, leaving a droplet bead at the snap point that
   shrinks as the far city recedes. Predicted (dashed) arcs
   keep their stroke: a prediction is not yet liquid. No new
   chrome, copy, hues or graph — same arcs, material physics. */
const CAP_NECK = 0.32;
const CAP_NECK_ALPHA = 0.45;
const capNeck = (span: number) =>
  clamp(1.18 - span / 2.2, CAP_NECK, 1);

/* ISOSTASY (swarm wave 46): the crust sags under its data.
   Cities already carry derived CITY_MASS (gravity captures
   flicks with it, pluck tunes strings with it) but the surface
   under them was flat — a 182K-conversation city and a contact
   card dented the planet equally, i.e. not at all. Now each
   city depresses a basin in the dither: depth and radius scale
   with sqrt(mass) (load spreads as it sinks), dots inside sink
   in alpha and cell size, and the displaced crust stands as a
   faint bright rim ring at the basin edge — @GrokSet (mass 1)
   sits in the deepest bowl on the planet, Say hello (0.313)
   barely dimples it. Precomputed per dot at init like margin;
   no polar wander (the name plane is not touched), no chrome,
   copy, hues or numbers — mass is felt in the surface, never
   argued. Reduced motion: static sag, it is terrain. */
const ISO_DEPTH = 0.42;
const ISO_RIM = 0.3;
const ISO_RADIUS = 0.17; /* radians at mass 1, ~9.7 degrees */
const isoBasin = (mass: number, ang: number) =>
  mass * Math.exp(-Math.pow(ang / (ISO_RADIUS * Math.sqrt(mass)), 2));
const isoRimAt = (mass: number, ang: number) =>
  mass * Math.exp(-Math.pow((ang - ISO_RADIUS * (0.85 + 0.55 * mass)) / 0.035, 2));

/* FOURTEEN ISLANDS, ONE OCEAN (swarm wave 59, 2026-12-24): the
   dither ocean was uniform matter — every dot the same kind of
   stuff, cities pinned on a ball. A record is not a filled
   continent; it is islands of work separated by unwritten
   water, bridged only by the conversation arcs. Land now exists
   where his history is dense: per-dot potential is the strongest
   city's gaussian (radius ∝ sqrt(CITY_MASS), the same derived
   mass gravity/isostasy/pluck/lag use — @GrokSet the big island,
   Say hello a sandbar), wobbled by the reel-24 noise land field
   so coastlines are irregular, never circles. Audit before
   building: ISLE_R 0.36 / ISLE_T 0.42 puts ~22% of dots above
   the coast (15–35% band), all 14 cities on land, closest city
   pair 26° apart so no continent blob forms. Unwritten ocean
   sinks in alpha and cell size; the coast band inks loud-hi.
   Everything else (ferrofluid, fresnel, fog, arcs, cities)
   composes on top untouched. Precomputed per dot; geography,
   so reduced motion keeps it and the idle frame is still. */
const ISLE_R = 0.36; /* radians at mass 1, ~20.6 degrees */
const ISLE_T = 0.42; /* coast threshold on the potential */
const ISLE_NOISE = 0.22; /* land-field wobble on the coastline */
const ISLE_OCEAN = 0.34; /* alpha floor far from any island */
const ISLE_COAST = 0.48; /* coast-band ink lift */
/* SEA LEVEL IS THE CALENDAR (swarm wave 81): islands were
   date-invariant while cities popLife on the crank — cranking
   back unbuilt the towers but left their land standing at full
   present-day extent, geography claiming a history the calendar
   had rewound. Now each island's coast threshold rises by
   SEA_RISE x how much of its city's life is still un-lived at
   the crank year (popLife at the present minus popLife at the
   cursor), so unborn cities are shoals, ruins sit lower than
   the living, and easing home refloods exactly to the rest
   frame (every T = ISLE_T at POP_T1, byte-identical). Skills/
   contact are fenced to ISLE_T — invented spans make no
   calendar claim (finale fence). Audit on the 5400 lattice:
   rest land 1076 dots; 2024.58 land 766, coast retreats
   ~29px at 1440 / ~13px at 390, no island drowns (min centre
   potential 0.890 >> Tmax 0.602). Ceilings untouched: isleK
   clamp, alpha and coast-ink caps exact. */
const SEA_RISE = 0.28;
const islePot = (mass: number, ang: number) =>
  Math.exp(-Math.pow(ang / (ISLE_R * Math.sqrt(mass)), 2));

/* ERRATIC ISLETS (swarm wave 79): the two papers are the only
   multi-author cities, but their islands looked solo — the
   co-authors who carried the work ashore left no geography.
   Each paper now trails an offshore archipelago fringe: one
   erratic per co-author (authors - 1: SkillOptimizer 8,
   @GrokSet 7, every solo city exactly 0), round 3-bead knots
   (never the square root beads of wave 74 — different space,
   surface not interior) on a ring 0.38-0.46 rad out, past the
   ~0.33 rad coast. Placement is deterministic bearing
   rejection at init: bead i tries bearing i*golden-angle,
   then bearing + k*golden-angle, shrinking the ring in
   0.01 steps toward the 0.38 floor, first spot keeping
   >= ERRATIC_CLEAR from every non-parent city wins. The
   shrink-only form was infeasible — SkillOptimizer sits in
   the contact/discord wedge and stranded beads at the floor
   with 0.238-0.297 clearance — and pure rejection without a
   bead-bead floor stacks a rejected bead exactly on the
   next bead's base bearing, so placed beads also keep
   ERRATIC_BEAD_MIN. Ice ink capped at ERRATIC_ALPHA
   (INCL/SSS parity), front hemisphere only, no labels,
   chrome, copy or hue; geography, so reduced motion keeps
   it. Precomputed once from NODE_VEC + authors. */
const ERRATIC_ALPHA = 0.16;
const ERRATIC_CLEAR = 0.30;
const ERRATIC_RING_MIN = 0.38;
const ERRATIC_RING_MAX = 0.46;
const ERRATIC_BEAD_MIN = 0.15;
const ERRATIC_GOLDEN = Math.PI * (3 - Math.sqrt(5));
interface ErraticKnot { v: Vec; r: number }
interface Erratic { parent: string; v: Vec; ring: number; knots: ErraticKnot[] }
const ERRATICS: Erratic[] = (() => {
  const out: Erratic[] = [];
  const ang = (a: Vec, b: Vec) =>
    Math.acos(clamp(a.x * b.x + a.y * b.y + a.z * b.z, -1, 1));
  for (const n of NODES) {
    if (!n.authors) continue;
    const count = n.authors.split(", ").length - 1;
    const c = NODE_VEC[n.id];
    const el = Math.hypot(c.z, c.x) || 1;
    const east: Vec = { x: c.z / el, y: 0, z: -c.x / el };
    const north: Vec = {
      x: c.y * east.z - c.z * east.y,
      y: c.z * east.x - c.x * east.z,
      z: c.x * east.y - c.y * east.x,
    };
    const placed: Vec[] = [];
    for (let i = 0; i < count; i++) {
      let found: { v: Vec; ring: number } | null = null;
      for (let k = 0; k < 64 && !found; k++) {
        const bearing = (i + k) * ERRATIC_GOLDEN;
        const dx = Math.cos(bearing) * east.x + Math.sin(bearing) * north.x;
        const dy = Math.cos(bearing) * east.y + Math.sin(bearing) * north.y;
        const dz = Math.cos(bearing) * east.z + Math.sin(bearing) * north.z;
        for (let ring = ERRATIC_RING_MAX;
             ring >= ERRATIC_RING_MIN - 1e-9; ring -= 0.01) {
          const v: Vec = {
            x: Math.cos(ring) * c.x + Math.sin(ring) * dx,
            y: Math.cos(ring) * c.y + Math.sin(ring) * dy,
            z: Math.cos(ring) * c.z + Math.sin(ring) * dz,
          };
          const clear = Math.min(...NODES
            .filter((m) => m.id !== n.id)
            .map((m) => ang(v, NODE_VEC[m.id])));
          const beadMin = placed.length
            ? Math.min(...placed.map((q) => ang(v, q))) : Infinity;
          if (clear >= ERRATIC_CLEAR && beadMin >= ERRATIC_BEAD_MIN) {
            found = { v, ring };
            break;
          }
        }
      }
      if (!found) continue;
      placed.push(found.v);
      /* round knot: 3 beads on a 0.012 rad triangle around the
         erratic centre, radii 1.7/1.85/2.0px at R=340 — first
         capture at 1.4-2.0 with a z-ramp read as dither at 390;
         top of the spec'd radius range + flat cap alpha below
         is the legibility fix, alpha never past the ceiling */
      const v = found.v;
      const tl = Math.hypot(v.z, v.x) || 1;
      const t1: Vec = { x: v.z / tl, y: 0, z: -v.x / tl };
      const t2: Vec = {
        x: v.y * t1.z - v.z * t1.y,
        y: v.z * t1.x - v.x * t1.z,
        z: v.x * t1.y - v.y * t1.x,
      };
      const knots = [1.7, 1.85, 2.0].map((r, j) => {
        const a = i * ERRATIC_GOLDEN + j * (2 * Math.PI / 3);
        const d = 0.012;
        return {
          r,
          v: {
            x: Math.cos(d) * v.x + Math.sin(d) *
              (Math.cos(a) * t1.x + Math.sin(a) * t2.x),
            y: Math.cos(d) * v.y + Math.sin(d) *
              (Math.cos(a) * t1.y + Math.sin(a) * t2.y),
            z: Math.cos(d) * v.z + Math.sin(d) *
              (Math.cos(a) * t1.z + Math.sin(a) * t2.z),
          },
        };
      });
      out.push({ parent: n.id, v, ring: found.ring, knots });
    }
  }
  return out;
})();

/* NOLLI INVERSION (swarm wave 47): descent flips figure and
   ground. Giambattista Nolli's 1748 Rome map drew public
   interiors as white void continuous with the streets — the
   public realm was the substance, buildings the figure.
   @GrokSet studies public conversations: the talk happens in
   the shared space, not inside the towers. So as the dive
   ramp runs on the selected city only, its tower faces sink
   toward midnight void (rgb scaled by 1 - NOLLI_VOID) while
   the street grid, avenues and lamps — drawn before the
   towers, normally the faintest ink on the plaza — take the
   light (alpha x 1 + NOLLI_STREET), and the lit windows keep
   burning inside the void: voices in public space. Ascent
   reverses it exactly (same dive ramp, no state); hero,
   bystanders, panel and Index untouched, no chrome/copy. */
const NOLLI_VOID = 0.78;
const NOLLI_STREET = 2.6;

/* Rail target per zone. Entries now spread across the whole sphere
   (2026-12-14: "we have a whole globe why are we not using the
   entire globe"), so a zone centroid lands in empty ocean — the
   rail flies to the zone's signature city instead. */
const ZONE_HOME: Record<string, string> = {
  research: "grokset", work: "orchestrade", projects: "vitae",
  education: "education", contact: "contact",
};
const ZONE_CENTRE: Record<string, { lat: number; lon: number }> = {};
for (const z of ZONES) {
  const n = byId[ZONE_HOME[z.id]];
  ZONE_CENTRE[z.id] = { lat: n.lat, lon: n.lon };
}

/* Arcs are evidence, not adjacency (swarm wave 64): the permanent
   geography is the derived similarity graph — pairs sharing
   >= ARC_MIN_SHARED content tokens (EVIDENCE_ARCS in data.ts),
   stroke weight ∝ shared count. The LINKS cross-links keep the
   paired human/model treatment; all three pass the same gate.
   Zone-sequential hairlines are deleted: two joined entries
   sharing zero tokens. Cities with no evidence arc stand as
   islands — that is the honest map. */
interface Arc {
  id: string; a: string; b: string; cross: boolean; shared: number;
  /* DIRECTED EVIDENCE (swarm wave 75): who spoke first. dir=1 when
     a joined before b, -1 when b joined first, 0 on a same-month
     tie. drawArc skews alpha toward the later-joining city — the
     bright landing is the answering end. Temporal order only,
     never causation; no arrowheads, asymmetry is the signal. */
  dir: -1 | 0 | 1;
  /* NEVER IN THE ROOM TOGETHER (swarm wave 80): co-presence —
     span overlap over the shorter span, 1 when nested, 0 when
     the two were never simultaneous. drawArc dims by it and
     beads the strand at exactly 0: shared vocabulary across a
     gap is memory, not presence. Derived from real spans,
     never hardcoded; EVIDENCE_ARCS already fences the finale. */
  copres: number;
}
const DIR_SKEW_MIN = 0.62;
const COPRES_FLOOR = 0.45;
const ARCS: Arc[] = EVIDENCE_ARCS.map(({ a, b, shared }) => {
  const sa = byId[a].span, sb = byId[b].span;
  const overlap = Math.max(0,
    Math.min(sa[1], sb[1]) - Math.max(sa[0], sb[0]));
  return {
    id: `${a}|${b}`, a, b, shared,
    cross: LINKS.some(([x, y]) =>
      (x === a && y === b) || (x === b && y === a)),
    dir: (sa[0] < sb[0] ? 1
      : sa[0] > sb[0] ? -1 : 0) as -1 | 0 | 1,
    copres: clamp(overlap /
      Math.min(sa[1] - sa[0], sb[1] - sb[0]), 0, 1),
  };
});

/* Next-token navigation (swarm, 2026-12-22): dwell on a city and
   the globe predicts where the conversation goes next — up to
   three dashed arcs to its retrieved relations only (wave 71
   RECALL@3 below), rank by alpha/width,
   no labels, no percentages. Dashed = predicted, solid = real;
   that distinction is the whole legibility.
   THE PLANET LEARNS (swarm wave 2): the same scorer feeds the
   panel's TOP-K chips (which replaced prev/next — net chrome
   deletion). Committing a chip/city click is the evaluation in
   SkillOptimizer's propose/evaluate/revise loop: the chosen
   relation's weight rises, the unchosen predictions fall, all
   clamped and decaying toward the relation prior, session-only
   (no storage — a fresh planet every visit). The third slot is
   epsilon exploration: the least-visited real relation, never
   learned away, so the planet cannot narrow into the dampening
   filter bubble @GrokSet measured. Rank is the only display:
   no percentages, logits, or temperature readout anywhere. */
interface LearnState {
  weights: Map<string, number>;
  visits: Map<string, number>;
  visitsAt: number;
  updates: number;
  last: string | null;
  prev: string | null;
  prevAt: number;
  decayedAt: number;
}
/* RECALL@3 (swarm wave 71, 2026-12-25): the panel finally
   retrieves. The pool was adjacency fiction (cross-link 1, zone
   neighbour .6/.45, Index neighbour .4/.28) — wave 64 deleted
   that fiction from the arcs, the footer still ran it: 14 of 38
   TOP-3 slots shared ZERO content tokens with the open entry,
   evidence recall 12/16, the epsilon slot had exactly one
   candidate always, and a trained miss (learnStep pushing a
   non-pool pick at prior 0.1) weighted a city predictTargets
   never scored — CORRECT trained into a void, and pruneStep
   early-returned on it too. Now candidates are retrieved: the
   12 real entries sharing >= 1 ENTRY_TOKEN, shared-desc,
   LINKS-then-idx tie-break, pool capped RECALL_POOL, prior
   min(1, 0.25 + 0.11 * shared) on the scale learn weights
   already clamp against. Skills/contact are never candidates
   (hub logic as REPLY_GRAPH/EVIDENCE_ARCS — Toolbox shares >= 1
   token with 11/13 and would flood the footer); nav/Index/
   pills still reach both. Contact as SOURCE keeps its editorial
   pool: its best shared count is 1 in a three-way tie, retrieval
   there is noise, and Say-hello -> SkillOptimizer/Toolbox is
   the finale, not a prediction claim — the only 2 zero-shared
   slots left, by design. Result: slots 38 -> 40, zero-shared
   14 -> 2, shared sum 90 -> 128, pool 5 for 9 entries (epsilon
   is a real choice among 3), hub max 6 TOP-3s. The learn union
   closes the void: trained cities re-enter at prior 0.1 after
   the cap, so a miss usually reaches the TOP-2 next open and
   becomes prunable. ERASE_DEP/answeringTargets stay learn-free
   (static inverse; prior is only a tie-break there). */
const RECALL_POOL = 5;
/* FORGETTING ONLY WHEN YOU SPEAK (swarm wave 132): decayWeights
   materialised the half-life only on writes (learnStep/pruneStep);
   every reader — scoreOf (fan/chips), queryBase (QUERY, whose
   sampled opens never train, so its distribution froze forever),
   the learn-union pool gate — read raw weights however old.
   Shown/true was 2x at 4 idle minutes, 32x at 20; a +0.55 first
   pick (prior 0.47) outranked a prior-0.80 rival forever though
   true crossing is 176.9s, and a -0.9 prune suppressed a chip
   all session — the dampening bubble epsilon exists to prevent,
   re-entering through the clock. Readers now apply the same
   factor purely (no mutation in draw/render); writers still
   materialise, factor 1 right after a write, so take-back
   stays bit-identical (updates ages too since wave 138).
   Fresh session: decayedAt 0,
   factor 1, rest byte-identical. */
const LEARN_HALF_LIFE_MS = 240000;
const LEARN_FORGET_EPS = 0.001;
/* VISITS AGE TOO (swarm wave 133): learned weights forgot on
   the half-life in every reader (wave 132) but visit counts
   remembered the whole session. Integer ties broke wave 122's
   guarantee today: just-met (1, seconds ago) ties older (1,
   20 min ago), score tie-break re-offers the just-met city in
   14/54 ordered pairs (26%) across the 9 multi-candidate
   epsilon sources; and 3 visits in minute one lost epsilon
   to 2 visits in minute forty forever. One age definition
   for both clocks (half-life literal still once): visitStep materialises
   per-visit ageing (sum of 0.5^((now-ti)/HL), O<=14), visitsOf
   reads it purely. Crossings stale-vs-fresh: 3v2 2.34min,
   2v1 4.00, 3v1 6.34, 5v1 9.29; one visit reaches eps at
   39.9min, the max-weight horizon. Fresh/rest byte-identical;
   equal counts now prefer longest-unseen, score sacrifice
   <=0.22 (two prior tokens). */
const ageFactor = (at: number, now = performance.now()) =>
  at ? Math.pow(0.5, (now - at) / LEARN_HALF_LIFE_MS) : 1;
function decayFactor(learn: LearnState, now?: number): number {
  return ageFactor(learn.decayedAt, now);
}
function visitsOf(learn: LearnState | undefined, id: string,
    now?: number): number {
  if (!learn) return 0;
  const v = (learn.visits.get(id) ?? 0) * ageFactor(learn.visitsAt, now);
  return v < LEARN_FORGET_EPS ? 0 : v;
}
function visitStep(learn: LearnState, id: string, now: number) {
  if (learn.visitsAt) {
    const f = ageFactor(learn.visitsAt, now);
    for (const [k, v] of learn.visits) {
      const next = v * f;
      if (next < LEARN_FORGET_EPS) learn.visits.delete(k);
      else learn.visits.set(k, next);
    }
  }
  learn.visits.set(id, (learn.visits.get(id) ?? 0) + 1);
  learn.visitsAt = now;
}
function weightOf(learn: LearnState, key: string, now?: number): number {
  const w = (learn.weights.get(key) ?? 0) * decayFactor(learn, now);
  return Math.abs(w) < LEARN_FORGET_EPS ? 0 : w;
}
function relationCandidates(
  id: string, learn?: LearnState,
): { id: string; prior: number }[] {
  if (!byId[id]) return [];
  let pool: { id: string; prior: number }[];
  if (id === "contact") {
    pool = [{ id: "skillopt", prior: 0.4 }, { id: "skills", prior: 0.28 }];
  } else {
    const mine = ENTRY_TOKENS.get(id)!;
    const linked = new Set(LINKS.flatMap(([a, b]) =>
      a === id ? [b] : b === id ? [a] : []));
    pool = ORDERED
      .filter((m) => m.id !== id && m.id !== "skills" && m.id !== "contact")
      .map((m) => {
        let shared = 0;
        for (const t of ENTRY_TOKENS.get(m.id)!) if (mine.has(t)) shared += 1;
        return { id: m.id, shared, idx: ORDERED.indexOf(m) };
      })
      .filter((c) => c.shared >= 1)
      .sort((a, b) => b.shared - a.shared ||
        Number(linked.has(b.id)) - Number(linked.has(a.id)) ||
        a.idx - b.idx)
      .slice(0, RECALL_POOL)
      .map((c) => ({ id: c.id, prior: Math.min(1, 0.25 + 0.11 * c.shared) }));
  }
  if (learn) {
    const have = new Set(pool.map((c) => c.id));
    for (const key of learn.weights.keys()) {
      const [from, to] = key.split(">");
      if (from === id && to && to !== id && !have.has(to) &&
          Math.abs(weightOf(learn, key)) >= LEARN_FORGET_EPS) {
        pool.push({ id: to, prior: 0.1 });
        have.add(to);
      }
    }
  }
  return pool;
}
/* One scorer everywhere (TRANSFER, wave 82): prior + learned
   weight + grounded-token carry from the previous city.
   CONTEXT AGES TOO (swarm wave 140): weights (w132), visits
   (w133) and eta (w138) all forget on the one half-life, but
   prev — the conversation context — never did: 40 idle minutes
   later it still flipped 12/132 rank-1s at full strength
   (561 pool slots, 95 nonzero, max carry 0.275). The carry now
   ages from arrival on the same clock/eps: first rank change
   ~77s of dwell (8 flips need f*0.1375 > one 0.11 prior step,
   f > 0.80), 4 flips plateau on trustd's exact 0.47^3 prior
   tie at any f > 0, so the eps snap at 39.86 idle min is
   load-bearing — ageing alone never returns the true prior.
   Fresh arrival order-identical (chip widths move <1e-4);
   rest prev null, byte-identical. Declared residual: a return
   click after long idle rejuvenates ancient last (as today,
   as training does); a lastAt clock is a separate question. */
function scoreOf(id: string, cand: string, prior: number, learn?: LearnState): number {
  const ctx = learn ? ageFactor(learn.prevAt) : 1;
  return prior + (learn ? weightOf(learn, `${id}>${cand}`) : 0) +
    (ctx < LEARN_FORGET_EPS ? 0
      : ctx * transferBonus(learn?.prev ?? null, id, cand));
}
function predictTargets(id: string, learn?: LearnState): string[] {
  const scored = relationCandidates(id, learn)
    .map((c) => ({ ...c, score: scoreOf(id, c.id, c.prior, learn) }))
    .sort((a, b) => b.score - a.score || b.prior - a.prior);
  if (scored.length <= 2) return scored.map((c) => c.id);
  const top = scored.slice(0, 2);
  /* epsilon slot: least-visited remaining real relation */
  const epsilon = scored.slice(2).sort((a, b) =>
    visitsOf(learn, a.id) - visitsOf(learn, b.id) ||
    b.score - a.score)[0];
  return [...top.map((c) => c.id), epsilon.id];
}
/* ERASE TO TEST IT (swarm wave 41, 2026-12-24): ERASER-style
   faithfulness for a resume — a claim about a history is only
   honest if removing a piece shows what depended on it. Keep
   holding a pill past the PIN hold (ERASE_HOLD_MS total,
   stationary) and the city ablates: its skyline sinks to
   ERASE_SINK of its height, its MARGIN territory drains to a
   dither hole, arcs touching it sever, and every dependent —
   cities whose retrieved relation candidates include it — sinks
   by ERASE_DEP_SINK x that prior. No invented dependencies:
   ERASE_DEP is the inverse of relationCandidates capped at the
   top-3 dependents by prior (wave 71: retrieved pools make the
   uncapped inverse near-global — erasing UCSC Researcher would
   sink 8 cities, a collapse, not an ablation; contact sinks
   only itself, skills one — honest islands).
   Release (or move >= PIN_MOVE_PX, or Escape) restores exactly;
   nothing is learned, stored or deleted for real. Keyboard:
   focus a pill, hold ArrowDown (ArrowUp plucks, ArrowDown
   sinks — one axis, two verbs), release restores. Reduced
   motion: charge snaps, no easing. No new chrome or copy. */
const ERASE_HOLD_MS = 1400;
const ERASE_SINK = 0.15;
const ERASE_DEP_SINK = 0.45;
const ERASE_TERRITORY = 0.82;
const ERASE_DEP_CAP = 3;
const ERASE_DEP: Record<string, Record<string, number>> = (() => {
  const inv: Record<string, { id: string; prior: number }[]> = {};
  for (const n of NODES) inv[n.id] = [];
  for (const n of NODES)
    for (const c of relationCandidates(n.id))
      inv[c.id].push({ id: n.id, prior: c.prior });
  const out: Record<string, Record<string, number>> = {};
  for (const n of NODES) {
    out[n.id] = {};
    inv[n.id]
      .sort((a, b) => b.prior - a.prior ||
        ORDERED.findIndex((m) => m.id === a.id) -
        ORDERED.findIndex((m) => m.id === b.id))
      .slice(0, ERASE_DEP_CAP)
      .forEach((d) => { out[n.id][d.id] = d.prior; });
  }
  return out;
})();
const eraseSink = (id: string, erased: string | null, charge: number) =>
  !erased || charge <= 0 ? 1
  : id === erased ? 1 - (1 - ERASE_SINK) * charge
  : 1 - ERASE_DEP_SINK * (ERASE_DEP[erased]?.[id] ?? 0) * charge;

/* The one CORRECT step size, shared by the positive pick below
   and the negative prune update (swarm wave 5) — a prune is the
   same evaluation with the sign flipped, never a second invented
   magnitude. */
function correctStep(learn: LearnState): number {
  return learn.updates < 3 ? 0.55 - learn.updates * 0.1 : 0.22;
}
function decayWeights(learn: LearnState, now: number) {
  if (learn.decayedAt) {
    const decay = decayFactor(learn, now);
    /* ETA AGES TOO (wave 138): weights and visits forgot on
       the half-life but the step counter never did — a return
       after 8 idle minutes met near-prior weights with eta
       still settled (0.22 vs fresh 0.55, pick moves the
       planet 2.0-2.5x less). updates materialises on the
       same factor and eps: eff<3 crossings at 1.66/6.95/
       10.95 idle min for 4/10/20 updates, exact fresh eta
       back at 47.9/53.2/57.2 min, the weight/visit horizon
       family. Declared: picks spaced over 1.66 min apart
       never fully settle (2-min spacing eta 0.309 forever),
       proportionate to weights decaying over the same gaps.
       Fresh ladder and same-ms writes bit-identical; no
       render path reads updates, rest identical. */
    learn.updates *= decay;
    if (learn.updates < LEARN_FORGET_EPS) learn.updates = 0;
    for (const [k, w] of learn.weights) {
      const next = w * decay;
      if (Math.abs(next) < LEARN_FORGET_EPS) learn.weights.delete(k);
      else learn.weights.set(k, next);
    }
  }
  learn.decayedAt = now;
}
/* One gradient step, exaggerated early so the first corrections
   visibly reorder the next prediction, then settling. Weights
   decay toward the prior (half-life ~4 min) and stay clamped. */
function learnStep(learn: LearnState, from: string | null, to: string,
    now: number, pruned?: ReadonlySet<string>) {
  /* GRADE THE SHOWN HAND (wave 123): predicted is snapshotted
     before decay/visits mutate the state predictTargets reads —
     picking the epsilon chip used to increment its own visit
     count first, evict itself from the recomputed slot (9 of 12
     epsilon picks at rest) and penalise a fourth city that was
     never shown (-eta*p, mean -0.094 at eta 0.55, about one
     shared token of prior). Pruned chips are excluded for the
     same reason: pruneStep already took their negative update;
     grading them again on the next pick counts one judgement
     twice. THE DENOMINATOR GRADES THE SHOWN HAND TOO (wave
     135): the softmax summed over the whole retrieved pool
     (<=5) while deltas land only on shown+pick, so ungraded
     pool cities held probability mass nobody could win and
     every pick injected net eta*p_ungraded of phantom weight
     (117 of 182 directed picks at rest, median +0.154 at eta
     0.55 — more than one shared token of prior; forgetting
     was the only drain). Exps now live only on the graded
     set — cross-entropy over the hand that was dealt, plus
     the chosen card — so deltas sum to zero pre-clamp and
     the shown predictions pay the full judgement. Picks
     from pool<=3 sources are bit-identical (graded = pool). */
  const predicted = from && from !== to
    ? predictTargets(from, learn)
        .filter((id) => !pruned?.has(`${from}>${id}`))
    : [];
  decayWeights(learn, now);
  visitStep(learn, to, now);
  learn.last = to;
  if (!from || from === to) return;
  const pool = relationCandidates(from, learn);
  if (!pool.some((c) => c.id === to)) pool.push({ id: to, prior: 0.1 });
  const scores = pool.map((c) => scoreOf(from, c.id, c.prior, learn));
  const peak = Math.max(...scores);
  const exps = scores.map((v, i) =>
    pool[i].id === to || predicted.includes(pool[i].id)
      ? Math.exp(v - peak) : 0);
  const total = exps.reduce((a, b) => a + b, 0);
  const eta = correctStep(learn);
  pool.forEach((c, i) => {
    const p = exps[i] / total;
    const delta = c.id === to ? eta * (1 - p)
      : predicted.includes(c.id) ? -eta * p : 0;
    if (!delta) return;
    const key = `${from}>${c.id}`;
    learn.weights.set(key, clamp((learn.weights.get(key) ?? 0) + delta, -0.9, 1.2));
  });
  learn.updates += 1;
}

/* PRUNE THE CHIPS (swarm wave 5, 2026-12-22): swipe a TOP-K chip
   sideways and it tears off — the first negative signal in a
   system that only learned from positive picks. The pruned
   relation takes the mirror of the pick update: delta =
   -correctStep * (1 - p) over the shown hand (wave 135: p
   over the pool broke the mirror — the chip widths already
   renormalise over the survivors, chipShares, while the
   gradient kept pool mass; second prunes overstated
   |delta| by median 0.150 at eta 0.55) at the same clamp
   floor, so prune and pick are one evaluation read both
   ways (LightGBM pruning:
   low-gain splits out, mass redistributes over what remains).
   Survivors renormalize visibly — chip widths carry their
   softmax share of the surviving set (chipShares), order and
   rank bars re-rank, the pruned prediction arc withers to the
   existing 0.16 alpha floor behind the panel. The pruned set is
   session/panel-scoped: panel close or a QUERY commit clears it
   (the sample reopens the field), the negative weight persists.
   The last surviving chip cannot be pruned — the distribution
   never collapses to nothing. Gesture fences: tap still picks,
   8-40px springs back, commit at >=56px or a >=40px flick at
   >=0.5px/ms, and a vertical-first move (|dy|>|dx| inside the
   first 12px) axis-locks out to sheet scroll/dismiss so the
   phone sheet is exactly as safe as before. No new chrome, no
   hint copy; Delete/Backspace on a focused chip is the same
   prune through the keyboard. */
const PRUNE_COMMIT_PX = 56;
const PRUNE_FLICK_PX = 40;
const PRUNE_FLICK_V = 0.5;
const PRUNE_AXIS_PX = 12;
/* median chip's first-prune applied step: eta 0.55 at p=1/3
   (wave 147) — derived, never spelled 0.3667. */
const PRUNE_TONE_REF = 0.55 * 2 / 3;
function pruneStep(learn: LearnState, from: string, to: string, now: number,
    shown: readonly string[]) {
  decayWeights(learn, now);
  const pool = relationCandidates(from, learn);
  const hit = pool.findIndex((c) => c.id === to);
  if (hit < 0) return null;
  /* p over the shown hand at commit time (wave 135), prior
     lookup in chipShares' exact convention */
  const scores = shown.map((id) =>
    scoreOf(from, id, pool.find((c) => c.id === id)?.prior ?? 0.1, learn));
  const peak = Math.max(...scores);
  const exps = scores.map((v) => Math.exp(v - peak));
  const p = exps[shown.indexOf(to)] / exps.reduce((a, b) => a + b, 0);
  const delta = -correctStep(learn) * (1 - p);
  const key = `${from}>${to}`;
  /* TAKE IT BACK (wave 113): capture the exact pre-prune weight
     (possibly absent) and eta-ladder position so the one repair
     can restore both — exact only with zero intervening training,
     which the clear sites in select/pinEntry/completeCompare
     guarantee (learnStep's only call sites). */
  const prev = learn.weights.get(key);
  const prevUpdates = learn.updates;
  /* THE PRUNE TONE WEIGHS ITS STEP (wave 147): return the
     APPLIED step, not raw delta — at the -0.9 clamp a re-prune
     moves 0.12 then 0 while raw delta still reads 0.30/0.19,
     and the tone must not announce a step that never landed. */
  const next = clamp((prev ?? 0) + delta, -0.9, 1.2);
  learn.weights.set(key, next);
  learn.updates += 1;
  return { key, prev, prevUpdates, delta: next - (prev ?? 0) };
}
/* Softmax share of each surviving chip over the surviving set —
   the renormalized distribution the widths draw. Same scores
   (relation prior + CORRECT weight) as every other surface. */
function chipShares(id: string, targets: string[], learn: LearnState): number[] {
  const pool = relationCandidates(id, learn);
  const scores = targets.map((tid) =>
    scoreOf(id, tid, pool.find((c) => c.id === tid)?.prior ?? 0.1, learn));
  const peak = Math.max(...scores);
  const exps = scores.map((v) => Math.exp(v - peak));
  const total = exps.reduce((a, b) => a + b, 0);
  return exps.map((v) => v / total);
}
/* THE FAN PRINTS ITS MARGIN (wave 93, held w89/w91/w92): the
   prediction fan drew rank-constant alphas [0.55, 0.28, 0.16] —
   a confident ranking even where the scorer is in an exact tie
   (trustd's three targets share 1/3 each; skills' top two tie;
   genplay's 2nd/3rd tie), while the panel chips already draw
   true softmax shares. The world contradicted the panel. Fan
   alpha is now the margin itself: 0.55 * share / share_max over
   the surviving targets (chipShares, same scorer). Ceiling
   identical (loudest arc 0.55, still below lit solid arcs
   0.8-0.95), ties print equal, epsilon slot keeps its place and
   its alpha now tells the truth too. Spin-temperature
   flattening toward the mean and the 0.16 prune floor are
   unchanged; commitPrune captures the arc's actual shown alpha
   (fanAlphaRef, written in draw) so the wither starts from the
   truth, not a rank constant. Zero new constants. */
function fanAlphas(id: string, targets: string[], learn: LearnState): number[] {
  const shares = chipShares(id, targets, learn);
  const peak = Math.max(...shares);
  return shares.map((share) => 0.55 * share / peak);
}

/* PIN, THEN COMPARE (swarm wave 7, 2026-12-22): Orchestrade is
   merge-conflict tooling — two versions held side by side — and
   SkillOptimizer evolves variants against each other, yet the
   panel forced open-close-open. Press-and-hold a city stationary
   (>=500ms, <8px movement — a drag moves past 8px long before
   500ms, so naive spins/clicks cannot pin; a naive long-press
   only pins and self-expires) and the ferrofluid dwell-grow
   fills into a solid ice bead. While pinned the TOP-K footer is
   REPLACED by compare candidates (same chips, prune fenced off,
   zero new chrome/copy); tapping a second distinct city/chip
   splits the panel into two columns of only the fields BOTH
   entries actually have — differing rows azure, shared rows ice,
   missing-on-either rows omitted, nothing invented. The 6s life
   is the window to pick the second entry; once split, the bead
   stays until bead tap / Esc / panel close. Keyboard: P pins;
   type the second entry's name (<=3 chars, unique) + Enter
   compares (NAME THE SECOND TURN, wave 111), each keystroke
   re-arms the 6s; chips remain the <=3 predicted answers.
   Reduced motion: instant bead/split, same thresholds. */
const PIN_HOLD_MS = 500;
const PIN_MOVE_PX = 8;
const PIN_LIFE_MS = 6000;

/* THE EDIT (swarm wave 24, 2026-12-23): SkillOptimizer revises an
   artefact through proposed edits judged against feedback — here
   the panel is the draft. A beat after a city opens, one body
   phrase arrives as a proposed revision (ice strike-through,
   azure insertion beside it, both phrasings true) and the TOP-K
   footer becomes the judgement: two chips labelled with the two
   phrasings, keep or use. The judgement is the reward signal for
   a session taste scalar (plain <-> dense): accepting teaches
   toward the proposed direction, keeping teaches away from it,
   so the next city's proposal leans the way the visitor judged.
   Ignoring it costs nothing — closing or walking away leaves the
   record untouched; the Index always shows the unedited text
   and a reload restores everything. Accepted cities carry a
   fresnel tick on the beacon: revision history as light, no
   badge. Zero new chrome — footer shrinks k chips -> 2 while a
   proposal is live, navigation survives via QUERY/Index/pills. */
const EDIT_DELAY_MS = 900;
const EDIT_TASTE_STEP = 0.34;

/* SCRATCH THE FROST (swarm wave 57, 2026-12-24): the EDIT
   judgement chips are deleted — the glass is the button. The
   candidate phrasing arrives under frost in the footer (inline
   insertion blurred to a ghost, so the reveal is real); rubbing
   clears the frost where the finger passes and clearing
   FROST_ACCEPT of it accepts the edit — evaluation by touch,
   SkillOptimizer's judged revision made material. A plain tap
   keeps the original wording. Partial rubs persist until judged
   or the panel closes; keyboard keeps two real buttons (focus-
   revealed), so the function survives without touch exactly
   once per modality. No hint copy: frost invites rubbing. */
const FROST_ACCEPT = 0.65;
const FROST_BRUSH = 30;
const FROST_TAP_MS = 350;

/* ANNEAL THE PANEL (swarm wave 60, 2026-12-24): the detail panel
   is stressed glass with a thermal history of attention. A city
   opened fresh carries azure/ice birefringence fringes — offset
   elliptical rings densest at the title block, monochrome azure
   (real birefringence is rainbow; here g>r only) — at opacity
   (1 - anneal). Anneal 0->1 advances with dwell while the panel
   is open (ease-out over ANNEAL_FULL_MS, so early reading visibly
   relaxes the stress; pauses closed/hidden) plus a scroll-depth
   boost. Per-city session memory: close half-read, reopen, the
   fringes remember; a fully-read city opens crystal-clear. No
   copy, no chrome — the material is the read indicator. Reduced
   motion: fringe static at the current anneal, no transition. */
/* READING IS A REPLY (wave 131): full-read time is per-entry
   (data.ts readMsOf, median-anchored at today's 10000ms);
   scroll boost is half of that entry's full read, so full
   scroll is anneal 0.75 for every entry as before and scroll
   alone can never cross 1 — the reply needs real dwell. */
const ANNEAL_FULL_MS = 10000;
const ANNEAL_ALPHA = 0.18;
const annealOf = (dwellMs: number, fullMs: number = ANNEAL_FULL_MS) => {
  const t = Math.min(1, dwellMs / fullMs);
  return 1 - (1 - t) * (1 - t);
};

/* THE REPLIES DIE OUT (swarm wave 61, 2026-12-24): opening a city
   sends one reply wave across the derived similarity graph
   (data.ts replyWave — amplitude 0.625^hop, his @GrokSet 37.5%
   fewer-replies finding, never tuned). Each reached city rings
   once, loud-hi, amplitude-scaled, staggered REPLY_STAGGER_MS per
   hop so the dying-out travels; envelope REPLY_MS rise-and-fall.
   Panel-open only — the calm hero at rest is untouched, quote
   rings keep their own job. Reduced motion: static amplitude
   rings while the panel is open, no travel. Courier keeps its
   idle routes (busy-ness judged from the capture, not assumed). */
const REPLY_MS = 1600;
const REPLY_STAGGER_MS = 140;
/* offset rings, densest near the title (top), relaxing outward */
const ANNEAL_RINGS = [
  { cx: 42, cy: 16, rx: 26, ry: 9, c: "107,167,255", o: 1 },
  { cx: 46, cy: 18, rx: 38, ry: 14, c: "203,234,251", o: 0.85 },
  { cx: 50, cy: 20, rx: 52, ry: 20, c: "29,107,198", o: 0.9 },
  { cx: 54, cy: 23, rx: 68, ry: 27, c: "107,167,255", o: 0.7 },
  { cx: 58, cy: 27, rx: 86, ry: 36, c: "203,234,251", o: 0.55 },
  { cx: 62, cy: 32, rx: 106, ry: 47, c: "29,107,198", o: 0.45 },
  { cx: 66, cy: 38, rx: 128, ry: 60, c: "107,167,255", o: 0.35 },
] as const;

function AnnealFringe({ anneal }: { anneal: number }) {
  if (anneal >= 1) return null;
  return (
    <div className="anneal-fringe" aria-hidden="true"
      style={{ opacity: 1 - anneal }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none"
        style={{ transform: `scale(${1 + anneal * 0.06})` }}>
        {ANNEAL_RINGS.map((r, i) => (
          <ellipse key={i} cx={r.cx} cy={r.cy} rx={r.rx} ry={r.ry}
            fill="none" vectorEffect="non-scaling-stroke"
            stroke={`rgba(${r.c},${(ANNEAL_ALPHA * r.o).toFixed(3)})`}
            strokeWidth={1.4} />
        ))}
      </svg>
    </div>
  );
}

function FrostEdit({ from, text, onAccept, onKeep }: {
  from: string; text: string;
  onAccept: () => void; onKeep: () => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ id: number; x: number; y: number; t: number; path: number } | null>(null);
  const doneRef = useRef(false);
  useEffect(() => {
    const box = boxRef.current, canvas = canvasRef.current;
    if (!box || !canvas) return;
    const paint = () => {
      const r = box.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      ctx.fillStyle = "rgba(203,234,251,0.94)";
      ctx.fillRect(0, 0, r.width, r.height);
      let seed = 57;
      const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
      for (let i = 0; i < 900; i++) {
        const x = rnd() * r.width, y = rnd() * r.height, rad = 0.6 + rnd() * 2.2;
        ctx.fillStyle = rnd() > 0.82
          ? "rgba(107,167,255,0.35)" : "rgba(255,255,255,0.5)";
        ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 14; i++) {
        const x = rnd() * r.width, y = rnd() * r.height;
        ctx.beginPath(); ctx.moveTo(x, y);
        ctx.lineTo(x + (rnd() - 0.5) * 46, y + (rnd() - 0.5) * 18); ctx.stroke();
      }
    };
    paint();
    const ro = new ResizeObserver(() => { if (!dragRef.current && !doneRef.current) paint(); });
    ro.observe(box);
    return () => ro.disconnect();
  }, [text]);
  const cleared = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !canvas.width) return 0;
    const step = 6;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let clear = 0, total = 0;
    for (let y = 0; y < canvas.height; y += step)
      for (let x = 0; x < canvas.width; x += step) {
        total++;
        if (data[(y * canvas.width + x) * 4 + 3] < 128) clear++;
      }
    return total ? clear / total : 0;
  };
  const erase = (x0: number, y0: number, x1: number, y1: number) => {
    const box = boxRef.current, canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!box || !canvas || !ctx) return;
    const r = box.getBoundingClientRect();
    const dpr = canvas.width / Math.max(1, r.width);
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.strokeStyle = "rgba(0,0,0,1)";
    ctx.lineWidth = FROST_BRUSH * dpr;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x0 * dpr, y0 * dpr); ctx.lineTo(x1 * dpr, y1 * dpr);
    ctx.stroke();
    ctx.restore();
  };
  return (
    <div ref={boxRef} className="frost-edit" role="group"
      aria-label={`Proposed wording under frost: ${text}. Rub to clear and use it, tap to keep: ${from}`}
      onPointerDown={(e) => {
        if (doneRef.current) return;
        const r = e.currentTarget.getBoundingClientRect();
        dragRef.current = { id: e.pointerId, x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now(), path: 0 };
        e.currentTarget.setPointerCapture(e.pointerId);
        erase(dragRef.current.x, dragRef.current.y, dragRef.current.x, dragRef.current.y);
      }}
      onPointerMove={(e) => {
        const d = dragRef.current;
        if (!d || d.id !== e.pointerId || doneRef.current) return;
        const r = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        d.path += Math.hypot(x - d.x, y - d.y);
        erase(d.x, d.y, x, y);
        d.x = x; d.y = y;
        if (cleared() >= FROST_ACCEPT) { doneRef.current = true; onAccept(); }
      }}
      onPointerUp={(e) => {
        const d = dragRef.current;
        dragRef.current = null;
        if (!d || d.id !== e.pointerId || doneRef.current) return;
        if (d.path < 8 && performance.now() - d.t < FROST_TAP_MS && cleared() < 0.05) {
          doneRef.current = true; onKeep();
        }
      }}
      onPointerCancel={() => { dragRef.current = null; }}>
      <span className="frost-text" aria-hidden="true">{text}</span>
      <canvas ref={canvasRef} className="frost-canvas" aria-hidden="true" />
      <button type="button" className="frost-key"
        aria-label={`Keep the original wording: ${from}`}
        onClick={() => { if (!doneRef.current) { doneRef.current = true; onKeep(); } }}>
        Keep
      </button>
      <button type="button" className="frost-key frost-key-use"
        aria-label={`Use the revised wording: ${text}`}
        onClick={() => { if (!doneRef.current) { doneRef.current = true; onAccept(); } }}>
        Use
      </button>
    </div>
  );
}

/* THE FLUID REMEMBERS ATTENTION (swarm wave 145, 2026-12-28;
   sinter state machine from wave 8): sustained attention on a
   city (600ms hover/focus dwell or a PIN hold) fuses the fluid
   plaza under it — the pole cradle amp deepens from its mass
   value toward full fusion (spike factor 1-0.62*amp, so the
   dwelt plaza flattens and glossies in the spiky sea), capped
   at 4 places, relaxing over ~3min after the hand leaves. The
   dot body and its fused-disc draw were deleted with the
   ferrofluid world (2026-12-26) and the heating state ran on
   with zero consumers, burning rAF frames to heat nothing;
   wave 145 re-couples it to the pole buffer that replaced the
   disc (pole sigma 0.144-0.196 already brackets the old disc
   radius, so amp is the coupling, not width). @GrokSet's plaza
   is already fully fused by mass (amp 1.000) — attention
   saturates there honestly; contact moves most (0.622 -> 1).
   No new discs panel/menu-open (heating disc finishes under
   pin/descent); drag cancels; reduced motion: no disc. */
const SINTER_DWELL_MS = 600, SINTER_HOLD_MS = 250, SINTER_RAMP_MS = 1150;
const SINTER_MAX = 4, SINTER_RELAX_MS = 180000;
interface SinterDisc { heat: number; born: number; lastHeat: number; relaxMs: number }
/* SAY IT BACK (swarm wave 50, 2026-12-24): quotation is core
   conversation machinery and @GrokSet is a corpus of people
   quoting a model in public — but every verb on this page acted
   on cities, none on the words. Selecting a phrase inside the
   open panel or an Index entry quotes it back at the planet:
   content tokens (len >= 4, stopword-filtered) matched exactly
   against every OTHER entry's title/meta/body/tags ring the
   cities that share that vocabulary, and a real arc from the
   source to a match goes lit. Nothing opens, nothing is
   sampled, nothing trains — a receipt, not a pick (choice
   trains, quoting does not). The selection itself is never
   touched: copy still copies, collapse/Esc/click-elsewhere
   clears the rings. Yield audit with this exact matcher:
   263 distinct content tokens, 62 shared by >= 2 entries,
   median body bullet rings 4 other cities, zero bullets ring
   none — no stemming needed.
   THE ANSWERING TURN (swarm wave 51, 2026-12-24): adjacency
   pairs — wave 50 shipped the first pair part (the quote rings
   the cities sharing its vocabulary) but on the phone the sheet
   covers the globe, so the answer was DOM-true and eye-false.
   While a quote sourced from the OPEN panel is live with >= 2
   hits, the panel footer stops predicting and answers instead:
   the TOP-K chips are replaced by the answering cities ranked
   by distinct shared-token count (flexGrow = that count, rank
   bars unchanged), tie-broken by relation prior, capped at 3
   (the rings still show every hit). Collapse/Esc/click-elsewhere
   restores the prediction byte-identical; an Index-sourced quote
   never hijacks the footer. Picking an answering chip is a
   committed choice and trains through the normal select() path;
   quoting itself still never does, and prune is fenced off in
   quote mode — answering chips are not predictions, so a
   negative CORRECT step against them would be dishonest. Kill-
   gate audit with this exact matcher: 24 of 26 body bullets
   (92.3%) yield >= 2 hits, zero yield none. */
/* Answering cities for the footer: shared-token count desc,
   relation prior breaks ties, top 3; source never answers
   itself (quoteMatches already excludes it — kept explicit so
   the derivation is honest standalone). */
function answeringTargets(
  sourceId: string, hits: ReadonlyMap<string, QuoteHit>,
): { id: string; token: string; n: number }[] {
  const priors = new Map(
    relationCandidates(sourceId).map((c) => [c.id, c.prior]));
  return [...hits]
    .filter(([id]) => id !== sourceId)
    .map(([id, h]) => ({ id, token: h.token, n: h.n,
      prior: priors.get(id) ?? 0 }))
    .sort((a, b) => b.n - a.n || b.prior - a.prior)
    .slice(0, 3)
    .map(({ id, token, n }) => ({ id, token, n }));
}
interface CompareRow { a: string; b: string; same: boolean }
function compareRows(a: MapNode, b: MapNode): CompareRow[] {
  const rows: [string | undefined, string | undefined][] = [
    [a.when, b.when],
    [zoneOf(a.zone).label, zoneOf(b.zone).label],
    [a.kind, b.kind],
    [a.meta[0] ? stripHtml(a.meta[0]) : undefined,
     b.meta[0] ? stripHtml(b.meta[0]) : undefined],
    [a.meta[1] ? stripHtml(a.meta[1]) : undefined,
     b.meta[1] ? stripHtml(b.meta[1]) : undefined],
    [a.tags.length ? a.tags.join(" \u00b7 ") : undefined,
     b.tags.length ? b.tags.join(" \u00b7 ") : undefined],
    [a.authors ? stripHtml(a.authors) : undefined,
     b.authors ? stripHtml(b.authors) : undefined],
  ];
  return rows
    .filter((r): r is [string, string] => !!r[0] && !!r[1])
    .map(([x, y]) => ({ a: x, b: y, same: x === y }));
}

/* ELASTIC TURN-TAKING (swarm wave 6, 2026-12-22): @GrokSet's
   dampening finding — human turns shrink as the model takes
   over — as literal momentum on the conversation ring. The six
   identical packets and the 9s docking timer are deleted; two
   bodies remain, ice human travelling one way, azure model the
   other, colliding with real 1D elastic equations and
   restitution < 1. The model is heavier, so the human packet
   rebounds slower at every exchange and the ring drifts
   model-dominated. Energy enters only from a person (wave 9
   BACKCHANNEL below): the fake re-energizing drip is deleted,
   sign-preserving floors keep the quiet state alive, and a
   double-tap on open ocean is the visitor's backchannel —
   the human packet brightens and regains speed, the model
   yields a sliver. An untouched page slowly goes quiet;
   that calm is the finding. Drag
   friction couples globe yaw velocity into the human body — a
   deliberate flick brings the next collision sooner, naive
   spins just spin. Docking (the city burst) happens only when
   a collision lands near a front-facing city. No trails,
   squash, sound, labels or numbers: mass is never a readout.
   Reduced motion parks both bodies static. */
const TURN_HUMAN_MASS = 1;
const TURN_MODEL_MASS = 2.5;
const TURN_RESTITUTION = 0.55;
const TURN_SEP = 0.16;
const TURN_HUMAN_HOME = 0.0032;
const TURN_MODEL_HOME = 0.00224;
/* EXCHANGE PAYS THE FLUID (wave 104): reduced mass and the
   restitution loss of a home-speed exchange, both derived from
   the constants above — no new magic numbers. Home velocities
   are +TURN_HUMAN_HOME / -TURN_MODEL_HOME, so home relative
   speed is their sum; dKE_home = 0.5*mu*(1-e^2)*rel^2 is the
   splash amplitude's unit (first exchange pays ~1). */
const TURN_MU = TURN_HUMAN_MASS * TURN_MODEL_MASS /
  (TURN_HUMAN_MASS + TURN_MODEL_MASS);
const TURN_KE_HOME = 0.5 * TURN_MU *
  (1 - TURN_RESTITUTION * TURN_RESTITUTION) *
  (TURN_HUMAN_HOME + TURN_MODEL_HOME) *
  (TURN_HUMAN_HOME + TURN_MODEL_HOME);
/* BACKCHANNEL (swarm wave 9, 2026-12-22): ocean double-tap
   thresholds + boost math. Floors are clamps, not a drip —
   no term pulls velocity toward home. */
const TURN_HUMAN_FLOOR = 0.12, TURN_MODEL_FLOOR = 0.55;
const BACK_BOOST = 0.18, BACK_YIELD = 0.96;
const BACK_TAP_MS = 250, BACK_TAP_PX = 10, BACK_GAP_MS = 320;
const BACK_NEAR_PX = 48, BACK_CITY_PX = 24, BACK_RATE_MS = 900;

/* DITHER TIDE (swarm wave 10, 2026-12-22): the surface dots are
   his dither identity as planetary substance — square cells, not
   round soft dots (round = generic dotted-globe template), sized
   equal-area to the old circle. A fast drag shears the cells
   against the hand: derived from the existing drag velocity, no
   new state, weighted by facing so the centre lags and the limb
   stays near-anchored — the field stretches like a distribution
   being stirred, then settles to exactly zero. Density is the
   landAt field only: no wake behind the courier, no halo near
   cities, no count semantics, no copy. Body gradient and star
   dust stay; spikes, SINTER grain, cities and arcs untouched.
   Reduced motion: static square-cell planet, shear forced zero. */
const TIDE_SHEAR_X = 1000, TIDE_SHEAR_Y = 600;
const TIDE_CAP_R = 0.045, TIDE_CAP_MIN = 8, TIDE_CAP_MAX = 22;
function turnFloor(b: TurnBody, home: number, frac: number) {
  const floor = home * frac;
  if (Math.abs(b.vel) < floor) b.vel = (b.vel < 0 ? -1 : 1) * floor;
}
function backchannelBoost(h: TurnBody, m: TurnBody) {
  const sign = h.vel < 0 ? -1 : 1;
  h.vel = sign * Math.min(TURN_HUMAN_HOME,
    Math.abs(h.vel) + BACK_BOOST * TURN_HUMAN_HOME);
  m.vel *= BACK_YIELD;
  turnFloor(m, TURN_MODEL_HOME, TURN_MODEL_FLOOR);
}
interface TurnBody { ang: number; vel: number }
/* Returns the exchange's restitution loss dKE (wave 104), 0 when
   no collision. Pre-floor is the honesty point: rel is captured
   before the velocity rewrite and turnFloor re-injects energy
   as a clamp afterwards — only what restitution destroyed is
   paid to the fluid, never floor-injected energy. */
function turnStep(h: TurnBody, m: TurnBody, drive: number, k = 1): number {
  h.vel = clamp(h.vel + drive, -0.006, 0.006);
  m.vel = clamp(m.vel, -0.005, 0.005);
  turnFloor(h, TURN_HUMAN_HOME, TURN_HUMAN_FLOOR);
  turnFloor(m, TURN_MODEL_HOME, TURN_MODEL_FLOOR);
  h.ang += h.vel * k;
  m.ang += m.vel * k;
  let d = (h.ang - m.ang) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  if (Math.abs(d) >= TURN_SEP) return 0;
  const rel = h.vel - m.vel;
  if (d * rel >= 0) return 0; /* separating, not colliding */
  const e = TURN_RESTITUTION;
  const loss = 0.5 * TURN_MU * (1 - e * e) * rel * rel;
  const hv = (TURN_HUMAN_MASS * h.vel + TURN_MODEL_MASS * m.vel +
    TURN_MODEL_MASS * e * (m.vel - h.vel)) / (TURN_HUMAN_MASS + TURN_MODEL_MASS);
  const mv = (TURN_HUMAN_MASS * h.vel + TURN_MODEL_MASS * m.vel +
    TURN_HUMAN_MASS * e * (h.vel - m.vel)) / (TURN_HUMAN_MASS + TURN_MODEL_MASS);
  h.vel = hv;
  m.vel = mv;
  turnFloor(h, TURN_HUMAN_HOME, TURN_HUMAN_FLOOR);
  turnFloor(m, TURN_MODEL_HOME, TURN_MODEL_FLOOR);
  const push = (TURN_SEP - Math.abs(d)) / 2 * (d < 0 ? -1 : 1);
  h.ang += push;
  m.ang -= push;
  return loss;
}
/* Splash decay (wave 104): viscous tau 850ms, hard-gated to
   exact 0 below 0.004 so rest/between-payment frames carry
   uPay.z = 0 and are byte-identical. */
function payStrength(
  pay: { amp: number; at: number } | null, now: number): number {
  if (!pay) return 0;
  const str = pay.amp * Math.exp(-(now - pay.at) / 850);
  return str < 0.004 ? 0 : str;
}

/* QUERY THE PLANET (swarm wave 11, 2026-12-22): hold still on
   open ocean and the planet shows its distribution before you
   commit — hold-to-arm (450ms, <8px, >64px from every front
   pill, panel/menu/pin/compare closed), rotation locks, drag
   aims a query point, arcs to every front-hemisphere city carry
   alpha/width by sqrt(p/maxP) (display gamma, declared: linear
   alpha hides the tail; monotonic in p), release inside samples
   the softmax and opens, release outside the disc discards.
   This deletes SHAKE (wave 4) in the same commit: blind
   resampling that fought the spin drag and trained CORRECT on
   a city nobody chose. One sampler, verb count flat. Sampled
   opens never train — choice trains, sampling does not.
   Base logit = aggregated incoming CORRECT session weight,
   clamped to the single-weight range so aggregation cannot run
   away; no tier/now/plate term, no relation prior, no context
   pool (panel-open is fenced; front hemisphere only — spin
   first to reach the back). The -K*d term is a declared
   spatial prior (d = screen distance query->city / R): aiming
   is the query. No numbers, no readout, no copy. Keyboard: Q
   hold arms at disc centre, arrows aim, Q release commits.
   Reduced motion: fuse instant-full, static arcs/disc, 60ms
   flash, sample still opens. POWDERFALL dies with SHAKE — no
   agitation is re-hosted anywhere. */
/* CONDITION ON A PREFIX (swarm wave 63, 2026-12-25): typing
   letters on the hero conditions the planet on a prefix — the
   distribution narrows in place, the planet never moves (no
   centroid rotation: the g-pair's coherence is 0.135, its
   centre is empty ocean). Matched prefix letters fill loud-hi
   inside the existing pills, non-matches dim-soft; a far-side
   match (pill limb-faded below PREFIX_BEAD_Z) renders a loud-hi
   limb bead at its true bearing, crossfading with the pill, so
   the candidate set is always fully visible. Enter completes
   to the front-most match via select() (a sole far-side match
   still opens — descent rotates it home); Backspace repairs;
   Escape clears; a keystroke that would empty the set is
   refused with a 2px pill shake (reduced motion: dim pulse).
   No input box, no copy, no chrome; empty prefix = zero DOM
   change. Fences: form targets, modifiers, panel/menu/pin/
   compare/QUERY/insertion active, hero off-screen; while the
   prefix is non-empty b/p/+/- are literal chars, while empty
   they keep their verbs; q is always the QUERY verb (wave 107:
   no title contains q, the prefix becomes the prior).
   Matcher + audit in data.ts. */
const PREFIX_REFUSE_MS = 240, PREFIX_REFUSE_PX = 2;
const PREFIX_BEAD_Z = 0.37; /* pill readable above, bead below */
const prefixTitle = (title: string, prefix: string) => {
  const k = prefixFillLen(title, prefix);
  return k ? (
    <><span className="gn-fill">{title.slice(0, k)}</span>{title.slice(k)}</>
  ) : title;
};

const QUERY_ARM_MS = 450, QUERY_STILL_PX = 8, QUERY_PILL_FENCE_PX = 64;
const QUERY_DISCARD_R = 1.05, QUERY_AIM_CLAMP_R = 0.98;
const QUERY_K_DIST = 2.3, QUERY_TEMP = 0.85;
const QUERY_FLASH_MS = 300, QUERY_FLASH_REDUCED_MS = 60;
const QUERY_TOUCH_LIFT_PX = 56;
const QUERY_BASE_MIN = -0.9, QUERY_BASE_MAX = 1.2;
const QUERY_ARROW_PX = 26;
function queryBase(learn: LearnState, id: string): number {
  return clamp([...learn.weights.keys()]
    .filter((k) => k.endsWith(`>${id}`))
    .reduce((a, k) => a + weightOf(learn, k), 0),
    QUERY_BASE_MIN, QUERY_BASE_MAX);
}
interface QueryEntry { id: string; x: number; y: number; base: number }
/* PREFIX IS THE PRIOR (swarm wave 107): arming QUERY used to
   discard the typed prefix, so a unique typed match on the far
   side had p=0 exactly and an in-pool singleton far from the aim
   lost to a non-match next to it. The prefix is now latched as
   the prior at arm: its ids join the pool (front hemisphere
   union prior, deduped) and each prior id's base logit gains
   QUERY_K_DIST — exactly one full-disc distance term, outside
   queryBase's [-0.9,1.2] clamp, so a typed match at the limb
   ties a non-match at the aim and aim still breaks ties among
   matches. Far-side entries (z<=0.05, reachable only via the
   prior union) take the limb-bead position at their true
   bearing (wave 63 bead geometry) instead of a through-planet
   projection. One helper builds entries for draw and commit,
   so fan, fluid and sample read the same distribution (wave
   106 invariant). Empty prefix: prior null, bonus 0, entries
   byte-identical to before. Cancel restores the prefix;
   sampled opens still never train. */
function queryPoolEntries(
  pool: string[],
  prior: { prefix: string; ids: string[] } | null,
  learn: LearnState, cx: number, cy: number, R: number,
  project: (v: Vec) => Vec,
): QueryEntry[] {
  const priorIds = prior ? new Set(prior.ids) : null;
  return pool.map((id) => {
    const pr = project(NODE_VEC[id]);
    const base = queryBase(learn, id) +
      (priorIds?.has(id) ? QUERY_K_DIST : 0);
    if (pr.z > 0.05)
      return { id, x: cx + pr.x * R, y: cy - pr.y * R, base };
    const ul = Math.hypot(pr.x, pr.y);
    const ux = ul > 1e-4 ? pr.x / ul : 0;
    const uy = ul > 1e-4 ? -pr.y / ul : -1;
    return { id, x: cx + ux * R * 0.995, y: cy + uy * R * 0.995, base };
  });
}
/* THROW HOT (swarm wave 75): temp is the spin temperature latched
   at QUERY candidate creation — catch the planet mid-throw and the
   distribution samples hotter, T = QUERY_TEMP*(1+temp), up to 1.70
   fully hot. Cold (temp 0, incl. keyboard Q and reduced motion,
   where spinTemp never heats) is byte-identical to the shipped
   QUERY. The fan is the thermometer: no readout, tail arcs rise. */
function queryDistribution(
  pool: QueryEntry[], qx: number, qy: number, R: number, temp: number,
): { id: string; p: number }[] {
  const logits = pool.map((c) =>
    (c.base - QUERY_K_DIST * Math.hypot(c.x - qx, c.y - qy) / R) /
    (QUERY_TEMP * (1 + temp)));
  const peak = Math.max(...logits);
  const exps = logits.map((l) => Math.exp(l - peak));
  const total = exps.reduce((a, b) => a + b, 0);
  return pool.map((c, i) => ({ id: c.id, p: exps[i] / total }));
}
/* QUERY ENTROPY + FLASH COLLAPSES (swarm wave 106): armed/flash
   used to zero the ferro target, so the fluid decayed x0.945 a
   frame under the fan and the sqrt(p/maxP) arcs hid absolute
   confidence — a near-uniform fan and a certain one drew the
   same winner arc. Now the distribution's normalised entropy
   h = H(p)/ln(max(2,n)) shapes the magnet itself, energy-
   conservingly: ratio = QUERY_ENTROPY_F^(1-2h), width
   k = 2.6*ratio, target s0*ratio, so the Gaussian integral
   str*pi/k holds at s0*pi/2.6 — certain (h=0) is a tall narrow
   spike (ratio 1.5, k 3.9), uniform (h=1) a low wide swell
   (ratio 2/3, k 1.733), h=0.5 is today's field exactly. Flash
   collapses h to 0 (the sample is certain) and the loser arcs/
   dots fade x(1-prog) across the flash instead of holding full
   alpha to the panel. Pure: ps + flash in, {h,k,ratio} out. */
const QUERY_ENTROPY_F = 1.5;
function queryField(ps: number[], flash: boolean):
    { h: number; k: number; ratio: number } {
  const h = flash ? 0
    : -ps.reduce((a, p) => p > 0 ? a + p * Math.log(p) : a, 0) /
      Math.log(Math.max(2, ps.length));
  const ratio = Math.pow(QUERY_ENTROPY_F, 1 - 2 * h);
  return { h, k: 2.6 * ratio, ratio };
}

/* Dither-dot sphere surface: fibonacci distribution, his dot identity
   wrapped on the globe. A deterministic pseudo-continent field makes
   some regions dense/dark like landmass and others sparse like ocean,
   so the sphere reads as a crafted object rather than a uniform
   wireframe ball. */
/* PROCEDURAL NOISE (reel 24 #1, 2026-12-22): the continent field is
   true value-noise fbm — a hashed integer lattice in 3D, smoothstep
   trilinear interpolation, 4 octaves — replacing the old sum of
   spherical sines, whose periodicity showed as repeating coastline
   rhythms around the limb. Sampled on the unit sphere, so the field
   is seamless everywhere (no seam, no pole pinch). Deterministic:
   same seed, same planet, every visit. Gain/bias are tuned so the
   land fraction above the 0.52 coast threshold matches the sine
   field it replaces (~0.33 of dots; home hemisphere ~0.30), keeping
   coast/contour/interior thresholds downstream unchanged. Noise
   modulates alpha/radius only — no new hues. Everything is
   precomputed per dot at module init; zero per-frame cost. */
const NOISE_SEED = 24, NOISE_OCTAVES = 4;
const noiseHash = (ix: number, iy: number, iz: number, seed: number) => {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263)
    ^ Math.imul(iz, 1274126177) ^ Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const valueNoise = (x: number, y: number, z: number, seed: number) => {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx0 = x - ix, fy0 = y - iy, fz0 = z - iz;
  const fx = fx0 * fx0 * (3 - 2 * fx0);
  const fy = fy0 * fy0 * (3 - 2 * fy0);
  const fz = fz0 * fz0 * (3 - 2 * fz0);
  let v = 0;
  for (let dx = 0; dx < 2; dx++)
    for (let dy = 0; dy < 2; dy++)
      for (let dz = 0; dz < 2; dz++)
        v += (dx ? fx : 1 - fx) * (dy ? fy : 1 - fy) * (dz ? fz : 1 - fz)
          * noiseHash(ix + dx, iy + dy, iz + dz, seed);
  return v;
};
const noiseFbm = (x: number, y: number, z: number) => {
  let amp = 0.5, freq = 1.9, sum = 0, norm = 0;
  for (let o = 0; o < NOISE_OCTAVES; o++) {
    sum += amp * valueNoise(x * freq, y * freq, z * freq, NOISE_SEED + o * 101);
    norm += amp; amp *= 0.5; freq *= 2.03;
  }
  return sum / norm;
};
const landAt = (x: number, y: number, z: number) =>
  clamp((noiseFbm(x, y, z) - 0.5) * 3.4 + 0.33, 0, 1);
/* NORMAL MAPPING (reel 24 #2, 2026-12-22): the continent field is
   also a height field, so each dot gets a true surface normal —
   finite differences of noiseFbm (the unclamped height behind
   landAt; the clamp would flatten every plateau and basin) along
   the sphere tangent plane (east/north basis, eps 0.035 rad),
   normal = normalize(p - NORMAL_STRENGTH * grad). Precomputed at
   module init beside the other per-dot fields; the draw loop only
   rotates the stored normal (same yaw/pitch as the dot) and dots
   it with one fixed view-space light, upper-left-front — the same
   light the night terminator and city windows already assume.
   Only the RELIEF term modulates alpha: (N·L - p·L), the deviation
   from smooth-sphere lighting, so the hemisphere's existing
   facing/limb/night falloff is untouched and only slopes facing
   the light ink up while lee slopes fall off. Land-gated
   (gate ramps in over land 0.42..0.60): ocean keeps its wave-12
   micro-noise and swell, because lit relief on open water read as
   terrain where the chart says sea. Alpha only — no new hues,
   the dot keeps its existing palette colour. */
const LIGHT_DIR = { x: -0.451, y: 0.621, z: 0.641 };
const NORMAL_EPS = 0.035, NORMAL_STRENGTH = 0.65, NORMAL_ALPHA = 0.85;
/* ROUGHNESS MAP (reel 24 #3, 2026-12-22): every dot also carries
   a roughness derived from the fields already precomputed —
   open ocean is smooth (rough ~0.10, micro-noise wobble), land
   is rough (~0.88, high ground rougher still), and the coast
   ramps between them on a smoothstep over land 0.38..0.54 so
   the shoreline is a wet-to-dry gradient, never a step. Smooth
   water earns the one specular term this chart was missing: a
   sun-glint where the dot's wave-13 surface normal aligns with
   HALF_DIR, the half-vector between LIGHT_DIR and the view
   direction (0,0,1) — Blinn-Phong, exponent tightening as
   roughness falls (6 rough .. GLINT_POW smooth) and strength
   falling as (1-rough)^3, so rough land gets no glint at all
   and keeps wave-13 diffuse relief unchanged. The stored
   normal (not the smooth position normal) is what makes the
   glint sparkle dot-to-dot instead of printing as one soft
   blob, and because normals rotate with the globe the glint
   path travels across the water as it turns. Alpha plus a
   slight cell-size lift (ocean cells are ~1px; alpha alone
   printed as dust, not glitter), the
   dot keeps its existing palette colour; roughness is
   precomputed at init, per-frame cost is one dot product
   against the already-rotated normal. */
const GLINT_POW = 32, GLINT_ALPHA = 1;
const HALF_DIR = (() => {
  const hx = LIGHT_DIR.x, hy = LIGHT_DIR.y, hz = LIGHT_DIR.z + 1;
  const hl = Math.hypot(hx, hy, hz) || 1;
  return { x: hx / hl, y: hy / hl, z: hz / hl };
})();
/* AMBIENT OCCLUSION (reel 24 #4, 2026-12-22): relief (#2) knows
   which way a slope faces, but not whether the ground around it
   walls it in — a valley floor and an open plain at the same
   height inked identically, so inlets and basins read flat.
   Each dot now carries an occlusion term from the height
   field's concavity: noiseFbm sampled on a 6-tap ring
   (AO_RADIUS 0.09 rad, tangent plane) around the dot;
   ao = sqrt(clamp((ringAvg - h) * AO_K, 0, 1)) — ground lower
   than its surroundings is occluded, ridges and peaks (ring
   below them) stay fully open, and the sqrt spreads the mid
   values so shading grades instead of pooling only in the
   deepest notches. Land/coast-gated in the draw loop (gate
   ramps in over land 0.34..0.54, a touch wider than relief so
   coastal notches shade): open ocean keeps its micro-noise
   and glint untouched, because occluded sea reads as depth
   the chart never surveyed. Alpha only — a *= 1 - AO_ALPHA *
   gate * ao, applied after relief and before the glint (the
   specular sky reflection is not what the terrain walls in);
   the dot keeps its existing palette colour. Precomputed at
   module init beside land/micro/normal/rough; zero per-frame
   field sampling. */
const AO_RADIUS = 0.09, AO_K = 10, AO_ALPHA = 0.75;
/* SOFT DIRECTIONAL SHADOWS (reel 24 #5, 2026-12-23): four
   shadow fakes disagreed with LIGHT_DIR — a centred ground
   ellipse, a plaza disc offset (0.3, 0.26) (ratio 0.87), one
   hard tower quad, and packet shadowBlur straight down. One
   sun now: SUN_SHADOW is the screen-space shadow direction
   derived from LIGHT_DIR, (-L.x, +L.y) normalized = (0.588,
   0.810), ratio 1.38, and every cast shadow is k * SUN_SHADOW.
   Softness is penumbra, not blur: tower shadows draw as three
   taps (offsets wall*1.25/1.55/1.9, scales 1/1.07/1.16,
   alphas 0.20/0.11/0.05) widening with distance from the
   caster. Every surface cast shadow is gated by incident
   light via incidentOf (cities and, since wave 146, the
   courier — his shadow printed full 0.32 on the night side
   where the city law says mean 0.51 and a tenth of the disc
   none; exempt: planet ground shadow on paper, orbit packet,
   dome contact occlusion),
   clamp(cp.z*1.4) * clamp(0.25 + cp·L), so shadows die at
   the terminator instead of printing on the night side, and
   the penumbra spread widens x(1 + 0.6*(1-incident)) as the
   light dies. Dots self-shadow by threshold, not another
   linear term: relief below -0.18 (slope turned fully from
   the sun) sinks by SHADOW_ALPHA * smoothstep widened by
   roughness, with the combined relief/AO/self-shadow
   multiplier floored at 0.45 so the SE quadrant cannot
   compound to black. Existing palette colours only. */
const SUN_SHADOW = (() => {
  const sx = -LIGHT_DIR.x, sy = LIGHT_DIR.y;
  const sl = Math.hypot(sx, sy) || 1;
  return { x: sx / sl, y: sy / sl };
})();
const SHADOW_ALPHA = 0.5;
const incidentOf = (v: Vec) => clamp(v.z * 1.4, 0, 1) *
  clamp(0.25 + v.x * LIGHT_DIR.x + v.y * LIGHT_DIR.y
    + v.z * LIGHT_DIR.z, 0, 1);
/* SUBSURFACE SCATTERING (reel 24 #6, 2026-12-23): the
   terminator was a screen-space gradient — drag the globe
   and the night stayed glued to the screen while relief,
   glint and shadows (correctly) travelled with the light.
   The transition is computed now: each dot carries a
   thickness weight sssW precomputed at init from fields
   already stored — coastlines and shallow swell water are
   thin and scatter, continent interiors are opaque —
   jittered so the band edge dithers instead of contouring.
   In the draw loop the rotated normal dots LIGHT_DIR and a
   rational wrap band 1/(1+t*t), t=(ndl+0.15)/0.30, peaks
   just PAST the terminator (ndl=-0.15: direct light gone,
   transmitted glow remains — that lag is the SSS
   signature). Alpha plus slight cell swell, dot keeps its
   existing azure/ice colour (no warm skin-tone scatter);
   limbGate keeps the limb contribution <= ~0.10 alpha so
   fresnel (#9) still has headroom. The painted terminator
   gradient is demoted (stops .16->.09, .46->.32): the
   computed band carries the transition, the gradient only
   seats the deep night until #9/#10 retire it. Voice
   translucency: the ice human packet fill drops to .80,
   the azure model packet stays .92 opaque — material
   restates the voice encoding. Zero per-frame sampling. */
const SSS_ALPHA = 0.16, SSS_PEAK = -0.15, SSS_WIDTH = 0.3;
/* FRESNEL RIM LIGHT (reel 24 #9, 2026-12-23): the bright limb
   was painted — a screen-fixed arc stroke (angles PI*.95 to
   PI*1.65, alpha .85) plus a radial specular pool glued to
   the upper-left, identical whatever material rotated under
   them. Grazing reflection is computed now, per dot, Schlick:
   F = (1 - N·V)^pow on the ROTATED surface normal (nz2), so
   relief breaks the rim dot-to-dot instead of printing one
   smooth ring. Roughness (#3) sets the exponent and strength:
   smooth ocean throws a tight bright rim (pow ~6.5, full
   strength), rough land a broad faint one (pow ~3.2, half) —
   the coast reads in the rim as it rotates past. Incident
   gate from N·L: the lit limb carries the rim, the night
   limb keeps only a 0.15 floor (atmosphere scatter, never a
   uniform halo — unslop's generic glow stays banned). The
   painted arc is deleted and the spec pool demoted .3->.16;
   alpha + slight cell swell, dot keeps its palette colour.
   SSS (#6) capped its limb contribution for this headroom. */
const FRESNEL_ALPHA = 0.5;
/* THE FAR SIDE IS INSIDE THE GLASS (swarm wave 67, 2026-12-25):
   the planet is a solid glass marble, so far-side cities are not
   culled to ghost dots — they refract through the sphere as
   inverted miniature skylines (the real wave-49 tower heights,
   compressed toward the centre, towers hanging inward the way a
   ball lens inverts its image). At home Orchestrade (NOW) sits
   on the far side and was invisible at rest; as an inclusion the
   current role glows inside the glass even rotated away. Alpha
   stays under the SSS cap so inclusions never compete with the
   surface cities, pills, or name. */
const INCL_K = 0.55; /* ball-lens compression toward centre */
const INCL_ALPHA = 0.16; /* ceiling, under SSS_ALPHA */
/* CRITICAL ANGLE (swarm wave 74, 2026-12-25): the pill face was
   the hero's one material lie — a fixed .82-.86 slab at disc
   centre fading to a clickable-but-illegible ghost at the limb
   (element op .35 = title ~2.9:1 dark grounds, 2.07 bright limb),
   while the disc's own fresnel silvers at grazing incidence.
   Invert both channels so they agree: face alpha rises toward
   the limb (centre .66 clear glass, clickable limb z.31 -> .80;
   ^2 stylisation — true Schlick ^5 moves .04->.19, invisible),
   and element opacity snaps over the clickable threshold to a
   .70 floor (title 4.50:1 on the bright limb at face .80),
   smoothed over op .25-.45 so rotation silvers instead of
   popping. Dim hierarchy compresses, order preserved; pointer
   threshold stays on the original op (dimmed bystanders are
   deliberately clickable). Meta sheds below scale .85 in the
   placement loop — 7.7px type no floor can save. */
const PILL_FACE_FLOOR = 0.66;
const PILL_FACE_SPAN = 0.30;
const PILL_OP_FLOOR = 0.70;
/* ROOTS OF THE THREAD (swarm wave 74, 2026-12-25): join depth
   (wave 66, Index dots) becomes depth inside the glass marble
   (wave 67). Each real city grows a dither-beaded root from its
   plaza toward the core, length = how many voices were already
   speaking when it joined — Discord (depth 0, first voice) is
   rootless on the surface, the depth-1 founding layer hairline,
   Vitae (7) past halfway in. Bimodal by data: nobody joined at
   depth 3-4, so the interior reads as two strata, not a gradient;
   depth is concurrency-at-arrival, not the calendar (GenPlay
   joined after SkillOptimizer, roots deeper). Toolbox/Say hello
   have no JOIN_DEPTH entry — invented spans, no join claim, no
   root. Drawn with the inclusions before graticule/dots, alpha
   under the inclusion cap; far roots compress by INCL_K with
   their cities. Pure function of rotation — reduced motion
   static by construction. */
const ROOT_MAX_DEPTH_FRAC = 0.62;
const ROOT_ALPHA = 0.14; /* under INCL_ALPHA */
const ROOT_BEADS = 14;
/* PLANAR REFLECTION (reel 24 #7, 2026-12-23): the last painted
   light on the disc was the radial specular pool glued to the
   upper-left — a screen-space blob whatever water rotated under
   it. Smooth water mirrors the environment now: reflect the view
   about the rotated normal, R = 2(N·V)N - V, and sample the
   backdrop field by R.y — midnight ground below, azure sky
   mid, and the ice name band high (gaussian at R.y 0.66, where
   BERAT ERCEVIK sits behind the planet), so upper ocean streaks
   with the reflected name and lower ocean mirrors dark ground.
   Roughness (#3) gates it (smooth^2: rough land reflects
   nothing, wet coast a little), grazing strengthens it the way
   real water mirrors at shallow angles, and the perturbed
   normals break the mirror dot-to-dot so it shimmers as the
   globe turns instead of printing as one gradient. Colour
   blends toward the sampled environment; alpha only rises
   where the reflected sky is bright. Spec pool deleted. */
const REFL_ALPHA = 0.62;
/* WATER CAUSTICS (reel 24 #8, 2026-12-23; EVIDENCE SHALLOWS
   swarm wave 77, 2026-12-25): ocean micro-noise alpha shimmer
   was static per-dot noise pretending water moves light — it
   never moved, knew no coast, shone on the night side.
   Deleted; micro keeps its radius/roughness jobs. Caustics
   are computed: sunlight focused on a shallow bed. The bed
   used to be the land shelf — a noise contour, geography
   claiming the light. The shallows are the evidence now:
   the weight rises in a corridor along each of the 8
   EVIDENCE_ARCS (wave 64), gaussian in plane distance to
   the segment (sigma 0.05 rad, segment-clamped so corridors
   end at their cities), scaled by shared/8 so the strongest
   talk route carries the brightest water. Floor 0.30 keeps
   deep water alive (floor 0.10 read as caustics deleted,
   audited wave 77); W_MAX clamps the peak to the old shelf
   ceiling — the corridor form unclamped peaks at 0.981 vs
   the shelf's 0.603, and the alpha ceiling does not move
   for a material change. Exactly zero on land. Degree-0
   islands (retention/discord/trustd) sit in dimmer water:
   honest, their talk routes carry no shallows. Two counter-
   drifting filament fields (smooth-noise phases precomputed
   per dot, sphere-anchored so webs rotate with the planet)
   multiply through a sharp LUT: bright only where both
   focus — the filament product is what breaks the corridor
   into glitter instead of a halo bed. Incident-gated like
   the #5 shadows (no sun, no caustics; 0.15 floor whispers
   at the terminator where #6's SSS band sits). Alpha +
   slight cell swell, existing palette colour, after
   reflection and before glint in the ocean alpha stack,
   ACES shoulder (#12) after all adds. Reduced motion:
   fixed phase, static web. Init-only cost, zero per-frame. */
const CAUSTIC_ALPHA = 0.12;
const CAUSTIC_SIGMA = 0.05;
const CAUSTIC_FLOOR = 0.30;
const CAUSTIC_W_MAX = 0.60;
/* Corridor frames precomputed once: u = endpoint A, v = the
   in-plane tangent toward B, n = plane normal. Per dot the
   arc angle theta = atan2(p.v, p.u) decides segment vs
   endpoint distance. */
const CAUSTIC_ARCS = ARCS.map(({ a, b, shared }) => {
  const A = NODE_VEC[a], B = NODE_VEC[b];
  const cosAB = clamp(A.x * B.x + A.y * B.y + A.z * B.z, -1, 1);
  let vx = B.x - cosAB * A.x, vy = B.y - cosAB * A.y, vz = B.z - cosAB * A.z;
  const vl = Math.hypot(vx, vy, vz) || 1;
  vx /= vl; vy /= vl; vz /= vl;
  return {
    ax: A.x, ay: A.y, az: A.z, bx: B.x, by: B.y, bz: B.z,
    vx, vy, vz,
    nx: A.y * vz - A.z * vy, ny: A.z * vx - A.x * vz,
    nz: A.x * vy - A.y * vx,
    ang: Math.acos(cosAB), w: shared / 8,
  };
});
const causticCorridor = (x: number, y: number, z: number) => {
  let best = 0;
  for (const c of CAUSTIC_ARCS) {
    const theta = Math.atan2(x * c.vx + y * c.vy + z * c.vz,
      x * c.ax + y * c.ay + z * c.az);
    const d = theta >= 0 && theta <= c.ang
      ? Math.asin(clamp(Math.abs(x * c.nx + y * c.ny + z * c.nz), 0, 1))
      : Math.min(
          Math.acos(clamp(x * c.ax + y * c.ay + z * c.az, -1, 1)),
          Math.acos(clamp(x * c.bx + y * c.by + z * c.bz, -1, 1)));
    const w = Math.exp(-Math.pow(d / CAUSTIC_SIGMA, 2)) * c.w;
    if (w > best) best = w;
  }
  return best;
};
const CAUST_LUT = Array.from({ length: 256 }, (_, i) =>
  Math.pow(0.5 + 0.5 * Math.sin((2 * Math.PI * i) / 256), 6));
/* VOLUMETRIC FOG (reel 24 #10, 2026-12-23): fog is a path
   integral, and on a sphere the path is analytic — a view ray
   through a thin atmosphere lengthens as airmass 1/p.z, so the
   centre disc looks through almost no air and the limb through
   ~6x the column. That geometry retires the last two painted
   gradients: the screen-space terminator gradient is demoted
   .09/.32 -> .06/.20 (deleting it brightened the night limb
   +8.6% in A/B — per-dot fog cannot seat inter-cell gaps) and
   limbShade is
   demoted to seating only the gaps between dots. Density
   reuses d.micro — caustics (#8) freed it from alpha shimmer —
   so the haze is dithered weather anchored to the sphere,
   never a smooth airbrush ring or the banned atmosphere halo:
   f is ~0 at centre, the night limb only extinguishes toward
   midnight (no in-scatter glow), the lit limb hazes ice-azure.
   In-scatter colour mixes midnight -> azure -> ice by column
   illumination p.L (palette only, g>r throughout). Applied
   last in the surface stack, after the ACES shoulder (#12), before
   ferrofluid/SINTER so interaction burns through its own
   weather; cities/pills/arcs/packets sit above the atmosphere
   unfogged. #11 bloom must threshold post-fog luminance and
   #12 ACES inherits the tamed peak. Radius untouched — a
   third cell swell would read as blur. */
const FOG_TAU = 0.055;
/* EMISSIVE BLOOM (reel 24 #11, 2026-12-23): Canvas2D has no HDR
   buffer, so thresholding the finished frame would bloom the ice
   name and panel text. Instead the true emitters register
   themselves each frame — city beacons, pulse heads, packet
   heads, satellite beacon, focus marker — into a quarter-res
   buffer, composited back additively ('lighter') in two octaves
   (1/4 then 1/8 downscale-upscale is the blur; no shadowBlur).
   That retires every hand-painted glow fake: the pulse halo disc
   and both beacon halo discs are deleted, their light now comes
   from the registry. Emitters only, never limb dots — fresnel
   (#9)/reflection (#7)/caustics (#8) already brighten the limb,
   and bloom on top would blow it to white and kill the name
   band. Back-side packets/satellite never register, so nothing
   bleeds through the planet. Azure/ice only (g>r); total added
   luminance capped by BLOOM_ALPHA. #12 ACES inherits the peak. */
const BLOOM_ALPHA = 0.5;
let bloomBuf: HTMLCanvasElement | null = null;
let bloomBuf2: HTMLCanvasElement | null = null;
/* ACES TONE MAPPING (reel 24 #12, 2026-12-23): the last term,
   and the one every earlier term was hand-rolling around — the
   hard a<=0.95 cap after the alpha stack clipped glint +
   fresnel + caustics + reflection peaks to one flat value, so
   the brightest dots on the planet all read identical. ACES
   (Narkowicz fitted curve) is the display transform now: the
   accumulated surface light a is treated as HDR, decoded to
   linear (a^2.2), exposed once (ACES_EXPOSURE is the only
   knob), run through the fitted curve, and re-encoded — a
   256-entry LUT over a in [0,2], zero per-frame curve math.
   Shape at exposure 0.9: toe deepens the night side
   (0.10 -> 0.056, 0.20 -> 0.152), mids hold (0.35 -> 0.362),
   highlights roll off on a shoulder instead of clipping
   (0.95 -> 0.879, 1.40 -> 0.957, asymptote ~0.99) — peaks
   keep their ordering, nothing saturates flat. Applied to
   light (alpha), never to authored colour: per-channel ACES
   on the sRGB palette greys ice (203,234,251 -> 192,200,204)
   and drags azure 212deg -> 199deg, measured before building;
   tonemapping the light term keeps every hue exactly where
   the palette law put it (g>r untouched, DOM tokens and the
   backdrop name untonemapped, glass seam unchanged). Fog
   (#10) still composites after, in display space, as
   atmosphere in front of the tonemapped surface; bloom (#11)
   still adds after, its cores now rolling off against a
   shouldered surface instead of a clipped one. The hard cap
   is deleted — future slices tune exposure only, never
   per-effect demotions. */
const ACES_EXPOSURE = 0.9;
const ACES_LUT = Array.from({ length: 256 }, (_, i) => {
  const x = Math.pow((i / 255) * 2, 2.2) * ACES_EXPOSURE;
  const y = clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0, 1);
  return Math.pow(y, 1 / 2.2);
});
const acesTone = (a: number) =>
  a <= 0 ? 0 : ACES_LUT[Math.min(255, Math.round((a / 2) * 255))];
/* THE MODEL NEVER SLEEPS (swarm wave 33, 2026-12-23): city
   windows flickered on a seeded clock that knew nothing about
   the planet — a city deep on the night side burned the same
   ice as one at noon, and the beacon blinked on its own timer
   whatever the terminator was doing. Every city keeps local
   time now: solar = rotated city vector . LIGHT_DIR, the same
   sun relief/glint/shadows/SSS already obey. Each existing
   window cell carries a fixed voice (deterministic hash, half
   ice human / half azure loud-hi model — no invented per-entry
   proportions) and a threshold from its existing window hash;
   lit iff threshold < occupancy(voice). Human occupancy rises
   across dawn (solar -0.55..-0.05), dips at noon (people out),
   and falls to zero at night, so ice windows extinguish in
   seeded order as a city crosses the terminator; model
   occupancy is constant MODEL_OCC, so the azure windows burn
   through the night — the conversation his research studies,
   still running while the humans sleep. The beacon's blink
   timer is deleted: its intensity is a gaussian on solar,
   peaking at the terminator and quiet at noon/midnight, still
   registering in the bloom buffer. Reduced motion needs no
   special case: the frozen rotation gives a static solar and
   the windows simply reflect that phase. Index skylines
   unchanged; no new chrome, copy, hues, or deps. */
const MODEL_OCC = 0.85;
const SOLAR_DAWN_LO = -0.55, SOLAR_DAWN_HI = -0.05;
const SOLAR_NOON_LO = 0.75, SOLAR_NOON_HI = 1.0, SOLAR_NOON_DIP = 0.35;
const SOLAR_BEACON_W = 0.18;
const sstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const humanOcc = (solar: number) =>
  sstep(SOLAR_DAWN_LO, SOLAR_DAWN_HI, solar) *
  (1 - SOLAR_NOON_DIP * sstep(SOLAR_NOON_LO, SOLAR_NOON_HI, solar));
const beaconI = (solar: number) =>
  Math.exp(-((solar / SOLAR_BEACON_W) ** 2));
/* THE LAMPS KEEP LOCAL TIME (swarm wave 144, check #321):
   street lamps burned at full alpha at noon and in ruins while
   windows/beacons obeyed solar+life. Night mirror of the occM
   life form over the same dawn band: live night = 1 exact
   (byte-identical), live noon = 0.35 floor so the lit-side
   street plan still reads. Multiplied OUTSIDE the Nolli min at
   both lamp sites, or descent would resurrect noon lamps. */
const lampK = (solar: number, life: number) =>
  (0.35 + 0.65 * (1 - sstep(SOLAR_DAWN_LO, SOLAR_DAWN_HI, solar))) *
  (0.35 + 0.65 * life);
/* one window cell: voice from a deterministic hash of the cell
   (fixed 50/50 ice human / azure model), threshold is the
   cell's existing window hash. Returns 0 unlit, 1 human, 2 model. */
const windowVoice = (hsh: number, seed: number, r: number, c: number,
  occH: number, occM: number) => {
  const v = (hsh * 7.31 + seed * 0.137 + r * 0.6180339887
    + c * 0.3819660113) % 1;
  return v < 0.5 ? (hsh < occH ? 1 : 0) : (hsh < occM ? 2 : 0);
};
/* POPULATION: ONE, SOMETIMES FOUR (swarm wave 38, 2026-12-23):
   every city stood at full height forever, as if all 14 entries
   were concurrent — the work entries never were (never more than four at once).
   The planet keeps calendar time under the visitor's wheel
   (CRANK THE YEARS, wave 58 — the wave-38 75s auto loop is deleted). Each city's life is
   derived only from its real span in data.ts: before founding
   it is a low foundation (life POP_FOUND), it grows across its
   span to full height, and after its end it settles to a ruin
   (POP_RUIN) over half a year — shorter, human windows out,
   model windows dimmed but burning (the archive still answers).
   Papers run to the present (published work stays inhabited),
   contact/skills never ruin. Labels/pills/Index never move:
   navigation and the calm hero are date-invariant; only tower
   height, window occupancy and beacon keep the calendar.
   Courier + NOW badge kept until the calendar proves itself.
   Reduced motion freezes at the present (Dec 2026, all founded). */
const POP_T0 = 2024.58, POP_T1 = AUTHORED_PRESENT; /* authored floor; live present may run past it (wave 94) */
const POP_FOUND = 0.35, POP_RUIN = 0.62;
/* CRANK THE YEARS (swarm wave 58, 2026-12-24): the 75s auto
   time-lapse and wheel-zoom both die. The wheel is a calendar:
   wheel-up rewinds the cursor from the present, wheel-down
   cranks forward and at the present releases to page scroll
   (mistake #33's escape, now the default state). Cities ignite
   and extinguish on their real spans (popLife), each crossing
   plucks at the city's mass pitch, and 4s idle eases the
   cursor home so the calm hero rests at the present exactly.
   Ctrl-wheel keeps pinch-zoom intent. Audit: max 5 of 14
   ignitions in any 0.25yr window — a crank, not a light switch. */
const CRANK_RATE = 0.0012; /* years per wheel px */
const CRANK_IDLE_MS = 4000;
/* TWO-FINGER CRANK (wave 76): touch had no calendar verb —
   pinch zoomed, one finger spun, the years were wheel-only.
   Two fingers sliding sideways crank: mode latches after
   12px (distance-dominant = pinch, centroid-x-dominant =
   crank, zoom frozen while cranking). Centroid-x only,
   never y: vertical two-finger travel belongs to pan-y
   page scroll. [ ] step the same cursor for keyboards. */
const CRANK_TOUCH_RATE = 0.0036; /* years per centroid-x px */
const CRANK_LATCH_PX = 12;
const CRANK_KEY_STEP = 0.12; /* years per [ ] press */
const popLife = (span: [number, number], year: number) => {
  if (year < span[0]) return POP_FOUND;
  if (year <= span[1])
    return POP_FOUND + (1 - POP_FOUND) *
      sstep(span[0], Math.min(span[1], span[0] + 0.6), year);
  return 1 - (1 - POP_RUIN) * sstep(span[1], span[1] + 0.5, year);
};
/* CRANK PROSODY (swarm wave 84): every crank crossing sounded
   identical — founding, ending and both rewind reversals at
   mass pitch, the record read aloud with no intonation, every
   turn-final flat. The edge kind + direction is real data the
   crank threw away. The tone now glides from today's exact
   onset pitch by pluckHz's own tension law sqrt(1+x) over the
   popLife levels crossed: founding POP_FOUND->1 rises x1.217
   (+3.40 st, continuation rise), ending 1->POP_RUIN falls
   x0.900 (-1.82 st, final fall), reversals invert. No tuned
   constants — POP_* levels, the tension law, ECHO_STEP_MS
   glide. Sentinel POP_T1 ends and the invented skills/contact
   spans never sound: returning to the present used to fire 7
   tones for endings that never happened. */
const crankContour = (from: number, to: number) =>
  Math.sqrt((1 + to) / (1 + from));
interface Dot extends Vec { land: number; jitter: number; swell: number; coast: number; contour: number; micro: number; nx: number; ny: number; nz: number; rough: number; ao: number; sssW: number; caustW: number; caustP1: number; caustP2: number; owner: number; margin: number; iso: number; isoRim: number; isle: number; isleOwner: number }
const DOTS: Dot[] = (() => {
  const N = 5400, out: Dot[] = [], ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const t = ga * i;
    const x = Math.cos(t) * r, z = Math.sin(t) * r;
    const land = landAt(x, y, z);
    const jitter = ((Math.sin(i * 127.1) * 43758.5453) % 1 + 1) % 1;
    /* ocean swell: curved latitude bands (phase warped by longitude)
       so the open ocean carries flowing contour crests instead of a
       uniform halftone grid; coast: a gaussian ridge on the land
       threshold so continents get an inked shoreline */
    const lon = Math.atan2(z, x), lat = Math.asin(clamp(y, -1, 1));
    const swell = Math.pow(0.5 + 0.5 * Math.sin(lat * 9.5 + 2.1 * Math.sin(lon * 2.5 + lat * 3.5)), 4);
    const coast = Math.exp(-Math.pow((land - 0.52) / 0.085, 2));
    /* engraved contour bands inside the landmass: gaussian ridges on
       three elevation thresholds, so a continent reads as surveyed
       terrain with height lines instead of one flat halftone stain */
    const contour = Math.max(
      Math.exp(-Math.pow((land - 0.64) / 0.028, 2)),
      Math.exp(-Math.pow((land - 0.76) / 0.028, 2)),
      Math.exp(-Math.pow((land - 0.88) / 0.028, 2)),
    );
    /* ocean micro-noise: a fine value-noise term (same lattice,
       ~7x the continent base frequency) precomputed per dot; it
       modulates ocean radius and roughness so the open water
       breaks its halftone regularity at descent zoom instead of
       printing as a uniform screen (alpha job deleted by #8) */
    const micro = valueNoise(x * 13.7, y * 13.7, z * 13.7, NOISE_SEED + 777);
    /* surface normal from the height gradient (reel 24 #2):
       east = up x p, north = p x east; height sampled on the
       unit sphere at p +/- eps along each tangent */
    let ex = z, ez = -x;
    const el = Math.hypot(ex, ez) || 1;
    ex /= el; ez /= el;
    const nnx = y * ez, nny = z * ex - x * ez, nnz = -y * ex;
    const hAt = (dx: number, dy: number, dz: number) => {
      const vx = x + dx, vy = y + dy, vz = z + dz;
      const vl = Math.hypot(vx, vy, vz) || 1;
      return noiseFbm(vx / vl, vy / vl, vz / vl);
    };
    const ge = (hAt(NORMAL_EPS * ex, 0, NORMAL_EPS * ez)
      - hAt(-NORMAL_EPS * ex, 0, -NORMAL_EPS * ez)) / (2 * NORMAL_EPS);
    const gn = (hAt(NORMAL_EPS * nnx, NORMAL_EPS * nny, NORMAL_EPS * nnz)
      - hAt(-NORMAL_EPS * nnx, -NORMAL_EPS * nny, -NORMAL_EPS * nnz)) / (2 * NORMAL_EPS);
    let nx = x - NORMAL_STRENGTH * (ge * ex + gn * nnx);
    let ny = y - NORMAL_STRENGTH * (gn * nny);
    let nz = z - NORMAL_STRENGTH * (ge * ez + gn * nnz);
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    /* roughness (reel 24 #3): smoothstep coast ramp, high
       ground rougher, micro-noise wobble so neither sea nor
       land is one flat material value */
    const coastT = clamp((land - 0.38) / 0.16, 0, 1);
    const coastS = coastT * coastT * (3 - 2 * coastT);
    const rough = clamp(0.1 + 0.78 * coastS
      + 0.08 * clamp((land - 0.6) / 0.4, 0, 1) * coastS
      + (micro - 0.5) * 0.07, 0.05, 0.98);
    /* ambient occlusion (reel 24 #4): 6-tap ring of height
       samples in the tangent plane vs the dot's own height —
       concavity occludes, convexity stays open */
    const hC = noiseFbm(x, y, z);
    let ring = 0;
    for (let k = 0; k < 6; k++) {
      const ca = Math.cos(k * Math.PI / 3) * AO_RADIUS;
      const sa = Math.sin(k * Math.PI / 3) * AO_RADIUS;
      ring += hAt(ca * ex + sa * nnx, sa * nny, ca * ez + sa * nnz);
    }
    const ao = Math.sqrt(clamp((ring / 6 - hC) * AO_K, 0, 1));
    /* subsurface thickness (reel 24 #6): thin places scatter
       at the terminator — coast first, then shallow ocean
       (micro-wobbled) and swell crests; deep interiors ~0.
       Jittered so the glow band edge is dither, not contour */
    const oceanFi = clamp((0.55 - land) / 0.35, 0, 1);
    const sssW = clamp(0.85 * coast
      + 0.45 * oceanFi * (0.4 + 0.6 * micro)
      + 0.3 * (1 - land) * swell, 0, 1) * (0.8 + 0.4 * jitter);
    /* caustics (reel 24 #8, wave 77 shallows): evidence-
       corridor weight + two smooth-noise phases (neighbours
       share phase, so filaments form instead of sparkle),
       all precomputed at init */
    const corridor = causticCorridor(x, y, z);
    const caustW = Math.min(CAUSTIC_W_MAX,
      oceanFi * (CAUSTIC_FLOOR + (1 - CAUSTIC_FLOOR) * corridor)
        * (0.5 + 0.5 * swell));
    const caustP1 = valueNoise(x * 9, y * 9, z * 9, NOISE_SEED + 1441) * 2 * Math.PI;
    const caustP2 = valueNoise(x * 13, y * 13, z * 13, NOISE_SEED + 2718) * 2 * Math.PI;
    /* margin map: nearest + second-nearest city by cosine */
    let owner = 0, top1 = -2, top2 = -2, iso = 0, isoRim = 0, isle = 0, isleOwner = 0;
    for (let ni = 0; ni < NODES.length; ni++) {
      const c = NODE_VEC[NODES[ni].id];
      const cos = x * c.x + y * c.y + z * c.z;
      if (cos > top1) { top2 = top1; top1 = cos; owner = ni; }
      else if (cos > top2) top2 = cos;
      /* isostasy: nearest load wins the basin (loads do not
         stack into a trench where cities cluster) */
      const ang = Math.acos(clamp(cos, -1, 1));
      const mass = CITY_MASS[NODES[ni].id];
      const basin = isoBasin(mass, ang);
      if (basin > iso) iso = basin;
      const rim = isoRimAt(mass, ang);
      if (rim > isoRim) isoRim = rim;
      /* fourteen islands: strongest city wins the potential
         (islands do not stack into a continent where cities
         cluster); noise wobble applied after the loop */
      const pot = islePot(mass, ang);
      /* isleOwner is the potential winner, NOT d.owner (nearest
         by cosine): they disagree on 765 dots, and sea level
         must rise against the island that actually raised the
         dot, or a neighbour's calendar floods the wrong coast */
      if (pot > isle) { isle = pot; isleOwner = ni; }
    }
    isle += ISLE_NOISE * (land - 0.5);
    const margin = clamp((top1 - top2) / MARGIN_SCALE, 0, 1);
    out.push({ x, y, z, land, jitter, swell, coast, contour, micro, nx, ny, nz, rough, ao, sssW, caustW, caustP1, caustP2, owner, margin, iso, isoRim, isle, isleOwner });
  }
  return out;
})();
/* Conversation-current land fade, precomputed at init: the three
   streamline latitudes are fixed, so the draw loop never samples
   the noise field per frame. Keyed `${lat}:${lon}`. */
const CURRENT_LAND: Record<string, number> = (() => {
  const out: Record<string, number> = {};
  for (const lat of [-8, -20, -34])
    for (let lon = -180; lon < 180; lon += 7) {
      const v = llToVec(lat, lon);
      out[`${lat}:${lon}`] = landAt(v.x, v.y, v.z);
    }
  return out;
})();

/* Mini cities: each entry is a little cluster of towers standing on
   the surface along the local normal — his history as places. Since
   wave 85 the plan is the entry itself (signature + one tower per
   content item in body/tags/authors rings, below). */
/* CONTENT_H_MIN/MAX/LEN_CAP moved to data.ts (wave 81 printed
   city) — one definition shared with the Index skyline */
const CONTENT_SIG_CAP = 0.94;
/* THE PLAN IS THE ENTRY (swarm wave 85): the skyline was 15/12
   tier-count towers with content mapped cyclically — a 3-item
   entry and a 14-item paper stood the same number of buildings,
   and items repeated to fill the count. Now the plan itself is
   the entry: signature tower at centre plus ONE tower per real
   content item (105 total: 14 signature + 91 items), laid out
   in rings by kind — body, then tags, then authors outermost —
   at fractions of the plaza radius P = plazaR(n, 1) (surface
   units, planScale already inside; never re-apply it). Height
   is pure content 0.105*contentHOf(len), no seed/profile/tier;
   seed survives only for shade/windows/kind/width. Item order
   preserved around each ring, ring phase staggered ri*pi/k so
   rings never share spokes. Containment: outer ring 0.80 plus
   half the width cap 0.13 stays inside the 0.97 plaza rim. */
const RING_RADII_AUTHORS = [0.34, 0.58, 0.8];
const RING_RADII_PLAIN = [0.42, 0.74];
interface Tower { base: Vec; h: number; w: number; shade: number; windows: number[]; seed: number; kind: number }
const CITIES: Record<string, Tower[]> = (() => {
  const out: Record<string, Tower[]> = {};
  const up: Vec = { x: 0, y: 1, z: 0 };
  NODES.forEach((n, ni) => {
    const c = NODE_VEC[n.id];
    let east: Vec = { x: up.y * c.z - up.z * c.y, y: up.z * c.x - up.x * c.z, z: up.x * c.y - up.y * c.x };
    const el = Math.hypot(east.x, east.y, east.z) || 1;
    east = { x: east.x / el, y: east.y / el, z: east.z / el };
    const north: Vec = {
      x: c.y * east.z - c.z * east.y,
      y: c.z * east.x - c.x * east.z,
      z: c.x * east.y - c.y * east.x,
    };
    let seed = 1234567 + ni * 987654;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const P = plazaR(n, 1);
    const th = bearingOf(n);
    const place = (dist: number, ang: number): Vec => {
      const a0 = Math.cos(ang) * dist, b0 = Math.sin(ang) * dist;
      const a = a0 * Math.cos(th) - b0 * Math.sin(th);
      const b = a0 * Math.sin(th) + b0 * Math.cos(th);
      const v: Vec = {
        x: c.x + east.x * a + north.x * b,
        y: c.y + east.y * a + north.y * b,
        z: c.z + east.z * a + north.z * b,
      };
      const vl = Math.hypot(v.x, v.y, v.z) || 1;
      return { x: v.x / vl, y: v.y / vl, z: v.z / vl };
    };
    const towers: Tower[] = [{
      base: place(0, 0),
      h: (0.078 + rnd() * 0.082) * 1.5 * (n.tier === 1 ? 1.28 : 1),
      w: Math.min(0.033 + rnd() * 0.02, 0.26 * P),
      shade: rnd(),
      windows: [rnd(), rnd(), rnd(), rnd(), rnd(), rnd()],
      seed: rnd() * 100,
      kind: 2,
    }];
    const items = contentItemsOf(n);
    const radii = n.authors ? RING_RADII_AUTHORS : RING_RADII_PLAIN;
    const groups = n.authors
      ? [items.slice(0, n.body.length),
         items.slice(n.body.length, n.body.length + n.tags.length),
         items.slice(n.body.length + n.tags.length)]
      : [items.slice(0, n.body.length), items.slice(n.body.length)];
    groups.forEach((group, ri) => {
      const k = group.length;
      group.forEach((len, i) => {
        const ang = ri * Math.PI / k + i * 2 * Math.PI / k;
        towers.push({
          base: place(radii[ri] * P, ang),
          h: 0.105 * contentHOf(len),
          w: Math.min(0.033 + rnd() * 0.02, 0.26 * P),
          shade: rnd(),
          windows: [rnd(), rnd(), rnd(), rnd(), rnd(), rnd()],
          seed: rnd() * 100,
          kind: rnd() > 0.72 ? 1 : rnd() > 0.86 ? 3 : 0,
        });
      });
    });
    for (let i = 1; i < towers.length; i++)
      towers[i].h = Math.min(towers[i].h, towers[0].h * CONTENT_SIG_CAP);
    out[n.id] = towers;
  });
  return out;
})();

/* Tangent basis per city (east/north on the surface) so the plaza,
   streets and trees can be drawn in the city's own ground plane —
   foreshortened and rotated by the projection — instead of as a
   screen-space ellipse that disconnects from the towers near the
   limb, where the ground plane is nearly edge-on. */
const NODE_BASIS: Record<string, { east: Vec; north: Vec }> = (() => {
  const out: Record<string, { east: Vec; north: Vec }> = {};
  const up: Vec = { x: 0, y: 1, z: 0 };
  for (const n of NODES) {
    const c = NODE_VEC[n.id];
    let east: Vec = { x: up.y * c.z - up.z * c.y, y: up.z * c.x - up.x * c.z, z: up.x * c.y - up.y * c.x };
    const el = Math.hypot(east.x, east.y, east.z) || 1;
    east = { x: east.x / el, y: east.y / el, z: east.z / el };
    out[n.id] = {
      east,
      north: {
        x: c.y * east.z - c.z * east.y,
        y: c.z * east.x - c.x * east.z,
        z: c.x * east.y - c.y * east.x,
      },
    };
  }
  return out;
})();

/* City ground basis (wave 68): NODE_BASIS rotated by the founding
   bearing, so plaza streets/lamps/trees turn with the tower grid
   precomputed above. Pill clearance deliberately keeps the plain
   NODE_BASIS — it only measures the plaza disc's extent, a circle,
   which rotation cannot change, and pills stay parked against
   name/nav by the existing geometry. */
const CITY_BASIS: Record<string, { east: Vec; north: Vec }> = (() => {
  const out: Record<string, { east: Vec; north: Vec }> = {};
  for (const n of NODES) {
    const { east, north } = NODE_BASIS[n.id];
    const th = bearingOf(n), c = Math.cos(th), s = Math.sin(th);
    out[n.id] = {
      east: {
        x: east.x * c + north.x * s,
        y: east.y * c + north.y * s,
        z: east.z * c + north.z * s,
      },
      north: {
        x: -east.x * s + north.x * c,
        y: -east.y * s + north.y * c,
        z: -east.z * s + north.z * c,
      },
    };
  }
  return out;
})();

/* Home faces ~42°W: at the old 6°E centre the front hemisphere was
   mostly empty dot field with every city stranded on the limb.
   Centring between the two papers puts @GrokSet near the middle,
   SkillOptimizer and AI Discord Chatbot across the north,
   Course Assistant / Toolbox across the south, UC Santa Cruz
   clearing the surname — the whole face carries history at rest. */
/* CONCURRENT AVENUES (swarm wave 88): direction is the
   great-circle initial bearing expressed in the city's own
   founding-rotated ground basis (CITY_BASIS, never NODE_BASIS
   — that would mispoint by bearingOf, up to 42deg), so the
   avenue truly leaves the plaza toward the other city
   whatever the founding rotation. Length from overlap
   (data.ts avenueLen). Near-parallel pairs stay both —
   merging would invent a destination that isn't a city;
   per-avenue strokes in the draw make the shared stem read
   brighter, the only legibility a merged pair gets. */
const AVENUE_GEOM: Record<string, { ang: number; len: number }[]> = (() => {
  const out: Record<string, { ang: number; len: number }[]> = {};
  for (const n of NODES) {
    const a = NODE_VEC[n.id];
    out[n.id] = AVENUES[n.id].map((av) => {
      const b = NODE_VEC[av.to];
      const d = a.x * b.x + a.y * b.y + a.z * b.z;
      const tx = b.x - d * a.x, ty = b.y - d * a.y, tz = b.z - d * a.z;
      const tl = Math.hypot(tx, ty, tz) || 1;
      const t = { x: tx / tl, y: ty / tl, z: tz / tl };
      const { east, north } = CITY_BASIS[n.id];
      return {
        ang: Math.atan2(
          t.x * north.x + t.y * north.y + t.z * north.z,
          t.x * east.x + t.y * east.y + t.z * east.z),
        len: avenueLen(av.overlap),
      };
    });
  }
  return out;
})();

const HOME = { yaw: 0.74, pitch: 0.26, zoom: 1 };

const INK = "203,234,251"; /* ice — human voice, structure */
const LOUD = "110,171,255"; /* blue hi — model voice (exact #1d6bc6 anchors fills/ground) */

export default function MapPage() {
  const secRef = useRef<HTMLElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fluidCanvasRef = useRef<HTMLCanvasElement>(null);
  /* ferrofluid body renderer: undefined = not tried yet,
     null = no WebGL (2D blob fallback paints instead) */
  const fluidRef = useRef<Ferrofluid | null | undefined>(undefined);
  /* CITY POLES (wave 92): preallocated 14 x vec4 pole buffer,
     refilled every fluid frame — zero per-frame allocation. */
  const poleBuf = useRef(new Float32Array(56));
  /* wave 90: context lost after creation -> blob fallback paints
     until restore; kickRef hoisted here so the creation callback
     can wake the loop (reduced motion / phone sheet may have no
     breathing rAF alive to notice the flip). */
  const fluidLost = useRef(false);
  const kickRef = useRef<() => void>(() => {});
  const labelRefs = useRef(new Map<string, HTMLButtonElement>());
  /* Frame-cost caches: draw() runs every animation frame while
     dragging/idle-rotating, and it used to read the view rect
     plus offsetWidth/Height for all 14 pills each time — after
     the previous frame's transform writes, so every read forced
     a synchronous layout. Sizes only change on resize/font swap,
     so a ResizeObserver (below, beside kick) keeps these current
     and draw() reads plain numbers. */
  const labelSize = useRef(new Map<string, { w: number; h: number }>());
  const viewSize = useRef<{ width: number; height: number } | null>(null);

  const rot = useRef({ ...HOME });
  const vel = useRef({ yaw: 0, pitch: 0 });
  const dragSamples = useRef<{ t: number; x: number; y: number }[]>([]);
  /* gravity capture state: off -> capture/flyby on release-speed
     classification, -> spent on disarm until the spin decays back
     under GRAV_MIN_VEL, so a capped capture cannot re-arm itself */
  const grav = useRef<{ mode: "off" | "capture" | "flyby" | "spent"; frames: number }>(
    { mode: "off", frames: 0 });
  /* PLUCK state: candidate from pill press, engaged once the
     radial fence passes; spring is the post-release standing wave */
  const pluck = useRef<{
    id: string; pointerId: number; downX: number; downY: number;
    ax: number; ay: number; ux: number; uy: number;
    engaged: boolean; engagedAt: number; stretch: number; key: boolean;
  } | null>(null);
  const pluckSpring = useRef<{
    id: string; ax: number; ay: number; ux: number; uy: number;
    amp: number; t0: number;
  } | null>(null);
  const pluckAudio = useRef<AudioContext | null>(null);
  /* PALM MUTE (wave 78) + BARGE-IN (wave 80): pluck+echo voices
     route through per-generation bus gains — a palm on the ocean
     damps every generation, a new pluck ducks the still-ringing
     ones to BARGE_DUCK; crank tones stay on destination, never
     muted, never ducked. ringingRef is the exact audible window
     (1.2s decay + echo stagger) of the latest fire. */
  const pluckBuses = useRef<
    { gain: GainNode; until: number; id: string }[]>([]);
  const ringingRef = useRef<{ id: string; until: number } | null>(null);
  const palmMutedKey = useRef<string | null>(null);
  /* SECOND PLUCK echo: partners answering the last fired pluck */
  const pluckEcho = useRef<{
    from: string; t0: number;
    partners: { id: string; shared: number }[];
  } | null>(null);
  /* ERASE state: charge eases toward target in draw; timer is
     the long-hold fuse armed on pill press */
  const erase = useRef<{ id: string | null; charge: number;
    target: number; timer: number; pointerId: number;
    downX: number; downY: number }>(
    { id: null, charge: 0, target: 0, timer: 0, pointerId: -1,
      downX: 0, downY: 0 });
  const cityScreen = useRef(new Map<string, { x: number; y: number; z: number }>());
  const anim = useRef(0);
  /* INTERRUPTION KEEPS ITS PROSODY (wave 100): the live flight,
     so a retarget inherits its velocity instead of restarting
     from zero. m0 null = fresh ease flight; non-null = Hermite
     carry with that initial derivative per axis (per ms). */
  const flightRef = useRef<{
    from: { yaw: number; pitch: number; zoom: number };
    d: { yaw: number; pitch: number; zoom: number };
    t0: number; dur: number; dive: boolean;
    m0: { yaw: number; pitch: number; zoom: number } | null;
  } | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const dragMoved = useRef(0);
  /* A drag that starts on a pill and releases back on it still
     fires the pill's click; endPointer arms this when the gesture
     travelled, the pill onClick consumes it (mistake #36). */
  const suppressPillClick = useRef(false);
  const lastPinch = useRef(0);
  /* two-finger mode latch: "" until 12px decides pinch/crank */
  const pinchMode = useRef({ mode: "" as "" | "pinch" | "crank",
    cx0: 0, d0: 0, lastCx: 0 });
  /* CRANK cursor: rests at the present, wheel moves it.
     THE PRESENT EXPIRES (wave 94): present starts at the authored
     floor (SSR/first paint byte-identical) and the lifecycle
     effect raises it to the visitor's real date; state for the
     NOW badge render, ref mirror for draw/crank/wheel callbacks. */
  const crank = useRef({ year: POP_T1, at: 0 });
  const [present, setPresent] = useState(POP_T1);
  const presentRef = useRef(POP_T1);
  const crankToneRef = useRef<
    (id: string, stretch: number, contour: number,
     index: number, count: number) => void
  >(() => {});
  /* THE NO IS SILENT (wave 129): prune/take-back sound via ref
     (takeBackPrune precedes pluckTone's declaration). */
  const turnToneRef = useRef<(id: string, dir: 1 | -1, gainScale: number) => void>(
    () => {});
  const interacted = useRef(false);
  const lastInteract = useRef(0);
  const hoverGlobe = useRef(false);
  const focusWithin = useRef(false);
  const reduced = useRef(false);
  const visible = useRef(true);
  const zoneRef = useRef<string | null>(null);
  /* crankTo: sole writer of the crank cursor besides the idle
     ease-home — wheel, two-finger slide and [ ] all route
     through it, so crossing plucks + dataset readout can
     never diverge between verbs. */
  const crankTo = useCallback((toIn: number) => {
    const from = crank.current.year;
    const to = clamp(toIn, POP_T0, presentRef.current);
    crank.current.year = to;
    crank.current.at = performance.now();
    /* ignition/extinction crossings pluck at mass pitch with
       CRANK PROSODY (wave 84) — a fast crank rattles through
       two years of work, foundings rising, endings falling.
       Skills/contact invented spans and open ends never sound;
       open foundings (the papers) still do. Real Dec-2026 endings
       sound when cranked across in 2027 — true. */
    const cv = canvasRef.current;
    if (!reduced.current && to !== from) {
      /* THE CRANK DOESN'T QUEUE OR CLIP (wave 99): collect every
         crossing first, then sound them in temporal (travel)
         order — record order lost the chronology and stacked
         every voice on one sample at full gain (a 0.6yr flick
         crosses 7 edges, summed peak 1.51, clipping). Index +
         count ride to the tone: 40ms stagger per crossing,
         peak 0.16/sqrt(n); n=1 is delay 0, gain 0.16, identical
         to before. dataset last-write is now the last edge
         crossed in time, not the last in record order. */
      const hits: { id: string; edge: number; ratio: number }[] = [];
      for (const n of NODES) {
        if (n.id === "skills" || n.id === "contact") continue;
        n.span.forEach((edge, k) => {
          if (edge >= presentRef.current) return;
          if (n.open && k === 1) return;
          if (!((from < edge && to >= edge) ||
            (from > edge && to <= edge))) return;
          const fwd = to > from;
          const lifeFrom = k === 0
            ? (fwd ? POP_FOUND : 1)
            : (fwd ? 1 : POP_RUIN);
          const lifeTo = k === 0
            ? (fwd ? 1 : POP_FOUND)
            : (fwd ? POP_RUIN : 1);
          hits.push({ id: n.id, edge,
            ratio: crankContour(lifeFrom, lifeTo) });
        });
      }
      hits.sort((a, b) => to > from ? a.edge - b.edge : b.edge - a.edge);
      hits.forEach((h, i) => {
        crankToneRef.current(h.id, 24, h.ratio, i, hits.length);
        if (cv) cv.dataset.crankContour =
          `${h.id}:${h.ratio.toFixed(3)}`;
      });
    }
    if (cv) cv.dataset.crankYear = to.toFixed(3);
  }, []);

  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [selected, setSelected] = useState<string | null>(null);
  /* ELIDE: session-grounded cities + whether the open panel is
     a revisit (its kicker elides). Ref mirrors for select(). */
  const [grounded, setGrounded] = useState<ReadonlySet<string>>(new Set());
  const groundedRef = useRef<ReadonlySet<string>>(new Set());
  const [panelElided, setPanelElided] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  /* CONDITION ON A PREFIX (wave 63): the typed prefix, ref-
     mirrored for the canvas bead/dim pass and the key handler;
     refused keystrokes shake the surviving candidate pills. */
  const [prefix, setPrefix] = useState("");
  const prefixRef = useRef("");
  const prefixRefuse = useRef<{ ids: ReadonlySet<string>; start: number }>(
    { ids: new Set(), start: -1e9 });
  const setPrefixBoth = useCallback((v: string) => {
    prefixRef.current = v; setPrefix(v);
  }, []);
  /* INSERTION: the two tied candidates awaiting resolution */
  const [insertion, setInsertion] = useState<readonly [string, string] | null>(null);
  const insertionRef = useRef<readonly [string, string] | null>(null);
  const setInsert = useCallback((v: readonly [string, string] | null) => {
    insertionRef.current = v; setInsertion(v);
    if (v) setPrefixBoth(""); /* one question at a time */
  }, [setPrefixBoth]);
  /* SAY IT BACK: quoted-phrase matches (id -> shared token +
     count) + source and its origin (open panel vs Index — only
     a panel quote takes the footer, wave 51), ref-mirrored for
     the canvas arc/pill passes and the prune fence. */
  const [quoteHits, setQuoteHits] =
    useState<ReadonlyMap<string, QuoteHit>>(new Map());
  const [quoteSrc, setQuoteSrc] =
    useState<{ id: string; panel: boolean } | null>(null);
  const quoteRef = useRef<{
    source: string | null; panel: boolean;
    hits: ReadonlyMap<string, QuoteHit>;
  }>({ source: null, panel: false, hits: new Map() });
  /* THE QUOTE IS A TURN, IT TRAVELS (swarm wave 149): quoting a
     bullet rang the matched cities in place, but the turn itself
     never travelled — 73/100 quote hits sit on no authored arc,
     so most matches had no path at all. Each NEW hit now gets one
     ice pulse source->hit on a synthetic arc (predict precedent),
     speed from span co-presence (never fallback 0: that would
     slow 85/100 hits to the 167-frame floor), gain n/maxN so a
     5-token match arrives louder than a 1-token one. Dedupe vs
     the previous quote is load-bearing against the 250ms
     selectionchange debounce re-firing on drag-extend. Finale
     hits travel like any node. spawnPulse is out of scope here,
     so the spawner rides a ref assigned beside burstRef. RM:
     spawnPulse returns, rings stay static. Rest byte-identical. */
  const quotePulseRef = useRef<(source: string,
    hits: ReadonlyMap<string, QuoteHit>, prevSource: string | null,
    prevHits: ReadonlyMap<string, QuoteHit>) => void>(() => {});
  const setQuote = useCallback(
    (source: string | null, hits: ReadonlyMap<string, QuoteHit>,
     panel = false) => {
      const prev = quoteRef.current;
      quoteRef.current = { source, panel, hits };
      if (source) quotePulseRef.current(source, hits, prev.source, prev.hits);
      setQuoteHits(hits);
      setQuoteSrc(source ? { id: source, panel } : null);
    }, []);
  /* REPLIES DIE OUT: the open city's reply wave (id -> hop +
     amplitude) and its start time, ref-only for the canvas pass.
     Set on every panel open/walk, cleared on close. */
  const replyWaveRef = useRef<{
    source: string | null; start: number;
    hits: ReadonlyMap<string, ReplyHit>;
  }>({ source: null, start: 0, hits: new Map() });
  const [menuOpen, setMenuOpen] = useState(false);
  const [railOn, setRailOn] = useState<string>("overview");
  /* Panel walk direction: chip/arrow arrivals slide from the side
     they were walked toward; a direct city click lands from below. */
  const [panelDir, setPanelDir] = useState<-1 | 0 | 1>(0);
  const panelRef = useRef<HTMLElement>(null);
  /* ANNEAL: per-city dwell memory (session only); the open panel's
     fringe opacity reads annealOf(dwell). Dwell accrues only while
     open and the tab is visible; scroll depth boosts it. Reduced
     motion accrues silently — the fringe stays static at the
     anneal it opened with until a discrete scroll/reopen. */
  const annealDwell = useRef(new Map<string, number>());
  /* READING IS A REPLY (wave 131): first full read per city
     per session re-fires the reply wave once — reading, not
     opening, is what the planet answers. Visual only (no
     unsolicited sound), never trains (exposure/reading is
     not preference, wave 122), reduced motion does not
     re-fire (fringe clearing is its channel). */
  const readRepliedRef = useRef(new Set<string>());
  const [anneal, setAnneal] = useState(0);
  useEffect(() => {
    if (!selected) return;
    const fullMs = readMsOf(selected);
    setAnneal(annealOf(annealDwell.current.get(selected) ?? 0, fullMs));
    let last = performance.now();
    const tick = setInterval(() => {
      const now = performance.now();
      const dt = Math.min(1000, now - last);
      last = now;
      if (document.hidden) return;
      const dwell = Math.min(fullMs,
        (annealDwell.current.get(selected) ?? 0) + dt);
      annealDwell.current.set(selected, dwell);
      if (!reduced.current) setAnneal(annealOf(dwell, fullMs));
      if (dwell >= fullMs) {
        if (!readRepliedRef.current.has(selected) && !reduced.current) {
          readRepliedRef.current.add(selected);
          replyWaveRef.current = {
            source: selected, start: performance.now(),
            hits: replyWave(selected),
          };
          if (canvasRef.current)
            canvasRef.current.dataset.readReply = selected;
          kickRef.current();
        }
        clearInterval(tick);
      }
    }, 120);
    return () => clearInterval(tick);
  }, [selected]);
  const onPanelScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const id = selectedRef.current;
    if (!id) return;
    const el = e.currentTarget;
    const range = el.scrollHeight - el.clientHeight;
    if (range <= 0) return;
    const dwell = Math.max(annealDwell.current.get(id) ?? 0,
      (el.scrollTop / range) * readMsOf(id) / 2);
    annealDwell.current.set(id, dwell);
    setAnneal(annealOf(dwell, readMsOf(id)));
  }, []);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  /* Focus restore (Escape / keyboard close) lands back on the
     entry's pill; the pill's onFocus flight must not fire for that
     restore or it fights the ascent back to orbit. */
  const suppressFocusFly = useRef(false);
  const prevSelected = useRef<string | null>(null);
  /* Deep-link open (shared #entry URL): the panel arrives without a
     pill press, so the focus-to-close move below must not fire —
     landing on a shared link should not steal keyboard focus. */
  const deepLinkOpen = useRef(false);
  /* Panel exit (reel 23, Mobbin/60fps continuity): closing used to
     unmount the entry in the same frame, so the sheet popped out
     of existence while its CSS exit transition played on an empty
     shell. The closing entry stays rendered while .open drops —
     desktop card slides/fades out, phone sheet sinks — then
     unmounts. skipExit is the drag-dismiss path, where the sheet
     is already off-screen under the finger's own animation. */
  const [exitId, setExitId] = useState<string | null>(null);
  const exitTimer = useRef(0);
  const skipExit = useRef(false);
  /* Shared-element continuity (reel 23): the clicked city pill
     travels into the panel header as a ghost that expands and
     dissolves into the card; on close it travels back to the
     pill. The glass card itself keeps its own slide/fade — a
     true morph would fight the vendored snapshot system, so the
     pill carries the continuity and the card lands under it. */
  interface GhostRect { x: number; y: number; w: number; h: number }
  const [ghost, setGhost] = useState<null | {
    key: number; idx: string; title: string; inkW: number; face: number;
    from: GhostRect; to: GhostRect; closing: boolean;
  }>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  /* The card is bottom-anchored, so its header sits wherever the
     entry's height puts it — measure the rendered panel (offsetHeight
     ignores the slide-in transform) instead of the old fixed y:112.
     Short-height bands stay top-anchored at 72px. */
  const panelHeadRect = useCallback((): GhostRect => {
    const w = Math.min(410, window.innerWidth - 44);
    const h = panelRef.current?.offsetHeight ?? 0;
    const y = window.innerHeight <= 560 || !h
      ? 102
      : window.innerHeight - 22 - h + 30;
    return { x: window.innerWidth - 22 - w + 30, y, w: Math.min(300, w - 96), h: 46 };
  }, []);
  /* Fresh-open ghost waits one layout pass: at select() time the
     panel has not rendered the entry yet, so its height — and with
     bottom anchoring its header — is unknown. */
  const pendingGhost = useRef<{ id: string; origin: GhostRect } | null>(null);
  const spawnGhost = useCallback((id: string, from: GhostRect, to: GhostRect, closing = false) => {
    if (reduced.current) return;
    const n = byId[id];
    /* THE GHOST KEEPS ITS GLASS (wave 89): ink weight already
       travelled (w87); face was left behind — ghost was a frozen
       .86 photograph, so centre pills darkened +.20 in one frame
       and limb pills cleared. Read the live pill material. */
    const raw = Number(labelRefs.current.get(id)?.dataset.face);
    const face = Number.isFinite(raw) ? Math.min(.96, Math.max(.66, raw)) : .86;
    setGhost({ key: performance.now(), idx: n.idx, title: n.title, inkW: inkW(id), face, from, to, closing });
  }, []);
  useEffect(() => {
    if (!ghost || !ghostRef.current) return;
    const { from, to, closing } = ghost;
    const anim = ghostRef.current.animate([
      {
        left: `${from.x}px`, top: `${from.y}px`,
        width: `${from.w}px`, height: `${from.h}px`,
        borderRadius: "999px", opacity: 1,
      },
      { opacity: 1, offset: 0.55 },
      {
        left: `${to.x}px`, top: `${to.y}px`,
        width: `${to.w}px`, height: `${to.h}px`,
        borderRadius: closing ? "999px" : "14px", opacity: 0,
        offset: 1,
      },
    ], { duration: closing ? 460 : 540, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" });
    anim.onfinish = () => setGhost(null);
    return () => anim.cancel();
  }, [ghost]);
  useLayoutEffect(() => {
    const pending = pendingGhost.current;
    if (!pending || !selected) return;
    pendingGhost.current = null;
    spawnGhost(pending.id, pending.origin, panelHeadRect());
  }, [selected, panelHeadRect, spawnGhost]);
  /* Panel height continuity (60fps reference, second surface of
     mistake #26): walking between entries swaps entries of very
     different heights (@GrokSet's sheet is 688px at 390x844,
     Orchestrade's 488px) and the sheet's top edge teleported
     200px in one frame while the body slid — the exit pop's
     sibling. FLIP it: select() captures the resting height, this
     layout effect animates the panel to the new entry's height
     on the sheet ease before paint, card/scroll pinned to 100%
     so the sticky footer rides the animated edge instead of
     clipping under it. */
  const panelHFrom = useRef<number | null>(null);
  const panelHAnim = useRef<Animation | null>(null);
  useLayoutEffect(() => {
    const el = panelRef.current;
    const from = panelHFrom.current;
    panelHFrom.current = null;
    if (!el) return;
    if (!selected) { panelHAnim.current?.cancel(); return; }
    if (from == null) return;
    const card = el.querySelector<HTMLElement>(".panel-card");
    const scroll = el.querySelector<HTMLElement>(".panel-scroll");
    if (!card || !scroll) return;
    /* the near-fit grow (panelMore fit effect) lands after paint;
       fold its <=32px into the target so the resize does not end
       in a small pop */
    let to = el.getBoundingClientRect().height;
    const over = scroll.scrollHeight - scroll.clientHeight;
    if (over > 0 && over <= 32 &&
        scroll.getBoundingClientRect().bottom + over <= window.innerHeight - 64)
      to += over;
    if (Math.abs(to - from) < 8) return;
    panelHAnim.current?.cancel();
    el.style.overflow = "hidden";
    el.style.borderRadius = "22px";
    card.style.height = "100%";
    scroll.style.height = "100%";
    /* sticky footer only pins while scrolling; with the container
       taller than the new entry it would strand mid-card with
       empty glass under it for the whole resize. Flex the
       scroller and let the footer ride the animated edge. */
    const foot = el.querySelector<HTMLElement>(".pfoot");
    scroll.style.display = "flex";
    scroll.style.flexDirection = "column";
    if (foot) foot.style.marginTop = "auto";
    const anim = el.animate(
      [{ height: `${from}px` }, { height: `${to}px` }],
      { duration: 460, easing: "cubic-bezier(.32,.72,0,1)" },
    );
    panelHAnim.current = anim;
    const done = () => {
      if (panelHAnim.current !== anim) return;
      panelHAnim.current = null;
      el.style.overflow = "";
      el.style.borderRadius = "";
      card.style.height = "";
      scroll.style.height = "";
      scroll.style.display = "";
      scroll.style.flexDirection = "";
      if (foot) foot.style.marginTop = "";
    };
    anim.onfinish = done;
    anim.oncancel = done;
  }, [selected]);
  const [dragging, setDragging] = useState(false);
  const selectedRef = useRef<string | null>(null);
  const hoverRef = useRef<string | null>(null);
  const menuOpenRef = useRef(false);
  /* next-token prediction dwell: its own timer, never the
     ferrofluid dwell ref (that one tracks pointer stillness) */
  const predict = useRef({ id: null as string | null, since: 0, lastPulse: 0 });
  /* Session-only learned relation weights (see learnStep) and the
     invisible spin temperature: fast dragging flattens the
     prediction rank alphas toward equal, release re-sharpens.
     Neither is ever displayed as a number. */
  const [learnState, setLearnState] = useState<LearnState>(() => ({
    weights: new Map(), visits: new Map(), visitsAt: 0, updates: 0, last: null, prev: null, prevAt: 0, decayedAt: 0,
  }));
  const learn = useRef(learnState);
  const spinTemp = useRef(0);
  const lastDrawT = useRef(0);
  /* QUERY THE PLANET state (wave 11): candidate = stationary
     ocean hold filling its fuse; armed = rotation locked, drag
     aims; flash = sampled winner showing before the panel opens
     (input fenced, Esc cancels the open). qx/qy are view coords,
     rawX/rawY the unlifted pointer in view coords. */
  const query = useRef({
    phase: "idle" as "idle" | "candidate" | "armed" | "flash",
    pointerId: null as number | null, key: false, touch: false,
    downX: 0, downY: 0, downAt: 0, timer: 0,
    qx: 0, qy: 0, rawX: 0, rawY: 0, temp: 0,
    pool: [] as string[], flashId: null as string | null, flashAt: 0,
    prior: null as { prefix: string; ids: string[] } | null,
  });
  /* A committed chip unmounts (its entry is now open); focus lands
     on the new first chip so keyboard walks keep their place. */
  const chipFocus = useRef(false);
  /* Pruned relations (`from>to`) for the open panel + the chip
     swipe gesture. prunedRef mirrors state for the canvas arc
     wither; chipDrag renders the finger-following / fly-out
     transform, chipGesture is the pointer bookkeeping. */
  const [pruned, setPruned] = useState<ReadonlySet<string>>(new Set());
  const prunedRef = useRef<ReadonlySet<string>>(pruned);
  const [chipDrag, setChipDrag] = useState<
    { id: string; dx: number; phase: "drag" | "fly" } | null>(null);
  const chipGesture = useRef<{
    id: string; pointerId: number; x0: number; y0: number;
    axis: "pending" | "x" | "y"; samples: { t: number; x: number }[];
  } | null>(null);
  const suppressChipClick = useRef(false);
  const chipFlying = useRef(false);
  const pruneTimer = useRef(0);
  const pruneAnim = useRef<{ key: string; from: number; start: number } | null>(null);
  /* TAKE IT BACK (wave 113): prune was the only learned signal
     with no repair turn — a mis-swipe wrote -0.37 weight that
     only decayed (240s half-life) while every sibling verb
     repairs. One level: hold a surviving chip (PIN_HOLD_MS) or
     press u to restore the exact pre-prune weight + eta ladder
     and re-admit the chip. Any intervening training/selection
     kills it (select/pinEntry/completeCompare clear), so the
     restore is exact, never a rewind over newer writes. No new
     chrome: SR label suffix + restored live text only. */
  const [lastPrune, setLastPrune] = useState<{
    from: string; to: string; key: string;
    prev: number | undefined; prevUpdates: number; delta: number;
  } | null>(null);
  const lastPruneRef = useRef(lastPrune);
  const [restored, setRestored] = useState<string | null>(null);
  const takeBackTimer = useRef(0);
  const clearTakeBack = useCallback(() => {
    window.clearTimeout(takeBackTimer.current);
    lastPruneRef.current = null;
    setLastPrune(null);
    setRestored(null);
  }, []);
  /* wave 93: actual shown fan alpha per pid>tid, written in draw,
     read by commitPrune so the wither starts from what was shown */
  const fanAlphaRef = useRef(new Map<string, number>());
  /* THE EDIT session state: taste -1 (plain) .. 1 (dense),
     decided maps city -> accepted direction or "keep";
     proposalId is the city whose revision is currently live.
     editedRef mirrors accepted cities for the canvas beacon tick. */
  const [editTaste, setEditTaste] = useState(0);
  const [editDecided, setEditDecided] = useState<ReadonlyMap<string, "plain" | "dense" | "keep">>(new Map());
  const [proposalId, setProposalId] = useState<string | null>(null);
  /* SAY IT AGAIN (swarm wave 42): re-activating the open city is
     an other-initiated repair, not a redundant re-select. Stage 1
     open initiator (title takes Jefferson rising "?", the turn
     redoes its entrance), stage 2 partial repeat (the trouble
     source — the EDIT phrase — isolated, rest dims), stage 3
     candidate understanding (the other honest phrasing offered,
     taste untouched), next activation resolves back to the full
     turn exactly. Any select() clears it. */
  /* stage 0 = resolved marker (wave 109): the live span reads
     the title back once; null = never repaired this opening */
  const [repair, setRepair] = useState<{ id: string; stage: 0 | 1 | 2 | 3 } | null>(null);
  const editedRef = useRef<ReadonlySet<string>>(new Set());
  /* PIN, THEN COMPARE (swarm wave 7): pinned entry + optional
     second entry; pinHoldId is the city currently filling its
     bead under a stationary press. Refs mirror for handlers. */
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [compareId, setCompareId] = useState<string | null>(null);
  /* bead countdown epoch: re-arming the 6s (typing, wave 111)
     restarts the bead's pin-life animation to match the timer */
  const [pinEpoch, setPinEpoch] = useState(0);
  const [pinHoldId, setPinHoldId] = useState<string | null>(null);
  const pinnedRef = useRef<string | null>(null);
  const compareRef = useRef<string | null>(null);
  const pinTimer = useRef(0);
  const holdRef = useRef<{
    id: string; pointerId: number; x: number; y: number; timer: number; since: number;
  } | null>(null);
  // Canvas loop reads selection/hover from refs; sync after render.
  useEffect(() => { selectedRef.current = selected; }, [selected]);
  /* THE EDIT proposal arrives a beat after the panel lands —
     never during descent, never while pinned/comparing, never
     twice for a judged city. */
  useEffect(() => {
    if (!selected || pinnedId || compareId) return;
    const node = byId[selected];
    if (!node?.edit || editDecided.has(selected)) return;
    const t = window.setTimeout(() => {
      if (selectedRef.current === selected && !pinnedRef.current &&
          !compareRef.current) setProposalId(selected);
    }, EDIT_DELAY_MS);
    return () => {
      window.clearTimeout(t);
      setProposalId((id) => (id === selected ? null : id));
    };
  }, [selected, pinnedId, compareId, editDecided]);
  useEffect(() => { menuOpenRef.current = menuOpen; }, [menuOpen]);
  useEffect(() => {
    hoverRef.current = hover;
    predict.current = { id: hover, since: performance.now(), lastPulse: 0 };
    /* Warm the arrival lean inside the 600ms prediction dwell:
       200ms into a deliberate hover/focus (casual pill crossings
       never pay for it), make the gather field, program, picture
       storage and fonts ahead of the click, so the commit lean
       starts fresh instead of compiling on the press. Nothing
       is put on the page; idle hero stays pixel-identical. */
    if (!hover || selectedRef.current || menuOpenRef.current ||
        reduced.current) return;
    const t = window.setTimeout(() => {
      if (hoverRef.current !== hover || selectedRef.current ||
          menuOpenRef.current || reduced.current ||
          pointers.current.size > 0) return;
      const pill = labelRefs.current.get(hover);
      if (!pill) return;
      const r = pill.getBoundingClientRect();
      try {
        if (canGather())
          warmLean(
            { x: r.left + r.width / 2, y: r.top + r.height / 2 },
            { span: gatherSpan(hover), skip: gatherSkip },
          );
      } catch { /* no lean available: arrival is unchanged */ }
    }, 200);
    return () => window.clearTimeout(t);
  }, [hover]);
  /* A new entry starts at its title: the card is one scroll
     container across selections, so walking between entries from a
     scrolled long entry landed mid-body with the title above
     the fold and only the sticky footer to orient by. */
  useEffect(() => {
    if (!selected) return; /* exit render keeps its scroll while sinking */
    const card = panelRef.current?.querySelector<HTMLElement>(".panel-scroll");
    if (card) card.scrollTop = 0;
  }, [selected]);
  /* The panel's glass buttons snapshot their backdrop once, at
     mount — while the hero corners are still fading out under
     them. The snapshot never refreshes on its own, so the stats
     stayed refracted inside Paper/BibTeX ("1.09M TWEETS" legible
     in the pill) long after the corners reached opacity 0:
     mistake #15's ghost, seventh surface, desktop this time.
     Once the corner fade (.6s) has landed, tell the panel's
     glass hosts to re-measure so they re-snapshot quiet ground.
     glass-measure is the vendored layer's own refresh event;
     the vendored files stay untouched. A fixed 700ms timer raced
     the fade under descent load — the transition can sit at
     currentTime 0 for hundreds of ms while the canvas is busy,
     so the re-snapshot still caught "+40%" inside Paper
     (mistake #15, eighth surface). Measure when the fade
     actually ends (transitionend on the stats corner), with the
     700ms timer for chip walks (corners already gone, no
     transition fires) and a late fallback if the event is lost. */
  useEffect(() => {
    if (!selected) return;
    const measure = () =>
      panelRef.current
        ?.querySelectorAll("[data-glass-host]")
        .forEach((el) => el.dispatchEvent(new Event("glass-measure")));
    const t = setTimeout(measure, 700);
    const late = setTimeout(measure, 1900);
    return () => {
      clearTimeout(t);
      clearTimeout(late);
    };
  }, [selected]);
  /* Panel scroll cue: fade ramp above the sticky footer only
     while content actually sits below the fold (same pattern as
     the rail fade) — long entries sheared mid-sentence at the
     footer edge with the tags hidden and no "more" signal. */
  const [panelMore, setPanelMore] = useState(false);
  useEffect(() => {
    const card = panelRef.current?.querySelector<HTMLElement>(".panel-scroll");
    if (!card) { setPanelMore(false); return; }
    /* Near-fit entries grow into the chrome reserve instead of
       halving a chip in the fade: @GrokSet overflowed its cap by
       22px at 1440x900, so the Dataset tag sat cut in the ramp
       for a 22px scroll (fourth surface of mistake #15). If the
       overflow is small and the grown card still clears the
       bottom chrome band, raise the cap to fit whole; long
       entries keep the cap, the scroll, and the fade cue. */
    const fit = () => {
      card.style.maxHeight = "";
      const over = card.scrollHeight - card.clientHeight;
      const bottom = card.getBoundingClientRect().bottom;
      if (over > 0 && over <= 32 && bottom + over <= window.innerHeight - 64)
        card.style.maxHeight = `${card.clientHeight + over}px`;
    };
    fit();
    const sync = () =>
      setPanelMore(card.scrollTop < card.scrollHeight - card.clientHeight - 4);
    sync();
    const onResize = () => { fit(); sync(); };
    card.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      card.removeEventListener("scroll", sync);
      window.removeEventListener("resize", onResize);
    };
  }, [selected]);

  const pulses = useRef<{ arc: Arc; t: number; v: number; loud: boolean; flip: boolean; gain?: number }[]>([]);
  const pointer = useRef({ x: -9999, y: -9999, t: 0 });
  /* Ferrofluid state: strength eases toward its target with a liquid
     lag (and overshoots slightly on the way back), velocity smears the
     spikes tangentially while dragging. */
  const ferro = useRef({ strength: 0, target: 0, vx: 0, vy: 0, x: -9999, y: -9999, k: 2.6 });
  /* FOCUS IS A MAGNET TOO (wave 99): keyboard focus flies the
     city dead centre but the signature material stayed flat —
     ferro.x/y/target were pointer-only. focusMagRef names the
     :focus-visible pill whose city draw() magnetizes; null for
     mouse/rest, so those frames are pixel-identical. */
  const focusMagRef = useRef<string | null>(null);
  /* Cursor parallax (unslop tip 10): eased -1..1 offset published as
     CSS vars; layers shift at different rates (name front, globe
     back). Mouse only; target zeroes while dragging / panel open so
     it never fights rotation. */
  const par = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const diveShown = useRef(0);
  /* Inventions (2026-12-14 "go that extra step"):
     - orbital conversation: two message bodies (ice human,
       azure model) orbit opposite ways and collide elastically,
       the human rebounding slower each exchange (wave 6);
     - cities rise when hovered/selected; click = descent. */
  const orbit = useRef({
    ang: 0.6,
    human: { ang: 0.6, vel: TURN_HUMAN_HOME } as TurnBody,
    model: { ang: 2.2, vel: -TURN_MODEL_HOME } as TurnBody,
  });
  /* EXCHANGE PAYS THE FLUID (wave 104): last exchange's splash
     in disc coords; null until the first collision, and never
     set under reduced motion (orbit never steps). */
  const payRef = useRef<{ x: number; y: number; amp: number; at: number } | null>(null);
  const dwell = useRef({ x: -9999, y: -9999, since: 0 });
  /* backchannel gesture state + ripple field (wave 9) */
  const back = useRef({
    press: null as { id: number; x: number; y: number; downAt: number } | null,
    lastTap: null as { x: number; y: number; upAt: number } | null,
    lastBoost: 0, datasetAt: 0,
  });
  const ripples = useRef<{ x: number; y: number; start: number }[]>([]);
  const sinter = useRef({ discs: new Map<string, SinterDisc>(),
    active: null as string | null, heatAt: 0, last: 0, busy: false });
  const cityGrow = useRef<Record<string, number>>({});
  /* skyline inertia springs (wave 55), stepped in the motion loop */
  const cityLag = useRef<Record<string,
    { x: number; y: number; vx: number; vy: number }>>({});
  /* phone-sheet pill fade (mistake #15, eighth surface): 1 = pills
     live, 0 = sheet open. Lerped in the motion loop like cityGrow. */
  const sheetPills = useRef(1);
  const sheetPillsT = useRef(0);

  /* ---------- geometry ---------- */
  const geom = useCallback(() => {
    const view = viewRef.current;
    const r = viewSize.current ??
      (view ? view.getBoundingClientRect() : { width: 1280, height: 800 });
    const w = r.width, h = r.height;
    /* The globe IS the page: dead centre, ~84% of the smaller
       viewport dimension across. Name arcs over its limb; role,
       stats and links compose in the corners around it. */
    const cx = w * 0.5;
    /* centre fractions mirror .globe-name top in CSS exactly, so the
       name arc always rides the limb: phone 46%, tablet 50.5%,
       desktop 54.5% (tablet used to sit 4% of height below its name) */
    /* 761-920 wide aspect (900x700 split-screen) takes the
       desktop centre too: at tablet .505h the globe top rides
       at .10h and the limb at cap height swallows BERAT's T /
       ERCEVIK's E even with the surname gap opened (mistake
       #13, eleventh surface). Tall tablet keeps .505h, where
       the name sits clear above the globe. */
    /* short phone (mistake #13, twelfth surface): below ~720px tall
       the 91vw globe's top rides into the backdrop-name band and
       the north pills park across the letters — at 320x568 only
       "E / RCEVIK" fragments read between nav and pills, at
       375x667 the AI Discord / UC Santa Cruz pills sheared the
       baseline. The planet eases down and shrinks as height
       falls (full size again at 720, where the name already
       clears), the same trade short landscape makes. */
    const shortPhone = w < 760 && h >= 520 && h < 720 ? (720 - h) / 200 : 0;
    const cy = h < 520 ? h * 0.572 : w < 760 ? h * (0.46 + 0.02 * shortPhone) : w < 920 ? (w / h >= 0.9 ? h * 0.545 : h * 0.505) : h * 0.545;
    /* phone: diameter 91vw, up from 73vw — the globe was a small disc
       floating inside its own 94vmin name arc instead of dominating
       the screen the way it does on desktop (81vmin). Short landscape
       shrinks instead: at 81vmin the limb and curved name ran under
       the nav and the north pills collided with the letters. */
    const R = Math.min(w, h) * (h < 520 ? 0.352 : w < 760 ? 0.455 * (1 - 0.24 * shortPhone) : 0.405);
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

  /* margin map inverse: view point -> sphere point -> owning
     city (nearest NODE_VEC). Null outside the disc. */
  const marginOwnerAt = useCallback((vx: number, vy: number) => {
    const { cx, cy, R } = geom();
    const px = (vx - cx) / R, py = (cy - vy) / R;
    const r2 = px * px + py * py;
    if (r2 > 0.98 * 0.98) return null;
    const pz = Math.sqrt(Math.max(0, 1 - r2));
    const { yaw, pitch } = rot.current;
    const cy1 = Math.cos(yaw), sy1 = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const y = py * cp + pz * sp;
    const z1 = -py * sp + pz * cp;
    const x = px * cy1 - z1 * sy1;
    const z = px * sy1 + z1 * cy1;
    let best = -2, owner: string | null = null;
    for (const n of NODES) {
      const c = NODE_VEC[n.id];
      const cos = x * c.x + y * c.y + z * c.z;
      if (cos > best) { best = cos; owner = n.id; }
    }
    return owner;
  }, [geom]);

  /* INSERTION classify: nearest + second-nearest + normalised
     margin at a view point, same inverse as marginOwnerAt */
  const marginClassifyAt = useCallback((vx: number, vy: number) => {
    const { cx, cy, R } = geom();
    const px = (vx - cx) / R, py = (cy - vy) / R;
    const r2 = px * px + py * py;
    if (r2 > 0.98 * 0.98) return null;
    const pz = Math.sqrt(Math.max(0, 1 - r2));
    const { yaw, pitch } = rot.current;
    const cy1 = Math.cos(yaw), sy1 = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const y = py * cp + pz * sp;
    const z1 = -py * sp + pz * cp;
    const x = px * cy1 - z1 * sy1;
    const z = px * sy1 + z1 * cy1;
    let top1 = -2, top2 = -2, first = "", second = "";
    for (const n of NODES) {
      const c = NODE_VEC[n.id];
      const cos = x * c.x + y * c.y + z * c.z;
      if (cos > top1) { top2 = top1; second = first; top1 = cos; first = n.id; }
      else if (cos > top2) { top2 = cos; second = n.id; }
    }
    return { first, second, margin: clamp((top1 - top2) / MARGIN_SCALE, 0, 1) };
  }, [geom]);

  /* ---------- drawing ---------- */
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { w, h, cx, cy, R } = geom();
    /* print hides the map section, so the view measures 0x0 and
       radii derived from R go negative — arc() throws and the
       frame loop dies with a page error on the printed Index */
    if (w < 2 || h < 2) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    /* Backdrop name vs dive zoom (mistake #13, tenth surface):
       name geometry is modelled at home zoom, so every zoomed
       resting state — zone focus 1.12, wheel/pinch, descent —
       grew the limb over BERAT's T and ERCEVIK's E stem and the
       backdrop read "FRCEVIK" at full opacity. Publish the dive
       depth; CSS ghosts, lifts, and parts the name with it, so
       the planet occluding distant type reads as depth, not a
       typo. Ramp completes by 1.16 so zone focus already sits
       in the ghosted state. */
    const dive = clamp((rot.current.zoom - 1) / 0.16, 0, 1);
    if (Math.abs(dive - diveShown.current) > 0.002) {
      diveShown.current = dive;
      secRef.current?.style.setProperty("--dive", dive.toFixed(3));
    }
    const now = performance.now();
    const frameK = lastDrawT.current
      ? Math.min(now - lastDrawT.current, FRAME_DT_CAP_MS) / FRAME_MS : 1;
    lastDrawT.current = now;
    /* sea level is the calendar (wave 81): per-island coast
       threshold for this frame — 14 popLife pairs, computed
       once here, read by the dot loop's isleK/isleBand only.
       Finale fence: skills/contact stay at ISLE_T. */
    const seaT = NODES.map((n) =>
      n.id === "skills" || n.id === "contact" ? ISLE_T
        : ISLE_T + SEA_RISE * Math.max(0,
            popLife(spanOf(n, presentRef.current), presentRef.current) - popLife(spanOf(n, presentRef.current), crank.current.year)));
    const seaYear = crank.current.year.toFixed(3);
    if (canvas.dataset.seaYear !== seaYear) {
      canvas.dataset.seaYear = seaYear;
      let landDots = 0;
      for (const d of DOTS) if (d.isle > seaT[d.isleOwner]) landDots++;
      canvas.dataset.seaLand = String(landDots);
    }
    const focusId = hoverRef.current || selectedRef.current;
    /* focus hierarchy: the focused entry and its linked neighbours
       stay at full strength; everything else recedes — pills, arcs
       and cities together. Saturate-only dimming left white pills at
       opacity 1 competing with the open panel (and a half-clipped
       pill under the panel edge read as a rendering bug). Hover is
       gentler than landed/selected, and dimmed pills stay clickable
       (front pills land at .4, above the .35 pointer threshold). */
    /* zone flight hierarchy: goZone flew the globe to the zone's
       signature city but dimmed nothing — UCSC/Course/Toolbox pills
       stayed full-loud beside the Research pair, and the zone's own
       limb pill (SkillOptimizer) faded to .52, so the active zone
       read weaker than the bystanders. With no hover/selection,
       the flown-to zone is the keep-set: other pills/cities recede
       on the dive ramp (dimmed front pills stay above the .35
       pointer threshold), zone pills get a lower limb-fade floor
       below. Hover/selection hierarchy overrides as before. */
    const zoneKeep = !focusId && zoneRef.current &&
        zoneRef.current !== "overview"
      ? new Set(NODES.filter((n) => n.zone === zoneRef.current)
          .map((n) => n.id))
      : null;
    /* hover must not outrank selection (2026-12-21): focusId was
       hover || selected, so clicking SkillOptimizer and holding
       the mouse still let the Say hello pill slide under the
       cursor during descent — hover stole the keep-set and the
       SELECTED pill dimmed to bystander .4 while Say hello sat
       full-loud beside its own open panel. The keep-set is the
       union of hover and selected (each with neighbours); true
       bystanders still recede at dimF. */
    const focusIds = [hoverRef.current, selectedRef.current]
      .filter((id): id is string => !!id);
    /* CONDITION ON A PREFIX: while typing, the candidate set is
       the keep-set — matches stay full, everything else recedes
       (pills, cities, arcs together); hover cannot steal it.
       Naming the second compare turn (wave 111), the pinned
       first turn stays in the keep-set too: it is held, not a
       bystander, even when the prefix no longer matches it. */
    const prefixIds = prefixRef.current
      ? prefixMatches(prefixRef.current) : null;
    const focusKeep = prefixIds
      ? new Set(pinnedRef.current && !compareRef.current
          ? [...prefixIds, pinnedRef.current] : prefixIds)
      : focusIds.length
        ? new Set(focusIds.flatMap((id) => [id, ...LINKS.flatMap(([a, b]) =>
            a === id ? [b] : b === id ? [a] : [])]))
        : zoneKeep;
    const dimF = selectedRef.current ? 0.4
      : prefixIds ? 0.55
      : zoneKeep ? 1 - clamp(dive / 0.75, 0, 1) * 0.58 : 0.72;
    /* panel keep-out for canvas life: the pills fade before the open
       panel's edge, but the walker, satellite and orbit packets did
       not — the courier crossing behind the panel was sheared in
       half at its edge, reading as a rendering bug. Same fade band
       as the pills, sized by each figure's half-width. Desktop card
       only; on phone the pills fade wholesale (sheetPills below). */
    const panelFade = (x: number, half: number) =>
      selectedRef.current && w >= 761
        ? clamp((w - 22 - Math.min(410, w - 44) - 6 - (x + half)) / 40, 0, 1)
        : 1;
    /* corner keep-out for the orbit: above 1180px the role/stats
       corners are bare text (no frosted card to slide behind), and
       the ring struck through the thesis and stats like a
       strikethrough while packets parked on the "LLM researcher"
       underline. Same courtesy the star dust already pays the
       corners, as a smooth fade sized by each figure's half-width
       so packets dissolve before the copy and re-form past it.
       Rects mirror .hero-roleblock/.hero-stats (4vw insets,
       bottom 104, >=1680 stage anchoring). */
    const cornerFade = (x: number, y: number, half: number) => {
      if (w <= 1180 || h <= 520) return 1;
      const inset = Math.max(w * 0.04, w >= 1680 ? w / 2 - 800 : 0);
      const rects: [number, number, number, number][] = [
        [inset - 14, h - 316, inset + Math.min(308, w * 0.26) + 18, h - 88],
        [w - inset - Math.min(300, w * 0.26) - 18, h - 276, w - inset + 14, h - 88],
      ];
      let d = Infinity;
      for (const [x0, y0, x1, y1] of rects) {
        d = Math.min(d, Math.hypot(
          Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1)));
      }
      const f = clamp((d - half) / 44, 0, 1);
      return f * f * (3 - 2 * f);
    };
    /* bezel keep-out for canvas figures: on phone widths the
       satellite parked sheared at the left edge and the walker
       clipped his bubble at the right — figures cut by the screen
       read as rendering bugs, same as the panel shear panelFade
       fixed. Dissolve over the last stretch before the edge,
       sized by half-width; lines (ring, routes) clip naturally. */
    const edgeFade = (x: number, half: number) => {
      const d = Math.min(x - half - 10, w - 10 - (x + half));
      const f = clamp((d + 24) / 36, 0, 1);
      return f * f * (3 - 2 * f);
    };
    /* QUERY ENTROPY FIELD (wave 106): while armed/flash, draw
       owns the ferro field at the aim point — distribution
       computed once here (fan below reuses it), entropy sets
       width k and target s0*ratio energy-conservingly (see
       queryField). s0 is the pointer press law at the aim
       point's centre distance (x1.15, the held press). k eases
       1-0.86^frameK toward the field width; idle/candidate
       ease back to 2.6 and snap exact under 0.001, so rest is
       byte-identical. Selected/reduced zero the target (never
       stack on the plaza; reduced desired k 2.6 snapped).
       dataset.queryEntropy is the readout, armed/flash only. */
    const queryLive = query.current.phase === "armed" ||
      query.current.phase === "flash";
    let queryEntries: QueryEntry[] | null = null;
    let queryDist: { id: string; p: number }[] | null = null;
    let queryFlashProg = 0;
    if (queryLive) {
      const q = query.current;
      const entries: QueryEntry[] = queryPoolEntries(
        q.pool, q.prior, learn.current, cx, cy, R, project);
      const dist = queryDistribution(entries, q.qx, q.qy, R, q.temp);
      queryEntries = entries; queryDist = dist;
      const field = queryField(dist.map((d) => d.p),
        q.phase === "flash");
      const f = ferro.current;
      f.x = q.qx; f.y = q.qy;
      const s0 = clamp(1.25 -
        Math.hypot(q.qx - cx, q.qy - cy) / (R * 1.18), 0, 1) * 1.15;
      f.target = reduced.current || selectedRef.current ? 0
        : s0 * field.ratio;
      const desiredK = reduced.current ? 2.6 : field.k;
      if (reduced.current) f.k = desiredK;
      else f.k += (desiredK - f.k) * (1 - Math.pow(0.86, frameK));
      canvas.dataset.queryEntropy = field.h.toFixed(3);
      queryFlashProg = q.phase === "flash" && !reduced.current
        ? clamp((now - q.flashAt) / QUERY_FLASH_MS, 0, 1) : 0;
    } else {
      const f = ferro.current;
      if (reduced.current) f.k = 2.6;
      else {
        f.k += (2.6 - f.k) * (1 - Math.pow(0.86, frameK));
        if (Math.abs(f.k - 2.6) < 0.001) f.k = 2.6;
      }
    }
    /* FOCUS MAGNET (wave 99): draw owns ferro.target while the
       ref is set — desired rides the focused city's projection
       in through its 700ms focus flight (recomputed per draw,
       eased 1-0.86^frameK so extra flyTo draw() calls cannot
       over-ease; snap only on first acquire). Strength is the
       pointer distance law at the city's centre distance times
       the pole fill's z-fade clamp(p.z*2.2,0,1), so the field
       arrives as the city rotates in; settled centre = 1.00,
       the same rise a centred cursor gives. No 1.15 press
       boost, no dwell bonus. Zero under selected (never stack
       on the re-magnetized plaza, #224) or reduced motion;
       skipped entirely while query armed/flash — the entropy
       field above owns ferro then (wave 106). */
    if (focusMagRef.current && !queryLive) {
      if (reduced.current) ferro.current.target = 0;
      else {
        const p = project(NODE_VEC[focusMagRef.current]);
        const dx = cx + p.x * R, dy = cy - p.y * R;
        const f = ferro.current;
        if (f.x < -9000) { f.x = dx; f.y = dy; }
        else {
          const ease = 1 - Math.pow(0.86, frameK);
          f.x += (dx - f.x) * ease;
          f.y += (dy - f.y) * ease;
        }
        const d = Math.hypot(p.x, p.y) * R;
        f.target = selectedRef.current ? 0
          : clamp(1.25 - d / (R * 1.18), 0, 1) *
            clamp(p.z * 2.2, 0, 1);
      }
    }
    /* dwell: hold the magnet still and the spikes grow + tremble;
       gated off under the focus magnet — pointer stillness must
       not misattribute its +35% to the keyboard field */
    const dwellF = reduced.current || focusMagRef.current ||
        queryLive ? 0
      : clamp((now - dwell.current.since - 350) / 1400, 0, 1) *
        (now - pointer.current.t < 2600 ? 1 : 0);
    const fStr = reduced.current ? 0 : ferro.current.strength * (1 + 0.35 * dwellF);
    const fX = ferro.current.x, fY = ferro.current.y;

    /* FERROFLUID WORLD (2026-12-26): the body is a WebGL fluid
       under the 2D canvas — glossy black spikes, pointer as
       magnet, drag stretch, pattern travels with yaw/pitch.
       Cities/arcs/pills above keep the same projection. Reduced
       motion renders one static frame (time pinned, no magnet). */
    if (fluidRef.current === undefined && fluidCanvasRef.current) {
      fluidRef.current = createFerrofluid(fluidCanvasRef.current, (ok) => {
        fluidLost.current = !ok;
        if (canvasRef.current)
          canvasRef.current.dataset.fluid = ok ? "webgl" : "fallback";
        kickRef.current();
      });
      canvas.dataset.fluid = fluidRef.current ? "webgl" : "fallback";
    }
    const fluidOk = !!fluidRef.current && !fluidLost.current;
    /* sinter heating (wave 145: above the pole fill, its consumer;
       it sat after render() when the consumer was the 2D dot pass):
       attention only; relaxation timestamp-derived (snap on wake,
       idle-stop safe) */
    const sn = sinter.current;
    const sdt = Math.min(250, Math.max(0, now - sn.last)); sn.last = now;
    let src: string | null = null, heatAt = 0;
    if (!reduced.current) { const hold = holdRef.current;
      if (hold && !selectedRef.current) { src = hold.id; heatAt = hold.since + SINTER_HOLD_MS; }
      else if (hoverRef.current && !selectedRef.current && !menuOpenRef.current && pointers.current.size === 0) {
        src = hoverRef.current; heatAt = predict.current.since + SINTER_DWELL_MS;
      } else if (sn.active && sn.discs.has(sn.active) &&
          (pinnedRef.current === sn.active || selectedRef.current === sn.active)) { src = sn.active; heatAt = sn.heatAt; }
    }
    sn.active = src; if (src) sn.heatAt = heatAt;
    if (src && now >= heatAt) {
      let disc = sn.discs.get(src);
      if (!disc) {
        disc = { heat: 0, born: now, lastHeat: now, relaxMs: SINTER_RELAX_MS };
        sn.discs.set(src, disc);
        if (sn.discs.size > SINTER_MAX) { /* oldest relaxes first */
          let oldest: SinterDisc | null = null;
          for (const [id, d] of sn.discs)
            if (id !== src && (!oldest || d.born < oldest.born)) oldest = d;
          if (oldest) oldest.relaxMs = Math.min(oldest.relaxMs, now - oldest.lastHeat + 4000); }
      }
      disc.heat = clamp(disc.heat + sdt / SINTER_RAMP_MS, 0, 1); disc.lastHeat = now; disc.relaxMs = SINTER_RELAX_MS;
    }
    const sinterEff = new Map<string, number>(); sn.busy = false;
    for (const [id, disc] of sn.discs) {
      const age = now - disc.lastHeat;
      const eff = disc.heat * (age < 15000 ? 1 : clamp(1 - (age - 15000) / Math.max(1, disc.relaxMs - 15000), 0, 1));
      if (eff < 0.02 && id !== src) { sn.discs.delete(id); continue; }
      const heating = id === src && now >= heatAt;
      if (heating && disc.heat < 1) sn.busy = true;
      sinterEff.set(id, eff);
    }


    /* fill poles unconditionally, hoisted above the fluid guard
       (wave 97 FALLBACK CRADLES): cradles are structure, so
       reduced motion keeps them and the no-WebGL / context-lost
       fallback paints the same plinths from the same buffer —
       inside the guard, a null fluidRef left poleBuf all-zero
       and the degraded body knew no city. z-gate fades a cradle
       as its city crosses the limb (no cradle through the body).
       WebGL path pays only the fill it already paid. */
    const pb = poleBuf.current;
    NODES.forEach((n, i) => {
      const p = project(NODE_VEC[n.id]);
      const m = CITY_MASS[n.id];
      pb[i * 4] = p.x; pb[i * 4 + 1] = p.y;
      /* SELECTED PLAZA RE-MAGNETIZES (wave 98): selection
         descended into the city but the pole tax stayed — the
         shader suppresses spikes by (1 - 0.62 * pole), so the
         one plaza being read was the flattest fluid on the
         disc (@GrokSet amp 1.000, spike factor 0.380, lift
         0.090 under its own panel). The selected node's amp
         now decays with the dive by the shader's own tax
         constant: amp *= (1 - 0.62 * dive) — at full dive
         @GrokSet amp 0.380, spike factor 0.764, lift 0.034;
         lightest city (m 0.3125) amp 0.6219 -> 0.2363, factor
         0.614 -> 0.854. Half-dive linear. Nothing selected at
         rest, factor 1: rest frame pixel-identical. Fallback
         plinths read the same pb amp, so the selected plinth
         dims 0.090 -> 0.034 under the sheet for free —
         declared, consistent. Hover never re-magnetizes:
         attention that has not committed keeps its cradle. */
      /* fusion first, selected re-magnetize after (wave 145):
         eff lerps amp from its mass value to the zfade ceiling;
         eff 0 (rest, reduced motion) is bit-identical */
      const zfade = clamp(p.z * 2.2, 0, 1);
      const amp0 = zfade * (0.45 + 0.55 * m);
      const eff = sinterEff.get(n.id) ?? 0;
      pb[i * 4 + 2] = (amp0 + (zfade - amp0) * eff) *
        (selectedRef.current === n.id ? 1 - 0.62 * dive : 1);
      pb[i * 4 + 3] = 58 - 32 * m;
    });
    /* verification readout (wave 145), written only on change;
       empty at rest so the rest DOM is identical */
    const sinterReadout = [...sinterEff].filter(([, e]) => e > 0.02)
      .map(([id, e]) => `${id}:${e.toFixed(2)}`).join(",");
    if (canvas.dataset.sinter !== sinterReadout)
      canvas.dataset.sinter = sinterReadout;
    if (fluidRef.current) {
      const stretchK = reduced.current ? 0 : 1;
      /* exchange splash (wave 104): decayed strength, exact 0
         at rest / between payments / reduced motion */
      const pay = payRef.current;
      const payStr = reduced.current ? 0 : payStrength(pay, now);
      fluidRef.current.render({
        w, h, cx, cy, R,
        time: reduced.current ? 7.3 : now / 1000,
        magX: (fX - cx) / R, magY: -(fY - cy) / R,
        magStr: fStr,
        magK: ferro.current.k,
        stretchX: clamp(vel.current.yaw * 14, -0.5, 0.5) * stretchK,
        stretchY: clamp(-vel.current.pitch * 14, -0.5, 0.5) * stretchK,
        /* the fluid turns with the world (wave 109): pattern is a
           function of q = p + uShift, so spike feature velocity is
           -d(shift)/d(angle); project() cities move +z per yaw rad
           and -z per pitch rad, so yaw shift must DECREASE with yaw
           (it increased: spikes counter-rotated, 52.7px shear per
           0.1 rad at R340). 2/3 = E[z] over the disc, the RMS-slip
           minimum (yaw 1.239 -> 0.236, pitch 0.320 -> 0.236);
           HOME-anchored so rest shift (0.407, 0.117) is exact. */
        shiftX: HOME.yaw * 0.55 - (2 / 3) * (rot.current.yaw - HOME.yaw),
        shiftY: HOME.pitch * 0.45 + (2 / 3) * (rot.current.pitch - HOME.pitch),
        dim: dive * 0.5,
        /* viscosity is the calendar (wave 97): authored
           denominator, never presentRef — a live present past
           2026.99 must not thin today's fluid; no reduced-motion
           special case (crank keys/wheel are ungated, forcing
           visc=1 would rewind cities over present-thick fluid) */
        visc: clamp((crank.current.year - POP_T0) / (POP_T1 - POP_T0), 0, 1),
        /* dwell orders the lattice (wave 102): uOrder is dwellF
           itself — not fStr (gain) and not strength (hover would
           order without stillness); reduced/focus gates are
           dwellF's own, keyboard dwell does not order, declared */
        order: dwellF,
        pay: [pay?.x ?? 0, pay?.y ?? 0, payStr, pay ? now - pay.at : 0],
        poles: poleBuf.current,
      });
    }

    /* emissive registry (reel 24 #11): emitters push screen-space
       discs here during the frame; composited after QUERY below */
    const emitters: { x: number; y: number; r: number; rgb: string; a: number }[] = [];
    const emit = (x: number, y: number, r: number, rgb: string, a: number) => {
      if (a > 0.01) emitters.push({ x, y, r, rgb, a: Math.min(a, 1) });
    };

    /* star dust in the paper — deep space behind the planet, the
       name plane and the orbit ring live in it. Deterministic
       field, drifts a touch against rotation for parallax, never
       inside the sphere. */
    {
      const drift = ((rot.current.yaw * 26) % w + w) % w;
      /* keep-out zones over the corner copy: a constellation chain
         drawn through the stats block read as a strikethrough on
         "TWEETS STUDIED", and dust behind the thesis competes with
         15px text. The backdrop owns the open paper; the corners
         own theirs. Mirrors the .hero-roleblock/.hero-stats
         geometry (4vw insets, >=1680 stage anchoring). */
      const stageInset = Math.max(w * 0.04, w >= 1680 ? w / 2 - 800 : 0);
      const cornerL = stageInset + Math.min(308, w * 0.26) + 30;
      const cornerR = w - stageInset - Math.min(300, w * 0.26) - 30;
      const inCorner = (x: number, y: number) =>
        w > 760 && y > h - 368 && (x < cornerL || x > cornerR);
      const stars: { x: number; y: number }[] = [];
      for (let i = 0; i < 150; i++) {
        const hx = ((Math.sin(i * 127.1) * 43758.5453) % 1 + 1) % 1;
        const hy = ((Math.sin(i * 311.7) * 12543.123) % 1 + 1) % 1;
        const sx = (hx * w + drift * (0.3 + hy * 0.7)) % w;
        const sy = hy * h;
        stars.push({ x: sx, y: sy });
        if (Math.hypot(sx - cx, sy - cy) < R * 1.04) continue;
        if (inCorner(sx, sy)) continue;
        const tw = reduced.current ? 0.7
          : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(now * 0.0011 + i * 2.39));
        const big = i % 17 === 0;
        ctx.beginPath();
        ctx.arc(sx, sy, big ? 1.9 : 1.1, 0, Math.PI * 2);
        ctx.fillStyle = i % 9 === 0
          ? `rgba(${LOUD},${0.5 * tw})` : `rgba(${INK},${0.34 * tw})`;
        ctx.fill();
        if (big) {
          ctx.beginPath();
          ctx.moveTo(sx - 5, sy); ctx.lineTo(sx + 5, sy);
          ctx.moveTo(sx, sy - 5); ctx.lineTo(sx, sy + 5);
          ctx.strokeStyle = `rgba(${INK},${0.22 * tw})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
      /* constellations: a few of the dust stars are joined into
         engraved star-chart chains, one model-green node per chain
         — the conversation pairing again, at backdrop scale. At
         1920 the sides of the stage were empty paper; the chains
         give the space around the planet structure without
         competing with it. Segments that would cross the sphere
         or stretch across the stage are dropped, so rotation
         parallax slides chains behind the limb instead of over it. */
      for (const chain of [[3, 41, 87, 122], [18, 63, 105, 140], [29, 72, 118, 55]]) {
        for (let s = 0; s < chain.length - 1; s++) {
          const A = stars[chain[s]], B = stars[chain[s + 1]];
          if (!A || !B) continue;
          if (Math.hypot(A.x - B.x, A.y - B.y) > w * 0.3) continue;
          const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
          if (Math.hypot(mx - cx, my - cy) < R * 1.1) continue;
          if (Math.hypot(A.x - cx, A.y - cy) < R * 1.06 ||
              Math.hypot(B.x - cx, B.y - cy) < R * 1.06) continue;
          if (inCorner(A.x, A.y) || inCorner(B.x, B.y) || inCorner(mx, my)) continue;
          ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y);
          ctx.strokeStyle = `rgba(${INK},0.26)`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        chain.forEach((idx, s) => {
          const P = stars[idx];
          if (!P || Math.hypot(P.x - cx, P.y - cy) < R * 1.08) return;
          if (inCorner(P.x, P.y)) return;
          ctx.beginPath();
          ctx.arc(P.x, P.y, 3.4, 0, Math.PI * 2);
          ctx.strokeStyle = s === 1
            ? `rgba(${LOUD},0.65)` : `rgba(${INK},0.45)`;
          ctx.lineWidth = 1;
          ctx.stroke();
        });
      }
    }

    /* ground shadow — the globe sits on the paper, not in a
       void; thrown along SUN_SHADOW (reel 24 #5), so it sits
       SE of the disc and needs less mass than the centred one */
    ctx.save();
    ctx.translate(cx + R * 0.12 * SUN_SHADOW.x, cy + R * 1.04 + R * 0.025 * SUN_SHADOW.y);
    ctx.scale(1, 0.16);
    const sh = ctx.createRadialGradient(0, 0, R * 0.1, 0, 0, R * 1.02);
    sh.addColorStop(0, "rgba(5,9,20,.26)");
    sh.addColorStop(0.7, "rgba(5,9,20,.11)");
    sh.addColorStop(1, "rgba(5,9,20,0)");
    ctx.fillStyle = sh;
    ctx.beginPath(); ctx.arc(0, 0, R * 1.02, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    /* No atmosphere halo (unslop tip 6: generic glow -> elegant
       gradient). The limb lifts off the paper via the directional
       body gradient + rim light below, not a radial bloom. */

    /* ORBITAL CONVERSATION — his research literally orbiting his
       world: a tilted ring carrying two bodies, ice human and
       azure model, travelling opposite directions and colliding
       elastically (ELASTIC TURN-TAKING, wave 6). Back half drawn
       before the sphere, front half after the cities. */
    const orbitTilt = -0.28;
    const orbitPoint = (t: number, off = 0) => {
      const rx = R * (w < 760 ? 1.07 : 1.24) + off, ry = R * (w < 760 ? 0.3 : 0.36) + off * 0.4;
      const ex = Math.cos(t) * rx, ey = Math.sin(t) * ry;
      return {
        x: cx + ex * Math.cos(orbitTilt) - ey * Math.sin(orbitTilt),
        y: cy + ex * Math.sin(orbitTilt) + ey * Math.cos(orbitTilt),
        depth: Math.sin(t),
      };
    };
    const pol = polTransmit(rot.current.yaw);
    const drawOrbit = (front: boolean) => {
      if (w < 520 && !front) { /* still draw: ring is the signature */ }
      for (const [off, col] of [[-3.2, INK], [3.2, LOUD]] as const) {
        for (let i = 0; i < 72; i++) {
          const t0 = (i / 72) * Math.PI * 2, t1 = ((i + 1.15) / 72) * Math.PI * 2;
          const a = orbitPoint(t0, off), b = orbitPoint(t1, off);
          if ((a.depth >= 0) !== front) continue;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(${col},${(front ? 0.34 : 0.16) *
            polGain(col === INK ? pol.human : pol.model) *
            cornerFade((a.x + b.x) / 2, (a.y + b.y) / 2, 0)})`;
          ctx.lineWidth = front ? 1.5 : 1.1;
          ctx.stroke();
        }
      }
      /* two bodies only: ice human, azure model, opposite
         directions, elastic collisions (turnStep) */
      const bodies = [orbit.current.human, orbit.current.model];
      for (let i = 0; i < 2; i++) {
        const t = bodies[i].ang;
        const pos = orbitPoint(t);
        if ((pos.depth >= 0) !== front) continue;
        const px2 = pos.x, py2 = pos.y;
        const loud = i === 1;
        const sc = (0.72 + 0.4 * Math.max(0, pos.depth)) * (w < 760 ? 0.8 : 1);
        const ahead = orbitPoint(t + 0.05);
        const tang = Math.atan2(ahead.y - pos.y, ahead.x - pos.x);
        /* packet lean, named so the shadow can counter-rotate
           against it (wave 141) */
        const prot = clamp(Math.sin(tang) * 0.5, -0.45, 0.45);
        ctx.save();
        ctx.translate(px2, py2);
        ctx.rotate(prot);
        ctx.scale(sc, sc);
        /* human packet brightness tracks its momentum: quiet
           after exchanges, bright when encouraged (wave 9) */
        const energy = (i === 0
          ? 0.45 + 0.55 * clamp(Math.abs(bodies[0].vel) / TURN_HUMAN_HOME, 0, 1)
          : 1) * polGain(i === 0 ? pol.human : pol.model);
        if (front) emit(px2, py2, 20 * sc, loud ? LOUD : INK,
          0.55 * energy * panelFade(px2, 17 * sc) * cornerFade(px2, py2, 17 * sc) * edgeFade(px2, 17 * sc));
        ctx.globalAlpha = (front ? 0.96 : 0.4) * energy * panelFade(px2, 17 * sc) *
          cornerFade(px2, py2, 17 * sc) * edgeFade(px2, 17 * sc);
        /* speech-bubble packet: rounded body + tail, typing dots.
           Slate glass body like the city pills, voice colour moved
           to rim + dots: solid ice/azure bodies were the brightest
           cartoon stickers on the hero against the engraved cities
           and clear glass (walker #48 / satellite #49, fourth
           surface). Dots are steady (wave 40): their size is the
           voice's Malus transmission through the yaw analyzer. */
        /* cast shadow along SUN_SHADOW (reel 24 #5): an offset
           fill of the bubble path, no shadowBlur pass — the
           blur fell straight down, a fourth shadow direction.
           Counter-rotated by the packet lean (wave 141, the
           satellite-gradient law #304): the offset sat inside
           the rotate, so screen direction was 54.011deg + prot
           (mean error 12.15deg, max lateral 1.12px) — the last
           consumer breaking "every cast shadow is
           k * SUN_SHADOW" in screen space. Magnitude 3.1 and
           silhouette rotation unchanged. */
        const bubble = (ox: number, oy: number) => {
          ctx.beginPath();
          ctx.roundRect(-15 + ox, -9.5 + oy, 30, 19, 8.5);
          ctx.moveTo(-4.5 + ox, 8.5 + oy); ctx.lineTo(1 + ox, 15 + oy);
          ctx.lineTo(5.5 + ox, 8.5 + oy);
          ctx.closePath();
        };
        const shA = Math.atan2(SUN_SHADOW.y, SUN_SHADOW.x) - prot;
        bubble(3.1 * Math.cos(shA), 3.1 * Math.sin(shA));
        ctx.fillStyle = "rgba(6,11,26,.22)";
        ctx.fill();
        bubble(0, 0);
        /* voice translucency (reel 24 #6): human packet
           transmits (.80), model packet opaque (.92) */
        ctx.fillStyle = loud ? "rgba(29,64,124,.92)" : "rgba(24,40,76,.8)";
        ctx.fill();
        /* rim + dots carry the voice: ice human, azure model —
           the legend read survives without the solid fill */
        ctx.strokeStyle = loud ? `rgba(${LOUD},.85)` : `rgba(${INK},.8)`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        for (let d = 0; d < 3; d++) {
          /* steady dots (wave 40): size/alpha is Malus
             transmission, the typing pulse timer is deleted */
          const tp = 0.25 + 0.75 * (i === 0 ? pol.human : pol.model);
          ctx.fillStyle = loud
            ? `rgba(${LOUD},${0.5 + 0.5 * tp})`
            : `rgba(${INK},${0.5 + 0.5 * tp})`;
          ctx.beginPath();
          ctx.arc(-7.5 + d * 7.5, -1.6 * tp, 2 + 0.7 * tp, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    };

    /* DOWNLINK WINDOW (wave 72): nearest city inside the swath
       this frame, computed once before either satellite pass.
       dataset.downlink is the readout — written only on change,
       "" when no link; packets never draw without a target. */
    const sdNow = satDir(orbit.current.ang);
    let downlink: { id: string; s: number; x: number; y: number } | null = null;
    if (sdNow.z > 0) {
      let bestDot = DOWNLINK_COS;
      for (const n of NODES) {
        const p = project(NODE_VEC[n.id]);
        if (p.z <= DOWNLINK_Z_MIN) continue;
        const dot = p.x * sdNow.x + p.y * sdNow.y + p.z * sdNow.z;
        if (dot > bestDot) {
          bestDot = dot;
          downlink = {
            id: n.id,
            s: clamp((dot - DOWNLINK_COS) / (1 - DOWNLINK_COS), 0, 1),
            x: cx + p.x * R,
            y: cy - p.y * R,
          };
        }
      }
    }
    const dlId = downlink?.id ?? "";
    if (canvas.dataset.downlink !== dlId) canvas.dataset.downlink = dlId;

    /* a small satellite on a higher, counter-tilted orbit — solar
       panels, blinking beacon; back pass before the sphere, front
       pass after the cities, same depth trick as the packets.
       Position/depth come from the real orbit vector (wave 72):
       one phase at every width, park verified clear of the
       name/cities at load and under reduced motion. */
    const drawSat = (front: boolean) => {
      const sd = sdNow;
      const sx = cx + SAT_R * R * sd.x;
      const sy = cy - SAT_R * R * sd.y;
      const depth = sd.z;
      if ((depth >= 0) !== front) return;
      /* faint orbit path, segmented so it can pay the same corner
         keep-out as the conversation ring */
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 6]);
      for (let i = 0; i < 72; i++) {
        const t0 = (i / 72) * Math.PI * 2, t1 = ((i + 1.15) / 72) * Math.PI * 2;
        if ((Math.sin(t0) >= 0) !== front) continue;
        const pt = (tt: number) => {
          const px2 = Math.cos(tt) * SAT_E1[0] + Math.sin(tt) * SAT_E2[0];
          const py2 = Math.cos(tt) * SAT_E1[1] + Math.sin(tt) * SAT_E2[1];
          return [cx + SAT_R * R * px2, cy - SAT_R * R * py2] as const;
        };
        const [ax, ay] = pt(t0), [bx, by] = pt(t1);
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by);
        ctx.strokeStyle = `rgba(${INK},${(front ? 0.15 : 0.09) *
          cornerFade((ax + bx) / 2, (ay + by) / 2, 0)})`;
        ctx.stroke();
      }
      ctx.setLineDash([]);
      /* scaled to the cities it flies over: at full size the wingspan
         (~80px) dwarfed a skyline cluster and read as a cartoon
         sticker on the limb, especially parked over Course Assistant
         in the home view */
      const sc = (0.8 + 0.5 * Math.max(0, depth)) * (w < 760 ? 0.82 : 1) * 0.74;
      ctx.save();
      ctx.translate(sx, sy);
      /* THE LEAN NEVER SNAPS (wave 139): bus leans toward the
         planet centre, saturating +-0.45. Screen offset is one
         fixed line, so an atan2 aim is bang-bang (+60/-120deg
         clamped) and snapped 51.57deg in one frame at the centre
         crossing; lean is instead odd and continuous in sd.x,
         zero over the disc centre (screen aim undefined there,
         upright is the honest pose), saturated wherever
         |cos u| >= 1/4 — the ramp spans the inner quarter of the
         orbit radius (|offset| <= 0.355R), 83.9% of the orbit
         byte-identical, parked/RM frame included */
      const rot = 0.45 * clamp(sd.x / (SAT_E1[0] / 4), -1, 1);
      ctx.rotate(rot);
      /* SATELLITE GRADIENTS OBEY THE SUN (wave 137): the panel/bus
         linear gradients were the only fixed-axis shading left on
         the site — every shadow, city face and fluid term obeys
         LIGHT_DIR/SUN_SHADOW, but these axes sat in the rotating
         frame, 47.3deg/28.9deg off-sun at the parked lean (rot
         saturates +-0.45, sweeping through 0 at the centre
         crossing since wave 139). Counter-rotate the
         gradient axis onto SUN_SHADOW; stops, axis lengths and
         centres unchanged, so mean colour is preserved exactly. */
      const sunA = Math.atan2(SUN_SHADOW.y, SUN_SHADOW.x) - rot;
      const sunX = Math.cos(sunA), sunY = Math.sin(sunA);
      ctx.scale(sc, sc);
      ctx.globalAlpha = (front ? 0.97 : 0.42) * panelFade(sx, 34 * sc) *
        cornerFade(sx, sy, 34 * sc) * edgeFade(sx, 34 * sc);
      /* Solar wings as framed cell grids, not flat green bars: the
         old solid panels + white stripes read as a barcode at hero
         scale. Ink-sage gradient, not the loud green — full-loud
         panels were the brightest rectangles on the hero, competing
         with the @GrokSet plate; the loud budget belongs to the
         plate/CTA/selected point, the satellite keeps only its
         beacon + window band. */
      for (const sgn of [-1, 1]) {
        const px = sgn > 0 ? 9 : -31;
        ctx.beginPath(); ctx.moveTo(sgn * 5, 0); ctx.lineTo(sgn * 10, 0);
        ctx.strokeStyle = `rgba(${INK},.85)`; ctx.lineWidth = 2; ctx.stroke();
        const grad = ctx.createLinearGradient(
          px + 11 - Math.hypot(11, 7) * sunX, -Math.hypot(11, 7) * sunY,
          px + 11 + Math.hypot(11, 7) * sunX, Math.hypot(11, 7) * sunY);
        grad.addColorStop(0, "#3f517a");
        grad.addColorStop(0.55, "#2b3b5e");
        grad.addColorStop(1, "#1c2844");
        ctx.beginPath(); ctx.roundRect(px, -7, 22, 14, 2);
        ctx.fillStyle = grad; ctx.fill();
        ctx.strokeStyle = `rgba(${INK},.45)`; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.strokeStyle = "rgba(220,242,255,.38)"; ctx.lineWidth = 0.8;
        for (let i = 1; i < 4; i++) {
          const gx = px + i * 5.5;
          ctx.beginPath(); ctx.moveTo(gx, -7); ctx.lineTo(gx, 7); ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px + 22, 0); ctx.stroke();
      }
      /* slate bus, same engraved family as the city towers it flies
         over: the near-white #eef8ff bus was the brightest object on
         the hero — a cartoon sticker west of the limb against the
         slate cities and clear glass (same flaw as the walker's
         LOUD torso, #48). Gradient + softer keyline keep the body
         separated from the wings; azure stays on the window band
         and beacon only. */
      const bus = ctx.createLinearGradient(
        -Math.hypot(6.5, 8) * sunX, -Math.hypot(6.5, 8) * sunY,
        Math.hypot(6.5, 8) * sunX, Math.hypot(6.5, 8) * sunY);
      bus.addColorStop(0, "#8ba3c9");
      bus.addColorStop(0.55, "#5d739c");
      bus.addColorStop(1, "#3c4e73");
      ctx.beginPath(); ctx.roundRect(-6.5, -8, 13, 16, 3.5);
      ctx.fillStyle = bus; ctx.fill();
      ctx.strokeStyle = `rgba(${INK},.5)`; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = `rgba(${LOUD},.9)`;
      ctx.fillRect(-6.5, -3, 13, 3.4);
      ctx.fillStyle = `rgba(${INK},.75)`;
      ctx.beginPath(); ctx.arc(0, 4.6, 1.7, 0, Math.PI * 2); ctx.fill();
      /* dish under the bus, aimed back at the planet, feed arm + tip */
      ctx.beginPath(); ctx.arc(0, 9.5, 5.4, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.strokeStyle = `rgba(${INK},.9)`; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 12.5); ctx.lineTo(0, 16.5);
      ctx.lineWidth = 1.2; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 17.4, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${INK},.9)`; ctx.fill();
      /* mast + blinking beacon */
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -12);
      ctx.strokeStyle = `rgba(${INK},.85)`; ctx.lineWidth = 1.4; ctx.stroke();
      const blink = reduced.current ? 1
        : 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(now * 0.004), 3);
      ctx.beginPath(); ctx.arc(0, -13.4, 2.3, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${LOUD},${blink})`; ctx.fill();
      ctx.restore();
      if (front) emit(sx + 13.4 * Math.sin(rot) * sc, sy - 13.4 * Math.cos(rot) * sc, 15 * sc, LOUD,
        0.6 * blink * panelFade(sx, 34 * sc) * cornerFade(sx, sy, 34 * sc) * edgeFade(sx, 34 * sc));
      /* DOWNLINK WINDOW (wave 72): packets only on a real pass —
         dish to plaza, strength s from swath depth. Fenced to
         alpha 0 while the panel is open or focus is within (the
         orbit freezes there; a frozen beam over the panel is
         clutter). Reduced motion: static dots, no travel. */
      if (front && downlink && !selectedRef.current && !focusWithin.current) {
        const { s, x: tx, y: ty } = downlink;
        const fade = panelFade(tx, 0) * cornerFade(tx, ty, 0) * edgeFade(tx, 0);
        const dishX = sx - 17.4 * Math.sin(rot) * sc, dishY = sy + 17.4 * Math.cos(rot) * sc;
        for (let k = 0; k < DOWNLINK_PACKETS; k++) {
          const ph = reduced.current ? k / DOWNLINK_PACKETS
            : (now / 900 + k / DOWNLINK_PACKETS) % 1;
          const px3 = dishX + (tx - dishX) * ph;
          const py3 = dishY + (ty - dishY) * ph;
          ctx.beginPath();
          ctx.arc(px3, py3, 1.6, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${LOUD},${DOWNLINK_ALPHA * s * fade *
            panelFade(px3, 2) * cornerFade(px3, py3, 2) * edgeFade(px3, 2)})`;
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(tx, ty, Math.max(10, R * 0.05), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${INK},${DOWNLINK_ALPHA * s * fade})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        emit(tx, ty, R * 0.09, LOUD, 0.4 * s * fade);
      }
    };
    /* back halves pass BEHIND the fluid: clip them out of the
       body disc (the fluid lives on the canvas underneath, so
       without this they would paint over the spikes) */
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.arc(cx, cy, R * 1.03, 0, Math.PI * 2, true);
    ctx.clip("evenodd");
    drawSat(false);
    drawOrbit(false);
    ctx.restore();

    /* body: the ferrofluid canvas underneath IS the world. Only
       the no-WebGL fallback paints here — a static glossy blob
       silhouette (wobbled outline, radial gloss, ice spec dot),
       dignified, never a broken page. */
    if (!fluidOk) {
      /* FALLBACK CRADLES + BREATHES IN PHASE (wave 97): the
         degraded body keeps the fluid's structure and clock.
         Outline phases are the shader wobble (Ferrofluid height
         silhouette: 0.045 sin(3ang+0.35t) + 0.035 sin(5ang-0.27t)
         + 0.02 sin(8ang+0.5t), px scaled by 1-wob at the limb)
         with ang = -a (screen y-down vs shader y-up) on the
         shader's own clock — reduced motion pins t = 7.3, the
         same frozen frame, so context loss changes the material,
         not the shape. Cradles: each front city's pole lift
         (pole * 0.09 in the shader) as an ice plinth — 3-stop
         radial gradient sampling the Gaussian amp*exp(-d2*invR2)
         at 0 / exp(-1) / exp(-4) out to radius 2R/sqrt(invR2),
         centre cy - pb*R because pole coords are y-up. Sum vs
         the shader's max is a declared approximation (second
         term <= 0.0087 alpha at >= 0.3 disc separation). Dive
         dim rides dimK (wave 129), matching the fluid. Clipped
         to the outline
         so no plinth spills past the limb. */
      const t = reduced.current ? 7.3 : now / 1000;
      const dimK = 1 - 0.225 * dive;
      ctx.beginPath();
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        const rr = R * (1 - 0.045 * Math.sin(a * 3 - 0.35 * t)
          - 0.035 * Math.sin(a * 5 + 0.27 * t)
          - 0.02 * Math.sin(a * 8 - 0.5 * t));
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.save();
      ctx.clip();
      const blob = ctx.createRadialGradient(
        cx - R * 0.312, cy - R * 0.43, R * 0.1, cx, cy, R * 1.05);
      blob.addColorStop(0, `rgba(${Math.round(27 * dimK)},${Math.round(44 * dimK)},${Math.round(82 * dimK)},1)`);
      blob.addColorStop(0.45, `rgba(${Math.round(10 * dimK)},${Math.round(18 * dimK)},${Math.round(38 * dimK)},1)`);
      blob.addColorStop(1, `rgba(${Math.round(4 * dimK)},${Math.round(6 * dimK)},${Math.round(15 * dimK)},1)`);
      ctx.fillStyle = blob;
      ctx.fill();
      const pb = poleBuf.current;
      for (let i = 0; i < 14; i++) {
        const amp = pb[i * 4 + 2];
        if (amp < 0.001) continue;
        const gx = cx + pb[i * 4] * R, gy = cy - pb[i * 4 + 1] * R;
        const gr = 2 * R / Math.sqrt(pb[i * 4 + 3]);
        const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
        g.addColorStop(0, `rgba(203,234,251,${0.09 * amp * dimK})`);
        g.addColorStop(0.5, `rgba(203,234,251,${0.09 * amp * 0.3679 * dimK})`);
        g.addColorStop(1, `rgba(203,234,251,${0.09 * amp * 0.0183 * dimK})`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.ellipse(cx - R * 0.36, cy - R * 0.495, R * 0.16, R * 0.07,
        -0.6, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(203,234,251,${0.35 * dimK})`;
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.06, 0, Math.PI * 2); ctx.clip();

    const arcPoint = (a: Vec, b: Vec, t: number): Vec => {
      const dot = clamp(a.x * b.x + a.y * b.y + a.z * b.z, -1, 1);
      const om = Math.acos(dot);
      if (om < 0.001) return a;
      const so = Math.sin(om);
      const ka = Math.sin((1 - t) * om) / so, kb = Math.sin(t * om) / so;
      /* lift the arc off the surface so it reads as a route, not a
         seam — scaled by arc length: at a flat 0.055 the long
         cross-links projected as straight laser spokes into the
         @GrokSet plate, the one shape a route over a sphere never
         takes. Longer routes climb higher and bow visibly; short
         zone hops stay near the surface. */
      const lift = 1 + (0.035 + 0.085 * Math.sin(om / 2)) * Math.sin(Math.PI * t);
      return {
        x: (a.x * ka + b.x * kb) * lift,
        y: (a.y * ka + b.y * kb) * lift,
        z: (a.z * ka + b.z * kb) * lift,
      };
    };
    const drawArc = (arc: Arc, rgb: string, alpha: number, width: number, off: number,
      dashPhase: number | null = null) => {
      const A = NODE_VEC[arc.a], B = NODE_VEC[arc.b];
      /* third-party city plazas: a strand bound elsewhere used to
         slash straight through the centred @GrokSet city at home
         view. Per-segment alpha now dips to near-nothing inside a
         plaza's radius and recovers past it, so routes pass behind
         cities they don't serve instead of ruling lines over them */
      const plazas: { x: number; y: number }[] = [];
      for (const n of NODES) {
        if (n.id === arc.a || n.id === arc.b) continue;
        const p = project(NODE_VEC[n.id]);
        if (p.z > 0.05) plazas.push({ x: cx + p.x * R, y: cy - p.y * R });
      }
      ctx.lineCap = "round";
      /* capillary neck from the route's true angular span */
      const span = Math.acos(clamp(
        A.x * B.x + A.y * B.y + A.z * B.z, -1, 1));
      const neck = dashPhase === null ? capNeck(span) : 1;
      let prev: { x: number; y: number } | null = null;
      let snap: { x: number; y: number } | null = null;
      for (let i = 0; i <= 42; i++) {
        const t = i / 42;
        const p = project(arcPoint(A, B, t));
        const liftR = R * (off ? 1 + off : 1);
        const sx = cx + p.x * liftR, sy = cy - p.y * liftR;
        if (p.z <= -0.02) {
          if (prev && dashPhase === null) snap = prev;
          prev = null; continue;
        }
        /* predicted arcs march in dashes (phase advances with
           time); real arcs pass dashPhase null and stay solid */
        if (prev && dashPhase !== null && (i + dashPhase) % 6 >= 3.5) {
          prev = { x: sx, y: sy };
          continue;
        }
        /* never in the room (wave 80): at copres exactly 0 the
           strand beads — square dither rhythm, every third
           segment skipped, prev still advancing so the rhythm
           doesn't smear. Dash already means predicted. */
        if (prev && arc.copres === 0 && i % 3 === 2) {
          prev = { x: sx, y: sy };
          continue;
        }
        if (prev) {
          const mx = (sx + prev.x) / 2, my = (sy + prev.y) / 2;
          let clear = 1;
          for (const q of plazas) {
            const d = Math.hypot(mx - q.x, my - q.y) / R;
            clear = Math.min(clear, clamp((d - 0.085) / 0.09, 0.08, 1));
          }
          /* taper both ends into the landing rings: a uniform-alpha
             strand reads as a straight laser rule across the sphere,
             strongest exactly where it should hand off to the city */
          const taper = 0.12 + 0.88 * clamp(Math.min(t, 1 - t) / 0.16, 0, 1);
          /* directed skew (wave 75): alpha redistributes toward the
             later-joining end, ceiling byte-identical (max factor
             1.00 at the sink), ties symmetric (factor 1). Cross-link
             paired strands share this drawArc, so human and model
             voices skew together — same direction in time. */
          const skew = arc.dir === 0 ? 1
            : DIR_SKEW_MIN + (1 - DIR_SKEW_MIN) *
              (arc.dir > 0 ? t : 1 - t);
          /* co-presence (wave 80): factor <= 1, ceiling
             byte-identical — nested arcs unchanged */
          const copresF = COPRES_FLOOR +
            (1 - COPRES_FLOOR) * arc.copres;
          /* meniscus fat at the droplets, necked at the middle;
             long bridges also fade at the neck (surface tension
             losing to span) */
          const bulge = Math.pow(Math.abs(2 * t - 1), 1.5);
          const prof = neck + (1 - neck) * bulge;
          const neckFade = CAP_NECK_ALPHA +
            (1 - CAP_NECK_ALPHA) * prof;
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y); ctx.lineTo(sx, sy);
          ctx.strokeStyle =
            `rgba(${rgb},${alpha * taper * clear * neckFade * skew * copresF})`;
          ctx.lineWidth = width * (0.55 + 0.75 * prof);
          ctx.stroke();
        }
        if (!prev && i > 0 && dashPhase === null && !snap)
          snap = { x: sx, y: sy };
        prev = { x: sx, y: sy };
      }
      /* snap droplet: one endpoint on the far side, the bridge
         broke at the limb — bead shrinks as that city recedes */
      if (snap && dashPhase === null) {
        const farZ = Math.min(project(A).z, project(B).z);
        if (farZ < 0) {
          const bead = width * 2.1 * clamp(1 + farZ / 0.55, 0, 1);
          if (bead > 0.4) {
            ctx.beginPath();
            ctx.arc(snap.x, snap.y, bead, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${rgb},${alpha * 0.85})`;
            ctx.fill();
          }
        }
      }
    };

    /* ERASE charge easing (snap under reduced motion); dataset
       readout is the gate-only proof, no visible chrome. Lived in
       the dot-loop setup; the dots are gone, the charge stays —
       arcs sever and cities sink on it. */
    {
      const er = erase.current;
      er.charge = reduced.current ? er.target
        : er.charge + (er.target - er.charge) * (1 - Math.pow(0.86, frameK));
      if (Math.abs(er.target - er.charge) < 0.005) er.charge = er.target;
      if (er.charge <= 0 && er.target <= 0) er.id = null;
      canvas.dataset.erase = er.id
        ? `${er.id}:${er.charge.toFixed(3)}` : "";
    }
    const eraseId = erase.current.id;
    const eraseCharge = erase.current.charge;

    /* erratic islets (wave 79): co-author knots offshore of the
       two papers, over the dot ocean and under the arcs/cities.
       Round beads, ice ink flat at the inclusion ceiling across
       the front hemisphere, fading only at the limb (z < 0.35)
       so the fringe never pops at the edge. */
    for (const e of ERRATICS) {
      const p = project(e.v);
      if (p.z <= 0.02) continue;
      ctx.fillStyle =
        `rgba(${INK},${ERRATIC_ALPHA * clamp(p.z / 0.35, 0.35, 1)})`;
      for (const knot of e.knots) {
        const kp = project(knot.v);
        if (kp.z <= 0) continue;
        ctx.beginPath();
        ctx.arc(cx + kp.x * R, cy - kp.y * R,
          knot.r * R / 340, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    /* arcs — the cross-links are the conversation itself (human ink
       one way, model green back), so they get an engraved-route
       treatment: a soft underlay bed, the paired strands on top,
       and a small ring where each route lands on its city. The
       other evidence arcs are single strands whose width/alpha
       scale with shared vocabulary (wave 64) — weight is the
       evidence, capped below the paired strands. */
    for (const arc of ARCS) {
      /* SAY IT BACK: a real arc from the quoted source to a
         ringing match goes lit with the existing treatment */
      const qsrc = quoteRef.current.source;
      const lit = focusIds.some((id) => arc.a === id || arc.b === id) ||
        (qsrc !== null &&
          ((arc.a === qsrc && quoteRef.current.hits.has(arc.b)) ||
           (arc.b === qsrc && quoteRef.current.hits.has(arc.a))));
      const arcDim = (!focusId || lit ? 1 : dimF) *
        (eraseId && (arc.a === eraseId || arc.b === eraseId)
          ? 1 - eraseCharge : 1);
      if (arc.cross) {
        drawArc(arc, LOUD, (lit ? 0.14 : 0.07) * arcDim, lit ? 6 : 4.5, 0);
        drawArc(arc, INK, (lit ? 0.8 : 0.38) * arcDim, lit ? 2 : 1.5, -0.012);
        drawArc(arc, LOUD, (lit ? 0.95 : 0.55) * arcDim, lit ? 2 : 1.5, 0.012);
        for (const id of [arc.a, arc.b]) {
          const p = project(NODE_VEC[id]);
          if (p.z <= 0.05) continue;
          ctx.beginPath();
          ctx.arc(cx + p.x * R, cy - p.y * R, 4.6, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${LOUD},${(lit ? 0.85 : 0.5) * arcDim * clamp(p.z * 2, 0, 1)})`;
          ctx.lineWidth = 1.3;
          ctx.stroke();
        }
      } else {
        drawArc(arc, lit ? LOUD : INK,
          lit ? 0.65 : (0.18 + 0.045 * (arc.shared - 3)) * arcDim,
          lit ? 1.8 : 1.0 + 0.22 * (arc.shared - 3), 0);
      }
    }

    /* SECOND PLUCK echo (wave 70): a dither pulse travels each
       evidence arc from the plucked city to the answering
       partner, staggered ECHO_STEP_MS, plaza ring on arrival;
       alpha capped below prediction rank-1 so an answer never
       reads as a forecast. Reduced motion: static brighten. */
    if (pluckEcho.current) {
      const echo = pluckEcho.current;
      const age = performance.now() - echo.t0;
      const total = echoSpanMs(echo.partners) + 420;
      if (age > total) pluckEcho.current = null;
      else echo.partners.forEach((partner, k) => {
        const local = age - k * ECHO_STEP_MS;
        if (local < 0) return;
        const arc = ARCS.find((a) =>
          (a.a === echo.from && a.b === partner.id) ||
          (a.b === echo.from && a.a === partner.id));
        if (!arc) return;
        if (reduced.current) {
          if (local < 300)
            /* echo rings now — co-present by definition */
            drawArc({ ...arc, dir: 0, copres: 1 }, LOUD, echoAlphaOf(partner.shared) * (1 - local / 300), 2, 0);
          return;
        }
        const A = NODE_VEC[echo.from], B = NODE_VEC[partner.id];
        const travel = echoTravelMs(partner.shared);
        const head = clamp(local / travel, 0, 1);
        for (let d = 0; d < 5; d++) {
          const t = head - d * 0.045;
          if (t < 0 || t > 1) continue;
          const p = project(arcPoint(A, B, t));
          if (p.z <= -0.02) continue;
          ctx.beginPath();
          ctx.arc(cx + p.x * R, cy - p.y * R, 2.6 - d * 0.4,
            0, Math.PI * 2);
          ctx.fillStyle =
            `rgba(${d === 0 ? INK : LOUD},${echoAlphaOf(partner.shared) * (1 - d / 5)})`;
          ctx.fill();
        }
        if (local >= travel) {
          const ringAge = (local - travel) / 420;
          const p = project(B);
          if (ringAge < 1 && p.z > 0.05) {
            ctx.beginPath();
            ctx.arc(cx + p.x * R, cy - p.y * R,
              6 + ringAge * 16, 0, Math.PI * 2);
            ctx.strokeStyle =
              `rgba(${LOUD},${echoAlphaOf(partner.shared) * (1 - ringAge)})`;
            ctx.lineWidth = 1.4;
            ctx.stroke();
          }
        }
      });
    }

    /* next-token prediction: after a 600ms dwell on a city (hover
       or keyboard focus), up to three dashed arcs bloom to its
       real relations, ranked by the learned scorer — cross-link
       partner loudest at the prior, reordered by the visitor's
       own committed clicks. Never at rest or under the menu;
       panel-open they stand static behind the card so a pruned
       arc withers in view. Alphas stay visibly below the lit solid
       cross-links (0.8–0.95) so predicted never reads as real.
       Temperature is invisible physics: spin the globe fast and
       the margin alphas flatten toward equal (the model is unsure
       while the world moves); release and they re-sharpen as it
       settles. Reduced motion pins the temperature at zero and
       gets static dashes — order still learns, nothing pulses. */
    {
      const speed = Math.hypot(vel.current.yaw, vel.current.pitch);
      const tempTarget = reduced.current ? 0 : clamp(speed / 0.016, 0, 1);
      spinTemp.current += (tempTarget - spinTemp.current) *
        (1 - Math.pow(tempTarget > spinTemp.current ? 0.6 : 0.975, frameK));
      if (spinTemp.current < 0.001) spinTemp.current = 0;
      /* Panel open, the same prediction stands behind the card
         (static dashes — the loop still idle-stops) so a pruned
         chip's arc can wither to the alpha floor where the eye
         can see it; survivors re-rank into the freed alphas. */
      const panelPid = selectedRef.current;
      const pid = panelPid ?? hoverRef.current ??
        (spinTemp.current > 0.04 ? predict.current.id : null);
      const dwellMs = now - predict.current.since;
      /* one arc system at a time: the QUERY fan owns the surface
         while armed/flash, the prediction fan stands down */
      const queryFan = query.current.phase === "armed" ||
        query.current.phase === "flash";
      if (pid && !menuOpenRef.current && !queryFan && (panelPid ||
          (predict.current.id === pid &&
          (dwellMs >= 600 || spinTemp.current > 0.04)))) {
        const ramp = panelPid || spinTemp.current > 0.04 ? 1
          : clamp((dwellMs - 600) / 300, 0, 1);
        const targets = predictTargets(pid, learn.current);
        const survivors = targets.filter(
          (tid) => !prunedRef.current.has(`${pid}>${tid}`));
        const flat = fanAlphas(pid, survivors, learn.current);
        const mean = flat.reduce((a, b) => a + b, 0) / Math.max(1, flat.length);
        const shown = flat.map((a) => a + (mean - a) * spinTemp.current * 0.85);
        let rank = 0;
        targets.forEach((tid) => {
          const key = `${pid}>${tid}`;
          let alpha: number;
          if (prunedRef.current.has(key)) {
            const anim = pruneAnim.current;
            alpha = anim && anim.key === key && !reduced.current
              ? anim.from + (0.16 - anim.from) *
                clamp((now - anim.start) / 450, 0, 1)
              : 0.16;
          } else {
            alpha = shown[rank] ?? 0.16;
            fanAlphaRef.current.set(key, alpha * ramp);
            rank += 1;
          }
          const loud = !prunedRef.current.has(key) && rank === 1;
          drawArc({ id: `predict>${tid}`, a: pid, b: tid, cross: false, shared: 0, dir: 0, copres: 1 },
            loud ? LOUD : INK, alpha * ramp, loud ? 1.8 : 1.2, 0,
            reduced.current || panelPid ? 0 : Math.floor(now / 110) % 6);
          const p = project(NODE_VEC[tid]);
          if (p.z > 0.05) {
            ctx.beginPath();
            ctx.arc(cx + p.x * R, cy - p.y * R, 5.5, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(${loud ? LOUD : INK},${alpha * ramp * clamp(p.z * 2, 0, 1)})`;
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
        });
        if (!reduced.current && !panelPid && ramp >= 1 && survivors.length &&
            pointers.current.size === 0 &&
            now - predict.current.lastPulse >= 2500) {
          predict.current.lastPulse = now;
          pulses.current.push({
            arc: { id: `predict>${survivors[0]}`, a: pid, b: survivors[0], cross: false, shared: 0, dir: 0, copres: 1 },
            t: 0, v: 0.007, loud: true, flip: false,
          });
        }
      }
    }

    /* pulses riding the arcs: ink one way (human), green back (model) */
    pulses.current = pulses.current.filter((p) => p.t <= 1.05);
    for (const p of pulses.current) {
      p.t += p.v * frameK;
      for (let k = 0; k < 5; k++) {
        const tt = p.flip ? 1 - p.t + k * 0.014 : p.t - k * 0.014;
        if (tt < 0 || tt > 1) continue;
        const v = arcPoint(NODE_VEC[p.arc.a], NODE_VEC[p.arc.b], tt);
        const pr = project(v);
        if (pr.z <= 0) continue;
        const fade = (1 - k / 5) * 0.95 * (p.gain ?? 1);
        if (k === 0) {
          /* emissive head (reel 24 #11): the painted halo disc is
             deleted; the registry blooms the head instead */
          emit(cx + pr.x * R, cy - pr.y * R, 16, p.loud ? LOUD : INK, 0.8 * (p.gain ?? 1));
        }
        ctx.beginPath();
        ctx.arc(cx + pr.x * R, cy - pr.y * R, k === 0 ? 3.6 : 2.4, 0, Math.PI * 2);
        ctx.fillStyle = p.loud ? `rgba(${LOUD},${fade})` : `rgba(${INK},${fade})`;
        ctx.fill();
        if (k === 0) {
          ctx.beginPath();
          ctx.arc(cx + pr.x * R, cy - pr.y * R, 1.5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(238,248,255,${0.95 * (p.gain ?? 1)})`;
          ctx.fill();
        }
      }
    }

    /* backchannel ripples: ice ring expanding from the tap,
       600ms ease-out; reduced motion never spawns one */
    ripples.current = ripples.current.filter((r) => now - r.start < 600);
    for (const r of ripples.current) {
      const t = (now - r.start) / 600, ease = 1 - (1 - t) * (1 - t);
      ctx.beginPath();
      ctx.arc(r.x, r.y, 8 + ease * 72, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${INK},${0.55 * (1 - t)})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    ctx.restore();

    /* mini cities — towers standing along the local normal, ink
       silhouettes with green lit windows, depth-scaled, far cities
       drawn first. The plate city is green; the NOW city gets a green
       beacon tower. Backside cities refract as inclusions (wave 67). */
    const cityOrder = NODES
      .map((n) => ({ n, p: project(NODE_VEC[n.id]) }))
      .filter((c) => c.p.z > 0.015)
      .sort((a, b) => a.p.z - b.p.z);
    for (const { n, p: cp } of cityOrder) {
      const isFocus = focusId === n.id;
      const grow = cityGrow.current[n.id] || 0;
      /* limb sink: towers stand along the normal, so a city near
         the limb throws its skyline OUTSIDE the disc silhouette —
         at full fade/height the plate city read as a saturated
         green fringe sticking off the planet's edge (far-side
         drag, 2026-12-16). Fade and height now fall off over a
         wider z band so limb skylines hug the rim and sink into
         the limb shading; front-hemisphere cities (z > .3) are
         unchanged. */
      const fade = clamp((cp.z - 0.03) / 0.27, 0, 1) *
        (!focusKeep || focusKeep.has(n.id) ? 1 : 0.45 + dimF * 0.5);
      /* incident light (reel 24 #5): cast shadows exist only
         where the sun actually falls — full on the day side,
         dying across the terminator, gone on the night side
         where city windows carry the read instead */
      const incident = incidentOf(cp);
      /* local time (wave 33): solar in [-1,1] from the rotated
         city vector; human occupancy follows it, model occupancy
         never does. Beacon intensity rides the same solar. */
      const solar = cp.x * LIGHT_DIR.x + cp.y * LIGHT_DIR.y
        + cp.z * LIGHT_DIR.z;
      const life = popLife(spanOf(n, presentRef.current), crank.current.year);
      /* crossed polarizers (wave 40): yaw is the analyzer, so
         window occupancy per voice also passes Malus — rotate
         45deg and one voice's windows extinguish planet-wide */
      const pol = polTransmit(rot.current.yaw);
      const occH = humanOcc(solar) * life * polGain(pol.human);
      const occM = MODEL_OCC * (0.35 + 0.65 * life) * polGain(pol.model);
      const beacon = beaconI(solar) * life;
      const lamp = lampK(solar, life);
      /* NOLLI: only the descended city inverts, on the dive ramp */
      const nolli = selectedRef.current === n.id ? dive : 0;
      const streetK = 1 + NOLLI_STREET * nolli;
      /* skyline lag (wave 55): towers/streets/trees sway, the
         plaza disc and pill never do */
      const lag = cityLag.current[n.id] ?? { x: 0, y: 0 };
      if (isFocus) {
        /* static ring — no breathing/pulsing indicators (unslop tip 3) */
        ctx.beginPath();
        ctx.arc(cx + cp.x * R, cy - cp.y * R,
          (n.tier === 1 ? 30 : 24) * (0.6 + 0.4 * cp.z), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${LOUD},${0.5 * fade})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        emit(cx + cp.x * R, cy - cp.y * R, 26, LOUD, 0.45 * fade);
      }
      /* plaza in the city's own tangent plane: the projected
         east/north basis foreshortens and rotates the ground disc
         exactly as the towers' bases are spread, so plaza, streets
         and trees stay glued to the skyline at the limb and the
         poles instead of floating as a screen-space ellipse. The
         rim fades out (radial gradient, no hard plate edge) and a
         soft cast shadow is thrown down-right in ground space,
         away from the upper-left light. Radius is in surface units
         so it tracks the tower footprint at any zoom. */
      const pe = project(CITY_BASIS[n.id].east);
      const pn = project(CITY_BASIS[n.id].north);
      {
        const px0 = cx + cp.x * R, py0 = cy - cp.y * R;
        const pr = plazaR(n, R);
        /* ground plane belongs ON the surface: plaza disc, shadow,
           streets and trees clip to the planet disc, so a limb city
           no longer spills its plaza past the silhouette like a
           sticker peeling off. Towers (drawn after, unclipped) still
           stand along the normal past the limb — that fringe is the
           tiny-planet read; the ground spilling is not. */
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
        const ground = (ox: number, oy: number) => {
          ctx.setTransform(
            dpr * pe.x * pr, dpr * -pe.y * pr,
            dpr * pn.x * pr, dpr * -pn.y * pr,
            dpr * (px0 + ox), dpr * (py0 + oy));
        };
        /* cast shadow along SUN_SHADOW (reel 24 #5), shaped by
           the ground plane, gated by incident light; the disc
           widens as the light dies (penumbra, not a blob) */
        ground(pr * 0.42 * SUN_SHADOW.x, pr * 0.42 * SUN_SHADOW.y);
        const shR = 1.12 * (1 + 0.25 * (1 - incident));
        const shg = ctx.createRadialGradient(0, 0, 0.1, 0, 0, shR);
        shg.addColorStop(0, `rgba(5,9,20,${0.3 * fade * incident})`);
        shg.addColorStop(1, "rgba(5,9,20,0)");
        ctx.fillStyle = shg;
        ctx.beginPath(); ctx.arc(0, 0, shR, 0, Math.PI * 2); ctx.fill();
        ground(0, 0);
        const pg = ctx.createRadialGradient(0, 0, 0.55, 0, 0, 1);
        pg.addColorStop(0, n.plate
          ? `rgba(92,161,255,${0.13 * fade})` : `rgba(120,150,210,${0.19 * fade})`);
        pg.addColorStop(0.82, n.plate
          ? `rgba(92,161,255,${0.08 * fade})` : `rgba(120,150,210,${0.12 * fade})`);
        pg.addColorStop(1, n.plate ? "rgba(92,161,255,0)" : "rgba(120,150,210,0)");
        ctx.fillStyle = pg;
        ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = n.plate
          ? `rgba(${LOUD},${0.5 * fade})` : `rgba(${INK},${0.3 * fade})`;
        ctx.lineWidth = 1.1 / pr;
        ctx.beginPath(); ctx.arc(0, 0, 0.97, 0, Math.PI * 2); ctx.stroke();
        ground(lag.x, lag.y); /* ring streets/lamps/trees lag (wave 55) */
        /* ring streets at the occupied radii (wave 85): the
           ground draws the plan the towers stand on — body /
           tags / authors rings — instead of the old block grid
           the ring plan no longer sits in. Same alpha as the
           chords they replace; avenue cross/lamps stay. */
        ctx.strokeStyle = `rgba(${INK},${0.11 * streetK * fade})`;
        ctx.lineWidth = 1.4 / pr;
        ctx.beginPath();
        for (const rr of (n.authors ? RING_RADII_AUTHORS : RING_RADII_PLAIN)) {
          ctx.moveTo(rr, 0);
          ctx.arc(0, 0, rr, 0, Math.PI * 2);
        }
        ctx.stroke();
        ctx.strokeStyle = `rgba(${INK},${0.2 * streetK * fade})`;
        ctx.lineWidth = 2.4 / pr;
        if (LANE_EXCLUDED.has(n.id)) {
          /* Finale fence (wave 88 amendment): skills/contact
             keep the generic cross/lamps/dashed plan — bearing
             pinned 0, no concurrency claim, but not stripped
             bare for a fence that exists to avoid inventing
             one. Real cities pave avenues below; discord's
             bareness is the honest zero. */
          ctx.beginPath();
          ctx.moveTo(-0.97, 0); ctx.lineTo(0.97, 0);
          ctx.moveTo(0, -0.97); ctx.lineTo(0, 0.97);
          ctx.stroke();
          /* avenue lamps: lit dots down both avenues, the street
             lighting that sells the grid at hero scale where the
             street lines themselves go sub-pixel. Each lamp breathes
             on its own seeded phase — static lamps made the plan
             city (the centred/descent view, the one you stare at)
             the only dead-lit city on the disc. Street lighting,
             not windows: lamps keep breathing while the window
             voices follow local time (wave 33). */
          for (let i = -5; i <= 5; i++) {
            if (i === 0) continue;
            const o = i * 0.17;
            for (const [lx, ly] of [[o, 0.045], [o, -0.045], [0.045, o], [-0.045, o]] as const) {
              const lampFlick = reduced.current ? 1
                : 0.72 + 0.28 * Math.sin(now * 0.0016 + (lx + ly) * 23 + i * 1.7);
              ctx.beginPath(); ctx.arc(lx, ly, 1.7 / pr, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(203,234,251,${Math.min(1, 0.5 * streetK) * fade * lampFlick * lamp})`; ctx.fill();
            }
          }
          ctx.strokeStyle = `rgba(220,242,255,${0.45 * fade})`;
          ctx.lineWidth = 1 / pr;
          ctx.setLineDash([4 / pr, 4 / pr]);
          ctx.beginPath(); ctx.moveTo(-0.97, 0); ctx.lineTo(0.97, 0); ctx.stroke();
          ctx.setLineDash([]);
        } else {
          /* CONCURRENT AVENUES (wave 88): one avenue per city
             lived in simultaneously, from r=0.16 (clear of the
             signature tower) to r=len at the true bearing.
             Stroked per avenue, never one shared path —
             overlapping subpaths don't composite, and the
             near-parallel stems (skillopt 5.0/6.2deg,
             ucsc-research 155.2/156.4deg) only read brighter
             where they merge if each stroke lands separately.
             Lamps sit on the centreline at the occupied ring
             radii — street intersections — phase from avenue
             index + ring radius. 96 lamps planet-wide replace
             the 560-lamp grid: calmer, not busier. */
          const radii = n.authors ? RING_RADII_AUTHORS : RING_RADII_PLAIN;
          AVENUE_GEOM[n.id].forEach((av, ai) => {
            const ca = Math.cos(av.ang), sa = Math.sin(av.ang);
            ctx.beginPath();
            ctx.moveTo(ca * 0.16, sa * 0.16);
            ctx.lineTo(ca * av.len, sa * av.len);
            ctx.stroke();
            for (const rr of radii) {
              if (rr >= av.len - 0.03) continue;
              const lampFlick = reduced.current ? 1
                : 0.72 + 0.28 * Math.sin(now * 0.0016 + ai * 1.7 + rr * 23);
              ctx.beginPath(); ctx.arc(ca * rr, sa * rr, 1.7 / pr, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(203,234,251,${Math.min(1, 0.5 * streetK) * fade * lampFlick * lamp})`; ctx.fill();
            }
          });
        }
        /* plaza trees ring the rim, in ground space */
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2 + Math.PI / 9;
          /* wave 88: no tree planted in an avenue — within
             3deg of a spoke the dot sits inside the stroke
             (education->tutor passes 1.7deg from a tree) */
          if (AVENUE_GEOM[n.id].some((av) =>
            Math.abs(Math.atan2(Math.sin(a - av.ang),
              Math.cos(a - av.ang))) < Math.PI / 60)) continue;
          const tx2 = Math.cos(a) * 0.86, ty2 = Math.sin(a) * 0.86;
          ctx.beginPath(); ctx.arc(tx2, ty2, 2.6 / pr, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${LOUD},${0.55 * fade})`; ctx.fill();
          ctx.beginPath(); ctx.arc(tx2 - 0.8 / pr, ty2 - 0.8 / pr, 1.1 / pr, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(92,161,255,${0.8 * fade})`; ctx.fill();
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.restore();
      }
      const towers = CITIES[n.id]
        .map((t) => ({ t, p: project(t.base) }))
        .filter((x) => x.p.z > 0)
        .sort((a, b) => a.p.z - b.p.z);
      for (const { t, p } of towers) {
        const bx = cx + p.x * R + lag.x, by = cy - p.y * R + lag.y;
        let hScale = (0.24 + 0.76 * clamp(p.z * 1.6, 0, 1)) * (1 + 0.24 * grow) * (0.45 + 0.55 * life) * eraseSink(n.id, eraseId, eraseCharge);
        let top = project({ x: t.base.x * (1 + t.h * hScale), y: t.base.y * (1 + t.h * hScale), z: t.base.z * (1 + t.h * hScale) });
        let tx = cx + top.x * R + lag.x * (1 + LAG_LEAN),
          ty = cy - top.y * R + lag.y * (1 + LAG_LEAN);
        /* backdrop-name keep-out, sixteenth surface of mistake #13:
           the pills shelf clear of the inner letters, but the limb
           cities themselves stood over them — UC Santa Cruz towers
           ate ERCEVIK's E lower stem at 1024/1440/1920 and
           SkillOptimizer's grazed BERAT's T foot, the skyline
           fragmenting the word the pills were shelved to protect.
           A tower intruding into either word zone inside the cap
           band (geometry mirrors nameKeepOut) sinks toward its base
           and fades by intrusion depth, so rotation slides the
           skyline under the letters instead of through them.
           Focused/selected city exempt — descent ghosts the name
           itself (--dive), and the sink eases out with the dive. */
        let nameK = 0;
        if (!isFocus && selectedRef.current !== n.id && h > 520 &&
            w >= 761 && !(w < 921 && w / h < 0.9)) {
          const font = w <= 1100 ? w * 0.07 : w * 0.083;
          const baseline = Math.max(76, h * 0.09) + font * 0.87;
          const capTop = baseline - font * 0.72;
          const vOver = Math.min(Math.max(by, ty), baseline) -
            Math.max(Math.min(by, ty), capTop);
          if (vOver > 0) {
            const halfW = Math.max(3, t.w * R * (0.45 + 0.55 * p.z)) * 0.5;
            const x0 = Math.min(bx, tx) - halfW, x1 = Math.max(bx, tx) + halfW;
            const zones: [number, number][] = [
              [w * (w <= 1100 ? 0.15 : 0.1), w * (w <= 1100 ? 0.404 : 0.381)],
              [w * (w <= 1100 ? 0.648 : 0.606), w * 0.98],
            ];
            let depth = 0;
            for (const [z0, z1] of zones)
              depth = Math.max(depth,
                Math.min(Math.min(x1, z1) - Math.max(x0, z0), vOver));
            nameK = clamp(depth / 28, 0, 1) * (1 - dive);
          }
        }
        if (nameK > 0) {
          hScale *= 1 - 0.55 * nameK;
          top = project({ x: t.base.x * (1 + t.h * hScale), y: t.base.y * (1 + t.h * hScale), z: t.base.z * (1 + t.h * hScale) });
          tx = cx + top.x * R + lag.x * (1 + LAG_LEAN);
          ty = cy - top.y * R + lag.y * (1 + LAG_LEAN);
        }
        const depth = 0.45 + 0.55 * p.z;
        const wpx = Math.max(3, t.w * R * depth);
        let px = -(ty - by), py = tx - bx;
        const pl = Math.hypot(px, py) || 1;
        px = (px / pl) * wpx * 0.5; py = (py / pl) * wpx * 0.5;
        /* per-tower limb fade on top of the city fade: alpha keyed
           to the city centre left the outer towers of a limb city
           (own z ~0, projected past the silhouette) at ~40% ink —
           the saturated fringe still sticking off the rim at
           768/1920 after the city-level sink. Each tower now
           dissolves over its own z band; front cities (z > .19)
           are unchanged. */
        const alpha = (0.6 + 0.4 * p.z) * fade *
          clamp((p.z - 0.015) / 0.17, 0, 1) * (1 - 0.72 * nameK);
        /* two-tone front: sunlit left half, shaded right half, dark
           side face, pale roof — the tower reads as a solid with
           light on it, not a flat bar */
        /* warm sandstone: a step deeper than the paper tone — at hero
           scale the paler stone washed out and skylines read as
           rubble; sandstone faces + dark side + green windows keep
           each city a readable silhouette */
        /* plate city: pale mint-stone lit face (toward the paper,
           like the sandstone lit face), loud mid-green shade, deep
           side, near-white mint roof. The earlier all-saturated
           greens sat at one luminance, so at hero/descent scale the
           towers read as flat slabs next to the modelled stone
           cities; the pale lit face is what carries the modelling,
           the shade/side keep it the loud city. */
        /* non-plate lit face a full step deeper and bluer than the
           old pale stone (172/184/226): on the midnight field the
           pale faces blew out to near-white, so limb cities read
           as ice shards/fallen dominoes next to the modelled blue
           plate city. Blue stone keeps the modelling (lit > shade
           > side) and the plate stays the loudest city. */
        const voidK = 1 - NOLLI_VOID * nolli;
        const litCol = n.plate
          ? `rgba(${Math.round((104 + t.shade * 26) * voidK)},${Math.round((150 + t.shade * 30) * voidK)},${Math.round((238 + t.shade * 14) * voidK)},${alpha})`
          : `rgba(${Math.round((126 + t.shade * 22) * voidK)},${Math.round((150 + t.shade * 20) * voidK)},${Math.round((212 + t.shade * 18) * voidK)},${alpha})`;
        /* plate shade/side sit in the sandstone luminance band
           (shade ~116-140, side ~74) shifted green — the earlier
           16/124 and 7/78 were far darker than every stone face,
           so at descent the plate towers collapsed into saturated
           slabs with invisible windows while stone cities modelled */
        const shadeCol = n.plate
          ? `rgba(${Math.round((44 + t.shade * 20) * voidK)},${Math.round((92 + t.shade * 24) * voidK)},${Math.round((176 + t.shade * 26) * voidK)},${alpha})`
          : `rgba(${Math.round((72 + t.shade * 18) * voidK)},${Math.round((94 + t.shade * 20) * voidK)},${Math.round((158 + t.shade * 22) * voidK)},${alpha})`;
        const sideCol = n.plate
          ? `rgba(${Math.round((30 + t.shade * 14) * voidK)},${Math.round((64 + t.shade * 18) * voidK)},${Math.round((140 + t.shade * 22) * voidK)},${alpha})` : `rgba(${Math.round(38 * voidK)},${Math.round(58 * voidK)},${Math.round(96 * voidK)},${alpha * 0.95})`;
        const roofCol = n.plate
          ? `rgba(${Math.round(230 * voidK)},${Math.round(240 * voidK)},${Math.round(255 * voidK)},${alpha})` : `rgba(${Math.round(166 * voidK)},${Math.round(194 * voidK)},${Math.round(240 * voidK)},${alpha})`;
        const dep = wpx * 0.42 * clamp(p.z * 1.5, 0, 1);
        /* Plan view under foreshortening: a tower near the disc
           centre points its axis at the viewer, so base->top
           collapses to a few px and the front faces degenerate
           into randomly-rotated slivers — the centred @GrokSet
           city read as green confetti at home and as pixel
           rubble on descent. Below ~0.3 foreshortening the
           honest drawing is the rooftop in plan: footprint in
           the city's east/north ground basis, parapet inset,
           plant box, cast shadow — a city seen from above,
           matching the plaza streets already drawn in plan.
           Plan fades in under the faces from fore 0.45 and
           takes over below 0.3 — no pop while dragging a city
           across the disc. The descended (focused) city parks
           off-centre at fore ~0.55 where zoomed faces still
           overlap into rubble, so focus shifts the band up:
           descending settles into the city plan, streets and
           rooftops, instead of a saturated slab pile. */
        const fore = Math.hypot(tx - bx, ty - by) / Math.max(1, t.h * hScale * R);
        const planHi = isFocus ? 0.75 : 0.45;
        const planLo = isFocus ? 0.55 : 0.3;
        if (fore < planHi) {
          ctx.globalAlpha = clamp((planHi - fore) / (planHi - planLo), 0, 1);
          const hs = 0.85 + clamp(t.h, 0, 0.25) * 1.4;
          /* footprint a fifth narrower than the face width: at
             0.58/0.5 the plan roofs of 12-15 towers in one plaza
             overlapped into a single amoeba — streets, walls and
             shadows all buried under neighbouring roofs, the
             centred city reading as rubble/chips zoomed in.
             Narrower roofs let the avenue grid and plaza show
             between towers; the deeper wall step below keeps
             the height the roof area gave up. */
          const exx = pe.x * wpx * 0.46 * hs, exy = -pe.y * wpx * 0.46 * hs;
          const nyx = pn.x * wpx * 0.4 * hs, nyy = -pn.y * wpx * 0.4 * hs;
          const quad = (s: number, ox: number, oy: number) => {
            ctx.beginPath();
            ctx.moveTo(tx + ox - exx * s - nyx * s, ty + oy - exy * s - nyy * s);
            ctx.lineTo(tx + ox + exx * s - nyx * s, ty + oy + exy * s - nyy * s);
            ctx.lineTo(tx + ox + exx * s + nyx * s, ty + oy + exy * s + nyy * s);
            ctx.lineTo(tx + ox - exx * s + nyx * s, ty + oy - exy * s + nyy * s);
            ctx.closePath();
          };
          /* cast shadow length follows tower height: a fixed offset
             gave the signature tower and a low-rise the same shadow,
             so plan cities read as flat tiles of one thickness.
             Tall towers throw a longer, darker SE shadow — height
             is legible from above again. */
          const tall = clamp(t.h / 0.22, 0, 1);
          /* extruded walls, not a skirt: the offset-copy skirt sat
             almost entirely under the roof quad, so plan towers —
             the centred @GrokSet city above all — still read as
             flat blue tiles/sticky notes at hero and descent scale.
             The footprint now drops SE by a height-scaled step and
             the two SE-facing edges become real walls (shade tone
             east, side tone south) with lit windows, so height is
             modelled geometry in plan, matching the faces the same
             tower shows near the limb. The cast shadow lands past
             the wall base. */
          const wallX = wpx * (0.14 + 0.38 * tall);
          const wallY = wpx * (0.18 + 0.52 * tall);
          /* soft penumbra (reel 24 #5): three taps of the same
             quad widening and fading with distance from the
             caster — that widening, not blur, is what soft
             means at this scale. Incident-gated like the plaza
             shadow; spread widens as the light dies. */
          const spread = 1 + 0.6 * (1 - incident);
          for (const [tap, tapScale, tapAlpha] of
            [[1.25, 1, 0.2], [1.55, 1.07, 0.11], [1.9, 1.16, 0.05]] as const) {
            const m = 1.25 + (tap - 1.25) * spread;
            quad(tapScale, wallX * m, wallY * m);
            ctx.fillStyle = `rgba(5,9,20,${tapAlpha * (0.6 + 0.4 * tall) * alpha * incident})`;
            ctx.fill();
          }
          const corner = (se: number, sn: number, ox: number, oy: number) =>
            [tx + ox + exx * se + nyx * sn, ty + oy + exy * se + nyy * sn] as const;
          const roofC = [corner(-1, -1, 0, 0), corner(1, -1, 0, 0),
            corner(1, 1, 0, 0), corner(-1, 1, 0, 0)];
          for (let e = 0; e < 4; e++) {
            const a = roofC[e], b = roofC[(e + 1) % 4];
            const mx = (a[0] + b[0]) / 2 - tx, my = (a[1] + b[1]) / 2 - ty;
            if (mx + my <= 0) continue; /* NW edges face the sun, no wall */
            ctx.beginPath();
            ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
            ctx.lineTo(b[0] + wallX, b[1] + wallY);
            ctx.lineTo(a[0] + wallX, a[1] + wallY);
            ctx.closePath();
            ctx.fillStyle = mx > my ? shadeCol : sideCol; ctx.fill();
            ctx.strokeStyle = `rgba(${INK},${0.18 * alpha})`;
            ctx.lineWidth = 1; ctx.stroke();
            /* lit windows down the wall: rows follow height, so a
               tall tower shows floors in plan the way it does in
               elevation — without them the wall is a blank band */
            if (wpx > 9) {
              const rows = 1 + Math.round(tall * 2);
              const cols = 3;
              for (let r2 = 0; r2 < rows; r2++) {
                for (let c2 = 0; c2 < cols; c2++) {
                  const hsh = t.windows[(r2 * 2 + c2 + e) % 6];
                  /* local time (wave 33): lit iff the cell's hash
                     clears its voice's occupancy — ice human
                     windows go out at night, azure model windows
                     burn through; seeded flicker deleted */
                  const voice = windowVoice(hsh, t.seed, r2, c2 + e * 3, occH, occM);
                  if (!voice) continue;
                  const fe = 0.2 + (c2 / (cols - 1)) * 0.6;
                  const fd = 0.3 + (r2 / Math.max(1, rows)) * 0.5;
                  const wx = a[0] + (b[0] - a[0]) * fe + wallX * fd;
                  const wy = a[1] + (b[1] - a[1]) * fe + wallY * fd;
                  ctx.fillStyle = voice === 1
                    ? `rgba(203,234,251,${0.66 * alpha})`
                    : `rgba(107,167,255,${0.66 * alpha})`;
                  ctx.fillRect(wx - 1.1, wy - 1.4, 2.2, 2.8);
                }
              }
            }
          }
          /* roof field, not a hollow stamp: the old outer-shade /
             0.64-pale-centre / same-offset plant box repeated on
             every tower, so the centred city read as a QR/circuit
             pattern of identical green squares. Each roof now
             carries its own tone from the tower's shade (pale
             mint-stone through mid green on the plate, sandstone
             range on stone cities), a thin parapet ring, and
             seeded furniture — the mosaic varies like a real
             roofscape instead of tiling one glyph. */
          const rt = t.shade;
          /* ethereal plate roofs: the green-era field remapped to
             saturated blue (92-196) sat far below the stone
             roofs' luminance, so on descent the signature city
             collapsed into flat blue squares while stone cities
             modelled. Ice-blue field in the stone luminance
             band, blue kept in the parapet/shade ring and plant
             boxes — loud by hue, modelled by light. */
          /* stone roofs sit a step deeper than the old near-white
             field (226/234/250 washed to paper against the blue
             plaza at descent, plant boxes floating on it); blue-grey
             stone still clears the shade parapet by a full tone. */
          /* plate roofs a step deeper still: at descent zoom the
             ice field (168/206/255) outshone the parapet and walls
             it sits between, so the signature city read as glowing
             tiles with the modelling washed out. Deeper field keeps
             a full tone over the shade parapet while the SE walls
             and cast shadow carry the height again. */
          const roofField = n.plate
            ? `rgba(${Math.round((140 - rt * 56) * voidK)},${Math.round((180 - rt * 42) * voidK)},${Math.round((242 - rt * 24) * voidK)},${alpha})`
            : `rgba(${Math.round((150 - rt * 46) * voidK)},${Math.round((174 - rt * 42) * voidK)},${Math.round((230 - rt * 30) * voidK)},${alpha})`;
          quad(1, 0, 0); ctx.fillStyle = shadeCol; ctx.fill();
          ctx.strokeStyle = `rgba(${INK},${0.5 * alpha})`;
          ctx.lineWidth = 1; ctx.stroke();
          quad(0.88, 0, 0); ctx.fillStyle = roofField; ctx.fill();
          ctx.strokeStyle = `rgba(${INK},${0.16 * alpha})`; ctx.stroke();
          /* directional light across the roof field: the flat fill
             read as a paper tile next to the modelled faces. SE
             half (away from the NW sun the sphere uses) drops a
             tone along the diagonal, NW parapet edges catch ice —
             same light as the lit/shade faces, in plan. */
          ctx.beginPath();
          ctx.moveTo(tx + (exx - nyx) * 0.88, ty + (exy - nyy) * 0.88);
          ctx.lineTo(tx + (exx + nyx) * 0.88, ty + (exy + nyy) * 0.88);
          ctx.lineTo(tx + (-exx + nyx) * 0.88, ty + (-exy + nyy) * 0.88);
          ctx.closePath();
          ctx.fillStyle = `rgba(24,46,92,${0.28 * alpha})`; ctx.fill();
          ctx.beginPath();
          ctx.moveTo(tx + (exx - nyx) * 0.88, ty + (exy - nyy) * 0.88);
          ctx.lineTo(tx + (-exx - nyx) * 0.88, ty + (-exy - nyy) * 0.88);
          ctx.lineTo(tx + (-exx + nyx) * 0.88, ty + (-exy + nyy) * 0.88);
          ctx.strokeStyle = `rgba(220,242,255,${0.45 * alpha})`;
          ctx.lineWidth = 1; ctx.stroke();
          if (t.kind === 3) {
            /* dome crown modelled, not stamped: the flat loud disc
               was the brightest, least-modelled object in the city —
               a pool/target on the roof next to lit/shade/side
               towers. Same NW sun as the faces: ice specular offset
               NW, loud azure through the middle, deep azure at the
               SE rim, contact shadow under the SE edge. */
            const dr = wpx * 0.32;
            ctx.beginPath();
            ctx.arc(tx + dr * 0.151, ty + dr * 0.207, dr * 0.98, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(5,9,20,${0.22 * alpha})`; ctx.fill();
            const dg = ctx.createRadialGradient(
              tx - dr * 0.316, ty - dr * 0.435, dr * 0.08,
              tx, ty, dr);
            dg.addColorStop(0, `rgba(220,242,255,${alpha})`);
            dg.addColorStop(0.45, `rgba(${LOUD},${alpha})`);
            dg.addColorStop(1, `rgba(29,107,198,${alpha})`);
            ctx.beginPath(); ctx.arc(tx, ty, dr, 0, Math.PI * 2);
            ctx.fillStyle = dg; ctx.fill();
            ctx.strokeStyle = `rgba(${INK},${0.25 * alpha})`; ctx.stroke();
          } else if (wpx > 7) {
            /* plant box + skylight at seeded corners, sized off
               the tower — furniture placement is what breaks the
               stamp repetition at hero scale */
            const fx = ((t.seed * 0.37) % 1) - 0.5;
            const fy = ((t.seed * 0.73) % 1) - 0.5;
            quad(0.26, exx * fx * 0.9 - nyx * fy * 0.9,
              exy * fx * 0.9 - nyy * fy * 0.9);
            ctx.fillStyle = shadeCol; ctx.fill();
            ctx.strokeStyle = `rgba(${INK},${0.22 * alpha})`; ctx.stroke();
            if (wpx > 11) {
              quad(0.16, exx * -fx * 0.95 - nyx * -fy * 0.95,
                exy * -fx * 0.95 - nyy * -fy * 0.95);
              ctx.fillStyle = n.plate
                ? `rgba(220,242,255,${0.75 * alpha})`
                : `rgba(203,234,251,${0.8 * alpha})`;
              ctx.fill();
            }
          }
          if (t.kind === 2) {
            /* terminator beacon (wave 33): gaussian on solar,
               no blink timer; still registers in bloom */
            ctx.beginPath(); ctx.arc(tx, ty, 2.6, 0, Math.PI * 2);
            ctx.fillStyle = n.plate
              ? `rgba(203,234,251,${beacon * alpha})`
              : `rgba(${LOUD},${beacon * alpha})`; ctx.fill();
            emit(tx, ty, 15, n.plate ? INK : LOUD, 0.75 * beacon * alpha);
          }
          ctx.globalAlpha = 1;
          if (fore < planLo) continue;
        }
        const segs = t.kind === 1
          ? [{ f0: 0, f1: 0.52, w: 1 }, { f0: 0.52, f1: 0.82, w: 0.74 }, { f0: 0.82, f1: 1, w: 0.5 }]
          : t.shade > 0.3
            ? [{ f0: 0, f1: 0.62, w: 1 }, { f0: 0.62, f1: 1, w: 0.68 }]
            : [{ f0: 0, f1: 1, w: 1 }];
        for (let si = 0; si < segs.length; si++) {
          const sg = segs[si];
          const ax = bx + (tx - bx) * sg.f0, ay = by + (ty - by) * sg.f0;
          const cxp = bx + (tx - bx) * sg.f1, cyp = by + (ty - by) * sg.f1;
          const qx = px * sg.w, qy = py * sg.w;
          /* side face */
          ctx.beginPath();
          ctx.moveTo(ax + qx, ay + qy);
          ctx.lineTo(cxp + qx, cyp + qy);
          ctx.lineTo(cxp + qx * 1.7, cyp + qy * 1.7 - dep);
          ctx.lineTo(ax + qx * 1.7, ay + qy * 1.7 - dep);
          ctx.closePath(); ctx.fillStyle = sideCol; ctx.fill();
          /* shaded right half of front */
          ctx.beginPath();
          ctx.moveTo(ax, ay); ctx.lineTo(cxp, cyp);
          ctx.lineTo(cxp + qx, cyp + qy); ctx.lineTo(ax + qx, ay + qy);
          ctx.closePath(); ctx.fillStyle = shadeCol; ctx.fill();
          /* sunlit left half */
          ctx.beginPath();
          ctx.moveTo(ax - qx, ay - qy); ctx.lineTo(cxp - qx, cyp - qy);
          ctx.lineTo(cxp, cyp); ctx.lineTo(ax, ay);
          ctx.closePath(); ctx.fillStyle = litCol; ctx.fill();
          /* sun edge highlight */
          ctx.beginPath();
          ctx.moveTo(ax - qx, ay - qy); ctx.lineTo(cxp - qx, cyp - qy);
          ctx.strokeStyle = `rgba(220,242,255,${0.55 * alpha})`;
          ctx.lineWidth = 1; ctx.stroke();
          /* ink delineation: at descent the plate city's towers
             overlap into one saturated mass — neighbouring faces
             share a palette, so without an edge the street grid
             dissolves. A hairline front outline separates each
             tower the way the stone cities' tone steps do. */
          ctx.beginPath();
          ctx.moveTo(ax - qx, ay - qy); ctx.lineTo(cxp - qx, cyp - qy);
          ctx.lineTo(cxp + qx, cyp + qy); ctx.lineTo(ax + qx, ay + qy);
          ctx.closePath();
          /* 0.34, not 0.2: at descent the pale faces of neighbouring
             towers merged into one translucent mass — the outline
             is what separates one building from the next */
          ctx.strokeStyle = `rgba(${INK},${0.34 * alpha})`;
          ctx.lineWidth = 1; ctx.stroke();
          if (si === segs.length - 1) {
            /* roof slab with parapet */
            ctx.beginPath();
            ctx.moveTo(cxp - qx, cyp - qy);
            ctx.lineTo(cxp + qx, cyp + qy);
            ctx.lineTo(cxp + qx * 1.7, cyp + qy * 1.7 - dep);
            ctx.lineTo(cxp - qx * 0.3, cyp - qy * 0.3 - dep);
            ctx.closePath(); ctx.fillStyle = roofCol; ctx.fill();
            ctx.strokeStyle = `rgba(${INK},${0.22 * alpha})`;
            ctx.lineWidth = 1; ctx.stroke();
            /* rooftop plant box */
            if (t.kind !== 3 && wpx > 7) {
              const rx = cxp + qx * 0.25, ry = cyp + qy * 0.25 - dep * 0.4;
              ctx.beginPath();
              ctx.moveTo(rx - qx * 0.3, ry - qy * 0.3);
              ctx.lineTo(rx - qx * 0.3, ry - qy * 0.3 - wpx * 0.34);
              ctx.lineTo(rx + qx * 0.42, ry + qy * 0.42 - wpx * 0.34);
              ctx.lineTo(rx + qx * 0.42, ry + qy * 0.42);
              /* plant box in the shade tone, not the near-black
                 side — dark boxes capped every plate roof */
              ctx.closePath(); ctx.fillStyle = shadeCol; ctx.fill();
            }
            /* dome crown, modelled like the plan disc: flat loud
               semicircle read as a sticker on the roofline — ice
               specular NW, loud azure mid, deep azure SE rim, same
               sun as the lit/shade faces below it */
            if (t.kind === 3) {
              const dx = cxp + qx * 0.2, dy = cyp + qy * 0.2 - dep * 0.3;
              const dr = wpx * 0.42;
              const dg = ctx.createRadialGradient(
                dx - dr * 0.393, dy - dr * 0.541, dr * 0.08,
                dx, dy, dr);
              dg.addColorStop(0, `rgba(220,242,255,${alpha})`);
              dg.addColorStop(0.45, `rgba(${LOUD},${alpha})`);
              dg.addColorStop(1, `rgba(29,107,198,${alpha})`);
              ctx.beginPath();
              ctx.arc(dx, dy, dr, Math.PI, 0);
              ctx.closePath();
              ctx.fillStyle = dg; ctx.fill();
              ctx.strokeStyle = `rgba(${INK},${0.25 * alpha})`;
              ctx.lineWidth = 1; ctx.stroke();
            }
            /* antenna + beacon on the signature tower */
            if (t.kind === 2) {
              const axx = cxp + qx * 0.2, ayy = cyp + qy * 0.2 - dep * 0.3;
              const ah = wpx * 1.5;
              ctx.beginPath(); ctx.moveTo(axx, ayy); ctx.lineTo(axx, ayy - ah);
              ctx.strokeStyle = `rgba(${INK},${0.85 * alpha})`;
              ctx.lineWidth = 1.4; ctx.stroke();
              /* terminator beacon (wave 33): gaussian on solar,
                 no blink timer; still registers in bloom */
              ctx.beginPath(); ctx.arc(axx, ayy - ah, 2.6, 0, Math.PI * 2);
              ctx.fillStyle = n.plate
                ? `rgba(203,234,251,${beacon * alpha})`
                : `rgba(${LOUD},${beacon * alpha})`; ctx.fill();
              emit(axx, ayy - ah, 15, n.plate ? INK : LOUD, 0.75 * beacon * alpha);
              /* THE EDIT tick: an accepted revision leaves a short
                 azure arc around the beacon — history as light */
              if (editedRef.current.has(n.id)) {
                ctx.beginPath();
                ctx.arc(axx, ayy - ah, 6.5, -0.4, 1.5);
                ctx.strokeStyle = `rgba(${LOUD},${0.9 * alpha})`;
                ctx.lineWidth = 1.6; ctx.stroke();
              }
            }
          }
        }
        /* window grid (wave 33): each cell a fixed voice, lit
           iff its hash clears that voice's occupancy at the
           city's local time — ice human windows extinguish in
           seeded order into night, azure model windows burn
           through; the seeded flicker clock is deleted */
        if (p.z > 0.16 && wpx > 5) {
          const rows = Math.max(2, Math.min(7, Math.round(t.h * 52)));
          const cols = wpx > 11 ? 3 : 2;
          for (let r2 = 0; r2 < rows; r2++) {
            const fr = 0.14 + (r2 / rows) * 0.74;
            const segW = fr > 0.62 && t.shade > 0.3 ? 0.68 : 1;
            for (let col = 0; col < cols; col++) {
              const hsh = t.windows[(r2 * 2 + col) % 6];
              const voice = windowVoice(hsh, t.seed, r2, col, occH, occM);
              if (!voice) continue;
              const off = (cols === 2 ? (col === 0 ? -0.45 : 0.45)
                : (col - 1) * 0.52) * segW;
              const wx = bx + (tx - bx) * fr + px * off;
              const wy = by + (ty - by) * fr + py * off;
              const ww = Math.max(1.3, wpx * 0.16), wh = Math.max(1.6, wpx * 0.22);
              /* window as a parallelogram in the tower's own frame —
                 axis-aligned rects floated upright on leaning towers
                 at descent scale */
              const al = Math.hypot(tx - bx, ty - by) || 1;
              const aux = ((tx - bx) / al) * wh * 0.5, auy = ((ty - by) / al) * wh * 0.5;
              const pux = (px / (wpx * 0.5 || 1)) * ww * 0.5, puy = (py / (wpx * 0.5 || 1)) * ww * 0.5;
              /* voice colours: ice human, azure loud-hi model */
              ctx.fillStyle = voice === 1
                ? `rgba(203,234,251,${0.82 * alpha})`
                : `rgba(107,167,255,${0.9 * alpha})`;
              ctx.beginPath();
              ctx.moveTo(wx - pux - aux, wy - puy - auy);
              ctx.lineTo(wx + pux - aux, wy + puy - auy);
              ctx.lineTo(wx + pux + aux, wy + puy + auy);
              ctx.lineTo(wx - pux + aux, wy - puy + auy);
              ctx.closePath(); ctx.fill();
              /* dimmer windows on the dark side face so the solid
                 reads lit around the corner, not blank */
              if (col === cols - 1 && hsh > 0.62 && dep > 3) {
                const sx = bx + (tx - bx) * fr + px * segW * 1.36;
                const sy = by + (ty - by) * fr + py * segW * 1.36 - dep * 0.5;
                ctx.fillStyle = voice === 1
                  ? `rgba(203,234,251,${0.5 * alpha})`
                  : `rgba(107,167,255,${0.42 * alpha})`;
                ctx.beginPath();
                ctx.moveTo(sx - pux * 0.8 - aux, sy - puy * 0.8 - auy + dep * 0.06);
                ctx.lineTo(sx + pux * 0.8 - aux, sy + puy * 0.8 - auy - dep * 0.06);
                ctx.lineTo(sx + pux * 0.8 + aux, sy + puy * 0.8 + auy - dep * 0.06);
                ctx.lineTo(sx - pux * 0.8 + aux, sy - puy * 0.8 + auy + dep * 0.06);
                ctx.closePath(); ctx.fill();
              }
            }
          }
        }
      }
    }


    /* REPLIES DIE OUT: one ring + glow per city the open city's
       reply wave reaches, alpha and radius scaled by amplitude
       0.625^hop, staggered per hop, envelope REPLY_MS. The
       source city itself never rings — it is the post, not a
       reply. Backside cities stay hidden like every other mark.
       Reduced motion: static rings at full amplitude envelope
       while the panel is open. */
    {
      const rw = replyWaveRef.current;
      if (rw.source && rw.source === selectedRef.current) {
        for (const [id, hit] of rw.hits) {
          let env = 1, grow = 0;
          if (!reduced.current) {
            const t = (now - rw.start - hit.hop * REPLY_STAGGER_MS) / REPLY_MS;
            if (t <= 0 || t >= 1) continue;
            env = Math.sin(Math.PI * t);
            grow = t * 12;
          }
          const p = project(NODE_VEC[id]);
          if (p.z <= 0.05) continue;
          const a = hit.amp * env * clamp(0.35 + p.z, 0, 1);
          if (a < 0.02) continue;
          const x = cx + p.x * R, y = cy - p.y * R;
          emit(x, y, (0.05 + 0.09 * hit.amp) * R, LOUD, 0.55 * hit.amp * env);
          ctx.beginPath();
          ctx.arc(x, y, (0.09 + 0.08 * hit.amp) * R + grow * 2, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${LOUD},${a})`;
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }
      }
    }


    /* THE WALKER — a tiny courier walks the great-circle routes
       between cities carrying a message (his "something walking"
       + the conversation research): legs swing, footprints fade
       behind, he pauses at each city before setting off again.
       Phase rides the orbit clock, so he freezes with the panel
       open / reduced-motion exactly like the packets. */
    {
      /* phase offset parks him in clear disc in the load /
         reduced-motion frame (UCSC Research -> @GrokSet thread
         leg, x .32 y -.18 z .99 at home, travel .71):
         frozen there under reduced motion — the same treatment
         the satellite phase already had. Regression #25
         projects this frame from the sampled route and keeps
         it clear (offset retuned 348 -> 377 in wave 140 when
         the route learned to walk the thread; bounds never
         moved). Route itself: wave 69 sampler in data.ts,
         pool = REPLY_GRAPH neighbours since wave 140 — legs
         drawn from the CITY_MASS potential with tabu fatigue,
         dwell ∝ destination mass, seeded so the walker stays
         a pure function of the orbit clock. */
      const wt = orbit.current.ang * 9 + 377;
      const ct = ((wt % COURIER_CYCLE) + COURIER_CYCLE) % COURIER_CYCLE;
      let legIdx = COURIER_ROUTE.length - 1;
      for (let i = 0; i < COURIER_ROUTE.length; i++) {
        if (ct < COURIER_ROUTE[i].start + COURIER_ROUTE[i].dur) {
          legIdx = i; break;
        }
      }
      const cleg = COURIER_ROUTE[legIdx];
      const local = (ct - cleg.start) / cleg.dur;
      const A = NODE_VEC[cleg.from];
      const B = NODE_VEC[cleg.to];
      const travel = clamp(local / cleg.travelFrac, 0, 1);
      const te = travel * travel * (3 - 2 * travel);
      const walking = travel > 0.001 && travel < 0.999 && !reduced.current;
      /* gait phase from arc length travelled (wave 128): pure
         function of the orbit clock, so limbs freeze with his
         position panel-open; gaitEnv = speed/peak = 4t(1-t)
         (dte/dt = 6t(1-t), peak 1.5) so swing dies at the
         ease ends where ground speed does */
      const gaitPhase = (COURIER_CUM_ANG[legIdx] +
        COURIER_LEG_ANG[legIdx] * te) / COURIER_STRIDE_RAD * Math.PI * 2;
      const gaitEnv = clamp(4 * travel * (1 - travel), 0, 1);
      if (!reduced.current) {
        /* warmth: plazas he visited recently cool visibly —
           the tabu heat's legible shadow, alpha capped under
           any selection read. WARMTH ARRIVES WITH HIM (wave
           124): the leg snapshot counts the destination as
           arrived (warmth exactly 1.0 on 64/64 legs), so for
           the ~76% of each leg spent travelling the brightest
           ring was a plaza he had not reached — true
           pre-arrival warmth mean 0.233, 42/64 legs below the
           0.3 draw threshold, origin (where he stands) never
           brightest; anticipation already has its honest
           channel in the dwell candidate ghosts below. Blend
           the previous leg's snapshot into this leg's by the
           travel ease te: departure origin 1.0 / destination
           true warmth, arrival and dwell byte-identical to
           the snapshot, cooling finally continuous motion
           instead of a step at leg boundaries. RM gated out
           above, panel freeze holds te, no new state. */
        const pleg = COURIER_ROUTE[
          (legIdx + COURIER_ROUTE.length - 1) % COURIER_ROUTE.length];
        for (const n of ORDERED) {
          const warm = (pleg.warmth[n.id] ?? 0) +
            ((cleg.warmth[n.id] ?? 0) - (pleg.warmth[n.id] ?? 0)) * te;
          if (warm < 0.3) continue;
          const pp = project(NODE_VEC[n.id]);
          if (pp.z <= 0.1) continue;
          ctx.beginPath();
          ctx.arc(cx + pp.x * R, cy - pp.y * R,
            R * (0.035 + 0.03 * Math.sqrt(CITY_MASS[n.id])),
            0, Math.PI * 2);
          ctx.strokeStyle =
            `rgba(${LOUD},${COURIER_WARM_ALPHA * warm * clamp(pp.z * 2, 0, 1)})`;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        /* the decision, visible: during the dwell at B the
           next leg's top-3 candidate routes ghost out of the
           plaza (alpha ∝ sampled probability); rejects fade
           in the last third while the sampled route brightens
           — TOP-K applied to the walker */
        if (travel >= 1) {
          const nxt = COURIER_ROUTE[(legIdx + 1) % COURIER_ROUTE.length];
          const dwellP = clamp(
            (local - cleg.travelFrac) / (1 - cleg.travelFrac), 0, 1);
          const env = Math.sin(Math.PI * Math.min(1, dwellP * 1.15));
          const pmax = nxt.cands[0]?.p || 1;
          for (const cand of nxt.cands) {
            const chosen = cand.id === nxt.to;
            const settle = chosen
              ? 0.45 + 0.55 * dwellP
              : 1 - clamp((dwellP - 0.62) / 0.38, 0, 1);
            const a = COURIER_GHOST_ALPHA * (cand.p / pmax) * env * settle;
            if (a < 0.008) continue;
            const C = NODE_VEC[cand.id];
            ctx.beginPath();
            let pen = false;
            for (let s = 0; s <= 24; s++) {
              const gp = project(arcPoint(B, C, s / 24));
              if (gp.z <= 0.04) { pen = false; continue; }
              const gx = cx + gp.x * R, gy = cy - gp.y * R;
              if (!pen) { ctx.moveTo(gx, gy); pen = true; }
              else ctx.lineTo(gx, gy);
            }
            ctx.strokeStyle = `rgba(${LOUD},${a})`;
            ctx.lineWidth = chosen ? 1.8 : 1.1;
            ctx.stroke();
          }
        }
      }
      /* footprints along the route just travelled */
      for (let k = 1; k <= 11; k++) {
        const ft = te - k * (COURIER_STRIDE_RAD / 2) / COURIER_LEG_ANG[legIdx];
        if (ft <= 0) break;
        const fp = project(arcPoint(A, B, ft));
        if (fp.z <= 0.05) continue;
        /* alternate feet either side of the route line */
        const fn = project(arcPoint(A, B, Math.min(1, ft + 0.01)));
        let tx2 = fn.x - fp.x, ty2 = -(fn.y - fp.y);
        const tl2 = Math.hypot(tx2, ty2) || 1;
        tx2 /= tl2; ty2 /= tl2;
        const side = (k % 2 ? 1 : -1) * 3.2;
        ctx.beginPath();
        ctx.arc(cx + fp.x * R - ty2 * side, cy - fp.y * R + tx2 * side, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${INK},${0.5 * (1 - k / 12) * clamp(fp.z * 2, 0, 1) * panelFade(cx + fp.x * R, 4)})`;
        ctx.fill();
      }
      const wp = project(arcPoint(A, B, te));
      if (wp.z > 0.04) {
        const fx = cx + wp.x * R, fy = cy - wp.y * R;
        const ahead = project(arcPoint(A, B, Math.min(1, te + 0.02)));
        /* Figure frame: up blends the surface normal toward
           screen-up, right is its perpendicular flipped to the
           travel direction. Pure normal-up sprawled him
           diagonally at the limb (head merged into the bubble);
           pure route-tangent sent him diving head-down on steep
           legs. The blend keeps him readable as a walking figure
           everywhere while still leaning with the surface, and
           stride/arm/bubble follow the way he travels. */
        let ux = wp.x * 0.45, uy = -wp.y * 0.45 - 0.85;
        const ul = Math.hypot(ux, uy) || 1;
        ux /= ul; uy /= ul;
        let rx2 = -uy, ry2 = ux;
        if (rx2 * (ahead.x - wp.x) + ry2 * -(ahead.y - wp.y) < 0) {
          rx2 = -rx2; ry2 = -ry2;
        }
        const face = 1;
        /* a step smaller: at 0.124R he stood as tall as a whole
           city cluster and, with ice-white limbs, read as a
           floating astronaut rather than a courier on the surface.
           Cap 48 (was 56): hero height is unchanged (R*0.108 sits
           under the cap there), but on descent zoom the cap was
           the only thing sizing him and he ballooned into a flat
           cartoon sticker centre-frame beside the panel — the
           engraved/glass system around him does not scale up its
           linework that way, and neither should he. */
        const H = clamp(R * 0.108, 27, 48) * (0.55 + 0.45 * wp.z);
        const bob = walking ? Math.abs(Math.sin(gaitPhase)) * H * 0.05 * gaitEnv : 0;
        const P = (r: number, u: number) => [
          fx + rx2 * r * H + ux * (u * H + bob),
          fy + ry2 * r * H + uy * (u * H + bob),
        ] as const;
        const fadeW = clamp((wp.z - 0.04) / 0.18, 0, 1) * panelFade(fx, H * 0.55) *
          edgeFade(fx, H * 0.55);
        /* shadow along SUN_SHADOW (reel 24 #5), strength by
           incident light (wave 146): alpha only, the penumbra
           ellipse is his ground-contact read */
        const incidentW = incidentOf(wp);
        ctx.save();
        ctx.translate(fx + H * 0.15 * SUN_SHADOW.x, fy + H * 0.15 * SUN_SHADOW.y);
        ctx.rotate(Math.atan2(ry2, rx2));
        ctx.scale(1, 0.34);
        ctx.beginPath(); ctx.arc(0, 0, H * 0.34, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(5,9,20,${0.32 * fadeW * incidentW})`; ctx.fill();
        ctx.restore();
        const swing = walking ? Math.sin(gaitPhase) * gaitEnv : 0;
        ctx.lineCap = "round";
        const hip = P(0, 0.42), neck = P(face * 0.05, 0.74);
        const hand = P(face * (0.3 - swing * 0.08), 0.56);
        const legPts = [1, -1].map((sgn) => ({
          foot: P(face * swing * 0.2 * sgn, 0.02 + Math.max(0, -swing * sgn) * 0.07),
          knee: P(face * swing * 0.11 * sgn + 0.03 * face, 0.22),
        }));
        /* cream keyline silhouette first — over the dense landmass
           dots the ink/green figure dissolved into the halftone;
           the paper halo (same treatment as the orbit packets)
           lifts him off the surface at hero scale */
        ctx.strokeStyle = `rgba(28,40,72,${0.92 * fadeW})`;
        for (const { foot, knee } of legPts) {
          ctx.beginPath();
          ctx.moveTo(hip[0], hip[1]); ctx.lineTo(knee[0], knee[1]); ctx.lineTo(foot[0], foot[1]);
          ctx.lineWidth = Math.max(2, H * 0.1) + 2.8; ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(hip[0], hip[1]); ctx.lineTo(neck[0], neck[1]);
        ctx.lineWidth = Math.max(3.8, H * 0.2) + 2.8; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(neck[0], neck[1]); ctx.lineTo(hand[0], hand[1]);
        ctx.lineWidth = Math.max(2, H * 0.09) + 2.8; ctx.stroke();
        /* legs — deep blue trousers, not ice: white limbs were
           the brightest thing on the disc after the name and
           pulled the eye off the cities; azure torso, cap and
           ice bubble still carry him */
        for (const { foot, knee } of legPts) {
          ctx.beginPath();
          ctx.moveTo(hip[0], hip[1]); ctx.lineTo(knee[0], knee[1]); ctx.lineTo(foot[0], foot[1]);
          ctx.strokeStyle = `rgba(78,118,184,${0.95 * fadeW})`;
          ctx.lineWidth = Math.max(2, H * 0.1); ctx.stroke();
        }
        /* courier satchel behind the torso: without it he read as
           a generic stick figure who happened to hold a bubble;
           the bag on his back is what makes him a courier between
           cities. Deep navy body, ice flap, drawn in his local
           frame so it stays behind him at any route tilt. */
        {
          const bag = P(face * -0.28, 0.56);
          ctx.save();
          ctx.translate(bag[0], bag[1]);
          ctx.rotate(Math.atan2(ry2, rx2));
          ctx.globalAlpha = fadeW;
          ctx.beginPath();
          ctx.roundRect(-H * 0.15, -H * 0.17, H * 0.3, H * 0.34, H * 0.07);
          ctx.fillStyle = "rgba(38,62,110,.96)"; ctx.fill();
          ctx.strokeStyle = "rgba(28,40,72,.92)";
          ctx.lineWidth = Math.max(1.2, H * 0.04); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-H * 0.15, -H * 0.03); ctx.lineTo(H * 0.15, -H * 0.03);
          ctx.strokeStyle = `rgba(${INK},.45)`;
          ctx.lineWidth = Math.max(1.1, H * 0.035); ctx.stroke();
          ctx.restore();
        }
        /* torso — slate jacket, azure demoted to cap + scarf: the
           thick LOUD-azure torso with ice head read as a bright
           cartoon figure beside the descent panel, against the
           engraved cities and clear glass around him */
        ctx.beginPath(); ctx.moveTo(hip[0], hip[1]); ctx.lineTo(neck[0], neck[1]);
        ctx.strokeStyle = `rgba(52,84,140,${0.96 * fadeW})`;
        ctx.lineWidth = Math.max(3.8, H * 0.2); ctx.stroke();
        /* azure scarf trailing from the neck — the loud colour as
           a small moving accent, not the whole body */
        const scarf = P(face * -0.2, 0.66 + (walking ? Math.sin(gaitPhase + 1.2) * 0.03 : 0));
        ctx.beginPath(); ctx.moveTo(neck[0], neck[1]); ctx.lineTo(scarf[0], scarf[1]);
        ctx.strokeStyle = `rgba(${LOUD},${0.9 * fadeW})`;
        ctx.lineWidth = Math.max(2, H * 0.07); ctx.stroke();
        /* arm swinging opposite, carrying the message ahead —
           slate sleeve, not pale ice: at 140,178,226 the arm was
           the palest limb on the disc after the torso went slate
           (#48), a bare ice stick against the engraved cities.
           Sleeve sits between torso and trousers; the ice bubble
           in hand still carries the message read. */
        ctx.beginPath(); ctx.moveTo(neck[0], neck[1]); ctx.lineTo(hand[0], hand[1]);
        ctx.strokeStyle = `rgba(72,110,172,${0.95 * fadeW})`;
        ctx.lineWidth = Math.max(2, H * 0.09); ctx.stroke();
        /* message bubble in hand */
        const bw = H * 0.52, bh = H * 0.36;
        ctx.save();
        /* bubble carried ahead of the hand along the route, lifted
           along his up — screen-x offset parked it on his head
           whenever the route ran diagonally */
        ctx.translate(
          hand[0] + rx2 * bw * 0.6 + ux * bh * 0.98,
          hand[1] + ry2 * bw * 0.6 + uy * bh * 0.98);
        ctx.globalAlpha = fadeW;
        /* one unified path, fill then keyline (stroke-first halved
           the outline and left the tail bare). Slate glass body,
           ice rim + dots — same family as the orbit packets (#53):
           the solid ice bubble was the brightest object beside the
           descent city once the packets went slate. */
        ctx.beginPath();
        ctx.roundRect(-bw / 2, -bh / 2, bw, bh, bh * 0.42);
        ctx.moveTo(-face * bw * 0.18, bh * 0.42);
        ctx.lineTo(-face * bw * 0.42, bh * 0.78);
        ctx.lineTo(face * bw * 0.05, bh * 0.42);
        ctx.closePath();
        ctx.fillStyle = "rgba(24,40,76,.94)"; ctx.fill();
        ctx.strokeStyle = `rgba(${INK},.85)`; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.fillStyle = `rgba(${INK},.95)`;
        for (const dx of [-0.26, 0, 0.26]) {
          ctx.beginPath(); ctx.arc(dx * bw, 0, Math.max(1.1, H * 0.045), 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        /* head + cap: the face is slate-ice, not a hollow navy
           disc — the dark fill merged with the disc behind him
           and left the cap floating over a ring (magnifying-glass
           read, zoomed crop 2026-12-19). But full INK made the
           head a white disc, the brightest small object on the
           hero once torso/limbs/bubble went slate (#48 family):
           148,182,226 still separates head, cap and torso at
           hero scale without glowing. */
        const head = P(face * 0.07, 0.88);
        ctx.beginPath(); ctx.arc(head[0], head[1], H * 0.16, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(148,182,226,${0.96 * fadeW})`; ctx.fill();
        ctx.strokeStyle = `rgba(28,40,72,${0.85 * fadeW})`;
        ctx.lineWidth = Math.max(1.2, H * 0.04); ctx.stroke();
        const cap = P(face * 0.07, 0.94);
        /* cap as a FILLED dome in the walker's local frame: the old
           arc stroke + ring head + bubble parked beside it read
           as a magnifying glass at the limb. A solid azure half-
           disc with a brim reads as a cap at any tilt. */
        const upAng = Math.atan2(uy, ux);
        ctx.beginPath();
        ctx.arc(cap[0], cap[1], H * 0.17, upAng - Math.PI * 0.5, upAng + Math.PI * 0.5);
        ctx.closePath();
        /* cap in the deep shade, not loud azure: the saturated
           dome + white head were the cartoon read left on him;
           the scarf keeps the one loud accent */
        ctx.fillStyle = `rgba(18,77,150,${fadeW})`; ctx.fill();
        ctx.strokeStyle = `rgba(28,40,72,${0.85 * fadeW})`;
        ctx.lineWidth = Math.max(1.2, H * 0.04); ctx.stroke();
        const brimA = P(face * 0.16, 0.945), brimB = P(face * 0.3, 0.925);
        ctx.beginPath(); ctx.moveTo(brimA[0], brimA[1]); ctx.lineTo(brimB[0], brimB[1]);
        ctx.strokeStyle = `rgba(18,77,150,${fadeW})`;
        ctx.lineWidth = Math.max(2, H * 0.075); ctx.stroke();
      }
    }

    drawOrbit(true);
    drawSat(true);

    /* QUERY THE PLANET (wave 11): candidate fuse disc filling at
       the aim point (SINTER fuse language — square ice grains),
       then armed/flash entropy as arc spread. Drawn after cells
       and arcs; DOM pills stay above. Idle draws nothing. */
    {
      const q = query.current;
      if (q.phase === "candidate") {
        const prog = reduced.current ? 1
          : clamp((now - q.downAt) / QUERY_ARM_MS, 0, 1);
        for (let gy = -44; gy <= 44; gy += 6)
          for (let gx = -44; gx <= 44; gx += 6) {
            if (Math.hypot(gx, gy) > 44) continue;
            const hsh = (((gx * 73 + gy * 149) % 97) + 97) % 97 / 97;
            if (hsh > prog) continue;
            ctx.fillStyle = `rgba(${INK},${Math.min(1, (0.25 + 0.6 * prog) * (1 + 0.5 * q.temp))})`;
            ctx.fillRect(q.qx + gx - 1.6, q.qy + gy - 1.6, 3.2, 3.2);
          }
      } else if (q.phase === "armed" || q.phase === "flash") {
        ctx.beginPath(); ctx.arc(q.qx, q.qy, 38, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(16,21,43,0.45)"; ctx.fill();
        for (let gy = -36; gy <= 36; gy += 6)
          for (let gx = -36; gx <= 36; gx += 6) {
            if (Math.hypot(gx, gy) > 36) continue;
            ctx.fillStyle = `rgba(${INK},0.55)`;
            ctx.fillRect(q.qx + gx - 1.5, q.qy + gy - 1.5, 3, 3);
          }
        ctx.strokeStyle = `rgba(${INK},0.75)`; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(q.qx, q.qy, 38, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = `rgba(${INK},0.95)`;
        ctx.beginPath(); ctx.arc(q.qx, q.qy, 3, 0, Math.PI * 2); ctx.fill();
        /* entries/dist from the entropy field block above —
           one distribution per frame, fan and fluid agree */
        const entries = queryEntries ?? [];
        const dist = queryDist ?? [];
        const maxP = Math.max(...dist.map((d) => d.p), 0.001);
        dist.forEach((d, i) => {
          const e = entries[i];
          const disp = Math.sqrt(d.p / maxP);
          const win = q.phase === "flash" && d.id === q.flashId;
          const mx = (q.qx + e.x) / 2, my = (q.qy + e.y) / 2;
          const lift = 0.16 * Math.hypot(e.x - q.qx, e.y - q.qy);
          const cpx = mx + (mx - cx) / R * lift * 0.4;
          const cpy = my - lift + (my - cy) / R * lift * 0.4;
          ctx.beginPath(); ctx.moveTo(q.qx, q.qy);
          ctx.quadraticCurveTo(cpx, cpy, e.x, e.y - 8);
          /* flash collapses (wave 106): losers fade x(1-prog)
             across the flash, winner unchanged; armed prog 0 */
          const loserK = win ? 1 : 1 - queryFlashProg;
          ctx.strokeStyle = win ? `rgba(${INK},0.98)`
            : `rgba(${INK},${((0.14 + 0.84 * disp) * loserK).toFixed(3)})`;
          ctx.lineWidth = win ? 3.6 : 1.1 + 3.0 * disp;
          ctx.stroke();
          ctx.fillStyle = win ? `rgba(${INK},1)`
            : `rgba(${INK},${(0.35 + 0.65 * disp) * loserK})`;
          ctx.beginPath();
          ctx.arc(e.x, e.y - 8, win ? 6.5 : 2.6 + 4.6 * disp, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }

    /* bloom composite (reel 24 #11): emitters into a 1/4-res
       buffer, back additively; second octave via 1/8 for the
       wide falloff. DOM pills/panel sit above, unbloomed. */
    if (emitters.length) {
      const bw = Math.max(2, Math.round(w / 4)), bh = Math.max(2, Math.round(h / 4));
      if (!bloomBuf) bloomBuf = document.createElement("canvas");
      if (!bloomBuf2) bloomBuf2 = document.createElement("canvas");
      if (bloomBuf.width !== bw || bloomBuf.height !== bh) {
        bloomBuf.width = bw; bloomBuf.height = bh;
      }
      const bctx = bloomBuf.getContext("2d");
      if (bctx) {
        bctx.setTransform(1, 0, 0, 1, 0, 0);
        bctx.clearRect(0, 0, bw, bh);
        bctx.globalCompositeOperation = "lighter";
        for (const e of emitters) {
          const ex = e.x / 4, ey = e.y / 4, er = Math.max(1.5, e.r / 4);
          const g = bctx.createRadialGradient(ex, ey, 0, ex, ey, er);
          g.addColorStop(0, `rgba(${e.rgb},${e.a})`);
          g.addColorStop(1, `rgba(${e.rgb},0)`);
          bctx.fillStyle = g;
          bctx.beginPath(); bctx.arc(ex, ey, er, 0, Math.PI * 2); bctx.fill();
        }
        const bw2 = Math.max(2, Math.round(w / 8)), bh2 = Math.max(2, Math.round(h / 8));
        if (bloomBuf2.width !== bw2 || bloomBuf2.height !== bh2) {
          bloomBuf2.width = bw2; bloomBuf2.height = bh2;
        }
        const b2 = bloomBuf2.getContext("2d");
        if (b2) {
          b2.setTransform(1, 0, 0, 1, 0, 0);
          b2.clearRect(0, 0, bw2, bh2);
          b2.drawImage(bloomBuf, 0, 0, bw2, bh2);
        }
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.imageSmoothingEnabled = true;
        ctx.globalAlpha = BLOOM_ALPHA;
        ctx.drawImage(bloomBuf, 0, 0, w, h);
        ctx.globalAlpha = BLOOM_ALPHA * 0.6;
        ctx.drawImage(bloomBuf2, 0, 0, w, h);
        ctx.restore();
      }
    }

    /* PLUCK string / standing wave (wave 39): dither dots along
       the radial, spacing thinning with tension; after release a
       perpendicular sine whose amplitude decays over ~700ms */
    {
      const pk = pluck.current;
      const sp = pluckSpring.current;
      const cvd = canvasRef.current;
      if (cvd) cvd.dataset.pluck = pk
        ? `${pk.id}:${pk.engaged ? Math.round(pk.stretch) : "cand"}` : "";
      const nowMs = performance.now();
      /* keyboard hold grows by time, not OS key-repeat rate */
      if (pk?.key && pk.engaged)
        pk.stretch = clamp((nowMs - pk.engagedAt) / 7, 0, PLUCK_MAX_PX);
      if (pk?.engaged && pk.stretch > 2) {
        const gap = 7 + pk.stretch * 0.09;
        for (let d = gap; d < pk.stretch; d += gap) {
          const t = d / pk.stretch;
          ctx.beginPath();
          ctx.arc(pk.ax + pk.ux * d, pk.ay + pk.uy * d,
            1.1 + t * 1.3, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${t > 0.7 ? INK : LOUD},${0.35 + t * 0.55})`;
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(pk.ax + pk.ux * pk.stretch, pk.ay + pk.uy * pk.stretch,
          4.5, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${INK},0.9)`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else if (sp) {
        const age = nowMs - sp.t0;
        if (age > 750 || reduced.current) pluckSpring.current = null;
        else {
          const decay = Math.exp(-age / 240);
          const len = sp.amp;
          const visRate = pluckHz(sp.id, sp.amp) / PLUCK_VIS_REF_HZ;
          for (let d = 6; d < len; d += 7) {
            const t = d / len;
            const off = Math.sin(t * Math.PI) *
              Math.sin(age / 55 * visRate) * len * 0.16 * decay;
            ctx.beginPath();
            ctx.arc(sp.ax + sp.ux * d - sp.uy * off,
              sp.ay + sp.uy * d + sp.ux * off, 1.5, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${LOUD},${0.75 * decay})`;
            ctx.fill();
          }
        }
      }
    }

    /* position DOM labels by the same projection, then declutter:
       pills that would overlap push apart vertically (the mobile
       top cluster used to stack UCSC/Toolbox/Orchestrade). */
    interface Placed { el: HTMLButtonElement; id: string; lx: number; ly: number; sx: number; sy: number; half: number; hh: number; scale: number; op: number; opBase: number; z: number; plate: boolean; cityL: number; cityR: number }
    /* short-landscape pill floor under the backdrop name (mistake
       #13, eighth surface): the flat ly>=104 floor put the AI
       Discord pill's top at y=90 against a name baseline of ~95
       at 667/740, shearing BERAT's T foot. Desktop shelves pills
       sideways clear of the inner letters; the landscape channel
       is too narrow for that (east lands on ERCEVIK's E), so the
       floor drops below the baseline instead: name top 72 +
       .8*7.8vh font to the baseline, +4 clearance, + pill
       half-height. */
    const landFloor = (hh: number) => Math.max(104, 76 + h * 0.078 * 0.8 + hh);
    /* cursor parallax translates the whole globe layer -7px*par.x
       (CSS .globe-layer), pills included, but the edge clamps below
       modelled layer coords as viewport coords — with the cursor
       parked right, a pill clamped to the 12px phone inset sat 9px
       off the bezel (measured Retention/SkillOptimizer at 390/320
       after a drag; Orchestrade 10px on the right with the cursor
       left, 768 pills 12px vs the 14px inset). Shift every clamp
       bound by +7*par.x so the inset holds in viewport space; the
       pill still rides the layer and stays on its city. */
    const parShift = par.current.x * 7;
    const placed: Placed[] = [];
    for (const n of NODES) {
      const el = labelRefs.current.get(n.id);
      if (!el) continue;
      const p = project(NODE_VEC[n.id]);
      const sx = cx + p.x * R, sy = cy - p.y * R;
      cityScreen.current.set(n.id, { x: sx, y: sy, z: p.z });
      const ux = p.x, uy = -p.y;
      const ul = Math.hypot(ux, uy);
      /* phone: pills sit further out toward the limb and render
         smaller — at full size the north cluster walled over the
         cities and the curved name */
      let off = (h < 520 ? 30 : w < 760 ? 56 : 40) + (n.tier === 1 ? 14 : 0);
      /* nameplate bias: a city near disc centre has no radial
         "outward" for its pill — the @GrokSet plate pill sat dead
         on its own skyline at home view and through descent, the
         signature city hidden behind its label. Blend the offset
         direction toward straight up as centrality grows, and
         stretch the offset so the pill clears the plaza rim:
         centre pills ride above their city like a nameplate, limb
         pills keep the radial offset. The selected pill takes the
         full bias on the descent zoom ramp, rising off the towers
         as you land instead of covering them. */
      const selRamp = selectedRef.current === n.id
        ? clamp((rot.current.zoom - 1.02) / 0.3, 0, 1) : 0;
      const upBias = Math.max(clamp(1 - ul / 0.5, 0, 1), selRamp * 0.9);
      let dirx = ul > 0.001 ? ux / ul : 0;
      let diry = ul > 0.001 ? uy / ul : -1;
      dirx *= 1 - upBias * 0.82;
      diry = diry * (1 - upBias * 0.82) - upBias * 0.82;
      const dl = Math.hypot(dirx, diry) || 1;
      dirx /= dl; diry /= dl;
      off *= 1 + upBias * 0.95;
      if (selRamp > 0)
        off = Math.max(off, (R * 0.146 + 42) * selRamp + off * (1 - selRamp));
      /* depth cueing: front pills full-size, limb pills shrink on a
         power curve and fade in a narrow band — a linear ramp left
         half-readable ghost pills (GenPlay AI at every width) reading
         as smudges, not depth. Front size unchanged (z=1 → 1.08). */
      const scale = (0.66 + 0.42 * Math.pow(Math.max(0, p.z), 1.5)) * (h < 520 ? 0.72 : w < 760 ? 0.8 : 1);
      /* the zone limb-fade floor (#86) widened this band until a
         zone pill at the far limb sat at .12 opacity — UCSC
         Researcher a legible smudge beside the role copy in the
         Work flight, pointer-events already none. Floor the
         ramp: below .22 of the band the pill is gone, above it
         the remap keeps the crossing continuous (no pop), and
         bystander dimming (dimF, applied after) is untouched. */
      const fadeRaw = clamp((p.z - (zoneKeep?.has(n.id) ? 0.1 : 0.25)) / 0.12, 0, 1);
      const fadeT = clamp((fadeRaw - 0.22) / 0.78, 0, 1);
      const op = fadeT * fadeT * (3 - 2 * fadeT) *
        (!focusKeep || focusKeep.has(n.id) ? 1 : dimF);
      let size = labelSize.current.get(n.id);
      if (!size) {
        size = { w: el.offsetWidth, h: el.offsetHeight };
        labelSize.current.set(n.id, size);
      }
      const half = (size.w * scale) / 2;
      /* own-city clearance (mistake #28): the fixed offset was
         modelled on the plaza centre, but a limb skyline leans
         outward along the pill's radial direction — the signature
         tower top lands ~54px from centre at 1440, so the
         SkillOptimizer pill sat opaque across its own towers and
         Course Assistant/Toolbox grazed theirs, while centre
         cities (nameplate bias) and the selected pill (descent
         ramp) floated clear. Project the actual tower tops (same
         hScale as the draw) plus the plaza rim along the pill
         direction and stretch the offset past them, with the
         pill's near edge escaping on whichever axis clears first
         — the rect support function overshot by the pill's long
         axis and shoved north pills into the backdrop name. */
      const hh = (size.h * scale) / 2;
      const hScale = 0.24 + 0.76 * clamp(p.z * 1.6, 0, 1);
      let cityExt = 0, cityL = sx, cityR = sx;
      for (const t of CITIES[n.id]) {
        const top = project({
          x: t.base.x * (1 + t.h * hScale),
          y: t.base.y * (1 + t.h * hScale),
          z: t.base.z * (1 + t.h * hScale),
        });
        const tx = (top.x - p.x) * R, ty = -(top.y - p.y) * R;
        const foot = t.w * R * 0.5;
        cityExt = Math.max(cityExt, tx * dirx + ty * diry + foot);
        cityL = Math.min(cityL, sx + tx - foot);
        cityR = Math.max(cityR, sx + tx + foot);
      }
      const pe = project(NODE_BASIS[n.id].east);
      const pn = project(NODE_BASIS[n.id].north);
      const pr = plazaR(n, R) * 0.9;
      cityExt = Math.max(cityExt, pr * Math.hypot(
        pe.x * dirx - pe.y * diry, pn.x * dirx - pn.y * diry));
      const escape = Math.min(
        (half + 8) / Math.max(0.2, Math.abs(dirx)),
        (hh + 8) / Math.max(0.2, Math.abs(diry)));
      /* cap the clearance increment at the backdrop-name baseline
         (geometry mirrors nameKeepOut): uncapped, the Discord
         pill's clearance shoved it into the name band at 1440 and
         keep-out dropped + shelved it east into the gap, detached
         from its city in a stack under UC Santa Cruz. Pills whose
         base offset already rides in the band (UC Santa Cruz)
         keep it — the cap only limits the new force. */
      let clearOff = cityExt + escape;
      if (w >= 921 && h > 520 && diry < -0.05) {
        const font = w <= 1100 ? w * 0.07 : w * 0.083;
        const baseline = Math.max(76, h * 0.09) + font * 0.87;
        clearOff = Math.min(clearOff,
          (sy - baseline - 4 - hh) / -diry);
      }
      off = Math.max(off, clearOff);
      /* edge inset matches the nav margin: at 390 the
         SkillOptimizer pill clamped to 6px off the screen edge and
         read clipped against the bezel, out of step with the 12px
         phone margins — and the same 6px survived at tablet widths,
         where the nav sits 14px in and limb pills (SkillOptimizer
         at 768 home, Course Assistant/AI Discord in the 768/820/900
         descent) pinned 8px proud of every other surface's margin,
         reading clipped against the bezel. 12 phone, 14 above. */
      const edge = w < 760 ? 12 : 14;
      const lx = clamp(sx + dirx * off, half + edge + parShift, w - half - edge + parShift);
      /* phone floor clears the role/stats/links stack with the pill's
         own half-height to spare (role top sits 262px off the bottom
         at 390x844; a 268 reserve centred pills on its top edge), not
         just the rail */
      /* short landscape: floor below the nav and the backdrop-name
         baseline (landFloor) — a pill rotating to the north limb
         passed behind the nav bar at 740x360, then sheared
         BERAT's T foot at the flat 104 floor. Its bottom
         reserve is the desktop one, not the phone stack's: at
         740 wide the phone reserve sat above the 104 floor, so
         clamp pinned every pill to one row at ly=92. */
      const ly = clamp(sy + diry * off, h < 520 ? landFloor((size.h * scale) / 2) : 84,
        h - (h < 520 ? 150 : w < 760 ? 292 : 150));
      placed.push({ el, id: n.id, lx, ly, sx, sy, half, hh, scale, op, opBase: op, z: p.z, plate: !!n.plate, cityL, cityR });
    }
    /* short landscape: the north cluster projects into the ~280px
       channel between the side cards — seven pills crushed into one
       overlapping row under the nav, half behind the cards. Keep
       the four nearest labels (plate / hovered / selected always
       stay); the rest yield to their city, cross-fading with z so
       rotation swaps labels without popping. Rail, Index and
       keyboard focus (which flies the globe to the node) still
       reach every entry. */
    if (h < 520) {
      const rank = placed.filter((q) => q.op > 0.05).sort((a, b) => b.z - a.z);
      if (rank.length > 4) {
        const cut = rank[3].z;
        for (const q of rank.slice(4)) {
          if (q.plate || q.id === focusId) continue;
          q.op *= clamp((q.z - cut + 0.05) / 0.1, 0, 1);
        }
      }
    }
    /* short landscape side cards (CSS: role left:20 w:min(214,25vw),
       stats right:20 w:min(202,24vw), both from y~92): a pill in
       their band stays in the channel between them instead of
       sliding under a card — @GrokSet lost its index and
       Orchestrade its NOW badge that way. Below the cards the
       full width is fair game again. */
    const channel = h < 520 && w >= 700
      ? { l: 26 + Math.min(214, w * 0.25), r: w - 26 - Math.min(202, w * 0.24) }
      : null;
    const clampChannel = (q: Placed) => {
      if (channel && q.ly < 228)
        q.lx = clamp(q.lx, channel.l + q.half, channel.r - q.half);
    };
    /* desktop: southern city pills landed directly on top of the
       centred Resume/GitHub/LinkedIn/Email row — same pill shape,
       ~6px apart, reading as a second row of buttons. Pills whose
       span crosses the links row yield above it with a clear gap;
       the leader line keeps the city association. */
    /* the lowest centre a pill may take before it slides under the
       links row / corner cards — declutter reads the same ceiling,
       so a push-apart can never shove a pill back under a card
       (Toolbox was re-yielded up into @GrokSet after declutter had
       separated them, tucking its top under the plate pill) */
    const yieldCeil = (q: Placed) => {
      let ceil = Infinity;
      if (w >= 761 && h > 520 &&
          q.lx + q.half > cx - 248 && q.lx - q.half < cx + 248)
        ceil = Math.min(ceil, h - 178);
      if (w >= 761 && w <= 920 && h > 520) {
        const roleR = 18 + Math.min(h >= 700 ? 252 : 270, w * 0.34) + 36;
        const statsL = w - 18 - Math.min(292, w * 0.38) - 36;
        if (q.lx - q.half < roleR)
          ceil = Math.min(ceil, h - (h >= 700 ? 376 : 388));
        if (q.lx + q.half > statsL)
          ceil = Math.min(ceil, h - 348);
      }
      return ceil;
    };
    const yieldLinks = (q: Placed) => { q.ly = Math.min(q.ly, yieldCeil(q)); };
    /* tablet band (761-1180): the frosted role/stats cards sit over
       the southern limb and southern pills slid UNDER them — at
       768 the UCSC Researcher pill was clipped mid-word by the
       stats card, Toolbox by the role card. Same yield as the
       links row: a pill whose span crosses a card rises above the
       card top (role card is taller in tall portrait, where the
       thesis/legend are restored); leader line keeps the city. */
    /* role card top sits h-354 in the 921-1180 band (measured
       1024/1100/980), so a 324 reserve parked the Course
       Assistant pill centre 30px INSIDE the card, clipped
       mid-index; the 388 reserve in yieldCeil clears the top by
       pill half-height + gap */
    /* 921-1180: that vertical yield overshot — the southern pills
       only graze the frosted cards' inner corners, so rising above
       the card top yanked Course Assistant / Toolbox ~230px up
       into mid-globe, detached from their cities with the leader
       hidden behind the card (1024/980 home view). The channel
       between the cards is wide in this band: a pill low enough to
       overlap a card slides sideways into the channel instead and
       shelves above the links row (yieldCeil), beside its city
       like the 1180+ home view. Card geometry mirrors CSS:
       role left:18 w:min(270,30vw) to 1100 then min(308,26vw),
       stats right:18 w:min(292,38vw); bottoms 148 to 1100, 104
       above; role ~206 tall, stats ~153. Above 1180 the corners
       are bare text (4vw insets, role min(308,26vw), stats
       min(300,26vw), bottom:104) and the limb reaches into them:
       a near-side pill rotating south-east fragmented across the
       stats copy at 1440 ("…ese Researcher" ghosting through
       TWEETS STUDIED) because only far-side labels faded there.
       Same channel slide — fading instead killed home-view
       labels at 1181 (Course Assistant vanished, Toolbox
       ghosted), while the channel is wide and the leader line
       keeps the association. Focused/selected pills are exempt
       in the desktop band: descent keeps them clear and they
       are being read. */
    const clampTabletChannel = (q: Placed) => {
      if (w < 921 || h <= 520) return;
      const desk = w > 1180;
      if (desk && (q.id === focusId || q.id === selectedRef.current)) return;
      const roleR = desk ? w * 0.04 + Math.min(308, w * 0.26)
        : 18 + (w <= 1100 ? Math.min(270, w * 0.3) : Math.min(308, w * 0.26));
      const statsL = desk ? w * 0.96 - Math.min(300, w * 0.26)
        : w - 18 - Math.min(292, w * 0.38);
      const roleTop = desk ? h - 104 - 206 : h - (w <= 1100 ? 354 : 313);
      const statsTop = desk ? h - 104 - 153 : h - (w <= 1100 ? 301 : 257);
      const hitsRole = q.lx - q.half < roleR && q.ly + q.hh > roleTop;
      const hitsStats = q.lx + q.half > statsL && q.ly + q.hh > statsTop;
      if (hitsRole || hitsStats) {
        /* blend over 70px of card overlap so a pill rotating south
           slides into the channel instead of teleporting sideways
           the frame it crosses the card top. Depth is the deeper
           of the vertical overlap and the horizontal intrusion:
           wheel-zoom pushes an east-limb pill outward radially,
           so it can sit 130px+ into the stats block while only
           ~40px below its top — vertical depth alone blended it
           half-way and left "GenPlay AI" fragmented under the
           1.09M figure at max zoom (mistake #21, zoom surface).
           Both terms are continuous as the pill moves, so the
           slide still ramps instead of teleporting. */
        const depth = Math.max(
          hitsRole ? q.ly + q.hh - roleTop : 0,
          hitsStats ? q.ly + q.hh - statsTop : 0,
          hitsRole ? roleR - (q.lx - q.half) : 0,
          hitsStats ? q.lx + q.half - statsL : 0);
        const k = clamp(depth / 70, 0, 1);
        const target = clamp(q.lx, roleR + q.half + 6, statsL - q.half - 6);
        q.lx += (target - q.lx) * k;
      }
    };
    const yieldCards = (q: Placed) => { clampTabletChannel(q); yieldLinks(q); };
    /* backdrop-name keep-out, fifth surface of mistake #13: the
       limb geometry floors keep ERCEVIK's E clear of the planet,
       but in the 921-1180 band the UC Santa Cruz pill itself
       parked over the E's lower stem/bottom arm (pill 599-738 x
       115-147 vs baseline ~142 at 1024; at 1100 the E vanished
       whole) and the backdrop read "FRCEVIK"/"RCEVIK" again.
       Seventh surface (2026-12-18): the 1180 ceiling left the
       same pill riding opaque over the E stem/middle arm at
       1280/1440/1920 (pill 831-970 vs E 873-947 at 1440) and
       SkillOptimizer grazing BERAT's T bottom at 1280 — no
       ceiling now, every width >=921. A pill crossing an inner
       letter (BERAT's T, ERCEVIK's E) inside the name band
       shelves sideways clear of it, blended by overlap depth
       so rotation slides it in instead of teleporting. Name
       geometry mirrors the CSS bands (7vw type to 1100, 8.3vw
       above; measured E stem .657w / T .365-.404w in the narrow
       band, .606w / .334-.381w above it). Focused/selected
       pills are exempt — descent keeps them clear and they are
       being read. */
    /* the lowest centre a word-zone pill may take without
       crossing the backdrop name — nameKeepOut drops pills to
       this shelf, and declutter reads it as the up-floor, so a
       push-apart can never shove a pill back onto the letters
       for the final keep-out to re-drop onto its neighbour
       (320x568: AI Discord and @GrokSet both shelf-dropped
       after declutter, overlapping 32x5px, 2026-12-19) */
    const nameShelf = (q: Placed): number | null => {
      if (h <= 520 || q.id === focusId || q.id === selectedRef.current)
        return null;
      if (w < 761) {
        const pFont = w * 0.106;
        const intrusion =
          Math.max(0, Math.min(q.lx + q.half, w * 0.44) - Math.max(q.lx - q.half, w * 0.06)) +
          Math.max(0, Math.min(q.lx + q.half, w * 0.94) - Math.max(q.lx - q.half, w * 0.476));
        return intrusion > 0 ? 86 + pFont * 0.87 + 6 + q.hh : null;
      }
      if (w < 921 && w / h < 0.9) return null;
      const font = w <= 1100 ? w * 0.07 : w * 0.083;
      const eStem = w * (w <= 1100 ? 0.648 : 0.606);
      const tRight = w * (w <= 1100 ? 0.404 : 0.381);
      const bLeft = w * (w <= 1100 ? 0.15 : 0.1);
      const intrusion =
        Math.max(0, Math.min(q.lx + q.half, tRight) - Math.max(q.lx - q.half, bLeft)) +
        Math.max(0, Math.min(q.lx + q.half, w * 0.98) - Math.max(q.lx - q.half, eStem));
      return intrusion > 0
        ? Math.max(76, h * 0.09) + font * 0.87 + 6 + q.hh : null;
    };
    const nameKeepOut = (q: Placed) => {
      /* eleventh surface: 761-920 wide aspect shares the narrow
         band's name geometry (CSS), so the keep-out runs there
         too — north pills parked under the nav across BER/EVIK
         at 900x700. Tall tablet keeps the base name above the
         globe and stays exempt, as does phone. */
      if (h <= 520) return;
      if (q.id === focusId || q.id === selectedRef.current) return;
      /* twelfth surface: phone was exempt, so on short phones the
         north pills parked across the backdrop name (320x568 read
         "E / RCEVIK"). geom() shrinks the planet there; this is
         the final guard — a pill intruding into either word zone
         (name is 10.6vw type at top:86, BERAT .06-.44w, ERCEVIK
         .476-.94w) drops below the baseline, blended by
         intrusion like the desktop word-zone drop. */
      if (w < 761) {
        const pFont = w * 0.106;
        const pBaseline = 86 + pFont * 0.87;
        const pCapTop = pBaseline - pFont * 0.72;
        const pOverlap = Math.min(q.ly + q.hh, pBaseline) -
          Math.max(q.ly - q.hh, pCapTop);
        if (pOverlap <= 0) return;
        const pIntrusion =
          Math.max(0, Math.min(q.lx + q.half, w * 0.44) - Math.max(q.lx - q.half, w * 0.06)) +
          Math.max(0, Math.min(q.lx + q.half, w * 0.94) - Math.max(q.lx - q.half, w * 0.476));
        const pDropTo = pBaseline + 6 + q.hh;
        if (pIntrusion > 0 && pDropTo > q.ly)
          q.ly += (pDropTo - q.ly) * clamp(pIntrusion / 28, 0, 1);
        return;
      }
      if (w < 921 && w / h < 0.9) return;
      const font = w <= 1100 ? w * 0.07 : w * 0.083;
      const baseline = Math.max(76, h * 0.09) + font * 0.87;
      /* measure overlap against the full cap band, ramped by
         2.2x in slide() so ~13px of vertical travel shelves
         fully. The old bottom-arm strip (baseline-.2em) missed
         a pill riding high in the band: at 1280 the UC Santa
         Cruz pill (y122-153, baseline ~168) covered the E's
         stem and middle arm while only 6px of it reached the
         bottom-arm strip, so the slide stalled at ~70% and the
         pill still overlapped the stem by 17px. A pill grazing
         from below still ramps on its top edge entering the
         band, same as before. */
      const capTop = baseline - font * 0.72;
      const vOverlap = Math.min(q.ly + q.hh, baseline) -
        Math.max(q.ly - q.hh, capTop);
      if (vOverlap <= 0) return;
      const eStem = w * (w <= 1100 ? 0.648 : 0.606);
      const tLeft = w * (w <= 1100 ? 0.365 : 0.334);
      const tRight = w * (w <= 1100 ? 0.404 : 0.381);
      /* ninth surface (2026-12-18): shelving only guarded the
         inner letters, so at short desktop heights (1024x600,
         1280x600/720, 1440x700) the SkillOptimizer pill sat
         opaque across BERAT's B-E-R-A stems — shelved clear of
         the T, fragmenting the rest of the word. A pill whose
         span intrudes into either word zone (B..T or E..K; the
         planet-occluded gap between them stays exempt, UC Santa
         Cruz rides there) drops below the baseline instead,
         blended by intrusion depth so rotation lowers it
         gradually. At tall heights north pills already clear
         the baseline, so vOverlap is 0 and nothing moves. */
      const bLeft = w * (w <= 1100 ? 0.15 : 0.1);
      const intrusion =
        Math.max(0, Math.min(q.lx + q.half, tRight) - Math.max(q.lx - q.half, bLeft)) +
        Math.max(0, Math.min(q.lx + q.half, w * 0.98) - Math.max(q.lx - q.half, eStem));
      if (intrusion > 0) {
        const dropTo = baseline + 6 + q.hh;
        if (dropTo > q.ly)
          q.ly += (dropTo - q.ly) * clamp(intrusion / 28, 0, 1);
      }
      const slide = (zoneL: number, zoneR: number, target: number) => {
        const depth = Math.min(q.lx + q.half - zoneL, zoneR - (q.lx - q.half), vOverlap * 2.2);
        if (depth <= 0) return false;
        /* mistake #28, shelf surface: the shelf target was modelled
           on the letter alone, so UC Santa Cruz shelved into the
           name gap with its right end cutting through its own
           skyline (city under the E, pill parked on the towers).
           Shelf far enough to clear the city's tower extent too,
           bounded so the pill never trades one letter for another:
           a gap shelf stays in the gap, a T-left shelf stays left. */
        if (target < q.sx) target = Math.min(target, q.cityL - 8 - q.half);
        else target = Math.max(target, q.cityR + 8 + q.half);
        target = target < tLeft
          ? Math.min(target, tLeft - 10 - q.half)
          : clamp(target, tRight + 10 + q.half, eStem - 10 - q.half);
        q.lx += (target - q.lx) * clamp(depth / 28, 0, 1);
        return true;
      };
      /* E first: it is the letter that keeps disappearing. Its
         pill approaches from the planet-occluded gap, so it
         always shelves back into the gap. The T pill can arrive
         from either side — SkillOptimizer from the left at
         1280, a centre city from the gap — so it shelves to the
         side it approached from instead of being yanked across
         the letter into mid-globe. */
      if (!slide(eStem - 6, eStem + font * 0.62, eStem - 10 - q.half)) {
        if (q.lx < (tLeft + tRight) / 2)
          slide(tLeft - 6, tRight + 6, tLeft - 10 - q.half);
        else
          slide(tLeft - 6, tRight + 6, tRight + 10 + q.half);
      }
    };
    placed.forEach(clampChannel);
    placed.forEach(yieldCards);
    placed.forEach(nameKeepOut);
    /* panel keep-out: while landed, a pill sliding under the open
       panel kept its dimmed .4 and peeked from behind the panel
       edge — half a pill read as a rendering bug, not depth (the
       UCSC Researcher pill under the @GrokSet panel). Fade pills
       out as their span crosses the panel's left edge; pills clear
       of the panel stay dimmed-but-clickable. The selected pill is
       exempt on desktop: descent keeps it clear.
       Phone is the eighth surface of mistake #15: the sheet does
       NOT occlude cleanly — a tall sheet's top edge sheared pills
       in half above it (SkillOptimizer at 360x740, AI Discord
       Chatbot at 390x844), the selected pill included, since the
       sheet header already carries the title. All pills fade out
       while the sheet is open (sheetPills, lerped in the loop so
       they return as it sinks) and the globe reads quiet behind
       it, like the hero corners. Short landscape keeps its pills:
       there the panel is a top card, not a sheet. */
    if (selectedRef.current && w >= 761) {
      const panelL = w - 22 - Math.min(410, w - 44);
      for (const q of placed) {
        /* the focused pill is exempt, like navFade: it is the one
           being read, even while landed */
        if (q.id === selectedRef.current || q.id === focusId) continue;
        q.op *= clamp((panelL - 6 - (q.lx + q.half)) / 40, 0, 1);
      }
    }
    /* fade updated here, in draw, so it tracks the descent flight
       frames too — the motion loop only starts after landing, and
       the sheet (CSS) rises at click. Time-based (~110ms constant),
       not per-frame: at low frame rates a fixed lerp crawled and
       the sheared pill lingered seconds. */
    {
      const target = selectedRef.current && w <= 760 && h > 500 ? 0 : 1;
      const nowMs = performance.now();
      const dt = Math.min(500, nowMs - (sheetPillsT.current || nowMs));
      sheetPillsT.current = nowMs;
      const cur = sheetPills.current;
      sheetPills.current = Math.abs(target - cur) <= 0.01 ? target
        : reduced.current ? target
        : cur + (target - cur) * (1 - Math.exp(-dt / 110));
    }
    if (w <= 760 && h > 500)
      for (const q of placed) q.op *= sheetPills.current;
    /* nav keep-out: descent scales the globe up and northern pills
       crush against the ly floor, ghosting half-readable beside the
       nav bar and across the backdrop name (AI Discord Chatbot /
       UC Santa Cruz in the @GrokSet descent). Fade pills out as
       they enter the nav/name band — but only once zoomed/landed:
       at hero zoom the UC Santa Cruz pill rides by the name
       (nameKeepOut shelves it into the gap, clear of the E at
       every desktop width since 2026-12-18), and the fade left
       it a 55% ghost smudged across the letters. Strength
       ramps with zoom so crossing 1.03 never pops.
       Short landscape is exempt — its channel pills live under the
       nav by design and are already rank-limited. The focused pill
       is exempt: it is the one being read. */
    const navFadeK = selectedRef.current
      ? 1 : clamp((rot.current.zoom - 1.03) / 0.12, 0, 1);
    const navFade = (q: Placed) =>
      h < 520 || q.id === focusId || navFadeK <= 0
        ? 1 : 1 - navFadeK * (1 - clamp((q.ly - 100) / 56, 0, 1));
    for (const q of placed) q.op *= navFade(q);
    const vis = placed.filter((q) => q.op > 0.05);
    for (let iter = 0; iter < 4; iter++) {
      for (let i = 0; i < vis.length; i++) {
        for (let j = i + 1; j < vis.length; j++) {
          const A = vis[i], B = vis[j];
          const overlapX = A.half + B.half + 8 - Math.abs(A.lx - B.lx);
          /* real pill heights: the plate pill is 45px tall, so the
             old fixed 40px separation tucked Toolbox under it */
          const overlapY = A.hh + B.hh + 6 - Math.abs(A.ly - B.ly);
          if (overlapX <= 0 || overlapY <= 0) continue;
          /* phone width can't afford vertical-only stacking — when
             sideways is the shallower escape, take it */
          if (w < 760 && overlapX < overlapY) {
            const dir = A.lx <= B.lx ? -1 : 1;
            A.lx = clamp(A.lx + dir * (overlapX / 2 + 1), A.half + 12 + parShift, w - A.half - 12 + parShift);
            B.lx = clamp(B.lx - dir * (overlapX / 2 + 1), B.half + 12 + parShift, w - B.half - 12 + parShift);
            continue;
          }
          const [up, down] = A.ly <= B.ly ? [A, B] : [B, A];
          /* split the push, but the down pill stops at its yield
             ceiling and the up pill absorbs the rest (and vice
             versa at the ly floor) instead of re-overlapping. The
             selected pill never moves: declutter shoving it back
             down would re-cover the city it just rose off. */
          const need = overlapY + 2;
          const selId = selectedRef.current;
          const downMove = down.id === selId ? 0
            : Math.min(need / 2, Math.max(0, yieldCeil(down) - down.ly));
          const upFloor = Math.max(h < 520 ? landFloor(up.hh) : 80,
            nameShelf(up) ?? 0);
          const upMove = up.id === selId ? 0
            : Math.min(need - downMove, Math.max(0, up.ly - upFloor));
          up.ly -= upMove;
          if (down.id !== selId)
            down.ly += Math.min(need - upMove, Math.max(0, yieldCeil(down) - down.ly));
        }
      }
    }
    for (const q of placed) {
      q.ly = clamp(q.ly, h < 520 ? landFloor(q.hh) : 80,
        h - (h < 520 ? 148 : w < 760 ? 292 : 148));
      clampChannel(q);
      yieldLinks(q);
      yieldCards(q);
      nameKeepOut(q);
      /* final edge clamp: declutter/keep-out slides could leave a
         pill back at the bezel after the initial inset */
      const edge = w < 760 ? 12 : 14;
      q.lx = clamp(q.lx, q.half + edge + parShift, w - q.half - edge + parShift);
      /* a far-side label drifting behind the stats/role corners read
         as clutter under the pills — fade it out there (near-side
         pills slide into the channel instead, clampTabletChannel).
         Fade by actual overlap with the modelled corner rects, not
         a crude zone: the flat 0.18 zone ghosted pills that were
         clear of both cards (Course Assistant / UCSC Researcher at
         0.18 beside the corners mid-drag, legible fragments over
         the disc). Clear of a card = opaque; 56px of overlap =
         gone; the ramp only shows while crossing the card edge. */
      if (w >= 760 && h > 520 && q.z < 0.5) {
        const inset = w >= 1680 ? Math.max(w * 0.04, w / 2 - 800) : w * 0.04;
        const roleR = w > 920 ? inset + Math.min(308, w * 0.26)
          : 18 + Math.min(252, w * 0.34);
        const statsL = w - (w > 920 ? inset + Math.min(300, w * 0.26)
          : 18 + Math.min(292, w * 0.38));
        const roleTop = w > 920 ? h - 300 : h - 390;
        const statsTop = w > 920 ? h - 260 : h - 360;
        const depthL = q.ly + q.hh > roleTop
          ? Math.min(q.lx + q.half, roleR) - Math.max(q.lx - q.half, 0) : 0;
        const depthR = q.ly + q.hh > statsTop
          ? Math.min(q.lx + q.half, w) - Math.max(q.lx - q.half, statsL) : 0;
        const depth = Math.max(depthL, depthR, 0);
        if (depth > 0) q.op *= 1 - clamp(depth / 56, 0, 1);
      }
      /* declutter may have pushed a pill up into the nav band after
         its fade was computed — cap it there too */
      q.op = Math.min(q.op, navFade(q));
      /* refused keystroke: the surviving candidates shake 2px
         (reduced motion: a brief dim pulse instead) */
      const refuseAge = now - prefixRefuse.current.start;
      let refuseX = 0;
      if (refuseAge < PREFIX_REFUSE_MS && prefixRefuse.current.ids.has(q.id)) {
        if (reduced.current) { if (refuseAge < 90) q.op *= 0.55; }
        else refuseX = Math.sin(refuseAge / PREFIX_REFUSE_MS * Math.PI * 3) *
          PREFIX_REFUSE_PX * (1 - refuseAge / PREFIX_REFUSE_MS);
      }
      q.el.style.transform =
        `translate(${q.lx + refuseX}px,${q.ly}px) translate(-50%,-50%) scale(${q.scale})`;
      /* touch target: extend the hit area to 44px tall whatever
         the depth scale shrank the visual pill to (see the
         .globe-node::after rule); clamped so a front pill that
         already clears 44 barely grows into its neighbours */
      const hit = clamp((44 - q.hh * 2) / (2 * q.scale), 2, 18);
      q.el.style.setProperty("--hit", `${hit.toFixed(1)}px`);
      /* critical angle: face alpha from sphere position, quantised
         to .01 and skipped when unchanged (the --dive pattern) so
         idle frames write nothing; shadow alpha couples to
         absorption (clearer centre glass casts less). Meta sheds
         under scale .85 — the aria-label still carries the kind. */
      const face = Math.round((PILL_FACE_FLOOR + PILL_FACE_SPAN *
        (1 - clamp(q.z, 0, 1)) ** 2) * 100) / 100;
      if (q.el.dataset.face !== String(face)) {
        q.el.dataset.face = String(face);
        q.el.style.setProperty("--face", String(face));
        q.el.style.setProperty("--shadow-a",
          (0.42 * face / 0.86).toFixed(3));
      }
      const shed = q.scale < 0.85 ? "1" : "";
      if (q.el.dataset.shed !== shed) q.el.dataset.shed = shed;
      /* INSERTION candidates rise: never limb-faded while the
         question is open, so both answers stay clickable */
      if (insertionRef.current?.includes(q.id)) q.op = Math.max(q.op, 0.97);
      /* SAY IT BACK: a ringing pill on the far side/limb keeps
         enough opacity for its ring to read, under insertion's
         rise so the calm hierarchy holds */
      if (quoteRef.current.hits.has(q.id)) q.op = Math.max(q.op, 0.85);
      /* critical-angle snap, write site only: q.op internal values
         (declutter rank, leader-line alpha, pointer threshold)
         stay original. The snap remaps the MATERIAL opacity
         (limb fade x dimF, opBase); spatial fades multiplied into
         q.op since (nav/panel-edge/sheet/corner) re-apply as a
         ratio, so a pill sliding under the panel still dissolves
         instead of silvering back. Insertion/quote floors then
         re-assert on the written value, hierarchy intact. */
      const snapT = clamp((q.opBase - 0.25) / 0.2, 0, 1);
      const snapS = snapT * snapT * (3 - 2 * snapT);
      const snapped = q.opBase < 0.35 ? q.opBase
        : PILL_OP_FLOOR + (1 - PILL_OP_FLOOR) * (q.opBase - 0.35) / 0.65;
      let writeOp = (q.opBase + (snapped - q.opBase) * snapS) *
        (q.opBase > 0.001 ? clamp(q.op / q.opBase, 0, 1) : 0);
      if (insertionRef.current?.includes(q.id))
        writeOp = Math.max(writeOp, 0.97);
      if (quoteRef.current.hits.has(q.id))
        writeOp = Math.max(writeOp, 0.85);
      q.el.style.opacity = String(writeOp);
      q.el.style.zIndex = insertionRef.current?.includes(q.id)
        ? "30" : quoteRef.current.hits.has(q.id)
        ? "24" : String(10 + Math.round(q.z * 8));
      q.el.style.pointerEvents = q.op > 0.35 ? "auto" : "none";
    }

    /* leader lines: a hairline from each pill back to its city, so
       the label-to-place association survives declutter pushes.
       Drawn AFTER final placement: the clamps above (channel,
       corner yields, name keep-out, nav/corner fades) move and
       fade pills, and lines drawn before them pointed at where
       the pill used to be — @GrokSet's pill floated ~90px off its
       city with the line ending in empty disc, and faded pills
       left orphan lines/dots at full strength (2026-12-20). The
       line starts at the pill's elliptical edge (half x hh), not
       half-width along the direction, which buried the start
       inside the pill on near-vertical offsets. */
    for (const q of placed) {
      if (q.op <= 0.05) continue;
      const dx = q.sx - q.lx, dy = q.sy - q.ly;
      const dist = Math.hypot(dx, dy);
      if (dist < 34) continue;
      const ux2 = dx / dist, uy2 = dy / dist;
      const edge = 1 / Math.hypot(ux2 / q.half, uy2 / q.hh) + 3;
      if (edge + 8 >= dist) continue;
      ctx.beginPath();
      ctx.moveTo(q.lx + ux2 * edge, q.ly + uy2 * edge);
      ctx.lineTo(q.sx - ux2 * 7, q.sy - uy2 * 7);
      ctx.strokeStyle = q.plate
        ? `rgba(${LOUD},${0.85 * q.op})` : `rgba(${INK},${0.5 * q.op})`;
      ctx.lineWidth = q.plate ? 1.4 : 1.1;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(q.sx, q.sy, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = q.plate
        ? `rgba(${LOUD},${0.9 * q.op})` : `rgba(${INK},${0.75 * q.op})`;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(q.sx, q.sy, 5.5, 0, Math.PI * 2);
      ctx.strokeStyle = q.plate
        ? `rgba(${LOUD},${0.4 * q.op})` : `rgba(${INK},${0.3 * q.op})`;
      ctx.stroke();
    }

    /* CONDITION ON A PREFIX: far-side matches bead on the limb
       at their true bearing (capillary-bead language, wave 45),
       crossfading with the pill as it limb-fades — the g-pair
       is near-antipodal, so without this the candidate set
       would silently hide a match. Dataset is the gate readout;
       deleted at rest so the calm hero stays byte-identical. */
    if (prefixIds) {
      const beadIds: string[] = [];
      for (const id of prefixIds) {
        const p = project(NODE_VEC[id]);
        if (p.z >= PREFIX_BEAD_Z) continue;
        const ul = Math.hypot(p.x, p.y);
        const ux = ul > 1e-4 ? p.x / ul : 0;
        const uy = ul > 1e-4 ? -p.y / ul : -1;
        const bx = cx + ux * R * 0.995, by = cy + uy * R * 0.995;
        const a = clamp((PREFIX_BEAD_Z - p.z) / 0.12, 0, 1);
        ctx.beginPath();
        ctx.arc(bx, by, 10.5, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${LOUD},${0.55 * a})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(bx, by, 5.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${LOUD},${0.95 * a})`;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(bx, by, 1.8, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${INK},${0.95 * a})`;
        ctx.fill();
        beadIds.push(id);
      }
      canvas.dataset.prefix = prefixRef.current;
      canvas.dataset.prefixBeads = beadIds.join(",");
    } else if (canvas.dataset.prefix) {
      delete canvas.dataset.prefix;
      delete canvas.dataset.prefixBeads;
    }

  }, [geom, project, marginOwnerAt]);

  /* ---------- motion loop ---------- */
  const rafId = useRef(0);
  const loopRunning = useRef(false);
  const loopGen = useRef(0);
  const lastStepT = useRef(0);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | 0>(0);
  // step() schedules its own restart via kickRef (declared beside
  // fluidRef, wave 90): referencing `kick` directly inside its own
  // body trips react-hooks/immutability.
  const burstRef = useRef<(id: string) => void>(() => {});
  const kick = useCallback(() => {
    if (loopRunning.current) return;
    if (idleTimer.current) { clearTimeout(idleTimer.current); idleTimer.current = 0; }
    loopRunning.current = true;
    lastStepT.current = performance.now() - FRAME_MS;
    /* Generation guard: a chain that ended (loopRunning=false) while a
       sibling chain was still scheduled let the next kick start a
       second chain — inertia and auto-rotation then applied 2-3x per
       frame and a 240px drag spun the globe 130 degrees. Only the
       newest chain may run. */
    const gen = ++loopGen.current;
    const step = () => {
      if (gen !== loopGen.current) return;
      /* WALL-CLOCK TURNS (wave 89): input clocks went wall-clock
         w83/86/87; world clocks were per-rAF-tick, so encounters,
         capture windows and cooling classified the monitor.
         k rescales every world increment; k=1 at 60Hz exactly.
         cityLag joins via exact M^k = alpha*M + beta*I (wave 92). */
      const nowMs = performance.now();
      const k = Math.min(nowMs - lastStepT.current, FRAME_DT_CAP_MS) / FRAME_MS;
      lastStepT.current = nowMs;
      const idleFor = nowMs - lastInteract.current;
      const canAuto = !reduced.current && visible.current && !document.hidden &&
        !selectedRef.current && !hoverGlobe.current && !focusWithin.current &&
        pointers.current.size === 0 && idleFor > 2600 &&
        !insertionRef.current && !prefixRef.current &&
        query.current.phase === "idle";
      let busy = false;
      if (canAuto) { rot.current.yaw += 0.00042 * k; busy = true; }
      /* LIVE ARTICULATION (wave 86): a drag held still froze vel
         hot — inertia is gated on pointers.size===0, so tide/lag/
         spin-temp kept reading a stopped hand as fast. Once the
         newest drag sample is older than the release window,
         the hand is saying nothing: vel is zero. */
      if (pointers.current.size > 0 && dragSamples.current.length &&
          performance.now() -
            dragSamples.current[dragSamples.current.length - 1].t >
            RELEASE_WINDOW_MS) {
        vel.current.yaw = 0;
        vel.current.pitch = 0;
      }
      /* GRAVITY CAPTURE gates: pointer-down kills the torque
         instantly; panel/menu/QUERY/reduced-motion never feel it */
      if (pointers.current.size > 0 || reduced.current ||
          selectedRef.current || menuOpenRef.current ||
          query.current.phase !== "idle") {
        grav.current.mode = "off";
      } else if (grav.current.mode === "off" &&
          Math.abs(vel.current.yaw) > GRAV_MIN_VEL) {
        grav.current.mode =
          Math.abs(vel.current.yaw) <= GRAV_ESCAPE_VEL ? "capture" : "flyby";
        grav.current.frames = 0;
      } else if (grav.current.mode === "spent" &&
          Math.abs(vel.current.yaw) <= GRAV_MIN_VEL) {
        grav.current.mode = "off";
      }
      const gravArmed = grav.current.mode === "capture" ||
        grav.current.mode === "flyby";
      /* inertia only after release: applying it during the drag too
         double-rotated (move handler + loop both turning the globe) */
      if (pointers.current.size === 0 && query.current.phase === "idle" &&
          (gravArmed || Math.abs(vel.current.yaw) > 0.00004 ||
           Math.abs(vel.current.pitch) > 0.00004)) {
        let decay = 0.88;
        if (gravArmed) {
          let torque = 0, well = 0;
          for (const n of ORDERED) {
            const pr = project(NODE_VEC[n.id]);
            if (pr.z <= GRAV_Z_MIN) continue;
            const dTheta = Math.acos(clamp(pr.z, -1, 1));
            const g = Math.exp(-(dTheta * dTheta) /
              (2 * GRAV_SIGMA * GRAV_SIGMA));
            torque -= GRAV_G * CITY_MASS[n.id] * pr.x * g;
            well = Math.max(well, CITY_MASS[n.id] * g);
          }
          if (grav.current.frames >= GRAV_MAX_FRAMES ||
              (Math.abs(vel.current.yaw) < GRAV_SETTLE_VEL &&
               Math.abs(torque) < GRAV_SETTLE_TORQUE)) {
            grav.current.mode = "spent";
          } else {
            if (grav.current.mode === "capture" ||
                Math.sign(torque) === Math.sign(vel.current.yaw))
              vel.current.yaw += torque * k;
            grav.current.frames += k;
            decay = 0.88 + GRAV_THIN * well;
          }
        }
        const dk = Math.pow(decay, k);
        rot.current.yaw += vel.current.yaw * (1 - dk) / (1 - decay);
        const pk = Math.pow(0.88, k);
        rot.current.pitch = clamp(rot.current.pitch +
          vel.current.pitch * (1 - pk) / 0.12, -1.15, 1.15);
        vel.current.yaw *= dk;
        vel.current.pitch *= pk;
        busy = true;
      }
      if (pulses.current.length) busy = true;
      /* next-token dashes march while a city is dwelled on;
         keyboard focus freezes the orbit, so without this the
         prediction would freeze mid-frame (reduced: static) */
      if (!reduced.current && hoverRef.current && !selectedRef.current &&
          pointers.current.size === 0) busy = true;
      /* spin temperature cooling after release: keep drawing so
         the prediction ranks visibly re-sharpen as it settles */
      if (!reduced.current && spinTemp.current > 0.01 &&
          !selectedRef.current) busy = true;
      /* orbital conversation keeps turning while the hero is live;
         freezes for panel/focus/reduced-motion so the loop can
         still idle-stop */
      if (!reduced.current && visible.current && !document.hidden &&
          !selectedRef.current && !focusWithin.current) {
        orbit.current.ang += 0.0016 * k;
        busy = true;
        /* drag friction couples yaw velocity into the human
           body; docking only when a collision lands near a
           front-facing city — no timer anywhere */
        const drive = clamp(vel.current.yaw, -0.022, 0.022) * 0.004;
        const sub = Math.ceil(k / 2), h = k / sub;
        let loss = 0;
        for (let i = 0; i < sub; i++)
          loss = Math.max(loss,
            turnStep(orbit.current.human, orbit.current.model, drive * h, h));
        if (loss > 0) {
          const { w, cx, cy, R } = geom();
          const t = orbit.current.human.ang;
          const rx = R * (w < 760 ? 1.07 : 1.24), ry = R * (w < 760 ? 0.3 : 0.36);
          const ex = Math.cos(t) * rx, ey = Math.sin(t) * ry;
          const px = cx + ex * Math.cos(-0.28) - ey * Math.sin(-0.28);
          const py = cy + ex * Math.sin(-0.28) + ey * Math.cos(-0.28);
          let best: string | null = null, bestD = R * 0.55;
          for (const n of ORDERED) {
            const pr = project(NODE_VEC[n.id]);
            if (pr.z <= 0.32) continue;
            const dd = Math.hypot(cx + pr.x * R - px, cy - pr.y * R - py);
            if (dd < bestD) { bestD = dd; best = n.id; }
          }
          if (best) burstRef.current(best);
          /* EXCHANGE PAYS THE FLUID (wave 104): the lost dKE
             lands in the body at the collision point. Ring
             sits at 1.07-1.24 R, so clamp to the 0.92 R rim —
             splash on the nearest edge, not in empty sky.
             Frontness scales amp: a back-side exchange spills
             faintly around the limb (0.30 floor), never
             through the body. As the human dampens toward the
             floors the payments shrink with it (~9% of home);
             energy leaves only into the fluid. */
          let dx = (px - cx) / R, dy = -(py - cy) / R;
          const dr = Math.hypot(dx, dy);
          if (dr > 0.92) { dx *= 0.92 / dr; dy *= 0.92 / dr; }
          const frontness = 0.30 + 0.70 * clamp(Math.sin(t), 0, 1);
          payRef.current = { x: dx, y: dy,
            amp: clamp(loss / TURN_KE_HOME, 0, 1.25) * frontness,
            at: nowMs };
        }
      }
      /* splash decay outlives the orbit gate: panel/focus may
         freeze the packets, never a payment mid-decay */
      if (payStrength(payRef.current, nowMs) >= 0.004) busy = true;
      /* QUERY candidate fuse / armed fan / flash must never
         idle-stop mid-gesture */
      if (query.current.phase !== "idle") busy = true;
      if (performance.now() - prefixRefuse.current.start < PREFIX_REFUSE_MS)
        busy = true; /* refused-keystroke shake must land */
      if (ripples.current.length) busy = true;
      /* REPLIES DIE OUT: keep drawing until the wave has died */
      if (!reduced.current && replyWaveRef.current.hits.size &&
          performance.now() - replyWaveRef.current.start <
            REPLY_MS + 3 * REPLY_STAGGER_MS) busy = true;
      if (pluck.current?.engaged || pluckSpring.current ||
          pluckEcho.current) busy = true;
      if (erase.current.target > 0 ||
          Math.abs(erase.current.charge - erase.current.target) > 0.005)
        busy = true;
      /* gate-only sim readout, throttled, no visible chrome */
      if (performance.now() - back.current.datasetAt > 250) {
        back.current.datasetAt = performance.now();
        const cv = canvasRef.current;
        if (cv) {
          cv.dataset.turnHuman =
            (Math.abs(orbit.current.human.vel) / TURN_HUMAN_HOME).toFixed(3);
          cv.dataset.turnModel =
            (Math.abs(orbit.current.model.vel) / TURN_MODEL_HOME).toFixed(3);
          cv.dataset.frameK = k.toFixed(3);
        }
      }
      if (sinter.current.busy) busy = true; /* heating a disc */
      /* arc wither after a prune: keep drawing until it lands on
         the alpha floor, then the panel loop idle-stops again */
      if (pruneAnim.current &&
          performance.now() - pruneAnim.current.start < 500) busy = true;
      /* keep drawing while the phone-sheet pill fade (updated in
         draw) is still travelling, so it lands instead of freezing
         mid-fade when the loop idle-stops */
      {
        const target = selectedRef.current &&
          window.innerWidth <= 760 && window.innerHeight > 500 ? 0 : 1;
        if (Math.abs(target - sheetPills.current) > 0.01) busy = true;
      }
      /* cities rise toward hover/selected, settle back after */
      for (const n of NODES) {
        const target = (hoverRef.current === n.id || selectedRef.current === n.id) ? 1 : 0;
        const cur = cityGrow.current[n.id] || 0;
        if (Math.abs(target - cur) > 0.01) {
          cityGrow.current[n.id] = cur + (target - cur) * (1 - Math.pow(0.89, k));
          busy = true;
        }
      }
      /* cities lag the planet (wave 55): spring each skyline
         toward its velocity target; snap to exact 0 at rest so
         the idle hero is byte-identical and the loop can stop */
      {
        const { cx, cy, R } = geom();
        const diveK = clamp((1.16 - rot.current.zoom) / 0.16, 0, 1);
        for (const n of NODES) {
          const cur = cityLag.current[n.id] ??
            { x: 0, y: 0, vx: 0, vy: 0 };
          if (reduced.current) {
            if (cur.x || cur.y || cur.vx || cur.vy)
              cityLag.current[n.id] = { x: 0, y: 0, vx: 0, vy: 0 };
            continue;
          }
          const t = lagTarget(vel.current.yaw * diveK,
            vel.current.pitch * diveK, R, CITY_MASS[n.id]);
          /* skyline leans into the field (wave 101): gradient
             pull toward the magnet joins the spring target;
             strength, not dwell fStr; diveK fades it under
             the panel; exact 0 at rest via the 0.01px gate */
          const p = project(NODE_VEC[n.id]);
          const mp = magnetPull(ferro.current.x - (cx + p.x * R),
            ferro.current.y - (cy - p.y * R), R,
            ferro.current.strength /
              Math.sqrt(ferro.current.k / 2.6),
            diveK, ferro.current.k);
          t.x += mp.x; t.y += mp.y;
          if (!t.x && !t.y && !cur.x && !cur.y && !cur.vx && !cur.vy)
            continue;
          const nxt = lagStepK(cur, t, CITY_MASS[n.id], k);
          const cap = Math.min(9, R * LAG_CAP_R);
          const m = Math.hypot(nxt.x, nxt.y);
          if (m > cap) { nxt.x *= cap / m; nxt.y *= cap / m; }
          if (!t.x && !t.y && Math.abs(nxt.x) < 0.05 &&
              Math.abs(nxt.y) < 0.05 && Math.abs(nxt.vx) < 0.02 &&
              Math.abs(nxt.vy) < 0.02) {
            cityLag.current[n.id] = { x: 0, y: 0, vx: 0, vy: 0 };
          } else {
            cityLag.current[n.id] = nxt;
            busy = true;
          }
        }
      }
      if (!reduced.current) {
        const p = par.current;
        const frozen = pointers.current.size > 0 || !!selectedRef.current;
        const tx = frozen ? 0 : p.tx, ty = frozen ? 0 : p.ty;
        p.x += (tx - p.x) * (1 - Math.pow(0.945, k));
        p.y += (ty - p.y) * (1 - Math.pow(0.945, k));
        if (Math.abs(tx - p.x) > 0.001 || Math.abs(ty - p.y) > 0.001) busy = true;
        secRef.current?.style.setProperty("--par-x", p.x.toFixed(4));
        secRef.current?.style.setProperty("--par-y", p.y.toFixed(4));
      }
      /* ferrofluid easing: strength chases its target with liquid lag;
         drag velocity decays. Busy while either is alive so the
         surface springs back smoothly, then the loop idle-stops. */
      if (!reduced.current) {
        const f = ferro.current;
        /* focus magnet owns the target while set — the pointer
           stale rule must not kill the field mid-tab-tour; the
           query entropy field likewise while armed/flash
           (wave 106: a long aim must not decay under the fan) */
        const stale = !focusMagRef.current &&
          query.current.phase !== "armed" &&
          query.current.phase !== "flash" &&
          performance.now() - pointer.current.t > 2600;
        const target = stale ? 0 : f.target;
        f.strength += (target - f.strength) *
          (1 - Math.pow(target > f.strength ? 0.84 : 0.945, k));
        const fk = Math.pow(0.86, k); f.vx *= fk; f.vy *= fk;
        if (Math.abs(target - f.strength) > 0.004 || f.strength > 0.01 ||
            Math.abs(f.vx) > 0.4 || Math.abs(f.vy) > 0.4) busy = true;
      }
      /* CRANK ease-home: 4s after the last notch the cursor
         returns to the present (reduced: discrete snap, no ease) */
      if (crank.current.year < presentRef.current &&
          performance.now() - crank.current.at > CRANK_IDLE_MS) {
        crank.current.year = reduced.current ? presentRef.current
          : Math.min(presentRef.current, crank.current.year + 0.02 * k);
        const cv = canvasRef.current;
        if (cv) cv.dataset.crankYear = crank.current.year.toFixed(3);
        busy = true;
      }
      /* ferrofluid breathing: the body is alive while the hero is
         on screen (phone sheet open covers it — let it rest) */
      if (!reduced.current && visible.current && !document.hidden &&
          !(selectedRef.current && window.innerWidth <= 760)) busy = true;
      draw();
      if (busy || pointers.current.size > 0) {
        rafId.current = requestAnimationFrame(step);
      } else {
        /* idle: one last frame drawn; wake on interaction, or when the
           auto-rotation grace period expires */
        loopRunning.current = false;
        if (!reduced.current && visible.current && !selectedRef.current) {
          const wait = Math.max(60, 2650 - idleFor);
          idleTimer.current = setTimeout(() => { idleTimer.current = 0; kickRef.current(); }, wait);
        }
      }
    };
    rafId.current = requestAnimationFrame(step);
  }, [draw, project, geom]);

  useEffect(() => { kickRef.current = kick; }, [kick]);

  /* next-token dwell wake: keyboard focus / reduced motion can
     idle-stop the loop before the 600ms dwell lands */
  useEffect(() => {
    if (!hover) return;
    const t = setTimeout(() => kick(), 650);
    return () => clearTimeout(t);
  }, [hover, kick]);

  /* SAY IT BACK: native text selection is the input channel —
     drag-select, double-click a word, touch long-press, or
     Shift+arrows (the keyboard path is the native one) inside
     the open panel (source = selected city) or an Index entry
     (source = its idx- id). Debounced so drag-select churn
     settles before matching. Collapse, Esc, or clicking
     elsewhere (which collapses) clears the rings; the
     selection/copy itself is never touched and quoting never
     trains — only a committed click on a ringing pill does,
     through the normal path. */
  useEffect(() => {
    let timer = 0;
    const clear = () => {
      if (quoteRef.current.hits.size) { setQuote(null, new Map()); kick(); }
    };
    const readQuote = () => {
      const seln = document.getSelection();
      if (!seln || seln.isCollapsed || seln.rangeCount === 0) {
        clear(); return;
      }
      const text = seln.toString();
      if (text.trim().length < QUOTE_MIN_LEN) { clear(); return; }
      const anchor = seln.anchorNode;
      const el = anchor instanceof Element ? anchor : anchor?.parentElement;
      if (!el) { clear(); return; }
      let source: string | null = null;
      const fromPanel = !!el.closest(".map-panel");
      if (fromPanel) source = selectedRef.current;
      else {
        const idx = el.closest(".idx-entry");
        if (idx?.id.startsWith("idx-")) source = idx.id.slice(4);
      }
      if (!source || !byId[source]) { clear(); return; }
      setQuote(source, quoteMatches(text, source), fromPanel);
      kick();
    };
    const onSel = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(readQuote, 250);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") clear();
    };
    document.addEventListener("selectionchange", onSel);
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("selectionchange", onSel);
      document.removeEventListener("keydown", onKey);
    };
  }, [kick, setQuote]);

  /* Keep the frame-cost caches current: RO fires on resize,
     orientation change, breakpoint band changes and webfont swap
     (pill widths move when Bricolage lands) — everything that
     used to be re-measured per frame. */
  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    const byEl = new Map<Element, string>();
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        const box = e.borderBoxSize?.[0];
        const w = box ? box.inlineSize : e.contentRect.width;
        const h = box ? box.blockSize : e.contentRect.height;
        const id = byEl.get(e.target);
        if (id) labelSize.current.set(id, { w, h });
        else viewSize.current = { width: w, height: h };
      }
      kickRef.current();
    });
    if (viewRef.current) ro.observe(viewRef.current);
    for (const [id, el] of labelRefs.current) {
      byEl.set(el, id);
      ro.observe(el);
    }
    return () => ro.disconnect();
  }, []);

  /* TRAFFIC FOLLOWS THE EVIDENCE, REPLIES LAND AT THE
     ANSWERING END (swarm wave 141): ambient route samples
     proportional to shared (data.ts ambientArcIndex), and
     travel direction follows the arc's dir — toward the
     later-joining end the strand skew already prints —
     instead of voice-coupled array order (model wrong-end
     on 4/8 arcs). Voice stays a coin: who speaks is chance,
     the engagement datum is replies received, not turn
     share. Tie arcs (dir 0, same-month starts) keep the
     coin — honest absence of order. Burst passes explicit
     flips preserving the open-exchange exactly. */
  const spawnPulse = useCallback((arc?: Arc, loud?: boolean, flip?: boolean, gain?: number) => {
    if (reduced.current) return;
    const a = arc || ARCS[ambientArcIndex(Math.random())];
    pulses.current.push({ arc: a, t: 0, v: pulseSpeedOf(a.copres),
      gain: gain ?? 1,
      loud: loud ?? Math.random() > 0.5,
      flip: flip ?? (a.dir < 0 ? true : a.dir > 0 ? false : Math.random() > 0.5) });
    kick();
  }, [kick]);

  const burst = useCallback((id: string) => {
    for (const arc of ARCS) {
      if (arc.a === id || arc.b === id) { spawnPulse(arc, true, false); spawnPulse(arc, false, true); }
    }
  }, [spawnPulse]);
  const quotePulse = useCallback((source: string,
    hits: ReadonlyMap<string, QuoteHit>, prevSource: string | null,
    prevHits: ReadonlyMap<string, QuoteHit>) => {
    const maxN = Math.max(1, ...[...hits.values()].map((h) => h.n));
    for (const [hit, h] of hits) {
      if (prevSource === source && prevHits.has(hit)) continue;
      const a = byId[source], b = byId[hit];
      if (!a || !b) continue;
      const overlap = Math.max(0,
        Math.min(a.span[1], b.span[1]) - Math.max(a.span[0], b.span[0]));
      const copres = Math.max(0, Math.min(1, overlap /
        Math.min(a.span[1] - a.span[0], b.span[1] - b.span[0])));
      spawnPulse({ id: `quote>${hit}`, a: source, b: hit, cross: false,
        shared: h.n, dir: 0, copres }, false, false, h.n / maxN);
    }
  }, [spawnPulse]);
  useEffect(() => { burstRef.current = burst; quotePulseRef.current = quotePulse; },
    [burst, quotePulse]);

  /* ---------- camera flights ---------- */
  const flyTo = useCallback((yaw: number, pitch: number, zoom: number, dur = 1150, dive = false) => {
    if (reduced.current) dur = 0;
    cancelAnimationFrame(anim.current);
    vel.current = { yaw: 0, pitch: 0 };
    const from = { ...rot.current };
    let dyaw = yaw - from.yaw;
    dyaw = ((dyaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    const t0 = performance.now();
    const d = { yaw: dyaw, pitch: pitch - from.pitch,
      zoom: clamp(zoom, 0.72, 1.5) - from.zoom };
    /* INTERRUPTION KEEPS ITS PROSODY (wave 100): retargeting a
       live flight used to restart the ease from zero velocity —
       a 1-rad descent interrupted halfway to +0.5 rad more jumped
       0.490 -> 1.961 rad/s in one frame, a reversal flipped
       +0.490 -> -3.922 through zero instantly, held arrows and
       the focus tab tour lurched every repeat. A live flight now
       hands its derivative to a Hermite carry over the requested
       dur (terminal derivative 0): alpha = m0*dur/d clamped
       [-1.5, 3] per axis bounds carry-through at 0.102*|d| and
       forbids overshoot. Fresh flights keep the ease below
       byte-identical; reduced motion (dur 0) never evaluates
       the carry and clears the ref, so no stale inheritance. */
    const prev = flightRef.current;
    let m0: { yaw: number; pitch: number; zoom: number } | null = null;
    if (prev && dur > 0 && prev.dur > 0 && t0 - prev.t0 < prev.dur) {
      const s = (t0 - prev.t0) / prev.dur;
      const deriv = (k: "yaw" | "pitch" | "zoom") => prev.m0
        ? (prev.d[k] * (6 * s - 6 * s * s) +
            prev.m0[k] * prev.dur * (3 * s * s - 4 * s + 1)) / prev.dur
        : prev.dive
          ? 4 * Math.pow(1 - s, 3) / prev.dur * prev.d[k]
          : (s < 0.5 ? 12 * s * s : 12 * (1 - s) * (1 - s)) / prev.dur * prev.d[k];
      const carry = (k: "yaw" | "pitch" | "zoom") =>
        Math.abs(d[k]) < 1e-6 ? 0
          : clamp(deriv(k) * dur / d[k], -1.5, 3) * d[k] / dur;
      m0 = { yaw: carry("yaw"), pitch: carry("pitch"), zoom: carry("zoom") };
      if (canvasRef.current)
        canvasRef.current.dataset.flightRetarget =
          (deriv("yaw") * 1000).toFixed(3) + ">" + (m0.yaw * 1000).toFixed(3);
    }
    flightRef.current = dur > 0 ? { from, d, t0, dur, dive, m0 } : null;
    /* Descent gets its own curve (reel 23, Awwwards easing
       discipline): quart-out dives fast and settles long, so the
       landing reads as arrival instead of a symmetric swing.
       Flights that are not a landing keep the in-out cubic. */
    const ease = dive
      ? (t: number) => 1 - Math.pow(1 - t, 4)
      : (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const step = (now: number) => {
      const t = dur ? Math.min(1, (now - t0) / dur) : 1;
      if (m0) {
        const hermite = (k: "yaw" | "pitch" | "zoom") =>
          from[k] + d[k] * (3 * t * t - 2 * t * t * t) +
          m0[k] * dur * (t * t * t - 2 * t * t + t);
        rot.current.yaw = hermite("yaw");
        rot.current.pitch = clamp(hermite("pitch"), -1.15, 1.15);
        /* zoom guard: alpha -1.5 undershoots 0.102*|d| — from
           0.72 toward +0.78 that dips to 0.640, outside every
           other zoom bound; clamp evaluated zoom, Hermite only */
        rot.current.zoom = clamp(hermite("zoom"), 0.72, 1.5);
      } else {
        const e = ease(t);
        rot.current.yaw = from.yaw + dyaw * e;
        rot.current.pitch = clamp(from.pitch + (pitch - from.pitch) * e, -1.15, 1.15);
        rot.current.zoom = from.zoom + (clamp(zoom, 0.72, 1.5) - from.zoom) * e;
      }
      draw();
      if (t < 1) anim.current = requestAnimationFrame(step);
      else { flightRef.current = null; kick(); }
    };
    anim.current = requestAnimationFrame(step);
  }, [draw, kick]);

  const goHome = useCallback((dur = 1150) => {
    zoneRef.current = "overview";
    setRailOn("overview");
    flyTo(HOME.yaw, HOME.pitch, HOME.zoom, dur);
  }, [flyTo]);

  /* EXPOSURE IS NOT PREFERENCE (wave 122): grounding is exposure
     bookkeeping, shared by every arrival that showed the entry —
     select() and completeCompare() alike. It used to live inline
     in select(), so a sampled city grounded instantly while
     compare's second entry (the most deliberate pick on the page)
     never grounded and re-introduced itself at full ceremony. */
  const groundEntry = useCallback((id: string) => {
    if (id !== ELIDE_NEVER) {
      /* Sliding window: delete+add refreshes a revisit to the
         newest slot; evict oldest (insertion order) past cap. */
      const next = new Set(groundedRef.current);
      next.delete(id);
      next.add(id);
      while (next.size > RECALL_POOL) {
        const oldest = next.values().next().value;
        if (oldest === undefined) break;
        next.delete(oldest);
      }
      groundedRef.current = next;
      setGrounded(next);
    }
  }, []);

  const select = useCallback((
    id: string | null, move = true, dir: -1 | 0 | 1 = 0,
    origin?: { x: number; y: number; w: number; h: number },
    sampled = false,
  ) => {
    setPanelDir(dir);
    setRepair(null);
    clearTakeBack(); /* any selection/training kills the undo (w113) */
    setPrefixBoth(""); /* completion consumes the prefix */
    setInsert(null); /* any selection resolves/lapses insertion */
    lastInteract.current = performance.now();
    if (!id) {
      const closingId = selectedRef.current;
      if (closingId && !reduced.current && !skipExit.current) {
        setExitId(closingId);
        window.clearTimeout(exitTimer.current);
        exitTimer.current = window.setTimeout(
          () => setExitId(null), window.innerWidth <= 760 ? 560 : 420);
        /* the pill travels home as the card leaves (desktop) */
        if (window.innerWidth > 760) {
          const pill = labelRefs.current.get(closingId);
          if (pill) {
            const r = pill.getBoundingClientRect();
            spawnGhost(closingId, panelHeadRect(),
              { x: r.left, y: r.top, w: r.width, h: r.height }, true);
          }
        }
      }
      skipExit.current = false;
      /* panel close clears the prune set — the negative weight
         persists, the exclusion does not. Canvas clears now (a
         hover prediction after close must not wither); chip
         state clears after the exit render so a pruned chip
         never reappears inside the leaving card. */
      window.clearTimeout(pruneTimer.current);
      chipFlying.current = false;
      setChipDrag(null);
      chipGesture.current = null;
      pruneAnim.current = null;
      prunedRef.current = new Set();
      /* no pin persistence across panel close (wave 7 fence);
         a half-named second turn dies with the pin (wave 111) */
      window.clearTimeout(pinTimer.current);
      pinnedRef.current = null;
      compareRef.current = null;
      setPinnedId(null);
      setCompareId(null);
      setPrefixBoth("");
      window.setTimeout(() => {
        if (!selectedRef.current) setPruned(new Set());
      }, 650);
      setSelected(null);
      selectedRef.current = null;
      /* REPLIES DIE OUT: the thread closes with the panel */
      replyWaveRef.current = { source: null, start: 0, hits: new Map() };
      /* ascent: closing the panel pulls back out to orbit */
      if (move && rot.current.zoom > 1.03)
        flyTo(rot.current.yaw, rot.current.pitch, 1, 860);
      else kick();
      return;
    }
    window.clearTimeout(exitTimer.current);
    setExitId(null);
    /* navigating to a third entry (arrows, deep link) leaves the
       pin behind; pinEntry selects the pinned entry itself, and
       completeCompare never routes through select() */
    if (pinnedRef.current && pinnedRef.current !== id) {
      window.clearTimeout(pinTimer.current);
      pinnedRef.current = null;
      compareRef.current = null;
      setPinnedId(null);
      setCompareId(null);
    }
    const wasOpen = !!selectedRef.current;
    if (!wasOpen) {
      /* a fresh panel starts with the full candidate set */
      prunedRef.current = new Set();
      setPruned(new Set());
      pruneAnim.current = null;
    }
    /* CORRECT: a committed chip/city click trains the scorer —
       chosen relation up, unchosen predictions down. Deep-link
       opens are not a choice and train nothing. QUERY sampled
       opens never train either: choice trains, sampling does
       not — weights/updates stay byte-identical. But exposure
       is not preference (wave 122): a sampled/deep-linked
       arrival showed the entry and grounds below, so it counts
       as visited — otherwise the epsilon slot re-offers a
       just-met, elided city as its exploration pick. */
    const transferFrom = selectedRef.current ?? learn.current.last;
    if (deepLinkOpen.current || sampled) {
      learn.current.prev = learn.current.last;
      learn.current.prevAt = performance.now();
      learn.current.last = id;
      visitStep(learn.current, id, performance.now());
      setLearnState({ ...learn.current });
    } else {
      learnStep(learn.current, transferFrom, id, performance.now(), prunedRef.current);
      /* prev set AFTER learnStep: its internal predictTargets(from)
         must see prev-of-from, the distribution actually shown */
      learn.current.prev = transferFrom;
      learn.current.prevAt = performance.now();
      setLearnState({ ...learn.current });
    }
    /* pill -> panel header continuity on a fresh open (desktop;
       the phone sheet rises from the bottom edge instead) */
    if (!selectedRef.current && origin && window.innerWidth > 760)
      pendingGhost.current = { id, origin };
    /* walking between entries: capture the resting height so the
       panel can spring to the new entry's height (see panelHFrom) */
    if (selectedRef.current && selectedRef.current !== id && !reduced.current)
      panelHFrom.current =
        panelRef.current?.getBoundingClientRect().height ?? null;
    /* ELIDE: a revisit is recognised before this open grounds
       the city; grounding then quiets its pill + Index entry
       (DOM class on the server-rendered entry, print restores). */
    const revisit = groundedRef.current.has(id);
    setPanelElided(revisit);
    groundEntry(id);
    setSelected(id);
    selectedRef.current = id;
    /* REPLIES DIE OUT: the opened city answers, and the answer
       dies out across its similarity graph (empty for the
       excluded Toolbox/Contact — not threads) */
    replyWaveRef.current = {
      source: id, start: performance.now(), hits: replyWave(id),
    };
    burst(id);
    setRailOn(byId[id].zone);
    if (move) {
      const n = byId[id];
      const phone = window.innerWidth < 760;
      /* DESCENT: clicking a city dives toward it — globe grows,
         city rises, panel arrives as the landing. Offset so the
         panel (right / bottom sheet) never covers the city. */
      flyTo(
        -n.lon * D2R + (phone ? 0 : -0.52),
        clamp(n.lat * D2R + (phone ? -0.34 : 0), -1.15, 1.15),
        phone ? 1.3 : 1.44,
        revisit ? ELIDE_DESCENT_MS : phone ? 980 : 1020, true,
      );
    } else kick();
    /* Arrival lean, fenced (swarm wave 3 critic): ONLY a fresh
       globe->panel commit — a pill press (origin) opening the
       panel from closed. Panel-walk chip/arrow arrivals
       (wasOpen), deep-link landings, and reduced motion skip
       it; canGather() guards WebGL2/hidden/reduced again, and
       any failure falls back to the current arrival untouched.
       Fired after setSelected/descent are already queued, so
       the lean can never gate panel opening. */
    if (origin && !wasOpen && !deepLinkOpen.current && !reduced.current) {
      /* One frame later: the panel paints first (the snapshot
         walk must never delay opening), the keep rect is the
         mounted card, and the picture is a frame fresher. */
      requestAnimationFrame(() => {
        if (selectedRef.current !== id || reduced.current) return;
        try {
          if (canGather())
            gatherPage(
              { x: origin.x + origin.w / 2, y: origin.y + origin.h / 2 },
              {
                span: gatherSpan(id),
                skip: gatherSkip,
                keep: panelRef.current ?? undefined,
              },
            );
        } catch { /* graceful fallback: current arrival */ }
      });
    }
  }, [burst, flyTo, kick, panelHeadRect, setPrefixBoth, spawnGhost, setInsert, clearTakeBack, groundEntry]);

  /* ---------- QUERY THE PLANET (swarm wave 11) ---------- */
  const queryAim = useCallback((x: number, y: number, touch: boolean) => {
    const { cx, cy, R } = geom();
    const ly = touch ? y - QUERY_TOUCH_LIFT_PX : y;
    const dx = x - cx, dy = ly - cy, d = Math.hypot(dx, dy);
    const max = R * QUERY_AIM_CLAMP_R;
    return d <= max ? { x, y: ly }
      : { x: cx + dx / d * max, y: cy + dy / d * max };
  }, [geom]);
  const cancelQuery = useCallback(() => {
    window.clearTimeout(query.current.timer);
    /* PREFIX IS THE PRIOR (wave 107): a discarded query hands
       the typed prefix back — unless a panel/menu now owns the
       screen, where restoring would condition behind it */
    if (query.current.prior && !selectedRef.current &&
        !menuOpenRef.current)
      setPrefixBoth(query.current.prior.prefix);
    query.current.prior = null;
    query.current.phase = "idle";
    query.current.pointerId = null;
    query.current.key = false;
    query.current.pool = [];
    query.current.flashId = null;
    kick();
  }, [kick, setPrefixBoth]);
  const armQuery = useCallback(() => {
    const q = query.current;
    if (q.phase !== "candidate" || selectedRef.current ||
        menuOpenRef.current || pinnedRef.current || compareRef.current) {
      cancelQuery();
      return;
    }
    /* PREFIX IS THE PRIOR (wave 107): latch the typed prefix
       before QUERY owns the distribution, so its matches join
       the pool and carry the prior logit (queryPoolEntries) */
    q.prior = prefixRef.current
      ? { prefix: prefixRef.current,
          ids: prefixMatches(prefixRef.current) }
      : null;
    /* pool frozen at arm: front hemisphere union prior ids */
    const pool = ORDERED
      .filter((n) => project(NODE_VEC[n.id]).z > 0.05)
      .map((n) => n.id);
    if (q.prior)
      for (const id of q.prior.ids)
        if (!pool.includes(id)) pool.push(id);
    if (pool.length < 2) { cancelQuery(); return; }
    q.pool = pool;
    q.phase = "armed";
    if (canvasRef.current)
      canvasRef.current.dataset.queryTemp = q.temp.toFixed(3);
    vel.current = { yaw: 0, pitch: 0 };
    /* arming clears any pending BACKCHANNEL double-tap sequence;
       the armed release is far past the 250ms tap fence, so it
       can never record a tap either */
    back.current.lastTap = null;
    back.current.press = null;
    setPrefixBoth(""); /* QUERY owns the distribution now */
    kick();
  }, [cancelQuery, kick, project, setPrefixBoth]);
  const commitQuery = useCallback(() => {
    const q = query.current;
    if (q.phase !== "armed") return;
    if (selectedRef.current || menuOpenRef.current) { cancelQuery(); return; }
    const { cx, cy, R } = geom();
    const entries: QueryEntry[] = queryPoolEntries(
      q.pool, q.prior, learn.current, cx, cy, R, project);
    const dist = queryDistribution(entries, q.qx, q.qy, R, q.temp);
    let r = Math.random();
    let pick = dist[dist.length - 1].id;
    for (const d of dist) { r -= d.p; if (r <= 0) { pick = d.id; break; } }
    q.phase = "flash";
    q.flashId = pick;
    q.flashAt = performance.now();
    q.pointerId = null;
    q.key = false;
    kick();
    q.timer = window.setTimeout(() => {
      if (query.current.phase !== "flash" ||
          query.current.flashId !== pick) return;
      query.current.phase = "idle";
      query.current.pool = [];
      query.current.flashId = null;
      query.current.prior = null; /* completion consumes the prior */
      /* prune-clear inheritance: the sampled commit reopens the
         field — exclusion clears, negative weights persist */
      prunedRef.current = new Set();
      setPruned(new Set());
      pruneAnim.current = null;
      select(pick, true, 0, undefined, true);
    }, reduced.current ? QUERY_FLASH_REDUCED_MS : QUERY_FLASH_MS);
  }, [cancelQuery, geom, kick, project, select]);


  /* ---------- pin, then compare (swarm wave 7) ---------- */
  const clearPin = useCallback(() => {
    window.clearTimeout(pinTimer.current);
    pinnedRef.current = null;
    compareRef.current = null;
    setPinnedId(null);
    setCompareId(null);
    setPrefixBoth(""); /* a half-named second turn dies (wave 111) */
    kick();
  }, [kick, setPrefixBoth]);
  const armPinExpiry = useCallback((id: string) => {
    window.clearTimeout(pinTimer.current);
    setPinEpoch((n) => n + 1); /* bead countdown restarts too */
    /* THE BEAD LISTENS (wave 125): formulation is engagement.
       Naming keystrokes (wave 111) and any globe pointerup re-arm
       the 6s, but parked focus/hover on the compare candidates —
       where the second turn is actually chosen, keyboard/SR
       especially — did not: the bead died mid-choice and Enter
       silently changed verb (compare -> open, same chip node;
       exact rest census: mean 14.5 label words, 4/14 pins need
       >6s for the labels alone at 150wpm). While a chip holds
       focus or (hover-capable) hover, expiry defers a full life
       and the bead refills with it. Chip-scoped, not pill/panel:
       pill focus pre-exists a P-pin, so deferring on it would
       defeat naive-pin self-expiry. */
    const tick = () => {
      if (pinnedRef.current !== id || compareRef.current) return;
      const ae = document.activeElement;
      const engaged =
        (ae instanceof HTMLElement && ae.closest(".pchips")) ||
        (window.matchMedia("(hover: hover)").matches &&
          document.querySelector(".pchip:hover"));
      if (engaged) {
        setPinEpoch((n) => n + 1);
        pinTimer.current = window.setTimeout(tick, PIN_LIFE_MS);
        return;
      }
      clearPin();
    };
    /* 6s to pick the second entry, then the bead self-expires */
    pinTimer.current = window.setTimeout(tick, PIN_LIFE_MS);
  }, [clearPin]);
  const pinEntry = useCallback((id: string) => {
    clearTakeBack();
    pinnedRef.current = id;
    compareRef.current = null;
    setPinnedId(id);
    setCompareId(null);
    setPrefixBoth(""); /* a fresh pin starts unnamed (wave 111) */
    armPinExpiry(id);
    if (selectedRef.current !== id) select(id);
    else kick();
  }, [armPinExpiry, kick, select, setPrefixBoth, clearTakeBack]);
  const completeCompare = useCallback((id: string) => {
    const pinned = pinnedRef.current;
    /* compare requires a second DISTINCT tap — the pinned city
       itself unpins (pill click), it never compares to itself */
    if (!pinned || id === pinned) return false;
    clearTakeBack();
    window.clearTimeout(pinTimer.current);
    compareRef.current = id;
    setCompareId(id);
    setPrefixBoth(""); /* the name is answered (wave 111) */
    /* a committed second pick trains the scorer like any pick */
    learnStep(learn.current, pinned, id, performance.now(), prunedRef.current);
    learn.current.prev = pinned;
    learn.current.prevAt = performance.now();
    setLearnState({ ...learn.current });
    groundEntry(id); /* shown side-by-side = met (wave 122) */
    burst(id);
    lastInteract.current = performance.now();
    kick();
    return true;
  }, [burst, kick, setPrefixBoth, clearTakeBack, groundEntry]);
  const takeBackPrune = useCallback((viaKeyboard: boolean) => {
    const lp = lastPruneRef.current;
    if (!lp || selectedRef.current !== lp.from || pinnedRef.current ||
        compareRef.current || chipFlying.current ||
        (quoteRef.current.panel && quoteRef.current.source === lp.from &&
         quoteRef.current.hits.size >= 2)) return false;
    turnToneRef.current(lp.to, 1,
      0.5 * Math.abs(lp.delta) / PRUNE_TONE_REF);
    if (lp.prev === undefined) learn.current.weights.delete(lp.key);
    else learn.current.weights.set(lp.key, lp.prev);
    learn.current.updates = lp.prevUpdates;
    const next = new Set(prunedRef.current);
    next.delete(lp.key);
    prunedRef.current = next;
    setPruned(next);
    pruneAnim.current = null;
    setLearnState({ ...learn.current });
    lastPruneRef.current = null;
    setLastPrune(null);
    setRestored(byId[lp.to].title);
    lastInteract.current = performance.now();
    kick();
    if (viaKeyboard) {
      const title = byId[lp.to].title;
      requestAnimationFrame(() =>
        panelRef.current
          ?.querySelector<HTMLElement>(`.pchip[title="${title}"]`)
          ?.focus({ preventScroll: true }));
    }
    return true;
  }, [kick]);
  const cancelHold = useCallback(() => {
    if (!holdRef.current) return;
    window.clearTimeout(holdRef.current.timer);
    holdRef.current = null;
    setPinHoldId(null);
  }, []);

  /* Keyboard focus lifecycle: opening the panel moves focus to its
     close button — left on the pill, the next Tab walked the
     remaining pills and each focus flight yanked the globe away
     from the landed city while the panel stayed open, and Escape
     dropped focus to <body> when the panel unmounted. Closing by
     keyboard returns focus to the entry's pill (flight suppressed,
     above); mouse/touch closes leave focus alone. Chip walks
     keep focus on the chips — only a fresh open moves it. */
  const restorePillFocus = useCallback((id: string | null) => {
    if (!id) return;
    const pill = labelRefs.current.get(id);
    if (!pill) return;
    suppressFocusFly.current = true;
    pill.focus({ preventScroll: true });
    suppressFocusFly.current = false;
  }, []);

  useEffect(() => {
    const was = prevSelected.current;
    prevSelected.current = selected;
    if (chipFocus.current && selected) {
      chipFocus.current = false;
      panelRef.current?.querySelector<HTMLElement>(".pchip")
        ?.focus({ preventScroll: true });
    } else if (!was && selected && !deepLinkOpen.current)
      closeBtnRef.current?.focus({ preventScroll: true });
    deepLinkOpen.current = false;
  }, [selected]);

  /* Deep-linkable entries (Mobbin shipped-app pattern): the open
     panel owns the URL hash (#grokset), so a specific paper/role
     can be shared and a reload lands back on its city, descended.
     replaceState only — chip walks and open/close must not
     spam history entries the Back button then has to chew through.
     Closing clears the hash only when it still names an entry, so
     an Index anchor (#idx-…, #index) clicked under the open panel
     is never clobbered. (No tab-title sync: Next reasserts the
     metadata title after hydration and overwrites manual sets.) */
  const hashSyncReady = useRef(false);
  useEffect(() => {
    if (!hashSyncReady.current) { hashSyncReady.current = true; return; }
    const cur = window.location.hash.slice(1);
    if (selected) {
      if (cur !== selected)
        window.history.replaceState(null, "", `#${selected}`);
    } else if (cur && byId[cur]) {
      window.history.replaceState(
        null, "", window.location.pathname + window.location.search);
    }
  }, [selected]);

  useEffect(() => {
    const openFromHash = () => {
      const id = window.location.hash.slice(1);
      if (id && byId[id] && id !== selectedRef.current) {
        deepLinkOpen.current = true;
        select(id);
      }
    };
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, [select]);

  /* Overlay scroll discipline (Mobbin sheet pattern): the menu
     sheet and the entry panel live inside the hero, so scrolling
     the page left them behind — menu open at 390, one wheel notch
     scrolled to the Index cover with the sheet stranded in the
     hero and no visible close; panel open, Tab past the chips
     walked into the cover links and scrolled the landed card
     away, descent zoom still engaged on return. The menu is a
     modal sheet: lock page scroll while it is open, banded to
     <=920px where the sheet exists so a resize across 921px
     cannot strand the lock on desktop (mistake #22). The panel
     is not modal — scrolling on to the Index is leaving the
     hero, so it closes itself (ascent included) once the hero
     mostly leaves the viewport, the same 35% gate the zoom
     keys use. */
  useEffect(() => {
    if (!menuOpen) return;
    const mq = window.matchMedia("(max-width: 920px)");
    const root = document.documentElement;
    const prev = root.style.overflow;
    const apply = () => {
      root.style.overflow = mq.matches ? "hidden" : prev;
      /* overflow alone cannot lock wheel scroll: Lenis (root
         layout) scrolls the window programmatically past it —
         the provider stops/starts on this event */
      window.dispatchEvent(
        new CustomEvent("muse:scroll-lock", { detail: mq.matches }));
    };
    apply();
    mq.addEventListener("change", apply);
    return () => {
      mq.removeEventListener("change", apply);
      root.style.overflow = prev;
      window.dispatchEvent(
        new CustomEvent("muse:scroll-lock", { detail: false }));
    };
  }, [menuOpen]);

  /* The menu sheet is modal for the keyboard too: Tab past Email
     walked into the globe pills behind the sheet, each focus
     flight yanking the planet under the open menu (scroll now
     locked, so the pills could not even be reached visually).
     Cycle Tab within the nav + sheet while it is open, same
     <=920px band as the scroll lock. */
  useEffect(() => {
    if (!menuOpen) return;
    const onTab = (e: KeyboardEvent) => {
      if (e.key !== "Tab" || window.innerWidth > 920) return;
      const menu = document.getElementById("map-menu");
      if (!menu) return;
      const items = [
        ...document.querySelectorAll<HTMLElement>(
          ".map-nav a, .map-nav button, #map-menu a, #map-menu button"),
      ].filter((el) => el.getClientRects().length > 0);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      const active = document.activeElement as HTMLElement;
      if (e.shiftKey && (active === first || !items.includes(active))) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && (active === last || !items.includes(active))) {
        e.preventDefault(); first.focus();
      }
    };
    window.addEventListener("keydown", onTab);
    return () => window.removeEventListener("keydown", onTab);
  }, [menuOpen]);

  /* The detail panel is modal for the keyboard too (menu trap
     above, second surface): Tab past prev/next escaped into the
     Index cover links three screens below, page scrolling away
     under the still-open panel. Cycle Tab within the panel's
     controls while it is open; Escape already exits and
     restores pill focus. */
  useEffect(() => {
    if (!selected) return;
    const onTab = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const items = [
        ...panel.querySelectorAll<HTMLElement>(
          "a, button, input, textarea, select"),
      ].filter((el) => el.getClientRects().length > 0 &&
        !(el as HTMLButtonElement).disabled && el.tabIndex >= 0);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      const active = document.activeElement as HTMLElement;
      if (e.shiftKey && (active === first || !items.includes(active))) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && (active === last || !items.includes(active))) {
        e.preventDefault(); first.focus();
      }
    };
    window.addEventListener("keydown", onTab);
    return () => window.removeEventListener("keydown", onTab);
  }, [selected]);

  useEffect(() => {
    if (!selected) return;
    const onScroll = () => {
      if ((secRef.current?.getBoundingClientRect().bottom ?? 0) <=
          window.innerHeight * 0.35)
        select(null);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [selected, select]);

  const goZone = useCallback((id: string) => {
    interacted.current = true;
    lastInteract.current = performance.now();
    /* menu items unmount on pick — keyboard focus would drop to
       <body>; hand it back to the menu button */
    const inMenu = document.activeElement?.closest("#map-menu");
    setMenuOpen(false);
    if (inMenu)
      document.getElementById("map-menu-btn")?.focus({ preventScroll: true });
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
    lastInteract.current = performance.now();
    /* THE PRESENT EXPIRES (wave 94): raise the authored present to
       the visitor's real date before first canvas paint. A session
       left open across New Year keeps the authored present until
       reload — declared, no timer. */
    const p = presentOf(clockYearOf(new Date()));
    if (p > POP_T1) {
      presentRef.current = p;
      setPresent(p);
      if (crank.current.year <= POP_T1) crank.current.year = p;
    }
    draw();
    /* intro: settle in from a slightly turned, closer globe — but a
       deep-linked entry is already descending to its city; the
       intro flight would override that landing and strand the open
       panel over the home view. */
    if (!reduced.current && !byId[window.location.hash.slice(1)]) {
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

  const encourage = useCallback((x: number, y: number) => {
    backchannelBoost(orbit.current.human, orbit.current.model);
    back.current.lastBoost = performance.now();
    if (!reduced.current) {
      const r = viewRef.current?.getBoundingClientRect();
      if (r) ripples.current.push({ x: x - r.left, y: y - r.top, start: performance.now() });
    }
    kick();
  }, [kick]);
  /* HUH? IS A KEY (swarm wave 109): one funnel for pill
     re-activation, the ? key, and the phone title tap.
     Hoisted above the keyboard effect; stable setters only. */
  const advanceRepair = useCallback((id: string) => {
    /* a live EDIT proposal is dismissed by the repair, never
       judged by it: taste and decided stay untouched */
    setProposalId(null);
    setRepair((r) => {
      if (!r || r.id !== id || r.stage === 0) return { id, stage: 1 as const };
      if (r.stage === 1) return { id, stage: 2 as const };
      if (r.stage === 2) return { id, stage: 3 as const };
      return { id, stage: 0 as const };
    });
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement;
      if (t.closest("input,textarea,select")) return;
      if (e.key === "Escape" && query.current.phase !== "idle") {
        /* Esc cancels candidate/armed, and cancels a flash-open
           before the sampled panel ever arrives */
        cancelQuery();
      }
      else if (e.key === "Escape" && insertionRef.current) {
        setInsert(null); kick(); /* lapse free, nothing learned */
      }
      else if (e.key === "Escape" && pinnedRef.current) {
        /* Esc unpins first; the panel stays open */
        clearPin();
      }
      else if (e.key === "Escape" && prefixRef.current) {
        /* Esc un-conditions first; the hero returns to rest */
        setPrefixBoth(""); kick();
      }
      else if (e.key === "Escape") {
        const closingId = selectedRef.current;
        select(null);
        if (closingId) restorePillFocus(closingId);
        else if (document.getElementById("map-menu"))
          document.getElementById("map-menu-btn")?.focus({ preventScroll: true });
        setMenuOpen(false);
      }
      /* HUH? IS A KEY (wave 109): ? repairs the open turn —
         the notation the UI already prints. Fences mirror
         pill re-click (pinned unpins, compare has no repair
         body); before the prefix branch, which requires no
         selection, so ? is never stolen from conditioning. */
      else if (e.key === "?" && !e.repeat && selectedRef.current &&
               !pinnedRef.current && !compareRef.current && !menuOpenRef.current) {
        e.preventDefault();
        advanceRepair(selectedRef.current);
      }
      /* TAKE IT BACK (wave 113): u restores the pruned chip.
         Fences keep u literal where it names (pinned naming,
         hero prefix — both require the states fenced out here)
         and dead while pin/compare/menu/QUERY/insertion own
         the turn. */
      else if (/^[u]$/i.test(e.key) && !e.repeat && selectedRef.current &&
               !pinnedRef.current && !compareRef.current &&
               !menuOpenRef.current && query.current.phase === "idle" &&
               !prefixRef.current && !insertionRef.current &&
               !t.isContentEditable &&
               lastPruneRef.current?.from === selectedRef.current) {
        e.preventDefault();
        takeBackPrune(true);
      }
      /* NAME THE SECOND TURN (wave 111): while pinned, typing
         names the answering entry with the hero's prefix
         machinery — all 13 second turns reachable in <=3
         chars, not just the <=3 predicted chips inside the
         panel Tab trap. Each keystroke, accepted or refused,
         re-arms the 6s: naming is engagement, the bead lives
         while you speak. p with an empty prefix keeps its
         unpin verb (no title starts with p); once naming, p/b
         are literal (SkillOptimizer/Toolbox need them) and q
         refuses (no title contains q; QUERY is fenced off
         while pinned anyway). Enter/Backspace/space are only
         claimed mid-name, so a focused chip/close button
         keeps its native activation at rest. */
      else if (pinnedRef.current && !compareRef.current &&
               !menuOpenRef.current && query.current.phase === "idle" &&
               !t.isContentEditable &&
               (e.key === "Backspace" || e.key === "Enter"
                 ? !!prefixRef.current
                 : prefixRef.current
                   ? e.key.length === 1
                   : /^[a-z@]$/i.test(e.key) && !/^[p]$/i.test(e.key))) {
        const cur = prefixRef.current;
        const pinned = pinnedRef.current;
        if (e.key === "Backspace") {
          e.preventDefault();
          setPrefixBoth(cur.slice(0, -1));
          armPinExpiry(pinned);
          lastInteract.current = performance.now();
          kick();
        } else if (e.key === "Enter") {
          e.preventDefault(); /* focused chip/close must not also fire */
          const ids = prefixMatches(cur)
            .filter((id) => id !== pinned);
          if (!ids.length) {
            /* a restored hero prefix can name only the pinned
               entry — refuse like any dead keystroke */
            prefixRefuse.current = {
              ids: new Set(prefixMatches(cur)),
              start: performance.now(),
            };
            armPinExpiry(pinned);
            kick();
          } else {
            const front = ids.reduce((a, b) =>
              project(NODE_VEC[b]).z > project(NODE_VEC[a]).z ? b : a);
            setPrefixBoth("");
            completeCompare(front);
          }
        } else {
          const cand = cur + e.key.toLowerCase();
          e.preventDefault(); /* space never scrolls/activates */
          if (prefixNorm(cand) &&
              prefixMatches(cand).some((id) => id !== pinned)) {
            setPrefixBoth(cand);
          } else if (cur) {
            /* refused: only the pinned entry (or nothing) would
               survive — shake the candidates, never unpin */
            prefixRefuse.current = {
              ids: new Set(prefixMatches(cur)),
              start: performance.now(),
            };
          }
          /* empty prefix + no name starts here (b/q/x/@): no
             candidates to shake, but the keystroke still speaks */
          armPinExpiry(pinned);
          lastInteract.current = performance.now();
          kick();
        }
      }
      /* CONDITION ON A PREFIX (wave 63): typing narrows the
         candidate set in place. Fences first — form targets
         returned above; panel/menu/pin/compare/QUERY/insertion
         and an off-screen hero never condition. While the
         prefix is non-empty every printable char is literal
         (b/p/+/- included: refused shake, never a verb; q
         excepted since wave 107 — QUERY verb, prefix is prior);
         while empty q/b/p keep their verbs and a letter with
         no match (x) does nothing at all. */
      else if ((prefixRef.current || /^[a-z@ ]$/i.test(e.key)) &&
               !t.isContentEditable &&
               query.current.phase === "idle" &&
               !selectedRef.current && !pinnedRef.current &&
               !compareRef.current && !menuOpenRef.current &&
               !insertionRef.current &&
               (secRef.current?.getBoundingClientRect().bottom ?? 0) >
                 window.innerHeight * 0.35 &&
               (e.key === "Backspace" || e.key === "Enter" ||
                e.key.length === 1) &&
               /* PREFIX IS THE PRIOR (wave 107): q is never a
                  literal char — no title contains q at any
                  position, so it always refused; it falls
                  through to the Q-hold verb and the typed
                  prefix becomes the prior. b/p stay literal. */
               (prefixRef.current
                ? !/^[q]$/i.test(e.key)
                : !/^[qbp]$/i.test(e.key))) {
        const cur = prefixRef.current;
        if (e.key === "Backspace") {
          if (cur) {
            e.preventDefault();
            setPrefixBoth(cur.slice(0, -1));
            lastInteract.current = performance.now();
            kick();
          }
        } else if (e.key === "Enter") {
          if (cur) {
            e.preventDefault();
            /* completion: front-most match; a sole far-side
               match still opens, descent rotates it home */
            const ids = prefixMatches(cur);
            const front = ids.reduce((a, b) =>
              project(NODE_VEC[b]).z > project(NODE_VEC[a]).z ? b : a);
            const pill = project(NODE_VEC[front]).z > PREFIX_BEAD_Z
              ? labelRefs.current.get(front) : undefined;
            const r = pill?.getBoundingClientRect();
            select(front, true, 0,
              r ? { x: r.left, y: r.top, w: r.width, h: r.height }
                : undefined);
          }
        } else if (/^[a-z@ ]$/i.test(e.key) || cur) {
          const cand = cur + e.key.toLowerCase();
          if (prefixNorm(cand) && prefixMatches(cand).length) {
            e.preventDefault(); /* space never scrolls/activates */
            setPrefixBoth(cand);
            lastInteract.current = performance.now();
            kick();
          } else if (cur) {
            /* refused: the set would empty — shake the survivors,
               never fire the char's empty-prefix verb */
            e.preventDefault();
            prefixRefuse.current = {
              ids: new Set(prefixMatches(cur)),
              start: performance.now(),
            };
            kick();
          }
          /* empty prefix + no match: nothing, no shake storm */
        }
      }
      /* Zoom/home keys belong to the hero (60fps pattern): they
         were global, so pressing "-" while reading the Index
         zoomed a globe three screens away (pill measured moving
         660px unseen) and "0" reset it — the arrows were already
         scoped to .mapsec, these were not. Gate on the hero
         still occupying the viewport, not focus: after a drag
         focus sits on <body> and the keys must keep working. */
      else if ((e.key === "+" || e.key === "=" || e.key === "-" || e.key === "0" ||
                e.key === "[" || e.key === "]") &&
               (secRef.current?.getBoundingClientRect().bottom ?? 0) <= window.innerHeight * 0.35) return;
      else if ((e.key === "q" || e.key === "Q") && !e.repeat &&
               query.current.phase === "idle" &&
               !selectedRef.current && !pinnedRef.current &&
               !compareRef.current && !menuOpenRef.current &&
               (secRef.current?.getBoundingClientRect().bottom ?? 0) >
                 window.innerHeight * 0.35) {
        /* QUERY keyboard path: Q hold arms at disc centre after
           the same 450ms fuse, arrows aim, Q release commits */
        const { cx, cy } = geom();
        cancelAnimationFrame(anim.current);
        flightRef.current = null;
        vel.current = { yaw: 0, pitch: 0 };
        query.current = {
          phase: "candidate", pointerId: null, key: true, touch: false,
          downX: cx, downY: cy, downAt: e.timeStamp, timer: 0,
          qx: cx, qy: cy, rawX: cx, rawY: cy,
          temp: spinTemp.current, pool: [], flashId: null, flashAt: 0,
          prior: null,
        };
        query.current.timer = window.setTimeout(armQuery, QUERY_ARM_MS);
        kick();
      }
      else if ((e.key === "b" || e.key === "B") && !e.repeat &&
               !selectedRef.current && !pinnedRef.current && !menuOpenRef.current &&
               (secRef.current?.getBoundingClientRect().bottom ?? 0) >
                 window.innerHeight * 0.35) {
        const r = viewRef.current?.getBoundingClientRect();
        if (r) encourage(r.left + r.width / 2, r.top + r.height / 2);
      }
      else if ((e.key === "p" || e.key === "P") && !e.repeat &&
               !prefixRef.current) {
        const pill = (t.closest(".globe-node") as HTMLElement | null)
          ?.dataset.node;
        const target = pill ?? selectedRef.current;
        if (target) {
          if (pinnedRef.current === target) clearPin();
          else pinEntry(target);
        }
      }
      else if ((e.key === "[" || e.key === "]") &&
               query.current.phase === "idle" &&
               !selectedRef.current && !menuOpenRef.current) {
        /* [ ] crank the calendar (wave 76): same hero gate as
           +/-/0 above, never with panel/menu open */
        crankTo(crank.current.year +
          (e.key === "]" ? CRANK_KEY_STEP : -CRANK_KEY_STEP));
        lastInteract.current = performance.now();
        draw(); kick();
      }
      else if (e.key === "+" || e.key === "=") flyTo(rot.current.yaw, rot.current.pitch, rot.current.zoom * 1.25, 520);
      else if (e.key === "-") flyTo(rot.current.yaw, rot.current.pitch, rot.current.zoom / 1.25, 520);
      else if (e.key === "0") {
        const closingId = selectedRef.current;
        select(null, false); goHome(1000); restorePillFocus(closingId);
      }
      /* Arrows also belong to the hero when focus sits on <body>
         and the hero still occupies the viewport: a deep-link
         landing (#99) and a finished drag both leave focus there,
         so the panel walk / globe rotation were dead keys until
         the reader clicked something first (measured: ArrowRight
         on a #grokset landing never left the entry). Scrolled
         into the Index, body-focus arrows keep native scrolling —
         same hero-occupancy gate as the zoom keys above. */
      else if (e.key.startsWith("Arrow") &&
               (t.closest(".mapsec") ||
                (t === document.body &&
                 (secRef.current?.getBoundingClientRect().bottom ?? 0) > window.innerHeight * 0.35))) {
        e.preventDefault();
        lastInteract.current = performance.now();
        /* QUERY armed by keyboard: arrows aim the query point
           26px/step clamped to the disc — never rotate */
        if (query.current.key && query.current.phase !== "idle") {
          if (query.current.phase === "armed") {
            const q = query.current;
            const nx = q.qx + (e.key === "ArrowLeft" ? -QUERY_ARROW_PX
              : e.key === "ArrowRight" ? QUERY_ARROW_PX : 0);
            const ny = q.qy + (e.key === "ArrowUp" ? -QUERY_ARROW_PX
              : e.key === "ArrowDown" ? QUERY_ARROW_PX : 0);
            const aim = queryAim(nx, ny, false);
            q.qx = aim.x; q.qy = aim.y; q.rawX = nx; q.rawY = ny;
            kick();
          }
          return;
        }
        /* Panel open, arrows belong to the panel (60fps pattern):
           Left/Right walk the Index entry order, Up/Down scroll the entry — rotating the
           globe behind the card (the old behaviour) moved the one
           thing the reader was not looking at, and the panel body
           had no keyboard scroll at all. Focus stays where it is
           (close button), so repeated walks keep working. */
        if (selectedRef.current) {
          /* Pin/compare/menu own the turn: arrows here used to walk
             to a third entry and select() silently destroyed the
             pin+compare, or walk the panel behind the open menu.
             Every other verb is fenced the same way (wave 121). */
          if (pinnedRef.current || compareRef.current || menuOpenRef.current) return;
          const i = THREAD_ORDER.indexOf(selectedRef.current);
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            const dir = e.key === "ArrowRight" ? 1 : -1;
            select(THREAD_ORDER[(i + dir + THREAD_ORDER.length) % THREAD_ORDER.length], true, dir);
          } else {
            panelRef.current?.querySelector<HTMLElement>(".panel-scroll")
              ?.scrollBy({ top: e.key === "ArrowDown" ? 140 : -140, behavior: reduced.current ? "auto" : "smooth" });
          }
          return;
        }
        /* pill-focused Up/Down belong to PLUCK/ERASE on the pill
           itself — the globe must not also fly under the verb */
        if (t.closest(".globe-node") &&
            (e.key === "ArrowUp" || e.key === "ArrowDown")) return;
        const d = 0.32;
        if (e.key === "ArrowLeft") flyTo(rot.current.yaw + d, rot.current.pitch, rot.current.zoom, 450);
        if (e.key === "ArrowRight") flyTo(rot.current.yaw - d, rot.current.pitch, rot.current.zoom, 450);
        if (e.key === "ArrowUp") flyTo(rot.current.yaw, rot.current.pitch + d * 0.7, rot.current.zoom, 450);
        if (e.key === "ArrowDown") flyTo(rot.current.yaw, rot.current.pitch - d * 0.7, rot.current.zoom, 450);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flyTo, goHome, select, restorePillFocus, clearPin, pinEntry, encourage,
    armQuery, cancelQuery, crankTo, draw, geom, kick, project, queryAim,
    setInsert, setPrefixBoth, advanceRepair, armPinExpiry, completeCompare, takeBackPrune]);
  useEffect(() => {
    const onKeyUp = (e: KeyboardEvent) => {
      /* ERASE keyboard release lives globally: focus can move
         off the pill mid-hold and the ablation must still end */
      if (e.key === "ArrowDown" && erase.current.pointerId === -2) {
        erase.current.target = 0;
        kick();
        return;
      }
      if (e.key !== "q" && e.key !== "Q") return;
      if (!query.current.key) return;
      if (query.current.phase === "armed") commitQuery();
      else if (query.current.phase === "candidate") cancelQuery();
    };
    window.addEventListener("keyup", onKeyUp);
    return () => window.removeEventListener("keyup", onKeyUp);
  }, [cancelQuery, commitQuery, kick]);



  /* ---------- pointer: drag-spin / pinch / wheel ---------- */
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const onWheel = (e: WheelEvent) => {
      if (query.current.phase !== "idle") return; /* QUERY locks the world */
      /* only zoom the globe when the pointer is over it — elsewhere the
         page scrolls to the Index as usual */
      const { cx, cy, R } = geom();
      const r = view.getBoundingClientRect();
      if (Math.hypot(e.clientX - r.left - cx, e.clientY - r.top - cy) > R * 1.15) return;
      /* deltaMode: Firefox reports wheel in lines (deltaY ~3/notch),
         some mice in pages — normalise to px or the zoom barely
         moves there while Chrome trackpads fly. */
      const dy = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? r.height : 1);
      /* CRANK THE YEARS: plain wheel cranks the calendar, never
         zooms. Scroll release (mistake #33) is now structural:
         wheel-down at the present (the resting state) falls
         through to page scroll untouched, so scrolling to the
         Index can never trap; wheel-up at the 2024 floor falls
         through too. Ctrl-wheel is pinch-zoom intent and zooms. */
      if (!e.ctrlKey &&
          ((dy > 0 && crank.current.year >= presentRef.current - 0.001) ||
           (dy < 0 && crank.current.year <= POP_T0 + 0.001))) return;
      e.preventDefault();
      interacted.current = true;
      lastInteract.current = performance.now();
      if (e.ctrlKey) {
        cancelAnimationFrame(anim.current);
        flightRef.current = null;
        /* ZOOM KEEPS ITS POINT (wave 105): notch capped at the
           keyboard step, anchor k from the CLAMPED zoom (geom
           R already includes z0); flight-cancel unchanged */
        const z0 = rot.current.zoom;
        rot.current.zoom = clamp(z0 * Math.exp(clamp(-dy * 0.01,
          -Math.log(ZOOM_STEP), Math.log(ZOOM_STEP))), 0.72, 1.5);
        const anch = zoomAnchor((e.clientX - r.left - cx) / R,
          (cy - (e.clientY - r.top)) / R,
          rot.current.zoom / z0, rot.current.pitch);
        rot.current.yaw += anch.dyaw;
        rot.current.pitch = clamp(rot.current.pitch + anch.dpitch, -1.15, 1.15);
      } else {
        const from = crank.current.year;
        crankTo(clamp(from + dy * CRANK_RATE, POP_T0, presentRef.current));
      }
      draw();
      kick();
    };
    view.addEventListener("wheel", onWheel, { passive: false });
    return () => view.removeEventListener("wheel", onWheel);
  }, [crankTo, draw, geom, kick]);

  /* PLUCK tone: one soft sine+triangle, gain decaying ~1.2s;
     context created lazily on the first tone — which is NOT
     always a gesture: the wheel crank reaches here with no
     user activation (wave 99). A non-running context (suspended
     wheel-first, or Safari 'interrupted' after a call) has a
     frozen currentTime, so scheduling into it queues stale
     tones that all fire gain-summed on the first real gesture.
     Defer to the resume promise and drop anything older than
     250ms; schedule only while running. The first legit pluck
     inside a gesture resumes in ms and sounds unchanged. */
  const pluckTone = (id: string, stretch: number, echo = false,
    bus = false, contour = 1, delayMs = 0, gainScale = 1,
    depth = false) => {
    try {
      pluckAudio.current ??= new AudioContext();
      const ac = pluckAudio.current;
      if (ac.state !== "running") {
        const calledAt = performance.now();
        void ac.resume().then(() => {
          if (ac.state === "running" &&
              performance.now() - calledAt <= 250)
            pluckTone(id, stretch, echo, bus, contour,
              delayMs, gainScale, depth);
        }).catch(() => { /* stays silent, never queues */ });
        return;
      }
      const t = ac.currentTime + delayMs / 1000;
      let gen: GainNode | null = null;
      if (bus) {
        /* fresh generation per fire (wave 80): prune expired,
           duck every still-live previous generation to
           BARGE_DUCK over 60ms — the interrupted turn yields,
           it doesn't stop and doesn't stack. No reset-to-1:
           that shared-bus restore is what made ducking
           impossible and un-muted ringing voices at full gain. */
        const live = pluckBuses.current.filter((g) => {
          if (g.until > t) return true;
          try { g.gain.disconnect(); } catch { /* already gone */ }
          return false;
        });
        for (const g of live) {
          g.gain.gain.cancelScheduledValues(t);
          g.gain.gain.setValueAtTime(g.gain.gain.value, t);
          g.gain.gain.linearRampToValueAtTime(BARGE_DUCK, t + 0.06);
        }
        while (live.length >= 4) {
          const oldest = live.shift()!;
          oldest.gain.gain.cancelScheduledValues(t);
          oldest.gain.gain.setValueAtTime(oldest.gain.gain.value, t);
          oldest.gain.gain.linearRampToValueAtTime(0, t + 0.03);
          window.setTimeout(() => {
            try { oldest.gain.disconnect(); } catch { /* gone */ }
          }, 100);
        }
        gen = ac.createGain();
        gen.connect(ac.destination);
        /* ANSWER SOUNDS BEFORE IT ARRIVES (wave 118): the echo
           voice sounded at pulse departure (k*160ms) while the
           plaza ring blooms on arrival (k*160+480) — by then the
           1.2s exp decay left 5.5-8% of peak, the ring blooming
           into near-silence, panned (w116) from a city the eye
           saw nothing reach. Onset now lands with the ring;
           stagger/ringing windows carry the travel too, else a
           pluck in the tail prunes a still-ringing answer and
           the last 480ms is unmutable. Reduced motion keeps
           immediate sound (static brighten ends local<300).
           Declared residual: pan sampled at fire, planet turns
           during the 480ms. Rest/non-echo byte-identical. */
        const partners = echo ? echoPartners(id) : [];
        const stagger = partners.length && !reduced.current
          ? echoSpanMs(partners) / 1000
          : partners.length ? (ECHO_STEP_MS * (partners.length - 1)) / 1000 : 0;
        live.push({ gain: gen, until: t + 1.2 + stagger, id });
        pluckBuses.current = live;
        const cv = canvasRef.current;
        if (cv) {
          if (live.length > 1)
            cv.dataset.pluckDuck =
              `${live[live.length - 2].id}>${id}:${BARGE_DUCK}`;
          else delete cv.dataset.pluckDuck;
        }
      }
      /* ANSWER FROM WHERE IT STANDS (wave 116): every channel of
         the pluck was spatial except the ear — pitch (mass),
         interval (shared tokens), timing, ducking, but all 14
         cities sounded dead centre. Voices now pan to the city's
         projected side, pan = 0.8 * unit-disc x from cityScreen
         (written every draw, zoom-scaled, so the ratio is exact
         at any zoom and the room rotates with the planet; static
         longitude would freeze it). Cap 0.8: equal-power far-ear
         gain 0.156, one earbud still hears every voice; L^2+R^2
         conserved, mono fold-down only quiets (-1.05dB at the
         HOME extreme), no makeup gain. Graph gain -> panner ->
         bus, so palm-mute/barge-in staging is unchanged; pan is
         computed here, inside the running branch, so a deferred
         tone pans from where the city stands when it sounds.
         Echo partners answer from their own side; the crank and
         keyboard pluck ride the same call. No panner support =
         today's exact graph. Rest frame byte-identical. */
      const panOf = (pid: string) => {
        const cs = cityScreen.current.get(pid);
        if (!cs) return 0;
        const { cx, R } = geom();
        return clamp(0.8 * (cs.x - cx) / R, -0.8, 0.8);
      };
      const voice = (freq: number, start: number, peak: number,
        glide = 1, pan = 0, cutoff = 0) => {
        const gain = ac.createGain();
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(peak, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.2);
        /* FAR SIDE SOUNDS THROUGH THE PLANET (wave 119): the
           ring blooms only p.z>0.05 and dots skip z<=-0.02, but
           the echo voice ignored depth — 5 of 8 arcs answer from
           behind the planet at full gain, panned +-0.8, from a
           city the eye cannot see (w118's flaw on the far
           hemisphere). Occlusion t=(0.05-z)/1.05 clamped: front
           (z>=0.05) is today's exact graph/gain/pan; antipode
           gain x0.32 (-9.8dB), pan x0.35 (through the body, not
           beside it), lowpass 500Hz (3000 at the limb, so the
           filter fades in with the occlusion, no step). Source,
           crank and keyboard voices pass cutoff 0 — unchanged.
           NO SOUNDS THROUGH THE PLANET (wave 148): the turn tone
           voices the chip TARGET city, which may stand behind
           the planet (21/40 rest chip slots at cos<0.05 from the
           selected city, worst -0.9282) — it joins the echo
           under this law via depth=true; front targets take
           dep={1,1,0} exact, so wave 147's step-size table is
           bit-identical on the front hemisphere.
           Reduced motion keeps it: depth is information, not
           motion. Rest byte-identical (no voices at rest). */
        let head: AudioNode = gain;
        if (cutoff > 0 && typeof ac.createBiquadFilter === "function") {
          const lp = ac.createBiquadFilter();
          lp.type = "lowpass";
          lp.frequency.value = cutoff;
          gain.connect(lp);
          head = lp;
        }
        if (typeof ac.createStereoPanner === "function") {
          const panner = ac.createStereoPanner();
          panner.pan.value = pan;
          head.connect(panner);
          panner.connect(gen ?? ac.destination);
        } else head.connect(gen ?? ac.destination);
        for (const [type, mul, g] of [["sine", 1, 1], ["triangle", 2, 0.35]] as const) {
          const osc = ac.createOscillator();
          osc.type = type;
          /* CRANK PROSODY glide (wave 84): onset is today's
             exact pitch, trajectory over one conversational
             step; glide 1 = byte-identical behaviour. */
          osc.frequency.setValueAtTime(freq * mul, start);
          osc.frequency.exponentialRampToValueAtTime(
            freq * mul * glide, start + ECHO_STEP_MS / 1000);
          const og = ac.createGain(); og.gain.value = g;
          osc.connect(og); og.connect(gain);
          osc.start(start); osc.stop(start + 1.25);
        }
      };
      const depthOf = (pid: string) => {
        const z = cityScreen.current.get(pid)?.z ?? 1;
        const tOcc = clamp((0.05 - z) / 1.05, 0, 1);
        return {
          gain: 1 - 0.68 * tOcc,
          pan: 1 - 0.65 * tOcc,
          cutoff: tOcc > 0 ? 3000 - 2500 * tOcc : 0,
        };
      };
      const dep = depth ? depthOf(id) : { gain: 1, pan: 1, cutoff: 0 };
      const f1 = pluckHz(id, stretch);
      voice(f1, t, 0.16 * gainScale * dep.gain, contour,
        panOf(id) * dep.pan, dep.cutoff);
      /* SECOND PLUCK: evidence partners answer at shared-semitone
         intervals; only firePluck passes echo, never the crank */
      if (echo) echoPartners(id).forEach((partner, k) => {
        const edep = depthOf(partner.id);
        voice(echoHz(f1, partner.shared),
          t + ((reduced.current ? 0 : echoTravelMs(partner.shared)) +
            k * ECHO_STEP_MS) / 1000,
          0.16 * gainScale * (partner.shared / EVIDENCE_MAX_SHARED) * Math.pow(0.7, k) * edep.gain, 1,
          panOf(partner.id) * edep.pan, edep.cutoff);
      });
      const cv = canvasRef.current;
      if (cv) {
        cv.dataset.pluckHz = f1.toFixed(1);
        cv.dataset.pluckGain = (gainScale * dep.gain).toFixed(3);
        cv.dataset.pluckPan = `${id}:${(panOf(id) * dep.pan).toFixed(2)}` +
          (echo ? echoPartners(id).map((partner) =>
            `,${partner.id}:${panOf(partner.id).toFixed(2)}`).join("") : "");
      }
    } catch { /* audio unavailable: the string still snaps */ }
  };
  /* crank contour rides the 5th pluckTone param — echo/bus
     stay false, so crank tones never echo, duck or mute. */
  useEffect(() => {
    crankToneRef.current = (id, stretch, contour, index, count) =>
      pluckTone(id, stretch, false, false, contour,
        index * 40, 1 / Math.sqrt(count));
    /* prune falls by the crank's own ending contour, take-back
       rises by its inverse; never echo/bus. Voice weighs the
       applied step (wave 147): gain 0.5*|applied|/PRUNE_TONE_REF
       where the ref is the median chip's first-prune step
       (eta 0.55, p=1/3) — that anchor keeps today's flat 0.5
       exact, range 0.141-0.560 across eta/p, ceiling 0.75. */
    turnToneRef.current = (id, dir, gainScale) => pluckTone(id, 0,
      false, false, dir < 0 ? crankContour(1, POP_RUIN)
        : crankContour(POP_RUIN, 1), 0, gainScale, true);
  });
  const firePluck = () => {
    const pk = pluck.current;
    if (!pk) return;
    pluck.current = null;
    if (pk.stretch >= PLUCK_FIRE_PX &&
        performance.now() - pk.engagedAt >= PLUCK_DWELL_MS) {
      pluckSpring.current = {
        id: pk.id, ax: pk.ax, ay: pk.ay, ux: pk.ux, uy: pk.uy,
        amp: pk.stretch, t0: performance.now(),
      };
      const partners = echoPartners(pk.id);
      pluckEcho.current = partners.length
        ? { from: pk.id, t0: performance.now(), partners } : null;
      const cv = canvasRef.current;
      if (cv) cv.dataset.pluckEcho =
        `${pk.id}>${partners.map((p) => `${p.id}:${p.shared}`).join(",")}`;
      ringingRef.current = {
        id: pk.id,
        until: performance.now() + 1200 +
          (partners.length && !reduced.current ? echoSpanMs(partners)
            : ECHO_STEP_MS * Math.max(0, partners.length - 1)),
      };
      /* PLUCK LOUDNESS (wave 130): pitch + spring amplitude scale
         with stretch (8.96->22.4px) but peak was flat 0.16 — max
         pull carries 6.25x the energy (+7.96dB) unheard. Radiated
         pressure is linear in displacement: gainScale =
         stretch/PLUCK_FIRE_PX, threshold release bit-identical,
         echo scaled by the same factor so evidence ratios hold. */
      pluckTone(pk.id, pk.stretch, true, true, 1, 0,
        pk.stretch / PLUCK_FIRE_PX);
    }
    kick();
  };

  /* PALM MUTE (wave 78): sound was the only verb with no inverse —
     a rung city + echo partners could not be stopped. Flat hand on
     the ocean (not pill/chrome, so no timer/click collision) damps
     the string: 80ms bus ramp to 0, spring flattened not snapped
     (t0 -= 500 into exp(-age/240)), echo pulses cut with the sound.
     Eats nothing: drag/backchannel/QUERY arming proceed untouched.
     Keyboard parity: ArrowUp on the ringing pill mutes instead of
     re-plucking. Reduced motion identical (tones sound under RM). */
  const mutePluck = () => {
    const ringing = ringingRef.current;
    if (!ringing) return;
    ringingRef.current = null;
    try {
      const ac = pluckAudio.current;
      if (ac) {
        /* palm = full stop: every live generation, not just
           the latest (wave 80) */
        const t = ac.currentTime;
        for (const g of pluckBuses.current) {
          g.gain.gain.cancelScheduledValues(t);
          g.gain.gain.setValueAtTime(g.gain.gain.value, t);
          g.gain.gain.linearRampToValueAtTime(0, t + 0.08);
        }
        pluckBuses.current = [];
      }
    } catch { /* audio unavailable: visuals still flatten */ }
    if (pluckSpring.current) pluckSpring.current.t0 -= 500;
    pluckEcho.current = null;
    const cv = canvasRef.current;
    if (cv) cv.dataset.pluckMute = ringing.id;
    kick();
  };

  const onPointerDown = (e: React.PointerEvent) => {
    /* Pills are drag handles, not dead spots (mistake #36): the
       blanket a,button exclusion meant a drag starting on a pill
       (14 of them, 44px hit areas across the disc) never tracked —
       the planet sat still under the finger, a second finger on a
       pill silently degraded pinch to one-finger spin, and
       releasing back on the pill opened the panel after a 600px
       drag travel (measured). Chrome links/buttons still exclude.
       No pointer capture for pill starts: capture retargets the
       release to the view and the tap click would never reach the
       pill; moves/up bubble to the view handlers anyway. */
    const onPill = !!(e.target as HTMLElement).closest(".globe-node");
    if (!onPill && (e.target as HTMLElement).closest("a,button")) return;
    /* PALM MUTE: ocean press while a pluck rings damps it and
       eats nothing — the drag/backchannel/QUERY arming below
       proceeds exactly as if the string were silent. Pill and
       chrome presses never mute (panel-open click stays clean). */
    if (!onPill && ringingRef.current &&
        performance.now() < ringingRef.current.until) mutePluck();
    /* QUERY flash: input fenced until the sampled panel lands.
       A second pointer while candidate/armed cancels the query
       (pinch then proceeds as pinch). */
    if (query.current.phase === "flash") return;
    if (query.current.phase === "candidate" ||
        query.current.phase === "armed") cancelQuery();
    suppressPillClick.current = false;
    interacted.current = true;
    lastInteract.current = performance.now();
    if (!onPill) {
      try { viewRef.current?.setPointerCapture(e.pointerId); } catch { /* synthetic pointers */ }
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragSamples.current = pointers.current.size === 1
      ? [{ t: e.timeStamp, x: e.clientX, y: e.clientY }] : [];
    /* pin hold arms only on a fresh single-pointer stationary
       press on a pill; a second finger (pinch) cancels it */
    const pillId = (e.target as HTMLElement)
      .closest<HTMLElement>(".globe-node")?.dataset.node;
    if (pillId && e.isPrimary && e.button === 0 &&
        pointers.current.size === 1 && !menuOpenRef.current) {
      cancelHold();
      const timer = window.setTimeout(() => {
        /* queued-move race: under load the timer can fire before
           the move that cancels it is processed — a press that
           has actually travelled (spin/pluck drag) never pins */
        const cur = pointers.current.get(e.pointerId);
        if (cur && Math.hypot(cur.x - e.clientX, cur.y - e.clientY) >= PIN_MOVE_PX) {
          holdRef.current = null;
          setPinHoldId(null);
          return;
        }
        holdRef.current = null;
        setPinHoldId(null);
        suppressPillClick.current = true;
        if (pinnedRef.current === pillId) clearPin();
        else pinEntry(pillId);
      }, PIN_HOLD_MS);
      holdRef.current = {
        id: pillId, pointerId: e.pointerId,
        x: e.clientX, y: e.clientY, timer, since: performance.now(),
      };
      setPinHoldId(pillId);
    } else if (pointers.current.size > 1) cancelHold();
    /* ERASE fuse: keep holding the same pill stationary past
       the PIN hold and the city ablates until release. Armed
       alongside PIN (pin lands first at 500ms, panel opens);
       movement, release, second pointer or menu disarm it.
       A panel open on a DIFFERENT city fences it out. */
    window.clearTimeout(erase.current.timer);
    if (pillId && e.isPrimary && e.button === 0 &&
        pointers.current.size === 1 && !menuOpenRef.current &&
        !compareRef.current &&
        (!selectedRef.current || selectedRef.current === pillId)) {
      const downX = e.clientX, downY = e.clientY, pid = e.pointerId;
      erase.current.timer = window.setTimeout(() => {
        const cur = pointers.current.get(pid);
        if (!cur || Math.hypot(cur.x - downX, cur.y - downY) >= PIN_MOVE_PX)
          return;
        erase.current.id = pillId;
        erase.current.target = 1;
        erase.current.pointerId = pid;
        erase.current.downX = downX;
        erase.current.downY = downY;
        suppressPillClick.current = true;
        kick();
      }, ERASE_HOLD_MS);
    }
    /* PLUCK candidate: fresh single press on a pill, panel/menu/
       pin/compare closed; radial fence in move decides */
    pluck.current = pillId && e.isPrimary && e.button === 0 &&
      pointers.current.size === 1 && !menuOpenRef.current &&
      !selectedRef.current && !pinnedRef.current && !compareRef.current
      ? (() => {
          const cs = cityScreen.current.get(pillId);
          const r = viewRef.current?.getBoundingClientRect();
          if (!cs || !r) return null;
          const { cx, cy } = geom();
          /* radial = pill-centre direction (what the hand pulls),
             anchor stays the plaza; city radial diverges from the
             pill's up-biased offset enough to fail the fence */
          const pillEl = labelRefs.current.get(pillId);
          const pr = pillEl?.getBoundingClientRect();
          let ux = (pr ? pr.left + pr.width / 2 - r.left : cs.x) - cx;
          let uy = (pr ? pr.top + pr.height / 2 - r.top : cs.y) - cy;
          const ul = Math.hypot(ux, uy);
          if (ul < 24) { ux = 0; uy = -1; } else { ux /= ul; uy /= ul; }
          return {
            id: pillId, pointerId: e.pointerId,
            downX: e.clientX, downY: e.clientY,
            ax: cs.x, ay: cs.y, ux, uy,
            engaged: false, engagedAt: 0, stretch: 0, key: false,
          };
        })()
      : null;
    /* backchannel arms only on a fresh single-pointer ocean
       press; pill/chrome presses never record a tap */
    back.current.press = !onPill && e.isPrimary && e.button === 0 &&
      pointers.current.size === 1
      ? { id: e.pointerId, x: e.clientX, y: e.clientY, downAt: e.timeStamp }
      : null;
    /* QUERY candidate: stationary ocean hold only — inside the
       disc, >64px from every front pill centre (PIN holds live
       on pills; the ring around a pill arms nothing), panel /
       menu / pin / compare all closed, single pointer. Movement
       >=8px before the fuse lands cancels and the drag spins
       normally, so naive drags/clicks can never arm. */
    if (!onPill && e.isPrimary && e.button === 0 &&
        pointers.current.size === 1 && !selectedRef.current &&
        !menuOpenRef.current && !pinnedRef.current &&
        !compareRef.current) {
      const view = viewRef.current;
      const r = view?.getBoundingClientRect();
      if (r) {
        const x = e.clientX - r.left, y = e.clientY - r.top;
        const { cx, cy, R } = geom();
        const frontClear = ORDERED.every((n) => {
          if (project(NODE_VEC[n.id]).z <= 0.05) return true;
          const pill = labelRefs.current.get(n.id);
          if (!pill) return true;
          const pr = pill.getBoundingClientRect();
          return Math.hypot(pr.left + pr.width / 2 - e.clientX,
            pr.top + pr.height / 2 - e.clientY) > QUERY_PILL_FENCE_PX;
        });
        if (Math.hypot(x - cx, y - cy) <= R * QUERY_AIM_CLAMP_R && frontClear) {
          const touch = e.pointerType === "touch";
          const aim = queryAim(x, y, touch);
          query.current = {
            phase: "candidate", pointerId: e.pointerId, key: false, touch,
            downX: x, downY: y, downAt: e.timeStamp, timer: 0,
            qx: aim.x, qy: aim.y, rawX: x, rawY: y,
            temp: spinTemp.current, pool: [], flashId: null, flashAt: 0,
            prior: null,
          };
          query.current.timer = window.setTimeout(armQuery, QUERY_ARM_MS);
        }
      }
    }
    dragMoved.current = 0;
    vel.current = { yaw: 0, pitch: 0 };
    cancelAnimationFrame(anim.current);
    flightRef.current = null;
    setDragging(true);
    kick();
  };
  const onPointerMove = (e: React.PointerEvent) => {
    /* movement-cancel: >=8px from the press point and the pin
       timer dies — a drag can never also be a stationary hold */
    const hold = holdRef.current;
    if (hold && hold.pointerId === e.pointerId &&
        Math.hypot(e.clientX - hold.x, e.clientY - hold.y) >= PIN_MOVE_PX) {
      cancelHold();
      window.clearTimeout(erase.current.timer);
    }
    if (erase.current.target > 0 &&
        erase.current.pointerId === e.pointerId &&
        Math.hypot(e.clientX - erase.current.downX,
          e.clientY - erase.current.downY) >= PIN_MOVE_PX)
      erase.current.target = 0;
    const view = viewRef.current;
    if (view) {
      const r = view.getBoundingClientRect();
      let nx = e.clientX - r.left, ny = e.clientY - r.top;
      /* hand outranks keyboard: pointermove clears the focus
         magnet before its own ferro writes, uncontested */
      focusMagRef.current = null;
      /* TWO HANDS, ONE FIELD (wave 100): this block runs before
         the size===2 pinch/crank branch and wrote f.x/y from
         whichever finger moved last, so two-handed the Gaussian
         centre teleported the full finger separation per event,
         the lean flipped with it, and the >16px dwell reset made
         the dwell bonus unaccruable. Two hands now share one
         field at their centroid — the same point the crank
         reads, so the field rides the years as they scrub —
         composed from the event position plus the OTHER pointer
         in the map (the map is one event stale for the mover).
         Strength replaces the flat 1.15 press boost with
         0.9 + 0.25*clamp(sep/R, 0, 1): hands together softer than
         one press, parted to a full disc exactly today's 1.15,
         never above; dwell cap 1.15*1.35 unchanged. Declared
         snaps: 1->2 and 2->1 hand over sep/2 on the next move
         (onPointerDown writes no ferro state); size>=3 keeps
         last-mover. Single-pointer/hover/rest byte-identical. */
      const twoHand = pointers.current.size === 2 &&
        pointers.current.has(e.pointerId);
      let sep = 0;
      if (twoHand) {
        const other = [...pointers.current.entries()]
          .find(([id]) => id !== e.pointerId)![1];
        sep = Math.hypot(e.clientX - other.x, e.clientY - other.y);
        nx = (nx + other.x - r.left) / 2;
        ny = (ny + other.y - r.top) / 2;
      }
      const f = ferro.current;
      if (f.x > -9000) {
        f.vx = clamp(f.vx * 0.6 + (nx - f.x) * 0.9, -46, 46);
        f.vy = clamp(f.vy * 0.6 + (ny - f.y) * 0.9, -46, 46);
      }
      f.x = nx; f.y = ny;
      const { cx, cy, R } = geom();
      const dCentre = Math.hypot(nx - cx, ny - cy);
      /* armed/flash: draw's entropy field overwrites x/y/target
         after this write (wave 106) — the two-hands centroid
         must not leak into the query field */
      f.target = reduced.current ? 0
        : clamp(1.25 - dCentre / (R * 1.18), 0, 1) *
          (twoHand ? 0.9 + 0.25 * clamp(sep / R, 0, 1)
            : pointers.current.size ? 1.15 : 1);
      pointer.current = { x: nx, y: ny, t: performance.now() };
      if (Math.hypot(nx - dwell.current.x, ny - dwell.current.y) > 16)
        dwell.current = { x: nx, y: ny, since: performance.now() };
      if (e.pointerType === "mouse" && !reduced.current) {
        par.current.tx = clamp((nx / r.width) * 2 - 1, -1, 1);
        par.current.ty = clamp((ny / r.height) * 2 - 1, -1, 1);
      }
      kick();
    }
    /* QUERY arbitration: armed drag aims, never spins; candidate
       jitter <8px holds still, >=8px cancels and this same move
       falls through to spin normally (naive fence) */
    if (query.current.phase === "flash") return;
    if ((query.current.phase === "armed" ||
        query.current.phase === "candidate") &&
        query.current.pointerId === e.pointerId) {
      const view2 = viewRef.current;
      const r2 = view2?.getBoundingClientRect();
      if (r2) {
        const x = e.clientX - r2.left, y = e.clientY - r2.top;
        if (query.current.phase === "candidate" &&
            Math.hypot(x - query.current.downX,
              y - query.current.downY) >= QUERY_STILL_PX) {
          cancelQuery();
        } else {
          query.current.rawX = x;
          query.current.rawY = y;
          const aim = queryAim(x, y, query.current.touch);
          query.current.qx = aim.x;
          query.current.qy = aim.y;
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          lastInteract.current = performance.now();
          dragMoved.current += 1;
          draw();
          return;
        }
      }
    }
    /* PLUCK arbitration: radial-dominant drag engages and locks
       spin; tangential drags kill the candidate and spin normally */
    {
      const pk = pluck.current;
      if (pk && !pk.key && pk.pointerId === e.pointerId &&
          pointers.current.size === 1) {
        const dx = e.clientX - pk.downX, dy = e.clientY - pk.downY;
        const radial = dx * pk.ux + dy * pk.uy;
        const tang = Math.abs(-dx * pk.uy + dy * pk.ux);
        if (!pk.engaged) {
          if (radial >= PLUCK_ENGAGE_PX &&
              radial >= PLUCK_RADIAL_RATIO * tang) {
            pk.engaged = true;
            pk.engagedAt = performance.now();
            cancelHold();
            suppressPillClick.current = true;
          } else if (Math.hypot(dx, dy) >= PLUCK_ENGAGE_PX) {
            pluck.current = null; /* spin owns this drag */
          }
        }
        if (pk.engaged) {
          pk.stretch = clamp(radial, 0, PLUCK_MAX_PX);
          if (pk.stretch < PLUCK_CANCEL_PX) pk.engagedAt = performance.now();
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          lastInteract.current = performance.now();
          dragMoved.current += 1;
          draw();
          return;
        }
      } else if (pk && pointers.current.size > 1) pluck.current = null;
    }
    if (!pointers.current.has(e.pointerId)) return;
    const prev = pointers.current.get(e.pointerId)!;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    lastInteract.current = performance.now();
    if (pointers.current.size === 2) {
      dragSamples.current = []; /* pinch/crank never articulates a release */
      if (query.current.phase === "candidate" ||
          query.current.phase === "armed") cancelQuery();
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      /* TWO-FINGER CRANK: centroid-x only (vertical travel is
         pan-y scroll, never read here). 12px latch decides:
         distance-dominant pinches, centroid-x-dominant cranks
         with zoom frozen; no crank with panel/menu open. */
      const cx = (a.x + b.x) / 2;
      const pm = pinchMode.current;
      if (!lastPinch.current) {
        pm.mode = ""; pm.cx0 = cx; pm.d0 = d; pm.lastCx = cx;
      } else {
        if (!pm.mode) {
          const dd = Math.abs(d - pm.d0), dcx = Math.abs(cx - pm.cx0);
          if (Math.max(dd, dcx) >= CRANK_LATCH_PX)
            pm.mode = dd >= dcx ? "pinch" : "crank";
        }
        if (pm.mode === "pinch") {
          /* ZOOM KEEPS ITS POINT (wave 105): per-event ratio
             capped at the keyboard step (lastPinch still takes
             raw d below — capped travel dropped, never banked),
             anchor at the finger centroid, k from clamped zoom */
          const z0 = rot.current.zoom;
          rot.current.zoom = clamp(z0 * clamp(d / lastPinch.current,
            1 / ZOOM_STEP, ZOOM_STEP), 0.72, 1.5);
          const pinchRect = viewRef.current?.getBoundingClientRect();
          if (pinchRect) {
            const g = geom();
            const anch = zoomAnchor((cx - pinchRect.left - g.cx) / g.R,
              (g.cy - ((a.y + b.y) / 2 - pinchRect.top)) / g.R,
              rot.current.zoom / z0, rot.current.pitch);
            rot.current.yaw += anch.dyaw;
            rot.current.pitch = clamp(rot.current.pitch + anch.dpitch, -1.15, 1.15);
          }
        } else if (pm.mode === "crank" &&
                 !selectedRef.current && !menuOpenRef.current)
          crankTo(crank.current.year + (cx - pm.lastCx) * CRANK_TOUCH_RATE);
        pm.lastCx = cx;
      }
      lastPinch.current = d;
      dragMoved.current += 10;
      draw();
      return;
    }
    const { cx, cy, R } = geom();
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    dragMoved.current += Math.abs(dx) + Math.abs(dy);
    /* grab point from the PREVIOUS pointer position: the surface
       point that was under the hand when this delta began */
    const grabRect = viewRef.current?.getBoundingClientRect();
    const den = grabRect
      ? grabDenoms((prev.x - grabRect.left - cx) / R,
          (cy - (prev.y - grabRect.top)) / R, rot.current.pitch)
      : { yaw: 1, pitch: 1 };
    const dyaw = dx / (R * den.yaw), dpitch = dy / (R * den.pitch);
    rot.current.yaw += dyaw;
    rot.current.pitch = clamp(rot.current.pitch + dpitch, -1.15, 1.15);
    /* LIVE ARTICULATION (swarm wave 86): the live-drag EMA was
       per-event (0.55/0.45), so the same 300px/s hand read
       vel .0143 at 60Hz, .0071 at 120, .0036 at 240 — tide
       shear, city lag and spin temperature classified the
       device, not the gesture (wave 83 fixed release only).
       Time-constant form: alpha from elapsed dt, instantaneous
       velocity normalised to per-frame units; at dt=16.7ms
       alpha=.45 and inst=dyaw, byte-identical to the old EMA.
       Held still mid-drag, the motion loop zeroes vel once
       the newest sample ages past RELEASE_WINDOW_MS. */
    const lastSample = dragSamples.current[dragSamples.current.length - 1];
    const dragDt = Math.max(1,
      e.timeStamp - (lastSample?.t ?? e.timeStamp - RELEASE_FRAME_MS));
    const dragAlpha = 1 - Math.pow(0.55, dragDt / RELEASE_FRAME_MS);
    const instYaw = dyaw * (RELEASE_FRAME_MS / dragDt);
    const instPitch = dpitch * (RELEASE_FRAME_MS / dragDt);
    vel.current.yaw = clamp(
      vel.current.yaw * (1 - dragAlpha) + instYaw * dragAlpha, -0.022, 0.022);
    vel.current.pitch = clamp(
      vel.current.pitch * (1 - dragAlpha) + instPitch * dragAlpha, -0.02, 0.02);
    dragSamples.current.push({ t: e.timeStamp, x: e.clientX, y: e.clientY });
    dragSamples.current = dragSamples.current
      .filter((sm) => sm.t >= e.timeStamp - 120).slice(-32);
    draw();
  };
  const endPointer = (e: React.PointerEvent) => {
    cancelHold();
    window.clearTimeout(erase.current.timer);
    if (erase.current.pointerId === e.pointerId)
      erase.current.target = 0;
    if (pluck.current?.engaged && !pluck.current.key &&
        pluck.current.pointerId === e.pointerId) {
      pointers.current.delete(e.pointerId);
      lastPinch.current = 0;
      pinchMode.current.mode = "";
      setDragging(false);
      suppressPillClick.current = true;
      back.current.press = null;
      lastInteract.current = performance.now();
      firePluck();
      return;
    }
    pluck.current = null;
    /* QUERY release: armed commits or discards, never records a
       BACKCHANNEL tap; candidate released early just dies and
       the tap keeps its old meaning below */
    if (query.current.phase === "armed" &&
        query.current.pointerId === e.pointerId) {
      const view = viewRef.current;
      const r = view?.getBoundingClientRect();
      pointers.current.delete(e.pointerId);
      lastPinch.current = 0;
      pinchMode.current.mode = "";
      setDragging(false);
      suppressPillClick.current = true;
      back.current.press = null;
      lastInteract.current = performance.now();
      if (r) {
        const x = e.clientX - r.left, y = e.clientY - r.top;
        query.current.rawX = x;
        query.current.rawY = y;
        const aim = queryAim(x, y, query.current.touch);
        query.current.qx = aim.x;
        query.current.qy = aim.y;
        const { cx, cy, R } = geom();
        const rawDist = Math.hypot(x - cx, y - cy);
        const qDist = Math.hypot(aim.x - cx, aim.y - cy);
        if (rawDist > R * QUERY_DISCARD_R && qDist >= R * 0.97) {
          cancelQuery(); /* discard: nothing opens, weights untouched */
          kick();
          return;
        }
      }
      commitQuery();
      return;
    }
    if (query.current.phase === "candidate" &&
        query.current.pointerId === e.pointerId) cancelQuery();
    const marginPress = back.current.press;
    /* backchannel: two short stationary ocean taps, fenced
       from cities/panel/pin/compare/menu; anything else voids
       the sequence and the tap keeps its old meaning */
    {
      const press = back.current.press;
      back.current.press = null;
      const tapOk = press && press.id === e.pointerId &&
        e.timeStamp - press.downAt < BACK_TAP_MS &&
        Math.hypot(e.clientX - press.x, e.clientY - press.y) < BACK_TAP_PX &&
        !selectedRef.current && !pinnedRef.current &&
        !compareRef.current && !menuOpenRef.current &&
        ![...document.querySelectorAll(".globe-node")].some((el) => {
          const r = el.getBoundingClientRect();
          return e.clientX > r.left - BACK_CITY_PX &&
            e.clientX < r.right + BACK_CITY_PX &&
            e.clientY > r.top - BACK_CITY_PX &&
            e.clientY < r.bottom + BACK_CITY_PX;
        });
      if (tapOk) {
        const prev = back.current.lastTap;
        if (prev && press.downAt - prev.upAt <= BACK_GAP_MS &&
            Math.hypot(e.clientX - prev.x, e.clientY - prev.y) <= BACK_NEAR_PX &&
            performance.now() - back.current.lastBoost >= BACK_RATE_MS) {
          back.current.lastTap = null;
          encourage(e.clientX, e.clientY);
        } else {
          back.current.lastTap = { x: e.clientX, y: e.clientY, upAt: e.timeStamp };
        }
      } else back.current.lastTap = null;
    }
    const wasDrag = dragMoved.current > 6;
    if (wasDrag && insertionRef.current) setInsert(null);
    pointers.current.delete(e.pointerId);
    lastPinch.current = 0;
      pinchMode.current.mode = "";
    if (pointers.current.size) return;
    setDragging(false);
    lastInteract.current = performance.now();
    if (wasDrag) {
      const g = geom();
      const relRect = viewRef.current?.getBoundingClientRect();
      const relDen = relRect
        ? grabDenoms((e.clientX - relRect.left - g.cx) / g.R,
            (g.cy - (e.clientY - relRect.top)) / g.R, rot.current.pitch)
        : { yaw: 1, pitch: 1 };
      vel.current = releaseVel(dragSamples.current, e.timeStamp,
        e.clientX, e.clientY, g.R, relDen);
      if (canvasRef.current)
        canvasRef.current.dataset.releaseVel = vel.current.yaw.toFixed(5);
    }
    dragSamples.current = [];
    if (wasDrag) suppressPillClick.current = true;
    /* a pin hold descends the globe under the still-held finger:
       the pill slides away, so the release lands on empty globe
       and must not read as a tap-to-close (wave 7). The suppress
       flag is the evidence a hold/drag owned this release; if no
       pill is under it, no pill click is coming to consume the
       flag, so clear it here instead of eating the next tap. */
    /* margin press: released in the 250-700ms window past a
       backchannel tap (QUERY-armed releases return above),
       stationary,
       panel/menu/pin/compare closed — classify the point and
       open its territory's city. Quick taps and holds keep
       their older meanings untouched. */
    const pressMs = marginPress && marginPress.id === e.pointerId
      ? e.timeStamp - marginPress.downAt : -1;
    const marginHit = !wasDrag && !suppressPillClick.current &&
      pressMs >= MARGIN_PRESS_MIN_MS && pressMs < MARGIN_PRESS_MAX_MS &&
      Math.hypot(e.clientX - (marginPress?.x ?? 0),
        e.clientY - (marginPress?.y ?? 0)) < BACK_TAP_PX &&
      !selectedRef.current && !pinnedRef.current &&
      !compareRef.current && !menuOpenRef.current &&
      !(e.target as HTMLElement).closest("a,button")
      ? (() => {
          const r = viewRef.current?.getBoundingClientRect();
          return r ? marginClassifyAt(e.clientX - r.left, e.clientY - r.top) : null;
        })()
      : null;
    if (marginHit && marginHit.margin < INSERT_MARGIN) {
      /* tied verdict: suspend, ask with the two real pills */
      setInsert([marginHit.first, marginHit.second]);
      kick();
    }
    else if (marginHit) select(marginHit.first);
    else if (!wasDrag && !suppressPillClick.current &&
        !(e.target as HTMLElement).closest("a,button")) select(null);
    else if (suppressPillClick.current &&
        !(e.target as HTMLElement).closest(".globe-node"))
      suppressPillClick.current = false;
    /* the bead's 6s life runs from release, not from the hold
       completing under a still-held finger (descent included) */
    if (pinnedRef.current && !compareRef.current)
      armPinExpiry(pinnedRef.current);
    kick(); /* inertia + idle rotation resume through the loop */
  };
  /* Scroll takeover (touch-action:pan-y) fires pointercancel, not
     pointerup: the browser claimed the gesture for page scroll.
     Routing cancel through endPointer would read a short swipe as
     a tap on empty globe and select(null) — ascent zoom reset
     fighting the scroll to the Index. Cancel only releases the
     pointer; it never selects, and velocity dies with the gesture
     so inertia does not spin the planet under the departing page. */
  const cancelPointer = (e: React.PointerEvent) => {
    cancelHold();
    window.clearTimeout(erase.current.timer);
    erase.current.target = 0;
    pluck.current = null;
    suppressPillClick.current = false; /* no click follows a cancel */
    if ((query.current.phase === "candidate" ||
        query.current.phase === "armed") &&
        query.current.pointerId === e.pointerId) cancelQuery();
    pointers.current.delete(e.pointerId);
    lastPinch.current = 0;
      pinchMode.current.mode = "";
    if (pointers.current.size) return;
    vel.current = { yaw: 0, pitch: 0 };
    dragSamples.current = [];
    setDragging(false);
    lastInteract.current = performance.now();
    kick();
  };

  /* ---------- phone bottom sheet (reel 23, Mobbin + 60fps) ----------
     The phone panel is a true sheet: drag the grabber/header down
     to dismiss, rubber-band resistance upward, velocity-aware
     spring settle. Shipped-app physics, calm chrome: one quiet
     grabber, no scrim, no extra buttons. Landscape phones keep
     the top card (max-height:500 layout), so the sheet only
     engages in the portrait band. Reduced motion: the sheet
     still tracks the finger (direct manipulation) but the
     release outcome is instant — no spring, no travel. */
  const sheetDrag = useRef<{
    id: number; y0: number; dy: number; baseRaw: number;
    samples: { t: number; y: number }[]; h: number;
    title: boolean; t0: number;
  } | null>(null);
  const sheetAnim = useRef(0);
  /* THE SHEET REMEMBERS WHERE YOUR HAND CAUGHT IT (swarm wave
     96): the displayed y, written only by setSheetY (the one
     funnel drag, rubber-band, spring and dismiss flight share)
     and cleared where the dismiss flight clears the transform
     directly. Grabbing mid-spring or mid-dismiss used to seed
     dy=0, so the first move snapped the sheet to rest — 37px
     catching a settle 100ms in, the whole 200px catching a
     dismiss flight. The hand catches the sheet where it is. */
  const sheetYRef = useRef(0);
  const sheetEnabled = () => window.innerWidth <= 760 && window.innerHeight > 500;
  const setSheetY = (y: number) => {
    sheetYRef.current = y;
    const el = panelRef.current;
    if (!el) return;
    el.style.transform = y ? `translateY(${y.toFixed(1)}px)` : "";
    /* BEND/STRESS (swarm wave 83): ANNEAL (wave 60) is the
       glass's thermal history — slow dwell fringes. This is the
       other stress in the same material: transient mechanical
       strain from the finger, through the one funnel drag,
       rubber-band, spring and dismiss flight all share.
       Denominators are the sheet's own physics, not tuning:
       88px is the dismiss threshold (saturates exactly at the
       commit point, decaying past it so the exit flight does
       not glow), 38px the rubber-band cap (saturates at maximum
       resistance). The threshold becomes legible in the material
       — how close to dismissal, how hard it resists — where
       displacement alone said neither. Rest = 0, desktop never
       writes nonzero. */
    const strain = y >= 0
      ? Math.min(1, y / 88) * (y > 88 ? Math.max(0, 1 - (y - 88) / 160) : 1)
      : Math.min(1, -y / 38);
    el.style.setProperty("--bend", Math.pow(strain, 1.4).toFixed(3));
    el.style.setProperty("--bend-dir", y >= 0 ? "1" : "-1");
  };
  const springSheet = useCallback((from: number, to: number, v0: number, done?: () => void) => {
    cancelAnimationFrame(sheetAnim.current);
    if (reduced.current) { setSheetY(to); done?.(); return; }
    /* near-critically damped: settles without bounce slop,
       release velocity carries into the spring. Substepped so
       simulated time tracks real time even when frames drop —
       a single capped dt made the settle crawl at low fps. */
    const k = to === 0 ? 260 : 320, c = to === 0 ? 30 : 33;
    let y = from, v = v0 * 1000, last = performance.now();
    const step = (now: number) => {
      let dt = Math.min(100, now - last) / 1000;
      last = now;
      while (dt > 0) {
        const h = Math.min(dt, 1 / 60);
        v += (-k * (y - to) - c * v) * h;
        y += v * h;
        dt -= h;
      }
      if (Math.abs(y - to) < 0.6 && Math.abs(v) < 14) {
        setSheetY(to);
        done?.();
        return;
      }
      setSheetY(y);
      sheetAnim.current = requestAnimationFrame(step);
    };
    sheetAnim.current = requestAnimationFrame(step);
  }, []);
  const onSheetDown = (e: React.PointerEvent) => {
    if (!selectedRef.current || !sheetEnabled()) return;
    const t = e.target as HTMLElement;
    if (t.closest("button,a")) return;
    if (!t.closest(".sheet-grab,.pk,.map-panel h2")) return;
    const el = panelRef.current;
    if (!el) return;
    cancelAnimationFrame(sheetAnim.current);
    el.style.transition = "none";
    try { el.setPointerCapture(e.pointerId); } catch { /* synthetic pointers */ }
    /* Seed from the caught position. Above rest the display is
       the rubber band -min(38, (-dy)^0.72 * 2.4), so the raw dy
       that reproduces it is the inverse -(|base|/2.4)^(1/0.72);
       seeding dy=base there would snap up to 5px at the cap.
       Below rest display is 1:1, raw = base. dy starts at
       baseRaw so a catch-and-release with no move verdicts from
       where the sheet actually is. */
    const base = sheetYRef.current;
    const baseRaw = base >= 0 ? base : -Math.pow(-base / 2.4, 1 / 0.72);
    sheetDrag.current = {
      id: e.pointerId, y0: e.clientY, dy: baseRaw, baseRaw,
      samples: [{ t: performance.now(), y: e.clientY }],
      h: el.offsetHeight,
      title: !!t.closest(".map-panel h2"), t0: performance.now(),
    };
    lastInteract.current = performance.now();
  };
  const onSheetMove = (e: React.PointerEvent) => {
    const s = sheetDrag.current;
    if (!s || s.id !== e.pointerId) return;
    const now = performance.now();
    s.samples.push({ t: now, y: e.clientY });
    while (s.samples.length && s.samples[0].t < now - RELEASE_WINDOW_MS)
      s.samples.shift();
    s.dy = s.baseRaw + (e.clientY - s.y0);
    /* rubber band above the resting edge, 1:1 below it */
    setSheetY(s.dy >= 0 ? s.dy : -Math.min(38, Math.pow(-s.dy, 0.72) * 2.4));
    lastInteract.current = now;
  };
  const onSheetUp = (e: React.PointerEvent) => {
    const s = sheetDrag.current;
    if (!s || s.id !== e.pointerId) return;
    sheetDrag.current = null;
    const el = panelRef.current;
    const vy = sheetVy(s.samples, performance.now(), e.clientY);
    if (el) el.dataset.sheetVy = vy.toFixed(3);
    const dismiss = s.dy > 88 || (s.dy > 24 && vy > 0.45);
    const from = s.dy >= 0 ? s.dy : -Math.min(38, Math.pow(-s.dy, 0.72) * 2.4);
    if (dismiss) {
      springSheet(from, s.h + 56, Math.max(vy, 0.4), () => {
        sheetYRef.current = 0;
        if (el) { el.style.transform = ""; el.style.transition = ""; }
        skipExit.current = true; /* already off-screen under the finger */
        select(null);
      });
    } else {
      springSheet(from, 0, vy, () => {
        if (el) el.style.transition = "";
      });
      /* HUH? IS A KEY (wave 109): a still, quick tap on the
         sheet title repairs the turn — the pill is under
         the sheet on phone. Drag-dismiss above wins. */
      const dt = performance.now() - s.t0;
      if (s.title && Math.abs(s.dy - s.baseRaw) <= 6 && dt < BACK_TAP_MS &&
          !pinnedRef.current && !compareRef.current && selectedRef.current)
        advanceRepair(selectedRef.current);
    }
  };

  /* A CANCELLED SHEET IS NOT A DISMISSAL (swarm wave 96): a
     pointercancel — browser claims the gesture, OS interruption,
     palm — is not a release, so it never runs the dismiss
     verdict. Same principle the globe states ("Cancel only
     releases the pointer; it never selects") and the chips
     already follow; the sheet was the one surface where cancel
     committed. Spring back to rest from the displayed y with
     vy=0; reduced motion settles instantly inside springSheet. */
  const onSheetCancel = (e: React.PointerEvent) => {
    const s = sheetDrag.current;
    if (!s || s.id !== e.pointerId) return;
    sheetDrag.current = null;
    const el = panelRef.current;
    springSheet(sheetYRef.current, 0, 0, () => {
      if (el) el.style.transition = "";
    });
  };

  /* ---------- prune the chips (swarm wave 5) ----------
     One commit path for swipe and Delete/Backspace: fly the chip
     out (instant under reduced motion), apply the negative
     CORRECT step, exclude the relation until close/QUERY commit, and
     let survivors spring to their renormalized shares. The last
     surviving chip is unprunable. */
  /* THE ANSWERING TURN: footer chips are answering cities, not
     predictions, while a panel-sourced quote with >= 2 hits is
     live on the open entry — prune is fenced off exactly then
     (an Index quote never takes the footer, so it never fences
     prune either). */
  const quoteAnswering = () =>
    quoteRef.current.panel &&
    quoteRef.current.source !== null &&
    quoteRef.current.source === selectedRef.current &&
    quoteRef.current.hits.size >= 2;
  /* chip engagement holds the pin (wave 125): entry refills the
     bead visibly, departure grants a full fresh life to act
     elsewhere; guard-no-op outside compare-candidate mode */
  const holdPin = () => {
    if (pinnedRef.current && !compareRef.current)
      armPinExpiry(pinnedRef.current);
  };
  /* THE CHIP FLIES FROM WHERE YOU THREW IT (wave 150): fly target
     was fixed dir*190, so travel shrank with throw strength,
     hung at 190, flew backwards past it. fromDx anchors travel
     at flat dir*190 from the release point; keyboard defaults 0. */
  const commitPrune = (to: string, dir: 1 | -1, viaKeyboard: boolean, fromDx = 0) => {
    const from = selectedRef.current;
    /* while pinned the footer is compare candidates, not TOP-K:
       prune is fenced off until unpin; same fence while the
       footer is the answering turn (wave 51) */
    if (!from || chipFlying.current || pinnedRef.current ||
        quoteAnswering()) return false;
    const targets = predictTargets(from, learn.current)
      .filter((tid) => !prunedRef.current.has(`${from}>${tid}`));
    /* last-chip guard: the distribution never collapses to zero */
    if (targets.length <= 1 || !targets.includes(to)) return false;
    if (viaKeyboard) {
      /* focus the next surviving chip before this one unmounts —
         never body, never the leaving chip */
      const chips = panelRef.current?.querySelectorAll<HTMLElement>(".pchip");
      const idx = targets.indexOf(to);
      chips?.[idx + 1 < targets.length ? idx + 1 : idx - 1]
        ?.focus({ preventScroll: true });
    }
    const apply = () => {
      if (selectedRef.current !== from) return;
      const key = `${from}>${to}`;
      const rankAlpha = fanAlphaRef.current.get(key) ??
        fanAlphas(from, targets, learn.current)[targets.indexOf(to)] ?? 0.16;
      const undone = pruneStep(learn.current, from, to, performance.now(), targets);
      /* tone at landing, weighing the applied step (wave 147);
         an apply that early-returned or was refused stays
         silent — extending wave 129's silent no to the
         deferred gesture path. */
      if (undone) turnToneRef.current(to, -1,
        0.5 * Math.abs(undone.delta) / PRUNE_TONE_REF);
      setLearnState({ ...learn.current });
      if (undone) {
        const lp = { from, to, ...undone };
        lastPruneRef.current = lp;
        setLastPrune(lp);
        setRestored(null);
      }
      const next = new Set(prunedRef.current);
      next.add(key);
      prunedRef.current = next;
      setPruned(next);
      pruneAnim.current = reduced.current
        ? null : { key, from: rankAlpha, start: performance.now() };
      chipFlying.current = false;
      setChipDrag(null);
      kick();
    };
    if (reduced.current) { apply(); return true; }
    chipFlying.current = true;
    setChipDrag({ id: to, dx: fromDx + dir * 190, phase: "fly" });
    window.clearTimeout(pruneTimer.current);
    pruneTimer.current = window.setTimeout(apply, 190);
    return true;
  };
  const onChipDown = (tid: string) => (e: React.PointerEvent) => {
    /* answering chips: gesture still tracks so a swipe springs
       back (commitPrune fence) instead of landing as a pick;
       tap still picks */
    if (pinnedRef.current) return;
    if (!e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
    /* a swipe begun during the fly-out is still a swipe, never
       a pick when its click lands */
    if (chipFlying.current) { suppressChipClick.current = true; return; }
    suppressChipClick.current = false;
    chipGesture.current = {
      id: tid, pointerId: e.pointerId, x0: e.clientX, y0: e.clientY,
      axis: "pending", samples: [{ t: e.timeStamp, x: e.clientX }],
    };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
    /* TAKE IT BACK hold (wave 113): stationary hold on a
       surviving chip restores the pruned one — PIN_HOLD_MS /
       PIN_MOVE_PX are the pin gesture's own constants, and
       movement cancels at 8px, before the 12px axis lock, so
       swipe-prune and sheet scroll/dismiss always win first. */
    window.clearTimeout(takeBackTimer.current);
    if (lastPruneRef.current?.from === selectedRef.current &&
        !quoteAnswering()) {
      takeBackTimer.current = window.setTimeout(() => {
        if (takeBackPrune(false)) {
          suppressChipClick.current = true;
          chipGesture.current = null;
          setChipDrag(null);
        }
      }, PIN_HOLD_MS);
    }
  };
  const onChipMove = (e: React.PointerEvent) => {
    const g = chipGesture.current;
    if (!g || g.pointerId !== e.pointerId) return;
    /* sample before the axis lock (wave 127): pending samples
       exist when axis locks x, and a hold-then-flick ages the
       down-seed out of the window so only the flick reads */
    g.samples.push({ t: e.timeStamp, x: e.clientX });
    while (g.samples.length &&
        g.samples[0].t < e.timeStamp - RELEASE_WINDOW_MS)
      g.samples.shift();
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    if (Math.hypot(dx, dy) >= PIN_MOVE_PX)
      window.clearTimeout(takeBackTimer.current);
    if (g.axis === "pending" &&
        Math.max(Math.abs(dx), Math.abs(dy)) >= PRUNE_AXIS_PX) {
      /* axis lock inside the first 12px: vertical-first belongs
         to sheet scroll/dismiss, never to prune */
      g.axis = Math.abs(dy) > Math.abs(dx) ? "y" : "x";
      if (g.axis === "y") { setChipDrag(null); return; }
    }
    if (g.axis !== "x") return;
    setChipDrag({ id: g.id, dx, phase: "drag" });
  };
  const onChipUp = (e: React.PointerEvent) => {
    window.clearTimeout(takeBackTimer.current);
    const g = chipGesture.current;
    if (!g || g.pointerId !== e.pointerId) return;
    chipGesture.current = null;
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    if (Math.max(Math.abs(dx), Math.abs(dy)) >= 8)
      suppressChipClick.current = true;
    const vx = chipVx(g.samples, e.timeStamp, e.clientX);
    const commit = g.axis === "x" &&
      (Math.abs(dx) >= PRUNE_COMMIT_PX ||
        (Math.abs(dx) >= PRUNE_FLICK_PX && Math.abs(vx) >= PRUNE_FLICK_V));
    if (!commit || !commitPrune(g.id, dx >= 0 ? 1 : -1, false, dx))
      setChipDrag(null); /* springs back unpruned (incl. last chip) */
  };
  const onChipCancel = (e: React.PointerEvent) => {
    window.clearTimeout(takeBackTimer.current);
    const g = chipGesture.current;
    if (!g || g.pointerId !== e.pointerId) return;
    chipGesture.current = null;
    suppressChipClick.current = true;
    setChipDrag(null);
  };

  /* union, not hover || selected — see the canvas focusKeep note:
     a bystander sliding under a still cursor during descent must
     not saturate-dim the selected pill */
  /* CONDITION ON A PREFIX: candidate set for pill fill/dim;
     null at rest so the calm hero renders byte-identical */
  const prefixSet = useMemo(
    () => prefix ? new Set(prefixMatches(prefix)) : null, [prefix]);
  const dimNodes = useMemo(() => {
    const ids = [hover, selected].filter((id): id is string => !!id);
    if (!ids.length) return null;
    const keep = new Set(ids);
    for (const [a, b] of LINKS) {
      if (ids.includes(a)) keep.add(b);
      if (ids.includes(b)) keep.add(a);
    }
    return keep;
  }, [hover, selected]);

  const sel = selected ? byId[selected] : exitId ? byId[exitId] : null;
  const selIdx = sel ? THREAD_ORDER.indexOf(sel.id) : -1;
  /* FOOTING STACK: hover/focus speaks first, the open city
     holds footing after; nobody addressed = registered. */
  const footNode = hover ? byId[hover] : sel;
  const foot = footNode ? footingOf(footNode) : null;
  const footShear = !footNode ? 0
    : foot === "author" ? FOOT_SHEAR * (0.45 + authorShare(footNode))
    : FOOT_SHEAR;
  /* TOP-K chips: the learned prediction for the open entry,
     replacing the prev/next footer buttons (net chrome deletion).
     Title + rank bar only — rank is honest, decimals are not. */
  /* THE EDIT live proposal for the open entry, if any */
  const editLive = sel && proposalId === sel.id && sel.edit &&
    !editDecided.has(sel.id) && !pinnedId && !compareId ? sel.edit : null;
  const editLean: "plain" | "dense" = editTaste > 0.05 ? "dense" : "plain";
  const decideEdit = (use: boolean) => {
    if (!sel || !editLive) return;
    const id = sel.id;
    setEditDecided((m) => new Map(m).set(id, use ? editLean : "keep"));
    setEditTaste((t) => clamp(
      t + (editLean === "dense" ? 1 : -1) * (use ? 1 : -1) * EDIT_TASTE_STEP,
      -1, 1));
    if (use) editedRef.current = new Set(editedRef.current).add(id);
    setProposalId(null);
  };
  const repairStage = repair && sel && repair.id === sel.id ? repair.stage : 0;
  /* HUH? IS A KEY (wave 109): the repair grammar spoken.
     cur/candidate computed exactly as the panel body below;
     stage 0 reads the title back only after a resolve
     (repair marker present), never on first opening. The
     span carries no role=status: it sits inside the
     aria-live aside, and a nested live region can announce
     twice — the outer region announces this text mutation. */
  const repairEd = sel?.edit;
  const repairDecided = sel ? editDecided.get(sel.id) : undefined;
  const repairCur = repairEd
    ? repairDecided === "plain" || repairDecided === "dense"
      ? repairEd[repairDecided] : repairEd.from
    : "";
  const repairLive = !sel ? ""
    : repairStage === 1 ? `${sel.title}?`
    : repairStage === 2 ? repairCur
    : repairStage === 3
      ? repairEd ? (repairCur === repairEd.plain ? repairEd.from : repairEd.plain) : ""
    : repair?.id === sel.id ? sel.title : "";
  /* THE ANSWERING TURN (wave 51): a live quote from the open
     panel with >= 2 hits replaces the prediction with the
     answering cities (shared-token count = flexGrow); Index
     quotes, pin/compare, and a live EDIT proposal keep their
     own footers. Collapse restores TOP-K exactly — same
     derivation, untouched learn state. */
  const quoteMode = !!sel && selected === sel.id &&
    !!quoteSrc?.panel && quoteSrc.id === sel.id &&
    quoteHits.size >= 2 && !pinnedId && !compareId && !editLive;
  const answering = quoteMode && sel
    ? answeringTargets(sel.id, quoteHits) : null;
  /* THIRD VOICE (wave 77): while a compare is live, the
     footer is the mediator alone when the data has one
     (mediatorOf in data.ts) — chrome shrinks 3 chips -> 1,
     tap swaps it in through the existing completeCompare
     click path (swap trains learnStep like any committed
     pick; the displaced side is not untrained). Below the
     gate, mediator is null and the candidate footer is
     byte-identical to before. */
  const mediator = sel && compareId && pinnedId === sel.id
    ? mediatorOf(sel.id, compareId) : null;
  const chipTargets = answering
    ? answering.map((a) => a.id)
    : mediator ? [mediator]
    : sel
      ? predictTargets(sel.id, learnState)
          .filter((tid) => !pruned.has(`${sel.id}>${tid}`))
      : [];
  const chipShare = answering
    ? answering.map((a) => a.n)
    : mediator ? [1]
    : sel ? chipShares(sel.id, chipTargets, learnState) : [];

  const railItems = [
    { id: "overview", num: "00", label: "Overview", count: "" },
    ...ZONES.map((z) => ({ id: z.id as string, num: z.num, label: z.label, count: z.count })),
  ];

  return (
    <section
      ref={secRef}
      className={`mapsec globesec${mounted ? " mounted" : ""}${selected ? " panel-open" : ""}${menuOpen ? " menu-open" : ""}`}
      id="map"
      aria-label="Globe of Berat Ercevik's papers, roles, and projects — drag to rotate"
      onFocus={() => { focusWithin.current = true; }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) focusWithin.current = false; }}
    >
      {/* ELIDE: grounded Index entries collapse (server-rendered
          Index, so the session state travels as generated CSS;
          screen-only, hover/focus-within repair, print whole). */}
      {grounded.size > 0 && (
        <style>{[...grounded].map((id) =>
          `@media screen{#idx-${id} h3{opacity:.85}` +
          `#idx-${id} h3::after{content:" …";color:var(--muted);font-weight:400}` +
          `#idx-${id}:not(:hover):not(:focus-within) .idx-main>p,` +
          `#idx-${id}:not(:hover):not(:focus-within) .idx-tags,` +
          `#idx-${id}:not(:hover):not(:focus-within) .idx-fig,` +
          `#idx-${id}:not(:hover):not(:focus-within) .idx-skills{display:none}}`,
        ).join("")}</style>
      )}
      {/* Chrome first in the DOM: tab order is DOM order, and the
          nav sits at the top of the screen — after the globe view
          it was the 18th tab stop, behind all 14 nodes. Absolute
          + z-indexed, so stacking is unchanged (regression #20). */}
      {/* ---------- chrome ---------- */}
      <header className="map-nav">
        <GlassCard live tint={0.4} blur={18} optics={{ borderAlpha: 0.1, outlineAlpha: 0.04, refraction: 1.35 }} className="navshell">
          <nav aria-label="Globe">
            <button type="button" className="brand" aria-label="Berat Ercevik — overview" onClick={() => goZone("overview")}>
              <span className="brand-dot" aria-hidden="true" />
            </button>
            <div className="links">
              {ZONES.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  className={railOn === z.id ? "active" : ""}
                  aria-current={railOn === z.id ? "true" : undefined}
                  onClick={() => goZone(z.id)}
                >
                  {z.label}
                </button>
              ))}
              <a href="#index" className="nav-index">Index ↓</a>
              {/* Reel 26 page transition: the one door to the classic
                  root; plain <a> = document navigation, so the
                  cross-document view transition in globals.css fires
                  (fluid drains, name morphs). Exactly once per nav
                  surface, same quiet register as Index. */}
              <a href="/" className="nav-index nav-classic">Classic</a>
              <CalmButton asChild size="md" tint={0.42} className="nav-resume">
                <a href={RESUME_HREF} target="_blank" rel="noreferrer" aria-label="Resume, opens in new tab">Resume</a>
              </CalmButton>
            </div>
            {/* pale glass like the Resume beside it — the solid ink
                disc was the one heavy black object in the chrome */}
            <CalmButton
              size="sm" tint={0.42}
              id="map-menu-btn"
              className="menu-btn text-[#eef8ff]"
              aria-expanded={menuOpen}
              aria-controls="map-menu"
              aria-label="Toggle navigation menu"
              onClick={() => {
                /* the menu is a fence, not a layer over a live prefix */
                if (!menuOpen) setPrefixBoth("");
                setMenuOpen(!menuOpen);
              }}
            >
              {menuOpen ? "✕" : "☰"}
            </CalmButton>
          </nav>
        </GlassCard>
        {menuOpen && (
          <GlassCard live tint={0.5} blur={20} optics={{ borderAlpha: 0.1, outlineAlpha: 0.04, refraction: 1.35 }} className="m-menu" id="map-menu">
            {/* the phone menu is the Index contents in miniature: same
                numbered rows, dotted leaders and entry counts as the
                cover plate below, active zone marked — not a plain
                list floating in a tall empty sheet */}
            {railItems.map((r) => (
              <button
                key={r.id}
                type="button"
                className={railOn === r.id ? "on" : ""}
                aria-current={railOn === r.id ? "true" : undefined}
                onClick={() => goZone(r.id)}
              >
                <span className="m-label">{r.label}</span>
              </button>
            ))}
            <a href="#index" onClick={() => setMenuOpen(false)}>
              <span className="m-label">Index</span>
            </a>
            <a href="/">
              <span className="m-label">Classic</span>
            </a>
            <div className="m-links">
              {/* Clear glass like every other button (calm chrome):
                  these three were the last flat-filled pills in the
                  page — a solid slate wash that read as milky slabs
                  against the menu glass at 390/768 while Resume,
                  panel and Index actions all refract. Tint .68 (the
                  calm cap), not panel .56: the sheet sits over the
                  hero stats/cities and at .56 "+40% 4.0" ghosted
                  legibly inside the LinkedIn button at 768. */}
              <CalmButton asChild size="md" tint={0.68}><a href={GITHUB_HREF} target="_blank" rel="noreferrer" aria-label="GitHub, opens in new tab" onClick={() => setMenuOpen(false)}>GitHub <span aria-hidden="true">↗</span></a></CalmButton>
              <CalmButton asChild size="md" tint={0.68}><a href={LINKEDIN_HREF} target="_blank" rel="noreferrer" aria-label="LinkedIn, opens in new tab" onClick={() => setMenuOpen(false)}>LinkedIn <span aria-hidden="true">↗</span></a></CalmButton>
              <CalmButton asChild size="md" tint={0.68}><a href={EMAIL_HREF} onClick={() => setMenuOpen(false)}>Email <span aria-hidden="true">↗</span></a></CalmButton>
            </div>
          </GlassCard>
        )}
      </header>

      <div
        ref={viewRef}
        className={`map-view${dragging ? " dragging" : ""}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={cancelPointer}
        onPointerEnter={() => { hoverGlobe.current = true; }}
        onPointerLeave={() => { hoverGlobe.current = false; ferro.current.target = 0; par.current.tx = 0; par.current.ty = 0; lastInteract.current = performance.now(); kick(); }}
      >
        <div className="globe-layer">
        <canvas ref={fluidCanvasRef} className="fluid-canvas" aria-hidden="true" />
        <canvas ref={canvasRef} className="globe-canvas" aria-hidden="true" />

        {THREAD_ORDER.map((id) => byId[id]).map((n) => (
          <button
            key={n.id}
            ref={(el) => { if (el) labelRefs.current.set(n.id, el); }}
            type="button"
            data-node={n.id}
            style={{ "--ink-w": inkW(n.id) } as React.CSSProperties}
            className={`globe-node tier${n.tier}${n.plate ? " plate" : ""}${grounded.has(n.id) ? " grounded" : ""}${selected === n.id ? " sel" : ""}${pinHoldId === n.id ? " pinning" : ""}${pinnedId === n.id ? " pinned" : ""}${pinnedId === n.id && compareId ? " comparing" : ""}${dimNodes && !dimNodes.has(n.id) ? (selected ? " dim" : " dim-soft") : prefixSet && !prefixSet.has(n.id) ? " dim-soft" : ""}${prefixSet?.has(n.id) ? " prefix-hit" : ""}${insertion?.includes(n.id) ? " insertion" : insertion ? " insertion-dim" : ""}${quoteHits.has(n.id) ? " quote-hit" : ""}`}
            aria-label={`${n.title} — ${n.kind}, ${n.when}${selected === n.id ? ". Activate again to hear it again" : ""}${quoteHits.has(n.id) ? `. Shares the word ${quoteHits.get(n.id)?.token} with the quoted text` : ""}`}
            aria-pressed={selected === n.id}
            aria-keyshortcuts={selected === n.id ? "?" : undefined}
            onClick={(e) => {
              /* drag release, not a tap (mistake #36); keyboard
                 clicks (detail 0) are never suppressed */
              if (e.detail > 0 && suppressPillClick.current) {
                suppressPillClick.current = false;
                return;
              }
              interacted.current = true;
              /* pinned: a second distinct city completes the
                 compare; tapping the bead city unpins */
              if (pinnedRef.current === n.id) { clearPin(); return; }
              if (pinnedRef.current && completeCompare(n.id)) return;
              /* SAY IT AGAIN: the open city, activated again,
                 repairs its turn instead of re-descending */
              if (selectedRef.current === n.id) { advanceRepair(n.id); return; }
              const r = e.currentTarget.getBoundingClientRect();
              select(n.id, true, 0, { x: r.left, y: r.top, w: r.width, h: r.height });
            }}
            onContextMenu={(e) => e.preventDefault()}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" && !selectedRef.current) {
                e.preventDefault();
                if (!e.repeat) {
                  erase.current.id = n.id;
                  erase.current.target = 1;
                  erase.current.pointerId = -2;
                  kick();
                }
                return;
              }
              if (e.key !== "ArrowUp" || selectedRef.current) return;
              e.preventDefault();
              /* PALM MUTE keyboard parity: ArrowUp on the ringing
                 pill damps instead of re-plucking; repeats of the
                 same hold stay swallowed until keyup. */
              if (palmMutedKey.current === n.id) return;
              if (ringingRef.current?.id === n.id &&
                  performance.now() < ringingRef.current.until) {
                palmMutedKey.current = n.id;
                mutePluck();
                return;
              }
              const cs = cityScreen.current.get(n.id);
              if (!cs) return;
              if (!pluck.current || pluck.current.id !== n.id) {
                const { cx, cy } = geom();
                let ux = cs.x - cx, uy = cs.y - cy;
                const ul = Math.hypot(ux, uy);
                if (ul < 24) { ux = 0; uy = -1; } else { ux /= ul; uy /= ul; }
                pluck.current = {
                  id: n.id, pointerId: -1, downX: 0, downY: 0,
                  ax: cs.x, ay: cs.y, ux, uy, engaged: true,
                  engagedAt: performance.now(), stretch: 0, key: true,
                };
              }
              pluck.current.stretch = clamp(
                pluck.current.stretch + 14, 0, PLUCK_MAX_PX);
              kick();
            }}
            onKeyUp={(e) => {
              if (e.key === "ArrowUp" &&
                  palmMutedKey.current === n.id)
                palmMutedKey.current = null;
              if (e.key === "ArrowUp" && pluck.current?.key &&
                  pluck.current.id === n.id) firePluck();
              if (e.key === "ArrowDown" &&
                  erase.current.pointerId === -2 &&
                  erase.current.id === n.id) {
                erase.current.target = 0;
                kick();
              }
            }}
            onPointerEnter={() => { setHover(n.id); burst(n.id); kick(); }}
            onPointerLeave={() => setHover(null)}
            onFocus={(e) => {
              /* keyboard focus only: click-focus must not double
                 the pointer field (:focus-visible fence) */
              if (e.currentTarget.matches(":focus-visible")) {
                focusMagRef.current = n.id;
                kick();
              }
              setHover(n.id);
              interacted.current = true;
              lastInteract.current = performance.now();
              /* no flight while landed or on a focus restore: the
                 globe stays with the open panel / the ascent */
              /* pointer down on the pill = tap or drag start: the
                 descent (tap) or the finger (drag) owns the globe,
                 a focus flight would fight both (mistake #36) */
              if (suppressFocusFly.current || selectedRef.current ||
                  pointers.current.size > 0) return;
              flyTo(-n.lon * D2R, clamp(n.lat * D2R, -1.15, 1.15),
                Math.max(rot.current.zoom, 1.05), reduced.current ? 0 : 700);
            }}
            onBlur={() => {
              setHover(null);
              /* zero the target on blur or the last focus field
                 strands — draw only writes while the ref is set */
              if (focusMagRef.current === n.id) {
                focusMagRef.current = null;
                ferro.current.target = 0;
              }
            }}
          >
            <span className="gn-title">{prefixSet?.has(n.id) ? prefixTitle(n.title, prefix) : n.title}{repair?.id === n.id && repair.stage > 0 && <span className="repair-q" aria-hidden="true">?</span>}</span>
            {nowLive(n, present) && <span className="gn-now">NOW</span>}
            {(pinHoldId === n.id || pinnedId === n.id) && (
              <span key={pinEpoch} className="pin-bead" aria-hidden="true" />
            )}
          </button>
        ))}
        </div>

        {/* Name as a backdrop plane behind the planet (2026-12-14:
            "don't put my name right on top of the globe... put it
            above the globe or in the background, kind of a spacey
            theme"). The sphere occludes its middle, so the type
            sits in deep space behind the world and parallax sells
            the depth. */}
        <h1 className="globe-name" aria-label="Berat Ercevik">
          {(["animator", "author", "principal"] as const).map((v) => (
            <span key={v} aria-hidden="true" data-foot={v}
              className={`foot-ghost foot-${v}`}
              style={{
                opacity: foot && v !== foot ? (v === "principal" ? 0.5 : 0.34) : 0,
                transform: `translate(calc(${FOOT_VEC[v][0] * footShear}px * var(--foot-scale,1)),calc(${FOOT_VEC[v][1] * footShear}px * var(--foot-scale,1)))`,
              }}>
              BERAT <span className="cy">ERCEVIK</span>
            </span>
          ))}
          BERAT <span className="cy">ERCEVIK</span>
        </h1>

        <div className="hero-corner hero-roleblock">
          <p className="role">Software engineer &amp; <b>LLM researcher</b></p>
        </div>

      </div>
      <div className="map-vignette" aria-hidden="true" />



      {/* ---------- detail panel ---------- */}
      {ghost && (
        <div
          key={ghost.key}
          ref={ghostRef}
          className="pill-ghost"
          aria-hidden="true"
          style={{
            left: ghost.from.x, top: ghost.from.y,
            width: ghost.from.w, height: ghost.from.h,
            "--ink-w": ghost.inkW,
            "--face": ghost.face,
            "--shadow-a": (0.42 * ghost.face / 0.86).toFixed(3),
          } as React.CSSProperties}
        >
          <span className="pg-title">{ghost.title}</span>
        </div>
      )}
      <aside
        ref={panelRef}
        className={`map-panel${selected ? " open" : ""}${panelMore ? " has-more" : ""}`}
        aria-live="polite"
        aria-hidden={!selected}
        onPointerDown={onSheetDown}
        onPointerMove={onSheetMove}
        onPointerUp={onSheetUp}
        onPointerCancel={onSheetCancel}
      >
        {sel && (
          <GlassCard live tint={0.56} blur={22} optics={{ borderAlpha: 0.1, outlineAlpha: 0.04, refraction: 1.35 }} className="panel-card">
            <span className="repair-live">{repairLive}</span>
            <span className="repair-live">{restored ? `${restored} restored` : ""}</span>
            <AnnealFringe anneal={anneal} />
            <div className="bend-fringe" aria-hidden="true" />
            <div className="sheet-grab" aria-hidden="true"><i /></div>
            <button type="button" ref={closeBtnRef} className="pclose" aria-label="Close panel" onClick={(e) => {
              const closingId = selectedRef.current;
              select(null);
              /* detail 0 = keyboard activation; a mouse close
                 leaves focus where the pointer put it */
              if (e.detail === 0) restorePillFocus(closingId);
            }}>✕</button>
            <CopyLinkButton key={sel.id} id={sel.id} />
            {/* inner scroller, not the glass host: the liquid-glass
                canvas bleeds ~11px past the card on every side, and
                as a scroll container the host counted that bleed as
                content — every fit entry scrolled 11px down and 9px
                sideways, and the near-fit grow chased the phantom */}
            <div className="panel-scroll" onScroll={onPanelScroll}>
            <div key={compareId ? `${sel.id}+${compareId}` : sel.id}
              className={`panel-body${panelDir === 1 ? " dir-next" : panelDir === -1 ? " dir-prev" : " dir-land"}${repairStage ? ` repair-${repairStage}` : ""}`}>
            {compareId && pinnedId === sel.id ? (
              /* split panel: two columns, only fields both entries
                 have, differing azure / shared ice (wave 7) */
              <div className="pcmp"
                aria-label={`${sel.title} and ${byId[compareId].title}`}>
                <div className="pcmp-head">
                  <span><h2 style={{ "--ink-w": inkW(sel.id) } as React.CSSProperties}>{sel.title}</h2></span>
                  <span><h2 style={{ "--ink-w": inkW(compareId) } as React.CSSProperties}>{byId[compareId].title}</h2></span>
                </div>
                {compareRows(sel, byId[compareId]).map((r, i) => (
                  <div key={i} className={`pcmp-row ${r.same ? "same" : "diff"}`}>
                    <span>{r.a}</span>
                    <span>{r.b}</span>
                  </div>
                ))}
              </div>
            ) : (<>
            {/* Kicker is two deliberate rows, not a wrapped line:
                idx · kind beside COPY LINK/close, then the when
                segments full-width under it. The one-line kicker
                was sized to fit (10.5px/.05em, longest 294px in a
                348px row) until the copy-link reserve (#100)
                cut the row to 216px — 10 of 14 kickers wrapped,
                every second line opening on a stranded separator
                ("01.2 · PAPER" / "· arXiv · FEBRUARY 2026" at
                1440). Segments stay whole (#38/#89): the first
                when segment carries no separator, later ones
                keep theirs inside the seg span. */}
            <div className={`pk${panelElided ? " elided" : ""}`}>
              <span className="pk-top">
                <span className="seg">{sel.kind}</span>
              </span>
              <span className="pk-when">
                {sel.when.split(" · ").map((seg, i) =>
                  i === 0 ? (
                    <span key={seg} className="seg"><CaseKeep text={seg} /></span>
                  ) : (
                    <span key={seg}> <span className="seg">· <CaseKeep text={seg} /></span></span>
                  ),
                )}
              </span>
              {/* THE PANEL SAYS THE JOB (wave 86): the panel
                  kicker said idx/kind/when but never the role
                  (work meta[0]) or the measured result
                  (RESULT_META meta[1]) — both lived only in
                  compare/Index. Third row, same pk-when grammar
                  (elides with the when row on revisit), data.ts
                  verbatim, meta HTML as the Index renders it.
                  9 of 14 panels gain the row; the rest already
                  say it in body/authors/tags. */}
              {sel.zone === "work" ? (
                <span className="pk-when">
                  <span className="seg">{sel.meta[0]}</span>
                </span>
              ) : RESULT_META.has(sel.id) ? (
                <span className="pk-when">
                  <span className="seg"
                    dangerouslySetInnerHTML={{ __html: sel.meta[1] }} />
                </span>
              ) : null}
            </div>
            <h2 style={{ "--ink-w": inkW(sel.id) } as React.CSSProperties}>{sel.title}{repairStage > 0 && <span className="repair-q" aria-hidden="true">?</span>}</h2>
            {sel.authors && (
              <p className="pauthors" dangerouslySetInnerHTML={{ __html: sel.authors }} />
            )}
            <ul className="pb">
              {sel.body.map((b, i) => {
                const ed = sel.edit;
                const decided = editDecided.get(sel.id);
                if (!ed || i !== ed.bullet || !b.includes(ed.from))
                  return <li key={i} dangerouslySetInnerHTML={{ __html: b }} />;
                const cur = decided === "plain" || decided === "dense" ? ed[decided] : ed.from;
                const [pre, post] = b.split(cur);
                if (repairStage === 2)
                  return (
                    <li key={i} className="repair-li">
                      <span dangerouslySetInnerHTML={{ __html: pre }} />
                      <span className="repair-src">{cur}</span>
                      <span dangerouslySetInnerHTML={{ __html: post }} />
                    </li>
                  );
                if (repairStage === 3)
                  return (
                    <li key={i} className="repair-li">
                      <span dangerouslySetInnerHTML={{ __html: pre }} />
                      <span className="repair-cand">{cur === ed.plain ? ed.from : ed.plain}</span>
                      <span dangerouslySetInnerHTML={{ __html: post }} />
                    </li>
                  );
                if (editLive)
                  return (
                    <li key={i}>
                      <span dangerouslySetInnerHTML={{ __html: pre }} />
                      <s className="edit-from">{ed.from}</s>{" "}
                      <ins className="edit-to edit-frosted" aria-hidden="true">{ed[editLean]}</ins>
                      <span dangerouslySetInnerHTML={{ __html: post }} />
                    </li>
                  );
                if (decided === "plain" || decided === "dense")
                  return (
                    <li key={i}>
                      <span dangerouslySetInnerHTML={{ __html: pre }} />
                      {ed[decided]}
                      <span dangerouslySetInnerHTML={{ __html: post }} />
                    </li>
                  );
                return <li key={i} dangerouslySetInnerHTML={{ __html: b }} />;
              })}
            </ul>
            {/* Contact's tags name the GitHub/LinkedIn the footer
                buttons open — dead tags duplicating live controls.
                The Index entry dropped them for the same reason;
                the panel kept them (finale dedupe, second surface). */}
            {sel.id !== "contact" && (
              <div className="ptags tagreg">
                {sel.tags.map((t) => {
                  const r = tagRegister(t);
                  return (
                    <span key={t} className={tagClass(r.count)} style={{ fontSize: r.fontSize }}>
                      {t}
                    </span>
                  );
                })}
              </div>
            )}
            </>)}
            </div>
            {/* sticky footer: the entry's actions first, then where it
                sits (globe coordinates + place in the 14-entry Index,
                dots grouped by zone), then the prediction chips — one
                pinned unit. The actions live IN the footer, not above
                it: on the phone sheet long entries overflow the card
                and the Paper/BibTeX row sat hidden behind the sticky
                footer, clipped at the viewport's bottom edge. */}
            <div className={`pfoot${pinnedId ? " pfoot-compare" : ""}`}>
            {(sel.link || sel.bib) && (
              <div className={`plinks${sel.id === "contact" ? " plinks-contact" : ""}`}>
                {sel.link && (
                  <CalmButton asChild size="lg" tint={0.42} className="font-semibold">
                    <a href={sel.link.href} target={sel.link.href.startsWith("mailto") ? undefined : "_blank"} rel="noreferrer" aria-label={sel.link.href.startsWith("mailto") ? undefined : `${sel.link.label} on ${new URL(sel.link.href).hostname.replace(/^www\./, "")}, opens in new tab`}>
                      {sel.link.label}
                    </a>
                  </CalmButton>
                )}
                {sel.bib && <BibButton bib={sel.bib} />}
                {sel.id === "contact" && (
                  <>
                    {/* no Resume here: it lives once, in the nav
                        above the panel (calm chrome #19) */}
                    <CalmButton asChild size="md" tint={0.42}>
                      <a href={GITHUB_HREF} target="_blank" rel="noreferrer" aria-label="GitHub, opens in new tab">GitHub</a>
                    </CalmButton>
                    <CalmButton asChild size="md" tint={0.42}>
                      <a href={LINKEDIN_HREF} target="_blank" rel="noreferrer" aria-label="LinkedIn, opens in new tab">LinkedIn</a>
                    </CalmButton>
                  </>
                )}
              </div>
            )}
            <div className="pchips">
              {editLive ? (
                <FrostEdit from={editLive.from} text={editLive[editLean]}
                  onAccept={() => decideEdit(true)}
                  onKeep={() => decideEdit(false)} />
              ) : chipTargets.map((tid, i) => {
                const n = byId[tid];
                return (
                  <button
                    /* mediator keeps a stable key so the same
                       button node (and keyboard focus) survives
                       a swap instead of dropping to <body> */
                    key={mediator ? "mediator" : tid}
                    type="button"
                    className="pchip"
                    title={n.title}
                    aria-label={quoteMode
                      ? `Open ${n.title}. Shares the word ${quoteHits.get(tid)?.token} with the quoted text.`
                      : mediator && compareId
                        ? `Compare ${sel.title} with ${n.title} instead of ${byId[compareId].title}`
                        : pinnedId
                          ? `Compare ${byId[pinnedId].title} with ${n.title}`
                          : `Open ${n.title}. Swipe sideways or press Delete to prune this prediction.${lastPrune && lastPrune.from === sel.id ? ` Press U or hold to restore ${byId[lastPrune.to].title}.` : ""}`}
                    /* FOOTER KEEPS ITS MASS (wave 115): the chip is a
                       morph origin (click spawns the ghost from this
                       rect) but printed flat 600 while pill/ghost/h2
                       print inkW — 21/40 rest slots re-inked mid-
                       flight, @GrokSet +200. Title takes the same
                       --ink-w; action buttons stay flat (not titles). */
                    style={{
                      "--ink-w": inkW(tid),
                      flexGrow: chipShare[i] ?? 1,
                      ...(chipDrag?.id === tid ? {
                        transform: `translateX(${chipDrag.dx}px)`,
                        opacity: chipDrag.phase === "fly" ? 0 : 1,
                        transition: chipDrag.phase === "fly"
                          ? "transform .19s ease-in, opacity .19s ease-in"
                          : "none",
                      } : null),
                    } as React.CSSProperties}
                    onPointerDown={onChipDown(tid)}
                    onPointerMove={onChipMove}
                    onPointerUp={onChipUp}
                    onPointerCancel={onChipCancel}
                    onFocus={holdPin}
                    onPointerEnter={holdPin}
                    onBlur={holdPin}
                    onPointerLeave={holdPin}
                    onKeyDown={(e) => {
                      if (pinnedRef.current || quoteAnswering()) return;
                      if (e.key === "Delete" || e.key === "Backspace") {
                        e.preventDefault();
                        commitPrune(tid, 1, true);
                      }
                    }}
                    onClick={(e) => {
                      /* a swipe/short drag is not a pick */
                      if (suppressChipClick.current) {
                        suppressChipClick.current = false;
                        return;
                      }
                      /* pinned: the chip is a compare candidate */
                      if (pinnedRef.current && completeCompare(tid)) return;
                      chipFocus.current = true;
                      /* the chip travels into the panel header,
                         same continuity ghost as a pill open */
                      if (window.innerWidth > 760) {
                        const r = e.currentTarget.getBoundingClientRect();
                        spawnGhost(tid,
                          { x: r.left, y: r.top, w: r.width, h: r.height },
                          panelHeadRect());
                      }
                      select(tid, true, THREAD_ORDER.indexOf(tid) >= selIdx ? 1 : -1);
                    }}
                  >
                    <span className="pchip-title">{n.title}</span>
                    <span className="pchip-bar" aria-hidden="true"
                      style={{ "--bar-w": (chipShare[i] ?? 1) /
                        Math.max(...chipShare, 1e-9) } as React.CSSProperties}><i /></span>
                  </button>
                );
              })}
            </div>
            </div>
          </div>
          </GlassCard>
        )}
      </aside>
    </section>
  );
}
