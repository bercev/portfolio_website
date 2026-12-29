# Design system — /experimental

The contract for the globe + Index page, codified 2026-12-19 (reel 23,
Refero's DESIGN.md pattern: tokens an agent can copy instead of
re-deriving the system from screenshots). Every value below is read
from the code — `app/experimental/experimental.css` (`:root` tokens),
`MapPage.tsx` / `Experimental.tsx` / `CalmButton.tsx` (glass props).
If a value here and the code disagree, the code wins and this file
gets fixed in the same commit.

Reference-board discipline (Cosmos pattern, no account): the niche is
**midnight / azure / ice, dither, cartography** — spacey chart plates,
mono coordinates, dotted leaders, ASCII figures. New references get
judged against that niche, not against generic portfolio trends.

## Palette

One loud color. Darkest anchors the field, lightest fades out softly,
grain over everything so the gradient never bands.

| Token | Value | Role |
|---|---|---|
| `--loud` | `#1d6bc6` | azure — the one loud color: surname, @GrokSet plate/city, NOW badge, selected point, model voice |
| `--loud-hi` | `#6ba7ff` | azure at text/outline contrast on midnight: highlights, model highlights, focus ring |
| `--loud-deep` | `#124d96` | deep azure shade: gradient feet, plate depth |
| `--bg` | `#10152b` | midnight anchor: field edges/bottom, `theme-color`, `color-scheme: dark` |
| `--bg2` | `#182344` | raised midnight: glass tint base (`--glass-tint`) |
| ice | `#cbeafb` | soft light that fades out: halo, human voice, hairlines at low alpha |
| `--ink` | `#eef8ff` | primary text, human-voice solid |
| `--body` | `#c9d4ee` | body text |
| `--muted` | `#9aa7cf` | secondary text |
| `--dim` | `#8492bd` | tertiary / coordinates |
| `--accent` | `#a6bff2` | small-text structure (kickers, numerals) |
| `--structure` | `#8f9cc4` | hairlines, figures |
| `--structure-deep` | `#46609c` | structure fills |
| `--line` | `rgba(203,234,251,.16)` | hairline |
| `--line2` | `rgba(203,234,251,.36)` | strong hairline / pill border |
| `--card` | `rgba(25,36,64,.94)` | card face |
| `--card-hi` | `#1e2c52` | raised card face |

Rules:

- Saturated colors live in the blue band only (hue 185–248°,
  regression check #1). **Out:** violet/purple, red, pink,
  tangerine/lime, gold, cyan identity, green, yellow.
- Computed/interpolated canvas colors must be blue-leaning
  (green channel > red) or they read purple.
- Human = ice solid, model = azure solid, everywhere the
  conversation appears (legend, orbit packets, walker, plate
  thread, closing strand, Index gutter braid). Dots flip: midnight on ice, ice on azure.
- Solid arc = real relation; dashed arc = predicted next token
  (dwell-only, max 3, alphas 0.55/0.28/0.16, no labels).
- Text on loud fills is `--loud-ink` (`#ffffff`); loud-plane body
  text holds ≥ 4.5:1 at the brightest gradient stop (check #23).

## Type

- Sans: **Bricolage Grotesque** (`--font-grotesk`, `--sans`).
  Display weight 800, tight tracking (-.015em to -.02em);
  outlined surname tracked +.08/.09em so strokes never collide.
- Mono: system mono stack (`--mono`) for numerals, kickers,
  coordinates, meta. Kickers uppercase, .04–.14em tracking
  (.04 only for the phone Index entry kicker, so kind + date
  fits one line at 360px), 10.5–12.5px.
- **Four-size UI type scale (reel 25, 2026-12-26):**
  `--text-micro` 11px, `--text-ui` 14px, `--text-body` 16px,
  `--text-lead` 21px — UI chrome uses these, no fifth size
  (check #237). Display type below is hierarchy, exempt.
- Scale in use: backdrop name / Index name
  `clamp(64px, 9vw, 124px)` (closing `clamp(52px, 9.4vw, 132px)`);
  panel title 35px/800 (29px phone); role line
  `clamp(22px, 3vw, 30px)`; body 16.5px/1.65 page, 16px/1.62–1.74
  panel; authors 14px; pill title 15.5px/700 (tier-1 17.5px);
  stats numerals 29px/800.
- `text-wrap: balance` on titles and thesis lines.

## Layout & spacing

- Hero is one viewport (`100dvh`): globe dead centre, name as a
  backdrop plane behind the planet, one nav, quiet corner cards,
  one quiet text-link row. Calm hero is the bar.
- **8-point spacing grid (reel 25, 2026-12-26):** `--space-1..8`
  = 4/8/16/24/32/40/48/64px (4px half-step); new UI spacing
  uses tokens, never ad-hoc px (check #237). Geometry-pinned
  surfaces (phone gutter, strand lane) keep measured values.
- Index column `max-width: 1180px`, padding
  `0 var(--space-5) var(--space-6)` (18px sides ≤760px,
  gutter geometry). Prose caps end before the ghost numeral
  gutter (check #17).
- Panel: desktop card `min(410px, 100vw - var(--space-7))`,
  bottom/right `var(--space-4)` (footer never moves on a chip
  walk), inner padding `var(--space-4) var(--space-5)`;
  phone bottom sheet inset
  12px sides / 14px bottom, padding 22px.
- Radius: pills/chips `999px`; panel card 22px; plates 16–18px;
  menu rows 10px. Nothing sharper than 10px on a surface.
- `overflow-x: clip` on body (never `hidden` — it breaks
  `position: sticky`, check #4).

## Glass (Liquid Glass, vendored — props only)

Vendored `components/liquid-glass/` is copy-verbatim, never edited
(hash-manifest, check #5). Tune via props only. Readability comes
from frost blur, not milky tint; rim whiteness stays faint.

| Surface | tint | blur |
|---|---|---|
| Nav shell | 0.40 | 18 |
| Phone menu | 0.50 | 20 |
| Detail panel | 0.68 | 22 |
| Buttons (`CalmButton`) | 0.42 | — |

All surfaces: `optics={{ borderAlpha: 0.1, outlineAlpha: 0.04,
refraction: 1.35 }}`, `--glass-tint: #182344`. Tint never exceeds
0.68 (check #19). Buttons are `CalmButton` on `GlassLayer
swell={false}` — no swell, no press flash; hover/press answer with
scale 1.03 / .97. `GlassBadge` is banned as a tag (check #11);
tags are a typographic register, never chips: frequency derived
from the data (hapax small/muted, repeated terms larger/brighter
with a superscript count, check #136). Clear refracting glass only on unscaled
chrome/panel; inside scaled worlds, tinted faces only. CSS fallback
face is always the midnight face (light-mode visitors never get pale
surfaces under ice text).

## Chrome rules (calm, 2026-12-17)

- Every function reachable **exactly once**. No bottom rail, no
  zoom/FIT dock, no hero pill row — deleted, never restore.
- Resume appears **once** in the hero chrome (the nav). The closing
  Index plate carries its own link row; no duplicated CTA pairs.
- One clear-glass button family; emphasis by size/weight only.
  No solid tinted buttons anywhere, including press states and
  node labels.
- Nav is first in DOM/tab order (check #20).
- Every chrome control clears a 44px hit floor (check #30):
  CalmButton md is 44 tall, panel close keeps its 38px face under
  an invisible extension, panel chips and menu pills min-height 44,
  social/skip links padded to the floor without moving baselines.

## Motion

- Easing discipline: UI transitions `cubic-bezier(.2,.8,.2,1)`;
  sheet entrance/exit `cubic-bezier(.32,.72,0,1)`; camera flights
  in-out cubic, **descent quart-out** (fast dive, long settle);
  ascent in-out. Springs near-critically damped — no bounce slop.
- Phone panel is a bottom sheet: grabber + header drag,
  rubber-band above the resting edge, velocity-aware spring
  settle, flick/drag past threshold dismisses into ascent.
- Panel arrival lean (swarm wave 3, 2026-12-22): a fresh
  globe->panel pill commit leans the page toward the pressed
  city (vendored `gatherPage`, warmed 200ms into the 600ms
  prediction dwell) and lets go with one ripple under the
  ghost/descent. Fenced: panel-walk, deep-link and
  reduced-motion arrivals skip it, `canGather()` guards it,
  its picture is the canvas world only (text chrome skipped, labels never double); any failure is the
  current arrival unchanged. Idle hero pixel-identical.
- Desktop open/close continuity: the clicked pill travels into
  the panel header (ghost), and back to the pill on close; the
  card keeps its own slide/fade. Chip arrivals slide from the
  walked direction (the chip ghosts into the header); direct-
  click text lands staggered after the dive settles.
- Panel keyboard: focus lands on close, Escape returns it to the
  pill; Left/Right walk Index entries, Up/Down scroll the
  entry — arrows never rotate the globe behind the open panel.
- Panel footer is TOP-K chips, not prev/next (swarm wave 2,
  2026-12-22): up to three clear-glass chips = the learned
  prediction for the open entry, title + rank bar (100/55/30)
  only — no percentages, logits, or temperature readout, ever.
  Committed chip/city clicks train session-only relation
  weights (chosen up, unchosen down, clamped, decaying to the
  prior; nothing stored); the third chip is epsilon exploration
  (least-visited real relation). The same scorer ranks the
  dwell prediction arcs. Spin temperature is invisible physics:
  fast dragging flattens arc rank alphas toward equal, release
  re-sharpens; reduced motion pins it (order still learns).
- Query the planet (swarm wave 11, 2026-12-22; deletes SHAKE,
  wave 4, same commit): hold still on open ocean (450ms, <8px,
  >64px from every front pill, panel/menu/pin/compare closed)
  and rotation locks; drag aims a query point (touch lifted
  56px), arcs to every front-hemisphere city carry
  alpha/width by sqrt(p/maxP) over the real softmax (base =
  aggregated incoming CORRECT weight clamped [-0.9, 1.2],
  declared spatial prior -2.3*d/R, temperature 0.85; no
  tier/now/plate term). Release inside samples and opens —
  sampled opens never train (choice trains, sampling does
  not); release outside 1.05R discards. Prune set clears on
  commit. Keyboard Q hold / arrows aim / Q release / Esc.
  Reduced motion: instant fuse, static fan, 60ms flash. No
  hint copy, no readout, no audio. The double-click
  ferrofluid pulse stays deleted (spent wave 4).
- Prune the chips (swarm wave 5, 2026-12-22): swipe a TOP-K chip
  sideways (>=56px, or >=40px flick at >=0.5px/ms; vertical-first
  axis-locks to sheet scroll/dismiss, short drags spring back,
  tap still picks) to tear it off — negative CORRECT delta
  reusing the pick step at equal magnitude, excluded until panel
  close or QUERY commit (sample reopens), weight persists. Survivor
  widths carry softmax share on a label-width basis (45% cap at
  three chips, one fills the footer, last chip unprunable);
  pruned arc withers to the 0.16 alpha floor behind the panel.
  Delete/Backspace prunes a focused chip; no hint/undo chrome.
- Pin, then compare (swarm wave 7, 2026-12-22): press-and-hold a
  city >=500ms stationary (<8px movement; drags cancel) and the
  dwell-grow fills into a solid ice bead (6s window to pick the
  second entry; keyboard P pins the focused/selected city). While
  pinned the TOP-K footer is replaced by compare candidates (same
  chips, prune fenced, azure rim + bead dot); a second distinct
  city/chip tap splits the panel into two columns of only the
  fields both entries have — differing rows azure, shared ice,
  missing rows omitted. Bead tap / Esc / timeout unpins; phone
  splits inside the existing sheet; reduced motion instant.
- Procedural noise (reel 24 #1, 2026-12-22): continents are true
  value-noise fbm (hash lattice on the sphere, seed 24, 4 octaves,
  base freq 1.9, gain 3.4, bias 0.33; land fraction >0.52 = 0.326),
  precomputed per dot at init — no sine-fbm periodicity, no
  per-frame sampling (currents read CURRENT_LAND). Ocean dots carry
  a fine micro-noise term modulating alpha (0.55) and radius (0.35),
  ocean-gated only; noise never introduces a hue. Colophon plate
  samples the identical field. CSS grain unchanged.
- ACES tone mapping (reel 24 #12, 2026-12-23): accumulated
  surface light is the HDR term — linear decode, one exposure
  (0.9), Narkowicz fitted curve via 256-LUT, re-encode. Toe
  deepens night, mids hold, highlights roll off (0.95 -> 0.879,
  1.40 -> 0.957) instead of clipping at the deleted hard cap.
  Authored colour is never tonemapped (per-channel ACES greys
  ice, drags azure hue — measured); palette tokens, DOM chrome
  and OG card unchanged. Tune exposure only.
- Soft directional shadows (reel 24 #5, 2026-12-23): one sun —
  SUN_SHADOW = normalize(-LIGHT_DIR.x, LIGHT_DIR.y) = (0.588,
  0.810) is the only cast-shadow direction (ground, plaza, tower,
  packet, walker). Softness is penumbra widening with distance
  from the caster (tower 3 taps), never shadowBlur. City shadows
  are incident-gated (die at the terminator); dot self-shadow
  thresholds relief below -0.18, combined shade floored at 0.45.
- Subsurface scattering (reel 24 #6, 2026-12-23): the terminator
  is computed, not painted — per-dot thickness sssW (coast and
  shallow ocean scatter, interiors opaque, jittered edge) times
  a rational wrap band peaking at ndl=-0.15, just past the
  terminator, alpha + slight cell swell in existing palette
  colours. The screen-space terminator gradient is demoted
  (stops .09/.32, seats deep night only) until fresnel/fog
  retire it. Human packet translucent (.80), model opaque (.92).
- Sinter the powder (swarm wave 8, 2026-12-22): dither dots are
  loose powder; sustained attention on a city (600ms hover/focus
  dwell panel-closed, or a PIN hold) fuses grains under it into a
  solid disc with midnight grain-boundary hairlines, azure hot
  cooling to ice, sphere-anchored (rotates/occludes), capped at 4
  discs, relaxing back to powder within ~3min. Ferrofluid pool +
  satellite droplets deleted; spikes stay. Drag cancels
  heating; reduced motion: no disc; no Index mark, no copy.
- Backchannel (swarm wave 9, 2026-12-22): energy enters the
  conversation ring only from a person — ELASTIC's
  re-energizing drip deleted for sign-preserving floors
  (human 0.12x, model 0.55x home); ocean double-tap or B
  boosts human +0.18x home (capped), model yields x0.96,
  ice ripple from the tap, human packet brightness tracks
  momentum. Untouched page goes quiet; no copy.
- Descent atmosphere rides `--dive` (0 at home zoom, 1 by 1.16):
  backdrop name ghosts/lifts/parts, vignette closes in.
- Anchor arrival is marked: a targeted zone head rule/numeral go
  azure, a targeted entry (`#idx-*` deep link) gets a gutter tick
  and wakes its ghost numeral like hover; static under reduced
  motion, CanvasText in forced colors, never printed.
- Index entries are five document genres, one per zone, derived
  from the zone (never per-entry): research = journal (ruled
  running head, small-caps authors, justified 600px measure),
  work = timesheet (date stamp, ruled line items), projects =
  spec (numbered clauses), education = transcript (dotted rows),
  contact = address block (narrow, loud rule). Copy/DOM/anchors
  unchanged; no invented furniture (mastheads, grades, DOIs);
  phone drops justification. (Wave 56.)
- Index gutter carries the two-voice strand braid (ice/azure,
  knots at entry borders, double-ring node on cross-linked
  entries); static, aria-hidden, gone <=920px/print/forced-colors.
- Index plates (ghost numeral, zone heads, colophon) rise on a
  CSS view timeline as they enter; prose never animates.
  Reduced motion / unsupported / print get the static plate.
- Wheel over the globe zooms (0.72–1.5) but never traps the page:
  at the zoom floor a downward wheel scrolls to the Index again
  (upward at the ceiling once scrolled); ctrl-wheel pinch always
  zooms; deltaMode is normalised (Firefox lines ≠ px).
- Motion must be visible in a short watch. Reduced motion:
  instant/static equivalents for everything above (no ghost, no
  spring, sheet release resolves instantly, globe static).
- Degraded states are part of the design: no-JS Index, print on
  paper, forced-colors grounded in Canvas/CanvasText (check #24),
  reduced transparency, keyboard path to every node.

## Copy

- Personal, plain, factual. **No pitch copy** — no proof framing,
  no bold claims, no availability lines. Show the work; argue
  nothing.
- No slop narration ("scroll to begin…"), no hint text, no
  redundant eyebrows. Content matches the CV; the CV file itself
  never goes on the site.

## Identity, kept

- Dither-dot globe, ASCII portrait/name figures, cartographic
  plates (meridian chart, coordinates, dotted leaders) are the
  identity — never removed as "slop".
- Name is never curved on the globe; cities spread across the
  whole sphere; signature visuals come from the research
  (the conversation), not generic shader demos.
- Terminal is frozen. Root site is mockup-first; /experimental is
  where iteration happens.

## Process

- Corrections that happen twice become deterministic checks
  (`docs/regression-checks.md`, Lauren Tan setup) — architecture >
  types > lint naming the fix > test > docs, mutation-proven.
- Reference sources (reel 23): Refero for system contracts,
  Mobbin + 60fps for shipped-app patterns/motion, Awwwards for
  transition/easing discipline, Cosmos for color-niche curation.
  Rebuild patterns; never copy assets. Paid tiers/accounts need
  the owner's explicit approval.
