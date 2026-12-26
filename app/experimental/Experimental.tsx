/* Globe + Index /experimental (globe direction 2026-12-13). The globe
   is the interactive layer (./MapPage, client); below it, this server
   component renders the full Index — numbered entries, hairlines,
   figure captions, the green @GrokSet plate — which doubles as the
   accessible / no-JS / print path through everything on the globe.
   Content comes from ./data, shared with the map nodes. */
import MapPage from "./MapPage";
import { BibButton } from "./islands";
// Direct file imports, not the barrel: across the server/client boundary
// the barrel's re-exports defeat tree-shaking and pulled every glass
// component into the page chunk (136KB -> 260KB raw).
import { CalmButton } from "./CalmButton";
import {
  CONCURRENT, DEPARTURES, EMAIL, EMAIL_HREF, GITHUB_HREF,
  JOIN_DEPTH, JOIN_ORDER,
  LANE_DOMAIN, LANE_MAX_AT, LANE_MAX_CONCURRENT, LANES, LINKS,
  LINKEDIN_HREF, NODES, PORTRAIT, SEAM_SHARED, SEAM_STRONG_MIN,
  RESUME_HREF, RESULT_META, SEE_ALSO, SKILLS, SPAN_BRACKET, printedSkyline, tagClass, tagRegister, type MapNode,
} from "./data";

/* The entry's city as a skyline strip, flattened into the Index's
   right column so the ghost numeral sits over the place it
   numbers. PRINTED CITY (swarm wave 81): entry skylines were
   coordinate-seed noise (8-10 towers, heights normalised to a
   cap) while the globe's cities already stood on real content
   since wave 49 — the same city printed two ways. With a node,
   one tower per content item (body, tags, authors — papers 14,
   contact 3), heights absolute 14-40 from printedSkyline in
   data.ts, never renormalised: a sparse entry is a low town, a
   paper is a skyline, the beacon stands on the longest item.
   Seed survives only for tone/windows/trees. District skylines
   (Toolbox skill groups, no node) keep the seeded path. */
function Skyline({ seed: seedIn, className = "", ground = false, node }:
  { seed: number; className?: string; ground?: boolean; node?: MapNode }) {
  let seed = seedIn;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const towers: { x: number; w: number; h: number; tone: number }[] = [];
  if (node) {
    const heights = printedSkyline(node);
    const slot = Math.min(34, 236 / heights.length);
    const startX = (248 - slot * heights.length) / 2;
    heights.forEach((h, i) => {
      towers.push({ x: startX + i * slot + 1.5, w: slot - 3, h,
        tone: Math.floor(rand() * 3) });
    });
  } else {
    let x = 6;
    while (x < 226) {
      const w = 12 + rand() * 16;
      towers.push({ x, w, h: 14 + rand() * 34, tone: Math.floor(rand() * 3) });
      x += w + 3 + rand() * 6;
    }
  }
  const tallest = towers.reduce((a, b) => (b.h > a.h ? b : a), towers[0]);
  /* Beacon headroom: tower heights run to 48 in a 58-tall viewBox
     with the ground at 52, so the mast (top 44-h) and beacon
     (cy 42.5-h, r 2.6) sat above the box — 13 of 14 entry
     skylines shipped with the beacon clipped clean off, only a
     mast stub showing. Normalise heights so the tallest roof
     leaves room for mast + beacon (h <= 39 puts the beacon top
     at y 0.9); the target varies 36-39 by seed so skylines do
     not all stamp at one tallest height, and relative shape
     is preserved. */
  /* node skylines are absolute (printed city): hs 1, heights
     stand as content made them — renormalising would make
     every entry stamp at the same tallest roof again */
  const capH = 36 + (seedIn % 4);
  if (tallest.h > capH) {
    const hs = node ? 1 : capH / tallest.h;
    for (const t of towers) t.h *= hs;
  }
  return (
    <svg className={`idx-skyline ${className}`} viewBox="0 0 248 58" aria-hidden="true"
      preserveAspectRatio={ground ? "xMidYMax meet" : undefined}>
      {/* cast shadow pooling under the cluster, thrown right of the
          upper-left light the globe cities use */}
      <ellipse className="sky-shadow" cx={130} cy={53.6} rx={118} ry={2.4} />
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
                <rect key={`${r}-${c}`} className={(r + c + i) % 4 === 0 ? "sky-win sky-win-g" : "sky-win"}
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
      <line className="sky-ground" x1={0} y1={52.6} x2={248} y2={52.6} />
      {/* plaza trees: clustered canopy, not one saturated
          lollipop circle per trunk — three overlapping muted
          blobs at seeded sizes read as foliage against the
          sandstone, a single perfect disc read as a map pin */}
      {[28, 96, 168, 228].map((tx, ti) => {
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

/* The ghost numeral as a coordinate plate: a flattened graticule
   behind the outline digits with the entry's city plotted at its
   real lat/lon (crosshairs to the plate edges, like a chart fix).
   The numeral's interior was dead paper; now every entry's right
   column shows where on the planet above it lives, and no two
   plates plot the same point. */
function MeridianPlate({ lat, lon }: { lat: number; lon: number }) {
  const W = 304, H = 172;
  /* Plot inside a PAD margin: edge-to-edge plotting put extreme
     cities' r=9 halo past the plate edge (Algoverse 172W sheared
     2px, Say hello 68N/168W sat in the corner) and the column's
     overflow clipped it. PAD clears halo + stroke on both axes. */
  const PAD = 12;
  const x = PAD + ((lon + 180) / 360) * (W - 2 * PAD);
  const y = PAD + ((78 - Math.max(-72, Math.min(78, lat))) / 156) * (H - 2 * PAD);
  return (
    <svg className="idx-meridian" viewBox={`0 0 ${W} ${H}`} aria-hidden="true"
      preserveAspectRatio="none">
      {/* parallels, equator a step stronger */}
      {[-60, -30, 0, 30, 60].map((la) => {
        const py = ((78 - la) / 156) * H;
        return <line key={la} className={la === 0 ? "mer-eq" : "mer-line"}
          x1={0} y1={py} x2={W} y2={py} />;
      })}
      {/* meridians bowed like the globe's, straight only at centre */}
      {[-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150].map((lo) => {
        const mx = ((lo + 180) / 360) * W;
        const bow = ((mx - W / 2) / (W / 2)) * 26;
        return <path key={lo} className="mer-line" fill="none"
          d={`M${mx} 0 Q${mx + bow} ${H / 2} ${mx} ${H}`} />;
      })}
      {/* chart-fix crosshairs through the city */}
      <line className="mer-cross" x1={x} y1={0} x2={x} y2={H} />
      <line className="mer-cross" x1={0} y1={y} x2={W} y2={y} />
      <circle className="mer-halo" cx={x} cy={y} r={9} />
      <circle className="mer-dot" cx={x} cy={y} r={3.6} />
    </svg>
  );
}

/* The Strand (swarm, 2026-12-22): the plate's two-voice thread
   escapes its specimen box and braids down the Index gutter —
   ice human, azure model, crossing through every entry, knotting
   at each entry border so segments join into one conversation.
   Entries with a real cross-link (LINKS) wear a double-ring node:
   the braid jumps there, the way the globe arcs do. Static,
   aria-hidden, no JS; the plate thread already teaches the
   language, so no legend and no copy. */
function Strand({ id }: { id: string }) {
  const linked = LINKS.some(([a, b]) => a === id || b === id);
  return (
    <svg className="idx-strand" aria-hidden="true" viewBox="0 0 18 100"
      preserveAspectRatio="none">
      <path className="strand-h" fill="none" vectorEffect="non-scaling-stroke"
        d="M9 0 C16 8 16 17 9 25 C2 33 2 42 9 50 C16 58 16 67 9 75 C2 83 2 92 9 100" />
      <path className="strand-m" fill="none" vectorEffect="non-scaling-stroke"
        d="M9 0 C2 8 2 17 9 25 C16 33 16 42 9 50 C2 58 2 67 9 75 C16 83 16 92 9 100" />
      {linked && <circle className="strand-link" cx="9" cy="50" r="4.6"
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
    <article className={`idx-entry genre-${n.zone}${n.plate ? " plate" : ""}${n.id === "skills" ? " skills" : ""}${seamClass}`} id={`idx-${n.id}`}>
      <Strand id={n.id} />
      <span className="idx-strand-dot" aria-hidden="true" />
      <div className="idx-num">{n.idx}
        {/* OVERLAP BRACKETS (wave 79): margin bracket at the
            numeral column's right edge — hairline track the
            entry height, dithered segment at the entry's real
            span on LANE_DOMAIN (data.ts SPAN_BRACKET). Finale
            entries have no bracket. Decorative apparatus like
            the depth dots; dates live in the kicker. */}
        {SPAN_BRACKET.has(n.id) && (
          <span className="idx-bracket" aria-hidden="true">
            <i style={{
              top: `${SPAN_BRACKET.get(n.id)!.top}%`,
              height: `${SPAN_BRACKET.get(n.id)!.height}%`,
            }} />
          </span>
        )}
        {/* JOIN ORDER (wave 66): one dot per entry already speaking
            when this one joined the thread — the numeral column
            shows the conversation it walked into. Finale entries
            (Toolbox, Say hello) make no join claim, no dots. */}
        {JOIN_DEPTH.has(n.id) && (
          <span className="idx-depth" role="img"
            aria-label={`joined with ${JOIN_DEPTH.get(n.id)} already speaking`}>
            {Array.from({ length: JOIN_DEPTH.get(n.id)! }, (_, i) => (
              <i key={i} aria-hidden="true" />
            ))}
          </span>
        )}
      </div>
      <div className="idx-main">
        <h3>
          {n.link ? (
            <a href={n.link.href} target={n.link.href.startsWith("mailto") ? undefined : "_blank"} rel="noreferrer">
              {n.title}
              <i aria-hidden="true">↗</i>
            </a>
          ) : (
            n.title
          )}
          {n.now && <span className="now-chip">NOW</span>}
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
        <div className="idx-when">
          <span className="seg">{n.kind}</span>
          <span className="idx-when-rest">
            <span className="idx-sep"> · </span>
            {n.when.split(" · ").map((seg, i) =>
              i === 0 ? (
                <span key={seg} className="seg">{seg}</span>
              ) : (
                <span key={seg}> <span className="seg">· {seg}</span></span>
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
        {/* DEPARTURES (wave 73): departed entries name the next
            entry to join at/after their end (data.ts DEPARTURES)
            — one quiet mono line under the kicker, contents link
            grammar (cnum + title, #idx- anchor). GenPlay, the
            last departure, has no next join and says so. No
            dates: the kicker carries them. */}
        {DEPARTURES.has(n.id) && (() => {
          const nextId = DEPARTURES.get(n.id);
          const next = nextId ? NODES.find((m) => m.id === nextId) : null;
          return (
            <div className="idx-departure">
              {next ? (
                <>next to join →{" "}
                  <a href={`#idx-${next.id}`}>
                    <span className="cnum">{next.idx}</span> {next.title}
                  </a>
                </>
              ) : (
                "last departure"
              )}
            </div>
          );
        })()}
        {/* SEE ALSO (wave 88): the evidence graph, printed —
            departure grammar exactly, refs ordered shared-desc
            then idx, no count numerals. Islands (trustd/
            retention/discord) get no line. Phone shows idx-only
            refs (CSS hides titles <=560; idx is the citation,
            title lives at the target); print keeps full titles. */}
        {SEE_ALSO.has(n.id) && (
          <div className="idx-seealso">
            see also{" "}
            {SEE_ALSO.get(n.id)!.map((id, i) => {
              const m = NODES.find((x) => x.id === id)!;
              return (
                <span key={id}>
                  {i > 0 && " · "}
                  <a href={`#idx-${m.id}`}>
                    <span className="cnum">{m.idx}</span>
                    <span className="idx-seealso-title"> {m.title}</span>
                  </a>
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
                    its own seeded skyline over ruled, numbered rows —
                    the plain three-column list was the one Index entry
                    with no city on it. */}
                <Skyline className="skill-skyline" ground
                  seed={[...s.head].reduce((a, c) => a + c.charCodeAt(0) * 31, 7) + ci * 977} />
                <h3>{s.head}<span>{String(s.items.length).padStart(2, "0")}</span></h3>
                <ul>
                  {s.items.map((i, j) => (
                    <li key={i}><span className="sk-num">{String(j + 1).padStart(2, "0")}</span>{i}</li>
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
            <pre className="fig-wide" aria-hidden="true">{`LIKES    ▓▓▓▓▓▓▓▓······························  −8.3%
REPLIES  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓  −37.5%`}</pre>
            {/* narrow rendering: the 54-char line is 414px at 12.5px
                mono vs a 254px plate at 360 — the −8.3%/−37.5%
                labels sat off-plate behind overflow-x:auto. Same
                ratio (8.3/37.5 ≈ 4/18 cells), labels on-plate. */}
            <pre className="fig-narrow" aria-hidden="true">{`LIKES    ▓▓▓▓··············  −8.3%
REPLIES  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓  −37.5%`}</pre>
            <figcaption>Fig. 02 — Grok posts vs. comparison, engagement difference</figcaption>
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
                  {t}{r.count > 1 && <sup>×{r.count}</sup>}
                </span>
              );
            })}
          </div>
        )}
        {n.id === "contact" ? (
          <div className="idx-links idx-close-links">
            <CalmButton asChild size="lg" tint={0.42} className="font-semibold"><a className="close-primary" href={EMAIL_HREF}>Send a message</a></CalmButton>
            <CalmButton asChild size="md" tint={0.42}><a href={RESUME_HREF} target="_blank" rel="noreferrer">Resume</a></CalmButton>
            <CalmButton asChild size="md" tint={0.42}><a href={GITHUB_HREF} target="_blank" rel="noreferrer">GitHub</a></CalmButton>
            <CalmButton asChild size="md" tint={0.42}><a href={LINKEDIN_HREF} target="_blank" rel="noreferrer">LinkedIn</a></CalmButton>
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
                <a href={n.link.href} target={n.link.href.startsWith("mailto") ? undefined : "_blank"} rel="noreferrer">
                  {n.link.label}
                </a>
              </CalmButton>
            )}
            {n.bib && <BibButton bib={n.bib} tint={n.plate ? 0.16 : 0.42} />}
          </div>
        )}
      </div>
      {/* Wide screens: ghost numeral fills the entry's empty right
          column — same outline treatment as the cover's ERCEVIK.
          At 1100px and below the column is not empty (the skyline
          sat on top of prose lines at 921-1100, and under 920 the
          whole city vanished), so CSS reflows this block into an
          entry footer: skyline + coordinates, numeral/thread out.
          Decorative; the real number is .idx-num. */}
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
            <span className="th-b h" style={{ width: "44%" }}><i /><span className="th-lines"><b style={{ width: "78%" }} /></span></span>
            <span className="th-b m" style={{ width: "66%" }}><i /><span className="th-lines"><b style={{ width: "84%" }} /><b style={{ width: "44%" }} /></span></span>
          </div>
        )}
        <span className="idx-numwrap">
          <MeridianPlate lat={n.lat} lon={n.lon} />
          <span className="idx-ghost-num">{n.idx}</span>
        </span>
        <Skyline seed={Math.abs(Math.round(n.lat * 131 + n.lon * 17)) + 7} node={n} />
        {/* The entry's city coordinates on the globe above — the
            Index's right column stops being pure decoration and
            points back at where this entry lives on the planet. */}
        <span className="idx-coords">
          <i />
          {Math.abs(n.lat).toFixed(0)}°{n.lat >= 0 ? "N" : "S"} ·{" "}
          {Math.abs(n.lon).toFixed(0)}°{n.lon >= 0 ? "E" : "W"}
        </span>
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
        <ellipse className="cg-orbit" cx={cx} cy={cy} rx={128} ry={36} transform={`rotate(-16 ${cx} ${cy})`} />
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
          return p.z > -0.05 ? (
            <g key={n.id}>
              <circle className="cg-halo" cx={p.x} cy={p.y} r={n.plate ? 10 : 7} />
              <circle className={n.plate || n.now ? "cg-city cg-city-loud" : "cg-city"}
                cx={p.x} cy={p.y} r={n.plate ? 4.6 : 3.7} opacity={0.55 + Math.max(0, p.z) * 0.45} />
            </g>
          ) : (
            <circle key={n.id} className="cg-city-back" cx={p.x} cy={p.y} r={2.4} />
          );
        })}
        {/* orbit packets: slate glass, ice human / azure model rim + dots, as in the hero */}
        <g transform={`translate(${cx + 118} ${cy - 40}) rotate(-16)`}>
          <rect className="cg-packet cg-packet-h" x={-11} y={-7} width={22} height={14} rx={7} />
          <circle className="cg-packet-dot" cx={-4.5} cy={0} r={1.7} /><circle className="cg-packet-dot" cx={0} cy={0} r={1.7} /><circle className="cg-packet-dot" cx={4.5} cy={0} r={1.7} />
        </g>
        <g transform={`translate(${cx - 112} ${cy + 42}) rotate(-16)`}>
          <rect className="cg-packet cg-packet-m" x={-11} y={-7} width={22} height={14} rx={7} />
          <circle className="cg-packet-dot" cx={-4.5} cy={0} r={1.7} /><circle className="cg-packet-dot" cx={0} cy={0} r={1.7} /><circle className="cg-packet-dot" cx={4.5} cy={0} r={1.7} />
        </g>
      </svg>
      <figcaption>Fig. 03 — The globe, at rest. {NODES.length} cities.</figcaption>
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
   a now-line through its midpoint: generated :has() rules, zero
   JS, anchors are the existing #idx- entries. */
const LANE_W = 352;
const LANE_ROW = 36;
const LANE_CHAR = 6.35; /* 10.5px mono advance, for label layout */
function LanesPlate() {
  const [t0, t1] = LANE_DOMAIN;
  const x = (t: number) => 3 + ((t - t0) / (t1 - t0)) * (LANE_W - 6);
  const byId = new Map(NODES.map((n) => [n.id, n]));
  const month = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL",
    "AUG", "SEP", "OCT", "NOV", "DEC"][
    Math.min(11, Math.floor((LANE_MAX_AT % 1) * 12))];
  /* label layout per lane: prefer above, flip below on overlap,
     nudge right past a same-side neighbour, clamp to the plate */
  const placed = new Map<string, { lx: number; above: boolean }>();
  for (const ids of LANES) {
    const sides: { end: number }[][] = [[], []];
    for (const id of ids) {
      const n = byId.get(id)!;
      const w = `${n.idx} ${n.title}`.length * LANE_CHAR;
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
  const dimCss = LANES.flat().map((id) =>
    `.idx-lanes:has(a[data-id="${id}"]:hover) a:not([data-conc~="${id}"]),` +
    `.idx-lanes:has(a[data-id="${id}"]:focus-visible) a:not([data-conc~="${id}"]){opacity:.16}`,
  ).join("");
  return (
    <figure className="idx-lanes">
      <style>{dimCss}</style>
      <div className="fig-head">
        <b>FIG. 01</b>
        <span>{LANES.length} LANES · {LANE_MAX_CONCURRENT} AT ONCE · {month} {Math.floor(LANE_MAX_AT)}</span>
      </div>
      <svg viewBox={`0 0 ${LANE_W} ${H}`} role="group"
        aria-label="Index entries as eight concurrent lanes">
        {[2025, 2026, 2027].map((yr) => (
          <g key={yr} className="lane-tick">
            <line x1={x(yr)} x2={x(yr)} y1={H - 18} y2={H - 13} />
            <text x={yr === 2027 ? LANE_W : x(yr)} y={H - 2}
              textAnchor={yr === 2027 ? "end" : "middle"}>{yr}</text>
          </g>
        ))}
        {LANES.map((ids, lane) => ids.map((id) => {
          const n = byId.get(id)!;
          const top = lane * LANE_ROW;
          const { lx, above } = placed.get(id)!;
          const by = top + 18; /* one baseline per lane: labels flip, bars never do */
          const x1 = x(n.span[0]), x2 = x(Math.min(n.span[1], t1));
          return (
            <a key={id} href={`#idx-${id}`} data-id={id}
              data-conc={[...(CONCURRENT.get(id) ?? [])].join(" ")}
              className={n.now ? "lane-now-seg" : n.tier === 1 ? "lane-t1" : "lane-t2"}>
              <title>{`${n.idx} ${n.title}`}</title>
              <line className="lane-now" x1={(x1 + x2) / 2} x2={(x1 + x2) / 2}
                y1={0} y2={LANES.length * LANE_ROW} />
              <path fill="none"
                d={`M${x1} ${by - 4} V${by + 4} M${x1} ${by} H${x2} M${x2} ${by - 4} V${by + 4}`} />
              <text x={lx} y={above ? top + 11 : top + 32}>
                {n.idx} {n.title}
              </text>
            </a>
          );
        }))}
      </svg>
    </figure>
  );
}

function IndexSection() {
  return (
    <section id="index" aria-label="Index of papers, roles, and projects">
      <div className="idx-wrap">
        <div className="idx-cover">
          <div className="idx-cover-main">
            <div className="idx-meta-row">
              <span><b>06</b> Index</span>
              <span>2024 — 2026</span>
            </div>
            <h2 className="idx-name">
              BERAT<br /><span>ERCEVIK</span>
            </h2>
            <p className="idx-role">Software engineer &amp; <b>LLM researcher.</b></p>
            <p className="idx-about">
              I write software first. And I study how large language models
              behave <em>in the wild</em> — not in a lab, not in a benchmark.
              Across millions of real conversations, where people say what
              they actually mean. Currently a Software Developer Intern at
              Orchestrade; before that, AI systems at GenPlay AI,
              agent-evaluation research at UC Santa Cruz, and two papers
              (ICML 2026 AIWILD, arXiv) — alongside a 4.0 CS degree
              finishing December 2026.
            </p>
            <div className="idx-linkrows">
              <a href={RESUME_HREF} target="_blank" rel="noreferrer">
                <span>Resume</span><b>PDF</b><i>↗</i>
              </a>
              <a href={GITHUB_HREF} target="_blank" rel="noreferrer">
                <span>GitHub</span><b>github.com/bercev</b><i>↗</i>
              </a>
              <a href={LINKEDIN_HREF} target="_blank" rel="noreferrer">
                <span>LinkedIn</span><b>in/berat-ercevik</b><i>↗</i>
              </a>
              <a href={EMAIL_HREF}>
                <span>Email</span><b>{EMAIL}</b><i>↗</i>
              </a>
            </div>
          </div>
          <div className="idx-cover-side">
            <figure className="plate-fig">
              <div className="fig-head"><b>FIG. 00</b></div>
              {/* tonal bands: one flat ink made the profile read as a
                  blob — background glyphs fade, dense glyphs carry.
                  Five bands, not three: # and @ shared the darkest
                  ink, so the hair/face mass flattened into one
                  silhouette with no modelling inside it. */}
              <pre className="ascii" aria-hidden="true">{PORTRAIT.split(/([·:]+|[-=]+|\++|#+|@+)/).map((run, i) =>
                !run ? null : /^[·:]+$/.test(run) ? <span key={i} className="a0">{run}</span>
                : /^[-=]+$/.test(run) ? <span key={i} className="a1">{run}</span>
                : /^\++$/.test(run) ? <span key={i} className="a2">{run}</span>
                : /^#+$/.test(run) ? <span key={i} className="a3">{run}</span>
                : /^@+$/.test(run) ? <span key={i} className="a4">{run}</span>
                : run)}</pre>
              <figcaption>Self-portrait, in profile. ASCII rendering, 64 columns.</figcaption>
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
                    <a key={id} href={`#idx-${id}`}>
                      <span className="cnum">{n.idx}</span>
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
          {[...JOIN_ORDER, "skills", "contact"].map((id) => (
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
              <text className="cs-label" x="92" y="142" textAnchor="middle">HUMAN</text>
              <text className="cs-label" x="548" y="142" textAnchor="middle">MODEL</text>
            </svg>
            <div className="sig">— berat ercevik, santa cruz</div>
          </div>
          {/* Colophon plate, mirroring the cover's Fig. 00 plate: the
              closing's right half was empty void next to BERAT.
              Wave 73 deleted its 5-row counts dl — every row
              duplicated print elsewhere (entries/zones/papers/
              span/base); the globe at rest closes the book alone. */}
          <aside className="idx-colophon" aria-label="Index colophon">
            <div className="fig-head"><b>COLOPHON</b><span>END OF INDEX</span></div>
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
