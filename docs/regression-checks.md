# Regression checks — every correction becomes a check

Method (Lauren Tan / poteto, "All Code Is Slop (Except Mine)", pstack
`/correct`): a correction is not fixed by prose. It becomes a
**deterministic check** at the strongest layer that fits — architecture
first, then types, then a lint rule whose error message names the fix,
then a test, docs last (this file). CI runs the checks so they fire
without asking the agent. A mistake class counts once it has happened
twice; each check below was mutation-proven: the original mistake was
reintroduced and the check went red with its fix-naming message.

**Standing rule:** every future correction that happens twice becomes a
check here *before* the fix ships. Add the row, prove it fails on the
mistake, then fix.

Run locally: `npm run check:regressions` (~2s). CI job:
"Regression checks (past mistakes)" in `.github/workflows/ci.yml`.

| # | Mistake (when) | Layer | Check |
|---|---|---|---|
| 1 | Banned palette colors returning to /experimental — originally purple, pink, blueish bg, tangerine/lime, dark bg, red, cyan, gold each rejected (2026-12-12/13); **rule changed by owner's explicit order 2026-12-16** (reel 22 "Use the last lne": ice #CBEAFB / violet #6B1DC6 / midnight #10112B ethereal, overriding the purple/blueish/dark bans); **rebalanced by owner 2026-12-17** ("Less purple more blue": azure #1D6BC6 loud, midnight #10152B, violet demoted out) | test (hue/chroma scan) | `tests/regressions/palette.test.ts` — saturated colors must sit in the blue band (185–248°: ice→azure→midnight; violet/purple above the cap banned again, old #6B1DC6 fails — mutation-proven 2026-12-17); red/pink/tangerine/lime/yellow/gold/green/cyan still banned; `--bg` must stay a midnight anchor; chroma floor tightened .25→.10 on 2026-12-16 after dark-green/cream/mint rgba leftovers (chroma .14–.23) slipped it — mutation-proven |
| 2 | Pitch copy ("open to roles", proof framing, 2026-12-05), slop narration ("scroll to begin journey", 2026-12-06), hint text | test (phrase scan) | `tests/regressions/copy.test.ts` |
| 3 | Dead/placeholder links; fabricated Google Scholar; CV PDF served; resume phone placeholder "fixed" | test (data + source + PDF scan) | `tests/regressions/links-content.test.ts` |
| 4 | `overflow-x:hidden` breaking `position:sticky` (repeatedly) | test (CSS scan) | `tests/regressions/structure.test.ts` — hidden only as pre-clip fallback |
| 5 | Vendored `components/liquid-glass` edited locally (copy-verbatim) | structure (hash manifest) | `tests/regressions/manifest.test.ts` + `manifest.json` |
| 6 | Terminal changed after freeze (2026-10-31) | structure (hash manifest) | same; tree only exists on muse branch, absent tree = nothing to freeze |
| 7 | `vercel.json` deploy config drift (paused) | test (byte compare) | `structure.test.ts` — absent or byte-identical |
| 8 | CV facts corrupted by copy edits (1.09M/182K, author lists 9/8, current role) | types+data test | `links-content.test.ts` imports `data.ts` directly |
| 9 | Visuals polished while conversion links dead + no mobile nav (2026-12-05) | test (presence) | `links-content.test.ts` — links, menu, static Index, reduced motion |
| 10 | React classList-toggle state wiped on re-render | **lint** + test backup | `eslint.config.mjs` `no-restricted-syntax` scoped to `app/experimental/**`; `structure.test.ts` |
| 11 | GlassBadge (fixed-width marquee) misused as tag | **lint** + test backup | `no-restricted-imports` on glass-badge; `structure.test.ts` |
| 12 | /experimental work leaking into root homepage | architecture (import isolation) | `structure.test.ts` — no imports from root sections/terminal. A root hash-manifest was rejected: root legitimately changes on the muse branch, so it would false-positive constantly; isolation is the deterministic part |
| 13 | Backdrop surname E stem buried behind globe limb, reads "FRCEVIK" (2026-12-14, again 2026-12-15 at 1024/1440, third time 2026-12-15 21:46 at 1024 — the 7.9vw floors were not enough; fourth surface 2026-12-16 short-landscape: globe grew to ~70vmin after the channel fit, limb re-ate BERAT T + ERCEVIK E at 667/740/844; fifth surface 2026-12-17: UC Santa Cruz pill parked over the E bottom arm at 1024, swallowed it whole at 1100; sixth surface 2026-12-17: coords chip ending x=149 over BERAT's B at x=146 at 921x700; seventh surface 2026-12-18: pill keep-out ceiling at 1180 left UC Santa Cruz pill over the E stem/middle arm at 1280/1440/1920 and SkillOptimizer grazing BERAT's T at 1280) | test (CSS geometry floors) | `structure.test.ts` — desktop + 921–1100 modelled glyph geometry (BERAT 3.55em / ERCEVIK 4.35em): E stem ≥.59w desktop / ≥.64w narrow, K margin ≥32px, B ≥100/140px at 1101/1280/1440/1920 and 921/1024/1100 — replaced proxy floors 2026-12-17 after they passed with K 19px from the edge at 1440 (mutation-proven: old 8.9/9.4/1.98 geometry fails, K-margin 15px at 1101); short-landscape (max-height:520, cascade-last values) top 72–76px / font ≤7.9vh / pad ≤2.5vw / gap ≥3.5em; pill keep-out (MapPage nameKeepOut) at every width ≥921 (no ceiling, mutation-proven red on the 1180 cap), font .07/.083, eStem .64–.656w/.60–.612w, T .365–.404w/.334–.381w shelved to its approach side, shelf ≥8px; coords-chip modelled end ≤124px in the 921–1024/max-height:700 band; eighth surface 2026-12-18: landscape pill floor ly>=104 put AI Discord pill top y=90 over BERAT T foot (baseline ~95 at 667/740) — landFloor(hh)=max(104,76+.8*7.8vh+hh) in initial/declutter/final clamps, mutation-proven red on flat floor |

| 14 | Closing ERCEVIK dot clipped under colophon plate at the 142px font cap (surname+dot 742px vs 688px column, dot -3px at >=1366; earlier step-down only checked below the cap, 2026-12-16) | test (CSS geometry) | `structure.test.ts` — surname em-width x cap <= 688px and x 921px size <= 469px; second surface 2026-12-18: stacked colophon capped 420px stranded ~270px dead field at 768-920 — plate spans column as globe/counts grid in 761-920 band, source-scanned in same describe, mutation-proven red with band broken (45 checks) |

| 15 | Panel scroll-fade ghost: cut tag chip half-visible above sticky footer (30px linear, then 46px .55@38%/.97@78% left ~.75 alpha where @GrokSet's Dataset chip cuts; third occurrence 2026-12-16) | test (CSS gradient shape) | `structure.test.ts` — interpolated ramp alpha at 60% >= .9; fourth surface 2026-12-17 (@GrokSet 22px over cap at 1440x900, Dataset chip halved in ramp) — near-fit entries grow into the chrome reserve, source-scanned in same describe; fifth surface 2026-12-18: glass canvas bleed (~11px/side) counted as scrollable content with overflow on the host — every fit entry 11px over, 9px sideways, near-fit chasing the phantom; scrolling moved to inner .panel-scroll, host carries radius only, source-scanned in same describe, mutation-proven; sixth surface 2026-12-18: phone bottom sheet over the full-width stats stack ghosted 1.09M/+40% through the .70 panel face behind Paper/BibTeX — hero corners yield to the sheet at <=760px like the social row, source-scanned in same describe, mutation-proven (42 checks) |
| 16 | Human-voice bubbles blank: ice typing dots + keyline on ice fill, orbit packets and walker bubble (2026-12-17, two surfaces) | test (source scan) | `structure.test.ts` — packet dots/keyline flip with `loud`, walker dots midnight |
| 17 | Index prose through ghost numeral: 692px cap claimed a gutter but ended 788px into the entry vs numeral at ~769px, full lines 16px into the first digit at 1280/1440 (2026-12-17) | test (CSS geometry) | `structure.test.ts` — prose/authors/tags/links caps end >=12px before modelled numeral left edge; second surface 2026-12-18: ghost column (281px) outgrew shortest entry Say hello (269px), numeral top sheared — column height budget <=257px source-scanned in same describe, mutation-proven; third surface 2026-12-18: meridian chart plotted edge-to-edge, extreme-coordinate r=9 halo sheared on the plate edge (Algoverse 172W, Say hello 68N/168W) — plot insets by PAD>=10 both axes, source-scanned in same describe, mutation-proven red without it (41 checks); fourth surface 2026-12-18: tablet footer city 400px outscaled the 276px desktop plate city, chunky towers + dead field at 768-1100 — footer capped 312px with dotted chart axis, source-scanned in same describe, mutation-proven red at 400px (44 checks) |

| 18 | Tablet rail dots (2026-12-17) — superseded same day by #19: the rail itself was removed, so the dot check encoded a dead surface | — | replaced by #19 |
| 19 | Overwhelming duplicate chrome + foreign-colour Resume + milky glass (owner critique 2026-12-17: bottom rail duplicated top nav, zoom/FIT dock duplicated wheel/pinch/home, hero pill row duplicated Resume in solid azure, glass tint 0.97 with white rim; same evening the @GrokSet node label was found still wearing its solid azure gradient — second surface of the foreign-colour button; later that night the CSS-backed role/stats corner cards were found at alpha .8/blur 10 — third surface, invisible to the tint-prop scan; 2026-12-18 fourth surface: Say hello entry + closing plate both carried a "Send a message" button ~500px apart in one viewport, dead GitHub/LinkedIn chips duplicating live buttons — finale link row moved into the entry, closing plate button-free) | test (source scan) | `structure.test.ts` — no `map-rail`/`zoomctl`/`map-dock`/`hero-links`/FIT in MapPage, `RESUME_HREF` once in hero chrome, no `material="tinted"` buttons, glass tint ≤0.68, no solid loud fill on `.globe-node` labels, hero corner-card CSS backing alpha ≤0.56 + frost blur ≥16px, exactly one "Send a message" button in the Index |

| 20 | Keyboard focus order vs visual order: header sat after the globe view in the DOM, so tabbing walked all 14 globe nodes + social row before the top nav (Resume 18th stop, found 2026-12-17) | test (source order) | `structure.test.ts` — `header.map-nav` precedes globe nodes in MapPage source; nav is absolute + z-indexed so DOM-first changes nothing visually; mutation-proven (check red on pre-fix order) |

| 21 | Near-side pill fragmenting across bare-text corners: above 1180 only far-side labels faded at the corners, so dragging south at 1440 ghosted "…ese Researcher" through the stats copy (2026-12-17); a rect fade instead killed home-view labels at 1181 | test (source scan) | `structure.test.ts` — clampTabletChannel slides pills into the channel at every width ≥921 (no 1180 ceiling), desktop geometry role 4vw+min(308,26vw)/206, stats 4vw+min(300,26vw)/153, bottom:104, no z gate, focus/selected exempt; mutation-proven (restored ceiling fails); canvas surface 2026-12-18: focus flight parked Toolbox city cluster under bare stats (TWEETS STUDIED/+40% over lit towers) — bare desktop corners (>1180) now carry the social row deep-space clearing (::before radial, screen-only), check extended, mutation-proven red without it (38 checks). |

| 22 | Short-height panel with no reading window: stacked 173px sticky footer took 59% of the 294px card at 844x390 — kicker + title + footer, authors/bullets under the footer face (11px authors visible; 0px body at 740x360, 48px at 1280x600, found 2026-12-17) | test (CSS geometry) | `structure.test.ts` — max-height:640 two-row pfoot grid (plinks/pnav row 1, pmeta row 2), max-height:560 sheet widens to min(600px,100vw-28px) with card max-height calc(100dvh-86px); mutation-proven (display:block fold fails) |

| 23 | Loud plate text washed out: @GrokSet plate top stop #3d90ff put .92-ice body text at 2.7:1, authors/prose illegible on the loudest plane at every width (2026-12-18) | test (contrast calc) | `structure.test.ts` — every `.idx-entry.plate` gradient stop holds plate text >= 4.5:1 (top stop capped #2568bd, text .95), mutation-proven red on #3d90ff (43 checks) |

## Updating frozen code (deliberate only)

Vendored glass and the terminal change only with explicit owner
approval. With approval: make the change, run
`node tests/regressions/update-manifest.mjs`, commit manifest + change
together. Without approval, CI red is the correct outcome — revert.

## Not deterministically checkable (honest list)

- "Too basic / sloppy" design quality, palette taste beyond the bans,
  motion feel — judged by eye with screenshots/video, not CI.
- Helper-text tone beyond known phrases — the phrase list catches the
  observed forms; new forms get added when they happen twice.
- Real-device frame cost — unmeasured; no CI proxy worth trusting yet.
