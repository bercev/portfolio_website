/* Globe + Index /experimental (globe direction 2026-12-13). The globe
   is the interactive layer (./MapPage, client); below it, this server
   component renders the full Index — entries, hairlines, figure
   captions, the azure @GrokSet plate — which doubles as the
   accessible / no-JS / print path through everything on the globe.
   Content comes from ./data, shared with the map nodes. */
import type { CSSProperties } from "react";
import MapPage from "./MapPage";
import { BibButton, CaseKeep, DepartureLine, NowChip } from "./islands";
// Direct file imports, not the barrel: across the server/client boundary
// the barrel's re-exports defeat tree-shaking and pulled every glass
// component into the page chunk (136KB -> 260KB raw).
import { CalmButton } from "./CalmButton";
import {
  CONCURRENT, EMAIL, EMAIL_HREF, GITHUB_HREF,
  JOIN_ORDER, braidAmpOf,
  LANE_DEEP_AT, LANE_DOMAIN, LANE_EXCLUDED, LANE_OF, LANES, LINKS,
  OVERLAP_OF, laneOpacityOf,
  LINKEDIN_HREF, NODES, PORTRAIT, SEAM_SHARED, SEAM_STRONG_MIN,
  RESUME_HREF, RESULT_META, SEE_ALSO, SHARED_OF, SKILLS, SKILL_REFS, THREAD_ORDER,
  CITY_MASS, ENGAGEMENT_FIG, EVIDENCE_MAX_SHARED, REPLY_DECAY, figRow, PRINTED_MAX_ITEMS, PRINTED_SLOT, colophonHaloR, colophonR, evidenceT, inkW, kickerW,
  printedSkyline, printedToneOf, printedTowerW, printedWinOf, skillRowW, skillSkyline, tagClass, tagRegister,
  type MapNode,
} from "./data";

/* The entry's city as a skyline strip, flattened into the Index's
   right column. PRINTED CITY (swarm wave 81): entry skylines were
   coordinate-seed noise (8-10 towers, heights normalised to a
   cap) while the globe's cities already stood on real content
   since wave 49 — the same city printed two ways. With a node,
   one tower per content item (body, tags, authors — papers 14,
   contact 3), heights absolute 14-40 from printedSkyline in
   data.ts, never renormalised: a sparse entry is a low town, a
   paper is a skyline, the beacon stands on the longest item.
   Seed survives only for windows/trees; tone is genre (wave
   137, printedToneOf). DISTRICTS PRINT
   THEIR CITATIONS (wave 126): Toolbox districts pass
   skillSkyline heights (one tower per skill, citation counts)
   on the same slot — the seeded fiction generator is deleted,
   every skyline on the page is absolute, nothing renormalises. */
function Skyline({ seed: seedIn, className = "", ground = false, node, heights: heightsIn }:
  { seed: number; className?: string; ground?: boolean; node?: MapNode;
    heights?: number[] }) {
  let seed = seedIn;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const towers: { x: number; w: number; h: number; tone: number }[] = [];
  const heights = heightsIn ?? printedSkyline(node!);
  /* SAME SCALE EVERY CITY (wave 114): one slot for all entries
     (PRINTED_SLOT in data.ts) — width no longer renormalises
     what absolute heights say. Districts share it since wave
     126 (clusters 101.1/84.3/101.1, education's own width). */
  const slot = PRINTED_SLOT;
  const startX = (248 - slot * heights.length) / 2;
  heights.forEach((h, i) => {
    /* STEP-BACK TAX (wave 131): short towers narrow by the
       tier area factor and centre in their slot; tiered
       towers keep full width at the old 1.5 offset exactly. */
    rand(); /* consumed: windows/trees keep their seeded sequence */
    const tw = printedTowerW(h);
    towers.push({ x: startX + i * slot + (slot - tw) / 2, w: tw, h,
      tone: node ? printedToneOf(node, i) : 0 });
  });
  const tallest = towers.reduce((a, b) => (b.h > a.h ? b : a), towers[0]);
  /* Beacon headroom: heights are absolute 14-40 (printed city
     wave 81, districts wave 126) in a 58-tall viewBox, ground
     52 — mast top 44-h, beacon cy 43.5-h r 2.6, so h=40 puts
     the beacon top at y 0.9, inside the box. The seeded
     renormalisation that once capped districts at 36-39 is
     deleted with the fiction generator; nothing renormalises. */
  /* SHADOW + TREES FIT THEIR TOWN (wave 122): width went honest
     in wave 114 but the cast shadow stayed 236 wide for every
     entry — contact's 50.6-wide town cast a 4.67x shadow, and
     the fixed plaza trees stood in empty fields in 12 of 14
     entries (contact 4/4). Both now take the cluster's own
     width; papers 236 exact, districts join since wave 126. */
  const clusterW = PRINTED_SLOT * towers.length;
  /* THE PLAZA FITS ITS TOWN, COUNT INCLUDED (wave 139): wave
     122 scaled tree positions to cluster width but every
     skyline still planted 4 trees — contact's 50.6-wide town
     wore 64% canopy against the papers' 15%. Count
     now scales with content at the papers' own density
     (4 trees per PRINTED_MAX_ITEMS towers, derived); survivors
     keep their ti-indexed seed bits, so papers are
     byte-identical and no tree moves or resizes. */
  const treeCount = Math.max(1,
    Math.round(towers.length / (PRINTED_MAX_ITEMS / 4)));
  const treeIdx = treeCount >= 4 ? [0, 1, 2, 3]
    : treeCount === 2 ? [1, 2] : [1];
  /* PRINTED WINDOWS KEEP THE CALENDAR (wave 135): entry
     windows carry popLife ruin factors as CSS vars (human
     --win-h, model --win-m, printedWinOf in data.ts);
     districts (no node) get none and keep the %4 voice. */
  const win = node ? printedWinOf(node) : null;
  return (
    <svg className={`idx-skyline ${className}`} viewBox="0 0 248 58" aria-hidden="true"
      style={win ? { "--win-h": win.h, "--win-m": win.m } as CSSProperties : undefined}
      preserveAspectRatio={ground ? "xMidYMax meet" : undefined}>
      {/* cast shadow pooling under the cluster, thrown right of the
          upper-left light the globe cities use */}
      <ellipse className="sky-shadow" cx={130} cy={53.6} rx={clusterW / 2} ry={2.4} />
      {towers.map((t, i) => {
        /* modelled like the globe towers, not flat slabs: taller
           towers step back to a narrower upper tier, the right
           third is the shade face, the left edge catches light,
           and the roof slab overhangs as a parapet */
        const tier = t.h >= 32;
        const tierH = tier ? t.h * 0.4 : 0;
        const tierW = t.w * 0.66;
        const tierX = t.x + (t.w - tierW) / 2;
        const bodyY = 52 - t.h + tierH;
        return (
        <g key={i}>
          <rect className={`sky-t${t.tone}`} x={t.x} y={bodyY} width={t.w} height={52 - bodyY} />
          <rect className="sky-shade" x={t.x + t.w * 0.66} y={bodyY} width={t.w * 0.34} height={52 - bodyY} />
          <rect className="sky-lit" x={t.x} y={bodyY} width={1.3} height={52 - bodyY} />
          {tier && (
            <>
              <rect className={`sky-t${t.tone}`} x={tierX} y={52 - t.h} width={tierW} height={tierH} />
              <rect className="sky-shade" x={tierX + tierW * 0.66} y={52 - t.h} width={tierW * 0.34} height={tierH} />
              <rect className="sky-lit" x={tierX} y={52 - t.h} width={1.3} height={tierH} />
              <rect className="sky-roof" x={t.x - 0.7} y={bodyY - 1.6} width={t.w + 1.4} height={1.8} />
            </>
          )}
          <rect className="sky-roof" x={(tier ? tierX : t.x) - 0.7} y={52 - t.h - 0.4}
            width={(tier ? tierW : t.w) + 1.4} height={2.4} />
          {/* lit window grid, seeded per tower — a single vertical
              slit read as a scratch, not windows. Draw from rand()
              per cell: bit-slicing the post-loop seed starved the
              grid to ~one dot per tower. Sequence is fixed, so the
              skyline stays stable across renders. Cells that fall
              outside the stepped-back tier are skipped (the rand()
              draw still happens, keeping the sequence stable). */}
          {Array.from({ length: Math.floor((t.h - 8) / 7) }, (_, r) =>
            Array.from({ length: Math.max(1, Math.floor((t.w - 4) / 6)) }, (_, c) => {
              const lit = rand() > 0.42;
              const wx = t.x + 3 + c * 6;
              const wy = 52 - t.h + 5 + r * 7;
              if (!lit || (tier && wy < bodyY && (wx < tierX + 1 || wx + 2.6 > tierX + tierW - 1)))
                return null;
              return (
                /* seeded twinkle delay from indices only — an extra
                   rand() draw would reshuffle every later window */
                <rect key={`${r}-${c}`} className={(r + c + i) % (node ? 2 : 4) === 0 ? "sky-win sky-win-g" : "sky-win"}
                  style={{ animationDelay: `${-((i * 7 + r * 3 + c * 5) % 9) * 0.62}s` }}
                  x={wx} y={wy} width={2.6} height={3.4} />
              );
            }),
          )}
        </g>
        );
      })}
      <line className="sky-mast" x1={tallest.x + tallest.w / 2} y1={52 - tallest.h} x2={tallest.x + tallest.w / 2} y2={44 - tallest.h} />
      {/* halo ring the entry hover/focus/target pulse expands —
          the beacon is the city's one live light, so it answers
          attention the way the globe beacon does */}
      <circle className="sky-beacon-halo" cx={tallest.x + tallest.w / 2} cy={43.5 - tallest.h} r={2.6} />
      <circle className="sky-beacon" cx={tallest.x + tallest.w / 2} cy={43.5 - tallest.h} r={2.6} />
      {/* THE GROUND RULE FITS ITS TOWN (wave 147): shadow and
          trees fit clusterW since w122/w139 but the ground line
          stayed full 248 — contact's 50.6-wide town stood on a
          4.90x rule, 79.6% of it grounding nothing (14/16 towns
          2.45-4.90x). Width clusterW+12 centred on town centre
          124; the 12 is the papers' own margin (248-236, 6/side)
          so papers stay 0-248 exact. x2's 130 is 124+6, NOT the
          shadow's sun-thrown cx=130 — do not align them. */}
      <line className="sky-ground" x1={118 - clusterW / 2} y1={52.6}
        x2={130 + clusterW / 2} y2={52.6} />
      {/* plaza trees: clustered canopy, not one saturated
          lollipop circle per trunk — three overlapping muted
          blobs at seeded sizes read as foliage against the
          sandstone, a single perfect disc read as a map pin */}
      {treeIdx.map((ti) => {
        const tx0 = [28, 96, 168, 228][ti];
        const tx = 124 + (tx0 - 124) * (clusterW / 236);
        const cx = tx + ((seed >> (ti * 3)) % 5);
        const s = 0.85 + ((seed >> (ti * 5 + 1)) % 4) * 0.14;
        return (
        <g key={tx}>
          <line className="sky-trunk" x1={cx} y1={52.6} x2={cx} y2={48.6} />
          <circle className="sky-tree" cx={cx - 2.4 * s} cy={47.4} r={2.5 * s} />
          <circle className="sky-tree" cx={cx + 2.3 * s} cy={47.6} r={2.3 * s} />
          <circle className="sky-tree" cx={cx} cy={45.4} r={2.9 * s} />
          <circle className="sky-tree-hi" cx={cx - 1.1 * s} cy={44.5} r={1.3 * s} />
        </g>
        );
      })}
    </svg>
  );
}

/* The Strand (swarm, 2026-12-22): the plate's two-voice thread
   escapes its specimen box and braids down the Index gutter —
   ice human, azure model, crossing through every entry, knotting
   at each entry border so segments join into one conversation.
   Entries with a real cross-link (LINKS) wear a double-ring node
   whose area grades the shared evidence (wave 145): the braid
   jumps there, the way the globe arcs do. Static,
   aria-hidden, no JS; the plate thread already teaches the
   language, so no legend and no copy. */
function Strand({ id }: { id: string }) {
  /* STRAND RING GRADES ITS EVIDENCE (wave 145): the ring was
     binary r=4.6 while every other evidence mark grades the
     shared count — the shared-5 pair (ucsc-research, skillopt)
     wore the shared-8 ring, a 1.6x area overstatement. Ring
     AREA now proportional to shared, anchored at 4.6 for the
     max (shared-8 rings byte-identical, shared-5 r=3.64).
     Not evidenceT: that ramp vanishes at the arc gate, right
     for ink, wrong for a ring whose existence asserts the link. */
  const partner = LINKS.find(([a, b]) => a === id || b === id);
  const shared = partner
    ? SHARED_OF.get(`${id}|${partner[0] === id ? partner[1] : partner[0]}`)
    : undefined;
  /* BRAID WIDTH IS JOIN DEPTH (wave 112): control amplitude from
     braidAmpOf — vitae (depth 7, amp 7) reproduces the old constant
     path byte-identically; finale (null) runs uncrossed parallel
     strands at discord's separation, sides continuing orchestrade's
     exit geometry (human right). Zero CSS change: phone/print/
     forced-colors fences inherited. */
  const amp = braidAmpOf(id);
  const fmt = (x: number) => String(Math.round(x * 100) / 100);
  const braid = (sign: 1 | -1) => amp === null ? "" :
    `M9 0 C${fmt(9 + sign * amp)} 8 ${fmt(9 + sign * amp)} 17 9 25 ` +
    `C${fmt(9 - sign * amp)} 33 ${fmt(9 - sign * amp)} 42 9 50 ` +
    `C${fmt(9 + sign * amp)} 58 ${fmt(9 + sign * amp)} 67 9 75 ` +
    `C${fmt(9 - sign * amp)} 83 ${fmt(9 - sign * amp)} 92 9 100`;
  const dH = amp === null ? "M10.2 0 L10.2 100" : braid(1);
  const dM = amp === null ? "M7.8 0 L7.8 100" : braid(-1);
  return (
    <svg className="idx-strand" aria-hidden="true" viewBox="0 0 18 100"
      preserveAspectRatio="none">
      <path className="strand-h" fill="none" vectorEffect="non-scaling-stroke"
        d={dH} />
      <path className="strand-m" fill="none" vectorEffect="non-scaling-stroke"
        d={dM} />
      {shared !== undefined && <circle className="strand-link" cx="9" cy="50"
        r={fmt(4.6 * Math.sqrt(shared / EVIDENCE_MAX_SHARED))}
        vectorEffect="non-scaling-stroke" />}
    </svg>
  );
}

function Entry({ n }: { n: MapNode }) {
  /* FIVE GENRES, ONE PAGE (swarm wave 56, 2026-12-24): the Index
     set every entry in one uniform template — a paper, a job, a
     project, a degree and an address block all wearing the same
     card. Each entry now carries its zone as a document genre
     (research=journal, work=timesheet, projects=spec,
     education=transcript, contact=address block) and CSS typesets
     the form it actually is: same copy, same DOM order, same
     anchors, one palette, one type family — only the register
     changes. Genre is derived from n.zone, never per-entry, so a
     new entry inherits its form instead of a costume decision. */
  /* NON-SEQUITUR SEAMS (wave 78): the border after this entry
     prints whether the next join-order turn actually connects —
     seam-0 dashed + air, seam-1 faded thread, seam-strong double
     rule butt-joined. Finale entries carry no seam claim. */
  const seam = SEAM_SHARED.get(n.id);
  const seamClass = seam === undefined ? ""
    : seam === 0 ? " seam-0"
    : seam >= SEAM_STRONG_MIN ? " seam-strong" : " seam-1";
  return (
    <article className={`idx-entry genre-${n.zone}${n.plate ? " plate" : ""}${n.id === "skills" ? " skills" : ""}${seamClass}`} id={`idx-${n.id}`}
      style={{ "--ink-w": inkW(n.id),
        /* SEAMS GRADE THEIR INK (wave 122): the three strong
           seams span shared 5/6/8 and printed one ink while the
           anchors inside those entries grade the same number
           (wave 108) and the arrival echo grades it again
           (wave 121). --seam-t carries evidenceT strong-only;
           t=1 (the plate) reproduces today exactly. */
        ...(seam !== undefined && seam >= SEAM_STRONG_MIN
          ? { "--seam-t": evidenceT(seam) } : {}) } as CSSProperties}
      aria-labelledby={`idx-title-${n.id}`}>
      <Strand id={n.id} />
      <span className="idx-strand-dot" aria-hidden="true" />
      <div className="idx-main">
        {/* ONE DOOR PER ENTRY (wave 95): the title is bare text for
            all 14 — the labelled pill / contact primary below is
            the one door to each destination. */}
        <h3 id={`idx-title-${n.id}`}>
          {n.title}
          {n.now && <NowChip end={n.span[1]} />}
        </h3>
        {/* Kicker segments stay whole (#38/#73), and under 360
            the kicker takes the panel's two-row grammar (#105):
            kind on its own row, when under it. The one-line
            phone kicker is modelled to fit the 250px column at
            360, but the column is 210px at 320 — four entries
            wrapped with the second line opening on a stranded
            separator ("PAPER · ICML 2026" / "· AIWILD WORKSHOP").
            The kind/when separator is its own span so the
            narrow band can drop it; later when segments keep
            theirs inside the seg span (#89). */}
        <div className="idx-when" style={{ fontWeight: kickerW(n) }}>
          <span className="seg">{n.kind}</span>
          <span className="idx-when-rest">
            <span className="idx-sep"> · </span>
            {n.when.split(" · ").map((seg, i) =>
              i === 0 ? (
                <span key={seg} className="seg"><CaseKeep text={seg} /></span>
              ) : (
                <span key={seg}> <span className="seg">· <CaseKeep text={seg} /></span></span>
              ),
            )}
          </span>
          {/* ROLE ROW (wave 84): meta[0] is the role — printed on
              the panel/card, absent from the Index, so the
              static/print record never said what the job was
              (0/6 work bodies carry "intern"/"researcher").
              Work zone only: research meta[0] duplicates the
              printed author list, education/projects duplicate
              body, skills/contact are the finale fence. Third
              kicker segment, existing seg grammar, separator in
              its own span so the phone band can drop it when the
              role takes its own line (never a stranded "·").
              One line >=768 (longest 56ch ~519px vs 602px
              column); no new copy — data.ts strings verbatim. */}
          {n.zone === "work" && (
            <span className="seg idx-role-seg">
              <span className="idx-sep"> · </span>
              {n.meta[0]}
            </span>
          )}
          {/* RESULT ROW (wave 85): project results in meta[1]
              ("~70% fewer merge conflicts") printed only in the
              compare view; the Index kicker now carries them
              verbatim for the derived RESULT_META set (data.ts)
              — same seg grammar as the role row, separator in
              its own span for the phone band. */}
          {RESULT_META.has(n.id) && (
            <span className="seg idx-result-seg">
              <span className="idx-sep"> · </span>
              <span dangerouslySetInnerHTML={{ __html: n.meta[1] }} />
            </span>
          )}
        </div>
        {/* DEPARTURES (wave 73; island wave 98): departed
            entries name the next entry to join at/after their
            end — one quiet mono line under the kicker, contents
            link grammar (title, #idx- anchor). Mounted on all
            12 real entries (LANE_EXCLUDED fenced): the island
            server-renders the authored result, then re-derives
            from the visitor's present so the "last departure"
            superlative stops printing once it stops being true.
            No dates: the kicker carries them. */}
        {!LANE_EXCLUDED.has(n.id) && <DepartureLine id={n.id} />}
        {/* SEE ALSO (wave 88): the evidence graph, printed —
            departure grammar exactly, refs ordered shared-desc
            then idx, no count numerals. Islands (trustd/
            retention/discord) get no line. Phone shows idx-only
            refs (CSS hides titles <=560; idx is the citation,
            title lives at the target); print keeps full titles.
            EVERY CROSS-LINK SAYS WHY (wave 101): the anchor
            text is a bare title, indistinguishable in a links
            list from the same title as lane/skill-ref/
            departure — aria-label carries the relation the
            printed line already states, visible text untouched.
            EVIDENCE IS INK (wave 108): --ev-t/--ev-a carry the
            arc's shared count into the anchor's ink and weight
            (CSS ramp) — still no numerals, order plus ink. */}
        {SEE_ALSO.has(n.id) && (
          <div className="idx-seealso">
            see also{" "}
            {SEE_ALSO.get(n.id)!.map((id, i) => {
              const m = NODES.find((x) => x.id === id)!;
              const t = evidenceT(SHARED_OF.get(`${n.id}|${m.id}`)!);
              return (
                <span key={id}>
                  {i > 0 && " · "}
                  <a href={`#idx-${m.id}`}
                    style={{ "--ev-t": t, "--ev-a": 0.88 + 0.12 * t } as CSSProperties}
                    aria-label={`See also ${m.title}`}>{m.title}</a>
                </span>
              );
            })}
          </div>
        )}
        {n.authors && (
          <p className="idx-authors" dangerouslySetInnerHTML={{ __html: n.authors }} />
        )}
        {/* Toolbox: the skills table is the entry — its body prose and
            tags (kept for the map panel) repeat the same three groups. */}
        {n.id === "skills" ? (
          <div className="idx-skills">
            {SKILLS.map((s, ci) => (
              <div key={s.head} className="idx-skillcol">
                {/* Each skill group is a district of the Toolbox city:
                    its skyline prints its citations (wave 126) over
                    the ruled rows — one tower per skill. */}
                <Skyline className="skill-skyline" ground
                  heights={skillSkyline(s.items)}
                  seed={[...s.head].reduce((a, c) => a + c.charCodeAt(0) * 31, 7) + ci * 977} />
                <h4>{s.head}</h4>
                <ul>
                  {s.items.map((i) => (
                    <li key={i}>
                      <span className="sk-name"
                        style={{ fontWeight: skillRowW(i) }}>{i}</span>
                      {/* TOOLBOX REVERSE INDEX (wave 90): where the
                          skill's tag actually worked, titles as
                          #idx- anchors (SEE ALSO grammar, no label
                          copy, no numbering). 5 skills cite nothing
                          and render no line — absence, not a claim.
                          aria-label names the skill (wave 101):
                          bare titles repeat across relations. */}
                      {SKILL_REFS.has(i) && (
                        <span className="sk-refs">
                          {SKILL_REFS.get(i)!.map((id, k) => {
                            const m = NODES.find((x) => x.id === id)!;
                            return (
                              <span key={id}>
                                {k > 0 && " · "}
                                <a href={`#idx-${m.id}`}
                                  style={{ fontWeight: inkW(m.id) }}
                                  aria-label={`${m.title}, where ${i} was used`}>{m.title}</a>
                              </span>
                            );
                          })}
                        </span>
                      )}
                    </li>
                  ))}
                  {/* A district one row short (AI / Research, 05 vs
                      06/06) ended mid-air, its last dotted rule a row
                      above its neighbours'. The missing row is the
                      district plaza instead of an invented skill:
                      trees, a bench, and the human/model pair mid-
                      conversation — the table still rules across. */}
                  {Array.from(
                    { length: Math.max(...SKILLS.map((g) => g.items.length)) - s.items.length },
                    (_, k) => (
                      <li key={`plaza-${k}`} className="skill-plaza" aria-hidden="true">
                        {/* viewBox tracks the real column width
                            (~290-350px): at 248 wide with
                            preserveAspectRatio="none" every circle
                            stretched ~1.4x into an ellipse — oval
                            trees, oval pair — at desktop widths. */}
                        <svg viewBox="0 0 320 30" preserveAspectRatio="none">
                          <line className="pl-ground" x1="0" y1="26" x2="320" y2="26" />
                          {[30, 290].map((tx) => (
                            <g key={tx}>
                              <line className="pl-trunk" x1={tx} y1="26" x2={tx} y2="15" />
                              <circle className="pl-tree" cx={tx - 6} cy="13" r="6" />
                              <circle className="pl-tree" cx={tx + 6} cy="13.5" r="5.4" />
                              <circle className="pl-tree" cx={tx} cy="7.5" r="6.8" />
                            </g>
                          ))}
                          <path className="pl-path" d="M112 20 Q160 3 208 20" />
                          <circle className="pl-human" cx="104" cy="20" r="4.8" />
                          <circle className="pl-model" cx="216" cy="20" r="4.8" />
                          <line className="pl-bench" x1="142" y1="22.5" x2="178" y2="22.5" />
                          <line className="pl-bench" x1="148" y1="22.5" x2="148" y2="26" />
                          <line className="pl-bench" x1="172" y1="22.5" x2="172" y2="26" />
                        </svg>
                      </li>
                    ),
                  )}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          n.body.map((b, i) => (
            <p key={i} dangerouslySetInnerHTML={{ __html: b }} />
          ))
        )}
        {n.plate && (
          <figure className="idx-fig">
            <pre className="fig-wide" aria-hidden="true">{figRow("LIKES", ENGAGEMENT_FIG.likes, 38) + "\n" + figRow("REPLIES", ENGAGEMENT_FIG.replies, 38)}</pre>
            {/* narrow rendering: same one-scale law (wave 136,
                track = 40%), 18 cells so labels stay on-plate
                at 360; LIKES anchor identical, REPLIES 17/18. */}
            <pre className="fig-narrow" aria-hidden="true">{figRow("LIKES", ENGAGEMENT_FIG.likes, 18) + "\n" + figRow("REPLIES", ENGAGEMENT_FIG.replies, 18)}</pre>
            <figcaption>Grok posts vs. comparison, engagement difference (track = 40%)</figcaption>
          </figure>
        )}
        {/* Contact's tags named the same GitHub/LinkedIn the buttons
            below open — dead tags duplicating live controls. The
            finale's one link row lives here, in the entry, instead
            of repeating under the closing name ~500px later: two
            identical "Send a message" buttons shared one viewport
            at the foot of the Index (calm-chrome, fourth surface).
            The closing plate keeps name, line, signature, colophon. */}
        {n.id !== "skills" && n.id !== "contact" && (
          <div className="idx-tags tagreg">
            {n.tags.map((t) => {
              const r = tagRegister(t);
              return (
                <span key={t} className={tagClass(r.count)} style={{ fontSize: r.fontSize }}>
                  {t}
                </span>
              );
            })}
          </div>
        )}
        {n.id === "contact" ? (
          <div className="idx-links idx-close-links">
            <CalmButton asChild size="lg" tint={0.42} className="font-semibold"><a className="close-primary" href={EMAIL_HREF}>Send a message</a></CalmButton>
            <CalmButton asChild size="md" tint={0.42}><a href={RESUME_HREF} target="_blank" rel="noreferrer" aria-label="Resume, opens in new tab">Resume</a></CalmButton>
            <CalmButton asChild size="md" tint={0.42}><a href={GITHUB_HREF} target="_blank" rel="noreferrer" aria-label="GitHub, opens in new tab">GitHub</a></CalmButton>
            <CalmButton asChild size="md" tint={0.42}><a href={LINKEDIN_HREF} target="_blank" rel="noreferrer" aria-label="LinkedIn, opens in new tab">LinkedIn</a></CalmButton>
          </div>
        ) : (n.link || n.bib) && (
          <div className="idx-links">
            {n.link && (
              /* On the azure plate the standard .42 midnight tint
                 turned Paper/BibTeX into near-black solid pills —
                 holes in the plate, the one solid-button pair left
                 in the Index. Plate buttons run a light tint so
                 the azure shows through the glass. */
              <CalmButton asChild size="md" tint={n.plate ? 0.16 : 0.42}>
                <a href={n.link.href} target={n.link.href.startsWith("mailto") ? undefined : "_blank"} rel="noreferrer"
                  aria-label={n.link.href.startsWith("mailto") ? undefined : `${n.link.label} on ${new URL(n.link.href).hostname.replace(/^www\./, "")}, opens in new tab`}>
                  {n.link.label}
                </a>
              </CalmButton>
            )}
            {n.bib && <span className="idx-bibbtn"><BibButton bib={n.bib} tint={n.plate ? 0.16 : 0.42} /></span>}
            {/* THE CITATION PRINTS (wave 91): the control degrades
                into the content. Screen with JS keeps the pills
                (dest/bib display:none); print and no-JS get the
                destination and the full BibTeX as text — data.ts
                verbatim, no new copy, no extra tab stop. Contact
                is the separate branch above, so its mailto never
                prints here; the resume href is a relative path,
                useless on paper, fenced out. */}
            {n.link && <span className="idx-dest">{n.link.href.replace(/^https:\/\//, "")}</span>}
            {n.bib && <pre className="idx-bib">{n.bib}</pre>}
          </div>
        )}
      </div>
      {/* Wide screens: the skyline (and, on the plate, the thread
          specimen) fills the entry's right column. At 1100px and
          below CSS reflows this block into an entry footer.
          Decorative. */}
      <div className="idx-ghost" aria-hidden="true">
        {/* The plate is the tallest entry and its right column was
            a green void around the numeral. Fill it with the thing
            the paper studies: a human/model thread, abstract —
            dithered message lines, no invented quotes. (Typing
            dots alone in wide bubbles read as loading bars; the
            lines are the messages, the dot is the speaker.) */}
        {n.plate && (
          <div className="idx-thread">
            <span className="th-cap">human · model — 182K conversations</span>
            <span className="th-b h" style={{ width: "58%" }}><i /><span className="th-lines"><b style={{ width: "86%" }} /><b style={{ width: "52%" }} /></span></span>
            <span className="th-b m" style={{ width: "82%" }}><i /><span className="th-lines"><b style={{ width: "92%" }} /><b style={{ width: "64%" }} /></span></span>
            {/* PRINTED THREAD DECAYS (wave 142): second human turn
                was 44% — a 0.759 retention nobody measured, beside
                the figure that measured 0.625. Only the human turn
                decays: replies TO Grok dampen, the model keeps
                talking (66% anchor untouched). */}
            <span className="th-b h" style={{ width: `${58 * REPLY_DECAY}%` }}><i /><span className="th-lines"><b style={{ width: "78%" }} /></span></span>
            <span className="th-b m" style={{ width: "66%" }}><i /><span className="th-lines"><b style={{ width: "84%" }} /><b style={{ width: "44%" }} /></span></span>
          </div>
        )}
        <Skyline seed={Math.abs(Math.round(n.lat * 131 + n.lon * 17)) + 7} node={n} />
      </div>
    </article>
  );
}

/* The colophon's closing plate: the hero globe at rest, dotted like
   the planet itself, with every entry's city plotted at its real
   lat/lon (orthographic, tilted like the hero) and the conversation
   orbit around it. The Index ends on the same planet it started on
   instead of a bare table of counts. */
function ColophonGlobe() {
  const cx = 160, cy = 94, R = 70;
  /* COLOPHON PACKETS LEAN (wave 143): packets printed at the orbit
     tilt while hero packets lean by travel —
     clamp(sin(tang)*0.5, +/-0.45) — so both printed voices leaned
     against travel by 35.5/29.8deg, past the hero clamp itself.
     Derive the same law on the printed ellipse; centres are
     declared composition. */
  const ORBIT = { rx: 128, ry: 36, tilt: -16 };
  const packetLean = (dx: number, dy: number, dir: 1 | -1) => {
    const t = (ORBIT.tilt * Math.PI) / 180;
    const u = dx * Math.cos(t) + dy * Math.sin(t);
    const v = -dx * Math.sin(t) + dy * Math.cos(t);
    const th = Math.atan2(v / ORBIT.ry, u / ORBIT.rx);
    const du = -ORBIT.rx * Math.sin(th) * dir;
    const dv = ORBIT.ry * Math.cos(th) * dir;
    const tang = Math.atan2(
      du * Math.sin(t) + dv * Math.cos(t),
      du * Math.cos(t) - dv * Math.sin(t));
    return (Math.max(-0.45, Math.min(0.45, Math.sin(tang) * 0.5))
      * 180) / Math.PI;
  };
  /* Same resting face as the hero's HOME view (42°W, ~15°N tilt):
     at the old 10°W centre the land dots piled into the disc's
     right half and the featured city sat off-centre, so the plate
     read as a different planet from the one up top. */
  const phi0 = (15 * Math.PI) / 180, lam0 = (-42 * Math.PI) / 180;
  const proj = (lat: number, lon: number) => {
    const phi = (lat * Math.PI) / 180, dl = (lon * Math.PI) / 180 - lam0;
    return {
      x: cx + R * Math.cos(phi) * Math.sin(dl),
      y: cy - R * (Math.cos(phi0) * Math.sin(phi) - Math.sin(phi0) * Math.cos(phi) * Math.cos(dl)),
      z: Math.sin(phi0) * Math.sin(phi) + Math.cos(phi0) * Math.cos(phi) * Math.cos(dl),
    };
  };
  /* Same pseudo-continent field as the hero sphere (MapPage landAt),
     sampled on this plate's lat/lon grid: ocean dots stay pinpricks,
     landmass dots swell ink-dark, so the closing globe is the same
     planet — not a uniform disco-ball grid. Vector for the field is
     the unrotated sphere point, matching the hero's continents. */
  const landAt = (lat: number, lon: number) => {
    const phi = (lat * Math.PI) / 180, lam = (lon * Math.PI) / 180;
    const x = Math.cos(phi) * Math.sin(lam), y = Math.sin(phi),
      z = Math.cos(phi) * Math.cos(lam);
    /* value-noise fbm, identical constants to MapPage landAt
       (reel 24 #1: NOISE_SEED 24, 4 octaves, base freq 1.9,
       gain 3.4, bias 0.33) so this plate is the same planet */
    const hash = (ix: number, iy: number, iz: number, seed: number) => {
      let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263)
        ^ Math.imul(iz, 1274126177) ^ Math.imul(seed, 1442695041);
      h = Math.imul(h ^ (h >>> 13), 1103515245);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    const vnoise = (vx: number, vy: number, vz: number, seed: number) => {
      const ix = Math.floor(vx), iy = Math.floor(vy), iz = Math.floor(vz);
      const ax = vx - ix, ay = vy - iy, az = vz - iz;
      const fx = ax * ax * (3 - 2 * ax), fy = ay * ay * (3 - 2 * ay),
        fz = az * az * (3 - 2 * az);
      let v = 0;
      for (let dx = 0; dx < 2; dx++)
        for (let dy = 0; dy < 2; dy++)
          for (let dz = 0; dz < 2; dz++)
            v += (dx ? fx : 1 - fx) * (dy ? fy : 1 - fy) * (dz ? fz : 1 - fz)
              * hash(ix + dx, iy + dy, iz + dz, seed);
      return v;
    };
    let amp = 0.5, freq = 1.9, sum = 0, norm = 0;
    for (let o = 0; o < 4; o++) {
      sum += amp * vnoise(x * freq, y * freq, z * freq, 24 + o * 101);
      norm += amp; amp *= 0.5; freq *= 2.03;
    }
    return Math.min(1, Math.max(0, (sum / norm - 0.5) * 3.4 + 0.33));
  };
  const dots: { x: number; y: number; z: number; land: number }[] = [];
  /* dots stop at 72: sampling to 80 piled a dense cap on the pole
     that read as a hat on the plate globe */
  for (let lat = -72; lat <= 72; lat += 7.5)
    for (let lon = -180 + ((Math.round(lat / 7.5) % 2) ? 4 : 0); lon < 180; lon += 8) {
      const p = proj(lat, lon);
      if (p.z > -0.08) dots.push({ ...p, land: landAt(lat, lon) });
    }
  /* Parallels as projected curves, not straight chords — the chords
     sliced the disc like a layer cake against the curved meridians. */
  const parallel = (lat: number) => {
    const pts: string[] = [];
    for (let lon = -180; lon <= 180; lon += 6) {
      const p = proj(lat, lon);
      if (p.z > -0.02) pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    }
    return pts.join(" ");
  };
  return (
    <figure className="col-globe-fig">
      <svg className="col-globe" viewBox="0 0 320 192" aria-hidden="true">
        <defs>
          <clipPath id="col-globe-clip"><circle cx={cx} cy={cy} r={R} /></clipPath>
        </defs>
        <ellipse className="cg-orbit" cx={cx} cy={cy} rx={ORBIT.rx} ry={ORBIT.ry} transform={`rotate(${ORBIT.tilt} ${cx} ${cy})`} />
        <circle className="cg-disc" cx={cx} cy={cy} r={R} />
        <g clipPath="url(#col-globe-clip)">
          {[-52, -26, 0, 26, 52].map((a) => (
            <ellipse key={a} className="cg-grat" cx={cx} cy={cy} rx={Math.abs(Math.sin((a * Math.PI) / 180)) * R + 0.1} ry={R} />
          ))}
          {/* no 66 parallel: its tight ellipse capped the disc like a
              lid against the converging meridians */}
          {[-44, -22, 0, 22, 44].map((lat) => (
            <polyline key={lat} className="cg-grat" points={parallel(lat)} />
          ))}
          {dots.map((d, i) => {
            const depth = Math.max(0, d.z);
            const landK = Math.min(1, Math.max(0, (d.land - 0.28) / 0.36));
            return (
              <circle key={i} className="cg-dot" cx={d.x} cy={d.y}
                r={(0.7 + landK * 1.25) * (0.55 + depth * 0.6)}
                opacity={(0.16 + landK * 0.62) * (0.35 + depth * 0.75)} />
            );
          })}
        </g>
        <circle className="cg-limb" cx={cx} cy={cy} r={R} />
        {NODES.map((n) => {
          const p = proj(n.lat, n.lon);
          /* MASS PRINTS (wave 132): front area ~ mass anchored
             at the plate; back hollow radius scales to the
             heaviest back-face city (derived, today Orchestrade
             2.4 byte-identical). Loud fill stays categorical. */
          const backMax = Math.max(...NODES
            .filter((m) => proj(m.lat, m.lon).z <= -0.05)
            .map((m) => CITY_MASS[m.id]));
          return p.z > -0.05 ? (
            <g key={n.id}>
              <circle className="cg-halo" cx={p.x} cy={p.y} r={colophonHaloR(n.id)} />
              <circle className={n.plate || n.now ? "cg-city cg-city-loud" : "cg-city"}
                cx={p.x} cy={p.y} r={colophonR(n.id)} opacity={0.55 + Math.max(0, p.z) * 0.45} />
            </g>
          ) : (
            <circle key={n.id} className="cg-city-back" cx={p.x} cy={p.y}
              r={2.4 * Math.sqrt(CITY_MASS[n.id] / backMax)} />
          );
        })}
        {/* orbit packets: slate glass, ice human / azure model rim + dots, as in the hero */}
        <g transform={`translate(${cx + 118} ${cy - 40}) rotate(${packetLean(118, -40, 1).toFixed(2)})`}>
          <rect className="cg-packet cg-packet-h" x={-11} y={-7} width={22} height={14} rx={7} />
          <circle className="cg-packet-dot" cx={-4.5} cy={0} r={1.7} /><circle className="cg-packet-dot" cx={0} cy={0} r={1.7} /><circle className="cg-packet-dot" cx={4.5} cy={0} r={1.7} />
        </g>
        <g transform={`translate(${cx - 112} ${cy + 42}) rotate(${packetLean(-112, 42, -1).toFixed(2)})`}>
          <rect className="cg-packet cg-packet-m" x={-11} y={-7} width={22} height={14} rx={7} />
          <circle className="cg-packet-dot" cx={-4.5} cy={0} r={1.7} /><circle className="cg-packet-dot" cx={0} cy={0} r={1.7} /><circle className="cg-packet-dot" cx={4.5} cy={0} r={1.7} />
        </g>
      </svg>
      
    </figure>
  );
}

/* EIGHT LANES (swarm wave 62): greedy interval colouring of the
   12 real spans (data.ts) — the record runs eight-deep in Jan
   2026, which zone grouping never showed. One bracket per entry
   in its lane, title+idx only (span is the population convention,
   so no duration claim in copy), labels alternating above/below
   within a lane so short segments never collide at 390. Hover or
   focus dims everything not concurrent with the entry and drops
   a line where the record is deepest inside its span (wave 144,
   LANE_DEEP_AT): generated :has() rules, zero
   JS, anchors are the existing #idx- entries. */
const LANE_W = 352;
const LANE_ROW = 36;
const LANE_CHAR = 6.35; /* 10.5px mono advance, for label layout */
function LanesPlate() {
  const [t0, t1] = LANE_DOMAIN;
  const x = (t: number) => 3 + ((t - t0) / (t1 - t0)) * (LANE_W - 6);
  const byId = new Map(NODES.map((n) => [n.id, n]));
  /* label layout per lane: prefer above, flip below on overlap,
     nudge right past a same-side neighbour, clamp to the plate */
  const placed = new Map<string, { lx: number; above: boolean }>();
  for (const ids of LANES) {
    const sides: { end: number }[][] = [[], []];
    for (const id of ids) {
      const n = byId.get(id)!;
      const w = n.title.length * LANE_CHAR;
      const lx0 = Math.max(2, Math.min(x(n.span[0]), LANE_W - w - 2));
      const need = [0, 1].map((side) =>
        sides[side].reduce((m, q) => Math.max(m, q.end + 8), lx0));
      const side = need[1] < need[0] ? 1 : 0;
      const lx = Math.min(need[side], LANE_W - w - 2);
      sides[side].push({ end: lx + w });
      placed.set(id, { lx, above: side === 0 });
    }
  }
  const H = LANES.length * LANE_ROW + 22;
  /* THE YEAR TICK KNOWS THE CROWD (wave 148): the three year
     ticks printed flat 400 while the record they axis is not
     flat — alive at Jan 1 (half-open spans, LANE_EXCLUDED
     fenced): 2025: 2, 2026: 8 (= LANES.length, the plate
     maximum, eight-deep), 2027: 0. Tick ink 400+400*alive/
     LANES.length -> {500, 800, 400}; 2027 is the byte-
     identical anchor, 2026 inks like a plate-maximum title
     because that January is when the record runs deepest. */
  const aliveAt = (yr: number) => NODES.filter((n) =>
    !LANE_EXCLUDED.has(n.id) && n.span[0] <= yr && yr < n.span[1]).length;
  const dimCss = LANES.flat().map((id) =>
    `.idx-lanes:has(a[data-id="${id}"]:hover) a:not([data-conc~="${id}"]),` +
    `.idx-lanes:has(a[data-id="${id}"]:focus-visible) a:not([data-conc~="${id}"]){opacity:.16}`,
  ).join("") +
  /* A MONTH IS NOT A DEGREE (wave 127): concurrent ink grades
     by shared years (laneOpacityOf) — one grouped rule per
     distinct opacity, hover + focus-visible twins; the dim
     rule never matches a concurrent target, self stays 1 */
  [...[...OVERLAP_OF].reduce((groups, [key, ov]) => {
    const [a, b] = key.split("|");
    const op = laneOpacityOf(ov).toFixed(3);
    const sels = groups.get(op) ?? [];
    sels.push(`.idx-lanes:has(a[data-id="${a}"]:hover) a[data-id="${b}"]`,
      `.idx-lanes:has(a[data-id="${a}"]:focus-visible) a[data-id="${b}"]`);
    groups.set(op, sels);
    return groups;
  }, new Map<string, string[]>())]
    .map(([op, sels]) => `${sels.join(",")}{opacity:${op}}`).join("");
  return (
    <figure className="idx-lanes">
      <style>{dimCss}</style>
      <svg viewBox={`0 0 ${LANE_W} ${H}`} role="group"
        aria-label="Index entries as eight concurrent lanes">
        {[2025, 2026, 2027].map((yr) => (
          <g key={yr} className="lane-tick"
            style={{ "--ink-w": 400 + 400 * aliveAt(yr) / LANES.length } as CSSProperties}>
            <line x1={x(yr)} x2={x(yr)} y1={H - 18} y2={H - 13} />
            <text x={yr === 2027 ? LANE_W : x(yr)} y={H - 2}
              textAnchor={yr === 2027 ? "end" : "middle"}>{yr}</text>
          </g>
        ))}
        {/* TAB READS THE THREAD (swarm wave 96): the plate is
            the cover's contents and the entries print in
            JOIN_ORDER, but lane-major render made keyboard/SR
            traversal read a scrambled record (9 of 12 stops
            displaced). Same 12 stops, geometry untouched —
            brackets live in disjoint lanes, so paint order is
            invisible at rest; traversal now walks the thread. */}
        {JOIN_ORDER.map((id) => {
          const lane = LANE_OF.get(id)!;
          const n = byId.get(id)!;
          const top = lane * LANE_ROW;
          const { lx, above } = placed.get(id)!;
          const by = top + 18; /* one baseline per lane: labels flip, bars never do */
          const x1 = x(n.span[0]), x2 = x(Math.min(n.span[1], t1));
          return (
            <a key={id} href={`#idx-${id}`} data-id={id}
              aria-label={`${n.title}, ${n.kind}, ${n.when}`}
              data-conc={[...(CONCURRENT.get(id) ?? [])].join(" ")}
              style={{ "--ink-w": inkW(id) } as CSSProperties}
              className={n.now ? "lane-now-seg" : n.tier === 1 ? "lane-t1" : "lane-t2"}>
              <title>{n.title}</title>
              <line className="lane-now" x1={x(LANE_DEEP_AT.get(id)!)} x2={x(LANE_DEEP_AT.get(id)!)}
                y1={0} y2={LANES.length * LANE_ROW} />
              <path fill="none"
                d={`M${x1} ${by - 4} V${by + 4} M${x1} ${by} H${x2} M${x2} ${by - 4} V${by + 4}`} />
              <text x={lx} y={above ? top + 11 : top + 32}>
                {n.title}
              </text>
            </a>
          );
        })}
      </svg>
    </figure>
  );
}

function IndexSection() {
  /* ARRIVAL ECHOES ITS EVIDENCE (wave 102): arrival marked only
     the arrived entry (:target tick + beacon) while its SEE_ALSO
     neighbours — often screens away in JOIN_ORDER — stayed
     indistinguishable from the honest islands. The graph was
     printed as text and forgotten by page state. Generated
     :has() CSS (the lanes dimCss idiom) from SEE_ALSO lights
     each neighbour's strand dot and its lanes-plate bracket
     while an entry is :target: 9 rules, islands/finale emit
     nothing (absence, not a claim), SEE_ALSO is symmetric by
     construction so the echo never runs one-way. No DOM, no JS,
     no animation — no :target is byte-identical rest, @media
     screen keeps print from echoing even from a hashed URL,
     no-JS :target works (better without JS, like the tick).
     Phone <=920 hides strand dots, so it gets the lanes echo
     plus the existing tick — declared, no invented surface. */
  /* ARRIVAL ECHO GRADES ITS EVIDENCE (swarm wave 121): every
     neighbour echoed at full ink regardless of shared count —
     12 of 16 directed echoes printed strength they did not earn
     (algoverse echoed shared 8/4/3 identically) while its own
     see-also anchors graded the same numbers. Per-neighbour
     rules now grade by evidenceT: t=1 reproduces the old echo
     exactly (ink 100%, shadow .28, weight 700), t=0 prints 45%
     ink, shadow .12, weight 400 — ring + lift still carry it. */
  const echoCss = `@media screen{${[...SEE_ALSO].flatMap(([id, ns]) =>
    ns.map((n) => {
      const t = evidenceT(SHARED_OF.get(`${id}|${n}`)!);
      const ink = `color-mix(in srgb,var(--ink) ${45 + 55 * t}%,var(--muted))`;
      return `.idx-wrap:has(#idx-${id}:target) #idx-${n} .idx-strand-dot{background:${ink};box-shadow:0 0 0 4px rgba(107,167,255,${(0.12 + 0.16 * t).toFixed(3)})}` +
        `.idx-wrap:has(#idx-${id}:target) .idx-lanes a[data-id="${n}"] path{stroke:${ink}}` +
        `.idx-wrap:has(#idx-${id}:target) .idx-lanes a[data-id="${n}"] text{fill:${ink};font-weight:${400 + 300 * t}}`;
    })).join("")}}`;
  return (
    <section id="index" aria-label="Index of papers, roles, and projects">
      <style>{echoCss}</style>
      <div className="idx-wrap">
        <div className="idx-cover">
          <div className="idx-cover-main">
            {/* THE NON-VISUAL INDEX HAS THE SAME STRUCTURE
                (swarm wave 96): heading nav read the name twice
                (h1 hero + this cover h2) and never "Index",
                which sat as a plain span. Index is the h2, the
                cover name a div — .idx-name is class-only CSS
                and preflight zeroes h2 margins, so the rest
                frame is byte-identical; outline reads h1 name
                > h2 Index > h3 entries > h4 skill groups. */}
            <div className="idx-meta-row">
              <h2>Index</h2>
            </div>
            <div className="idx-name">
              BERAT<br /><span>ERCEVIK</span>
            </div>
            <p className="idx-role">Software engineer &amp; <b>LLM researcher.</b></p>
            <p className="idx-about">
              I write software first. And I study how large language models
              behave <em>in the wild</em> — not in a lab, not in a benchmark.
              Across a million real posts, where people say what
              they actually mean. Currently a Software Developer Intern at
              Orchestrade; before that, AI systems at GenPlay AI,
              agent-evaluation research at UC Santa Cruz, and two papers
              (ICML 2026 AIWILD, arXiv) — alongside a 4.0 CS degree
              finishing December 2026.
            </p>
            <div className="idx-linkrows">
              <a href={RESUME_HREF} target="_blank" rel="noreferrer" aria-label="Resume (PDF), opens in new tab">
                <span>Resume</span><b>PDF</b><i aria-hidden="true">↗</i>
              </a>
              <a href={GITHUB_HREF} target="_blank" rel="noreferrer" aria-label="GitHub, github.com/bercev, opens in new tab">
                <span>GitHub</span><b>github.com/bercev</b><i aria-hidden="true">↗</i>
              </a>
              <a href={LINKEDIN_HREF} target="_blank" rel="noreferrer" aria-label="LinkedIn, in/berat-ercevik, opens in new tab">
                <span>LinkedIn</span><b>in/berat-ercevik</b><i aria-hidden="true">↗</i>
              </a>
              <a href={EMAIL_HREF}>
                <span>Email</span><b>{EMAIL}</b><i aria-hidden="true">↗</i>
              </a>
            </div>
          </div>
          <div className="idx-cover-side">
            <figure className="plate-fig">
              {/* tonal bands: one flat ink made the profile read as a
                  blob — background glyphs fade, dense glyphs carry.
                  Seven bands, one per glyph (wave 117): five bands
                  flattened 935/1675 cells — : denser than ·, =
                  denser than -, same ink. Split alphas conserve each
                  old band's count-weighted mean ink exactly
                  (.1299~.13, .4199~.42): modelling gained,
                  brightness not manufactured. */}
              <pre className="ascii" aria-hidden="true">{PORTRAIT.split(/([·]+|[:]+|[-]+|[=]+|\++|#+|@+)/).map((run, i) =>
                !run ? null : /^[·]+$/.test(run) ? <span key={i} className="a0">{run}</span>
                : /^[:]+$/.test(run) ? <span key={i} className="a1">{run}</span>
                : /^[-]+$/.test(run) ? <span key={i} className="a2">{run}</span>
                : /^[=]+$/.test(run) ? <span key={i} className="a3">{run}</span>
                : /^\++$/.test(run) ? <span key={i} className="a4">{run}</span>
                : /^#+$/.test(run) ? <span key={i} className="a5">{run}</span>
                : /^@+$/.test(run) ? <span key={i} className="a6">{run}</span>
                : run)}</pre>
            </figure>
            {/* ONE TABLE OF TITLES (wave 76): the coverage contents
                listed all 14 titles a second time under the plate
                while the lanes plate below the cover listed 12 of
                them again. One table now: lanes (12 real spans)
                plus two quiet finale rows for the invented-span
                pair, so the cover carries exactly 14 unique
                #idx- anchors and every title is printed once. */}
            <nav className="idx-table" aria-label="Index contents">
              <LanesPlate />
              <div className="idx-finale">
                {["skills", "contact"].map((id) => {
                  const n = NODES.find((x) => x.id === id)!;
                  return (
                    <a key={id} href={`#idx-${id}`}
                      style={{ "--ink-w": inkW(id) } as CSSProperties}>
                      <b>{n.title}</b>
                      <small>{n.kind}</small>
                      <i aria-hidden="true">↓</i>
                    </a>
                  );
                })}
              </div>
            </nav>
          </div>
        </div>


        {/* JOIN ORDER (swarm wave 66): five zone sections deleted —
            entries print in the order they joined the thread
            (data.ts JOIN_ORDER), so the five genre registers switch
            9 of 11 steps instead of reading as uniform blocks, and
            the current role lands as the latest turn. Toolbox +
            Say hello pin as finale (non-events, no join claim). */}
        <div className="idx-thread-list">
          {THREAD_ORDER.map((id) => (
            <Entry key={id} n={NODES.find((n) => n.id === id)!} />
          ))}
        </div>

        <div className="idx-close">
          <div>
            <div className="idx-close-name">BERAT<br /><span className="surname">ERCEVIK</span><span className="dot" /></div>
            <p>The fastest way to reach me is email — I read everything that comes through it.</p>
            {/* No link row here: Say hello, directly above, carries
                the finale's one set of buttons (see Entry). */}
            {/* The strand, at rest: on desktop the colophon plate ran
                ~250px past the email line, leaving the left column a
                dead void above the signature. The human/model pair
                that orbits the hero globe closes the Index here —
                two bubbles on one dotted arc, anchored with the
                signature to the plate's base line. Desktop only:
                stacked, the column has no void to fill. */}
            <svg className="close-strand" viewBox="0 0 640 150" aria-hidden="true">
              <line className="cs-ground" x1="0" y1="118" x2="640" y2="118" />
              <path className="cs-arc" d="M92 92 Q320 -6 548 92" />
              <path className="cs-arc cs-arc-back" d="M92 104 Q320 146 548 104" />
              <g>
                <rect className="cs-bubble cs-bubble-h" x="54" y="58" width="76" height="34" rx="17" />
                <path className="cs-tail-h" d="M83 90 L92 105 L101 90 Z" />
                <circle className="cs-dot-h" cx="78" cy="75" r="4.4" />
                <circle className="cs-dot-h" cx="92" cy="75" r="4.4" />
                <circle className="cs-dot-h" cx="106" cy="75" r="4.4" />
                <circle className="cs-human" cx="92" cy="118" r="6" />
              </g>
              <g>
                <rect className="cs-bubble cs-bubble-m" x="510" y="58" width="76" height="34" rx="17" />
                <path className="cs-tail-m" d="M539 90 L548 105 L557 90 Z" />
                <circle className="cs-dot-m" cx="534" cy="75" r="4.4" />
                <circle className="cs-dot-m" cx="548" cy="75" r="4.4" />
                <circle className="cs-dot-m" cx="562" cy="75" r="4.4" />
                <circle className="cs-model" cx="548" cy="118" r="6" />
              </g>
              <circle className="cs-packet" cx="320" cy="43" r="5" />
                </svg>
            <div className="sig">— berat ercevik, santa cruz</div>
          </div>
          {/* Colophon plate, mirroring the cover's Fig. 00 plate: the
              closing's right half was empty void next to BERAT.
              Wave 73 deleted its 5-row counts dl — every row
              duplicated print elsewhere (entries/zones/papers/
              span/base); the globe at rest closes the book alone. */}
          <aside className="idx-colophon" aria-label="Index colophon">
            <ColophonGlobe />
          </aside>
        </div>
      </div>
    </section>
  );
}

export default function Experimental() {
  return (
    <>
      <a className="skip" href="#index">Skip to index</a>
      <main id="main">
        <MapPage />
        <IndexSection />
      </main>
      <footer>
        <span>© 2026 Berat Ercevik</span>
        <span>Santa Cruz, California</span>
        <CalmButton asChild size="md" tint={0.42}><a href="#map">Back to globe</a></CalmButton>
      </footer>
    </>
  );
}
