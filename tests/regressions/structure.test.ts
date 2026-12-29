/* Mistakes #4/#7/#10/#11/#12: overflow-x:hidden breaking sticky,
   deploy config drift, classList state wipes, GlassBadge-as-tag, and
   /experimental leaking into root homepage code. */
import { describe, it } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  EXPERIMENTAL_FILES,
  ROOT,
  exists,
  read,
  stripComments,
  violation,
  walk,
} from "./helpers";

/* 2026-12-26 ferrofluid + deslop supersession (#206): the world
   body is the WebGL fluid in Ferrofluid.ts under the 2D canvas;
   the dither-dot body (dot loop, body gradient disc, graticule,
   longitude dial) is deleted, and numbering / coordinate readouts
   / hero stats are deleted from the JSX. Checks that pinned the
   dot material now pin the fluid invariant instead — replaced,
   never weakened to pass. */
const mapSrc = () => stripComments(read("app/experimental/MapPage.tsx"));
const fluidSrc = () => stripComments(read("app/experimental/Ferrofluid.ts"));
const expSrc = () => stripComments(read("app/experimental/Experimental.tsx"));
const noDotBody = (s: string) =>
  !s.includes("d.coast *") &&
  !s.includes("const body = ctx.createLinearGradient(cx") &&
  !s.includes("for (let lat = -60; lat <= 60; lat += 20)") &&
  !s.includes("const centreLon = -rot.current.yaw / D2R;") &&
  !s.includes("const fRadius = R * 0.3;");

describe("overflow-x must not break position:sticky", () => {
  it("every overflow-x:hidden is immediately overridden by clip", () => {
    for (const file of ["app/experimental/experimental.css", "app/globals.css"]) {
      const css = stripComments(read(file));
      for (const m of css.matchAll(/overflow-x:\s*hidden/g)) {
        const after = css.slice(m.index, m.index + 60);
        if (!/overflow-x:\s*clip/.test(after))
          violation(
            "overflow-x:hidden without clip override (breaks position:sticky)",
            "use overflow-x:clip (keep hidden only as the line before clip for old browsers)",
            file,
          );
      }
    }
  });
});

describe("deploy config paused", () => {
  it("vercel.json absent or byte-identical to the approved ignoreCommand", () => {
    if (!exists("vercel.json")) return;
    const approved =
      '{"$schema":"https://openapi.vercel.sh/vercel.json","ignoreCommand":"if [ -z \\"$VERCEL_GIT_COMMIT_REF\\" ] || [ \\"$VERCEL_GIT_COMMIT_REF\\" = \\"main\\" ]; then exit 1; else exit 0; fi"}';
    if (read("vercel.json").trim() !== approved)
      violation(
        "vercel.json changed",
        "restore it byte-for-byte — deploy config is paused; changes need explicit owner direction",
        "vercel.json",
      );
  });
});

describe("React state, not classList (experimental UI)", () => {
  it("no classList add/remove/toggle under app/experimental", () => {
    for (const file of EXPERIMENTAL_FILES) {
      if (/classList\.(add|remove|toggle)/.test(stripComments(read(file))))
        violation(
          "classList mutation in React-owned UI (re-render wipes it)",
          "hold the state in useState and derive className from it",
          file,
        );
    }
  });
});

describe("GlassBadge is not a tag", () => {
  it("no GlassBadge usage outside vendored code", () => {
    const files = [
      ...walk("app", [".tsx", ".ts"]),
      ...walk("components", [".tsx", ".ts"]).filter(
        (f) => !f.startsWith("components/liquid-glass/"),
      ),
    ];
    for (const file of files) {
      if (/\bGlassBadge\b/.test(stripComments(read(file))))
        violation(
          "GlassBadge used outside vendored code (fixed-width marquee drop)",
          "use a GlassCard chip for tags; GlassBadge is a marquee, not a tag",
          file,
        );
    }
  });
});

describe("/experimental stays isolated from root homepage code", () => {
  it("no imports from root sections/terminal/page", () => {
    for (const file of EXPERIMENTAL_FILES) {
      const src = stripComments(read(file));
      for (const m of src.matchAll(/from\s+["']([^"']+)["']/g)) {
        if (/components\/(sections|terminal)|app\/page/.test(m[1]))
          violation(
            `/experimental imports root code "${m[1]}"`,
            "keep /experimental self-contained (data.ts + liquid-glass); " +
              "root design changes only on explicit owner direction",
            file,
          );
      }
    }
  });
});

describe("backdrop surname E clears the globe limb", () => {
  /* Mistake #13, repeated 2026-12-14/15: the planet occludes the
     middle of BERAT ERCEVIK, and at desktop widths the limb ate
     ERCEVIK's E stem so the backdrop read "FRCEVIK" (measured at
     1024 and 1440). The fix is geometry, not taste: a step smaller
     type, a wide surname gap (mostly hidden behind the planet),
     and padding that keeps BERAT's B put. These floors encode the
     measured clearance; shrinking the gap or growing the type
     re-buries the stem. */
  const css = stripComments(read("app/experimental/experimental.css"));
  const band = (marker: string) => {
    const i = css.indexOf(marker);
    if (i < 0) violation(`missing ${marker} band`, "restore the backdrop-name band", "app/experimental/experimental.css");
    const rest = css.slice(i + marker.length);
    const end = rest.indexOf("@media");
    return end < 0 ? rest : rest.slice(0, end);
  };
  const num = (src: string, re: RegExp, what: string) => {
    const m = src.match(re);
    if (!m) violation(`backdrop name: no ${what}`, "keep font-size/padding-left/margin-left explicit in the band", "app/experimental/experimental.css");
    return parseFloat(m![1]);
  };
  /* Modelled glyph positions (measured em widths: BERAT 3.55em,
     ERCEVIK 4.35em). The element centres with padding-left, so
     B = (w - pad - text)/2 + pad. 2026-12-17: the old proxy
     floors (pad>=9, gap>=1.9) passed while K sat 19px from the
     right edge at 1440 against B's 155px — surname read clipped.
     Model B, E stem, and K margin directly. */
  const model = (fontVw: number, padVw: number, gapEm: number, w: number) => {
    const fontPx = Math.min(160, (fontVw * w) / 100);
    const text = (3.55 + gapEm + 4.35) * fontPx;
    const padPx = (padVw * w) / 100;
    const bX = (w - padPx - text) / 2 + padPx;
    const eX = bX + (3.55 + gapEm) * fontPx;
    return { bX, eX, kMargin: w - (eX + 4.35 * fontPx) };
  };
  it("desktop band keeps the E stem clear of the limb and K off the edge", () => {
    const b = band("@media (min-width:1025px)");
    const font = num(b, /\.globe-name\{font-size:([\d.]+)vw/, "font-size");
    const pad = num(b, /padding-left:([\d.]+)vw/, "padding-left");
    const gap = num(b, /\.globe-name \.cy\{margin-left:(?:calc\()?([\d.]+)em/, "surname margin-left");
    for (const w of [1101, 1280, 1440, 1920]) {
      const { bX, eX, kMargin } = model(font, pad, gap, w);
      if (eX / w < 0.59 || kMargin < 32 || bX < 100)
        violation(
          `backdrop name at ${w}px: B=${Math.round(bX)} E=${(eX / w).toFixed(3)}w K-margin=${Math.round(kMargin)}px (font=${font}vw pad=${pad}vw gap=${gap}em) buries the E stem or clips the K`,
          "modelled E stem >=.59w, K margin >=32px, B >=100px at 1101/1280/1440/1920 in the min-width:1025px band",
          "app/experimental/experimental.css",
        );
    }
  });
  it("921-1100 band keeps the E stem clear of the limb and K off the edge", () => {
    const b = band("@media (min-width:921px) and (max-width:1100px)");
    const font = num(b, /\.globe-name\{font-size:([\d.]+)vw/, "font-size");
    const pad = num(b, /padding-left:([\d.]+)vw/, "padding-left");
    const gap = num(b, /\.globe-name \.cy\{margin-left:(?:calc\()?([\d.]+)em/, "surname margin-left");
    for (const w of [921, 1024, 1100]) {
      const { bX, eX, kMargin } = model(font, pad, gap, w);
      if (eX / w < 0.64 || kMargin < 32 || bX < 140)
        violation(
          `backdrop name at ${w}px: B=${Math.round(bX)} E=${(eX / w).toFixed(3)}w K-margin=${Math.round(kMargin)}px (font=${font}vw pad=${pad}vw gap=${gap}em) buries the E stem or clips the K`,
          "modelled E stem >=.64w, K margin >=32px, B >=140px at 921/1024/1100 in the 921-1100px band",
          "app/experimental/experimental.css",
        );
    }
  });
  it("761-920 wide-aspect band keeps the E stem clear of the limb and K off the edge", () => {
    /* Mistake #13, eleventh surface (2026-12-19): the surname
       gap + keep-out stopped at 921, but at 761-920 wide aspect
       (900x700, 820x700, 800x600 — split-screen / small laptop)
       the globe top rides at .10h into the name band and the
       base .34em gap left the backdrop reading "BER / EVIK",
       north pills parked under the nav across the letters.
       Tall tablet (768x1024) keeps the base name above the
       globe, so the band is aspect-gated like the cy shift in
       geom(). K floor is 28px here: the 7vw geometry's margin
       scales with width (.037w = 28px at 761). */
    const b = band("@media (min-width:761px) and (max-width:920px) and (min-aspect-ratio:9/10)");
    const font = num(b, /\.globe-name\{font-size:([\d.]+)vw/, "font-size");
    const pad = num(b, /padding-left:([\d.]+)vw/, "padding-left");
    const gap = num(b, /\.globe-name \.cy\{margin-left:(?:calc\()?([\d.]+)em/, "surname margin-left");
    for (const w of [761, 820, 900, 920]) {
      const { bX, eX, kMargin } = model(font, pad, gap, w);
      if (eX / w < 0.64 || kMargin < 28 || bX < 125)
        violation(
          `backdrop name at ${w}px wide-aspect: B=${Math.round(bX)} E=${(eX / w).toFixed(3)}w K-margin=${Math.round(kMargin)}px (font=${font}vw pad=${pad}vw gap=${gap}em) buries the E stem or clips the K`,
          "modelled E stem >=.64w, K margin >=28px, B >=125px at 761/820/900/920 in the 761-920px min-aspect-ratio:9/10 band",
          "app/experimental/experimental.css",
        );
    }
    /* the globe centre must drop to the desktop .545h in this
       band too: at tablet .505h the limb at cap height is wide
       enough to swallow BERAT's T even with the gap opened */
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    if (!/w < 920 \? \(w \/ h >= 0\.9 \? h \* 0\.545 : h \* 0\.505\)/.test(src))
      violation(
        "761-920 wide-aspect globe centre stays at tablet .505h — limb swallows BERAT's T at 900x700 even with the surname gap",
        "geom() cy: w<920 wide-aspect (w/h>=0.9) uses h*0.545 like desktop, tall tablet keeps h*0.505",
        "app/experimental/MapPage.tsx",
      );
  });
  it("short-landscape band keeps both inner letters clear of the limb", () => {
    /* Same mistake, fourth surface (2026-12-16): the landscape
       globe grew to ~70vmin after the name channel fit and the
       limb re-ate BERAT's T and ERCEVIK's E at mid-arm at
       667/740/844. The band is a stack of max-height:520px
       overrides, so read the cascade-winning (last) values. */
    const blocks = [...css.matchAll(/@media \(max-height:520px\)\{((?:[^{}]|\{[^{}]*\})*)\}/g)]
      .map((m) => m[1]).join("\n");
    const last = (re: RegExp, what: string) => {
      const ms = [...blocks.matchAll(new RegExp(re.source, "g"))];
      if (!ms.length) violation(`backdrop name landscape: no ${what}`, "keep top/font-size/padding-left/margin-left explicit in a max-height:520px band", "app/experimental/experimental.css");
      return parseFloat(ms[ms.length - 1][1]);
    };
    const top = last(/\.globe-name\{top:([\d.]+)px/, "top");
    const font = last(/font-size:([\d.]+)vh/, "font-size");
    const pad = last(/padding-left:([\d.]+)vw/, "padding-left");
    const gap = last(/\.globe-name \.cy\{margin-left:([\d.]+)em/, "surname margin-left");
    if (top < 72 || top > 76 || font > 7.9 || pad > 2.5 || gap < 3.5)
      violation(
        `backdrop name landscape geometry top=${top}px font=${font}vh pad=${pad}vw gap=${gap}em buries BERAT's T / ERCEVIK's E behind the limb`,
        "top 72-76px, font-size <=7.9vh, padding-left <=2.5vw, surname margin-left >=3.5em in the max-height:520px band",
        "app/experimental/experimental.css",
      );
    /* Eighth surface (2026-12-18): limb clearance held, but the
       landscape pill floor (ly>=104) put the AI Discord Chatbot
       pill's top at y=90 against a name baseline of ~95 at
       667/740 — the opaque pill sheared BERAT's T foot. Desktop
       shelves pills sideways; the landscape channel is too
       narrow (shelving east lands on ERCEVIK's E), so the floor
       itself must sit under the baseline: ly >= 76 + .8*font +
       hh, in the initial clamp, declutter, and final clamp. */
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const floorOk =
      /const landFloor = \(hh: number\) => Math\.max\(104, 76 \+ h \* 0\.078 \* 0\.8 \+ hh\);/.test(src) &&
      /h < 520 \? landFloor\(\(size\.h \* scale\) \/ 2\) : 84/.test(src) &&
      /const upFloor = Math\.max\(h < 520 \? landFloor\(up\.hh\) : 80,/.test(src) &&
      /q\.ly = clamp\(q\.ly, h < 520 \? landFloor\(q\.hh\) : 80,/.test(src);
    if (!floorOk)
      violation(
        "landscape pill floor sits in the backdrop name band — AI Discord pill top y=90 shears BERAT's T foot at 667/740 (baseline ~95)",
        "keep landFloor(hh)=max(104,76+h*.078*.8+hh) in MapPage.tsx and use it for the initial ly clamp, declutter up-floor, and final ly clamp at h<520",
        "app/experimental/MapPage.tsx",
      );
    /* Thirteenth surface (2026-12-19): 7.8vh type was sized for
       wide landscape; at fold/split aspect (717x512, 800x520)
       height grows the type while width shrinks the channel
       between the side cards, and both cards (top:100) sheared
       the B and K feet. Narrow-aspect cap keeps the baseline
       above the card tops: 72 + .95*font <= 100 at h=520. */
    const capM = css.match(/@media \(max-height:520px\) and \(max-aspect-ratio:7\/4\)\{\s*\.globe-name\{font-size:([\d.]+)vh\}/);
    if (!capM || 72 + 0.95 * (parseFloat(capM[1]) * 5.2) > 100)
      violation(
        `narrow short-landscape name font=${capM?.[1]}vh runs its baseline into the side cards — B/K feet sheared at 717x512/800x520`,
        "keep @media (max-height:520px) and (max-aspect-ratio:7/4) .globe-name font-size <=5.6vh so 72+.95*font <=100px at h=520, above the role/stats card tops",
        "app/experimental/experimental.css",
      );
  });
  it("desktop pills shelf clear of the inner letters at every width", () => {
    /* Same mistake, fifth surface (2026-12-17): limb clearance
       was fine, but the UC Santa Cruz pill parked over the E's
       bottom arm at 1024 and swallowed the E whole at 1100.
       Seventh surface (2026-12-18): the keep-out stopped at
       1180, so at 1280/1440/1920 the same pill rode opaque over
       the E stem/middle arm and SkillOptimizer grazed BERAT's
       T bottom at 1280 — the ceiling, not the geometry, was
       the bug (same shape as #21). The keep-out must run at
       every width >=921 with measured geometry (font 7vw
       narrow / 8.3vw wide, E stem .648w/.606w, T .365-.404w
       narrow / .334-.381w wide) and shelf a T pill to the side
       it approached from. */
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const bandM = src.match(/if \(w < (\d+) && w \/ h < 0\.9\) return;/);
    /* Twelfth surface (2026-12-19): phone was exempt from the
       keep-out and geom() never shrank the planet for short
       phones, so at 320x568 the backdrop read "E / RCEVIK"
       between nav and north pills and at 375x667 the pills
       sheared the baseline. geom() eases centre down / radius
       in below 720px tall, and nameKeepOut drops a phone pill
       intruding into either word zone below the baseline. */
    const phoneOk =
      /const shortPhone = w < 760 && h >= 520 && h < 720 \? \(720 - h\) \/ 200 : 0;/.test(src) &&
      /h \* \(0\.46 \+ 0\.02 \* shortPhone\)/.test(src) &&
      /0\.455 \* \(1 - 0\.24 \* shortPhone\)/.test(src) &&
      /const pFont = w \* 0\.106;/.test(src) &&
      /const pBaseline = 86 \+ pFont \* 0\.87;/.test(src) &&
      /w \* 0\.44\) - Math\.max\(q\.lx - q\.half, w \* 0\.06\)/.test(src) &&
      /w \* 0\.94\) - Math\.max\(q\.lx - q\.half, w \* 0\.476\)/.test(src) &&
      /const pDropTo = pBaseline \+ 6 \+ q\.hh;/.test(src);
    if (!phoneOk)
      violation(
        "short-phone backdrop name buried — 320x568 reads E / RCEVIK between nav and north pills, 375x667 pills shear the baseline",
        "keep geom() shortPhone easing (centre .46+.02k, radius .455*(1-.24k), k=(720-h)/200 below 720px tall) and the phone word-zone drop in nameKeepOut (font .106w, baseline 86+.87em, zones .06-.44w/.476-.94w, dropTo=baseline+6+q.hh)",
        "app/experimental/MapPage.tsx",
      );
    /* Fourteenth surface (2026-12-19): declutter separated the
       north pills, then the final nameKeepOut shelf-dropped
       both back onto the same line — AI Discord and @GrokSet
       overlapped 32x5px at 320x568. Declutter's up-floor must
       read the name shelf so the down pill absorbs the push. */
    const shelfOk =
      /const nameShelf = \(q: Placed\): number \| null => \{/.test(src) &&
      /nameShelf\(up\) \?\? 0\)/.test(src) &&
      /up\.ly - upFloor/.test(src);
    if (!shelfOk)
      violation(
        "declutter pushes a pill back onto the backdrop name and the final keep-out re-drops it onto its neighbour — AI Discord x @GrokSet overlap 32x5px at 320x568",
        "keep nameShelf(q) in MapPage.tsx and read it in declutter's upFloor (Math.max(landFloor/80, nameShelf(up) ?? 0)) so the down pill absorbs the separation",
        "app/experimental/MapPage.tsx",
      );
    const fontM = src.match(/const font = w <= 1100 \? w \* ([\d.]+) : w \* ([\d.]+);/);
    const stemM = src.match(/const eStem = w \* \(w <= 1100 \? ([\d.]+) : ([\d.]+)\)/);
    const tM = src.match(/const tLeft = w \* \(w <= 1100 \? ([\d.]+) : ([\d.]+)\);\s*const tRight = w \* \(w <= 1100 \? ([\d.]+) : ([\d.]+)\);/);
    const shelfM = src.match(/slide\(eStem - 6, eStem \+ font \* 0\.62, eStem - (\d+) - q\.half\)/);
    const tShelfM = src.match(/tLeft - (\d+) - q\.half/);
    if (!bandM || !fontM || !stemM || !tM || !shelfM || !tShelfM)
      violation(
        "backdrop name pill keep-out missing, reshaped, or capped at a width ceiling",
        "keep nameKeepOut in MapPage.tsx: no width ceiling above 921, font 7/8.3vw, eStem .648w/.606w, T .365-.404w/.334-.381w, shelf targets eStem-10-q.half and tLeft-10-q.half",
        "app/experimental/MapPage.tsx",
      );
    const lo = parseFloat(bandM![1]);
    const [fontNarrow, fontWide] = [parseFloat(fontM![1]), parseFloat(fontM![2])];
    const [stemNarrow, stemWide] = [parseFloat(stemM![1]), parseFloat(stemM![2])];
    const [tLeftN, tLeftW, tRightN, tRightW] =
      [tM![1], tM![2], tM![3], tM![4]].map(parseFloat);
    /* Ninth surface (2026-12-18): shelving guarded only the
       inner letters — at short desktop heights (1024x600,
       1280x600) SkillOptimizer sat opaque across BERAT's
       B-E-R-A stems, clear of the T and fragmenting the word.
       A pill intruding into either word zone (B..T / E..K,
       gap exempt) must drop below the baseline. */
    const dropOk =
      /const bLeft = w \* \(w <= 1100 \? 0\.15 : 0\.1\);/.test(src) &&
      /const intrusion =/.test(src) &&
      /const dropTo = baseline \+ 6 \+ q\.hh;/.test(src) &&
      /q\.ly \+= \(dropTo - q\.ly\) \* clamp\(intrusion \/ 28, 0, 1\);/.test(src);
    if (!dropOk)
      violation(
        "name keep-out shelves only the inner letters — SkillOptimizer pill fragments BERAT's B-E-R-A stems at 1024x600/1280x600",
        "keep the word-zone intrusion drop in nameKeepOut: bLeft .15w/.10w, intrusion across B..T and E..K, dropTo=baseline+6+q.hh blended by intrusion/28",
        "app/experimental/MapPage.tsx",
      );
    if (lo > 921 || fontNarrow !== 0.07 || fontWide !== 0.083 ||
        stemNarrow < 0.64 || stemNarrow > 0.656 ||
        stemWide < 0.6 || stemWide > 0.612 ||
        tLeftN < 0.36 || tLeftN > 0.37 || tLeftW < 0.33 || tLeftW > 0.34 ||
        tRightN < 0.4 || tRightN > 0.41 || tRightW < 0.376 || tRightW > 0.386 ||
        parseFloat(shelfM![1]) < 8 || parseFloat(tShelfM![1]) < 8)
      violation(
        `backdrop name pill keep-out from=${lo} font=${fontNarrow}/${fontWide} eStem=${stemNarrow}/${stemWide} T=${tLeftN}-${tRightN}/${tLeftW}-${tRightW} shelf=${shelfM![1]}/${tShelfM![1]}px lets a pill bury an inner letter (reads FRCEVIK)`,
        "keep-out at every width >=921, font .07/.083, eStem .64-.656w narrow / .60-.612w wide, T .36-.37-.40-.41w narrow / .33-.34-.376-.386w wide, shelf clearance >=8px in nameKeepOut",
        "app/experimental/MapPage.tsx",
      );
  });
  it("backdrop name recedes with dive zoom instead of shearing", () => {
    /* Mistake #13, tenth surface (2026-12-18): the geometry above
       is modelled at home zoom, but zone focus rests at zoom
       1.12 and wheel/pinch/descent go higher — the grown limb
       sheared BERAT's T and ERCEVIK's E stem at full opacity in
       every zoomed resting state ("FRCEVIK" settled in all five
       zones, "BE…EVIK" at wheel zoom). The name must answer the
       dive: --dive ramps 0->1 over zoom 1->1.16 (zone focus
       already .75), ghosting opacity to <=.35 there (2026-12-20: .44/.25 still read as sheared fragments at zone/descent rest, coefficient raised), lifting,
       and parting the surname in the bands with K margin to
       spare. Floors: ramp denominator <=.16, opacity coefficient
       >=.85, lift >=24px, parting >=.25em in both wide bands. */
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const ramp = src.match(/const dive = clamp\(\(rot\.current\.zoom - 1\) \/ ([\d.]+), 0, 1\);/);
    const publishes = /style\.setProperty\("--dive", dive\.toFixed\(3\)\)/.test(src);
    const ghost = css.match(/opacity:calc\(1 - var\(--dive,0\)\*([\d.]+)\)/);
    const lift = css.match(/var\(--par-y,0\)\*-9px - var\(--dive,0\)\*([\d.]+)px/);
    const partWide = band("@media (min-width:1025px)")
      .match(/\.globe-name \.cy\{margin-left:calc\([\d.]+em \+ var\(--dive,0\)\*([\d.]+)em\)/);
    const partNarrow = band("@media (min-width:921px) and (max-width:1100px)")
      .match(/\.globe-name \.cy\{margin-left:calc\([\d.]+em \+ var\(--dive,0\)\*([\d.]+)em\)/);
    if (!ramp || parseFloat(ramp[1]) > 0.16 || !publishes ||
        !ghost || parseFloat(ghost[1]) < 0.85 ||
        !lift || parseFloat(lift[1]) < 24 ||
        !partWide || parseFloat(partWide[1]) < 0.25 ||
        !partNarrow || parseFloat(partNarrow[1]) < 0.25)
      violation(
        `backdrop name dive response ramp=/${ramp?.[1]} publishes=${publishes} ghost=*${ghost?.[1]} lift=${lift?.[1]}px part=${partWide?.[1]}/${partNarrow?.[1]}em shears BERAT/ERCEVIK at zone/wheel/descent zoom (reads FRCEVIK)`,
        "keep --dive=clamp((zoom-1)/<=.16) published from draw(), name opacity calc(1-var(--dive)*>=.85), lift >=24px, surname parting >=.25em in both wide bands",
        "app/experimental/MapPage.tsx + app/experimental/experimental.css",
      );
  });
});

describe("coords chip clears BERAT's B at short tablet heights", () => {
  /* Mistake #13, sixth surface (2026-12-17): at 921x700 the chip
     sits top-left (the mid-margin move needs min-height:701px)
     and its right edge measured x=149 against BERAT's B at
     x=146 — already overlapping at rest, 17px under full name
     parallax (-14px). The 921-1024 / max-height:700 band must
     slim the chip so its modelled end (15 mono chars + padding
     + border) stays <=124px: B at 146, minus 14 parallax,
     minus 8 clearance. */
  const css = stripComments(read("app/experimental/experimental.css"));
  it("921-1024 short-height band slims the coords chip clear of the B", () => {
    const m = css.match(
      /@media \(min-width:921px\) and \(max-width:1024px\) and \(max-height:700px\)\{\s*\.map-coords\{([^}]*)\}/,
    );
    if (!m)
      violation(
        "coords chip short-tablet band missing — chip rides over BERAT's B at 921x700",
        "add @media (min-width:921px) and (max-width:1024px) and (max-height:700px) slimming .map-coords (left/font-size/letter-spacing/padding) so it ends <=124px",
        "app/experimental/experimental.css",
      );
    const decl = m![1];
    const get = (re: RegExp, what: string) => {
      const d = decl.match(re);
      if (!d) violation(`coords chip band: no ${what}`, "keep left/font-size/letter-spacing/padding explicit in the band", "app/experimental/experimental.css");
      return parseFloat(d![1]);
    };
    const left = get(/left:([\d.]+)px/, "left");
    const font = get(/font-size:([\d.]+)px/, "font-size");
    const ls = get(/letter-spacing:([\d.]+)em/, "letter-spacing");
    const pad = decl.match(/padding:[\d.]+px ([\d.]+)px/);
    if (!pad) violation("coords chip band: no padding", "keep padding explicit in the band", "app/experimental/experimental.css");
    const end = left + 15 * (0.6 * font + ls * font) + 2 * parseFloat(pad![1]) + 2;
    if (end > 124)
      violation(
        `coords chip modelled end ${Math.round(end)}px overlaps BERAT's B (146px, 132px under parallax) at 921x700`,
        "slim .map-coords in the 921-1024/max-height:700 band so left + 15 chars + padding ends <=124px",
        "app/experimental/experimental.css",
      );
  });

  /* Next surface (2026-12-19): the slimming band stopped at
     1024px, but short desktop heights keep the chip top-left
     ending x=149 against a B at x=117-163 (1101-1538px wide,
     521-700px tall; 22px over the stem at 1200x650, the OG card
     at 1200x630 shipped that way), and the wide-stage anchor
     pulled it back over the B at >=1680px short (84px at
     1920x700). 1210-1538 and >=1680 turn the readout vertical
     in the left margin (modelled right edge <=34px: role block
     parallax floor is 33px at 1210); 1101-1209 has no margin
     (role card left:18px to 1180px) so the chip yields. */
  it("short-desktop bands turn the coords chip vertical or yield", () => {
    const vert = css.match(
      /@media \(min-width:1210px\) and \(max-width:1538px\) and \(min-height:521px\) and \(max-height:700px\),\s*@media \(min-width:1680px\) and \(min-height:521px\) and \(max-height:700px\)\{\s*\.map-coords\{([^}]*)\}/,
    );
    const vertAlt = css.match(
      /@media \(min-width:1210px\) and \(max-width:1538px\) and \(min-height:521px\) and \(max-height:700px\),\s*\(min-width:1680px\) and \(min-height:521px\) and \(max-height:700px\)\{\s*\.map-coords\{([^}]*)\}/,
    );
    const decl = (vert ?? vertAlt)?.[1];
    if (!decl || !/writing-mode:vertical-rl/.test(decl))
      violation(
        "coords chip short-desktop band missing — chip rides over BERAT's B at 1280x600 and 1920x700",
        "add the 1210-1538 + >=1680 / 521-700px band turning .map-coords vertical (writing-mode:vertical-rl) in the left margin",
        "app/experimental/experimental.css",
      );
    const left = parseFloat(decl!.match(/left:([\d.]+)px/)?.[1] ?? "999");
    const pad = parseFloat(decl!.match(/padding:[\d.]+px ([\d.]+)px/)?.[1] ?? "999");
    const font = parseFloat(decl!.match(/font-size:([\d.]+)px/)?.[1] ?? "999");
    const right = left + 2 * pad + 1.5 * font + 2;
    if (right > 34)
      violation(
        `vertical coords chip modelled right edge ${Math.round(right)}px reaches the role block (parallax floor 33px at 1210px wide)`,
        "keep left + 2*padding + 1.5*font-size + border <=34px in the vertical coords band",
        "app/experimental/experimental.css",
      );
    if (!/@media \(min-width:1101px\) and \(max-width:1209px\) and \(min-height:521px\) and \(max-height:700px\)\{\s*\.map-coords\{display:none\}/.test(css))
      violation(
        "coords chip 1101-1209 short band missing — chip rides over BERAT's B / the role card there",
        "hide .map-coords at 1101-1209px wide, 521-700px tall (no margin for the vertical label)",
        "app/experimental/experimental.css",
      );
  });
});

describe("closing surname + dot clear the colophon plate", () => {
  /* Mistake #14: the closing ERCEVIK tracking fix stepped the size
     down "so the dot clears the plate" but only checked below the
     font cap — at 142px the surname+dot ran 742px against the
     688px grid column and the green dot sat 3px under the plate
     at every width >=1366 (measured 2026-12-16). Surname+dot is
     ~4.45em of glyphs + 7x tracking + .19em dot/gap; encode the
     measured geometry so growing type or tracking re-clips it. */
  const css = stripComments(read("app/experimental/experimental.css"));
  it("closing name geometry fits its column at the cap and at 921px", () => {
    const font = css.match(
      /\.idx-close-name\{font-size:clamp\(52px,([\d.]+)vw,([\d.]+)px\)\}/,
    );
    const track = css.match(
      /\.idx-close-name \.surname\{letter-spacing:([\d.]+)em\}/,
    );
    if (!font || !track)
      violation(
        "closing name font/tracking rule missing",
        "keep .idx-close-name font-size clamp + .surname letter-spacing explicit",
        "app/experimental/experimental.css",
      );
    /* Dot gap (2026-12-20): surname tracking leaves a trailing
       gap after the K; the dot's old +.06em margin stacked on it
       (~18px visual gap at the cap) and the dot floated detached.
       Margin must cancel most of the tracking: net visual gap
       (tracking + margin) <= .05em, dot itself .13em wide. */
    const dotMargin = css.match(
      /\.idx-close-name \.dot\{[^}]*margin-left:(-?[\d.]+)em\}/,
    );
    if (!dotMargin || parseFloat(track![1]) + parseFloat(dotMargin[1]) > 0.05)
      violation(
        "closing dot detached from the surname (tracking + dot margin > .05em)",
        "keep .idx-close-name .dot margin-left negative enough to cancel the surname's trailing tracking (net gap <= .05em)",
        "app/experimental/experimental.css",
      );
    const emWidth = 4.45 + 7 * parseFloat(track![1]) + 0.13 + parseFloat(dotMargin![1]);
    const atCap = emWidth * parseFloat(font![2]); // column is 688px
    const at921 = emWidth * (parseFloat(font![1]) * 9.21); // column 429px + 52px gap
    if (atCap > 688 || at921 > 429 + 40)
      violation(
        `closing surname+dot ${Math.round(atCap)}px at cap / ${Math.round(at921)}px at 921px clips the colophon plate`,
        "keep emWidth*(cap) <= 688 and emWidth*(vw coeff x 9.21) <= 469 — lower the clamp cap/coeff or the surname tracking",
        "app/experimental/experimental.css",
      );
  });
  it("stacked colophon fills the tablet column, no dead right field", () => {
    /* 2026-12-18: stacked closing capped the colophon at 420px,
       stranding ~270px of dead field right of it at 768-920.
       In that band the plate spans the column and splits
       globe/counts side by side. */
    if (
      !/@media \(min-width:521px\) and \(max-width:920px\)\{\s*\.idx-colophon\{max-width:none;display:grid;/.test(
        css,
      )
    )
      violation(
        "tablet colophon back to the 420px cap — dead field right of the plate at 768-920",
        "keep the 521-920px .idx-colophon grid (max-width:none, globe left, counts right) — the 420px cap strands 144-304px dead at 600-760 too",
        "app/experimental/experimental.css",
      );
  });
  it("stacked cover side fills the tablet column, no dead right field", () => {
    /* 2026-12-18, third surface of the dead-field class: the
       stacked cover capped Fig. 00 at 420px, stranding
       ~290-420px right of it at 768-920 under full-width
       link rows. Side spans the column; wave 76 centres the
       plate and spans the one table full width under it. */
    if (
      !/\.idx-cover-side\{max-width:none;display:grid;\s*grid-template-columns:1\.18fr \.82fr;/.test(
        css,
      )
    )
      violation(
        "tablet cover side back to the 420px cap — dead field right of Fig. 00 at 768-920",
        "keep the 761-920px .idx-cover-side grid (max-width:none, plate centred, one table full width — wave 76)",
        "app/experimental/experimental.css",
      );
    /* fourth surface, same day: the cap also stranded 144-304px
       at 600-760. 641-760 splits with track-scaled ASCII;
       521-640 spans stacked with the portrait centred. */
    if (
      !/@media \(min-width:641px\) and \(max-width:760px\)\{\s*\.idx-cover-side\{max-width:none;display:grid;/.test(
        css,
      ) ||
      !/@media \(min-width:521px\) and \(max-width:640px\)\{\s*\.idx-cover-side\{max-width:none\}/.test(
        css,
      )
    )
      violation(
        "cover side back to the 420px cap below 761 — dead field right of Fig. 00 at 521-760",
        "keep the 641-760px cover split + 521-640px full-width stacked side (max-width:none)",
        "app/experimental/experimental.css",
      );
  });
});

describe("panel scroll fade dissolves cut chips", () => {
  /* Mistake #15, third occurrence 2026-12-16: the fade ramp above
     the panel's sticky footer kept leaving a cut tag chip ghosting
     half-visible (30px linear, then 46px .55@38%/.97@78%). A chip
     cut ~57% into the ramp saw only ~.75 alpha, so its text floated
     above the footer actions. Encode the ramp shape: alpha at 60%
     of the ramp must be >= .9, interpolated from the declared
     stops, so softening the gradient re-ghosts and fails here. */
  const css = stripComments(read("app/experimental/experimental.css"));
  it("fade ramp alpha at 60% is >= .9", () => {
    const m = css.match(/\.map-panel \.pfoot::before\{([^}]*)\}/);
    if (!m)
      violation(
        "panel fade ramp gradient missing",
        "keep .map-panel .pfoot::before linear-gradient stops explicit",
        "app/experimental/experimental.css",
      );
    const stops = [...m![1].matchAll(/rgba\(34,42,73,([\d.]+)\)(?:\s+([\d.]+)%)?/g)]
      .map((s, i, arr) => ({
        a: parseFloat(s[1]),
        at: s[2] ? parseFloat(s[2]) : i === 0 ? 0 : 100,
        last: i === arr.length - 1,
      }));
    if (stops.length < 2 || !stops[stops.length - 1].last)
      violation("panel fade stops unparsable", "declare rgba(34,42,73,a) stops with % positions", "app/experimental/experimental.css");
    const at60 = (() => {
      for (let i = 1; i < stops.length; i++) {
        if (60 <= stops[i].at) {
          const p = stops[i - 1], q = stops[i];
          return p.a + ((q.a - p.a) * (60 - p.at)) / Math.max(1, q.at - p.at);
        }
      }
      return stops[stops.length - 1].a;
    })();
    /* the ghost also came THROUGH the footer face (.97 alpha) and
       a 46px ramp washed the visible tags row: footer opaque,
       ramp no taller than the 28px row-centre offset */
    const foot = css.match(/\.map-panel \.pfoot\{([^}]*)\}/);
    const rampH = m![1].match(/height:(\d+)px/);
    if (!foot || /background:rgba\(34,42,73,0?\.\d+\)/.test(foot[1]) ||
        !rampH || parseInt(rampH[1]) > 32)
      violation(
        "panel footer face translucent or fade ramp taller than 32px — cut chips ghost through / visible tags wash pale",
        "footer background fully opaque (#faf6ec) and ramp height <= 32px",
        "app/experimental/experimental.css",
      );
    if (at60 < 0.9)
      violation(
        `panel fade alpha at 60% of ramp is ${at60.toFixed(2)} — a tag chip cut there ghosts above the footer`,
        "front-load the ramp: alpha >= .9 by 60% (e.g. .82@36%, .97@62%)",
        "app/experimental/experimental.css",
      );
  });
  it("has-more chevron chip cues overflow the ramp cannot", () => {
    /* 2026-12-21: the fade ramp fails when the cut lands on a line
       boundary — @GrokSet at 1280x720 hid bullet three + tags
       whole under the footer (178px overflow), bullet two ending
       clean above it, card reading finished. The chevron chip on
       the footer edge shows only while panelMore (scroll-tracked)
       says content sits below; reduced motion stills the bob. */
    if (!/\.map-panel \.pfoot::after\{content:"⌄"[^}]*opacity:0/.test(css) ||
        !/\.map-panel\.has-more \.pfoot::after\{opacity:1;animation:pfoot-bob/.test(css) ||
        !/@media \(prefers-reduced-motion:reduce\)\{\s*\.map-panel\.has-more \.pfoot::after\{animation:none\}/.test(css))
      violation(
        "panel overflow cue missing — a line-boundary cut hides whole bullets under the footer with the card reading finished",
        "keep .pfoot::after chevron chip opacity 0, .has-more opacity 1 + pfoot-bob, reduced-motion animation none",
        "app/experimental/experimental.css",
      );
  });
  it("the glass host is not the panel scroller", () => {
    /* Fifth surface of #15 (2026-12-18): the liquid-glass canvas
       bleeds ~11px past the card on every side; with overflow on
       the host itself that bleed counted as scrollable content —
       every fit entry measured 11px over (9px sideways), scrolled
       for nothing, and the near-fit grow chased the phantom.
       Scrolling lives on the inner .panel-scroll wrapper. */
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const host = css.match(/\.panel-card\{([^}]*)\}/);
    if (!/className="panel-scroll"/.test(src) ||
        !/querySelector<HTMLElement>\("\.panel-scroll"\)/.test(src) ||
        !/\.panel-scroll\{[^}]*overflow-y:auto/.test(css) ||
        !host || /overflow|max-height|padding/.test(host[1]))
      violation(
        "panel scrolling back on the glass host — canvas bleed becomes phantom scroll on every fit entry",
        "keep padding/max-height/overflow on .panel-scroll inside the GlassCard; .panel-card carries radius only",
        "app/experimental/MapPage.tsx",
      );
  });
  it("phone sheet hides the hero corners it covers", () => {
    /* Sixth surface of #15 (2026-12-18): the phone bottom sheet
       covers the full-width role/stats stack, and at the .70
       calm-glass panel face the stats ghosted through — 1.09M /
       +40% legible behind the Paper/BibTeX buttons at 390x844.
       The social row already yielded; the corners must too. */
    if (!/@media \(max-width:760px\)\{[\s\S]{0,300}?\.mapsec\.panel-open \.hero-roleblock,\.mapsec\.panel-open \.hero-stats\{\s*opacity:0;visibility:hidden\}/.test(css))
      violation(
        "hero corners ghost through the phone panel sheet",
        "inside @media (max-width:760px), .mapsec.panel-open fades .hero-roleblock and .hero-stats to opacity:0/visibility:hidden like .hero-social",
        "app/experimental/experimental.css",
      );
  });
  it("phone sheet fades the pills its top edge shears", () => {
    /* Eighth surface of #15 (2026-12-19): the tall phone sheet's
       top edge sheared pills in half above it — SkillOptimizer
       (the selected pill) at 360x740, AI Discord Chatbot at
       390x844 — because the desktop panel keep-out assumed the
       sheet "occludes cleanly". All pills fade while the sheet
       is open (sheetPills lerped in the loop, snap on reduced
       motion); short landscape keeps its pills. */
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    if (!/if \(w <= 760 && h > 500\)\s*for \(const q of placed\) q\.op \*= sheetPills\.current;/.test(src) ||
        !/const target = selectedRef\.current && w <= 760 && h > 500 \? 0 : 1;/.test(src) ||
        !/cur \+ \(target - cur\) \* \(1 - Math\.exp\(-dt \/ 110\)\)/.test(src))
      violation(
        "phone sheet shears pills in half above its top edge",
        "multiply every placed pill's op by sheetPills in the w<=760/h>500 band and lerp sheetPills to 0 while a selection is open there (snap under reduced motion)",
        "app/experimental/MapPage.tsx",
      );
  });
  it("panel glass re-snapshots after the corners fade", () => {
    /* Seventh surface of #15 (2026-12-18): the panel buttons'
       glass snapshots its backdrop at mount, while the hero
       corners are still fading under the panel — the snapshot
       never refreshes, so "1.09M TWEETS" stayed refracted inside
       the Paper pill at 1440x900 with the stats at opacity 0.
       After the .6s corner fade, panel glass hosts must get the
       vendored layer's glass-measure refresh event. */
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    if (!/querySelectorAll\("\[data-glass-host\]"\)[\s\S]{0,160}?dispatchEvent\(new Event\("glass-measure"\)\)/.test(src) ||
        !/setTimeout\(measure, 700\)/.test(src))
      violation(
        "panel glass keeps its mount-time backdrop — faded hero stats ghost inside Paper/BibTeX",
        "on selection, dispatch glass-measure to every [data-glass-host] inside the panel at 700ms, on the corner fade transitionend, and at a 1900ms fallback so the glass re-snapshots quiet ground",
        "app/experimental/MapPage.tsx",
      );
  });
  it("near-fit entries grow into the chrome reserve", () => {
    /* Fourth surface of #15 (2026-12-17): @GrokSet overflowed
       its cap by 22px at 1440x900, halving the Dataset chip in
       the ramp for a 22px scroll. The panel effect must grow a
       near-fit card (small overflow, still clearing the bottom
       chrome) instead of relying on the fade. */
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    if (!/over > 0 && over <= 32 && bottom \+ over <= window\.innerHeight - 64/.test(src) ||
        !/card\.style\.maxHeight = `\$\{card\.clientHeight \+ over\}px`/.test(src))
      violation(
        "panel near-fit grow missing — a chip halves in the fade for a few px of scroll",
        "in the panelMore effect, raise card maxHeight by the overflow when 0 < over <= 32 and the grown bottom clears innerHeight - 64",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("entry kicker fits one line on phone", () => {
  it("phone idx-when geometry fits the longest kind+date in the column", () => {
    /* 2026-12-19: at desktop 12px/.14em the Index entry kicker
       orphaned its last word under the title at 390px on 4 of 14
       entries ("…AIWILD / WORKSHOP", "…DEC / 2026", "…SANTA CRUZ, /
       CALIFORNIA", Vitae split before "TEAM OF 5"). Phone steps to
       10.5px/.04em in a slimmed 36px-gutter/10px-gap column;
       modelled with mono advance .6em, the longest line (Vitae,
       36 chars) must fit the measured 250px column at 360px. */
    const css = stripComments(read("app/experimental/experimental.css"));
    const m = css.match(/@media \(max-width:760px\)\{[\s\S]*?\.idx-when\{font-size:([\d.]+)px;letter-spacing:([\d.]+)em\}/);
    if (!m)
      violation(
        "phone entry kicker has no size step-down — longest lines orphan a word at 390px",
        "inside @media (max-width:760px), set .idx-when to 10.5px/.04em so kind + date fits one line",
        "app/experimental/experimental.css",
      );
    const font = parseFloat(m![1]);
    const tracking = parseFloat(m![2]);
    const width = 36 * font * (0.6 + tracking);
    if (width > 250)
      violation(
        `phone entry kicker modelled ${width.toFixed(0)}px wide — longest line wraps in the 250px column at 360px`,
        "keep phone .idx-when at 10.5px/.04em (modelled 242px) or narrower",
        "app/experimental/experimental.css",
      );
  });

  it("plate figcaptions wrap balanced, no stranded last words", () => {
    /* Second surface (2026-12-19): the cover Fig. 00 caption ran
       one word past the plate width at 1440px, stranding
       "64 columns." alone against the corner bracket — the same
       orphan as the phone kicker, one component over. Balanced
       wrap evens the two lines instead of modelling each caption
       against each plate width. */
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      /\.plate-fig figcaption,\.idx-fig figcaption\{[^}]*text-wrap:balance/.test(css);
    if (!ok)
      violation(
        "plate figcaption orphans its last words (\"64 columns.\" stranded against the Fig. 00 corner bracket at 1440px)",
        "keep text-wrap:balance on .plate-fig figcaption,.idx-fig figcaption in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("human bubbles carry visible dots", () => {
  /* Mistake #16 (2026-12-17, two surfaces): human-voice bubbles are
     ice-filled, but their typing dots (orbit packets + walker) were
     also ice rgba(220,242,255) — invisible, so human packets read
     as empty blobs beside the dotted violet model packets, and the
     packet keyline vanished the same way. Dots/keyline must flip
     with the fill: midnight on ice, ice on violet. */
  const src = stripComments(read("app/experimental/MapPage.tsx"));
  it("packet dots and keyline are conditional on the loud fill", () => {
    /* Since #53 the packet body is slate glass and the voice lives
       in rim + dots: azure model, ice human — dots must stay
       conditional on `loud` and bright against the slate body,
       never body-coloured (the #16 empty-bubble mistake). */
    if (!/loud \? `rgba\(\$\{LOUD\},\.85\)` : `rgba\(\$\{INK\},\.8\)`/.test(src) ||
        !/loud\s*\n?\s*\? `rgba\(\$\{LOUD\},/.test(src) ||
        !/: `rgba\(\$\{INK\},/.test(src))
      violation(
        "human orbit packet dots/keyline lost against the slate body — bubble reads empty",
        "keep rim + dots conditional on `loud`: azure LOUD model, ice INK human, on the slate packet body",
        "app/experimental/MapPage.tsx",
      );
  });
  it("plate thread human lines/dot are midnight on the ice bubble", () => {
    /* The midnight flip first landed as solid bars, undoing the
       dither-dot message lines and reading as a loading skeleton
       on the human half only — lines must stay dotted. */
    const css = stripComments(read("app/experimental/experimental.css"));
    const tail = css.slice(css.lastIndexOf(".idx-thread .th-b.h .th-lines b{"));
    if (!/\.idx-thread \.th-b\.h \.th-lines b\{background:radial-gradient\(circle,rgba\(16,21,43/.test(tail) ||
        !/\.idx-thread \.th-b\.h \.th-lines b\+b\{background:radial-gradient\(circle,rgba\(16,21,43/.test(tail) ||
        !/\.idx-thread \.th-b\.h i\{background:rgba\(16,21,43/.test(tail))
      violation(
        "plate human bubble lines/dot ice-on-ice, or solid skeleton bars — human half of the thread specimen reads empty or loading",
        "set .idx-thread .th-b.h lines to midnight dither dots (radial-gradient rgba(16,21,43,...)) + speaker dot midnight on the ice human fill",
        "app/experimental/experimental.css",
      );
  });
  it("closing strand bubbles are slate glass, dots carry the voice", () => {
    /* Mistake #16, fourth surface (2026-12-18) first made this pair
       solid ice/azure to match the then-solid packets/walker; since
       #53/#54 those went slate glass, so the invariant flipped with
       them (#55): slate bodies, ice human / azure model in rim +
       dots — dots bright against the slate, never body-coloured. */
    const css = stripComments(read("app/experimental/experimental.css"));
    if (!/\.cs-bubble-h\{fill:rgba\(24,40,76/.test(css) ||
        !/\.cs-bubble-m\{fill:rgba\(29,64,124/.test(css) ||
        !/\.cs-dot-h\{fill:#cbeafb/.test(css) ||
        !/\.cs-dot-m\{fill:#6ba7ff/.test(css))
      violation(
        "closing strand bubbles solid ice/azure again, or dots lost against the slate body",
        "set .cs-bubble-h/.cs-bubble-m slate fills rgba(24,40,76)/rgba(29,64,124) with #cbeafb/#6ba7ff dots",
        "app/experimental/experimental.css",
      );
  });
  it("walker bubble dots are ice on its slate fill", () => {
    /* Since #54 the walker bubble is slate glass like the packets;
       dots flip to ice so they stay visible against the body. */
    const walker = src.slice(src.indexOf("const bw = H * 0.52"));
    if (!/fillStyle = `rgba\(\$\{INK\},\.95\)`/.test(walker.slice(0, 1600)))
      violation(
        "walker bubble dots lost against the slate body — bubble reads empty",
        "set walker dot fillStyle to rgba(${INK},.95) on the slate bubble",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("walker parks in clear disc in the home frame", () => {
  /* Mistake #25 (2026-12-18, second surface): the satellite's phase
     was already tuned so the load / reduced-motion frame parks it
     in clear sky, but the walker's phase offset (+6) left him at
     the NE limb (x .72, y .61, z .56) in that same frozen frame —
     a speck astride the 180°W graticule label and, at short
     heights, ERCEVIK's E stem, forever under reduced motion.
     Project his home-frame position (orbit ang .6, HOME yaw/pitch)
     from the phase offset + node coords and require clear disc:
     near-side, away from the name band and the limb. */
  it("home-frame walker projection is near-side and off the name/limb", async () => {
    /* Wave 69 supersede: legs are the seeded sampled route
       (courierRoute), not idx order — project from that route,
       same clear-disc bounds. */
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const data = read("app/experimental/data.ts");
    const off = src.match(/const wt = orbit\.current\.ang \* 9 \+ ([\d.]+);/);
    const nodes = [...data.matchAll(/idx: "([\d.]+)"[\s\S]*?lat: (-?[\d.]+), lon: (-?[\d.]+),/g)]
      .sort((a, b) => a[1].localeCompare(b[1]))
      .map((m) => ({ lat: +m[2], lon: +m[3] }));
    if (!off || nodes.length !== 14)
      violation(
        "walker phase offset or node coords unparsable",
        "keep `const wt = orbit.current.ang * 9 + <offset>;` and idx/lat/lon in data.ts explicit",
        "app/experimental/MapPage.tsx",
      );
    const D = Math.PI / 180;
    const vec = (lat: number, lon: number) => [
      Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D),
      Math.cos(lat * D) * Math.cos(lon * D)];
    const wt = 0.6 * 9 + parseFloat(off![1]);
    const { NODES, courierRoute } = await import("../../app/experimental/data");
    const raw = NODES.map((n) => (n.tier === 1 ? 3 : 1) +
      0.5 * n.tags.length + 0.5 * n.body.length +
      0.25 * (n.authors ? n.authors.split(",").length : 0));
    const mx = Math.max(...raw);
    const mass = Object.fromEntries(NODES.map((n, i) => [n.id, raw[i] / mx]));
    const route = courierRoute(mass);
    const cycle = route[route.length - 1].start + route[route.length - 1].dur;
    const ct = ((wt % cycle) + cycle) % cycle;
    const cleg = route.find((l) => ct >= l.start && ct < l.start + l.dur)!;
    const byId = new Map(NODES.map((n) => [n.id, n]));
    const travel = Math.min(((ct - cleg.start) / cleg.dur) / cleg.travelFrac, 1);
    const te = travel * travel * (3 - 2 * travel);
    const A = vec(byId.get(cleg.from)!.lat, byId.get(cleg.from)!.lon);
    const B = vec(byId.get(cleg.to)!.lat, byId.get(cleg.to)!.lon);
    const dot = Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2]));
    const om = Math.acos(dot), so = Math.sin(om);
    const ka = Math.sin((1 - te) * om) / so, kb = Math.sin(te * om) / so;
    const lift = 1 + (0.035 + 0.085 * Math.sin(om / 2)) * Math.sin(Math.PI * te);
    const v = A.map((a, i) => (a * ka + B[i] * kb) * lift);
    const yaw = 0.74, pitch = 0.26;
    const x = v[0] * Math.cos(yaw) + v[2] * Math.sin(yaw);
    const z1 = -v[0] * Math.sin(yaw) + v[2] * Math.cos(yaw);
    const y = v[1] * Math.cos(pitch) - z1 * Math.sin(pitch);
    const z = v[1] * Math.sin(pitch) + z1 * Math.cos(pitch);
    if (!(z > 0.85 && Math.abs(x) < 0.65 && y > -0.35 && y < 0.25))
      violation(
        `walker home frame at x ${x.toFixed(2)} y ${y.toFixed(2)} z ${z.toFixed(2)} — limb/name/label speck, frozen there under reduced motion`,
        "tune the walker phase offset so his home projection sits in clear disc (z>.85, |x|<.65, -.35<y<.25), like the satellite phase",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("loud plate text clears contrast at its brightest stop", () => {
  /* Mistake #23 (2026-12-18): the @GrokSet plate's top gradient
     stop #3d90ff put its .92-ice body text at 2.7:1 — authors and
     prose washed out on the loudest plane of the page at every
     width, phone worst. The plate may stay loud, but every stop
     must hold the plate text at >= 4.5:1. */
  const css = stripComments(read("app/experimental/experimental.css"));
  it("every plate gradient stop holds >= 4.5:1 against plate text", () => {
    const m = css.match(/\.idx-entry\.plate\{background:[\s\S]*?linear-gradient\(160deg,([^)]*)\)/);
    const text = css.match(/\.idx-entry\.plate\{[\s\S]*?color:rgba\(238,248,255,([\d.]+)\)/);
    if (!m || !text)
      violation(
        "plate gradient or text alpha unparsable",
        "keep .idx-entry.plate background linear-gradient(160deg,#hex,...) and color:rgba(238,248,255,a) explicit",
        "app/experimental/experimental.css",
      );
    const a = parseFloat(text![1]);
    const lum = (r: number, g: number, b: number) => {
      const f = (c: number) => {
        c /= 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    for (const hex of m![1].matchAll(/#([0-9a-f]{6})/gi)) {
      const bg = [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16));
      const fg = [238, 248, 255].map((c, i) => c * a + bg[i] * (1 - a));
      const ratio = (lum(fg[0], fg[1], fg[2]) + 0.05) / (lum(bg[0], bg[1], bg[2]) + 0.05);
      if (ratio < 4.5)
        violation(
          `plate stop #${hex[1]} holds plate text at ${ratio.toFixed(2)}:1 — prose washes out on the loud plane`,
          "deepen the stop (top capped at #2160b0) or raise the plate text alpha until every stop clears 4.5:1",
          "app/experimental/experimental.css",
        );
    }
  });
  it("plate small text clears 4.5:1 over the pooled top stop", () => {
    /* Third surface 2026-12-21: body text cleared, but the small
       plate text did not — num .85 (4.2:1), when .88 (4.4:1), and
       the thread caption .72 at 2.7:1, top-right where the ice
       pool burned brightest over the top stop. Model the worst
       case: pool alpha composited over the top stop, caption
       alpha over that. */
    const pool = css.match(/radial-gradient\(560px 380px at 92% -6%,rgba\(203,234,251,([\d.]+)\)/);
    const stop = css.match(/linear-gradient\(160deg,#([0-9a-f]{6})/i);
    const cap = css.match(/\.idx-thread \.th-cap\{[^}]*color:rgba\(238,248,255,([\d.]+)\)/);
    const small = [...css.matchAll(/\.idx-entry\.plate \.idx-(?:when|authors)\{color:rgba\(238,248,255,([\d.]+)\)\}/g)]; /* wave 93: plate num deleted with the numeral column */
    if (!pool || !stop || !cap || small.length < 2)
      violation(
        "plate pool/stop/caption/small-text alpha unparsable",
        "keep pool rgba(203,234,251,a), top stop hex, .th-cap and plate when/authors rgba(238,248,255,a) explicit",
        "app/experimental/experimental.css",
      );
    const lum = (r: number, g: number, b: number) => {
      const f = (c: number) => {
        c /= 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const base = [0, 2, 4].map((i) => parseInt(stop![1].slice(i, i + 2), 16));
    const pa = parseFloat(pool![1]);
    const pooled = [203, 234, 251].map((c, i) => c * pa + base[i] * (1 - pa));
    const ratio = (a: number, bg: number[]) => {
      const fg = [238, 248, 255].map((c, i) => c * a + bg[i] * (1 - a));
      return (lum(fg[0], fg[1], fg[2]) + 0.05) / (lum(bg[0], bg[1], bg[2]) + 0.05);
    };
    const capRatio = ratio(parseFloat(cap![1]), pooled);
    if (capRatio < 4.5)
      violation(
        `thread caption holds ${capRatio.toFixed(2)}:1 over the pooled plate top — 10.5px mono washes out where the ice pool burns brightest`,
        "caption full ice, pool <= .12, top stop capped #2160b0 until the pooled caption clears 4.5:1",
        "app/experimental/experimental.css",
      );
    for (const m of small) {
      const r = ratio(parseFloat(m[1]), base);
      if (r < 4.5)
        violation(
          `plate small text alpha ${m[1]} holds ${r.toFixed(2)}:1 at the top stop`,
          "plate num/when/authors alpha >= .96 so small text clears 4.5:1 at the brightest stop",
          "app/experimental/experimental.css",
        );
    }
  });
  it("selection pair clears 7:1 (ice ground, midnight ink)", () => {
    /* Second surface 2026-12-19: ::selection was white on light
       blue rgba(92,161,255,.9) — ~2.6:1, so selected text washed
       out on midnight and on the loud plate alike. */
    const m = css.match(/::selection\{background:#([0-9a-f]{6});color:#([0-9a-f]{6})\}/i);
    if (!m)
      violation(
        "::selection pair unparsable",
        "keep ::selection{background:#cbeafb;color:#10152b} explicit hex in experimental.css",
        "app/experimental/experimental.css",
      );
    const lum = (hex: string) => {
      const f = (c: number) => {
        c /= 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      };
      const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const ratio = (Math.max(lum(m![1]), lum(m![2])) + 0.05) / (Math.min(lum(m![1]), lum(m![2])) + 0.05);
    if (ratio < 7)
      violation(
        `selection pair #${m![1]}/#${m![2]} holds ${ratio.toFixed(2)}:1 — selected text washes out`,
        "selection stays ice #cbeafb ground with midnight #10152b ink (>=7:1)",
        "app/experimental/experimental.css",
      );
  });
});

describe("index prose clears the skyline column (wave 93 supersede)", () => {
  /* Mistake #17 (2026-12-17) modelled prose against the ghost
     numeral; deslop (#206) deleted the numeral and wave 93
     (EMPTY GUTTER) deleted its column, so the geometry to model
     is prose (start 40, cap 656) against the 276px skyline/thread
     column at right:18 in the 1124px entry. */
  const css = stripComments(read("app/experimental/experimental.css"));
  it("prose/authors/tags/links caps end >=100px before the skyline", () => {
    const wide = css.match(
      /@media \(min-width:1101px\)\{\s*\.idx-ghost \.idx-skyline\{width:(\d+)px;height:(\d+)px\}\s*\.idx-thread\{width:(\d+)px\}/,
    );
    const caps = [".idx-authors", ".idx-main p", ".idx-tags", ".idx-links"].map(
      (sel) => {
        const m = css.match(
          new RegExp(sel.replace(".", "\\.") + "\\{[^}]*max-width:(\\d+)px"),
        );
        return m ? parseInt(m[1]) : NaN;
      },
    );
    if (!wide || caps.some(Number.isNaN))
      violation(
        "wide skyline/thread sizes or index column caps unparsable",
        "keep >=1101px .idx-ghost .idx-skyline + .idx-thread widths and 656px max-width caps explicit in experimental.css",
        "app/experimental/experimental.css",
      );
    const skylineLeft = 1124 - 18 - parseInt(wide![1]);
    for (const cap of caps)
      if (40 + cap > skylineLeft - 100)
        violation(
          `index column cap ${cap}px ends ${Math.round(40 + cap - skylineLeft)}px into the skyline column`,
          "cap prose/authors/tags/links at 656px (40+656=696, skyline starts 830 at the wrap cap, 134px gutter)",
          "app/experimental/experimental.css",
        );
    if (wide![1] !== wide![3])
      violation(
        `skyline ${wide![1]}px and thread ${wide![3]}px no longer share both edges`,
        "keep .idx-ghost .idx-skyline and .idx-thread the same width (276px) at >=1101px",
        "app/experimental/experimental.css",
      );
  });
  it("ghost column (skyline + thread only) fits the shortest entry", () => {
    /* 2026-12-18 the ghost column outgrew the shortest entry
       (Say hello, 269px) when it carried numeral + skyline +
       coords. Wave 93: skyline 64 + gap 8 is the whole column
       for non-plate entries — budget it against that entry. */
    const wide = css.match(
      /@media \(min-width:1101px\)\{\s*\.idx-ghost \.idx-skyline\{width:(\d+)px;height:(\d+)px\}/,
    );
    const gap = css.match(/\.idx-ghost\{[^}]*gap:(\d+)px/);
    if (!wide || !gap)
      violation(
        "wide ghost column sizes unparsable",
        "keep the >=1101px skyline size and .idx-ghost gap explicit in experimental.css",
        "app/experimental/experimental.css",
      );
    const column = parseInt(wide![2]) + parseInt(gap![1]);
    if (column > 257)
      violation(
        `ghost column ${column}px outgrows the shortest entry (269px, 12px slack)`,
        "keep the skyline at 64px tall so the column clears Say hello",
        "app/experimental/experimental.css",
      );
  });
  it("meridian plate deleted, not orphaned (wave 93)", () => {
    const src = read("app/experimental/Experimental.tsx");
    if (src.includes("MeridianPlate") || css.includes(".idx-meridian"))
      violation(
        "meridian plate back as dead code/CSS — its numeral is deleted",
        "keep MeridianPlate and .idx-meridian deleted from Experimental.tsx + experimental.css (#213)",
        "app/experimental/Experimental.tsx",
      );
  });
  it("ghost numeral / numwrap / coords CSS deleted (wave 93)", () => {
    if (/\.idx-ghost-num|\.idx-numwrap|\.idx-coords/.test(css))
      violation(
        "orphan numeral/coords CSS back — nothing renders those classes",
        "keep .idx-ghost-num/.idx-numwrap/.idx-coords out of experimental.css (#213)",
        "app/experimental/experimental.css",
      );
  });
  it("tablet city footer stays at plate scale with its chart axis", () => {
    /* 2026-12-18: the <=1100px footer city at 400px was 45%
       larger than the desktop plate city (276px) — chunky towers
       and a dead field left of them at 768-1100. Cap it near
       plate scale and keep the dotted axis that carries the
       ground line across the entry column. */
    const footer = css.match(
      /@media \(max-width:1100px\)\{\s*\.idx-ghost\{[^}]*\}[\s\S]*?\.idx-ghost \.idx-skyline\{width:min\((\d+)px/,
    );
    if (!footer)
      violation(
        "tablet city footer width unparsable",
        "keep .idx-ghost .idx-skyline width:min(<px>,100%) explicit in the <=1100px block",
        "app/experimental/experimental.css",
      );
    if (parseInt(footer![1]) > 320)
      violation(
        `tablet footer city ${footer![1]}px outscales the 276px desktop plate city`,
        "cap the footer skyline at 312px so towers keep plate scale at 768-1100",
        "app/experimental/experimental.css",
      );
    if (
      !/@media \(min-width:521px\) and \(max-width:1100px\)\{[^}]*\.idx-ghost\{position:relative;top:auto;right:auto\}\s*\.idx-ghost::before/.test(
        css,
      )
    )
      violation(
        "tablet city footer lost its chart axis or its top/right reset — dead field, or top:50% reactivates and clips the coords",
        "keep .idx-ghost{position:relative;top:auto;right:auto} + ::before dotted axis in the 521-1100px band (600-760 column is 474-634px vs the 312px city — dead field without it)",
        "app/experimental/experimental.css",
      );
  });
  it("skyline beacon fits inside its viewBox", () => {
    /* 2026-12-19: tower heights run 14-48 in a 58-tall viewBox
       (ground at 52), so mast top 44-h and beacon cy 42.5-h
       (r 2.6) sat above the box — 13 of 14 entry skylines had
       the beacon clipped clean off. Heights normalise to a
       tallest of 39, putting the beacon top at y 0.9. */
    const src = stripComments(read("app/experimental/Experimental.tsx"));
    /* capH pin superseded wave 126 (#281 DISTRICTS): seeded
       district generator + renormalisation deleted; every
       skyline absolute 14-40, beacon bound is the scale max */
    const beacon = src.match(/className="sky-beacon"[^>]*cy=\{([\d.]+) - tallest\.h\} r=\{([\d.]+)\}/);
    if (src.includes("capH") || !beacon)
      violation(
        "skyline renormalisation returned or beacon geometry unparsable",
        "no capH renormalisation (wave 126 #281: districts print citations, absolute 14-40) and sky-beacon cy={43.5 - tallest.h} r={2.6} in Experimental.tsx",
        "app/experimental/Experimental.tsx",
      );
    const top = parseFloat(beacon![1]) - 40 - parseFloat(beacon![2]);
    if (top < 0)
      violation(
        `skyline beacon top at y ${top.toFixed(1)} — clipped above the 58-tall viewBox`,
        "absolute heights cap at 40 so beacon cy 43.5-40=3.5 minus r 2.6 = top y 0.9 stays inside the viewBox (#281)",
        "app/experimental/Experimental.tsx",
      );
  });
});

describe("skyline beacon answers entry attention", () => {
  /* 2026-12-19 (60fps pattern): hover/focus woke the ghost
     numeral and lifted skyline opacity, but the beacon — the
     city's one live light — sat static through it. Halo ring
     pulses only while the entry holds attention (hover,
     focus-within, deep-link target), never at rest, never
     under reduced motion. */
  it("halo pulses on hover/focus/target, gated no-preference", () => {
    const src = stripComments(read("app/experimental/Experimental.tsx"));
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      /className="sky-beacon-halo"/.test(src) &&
      /\.idx-skyline\{overflow:visible\}/.test(css) &&
      /@keyframes beacon-pulse/.test(css) &&
      /@media \(hover:hover\) and \(prefers-reduced-motion:no-preference\)\{\s*\.idx-entry:hover \.sky-beacon-halo\{animation:beacon-pulse/.test(css) &&
      /\.idx-entry:focus-within \.sky-beacon-halo,\s*\.idx-entry:target \.sky-beacon-halo\{animation:beacon-pulse/.test(css);
    if (!ok)
      violation(
        "skyline beacon pulse missing or ungated — static beacon under attention, or pulsing at rest / under reduced motion",
        "keep sky-beacon-halo in Experimental.tsx and the beacon-pulse animation gated to hover/focus-within/:target under prefers-reduced-motion:no-preference in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("calm chrome: no duplicate controls, one button family", () => {
  /* Owner critique 2026-12-17: "really overwhelming... a billion
     buttons that do the same thing" — the bottom rail duplicated
     the top nav zone-for-zone, the zoom/FIT dock duplicated
     wheel/pinch/brand-home, the hero pill row duplicated Resume
     (in a solid azure no other button wore), and glass tint 0.97
     read milky with a white rim instead of liquid. The rail-dots
     check (#18) encoded the rail itself; it is replaced by the
     stronger rule: those duplicate surfaces stay gone, Resume
     appears once in the hero chrome, no solid-tinted button
     material, and glass tint stays translucent. */
  const map = stripComments(read("app/experimental/MapPage.tsx"));
  const exp = stripComments(read("app/experimental/Experimental.tsx"));
  const isl = stripComments(read("app/experimental/islands.tsx"));
  it("no rail, zoom dock, or hero pill row in the hero chrome", () => {
    for (const banned of ["map-rail", "zoomctl", "map-dock", "hero-links", ">FIT<"])
      if (map.includes(banned))
        violation(
          `duplicate chrome back: ${banned} in MapPage — nav zones, wheel/pinch zoom and brand-home already do these jobs`,
          "one nav only; GitHub/LinkedIn/Email as quiet text links (.hero-social)",
          "app/experimental/MapPage.tsx",
        );
    /* Eighth surface (2026-12-19): the calm pass deleted the
       rail/dock/pill-row markup but left ~15KB of their CSS (plus
       the pre-globe hero, minimap and zone tabs) in
       experimental.css — dead chrome waiting to be revived by a
       stray className, shipped to every visitor. The ban covers
       the stylesheet too: a selector for a surface that does not
       exist is the duplicate chrome in waiting. */
    const css = stripComments(read("app/experimental/experimental.css"));
    for (const banned of [".map-rail", ".zoomctl", ".map-dock", ".hero-links",
      ".minimap", ".globe-hero", ".map-hero", ".zone-tab", ".zone-frame"])
      if (css.includes(banned))
        violation(
          `dead chrome CSS back: ${banned} in experimental.css — the surface was deleted in the calm pass, its styles must not linger`,
          "delete the rule; one nav, quiet links, no rail/dock/pill-row/minimap styles",
          "app/experimental/experimental.css",
        );
  });
  it("entry titles are bare text — no title link duplicates the pill (#217)", () => {
    /* Superseded in place (wave 95): this pin marked the hidden
       duplicate with a ↗; ONE DOOR PER ENTRY deletes the duplicate
       itself, so the pin now asserts its absence. */
    const css = stripComments(read("app/experimental/experimental.css"));
    if (/<a[\s>]/.test(exp.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)?.[1] ?? "<a ") || css.includes(".idx-entry h3 a"))
      violation(
        "entry title link back — a second door to the Paper/View code/Send destination the labelled pill already opens",
        "titles stay bare text; the labelled pill / contact primary is the one door, no .idx-entry h3 a CSS",
        "app/experimental/Experimental.tsx",
      );
  });
  it("Resume once in hero chrome; buttons one clear-glass family, tint translucent", () => {
    const resumes = (map.match(/RESUME_HREF/g) ?? []).length;
    if (resumes !== 2) // import + the single nav button
      violation(
        `RESUME_HREF appears ${resumes}x in MapPage — Resume duplicated in hero chrome`,
        "Resume lives once, in the nav, same clear glass as every button",
        "app/experimental/MapPage.tsx",
      );
    for (const [name, src] of [["MapPage", map], ["Experimental", exp], ["islands", isl]] as const) {
      if (/material="tinted"/.test(src))
        violation(
          `solid tinted button material in ${name} — one button reads as a foreign colour again`,
          "clear glass for every button; emphasis by size/weight only",
          `app/experimental/${name}.tsx`,
        );
      for (const m of src.matchAll(/tint=\{([\d.]+)\}/g))
        if (parseFloat(m[1]) > 0.68)
          violation(
            `glass tint ${m[1]} in ${name} — milky slab, not liquid glass`,
            "tint <= 0.68 with heavier frost blur; rim via optics borderAlpha <= 0.1",
            `app/experimental/${name}.tsx`,
          );
    }
  });
  it("globe node labels wear the glass face, never a solid loud fill", () => {
    /* Same critique, second surface (found 2026-12-17 evening):
       the @GrokSet node label kept its solid azure gradient after
       every other button went clear glass — one foreign-colour
       button floating on the calm hero. Node labels are buttons;
       the plate's emphasis is size/weight/rim, not a solid fill.
       (The Index plate card and the NOW badge keep the loud
       budget — content, not chrome.) */
    const css = stripComments(read("app/experimental/experimental.css"));
    for (const m of css.matchAll(/\.globe-node(?:\.[\w-]+)?(?::[\w-]+)?\s*\{([^}]*)\}/g)) {
      const body = m[1];
      if (/background[^;]*(#1d6bc6|#3d90ff|#124d96|var\(--loud\))/.test(body))
        violation(
          `solid loud fill on a globe node label: ${m[0].slice(0, 60)}...`,
          "glass face like every label; plate emphasis by tier size, azure rim and glow",
          "app/experimental/experimental.css",
        );
    }
  });
  it("hero corner cards wear calm glass, not the pre-calm milky slab", () => {
    /* Same critique, third surface (found 2026-12-17 night): the
       role/stats corner cards get their backing from CSS, not a
       GlassCard tint prop, so the tint scan above never saw their
       rgba(28,40,72,.8) + blur(10px) — at 761–1180px, phone and
       short landscape they sat as opaque slabs beside the liquid
       nav. CSS glass obeys the same budget: alpha <= 0.56 (the
       panel's tint), frost blur >= 16px carrying readability. */
    const css = stripComments(read("app/experimental/experimental.css"));
    for (const m of css.matchAll(/\.hero-roleblock,\.hero-stats\s*\{([^}]*)\}/g)) {
      const body = m[1];
      const bg = body.match(/background:rgba\(\d+,\d+,\d+,([\d.]+)\)/);
      if (!bg) continue;
      const blur = body.match(/backdrop-filter:blur\((\d+)px\)/);
      if (parseFloat(bg[1]) > 0.56 || !blur || parseInt(blur[1]) < 16)
        violation(
          `hero corner card backing alpha ${bg[1]} blur ${blur?.[1] ?? "none"}px — milky slab beside the liquid nav`,
          "alpha <= 0.56 with frost blur >= 16px, like every calm-glass surface",
          "app/experimental/experimental.css",
        );
    }
  });
  it("buttons press calm — no vendored GlassButton press flash", () => {
    /* Same critique, fifth surface (found 2026-12-18 pressing the
       buttons, not just looking at them): the vendored GlassButton
       always swells, and a swelling glass host takes the engine's
       press flash (GLOW 3.55) — on the midnight ground every press
       filled the pill solid periwinkle (145,183,255), still azure
       seconds after release: the solid tinted button he banned,
       off-palette, on the most-touched state. GlassButton exposes
       no swell/optics prop and the vendored files stay untouched,
       so buttons are CalmButton on GlassLayer with swell off
       (soft surface light + CSS scale). Re-importing GlassButton
       anywhere in /experimental brings the flash back. */
    for (const [name, src] of [["MapPage", map], ["Experimental", exp], ["islands", isl]] as const) {
      if (/glass-button|GlassButton/.test(src))
        violation(
          `vendored GlassButton back in ${name} — its press flash fills the pill solid periwinkle on the midnight ground`,
          "CalmButton (GlassLayer swell={false}) for every button; emphasis by size/weight only",
          `app/experimental/${name}.tsx`,
        );
    }
    const calm = stripComments(read("app/experimental/CalmButton.tsx"));
    if (!/swell=\{false\}/.test(calm))
      violation(
        "CalmButton glass swells again — swelling hosts take the engine press flash",
        "swell={false} pull={false} on the GlassLayer; feedback is the .calm-btn CSS scale",
        "app/experimental/CalmButton.tsx",
      );
  });
  it("Index finale carries one Send button, not two in one viewport", () => {
    /* Same critique, fourth surface (found 2026-12-18): the Say
       hello entry's "Send a message" button and the closing
       plate's identical primary sat ~500px apart, both visible
       in one 1440x900 viewport at the foot of the Index, with
       dead GitHub/LinkedIn tag chips duplicating the closing
       row's live buttons. The finale's one link row lives in
       the entry; the closing plate is name/line/signature. */
    const sends = (exp.match(/>Send a message</g) ?? []).length;
    if (sends !== 1)
      violation(
        `"Send a message" button appears ${sends}x in the Index — duplicate finale chrome`,
        "one finale link row, in the Say hello entry; closing plate carries no buttons",
        "app/experimental/Experimental.tsx",
      );
  });
  it("wide landscape keeps its quiet links", () => {
    /* Fifth surface (found 2026-12-19): .hero-social was
       display:none at max-height:520 from the rail era — the row
       would have fought the bottom rail + zoom dock, both deleted
       in the calm pass — so at 844x390 the hero had no
       GitHub/LinkedIn/Email surface outside the menu while every
       other state carries the quiet-links row. Wide landscape
       (>=700) restores it bottom-centre over the lower limb like
       desktop; narrow landscape stays hidden. */
    const css = stripComments(read("app/experimental/experimental.css"));
    const band = css.match(
      /@media \(max-height:520px\) and \(min-width:700px\)\{\s*\.hero-social\{([^}]*)\}/,
    );
    if (!band || !/display:flex/.test(band[1]))
      violation(
        "wide-landscape hero has no quiet-links row — GitHub/LinkedIn/Email only inside the menu at 844x390",
        "restore .hero-social{display:flex;bottom:14px} at max-height:520px/min-width:700px in experimental.css (rail/dock it fought are deleted)",
        "app/experimental/experimental.css",
      );
  });
  it("skip link wears clear glass below the nav, not a solid loud slab over the brand", () => {
    /* Sixth surface (found 2026-12-19 tabbing the hero): the skip
       link — first keyboard stop — was the last solid azure button
       on the page (background:var(--loud)), and at top:12/left:16
       it covered the nav brand ("erat Ercevik"). It is chrome, so
       it wears the one clear-glass family and lands centred below
       the nav, in the name gap, covering neither brand nor links. */
    const css = stripComments(read("app/experimental/experimental.css"));
    const base = css.match(/a\.skip\{([^}]*)\}/);
    const focus = css.match(/\.skip:focus\{([^}]*)\}/);
    const bg = base?.[1].match(/background:rgba\(\d+,\d+,\d+,([\d.]+)\)/);
    const blur = base?.[1].match(/backdrop-filter:blur\((\d+)px\)/);
    const top = focus?.[1].match(/top:(\d+)px/);
    /* Ninth surface (found 2026-12-19, same tab audit): the root
       layout's own .skip-link (-> #main-content) also renders on
       this route, but <main> here is id="main" — the target does
       not exist, so the FIRST Tab stop was a dead white slab over
       the brand and the glass skip above was second. The root
       link must stay suppressed on this route (one skip per page). */
    const rootSkipSuppressed = /\.skip-link\{display:none!important\}/.test(css);
    if (
      !base || !bg || parseFloat(bg[1]) > 0.56 || !blur || parseInt(blur[1]) < 16 ||
      !/left:50%/.test(base[1]) || /var\(--loud\)/.test(base[1]) ||
      !top || parseInt(top[1]) < 80 || !rootSkipSuppressed
    )
      violation(
        "skip link is a solid loud slab over the nav brand again (first keyboard stop)",
        "a.skip clear glass: rgba alpha <=0.56 + backdrop blur >=16px, left:50% centred, .skip:focus top >=80px below the nav",
        "app/experimental/experimental.css",
      );
  });
  it("OG card shows the current world, not a deleted page (#216)", () => {
    /* Seventh surface (found 2026-12-19, recaptured wave 94
       2026-12-26): the shared-link card was a pre-deslop,
       pre-ferrofluid hero — numbered nav, numbered pills,
       longitude readouts, hero stats band, dither-dot globe —
       every element deleted by the 2026-12-26 deslop order, on
       the page's most-shared surface, and the hash pin protected
       it. An image cannot be source-scanned, so the reviewed
       capture is hash-pinned: regenerating must update this pin
       in the same commit, after looking at the new capture
       (name once in backdrop, ferrofluid body, no numbering /
       stats / readouts). JPEG q88 over PNG: 114,827 vs 1,129,721
       bytes; over WebP because some scrapers reject WebP OG. */
    const jpg = readFileSync(join(ROOT, "public/assets/og-experimental.jpg"));
    const hash = createHash("sha256").update(jpg).digest("hex");
    /* JPEG SOF0/SOF2 header carries height/width */
    let dims: [number, number] | null = null;
    for (let k = 2; k + 9 < jpg.length;) {
      if (jpg[k] !== 0xff) break;
      const marker = jpg[k + 1];
      const len = jpg.readUInt16BE(k + 2);
      if (marker === 0xc0 || marker === 0xc2) {
        dims = [jpg.readUInt16BE(k + 7), jpg.readUInt16BE(k + 5)];
        break;
      }
      k += 2 + len;
    }
    const page = read("app/experimental/page.tsx");
    const ok =
      hash === "f1b4e62eb40598b3ad5de7f5670c473196f91dbf93ae7cb72809ca1ac95b0f3c" &&
      dims !== null && dims[0] === 1200 && dims[1] === 630 &&
      jpg.length <= 300000 &&
      !exists("public/assets/og-experimental.png") &&
      (page.match(/og-experimental\.jpg/g) ?? []).length === 2 &&
      !page.includes("og-experimental.png") &&
      page.includes("ferrofluid world of papers, roles, and projects");
    if (!ok)
      violation(
        `OG card drifted (hash=${hash.slice(0, 12)} dims=${dims} bytes=${jpg.length})`,
        "capture the current hero at 1200x630, inspect it (name once, ferrofluid body, no numbering/stats/readouts), encode JPEG q88 <=300KB as og-experimental.jpg, point page.tsx at it, then update the hash pin in structure.test.ts (#216)",
        "public/assets/og-experimental.jpg",
      );
  });
});

describe("keyboard focus order follows the visual order", () => {
  /* Found 2026-12-17 tabbing the hero: the header sat after the
     globe view in the DOM, so focus walked all 14 globe nodes and
     the social row before reaching the nav that sits at the top
     of the screen — Resume was the 18th stop. DOM order is tab
     order; the nav is absolute-positioned, so moving it first in
     the section changes nothing visually. */
  it("header.map-nav precedes the globe nodes in MapPage source", () => {
    const map = stripComments(read("app/experimental/MapPage.tsx"));
    const nav = map.indexOf('className="map-nav"');
    const nodes = map.indexOf("globe-node tier");
    if (nav < 0 || nodes < 0 || nav > nodes)
      violation(
        "nav after globe nodes in DOM — tab order walks 14 nodes before the top nav",
        "keep <header className=\"map-nav\"> before the map-view div; it is absolute + z-indexed, so visual stacking is unchanged",
        "app/experimental/MapPage.tsx",
      );
  });

  /* Active-zone marking (2026-12-19): the phone menu marked the
     current zone with aria-current, the desktop nav only bolded
     it by text-shadow — easy to miss at a glance, invisible to
     assistive tech. Desktop zone buttons carry aria-current and
     the active label wears the loud-hi chart tick. */
  it("desktop nav marks the active zone with tick + aria-current", () => {
    const map = stripComments(read("app/experimental/MapPage.tsx"));
    const css = stripComments(read("app/experimental/experimental.css"));
    if (!/className=\{railOn === z\.id \? "active" : ""\}\s*aria-current=\{railOn === z\.id \? "true" : undefined\}/.test(map))
      violation(
        "desktop nav active zone has no aria-current — menu marks current place, nav does not",
        'add aria-current={railOn === z.id ? "true" : undefined} to the desktop zone buttons in MapPage',
        "app/experimental/MapPage.tsx",
      );
    if (!/\.map-nav \.links button\.active::after\{[^}]*background:var\(--loud-hi\)/.test(css))
      violation(
        "desktop nav active zone tick missing — bold-by-shadow alone reads as no marking",
        "keep .map-nav .links button.active::after as the loud-hi dot under the active label",
        "app/experimental/experimental.css",
      );
  });
});

describe("corner keep-out covers near-side pills", () => {
  /* Found 2026-12-17 dragging south at 1440: the UCSC Researcher
     pill fragmented across the stats corner ("…ese Researcher"
     ghosting through TWEETS STUDIED) because above 1180 only
     far-side labels faded at the corners — a near-side city at
     the south-east limb sailed into the bare-text stats block.
     The tablet channel slide must extend past 1180 with the
     desktop corner geometry (4vw insets, role 308/206, stats
     300/153, bottom:104); a fade instead killed home-view
     labels at 1181 (Course Assistant gone, Toolbox ghosted). */
  it("channel slide has no 1180 ceiling and mirrors desktop corners", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const fn = src.match(/const clampTabletChannel = \(q: Placed\) => \{([\s\S]*?)\n    \};/);
    if (!fn)
      violation(
        "corner channel slide missing or reshaped",
        "keep clampTabletChannel in MapPage.tsx sliding pills into the channel between role/stats corners at every width >=921",
        "app/experimental/MapPage.tsx",
      );
    const body = fn![1];
    const band = body.match(/if \(w < (\d+)(?: \|\| w > (\d+))? \|\| h <= 520\) return;/);
    const deskOk =
      /w \* 0\.04 \+ Math\.min\(308, w \* 0\.26\)/.test(body) &&
      /w \* 0\.96 - Math\.min\(300, w \* 0\.26\)/.test(body) &&
      /h - 104 - 206/.test(body) && /h - 104 - 153/.test(body);
    const exempt = /q\.id === focusId/.test(body) &&
      /q\.id === selectedRef\.current/.test(body);
    /* Zoom surface (2026-12-19): wheel-zoom pushes an east-limb
       pill radially into the stats block — 130px+ of horizontal
       intrusion at only ~40px below the card top — so a blend
       keyed on vertical depth alone slid it half-way and left
       "GenPlay AI" fragmented under 1.09M at max zoom. The blend
       depth must include horizontal intrusion on both corners. */
    const depthOk =
      /roleR - \(q\.lx - q\.half\)/.test(body) &&
      /q\.lx \+ q\.half - statsL/.test(body);
    if (!band || parseFloat(band![1]) > 921 || band![2] !== undefined ||
        !deskOk || !exempt || !depthOk || /q\.z/.test(body))
      violation(
        `corner channel slide band=${band?.[1]}..${band?.[2] ?? "open"} deskGeometry=${deskOk} exempt=${exempt} intrusionDepth=${depthOk} zGated=${/q\.z/.test(body)} lets a near-side pill fragment across the stats/role corners above 1180`,
        "clampTabletChannel: no upper width bound, desktop rects role 4vw+min(308,26vw)/206 stats 4vw+min(300,26vw)/153 bottom:104, no z gate, focus/selected exempt on desktop, blend depth = max(vertical overlap, horizontal intrusion roleR-(lx-half) / lx+half-statsL)",
        "app/experimental/MapPage.tsx",
      );
  });
  /* Same bare corners, canvas surface (2026-12-18): the channel
     slide moves pills, but a keyboard-focus flight to Course
     Assistant parked Toolbox's city cluster itself under the
     stats block — TWEETS STUDIED and +40% printed over lit
     towers. The social row already solved its version with a
     soft deep-space clearing; the bare desktop corners (>1180,
     where no frosted card backs them) need the same, or the
     next flight/drag puts a skyline through the numbers. */
  it("bare desktop corners carry a deep-space clearing", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const band = css.match(
      /@media screen and \(min-width:1181px\) and \(min-height:521px\)\{([\s\S]*?)\n\}/,
    );
    const ok = !!band &&
      /\.hero-roleblock::before,\.hero-stats::before\{/.test(band[1]) &&
      /radial-gradient\(56% 54% at 50% 50%,rgba\(7,12,28,\.8[0-9]\),rgba\(7,12,28,\.5[0-9]\) 55%,rgba\(7,12,28,0\) 80%\)/.test(band[1]) &&
      /z-index:-1/.test(band[1]);
    if (!ok)
      violation(
        "bare desktop role/stats corners have no deep-space clearing — a flown-to city cluster prints through TWEETS STUDIED / +40%",
        "add @media screen and (min-width:1181px) and (min-height:521px) .hero-roleblock::before,.hero-stats::before radial-gradient(56% 54% at 50% 50%,rgba(7,12,28,.84),rgba(7,12,28,.52) 55%,transparent 80%) + glyph text-shadow halo — closest-side shrinks to the short axis, and a clearing reaching its box edge reads as a hard-edged slab z-index:-1 in experimental.css, like .hero-social::before",
        "app/experimental/experimental.css",
      );
  });
  /* Third surface (2026-12-19): the social row's own clearing was
     still the dial-tick model — closest-side shrinks to the row's
     short axis, so a city rotated to the south limb printed its
     towers through LINKEDIN while the corners beside it were
     already cleared. The row needs the same explicit ellipse.
     Mistake #94 (2026-12-21): .86 centre still let a bright
     south-limb tower print through LINKEDIN after a drag at
     1440 — deepened to .96/.78, ellipse 56% 62%. */
  it("social row clearing is an explicit ellipse, not closest-side", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const band = css.match(
      /@media \(min-width:761px\)\{\s*\.hero-social::before\{([^}]*)\}/,
    );
    const ok = !!band &&
      /radial-gradient\(56% 62% at 50% 50%,rgba\(7,12,28,\.9[0-9]\),rgba\(7,12,28,\.7[0-9]\) 55%,rgba\(7,12,28,0\) 82%\)/.test(band[1]) &&
      !/closest-side/.test(band[1]);
    if (!ok)
      violation(
        "social row clearing is closest-side — a south-limb city prints its towers through LINKEDIN",
        "give .hero-social::before the corner recipe: inset:-30px -72px, radial-gradient(56% 62% at 50% 50%,rgba(7,12,28,.96),rgba(7,12,28,.78) 55%,rgba(7,12,28,0) 82%) + glyph halo in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("short-height panel keeps a reading window", () => {
  /* Found 2026-12-17 at 844x390: the panel's stacked sticky footer
     (173px) took 59% of the 294px card — kicker + title + footer,
     authors/bullets entirely under the footer face (11px of
     authors visible; 0px body at 740x360, 48px at 1280x600).
     Short windows must fold the footer to two rows (actions +
     prev/next, meta slim below) and landscape sheets must widen
     and take the full height under the nav. */
  const css = stripComments(read("app/experimental/experimental.css"));
  it("max-height:640 folds the footer, max-height:560 widens the sheet", () => {
    const fold = css.match(/@media \(max-height:640px\)\{([\s\S]*?)\n\}/);
    const wide = css.match(/@media \(max-height:560px\)\{([\s\S]*?)\n\}/);
    const foldOk = !!fold &&
      /\.map-panel \.pfoot\{display:grid/.test(fold[1]) &&
      /\.map-panel \.pmeta\{grid-column:2;grid-row:1/.test(fold[1]) &&
      /\.map-panel \.pchips\{grid-column:1\/-1;grid-row:2/.test(fold[1]);
    const wideOk = !!wide &&
      /\.map-panel \.pchips\{grid-column:2;grid-row:1/.test(wide[1]) &&
      /width:min\(600px,calc\(100vw - 28px\)\)/.test(wide[1]) &&
      /max-height:calc\(100dvh - 86px\)/.test(wide[1]);
    if (!foldOk || !wideOk)
      violation(
        `short-height panel fold=${foldOk} widen=${wideOk} — the 173px stacked footer eats the reading window in landscape/short windows`,
        "keep @media (max-height:640px) two-row pfoot grid (plinks/chips row 1, pmeta row 2) and @media (max-height:560px) width:min(600px,100vw-28px) + card max-height:calc(100dvh - 86px) in experimental.css",
        "app/experimental/experimental.css",
      );
  });
  /* Second surface 2026-12-19: the phone menu sheet is a fixed
     ~545px column with no inner scroll, so below ~635px height
     (844x390 landscape, 390x560 small portrait) Contact/Index,
     the social links and the legend clipped inside the hero's
     overflow:hidden — unreachable, page scroll carries the
     hero away. Short heights must cap the sheet to the height
     under the nav with rows sharing it, and wide-short splits
     the contents two-column so rows keep tap height. */
  it("short-height menu sheet fits under the nav", () => {
    const fit = css.match(
      /@media \(max-width:920px\) and \(max-height:640px\)\{([\s\S]*?)\n\}/,
    );
    const cols = css.match(
      /@media \(min-width:700px\) and \(max-width:920px\) and \(max-height:520px\)\{([\s\S]*?)\n\}/,
    );
    const fitOk = !!fit &&
      /\.m-menu\{top:calc\(100\% \+ 1px\);height:calc\(100dvh - 83px\);max-height:calc\(100dvh - 83px\)/.test(fit[1]) &&
      /\.m-menu>button,\.m-menu>a\{flex:1 1 0;min-height:0/.test(fit[1]) &&
      /\.m-menu \.m-links\{flex-wrap:nowrap/.test(fit[1]);
    const colsOk = !!cols &&
      /\.m-menu\{display:grid;grid-template-columns:1fr 1fr/.test(cols[1]) &&
      /\.m-menu>button:first-of-type\{grid-column:1\/-1\}/.test(cols[1]);
    if (!fitOk || !colsOk)
      violation(
        `short-height menu fit=${fitOk} cols=${colsOk} — the 545px sheet clips Contact/Index/links/legend inside the hero below ~635px height`,
        "keep @media (max-width:920px) and (max-height:640px) .m-menu top:calc(100% + 1px) flush + height/max-height calc(100dvh - 83px) with flex:1 rows + nowrap links, and the 700-920/max-height:520 two-column grid, in experimental.css",
        "app/experimental/experimental.css",
      );
  });
  /* Third surface 2026-12-19: the fill rule stretches menu rows
     with the sheet, but type stayed 17px — at 768x1024 each row
     is ~130px tall carrying a phone-sized label, a cavern with
     words stranded in it. Above 640px tall the contents type
     scales with sheet height (clamp by dvh), number/count/leader
     in em so the row scales as one piece of type. */
  it("tall menu sheet scales its contents type with height", () => {
    const scale = css.match(
      /@media \(max-width:920px\) and \(min-height:641px\)\{([\s\S]*?)\n\}/,
    );
    const ok = !!scale &&
      /\.m-menu>button,\.m-menu>a\{font-size:clamp\(17px,2\.7dvh,27px\)/.test(scale[1]) &&
      /\.m-menu \.lnum\{font-size:\.68em\}/.test(scale[1]) &&
      /\.m-menu \.m-count\{font-size:\.62em\}/.test(scale[1]);
    /* Fourth surface 2026-12-19: menu-open side effects (corners +
       social row hidden) were unbanded while the button/sheet exist
       only <=920px — resizing/rotating across 921px with the menu
       open stranded the state on desktop with corners/social
       hidden and no visible close control. The hides must live
       inside max-width:920px bands. */
    const banded =
      /@media \(max-width:920px\)\{\s*\.mapsec\.menu-open \.hero-corner\{/.test(css) &&
      /@media \(max-width:920px\)\{\s*\.mapsec\.menu-open \.hero-social\{/.test(css) &&
      !/^\.mapsec\.menu-open \.hero-corner\{/m.test(css) &&
      !/panel-open \.hero-social,\.mapsec\.menu-open/.test(css);
    if (!ok || !banded)
      violation(
        `tall menu sheet keeps phone-sized type in stretched rows (~130px rows, 17px labels at 768x1024) or menu-open hides escape their <=920px band (banded=${banded})`,
        "keep @media (max-width:920px) and (min-height:641px) scaling .m-menu row type clamp(17px,2.7dvh,27px) with .lnum .68em / .m-count .62em, and band .mapsec.menu-open .hero-corner/.hero-social hides inside @media (max-width:920px), in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("forced colors grounds the whole page", () => {
  /* Found 2026-12-18 at 1440x900: canvas globe yielded, but the
     .mapsec/#index gradient fields are background-images, which
     forced-colors does not repaint — midnight field stayed, every
     text run got a Canvas backing slab, and the gradient-clipped
     backdrop name rendered as one huge white slab. Grounds must go
     plain Canvas and gradient text must take CanvasText fill. */
  it("section grounds are Canvas and name fill is CanvasText", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const blocks = [...css.matchAll(/@media \(forced-colors: ?active\)\{([\s\S]*?)\n\}/g)]
      .map((m) => m[1]).join("\n");
    const ok =
      /\.mapsec,#index\{background:Canvas !important;background-image:none !important\}/.test(blocks) &&
      /\.globe-name,\.globe-name \.cy\{[^}]*-webkit-text-fill-color:CanvasText !important/.test(blocks);
    if (!ok)
      violation(
        "forced-colors leaves gradient grounds + transparent-fill name — midnight field with Canvas text slabs and a white name slab",
        "add @media (forced-colors: active) .mapsec,#index{background:Canvas !important;background-image:none !important} and .globe-name{-webkit-text-fill-color:CanvasText !important} in experimental.css",
        "app/experimental/experimental.css",
      );
  });
  /* Second surface 2026-12-19: the vendored glass engine injects
     [data-glass-host][data-glass-ready]{background:transparent!important}
     after this stylesheet at equal specificity, so the forced Canvas
     face never landed — menu/panel computed rgba(255,255,255,0) and
     the backdrop name + pills bled through the open sheet. The
     [class] specificity step is the fix; legend dots also computed
     white-on-Canvas and the colophon caption orphaned. */
  it("glass faces outrank the injected transparent rule; legend dots ink", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const blocks = [...css.matchAll(/@media \(forced-colors: ?active\)\{([\s\S]*?)\n\}/g)]
      .map((m) => m[1]).join("\n");
    const ok =
      /\[data-glass-host\]\[data-glass-ready\]\[class\]\{background:Canvas !important/.test(blocks) &&
      /\.legend \.h i[^{]*\{background:Canvas;\s*border:1\.5px solid CanvasText/.test(blocks) &&
      /\.legend \.m i[^{]*\{background:CanvasText\}/.test(blocks) &&
      /\.col-globe-fig\{display:none\}/.test(blocks);
    if (!ok)
      violation(
        "forced-colors glass faces transparent (vendored injected rule wins the tie) — name/pills bleed through menu and panel; legend dots white-on-Canvas",
        "in experimental.css forced block use [data-glass-host][data-glass-ready][class]{background:Canvas !important}, hollow/solid CanvasText legend dots, hide .col-globe-fig",
        "app/experimental/experimental.css",
      );
  });
});

describe("reduced transparency yields the glass canvas", () => {
  /* Third surface of the degraded-glass class (#24), 2026-12-19:
     prefers-reduced-transparency gave glass hosts an opaque face,
     but the vendored glass canvas paints its refracted backdrop
     over that face — the phone menu still showed city-light
     bokeh blobs behind every row for users who asked for no
     transparency. Forced-colors already hides the canvas; the
     reduced-transparency block must too. */
  it("glass canvas hidden, opaque face + rim kept", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const blocks = [...css.matchAll(/@media \(prefers-reduced-transparency: ?reduce\)\{([\s\S]*?)\n\}/g)]
      .map((m) => m[1]).join("\n");
    const ok =
      /\[data-glass-host\] > canvas\{display:none !important\}/.test(blocks) &&
      /background-color:#182344 !important;border:1px solid var\(--line2\)/.test(blocks);
    if (!ok)
      violation(
        "reduced-transparency glass still refracts — canvas bokeh paints over the opaque face in menu/nav/panel",
        "in experimental.css reduced-transparency block hide [data-glass-host] > canvas and keep the opaque #182344 face with a --line2 rim",
        "app/experimental/experimental.css",
      );
  });
});

describe("panel continuity: sheet drag, exit render, pill ghost", () => {
  /* Reel 23 (2026-12-19, Mobbin + 60fps): the phone panel was a
     static card with only a close button, and closing unmounted
     the entry in the same frame on every surface — the sheet
     popped out of existence while its exit transition played on
     an empty shell, the same "one moving part is the part you
     are not reading" class as the prev/next instant swap. The
     sheet drags (rubber-band + velocity spring), the closing
     entry stays rendered through its exit, and the desktop pill
     travels into the panel header. Source-scanned so a refactor
     cannot silently drop the physics back to a pop. */
  it("sheet physics, exit render and ghost stay wired", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const css = stripComments(read("app/experimental/experimental.css"));
    const sheet =
      /sheet-grab/.test(src) &&
      /Math\.pow\(-s\.dy, 0\.72\)/.test(src) &&
      /s\.dy > 88 \|\| \(s\.dy > 24 && vy > 0\.45\)/.test(src) && /* wave 87: vy from sheetVy window, #200 */
      /springSheet\(from, s\.h \+ 56/.test(src) &&
      /\.sheet-grab\{display:block/.test(css);
    const exit =
      /exitId \? byId\[exitId\]/.test(src) &&
      /skipExit\.current = true/.test(src);
    const ghost =
      /pendingGhost\.current = \{ id, origin \}/.test(src) &&
      /spawnGhost\(pending\.id, pending\.origin, panelHeadRect\(\)\)/.test(src) &&
      /\.pill-ghost\{position:fixed/.test(css);
    /* Third surface (2026-12-19): desktop panel was top-anchored, so
       the prev/next footer rode the height FLIP (@GrokSet 744px ->
       Orchestrade 538px at 1440x900) and a repeated next-click landed
       on the globe where the button had been, closing the panel.
       Bottom-anchored like the phone sheet, the footer never moves;
       the ghost header target must be measured from the rendered
       height, not the old fixed y:112. */
    const anchor =
      /\.map-panel\{position:absolute;z-index:30;bottom:var\(--space-4\);right:var\(--space-4\)/.test(css) &&
      /window\.innerHeight - 22 - h \+ 30/.test(src);
    /* Second surface (2026-12-19): walking prev/next swapped
       entries of very different heights (@GrokSet sheet 688px ->
       Orchestrade 488px at 390x844) and the top edge teleported
       200px in one frame. select() must capture the resting
       height (reduced-motion exempt) and the layout effect must
       FLIP-animate height on the sheet ease. */
    const resize =
      /panelHFrom\.current =\s*panelRef\.current\?\.getBoundingClientRect\(\)\.height/.test(src) &&
      /selectedRef\.current !== id && !reduced\.current/.test(src) &&
      /el\.animate\(\s*\[\{ height: `\$\{from\}px` \}, \{ height: `\$\{to\}px` \}\],\s*\{ duration: 460, easing: "cubic-bezier\(\.32,\.72,0,1\)" \}/.test(src);
    if (!sheet || !exit || !ghost || !resize || !anchor)
      violation(
        "panel continuity regressed — phone sheet lost its drag physics, close pops instantly, pill no longer travels into the panel, prev/next height teleports between entries, or the desktop footer moves under a repeated next-click",
        "restore sheet-grab drag (rubber-band pow .72, dismiss dy>88 or flick vy>.45, springSheet dismiss), exitId render through close, pendingGhost pill->measured panelHeadRect, the panelHFrom height FLIP (460ms cubic-bezier(.32,.72,0,1), reduced-motion exempt), and the bottom:--space-4 (24px) desktop panel anchor in MapPage.tsx + experimental.css",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("keyboard focus halo stays in the azure family", () => {
  /* Found 2026-12-19 tabbing the hero: the skip link — the first
     keyboard stop — wore a bright cyan halo (rgb(0,216,255), the
     root site's --portfolio-accent from globals.css :focus-visible).
     experimental.css overrode the outline colour but not the
     box-shadow, so every focusable without its own shadow or a
     scoped override inherited the banned cyan identity. The base
     focus rule must declare the azure halo itself; forced-colors
     drops the shadow entirely. */
  it("base focus rule declares the azure halo, forced-colors drops it", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const base = css.match(
      /a:focus-visible,button:focus-visible\{outline:2px solid var\(--loud-hi\);outline-offset:3px;([^}]*)\}/,
    );
    const halo = !!base && /box-shadow:0 0 0 5px rgba\(107,167,255,\.16\)/.test(base[1]);
    const forced = [...css.matchAll(/@media \(forced-colors: ?active\)\{([\s\S]*?)\n\}/g)]
      .map((m) => m[1]).join("\n");
    const forcedOk =
      /a:focus-visible,button:focus-visible\{outline-color:Highlight;box-shadow:none\}/.test(forced);
    if (!halo || !forcedOk)
      violation(
        "keyboard focus halo leaks the root site's cyan --portfolio-accent shadow (skip link first stop) or survives forced-colors",
        "declare box-shadow:0 0 0 5px rgba(107,167,255,.16) on the base a:focus-visible,button:focus-visible rule in experimental.css and box-shadow:none on its forced-colors counterpart — never inherit globals.css focus shadow",
        "app/experimental/experimental.css",
      );
  });
});

describe("prefers-contrast lifts text tokens, never darkens them", () => {
  /* Found 2026-12-19 emulating contrast:more on the Index: the
     media block was a light-theme leftover — --muted #303e5e and
     --dim #445378 on the midnight ground, so asking the OS for
     more contrast made labels and author lines nearly vanish
     (base #9aa7cf/#8492bd). Every text token the block touches
     must end up lighter than its base value. */
  it("contrast-more muted/dim are lighter than base", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const lum = (hex: string) => {
      const c = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const token = (src: string, name: string) =>
      src.match(new RegExp(`${name}:#([0-9a-f]{6})`))?.[1];
    const block = css.match(/@media \(prefers-contrast: ?more\)\{([\s\S]*?)\n\}/)?.[1] ?? "";
    const base = css.slice(0, css.indexOf("@media (prefers-contrast"));
    for (const name of ["--muted", "--dim"]) {
      const b = token(base, name), m = token(block, name);
      if (!b || !m || lum(m) <= lum(b))
        violation(
          `prefers-contrast:more darkens ${name} (${m ? "#" + m : "missing"} vs base #${b}) on the midnight ground — more-contrast users get vanishing labels`,
          `set ${name} in the prefers-contrast block lighter than its base value in experimental.css (light-theme leftovers #303e5e/#445378 are the mistake)`,
          "app/experimental/experimental.css",
        );
    }
  });
});

describe("print link rows keep their own labels", () => {
  /* Mistake #27, third surface (2026-12-19): the root site's
     print stylesheet expands http links with " (url)" and
     underlines them. On /experimental the cover rows already
     spell github.com/bercev / in/berat-ercevik, so the
     expansion became a second grid item in the 110px label
     column wrapping mid-word, and closing pills duplicated
     URLs. Rows + closing pills suppress it (entry action
     pills keep theirs — on paper that URL is the point). */
  it("print suppresses URL expansion on labelled rows/pills", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const blocks = [...css.matchAll(/@media print\{([\s\S]*?)\n\}/g)]
      .map((m) => m[1]).join("\n");
    /* Fourth surface (2026-12-19, Letter PDF): entry titles are
       http links, printing the raw URL inline against the title,
       duplicated in the Paper pill; the cover side split squeezed
       the contents track at print width, counts wrapping under
       labels. Title expansion suppressed, cover side stacks. */
    const ok =
      /#index \.idx-linkrows a::after,#index \.idx-close-links a::after\{content:none\}/.test(blocks) &&
      /#index a\{text-decoration:none !important\}/.test(blocks) &&
      /\.idx-cover-side\{display:block;max-width:none\}/.test(blocks) &&
      /\.idx-finale small\{white-space:nowrap\}/.test(blocks);
    if (!ok)
      violation(
        "print expands labelled link rows with duplicate URLs or squeezes the cover side at print width (root print stylesheet leak)",
        "add @media print #index .idx-linkrows a::after,#index .idx-close-links a::after{content:none}, #index a{text-decoration:none !important}, .idx-cover-side{display:block;max-width:none} and .idx-finale small{white-space:nowrap} in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("pills clear their own skyline", () => {
  /* Mistake #28 (2026-12-19): pill offset was a fixed 40px from
     the plaza centre, but a limb skyline leans outward along the
     pill's radial direction — signature tower top ~54px out at
     1440 — so SkillOptimizer's pill sat opaque across its own
     towers (Course Assistant/Toolbox grazed theirs) while centre
     cities (nameplate bias) and the selected pill (descent ramp)
     floated clear. The nameKeepOut shelf target was modelled on
     the letter alone, parking UC Santa Cruz's pill right end
     through its skyline in the name gap. */
  it("offset clears projected tower tops; shelf clears city extent", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const ok =
      /for \(const t of CITIES\[n\.id\]\)/.test(src) &&
      /cityExt = Math\.max\(cityExt, tx \* dirx \+ ty \* diry \+ foot\)/.test(src) &&
      /off = Math\.max\(off, clearOff\)/.test(src) &&
      /clearOff = Math\.min\(clearOff,/.test(src) &&
      /target = Math\.min\(target, q\.cityL - 8 - q\.half\)/.test(src) &&
      /target = Math\.max\(target, q\.cityR \+ 8 \+ q\.half\)/.test(src);
    if (!ok)
      violation(
        "pill offset ignores its own skyline extent (limb pills sit on their towers)",
        "project CITIES tower tops along the pill direction, off = max(off, cityExt + escape), and bound the nameKeepOut shelf by q.cityL/q.cityR in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("pill touch target clears the 44px floor", () => {
  /* Mistake #30 (2026-12-19): tap targets were raised to >=36px
     across the page on 2026-12-11, but the globe pills — the
     primary phone surface — are depth-scaled in JS and measured
     25-32px tall at 390px, 25-33px in short landscape. The visual
     pill stays calm; an invisible ::after extends the hit area. */
  it("globe-node ::after extends hit area, deeper where scale shrinks it", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const ok =
      /\.globe-node::after\{content:"";position:absolute;inset:calc\(-1\*var\(--hit,7px\)\) -3px/.test(css) &&
      /const hit = clamp\(\(44 - q\.hh \* 2\) \/ \(2 \* q\.scale\), 2, 18\)/.test(src) &&
      /setProperty\("--hit"/.test(src);
    if (!ok)
      violation(
        "globe pill hit area under the 44px touch floor (25-32px visual pill on phone)",
        "keep .globe-node::after inset calc(-1*var(--hit,7px)) and the per-pill --hit clamp((44-2hh)/(2scale),2,18) in MapPage.tsx",
        "app/experimental/experimental.css",
      );
  });

  /* Second surface (2026-12-19): the pill fix never reached the
     rest of the chrome — panel close 38x38, prev/next 39-40,
     CalmButton md (Resume/BibTeX/Index pills) 40, menu link pills
     ~39, social links 41 (31 short landscape), skip ~41. */
  it("chrome controls clear the same 44px floor as the pills", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const btn = stripComments(read("app/experimental/CalmButton.tsx"));
    const ok =
      /md: "h-11 /.test(btn) &&
      /\.pclose::after\{content:"";position:absolute;inset:-3px/.test(css) &&
      /\.map-panel \.pchip\{min-height:44px\}/.test(css) &&
      /\.m-menu \.m-links a\{min-height:44px/.test(css) &&
      /\.hero-social a\{padding-block:12px\}/.test(css) &&
      /a\.skip\{padding:12px 18px\}/.test(css);
    if (!ok)
      violation(
        "chrome control under the 44px touch floor (close 38, prev/next 39-40, md buttons 40, social 41/31)",
        "keep CalmButton md h-11, .pclose::after inset:-3px, chip/menu-link min-height:44px, social padding-block:12px, skip padding:12px 18px",
        "app/experimental/experimental.css",
      );
  });
});

describe("panel and menu keep keyboard focus", () => {
  /* Mistake #31 (2026-12-19): opening the panel left focus on the
     pill, so the next Tab walked the remaining pills and each
     focus flight yanked the globe away from the landed city while
     the panel stayed open; Escape unmounted the panel and dropped
     focus to <body>. Fresh open focuses the close button, keyboard
     close returns focus to the entry's pill with the focus flight
     suppressed (it would fight the ascent), pill focus never flies
     while landed, and menu picks/Escape hand focus back to the
     menu button. */
  it("focus moves into the panel on open and back to the pill on keyboard close", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const ok =
      /if \(!was && selected && !deepLinkOpen\.current\)\s*closeBtnRef\.current\?\.focus/.test(src) &&
      /suppressFocusFly\.current = true;\s*pill\.focus/.test(src) &&
      /if \(suppressFocusFly\.current \|\| selectedRef\.current \|\|\s*pointers\.current\.size > 0\) return;/.test(src) &&
      /if \(closingId\) restorePillFocus\(closingId\);/.test(src) &&
      /if \(e\.detail === 0\) restorePillFocus\(closingId\);/.test(src) &&
      /id="map-menu-btn"/.test(src) &&
      /getElementById\("map-menu-btn"\)\?\.focus/.test(src) &&
      /* Second surface (2026-12-20): with the panel open, arrows
         rotated the globe behind the card and the entry body had
         no keyboard scroll. Left/Right walk the entry order,
         Up/Down scroll .panel-scroll. Wave 121 supersede: the
         walk reads THREAD_ORDER (idx order displaced 11/14, 9/13
         steps backward) and pin/compare/menu fence it. */
      /if \(selectedRef\.current\) \{\s*if \(pinnedRef\.current \|\| compareRef\.current \|\| menuOpenRef\.current\) return;\s*const i = THREAD_ORDER\.indexOf\(selectedRef\.current\);/.test(src) &&
      /select\(THREAD_ORDER\[\(i \+ dir \+ THREAD_ORDER\.length\) % THREAD_ORDER\.length\], true, dir\)/.test(src) &&
      /querySelector<HTMLElement>\("\.panel-scroll"\)\s*\?\.scrollBy/.test(src) &&
      /* Third surface (2026-12-20): +/-/0 zoom/home keys were
         global while arrows were .mapsec-scoped — "-" in the
         Index zoomed the unseen globe, "0" reset it. Gate on
         the hero still occupying the viewport. */
      /\(e\.key === "\+" \|\| e\.key === "=" \|\| e\.key === "-" \|\| e\.key === "0" \|\|\s*e\.key === "\[" \|\| e\.key === "\]"\) &&\s*\(secRef\.current\?\.getBoundingClientRect\(\)\.bottom \?\? 0\) <= window\.innerHeight \* 0\.35\) return;/.test(src);
    if (!ok)
      violation(
        "panel/menu focus lifecycle broken (Tab after open flies the globe away; Escape drops focus to body)",
        "keep closeBtnRef focus on fresh open, restorePillFocus with suppressFocusFly on keyboard close, the landed pill-focus guard, and map-menu-btn focus return in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("index plate rise keeps degraded states static", () => {
  /* Design slice (2026-12-19): ghost plates / zone heads / colophon
     rise on a CSS view timeline. The guards are the point: prose
     never animates, reduced motion and unsupported browsers get the
     static plate, print never captures a half-risen opacity, and
     the rise uses `translate` so it composes with the desktop
     ghost's translateY(-50%) centring instead of overriding it. */
  it("view-timeline rise is supports + no-preference gated, print-static, translate-based", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      /@supports \(animation-timeline:view\(\)\)\{\s*@media \(prefers-reduced-motion:no-preference\)\{[\s\S]{0,200}?\.idx-ghost,\.idx-colophon\{[^}]*animation:plate-rise/.test(css) &&
      /@keyframes plate-rise\{\s*from\{opacity:\.12;translate:0 26px\}/.test(css) &&
      !/@keyframes plate-rise\{[^}]*transform:/.test(css) &&
      /\.idx-entry\{view-timeline-name:--idx-entry\}/.test(css) &&
      /\.idx-ghost\{animation-timeline:--idx-entry\}/.test(css) &&
      /@media print\{\s*\.idx-ghost,\.idx-colophon,\.idx-name,\.idx-close-name\{animation:none\}/.test(css); /* #191 supersede */
    if (!ok)
      violation(
        "index plate rise lost a degraded-state guard (reduced-motion/print/unsupported would see half-risen plates, or transform overrode ghost centring)",
        "keep plate-rise inside @supports (animation-timeline:view()) + prefers-reduced-motion:no-preference, animate translate not transform, and animation:none in print",
        "app/experimental/experimental.css",
      );
  });
});

describe("anchor arrival is marked", () => {
  /* Design slice (2026-12-19): contents rows jump to #zone-* and
     entries are deep-linkable (#idx-*), but arrival landed
     unmarked — the eye re-hunted for the head/entry it asked for.
     Targeted entry gets a gutter tick in the strand lane. Guards: tick
     animation is no-preference gated, forced-colors inks it
     CanvasText, print never shows it. */
  it(":target marks zone head and entry, degraded states guarded", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      /\.idx-entry:target::before\{content:"";position:absolute;left:2px/.test(css) &&
      /\.idx-entry\.plate:target::before\{left:14px/.test(css) &&
      !css.includes(".idx-ghost-num") && /* wave 93: numeral wake deleted with the numeral */
      /@media \(prefers-reduced-motion:no-preference\)\{\s*\.idx-entry:target::before\{animation:arrival-tick/.test(css) &&
      /@media \(forced-colors:active\)\{\s*\.idx-entry:target::before\{background:CanvasText\}/.test(css) &&
      /@media print\{\s*\.idx-entry:target::before\{display:none\}/.test(css);
    if (!ok)
      violation(
        "anchor arrival unmarked or tick leaked into reduced-motion/forced-colors/print",
        "keep .idx-entry:target::before gutter tick (left 2, plate 14), arrival-tick no-preference gated, CanvasText forced-colors, display:none print (zone-head target rule superseded wave 66: zone sections deleted)",
        "app/experimental/experimental.css",
      );
  });
});

describe("small-phone column fits (zone head deleted wave 66)", () => {
  /* Screens slice (2026-12-19): the 38px title floor + nowrap
     count need 327px (EDUCATION row) in a 284px column at 320 —
     the count clipped 25px off the right edge and sat past the
     content edge at 360. Under 400 the title scales with the
     column (9.4vw) and gap/count tracking slim with it. */

  it("<=400 cover name scales with the column and menu foot fits", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      /@media \(max-width:400px\)\{[\s\S]{0,900}?\.idx-name\{font-size:min\(64px,17\.2vw\)\}/.test(css) &&
      /@media \(max-width:400px\)\{[\s\S]{0,900}?\.m-menu \.m-foot\{gap:10px;padding-inline:4px;font-size:10px\}/.test(css);
    if (!ok)
      violation(
        "cover ERCEVIK or menu-foot base clips at 320 (fixed floors wider than the column)",
        "keep the <=400px .idx-name min(64px,17.2vw) step-down and slim .m-menu .m-foot gap/padding/type in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("wheel zoom releases the page scroll at its limits", () => {
  /* Mistake #33 (2026-12-20): wheel-down over the globe disc
     shrank the planet to its 0.72 zoom floor and then swallowed
     every further notch (preventDefault unconditionally), so the
     natural scroll to the Index trapped on the globe — six
     600px notches at 1440 left scrollY at 0. At the floor a
     downward wheel must fall through to page scroll (upward at
     the 1.5 ceiling once scrolled); ctrl-wheel pinch always
     zooms. deltaY must also normalise deltaMode (Firefox lines)
     or zoom barely moves there. */
  it("onWheel returns before preventDefault at the zoom floor/ceiling and normalises deltaMode", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const ok =
      /e\.deltaMode === 1 \? 33 : e\.deltaMode === 2 \? r\.height : 1/.test(src) &&
      /!e\.ctrlKey &&\s*\(\(dy > 0 && crank\.current\.year >= presentRef\.current - 0\.001\) \|\|\s*\(dy < 0 && crank\.current\.year <= POP_T0 \+ 0\.001\)\)\) return;/ /* #215: release at live present */.test(src) &&
      /Math\.exp\(clamp\(-dy \* 0\.01,\s*-Math\.log\(ZOOM_STEP\), Math\.log\(ZOOM_STEP\)\)\)/.test(src); /* #33 pin superseded by #157 crank form, #238 notch cap */
    if (!ok)
      violation(
        "wheel over the globe traps the page scroll at the zoom floor (or Firefox line-mode deltaY zooms ~30x too slowly)",
        "keep the deltaMode normalisation and the !ctrlKey scroll release at the crank present/floor before preventDefault in MapPage.tsx onWheel (wave 58 crank form)",
        "app/experimental/MapPage.tsx",
      );
  });
  /* Second surface (2026-12-20): the touch twin. .map-view covers
     the whole 100dvh hero and carried touch-action:none, so a
     phone swipe-up — the universal "more below" — was consumed as
     pitch rotation and scrollY stayed 0 (measured 390x844 touch
     swipe); with the nav Index link hidden <=920px the Index was
     unreachable by touch. pan-y hands vertical swipes to native
     scroll while horizontal spin + pinch keep delivering pointer
     moves. The scroll takeover fires pointercancel, which must
     not route through endPointer's tap-to-close select(null). */
  it("touch swipe scrolls the page: pan-y on the view, cancel never selects", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const cancel = src.match(/const cancelPointer[\s\S]*?\n  \};/)?.[0] ?? "";
    const ok =
      /\.map-view\{[^}]*touch-action:pan-y/.test(css) &&
      !/\.map-view\{[^}]*touch-action:none/.test(css) &&
      /onPointerCancel=\{cancelPointer\}/.test(src) &&
      cancel.length > 0 &&
      !/select\(/.test(cancel);
    if (!ok)
      violation(
        "phone swipe-up spins the globe instead of scrolling to the Index (touch-action:none trap), or scroll takeover closes the panel via endPointer",
        "keep touch-action:pan-y on .map-view and onPointerCancel={cancelPointer} with no select() in cancelPointer (MapPage.tsx / experimental.css)",
        "app/experimental/experimental.css",
      );
  });
});

describe("reading prose wraps pretty, no single-word last lines", () => {
  /* Mistake #75 (2026-12-21): Index prose ran greedy wrap, so
     paragraphs ended on single-word last lines all over the
     page — "scores.", "generation.", "role.", "paper.",
     "back.", "resume." at 360/390, "generation." and
     "Scholarship." even at 1440. text-wrap:pretty pulls a
     word down; measured no new orphans at 360-1440. */
  it("idx prose + panel bullets carry text-wrap:pretty", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      /\.idx-main p,\.idx-about,\.idx-close p,\.map-panel \.pb li\{text-wrap:pretty\}/.test(
        css,
      );
    if (!ok)
      violation(
        "Index/panel prose back to greedy wrap — single-word last lines return",
        "keep .idx-main p,.idx-about,.idx-close p,.map-panel .pb li{text-wrap:pretty} in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("hero stats labels stay readable on phone", () => {
  /* Mistake #34 (2026-12-20): fitting the 14-char stat labels on
     one line in a 71px cell at 320 forced 7.5px type (8.5px in
     short landscape) — the only sub-9px text on the hero.
     Labels wrap greedy with two lines reserved per cell at a
     9.5px floor instead; no hero-stats label rule may go below
     it or re-impose nowrap. */
  it("phone + short-landscape stat labels are >=9.5px, wrapped, two lines reserved", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const sizes = [...css.matchAll(/\.hero-stats small\{[^}]*?font-size:([\d.]+)px/g)].map((m) => parseFloat(m[1]));
    const ok =
      sizes.length > 0 &&
      sizes.every((s) => s >= 9.5) &&
      !/\.hero-stats small\{[^}]*white-space:nowrap/.test(css) &&
      (css.match(/\.hero-stats small\{[^}]*min-height:2\.7em/g) || []).length >= 2;
    if (!ok)
      violation(
        "hero stats labels shrink below 9.5px (or nowrap) to fit one line on phone — illegible 7.5px type",
        "keep .hero-stats small at font-size:9.5px with text-wrap:wrap and min-height:2.7em in the <=760px and short-landscape blocks of experimental.css; never nowrap",
        "app/experimental/experimental.css",
      );
  });
});

describe("overlays do not strand on scroll", () => {
  /* Mistake #35 (2026-12-20): menu sheet and entry panel live
     inside the hero, so page scroll left them behind — menu open
     at 390, one wheel notch reached the Index cover (scrollY
     889) with the sheet stranded and no visible close; panel
     open, Tab past prev/next walked into the cover links and
     scrolled the landed card away (scrollY 1083), descent zoom
     still engaged on return. Menu locks page scroll in its
     <=920px band; panel closes itself once the hero bottom
     passes 35% of the viewport. */
  it("menu locks scroll in its band; panel closes when the hero leaves", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const ok =
      /if \(!menuOpen\) return;[\s\S]{0,200}?matchMedia\("\(max-width: 920px\)"\)/.test(src) &&
      /root\.style\.overflow = mq\.matches \? "hidden" : prev/.test(src) &&
      /if \(!selected\) return;[\s\S]{0,300}?getBoundingClientRect\(\)\.bottom \?\? 0\) <=\s*window\.innerHeight \* 0\.35\)\s*select\(null\);/.test(src) &&
      /addEventListener\("scroll", onScroll, \{ passive: true \}\)/.test(src) &&
      /new CustomEvent\("muse:scroll-lock", \{ detail: mq\.matches \}\)/.test(src) &&
      /* experimental-react-port has no Lenis provider — there the
         overflow lock alone holds and the event is a no-op */
      (!exists("components/providers/lenis-provider.tsx") ||
        (/addEventListener\("muse:scroll-lock", onLock\)/.test(
          stripComments(read("components/providers/lenis-provider.tsx"))) &&
          /lenis\.stop\(\)/.test(
            stripComments(read("components/providers/lenis-provider.tsx")))));
    if (!ok)
      violation(
        "open menu/panel strands in the hero when the page scrolls to the Index (sheet left behind, descent zoom still engaged)",
        "keep the menuOpen scroll lock banded to (max-width: 920px) with the muse:scroll-lock Lenis stop (overflow alone cannot lock Lenis wheel scroll) and the selected panel auto-close at hero bottom <= innerHeight * 0.35 in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
  it("menu Tab cycles within nav + sheet, never into the pills behind it", () => {
    /* Second surface (2026-12-20): with the sheet open, Tab past
       Email walked into the globe pills behind it — each focus
       flight yanked the planet under the open menu, and with
       scroll locked the focused pill was not even reachable
       visually. Containment cycles nav + sheet in the same
       <=920px band. */
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const ok =
      /if \(!menuOpen\) return;[\s\S]{0,300}?e\.key !== "Tab" \|\| window\.innerWidth > 920/.test(src) &&
      /"\.map-nav a, \.map-nav button, #map-menu a, #map-menu button"/.test(src) &&
      /e\.shiftKey && \(active === first \|\| !items\.includes\(active\)\)/.test(src) &&
      /!e\.shiftKey && \(active === last \|\| !items\.includes\(active\)\)/.test(src);
    if (!ok)
      violation(
        "Tab escapes the open menu sheet into the globe pills behind it (focus flights yank the planet under the menu)",
        "keep the menuOpen Tab containment cycling .map-nav + #map-menu focusables, banded to innerWidth <= 920, in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });

});

describe("pills are drag handles, not dead spots", () => {
  /* Mistake #36 (2026-12-20): onPointerDown excluded every
     a,button, so a drag starting on a globe pill (14 pills, 44px
     hit areas across the disc) never tracked — coords unchanged
     through a 300px drag from a settled pill, then releasing back
     on it opened the panel after 600px of travel (measured
     1440x900 reduced-motion). A second finger landing on a pill
     likewise never joined the pinch. Pills now track like empty
     disc (chrome links still exclude, no pointer capture so the
     tap click still lands), a travelled drag arms
     suppressPillClick for the release click, and the pill focus
     flight yields while a pointer is down. */
  it("pill pointerdown tracks, drag release click is suppressed, focus flight yields", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const ok =
      /const onPill = !!\(e\.target as HTMLElement\)\.closest\("\.globe-node"\);/.test(src) &&
      /if \(!onPill && \(e\.target as HTMLElement\)\.closest\("a,button"\)\) return;/.test(src) &&
      /if \(!onPill\) \{\s*try \{ viewRef\.current\?\.setPointerCapture/.test(src) &&
      /if \(wasDrag\) suppressPillClick\.current = true;/.test(src) &&
      /if \(e\.detail > 0 && suppressPillClick\.current\)/.test(src) &&
      /pointers\.current\.size > 0\) return;/.test(src);
    if (!ok)
      violation(
        "dragging from a globe pill does not spin the globe and releasing back on it opens the panel",
        "keep the .globe-node exemption in onPointerDown (no capture for pill starts), suppressPillClick armed on wasDrag and consumed in the pill onClick, and the pointers.size focus-flight yield in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("leader lines land on the placed pill", () => {
  /* Mistake #37 (2026-12-20): leader lines were drawn before the
     final placement loop, whose clamps (channel, corner yields,
     name keep-out) then moved the pills and whose fades (nav,
     corner) dimmed them — @GrokSet's pill floated ~90px off its
     city with the line ending in empty disc, and faded pills
     left orphan lines/dots at full strength. Lines now draw
     after placement, from the pill's elliptical edge. */
  it("leader pass runs after final placement, from the elliptical edge", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const placedAt = src.indexOf('q.el.style.pointerEvents = q.op > 0.35 ? "auto" : "none";');
    const leaderAt = src.indexOf("const edge = 1 / Math.hypot(ux2 / q.half, uy2 / q.hh) + 3;");
    const ok =
      placedAt > 0 && leaderAt > placedAt &&
      /ctx\.moveTo\(q\.lx \+ ux2 \* edge, q\.ly \+ uy2 \* edge\);/.test(src) &&
      /if \(edge \+ 8 >= dist\) continue;/.test(src);
    if (!ok)
      violation(
        "leader lines point at where pills were before the final clamps/fades, or start buried inside the pill",
        "keep the leader-line loop after the final placement loop in MapPage.tsx, starting at the elliptical edge 1/Math.hypot(ux2/q.half, uy2/q.hh) + 3",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("panel kicker breaks on separators, not mid-phrase", () => {
  /* Mistake #38 (2026-12-20): the phone sheet's balanced kicker
     wrap split phrases mid-thought — SkillOptimizer read
     "01.1 · PAPER · ICML / 2026 · AIWILD WORKSHOP" at 390px,
     the same orphaned-phrase wrap the Index entry kicker was
     stepped down for. Kicker segments render nowrap so breaks
     land on the " · " separators. */
  it("kicker segments are nowrap spans split on the separator", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      /sel\.when\.split\(" · "\)/.test(src) &&
      /className="seg"/.test(src) &&
      /\.map-panel \.pk \.seg\{white-space:nowrap\}/.test(css);
    if (!ok)
      violation(
        "panel kicker wraps mid-phrase on the phone sheet (ICML / 2026)",
        "render kicker segments as .seg spans split on \" · \" in MapPage.tsx with .map-panel .pk .seg{white-space:nowrap} in experimental.css",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("mini cities sit in a street grid, not a bare disc", () => {
  /* Mistake #39 (2026-12-20): his standing mini-city verdict
     ("look really mid", 2026-12-14) — the plaza drew only the
     two crossing avenues, so plan-view cities read as blocks
     scattered in an empty disc and neighbouring pale faces
     merged at descent. Parallel block streets + avenue lamps
     in the ground plane, tower outline at 0.34. */
  it("plaza draws ring streets and avenue lamps; tower outline holds", () => {
    /* wave 85 supersede: block-grid chords -> ring streets at the
       occupied body/tags/authors radii (THE PLAN IS THE ENTRY) */
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const ok =
      src.includes("for (const rr of (n.authors ? RING_RADII_AUTHORS : RING_RADII_PLAIN))") &&
      src.includes("ctx.arc(0, 0, rr, 0, Math.PI * 2);") &&
      /\[o, 0\.045\], \[o, -0\.045\], \[0\.045, o\], \[-0\.045, o\]/.test(src) &&
      /rgba\(\$\{INK\},\$\{0\.34 \* alpha\}\)/.test(src);
    if (!ok)
      violation(
        "mini-city plaza lost its ring streets / avenue lamps, or tower outline thinned back to merging faces",
        "keep ring streets at RING_RADII_* occupied radii + avenue lamp dots in the plaza ground plane and the 0.34 tower outline in MapPage.tsx (wave 85 supersede of block grid)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("plate thread specimen survives the footer reflow", () => {
  /* Mistake #40 (2026-12-20): at <=1100px the ghost column
     reflows into an entry footer and the thread specimen was
     hidden with the numeral — the @GrokSet plate, the tallest
     entry, became a tall blue void under its buttons at
     tablet/phone, its subject visible only on desktop. */
  it("thread is not in the footer display:none list and sizes to the skyline", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      !css.includes(".idx-ghost-num") && /* wave 93: numeral gone, thread stays */
      /\.idx-ghost \.idx-thread\{width:min\(312px,100%\);margin-bottom:6px\}/.test(css);
    if (!ok)
      violation(
        "@GrokSet thread specimen hidden at <=1100px, plate footer is a blue void",
        "keep .idx-thread out of the <=1100px display:none list and size .idx-ghost .idx-thread to min(312px,100%) in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});


describe("fluid silhouette carries the world shape (was coastline ink)", () => {
  /* Superseded 2026-12-26 (#206): coast/contour dot ink deleted
     with the dot body. The shape read is now the fluid's organic
     silhouette — angular wobble, rim crown attached, coverage
     from height — never a clean gradient disc. */
  it("wobble + crown + coverage hold, dot coastline gone", () => {
    const fluid = fluidSrc();
    const map = mapSrc();
    const ok =
      fluid.includes("float wob = 0.045 * sin(ang * 3.0 + t * 0.35)") &&
      fluid.includes("+ 0.035 * sin(ang * 5.0 - t * 0.27)") &&
      fluid.includes("+ 0.02 * sin(ang * 8.0 + t * 0.5);") &&
      fluid.includes("p *= 1.0 - wob * smoothstep(0.4, 1.0, length(p));") /* #243 supersedes: warp() extracted, anchors warp with surface */ &&
      fluid.includes("float attach = exp(-max(0.0, r - 1.03) * 6.0);") &&
      fluid.includes("float cov = smoothstep(-0.02, 0.03, h);") &&
      fluid.includes("if (cov <= 0.001){ o = vec4(0.0); return; }") &&
      noDotBody(map);
    if (!ok)
      violation(
        "fluid silhouette flattened to a clean disc, or dot coastline/body gradient restored",
        "keep wobble 0.045/0.035/0.02 at 3/5/8 lobes, rim attach exp(-max(0,r-1.03)*6), coverage smoothstep(-0.02,0.03,h) in Ferrofluid.ts; no dot loop / body gradient / graticule / dial in MapPage.tsx (#206)",
        "app/experimental/Ferrofluid.ts + MapPage.tsx",
      );
  });
});
describe("plan city lamps live; windows follow local time", () => {
  /* Mistake #42 (2026-12-20), plan-window half SUPERSEDED by
     #134 (wave 33): window flicker is deleted, windows follow
     solar occupancy. Avenue lamps are street lighting, not
     windows — they keep the seeded breathing so the centred/
     descent city is never dead-lit. */
  it("avenue lamps carry the seeded breathing, plan windows do not flicker", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const ok =
      !/planFlick/.test(src) &&
      /const lampFlick = reduced\.current \? 1/.test(src) &&
      /rgba\(203,234,251,\$\{Math\.min\(1, 0\.5 \* streetK\) \* fade \* lampFlick \* lamp\}\)/.test(src) /* #321 supersedes: lamps keep local time, outside the Nolli min */;
    if (!ok)
      violation(
        "avenue lamps went back to flat alpha, or plan-window flicker returned",
        "keep lampFlick on avenue lamps in MapPage.tsx, reduced-motion static; plan windows use windowVoice occupancy (#134)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("index skyline windows twinkle like the globe cities", () => {
  /* Mistake #43 (2026-12-20): globe city windows flicker seeded,
     but the Index skylines — the same cities flattened — held one
     flat alpha, dead beside the beacon pulse. Seeded inline
     delays (indices only, no extra rand() draw to reshuffle the
     window sequence), opacity keyframes, reduced-motion and
     print static. */
  it("sky-win carries sky-twinkle under no-preference; print kills it", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const tsx = stripComments(read("app/experimental/Experimental.tsx"));
    const ok =
      /@keyframes sky-twinkle\{from\{opacity:\.42\}to\{opacity:1\}\}/.test(css) &&
      /@media \(prefers-reduced-motion:no-preference\)\{\s*\.idx-skyline \.sky-win\{animation:sky-twinkle/.test(css) &&
      /\.idx-skyline \.sky-win\{fill:#124d96;animation:none;opacity:1\}/.test(css) &&
      /animationDelay: `\$\{-\(\(i \* 7 \+ r \* 3 \+ c \* 5\) % 9\) \* 0\.62\}s`/.test(tsx);
    if (!ok)
      violation(
        "index skyline windows back to flat alpha, or twinkle leaks into reduced-motion/print",
        "keep sky-twinkle on .sky-win under no-preference, animation:none in print, seeded animationDelay in Experimental.tsx",
        "app/experimental/experimental.css",
      );
  });
});

describe("walker stays a courier at descent zoom, not a sticker", () => {
  /* Mistake #44 (2026-12-20): hero height sat under the 56px cap,
     so the cap only sized him on descent zoom — where he ballooned
     centre-frame beside the panel, 0.27H torso stroke reading as a
     flat cartoon sticker against the engraved/glass system. Cap 48
     and torso 0.2H keep hero identical and descent calm. */
  it("walker height cap <= 48 and torso stroke <= 0.2H", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const cap = src.match(/const H = clamp\(R \* 0\.108, 27, ([\d.]+)\)/);
    const torso = src.match(/ctx\.lineWidth = Math\.max\(3\.8, H \* ([\d.]+)\); ctx\.stroke\(\);/);
    const ok =
      !!cap && parseFloat(cap[1]) <= 48 &&
      !!torso && parseFloat(torso[1]) <= 0.2;
    if (!ok)
      violation(
        "walker cap/torso crept back up, descent courier reads as cartoon sticker",
        "keep walker H cap <= 48 and torso lineWidth factor <= 0.2 in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("city ground plane clips to the planet disc", () => {
  /* Mistake #45 (2026-12-20): cities draw after the surface clip
     restores, so a limb city's plaza disc, cast shadow, streets and
     trees spilled past the silhouette — SkillOptimizer/UCSC/Toolbox
     read as stickers peeling off the planet at home view. Ground
     clips to the disc; towers stay unclipped past the limb. */
  it("plaza block clips to arc(cx, cy, R) before ground() and restores after", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const plaza = src.indexOf("const px0 = cx + cp.x * R");
    const clip = src.indexOf("ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();", plaza);
    /* shadow offset superseded by reel-24 #5 (#125): SUN_SHADOW */
    const ground = src.indexOf("ground(pr * 0.42 * SUN_SHADOW.x, pr * 0.42 * SUN_SHADOW.y);", plaza);
    const restore = src.indexOf("ctx.restore();", ground);
    const towers = src.indexOf("const towers = CITIES[n.id]", plaza);
    const ok = plaza > 0 && clip > plaza && ground > clip &&
      restore > ground && towers > restore;
    if (!ok)
      violation(
        "city plaza ground plane spilling past the limb again",
        "clip plaza/shadow/streets/trees to arc(cx, cy, R) inside the plaza block, restore before towers",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("panel chips are clear glass, not solid navy", () => {
  /* Mistake #47 (2026-12-20): prev/next carried an opaque .96 navy
     gradient (and an .85 base under it) while Paper/BibTeX above
     them are clear glass — the one solid-tinted button pair left
     after the 2026-12-17 calm-chrome order, reading as a different
     control family in the same footer. */
  it("every pchip background alpha <= 0.42", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const rules = [...css.matchAll(/\.map-panel \.pchip(?::hover)?\{[^}]*\}/g)]
      .map((m) => m[0]).filter((r) => r.includes("background"));
    const alphas = rules.flatMap((r) =>
      [...r.matchAll(/rgba\([^)]*,\s*([\d.]+)\)/g)].map((m) => parseFloat(m[1])));
    const ok = rules.length >= 2 && alphas.length > 0 && alphas.every((a) => a <= 0.42);
    if (!ok)
      violation(
        "panel chips back to solid navy while panel actions are clear glass",
        "keep .map-panel .pchip backgrounds at clear-glass alpha <= 0.42 in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("walker torso is slate, azure is an accent only", () => {
  /* Mistake #48 (2026-12-20): the walker's torso was a thick LOUD
     azure stroke with an ice head and azure cap — at descent zoom
     beside the panel he read as a bright cartoon figure against
     the engraved cities/glass. Slate torso, azure kept to cap +
     scarf stripe, same geometry. */
  it("torso stroke is slate and no LOUD torso remains", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const ok =
      src.includes("rgba(52,84,140,") &&
      !src.includes("rgba(${LOUD},${0.96 * fadeW})");
    if (!ok)
      violation(
        "walker torso back to thick LOUD azure, cartoon against the engraved system",
        "keep walker torso rgba(52,84,140) in MapPage.tsx, azure only on cap/scarf",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("satellite bus is slate, not near-white", () => {
  /* Mistake #49 (2026-12-20): the satellite bus was near-white
     #eef8ff with a hard ink keyline — the brightest object on the
     hero, a cartoon sticker west of the limb against the slate
     engraved cities and clear glass (walker torso flaw #48, second
     surface). Slate gradient bus, azure only on window band/beacon. */
  it("bus fill is the slate gradient and #eef8ff is gone from drawSat", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const sat = src.slice(src.indexOf("const drawSat"), src.indexOf("drawSat(false);"));
    const ok =
      sat.includes('bus.addColorStop(0, "#8ba3c9")') &&
      sat.includes("ctx.fillStyle = bus;") &&
      !sat.includes("#eef8ff");
    if (!ok)
      violation(
        "satellite bus back to near-white cartoon against the engraved system",
        "keep slate bus gradient (#8ba3c9 -> #3c4e73) in drawSat in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});


describe("ferrofluid cones are liquid spikes, not shards (shader)", () => {
  /* Superseded 2026-12-26 (#206): 2D cone lift/base/ink pins
     deleted with the dot body. Cone geometry is now the shader's
     Rosensweig lattice: jittered seeds, smooth-summed cones,
     magnet-grown amplitude, rim zone stronger than centre. */
  it("cone radius/exponent, jitter, magnet amplitude pinned", () => {
    const fluid = fluidSrc();
    const cone = fluid.match(/pow\(max\(0\.0, 1\.0 - d \/ ([\d.]+)\), expo\)/);
    const ok =
      !!cone && parseFloat(cone[1]) === 0.72 &&
      fluid.includes("float expo = 2.3 * (1.0 + 0.22 * fld);") /* #253 supersedes: exponent sharpens with field, 2.3 at rest */ &&
      fluid.includes("vec2 seed = c + 0.5 + 0.58 * (1.0 - 0.75 * ord) * (hash2(c) - 0.5);") /* #231 supersedes: jitter orders under dwell, 0.58 at ord=0 */ &&
      fluid.includes("h += cone * cone;") &&
      fluid.includes("return sqrt(h);") &&
      fluid.includes("float c1 = cones(q, mix(4.3, 5.2, uVisc), t, ord, mag, tip1);") /* #222 cone scale viscosity; #231 ord reaches c1 */ &&
      fluid.includes("float c2 = cones(q * 1.9 + 3.1, mix(4.3, 5.2, uVisc), t * 1.3, ord, mag, tip2);") /* #231 ord reaches c2 */ &&
      fluid.includes("float baseAmp = (mix(0.30, 0.42, uVisc) + 0.05 * sin(t * 0.5)) * (1.0 - 0.62 * pole);") /* #249 supersedes: baseAmp + folded spikeField, magnet counted once */ &&
      fluid.includes("float mag = uMagStr * exp(-md * md * uMagK);") /* #240 supersedes: query entropy width, 2.6 at rest */ &&
      fluid.includes("vec2 q = p + uShift - (gMag - p) * mag * 0.22;") /* #243 supersedes: lean anchor is warped gMag */;
    if (!ok)
      violation(
        "shader cones back to faceted shards or magnet stopped growing/leaning spikes",
        "keep cone pow(max(0,1-d/0.72),2.3), seed jitter 0.58, smooth-sum sqrt(h), scales 5.2 + 1.9x octave, spikeAmp (0.42+0.05 sin)(1-0.62 pole)+0.5 mag (#211), magnet exp(-md^2*2.6) with 0.22 lean in Ferrofluid.ts (#206)",
        "app/experimental/Ferrofluid.ts",
      );
  });
});

describe("panel glass re-measures after selection (stats corner gone)", () => {
  /* Superseded 2026-12-26 (#206): hero stats corner deleted, so
     its transitionend trigger is gone with it. The glass-measure
     refresh itself stays: 700ms measure + 1900ms late fallback,
     both cleared on cleanup, no stats corner to race. */
  it("700 + 1900ms glass-measure timers kept, stats corner absent", () => {
    const src = mapSrc();
    const ok =
      src.includes('el.dispatchEvent(new Event("glass-measure"))') &&
      src.includes("const t = setTimeout(measure, 700);") &&
      src.includes("const late = setTimeout(measure, 1900);") &&
      src.includes("clearTimeout(t);") &&
      src.includes("clearTimeout(late);") &&
      !src.includes("hero-stats") &&
      !src.includes("transitionend");
    if (!ok)
      violation(
        "panel glass re-measure timers dropped, or deleted stats corner restored",
        "keep glass-measure dispatch with setTimeout(measure, 700) + late setTimeout(measure, 1900), both cleared, and no hero-stats/transitionend in MapPage.tsx (#206)",
        "app/experimental/MapPage.tsx",
      );
  });
});
describe("walker limbs are slate, not pale ice", () => {
  /* Mistake #52 (2026-12-20): after the torso went slate (#48)
     the arm stayed pale ice 140,178,226 — the palest limb on
     the disc, a bare stick against the engraved cities beside
     the descent panel (walker #48, third surface). Slate sleeve
     between torso and trousers; ice kept to head + bubble. */
  it("arm stroke is the slate sleeve and pale-ice arm is gone", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const ok =
      src.includes("rgba(72,110,172,") &&
      src.includes("rgba(78,118,184,") &&
      !src.includes("rgba(140,178,226,");
    if (!ok)
      violation(
        "walker arm back to pale ice, brightest limb against the engraved system",
        "keep walker arm rgba(72,110,172) and legs rgba(78,118,184) in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("orbit packets are slate glass, voice in rim + dots", () => {
  /* Mistake #53 (2026-12-20): packet bodies were solid ice/azure
     — the brightest cartoon stickers on the hero against the
     engraved cities and clear glass (walker #48 / satellite #49,
     fourth surface). Slate body like the city pills; human/model
     read moves to rim + typing dots. */
  it("packet fill is slate, no solid INK/LOUD body", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const ok =
      /* human fill .80 since reel 24 #6 voice translucency (#126) */
      src.includes('loud ? "rgba(29,64,124,.92)" : "rgba(24,40,76,.8)"') &&
      !src.includes("loud ? `rgb(${LOUD})` : `rgb(${INK})`");
    if (!ok)
      violation(
        "orbit packet bodies back to solid ice/azure stickers",
        "keep slate packet fill rgba(29,64,124)/rgba(24,40,76) in drawOrbit in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("walker bubble is slate glass like the packets", () => {
  /* Mistake #54 (2026-12-20): once the orbit packets went slate
     (#53), the walker's solid ice hand bubble was the brightest
     object beside the descent city. Same slate body, ice rim +
     dots; ice kept to his head. */
  it("walker bubble fill is slate, no solid INK body", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const walker = src.slice(src.indexOf("const bw = H * 0.52"), src.indexOf("const bw = H * 0.52") + 1600);
    const ok =
      walker.includes('ctx.fillStyle = "rgba(24,40,76,.94)"') &&
      !walker.includes("ctx.fillStyle = `rgb(${INK})`");
    if (!ok)
      violation(
        "walker bubble back to solid ice, brightest object beside the descent city",
        "keep walker bubble slate fill rgba(24,40,76,.94) with ice rim + dots in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("finale bubbles are slate glass like the packets", () => {
  /* Mistake #55 (2026-12-20): once the hero packets (#53) and
     walker bubble (#54) went slate, the finale's closing-strand
     pair and the colophon orbit packets kept solid ice/azure
     bodies — the brightest cartoon stickers on the page against
     the engraved colophon plate. Same slate bodies, voice in
     rim + dots; print keeps its paper fills. */
  it("strand + colophon packet fills are slate, no solid ice/azure body", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      css.includes(".cs-bubble-h{fill:rgba(24,40,76,.92)") &&
      css.includes(".cs-bubble-m{fill:rgba(29,64,124,.92)") &&
      css.includes(".cg-packet-h{fill:rgba(24,40,76,.92)") &&
      css.includes(".cg-packet-m{fill:rgba(29,64,124,.92)") &&
      !css.includes(".cs-bubble-h{fill:#eef8ff") &&
      !css.includes(".cs-bubble-m{fill:#1d6bc6") &&
      !css.includes(".cg-packet-h{fill:var(--ink)}") &&
      !css.includes(".cg-packet-m{fill:var(--loud-hi)}");
    if (!ok)
      violation(
        "finale bubbles back to solid ice/azure stickers beside the colophon plate",
        "keep strand + colophon packet slate fills rgba(24,40,76)/rgba(29,64,124), voice in rim + dots, in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("pill edge inset matches the nav margin", () => {
  /* Mistake #56 (2026-12-20): the pill edge clamp kept a 6px inset
     at tablet/desktop widths while the nav sits 14px in — limb
     pills pinned 8px proud of every other margin and read clipped
     against the bezel (SkillOptimizer at 768 home; Course
     Assistant / AI Discord in the 768/820/900 descent). Both clamp
     sites (initial placement + final post-declutter) carry 14. */
  it("both edge clamps use 14 above phone, none use 6", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const ok =
      (src.match(/const edge = w < 760 \? 12 : 14;/g) ?? []).length === 2 &&
      !src.includes("const edge = w < 760 ? 12 : 6;");
    if (!ok)
      violation(
        "pill edge inset back to 6px, limb pills clipped against the bezel at tablet widths",
        "keep const edge = w < 760 ? 12 : 14 at both clamp sites in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("plate entry buttons are light-tint glass", () => {
  /* Mistake #57 (2026-12-20): Paper/BibTeX on the azure @GrokSet
     plate ran the standard .42 midnight glass tint, which over
     azure read as near-black solid pills — holes in the plate,
     the one solid-button pair left in the Index after the
     calm-chrome order. Plate buttons run tint .16 so the azure
     shows through, with an ice rim at tag strength. */
  it("plate link + BibTeX use tint 0.16, ice rim in CSS", () => {
    const exp = stripComments(read("app/experimental/Experimental.tsx"));
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      exp.includes("tint={n.plate ? 0.16 : 0.42}") &&
      exp.includes("<BibButton bib={n.bib} tint={n.plate ? 0.16 : 0.42} />") &&
      css.includes(".idx-entry.plate .idx-links [data-glass-host]{border-color:rgba(238,248,255,.45);") &&
      css.includes("background-color:rgba(238,248,255,.16) !important;") &&
      css.includes(".idx-entry.plate .idx-links [data-glass-host] > canvas{display:none}");
    if (!ok)
      violation(
        "plate Paper/BibTeX back to .42 tint, near-black solid pills on the azure plate",
        "keep tint={n.plate ? 0.16 : 0.42} on plate link + BibButton and the ice rim in experimental.css",
        "app/experimental/Experimental.tsx",
      );
  });
});

describe("NOW badge is azure wash, not solid azure", () => {
  /* Mistake #58 (2026-12-20): the NOW badge kept a solid azure
     fill on both the globe pill and the Index title — the
     brightest small object on each surface, a solid tinted
     button in miniature against the clear-glass family. Same
     azure wash + loud-hi text as the plate label's idx chip. */
  it("gn-now and now-chip use the wash, no solid loud fill", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const gn = css.slice(css.indexOf(".globe-node .gn-now{"), css.indexOf(".globe-node .gn-now{") + 320);
    const chip = css.slice(css.indexOf(".now-chip{"), css.indexOf(".now-chip{") + 340);
    const ok =
      gn.includes("background:rgba(29,107,198,.22)") &&
      gn.includes("color:var(--loud-hi)") &&
      !gn.includes("background:var(--loud)") &&
      chip.includes("background:rgba(29,107,198,.22)") &&
      chip.includes("color:var(--loud-hi)") &&
      !chip.includes("background:var(--loud)");
    if (!ok)
      violation(
        "NOW badge back to solid azure fill on pill/Index title",
        "keep azure wash rgba(29,107,198,.22) + loud-hi text on .gn-now and .now-chip in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("BibTeX copy answers the press immediately", () => {
  /* Mistake #59 (2026-12-20): the BibTeX label only swapped after
     the clipboard write settled, and that write can sit pending
     for seconds behind a permission prompt (measured 2.7s) — the
     press read as dead, inviting a second click. The label says
     "Copying" in the same paint and the write is raced at 800ms
     so a hung promise falls back to the textarea path. */
  it("Copying label precedes the raced clipboard write", () => {
    const isl = stripComments(read("app/experimental/islands.tsx"));
    const ok =
      isl.includes('setLabel("Copying")') &&
      isl.indexOf('setLabel("Copying")') < isl.indexOf("navigator.clipboard.writeText") &&
      isl.includes("Promise.race") &&
      isl.includes("clipboard timeout");
    if (!ok)
      violation(
        "BibTeX press dead until the clipboard settles",
        'keep setLabel("Copying") before the Promise.race clipboard write in islands.tsx',
        "app/experimental/islands.tsx",
      );
  });
});

describe("short-height panel type compacts", () => {
  /* Mistake #60 (2026-12-20): the phone panel leading compaction
     was width-banded (max-width:760), so the wide landscape sheet
     at 844x390 kept desktop air and @GrokSet's second bullet sat
     halved in the footer fade ramp at rest. Height-banded
     compaction mirrors the phone sheet. */
  it("max-height:560 panel block compacts title/leading/padding", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const at = css.lastIndexOf("@media (max-height:560px)");
    const block = css.slice(at, at + 520);
    const ok =
      at > 0 &&
      block.includes(".panel-scroll{padding:20px 26px 0}") &&
      block.includes(".map-panel h2{font-size:28px") &&
      block.includes(".map-panel .pb{line-height:1.55");
    if (!ok)
      violation(
        "landscape panel bullet halved in the footer fade at rest",
        "keep the max-height:560 panel compaction (20px padding, 28px title, 1.55 leading) at the end of experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("contact panel actions are live, not dead chips", () => {
  /* Mistake #61 (2026-12-20): the Index contact entry dropped its
     GitHub/LinkedIn tag chips (dead chips duplicating the live
     buttons below), but the globe panel kept them — "GitHub ·
     bercev" chips that look tappable and do nothing, with only
     Send a message live in the footer. */
  it("panel suppresses contact tags and links GitHub/LinkedIn", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const panel = src.slice(src.indexOf('className="panel-scroll"'));
    const ok =
      panel.includes('sel.id !== "contact"') &&
      panel.includes('sel.id === "contact"') &&
      panel.includes("href={GITHUB_HREF}") &&
      panel.includes("href={LINKEDIN_HREF}") &&
      panel.includes("plinks-contact") &&
      stripComments(read("app/experimental/experimental.css")).includes(
        ".plinks-contact>*:first-child{flex:1 1 100%}",
      );
    if (!ok)
      violation(
        "contact panel back to dead GitHub/LinkedIn chips",
        'suppress ptags for sel.id === "contact" and render GitHub/LinkedIn CalmButtons in the panel footer (MapPage.tsx)',
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("walker head and cap sit in the slate family", () => {
  /* Mistake #62 (2026-12-20): torso, limbs and bubble went slate
     (#48/#52/#54) but the head stayed a full-INK white disc under
     a loud-azure cap — the brightest small object on the hero, a
     cartoon head on an engraved figure. Slate-ice face, deep-shade
     cap; the scarf keeps the one loud accent. */
  it("head fill is slate-ice, cap/brim deep shade, no INK head", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const head = src.slice(src.indexOf("const head = P("), src.indexOf("const head = P(") + 1400);
    const ok =
      head.includes("rgba(148,182,226,") &&
      !head.includes("rgba(${INK},${0.96") &&
      head.includes("rgba(18,77,150,${fadeW})") &&
      !head.includes("rgba(29,107,198,${fadeW})");
    if (!ok)
      violation(
        "walker white-disc head / loud-azure cap back on the hero",
        "keep head rgba(148,182,226) and cap/brim rgba(18,77,150) in MapPage.tsx; loud azure stays on the scarf only",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("menu social links are clear glass, not flat pills", () => {
  /* Mistake #63 (2026-12-20): the phone/tablet menu's GitHub/
     LinkedIn/Email were the last flat-filled pills on the page —
     a solid slate wash reading as milky slabs against the menu
     glass at 390/768, while Resume, panel and Index actions all
     refract through CalmButton (calm-chrome family, #19/#47/#57). */
  it("m-links render CalmButtons with no flat fill in CSS", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const menu = src.slice(src.indexOf('className="m-links"'));
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      (menu.slice(0, 900).match(/CalmButton asChild/g) ?? []).length === 3 &&
      !css.includes(".m-links a{flex:1 1 40%;text-align:center;font-size:14.5px;\n  padding:11px 8px;border-radius:999px;background:rgba(203,234,251,.055)}") &&
      css.includes(".m-menu .m-links a:hover{background:none}");
    if (!ok)
      violation(
        "menu social links back to flat-filled pills",
        "render GitHub/LinkedIn/Email as CalmButton asChild in .m-links (MapPage.tsx) with no flat background in experimental.css",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("short-landscape menu sheet meets the nav", () => {
  /* Mistake #65 (2026-12-20): the menu sheet's base 8px gap
     under the nav showed a bright sliver of the backdrop name
     in short landscape (BERAT/ERCEVIK fragments between nav and
     sheet at 740x360 and 844x390, reading as a glitch strip),
     where portrait's gap shows only dark field. The sheet sits
     flush (top:calc(100% + 1px)) in the short band, height
     reclaimed so the bottom margin stays ~12px. */
  it("short band pins sheet top flush with reclaimed height", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const band = css.slice(css.indexOf("@media (max-width:920px) and (max-height:640px)"));
    const ok =
      band.slice(0, 420).includes(".m-menu{top:calc(100% + 1px)") &&
      band.slice(0, 420).includes("height:calc(100dvh - 83px)");
    if (!ok)
      violation(
        "short-landscape menu sheet gap shows the backdrop-name sliver again",
        "keep .m-menu{top:calc(100% + 1px);height:calc(100dvh - 83px)} in the max-height:640px band of experimental.css",
        "app/experimental/experimental.css",
      );
  });
});


describe("ferrofluid body is dark liquid, not bright bowties (shader)", () => {
  /* Superseded 2026-12-26 (#206): 2D cone gradient pins deleted
     with the dot body. Dark-liquid read is now the shader
     material: near-black base, colour only from ice/azure env
     reflection, ice glints at tips, azure fresnel rim. */
  it("near-black base, env-only colour, ice tip + azure rim", () => {
    const fluid = fluidSrc();
    const map = mapSrc();
    const ok =
      fluid.includes("vec3 base = vec3(0.003, 0.004, 0.010);") &&
      fluid.includes("vec3 env = mix(vec3(0.004, 0.005, 0.012), vec3(0.035, 0.065, 0.13), envBand);") &&
      fluid.includes("col += vec3(0.80, 0.90, 1.0) * spec;") &&
      fluid.includes("col += vec3(0.20, 0.38, 0.80) * fres * 0.5;") &&
      fluid.includes("col += vec3(0.55, 0.75, 1.0) * tip * (spec * 0.9 + 0.10 * dif / 0.641);") && /* tip floor sun-gated, superseded in place by #298 (wave 134) */
      /* tip pin superseded in place by #259 (wave 115): taxed form */
      fluid.includes("tip = max(tip1, tip2 * 0.7) * min(1.6, clamp(zone, 0.0, 1.6)") &&
      !map.includes("poolR") &&
      noDotBody(map);
    if (!ok)
      violation(
        "fluid body brightened into a pale glow, or 2D pool/cone material restored",
        "keep base vec3(0.003,0.004,0.010), midnight->azure env, ice spec, azure fresnel rim x0.5, tip glow gated by spec in Ferrofluid.ts; no poolR/dot body in MapPage.tsx (#206)",
        "app/experimental/Ferrofluid.ts + MapPage.tsx",
      );
  });
});
describe("phone sheet cap reclaims the dead band", () => {
  /* Mistake #66 (2026-12-21): the phone sheet cap
     calc(100dvh - 158px) left the sheet top 144px down at
     390x844 — 70px of empty field under the nav — while near-fit
     entries (@GrokSet +73px, GenPlay +33, Vitae +17) sheared
     their tag chips in the footer fade ramp and forced a scroll
     for one chip row (mistake #15/#60 family, third surface).
     Cap 104 + sheet leading 1.52 lands them whole, top still
     clear of the nav. */
  it("phone cap is 104 and sheet leading 1.52", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const phone = css.slice(css.indexOf("@media (max-width:760px) and (min-height:521px)"));
    const ok =
      css.includes(".panel-scroll{max-height:calc(100dvh - 104px);padding:24px 22px 0}") &&
      !css.includes("calc(100dvh - 158px)") &&
      phone.slice(0, 420).includes(".map-panel .pb{line-height:1.52");
    if (!ok)
      violation(
        "phone sheet near-fit entries shear tag chips in the footer fade again",
        "keep .panel-scroll max-height calc(100dvh - 104px) in the phone block and .pb line-height 1.52 in the max-width:760/min-height:521 sheet block of experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("colophon city dots are slate-ice, not white eyeballs", () => {
  /* Mistake #67 (2026-12-21): colophon city dots were full-ink
     white discs (fill:var(--ink)) inside dark .72-alpha halos —
     eyeballs punched into the dotted plate, brightest marks on
     the colophon (walker #48/#62 family, seventh surface).
     Slate-ice 148,182,226 like the walker head; halo .38. */
  it("cg-city fill slate-ice, halo softened", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      css.includes(".col-globe .cg-city{fill:rgb(148,182,226)") &&
      !css.includes(".col-globe .cg-city{fill:var(--ink)") &&
      css.includes(".col-globe .cg-halo{fill:rgba(25,36,64,.38)");
    if (!ok)
      violation(
        "colophon city dots back to white eyeballs in dark halos",
        "keep .cg-city fill rgb(148,182,226) and .cg-halo fill rgba(25,36,64,.38) in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("menu social glass tint kills the ghost stats", () => {
  /* Mistake #68 (2026-12-21): menu social CalmButtons at panel
     tint .56 sat over the hero stats/cities — "+40% 4.0" ghosted
     legibly inside the LinkedIn button at 768, city towers inside
     GitHub/Email at 390 (#63 second surface). Tint .68, the calm
     cap (#19), keeps refraction without readable ghosts. */
  it("m-links CalmButtons tint 0.68", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const menu = src.slice(src.indexOf('className="m-links"'));
    const ok =
      (menu.slice(0, 900).match(/tint=\{0\.68\}/g) ?? []).length === 3 &&
      !menu.slice(0, 900).includes("tint={0.56}");
    if (!ok)
      violation(
        "hero stats ghost legibly inside menu social buttons again",
        "keep the three .m-links CalmButtons at tint={0.68} in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("panel glass tint kills the refraction streak", () => {
  /* Mistake #69 (2026-12-21): detail panel at tint .56 over the
     descended disc — the bright arc/city behind it refracted as a
     vertical azure streak and a glowing blob through the reading
     surface at 1440/1024/820, competing with the prose (#68 second
     surface). Tint .68, the calm cap (#19), keeps the liquid rim
     without a readable streak. */
  /* #241 supersession (wave 106): tint 0.68 stacked on the .70 CSS
     face was 0.904 composite — the panel escaped his 2026-12-17
     specced 0.56; face is now .45 (composite 0.758) and frost blur
     22 carries readability. Pin flipped in place, named. */
  it("panel-card GlassCard tint 0.56 (#241 supersedes 0.68 pin)", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const panel = src.slice(src.indexOf('className="panel-card"') - 200);
    const ok =
      panel.slice(0, 260).includes("tint={0.56}") &&
      !panel.slice(0, 260).includes("tint={0.68}");
    if (!ok)
      violation(
        "panel composite opacity creeping back toward the 0.904 slab",
        "keep the .panel-card GlassCard at tint={0.56} in MapPage.tsx (#241)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("globe pill hover wakes the face, not just the border", () => {
  /* Mistake #70 (2026-12-21): pill hover only moved border-color
     .16 -> .42 with the face gradient unchanged — rest/hover crops
     of Course Assistant at 1440 were near-identical, the one
     control family that did not answer the pointer (60fps
     immediate-feedback pattern). Hover/focus now lift the face
     with an inset azure wash + glow ring and wake the idx chip. */
  it("hover face wash + glow + chip wake in CSS", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      css.includes("inset 0 0 0 999px rgba(107,167,255,.1)") &&
      css.includes("0 0 22px rgba(29,107,198,.38)") &&
      css.includes(".globe-node:hover .gn-idx") &&
      !css.includes(".globe-node:hover,.globe-node:focus-visible{border-color:rgba(203,234,251,.42)}");
    if (!ok)
      violation(
        "globe pill hover back to a border-only whisper",
        "keep the .globe-node:hover inset wash, azure glow and .gn-idx wake in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("phone sheet chips fit their thirds", () => {
  /* Mistake #71 (2026-12-21) was prev/next ellipsizing on the
     phone sheet; the TOP-K chips that replaced them are three
     equal thirds (~80px at 320), so the invariant moves: slim
     phone padding/type via .pfoot specificity, ellipsis inside
     the chip, never footer overflow. Wave 5 PRUNE supersedes
     equal thirds with softmax-share widths on a label-width
     basis — labels keep their full width while they fit. */
  it("phone chip padding specificity held, title ellipsizes in-chip", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const page = read("app/experimental/MapPage.tsx");
    const ok =
      page.includes('className="pchip-title"') &&
      css.includes(".map-panel .pfoot .pchip{font-size:11.5px;padding:8px 9px}") &&
      css.includes(".map-panel .pchip{flex:1 1 auto;min-width:0;min-height:44px") &&
      css.includes("touch-action:pan-y") &&
      css.includes(".map-panel .pchips:has(>.pchip:nth-child(3)) .pchip{max-width:45%}") &&
      /* title pin superseded in place by #258 (wave 115): + mass ink */
      css.includes(".map-panel .pchip-title{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:var(--ink-w,600)}");
    if (!ok)
      violation(
        "phone sheet chips overflowing the footer or losing the 44px floor",
        "keep .pfoot-specificity phone chip padding, flex:1 1 auto (label-width basis) + min-width:0, touch-action:pan-y, 45% cap at three chips, in-chip title ellipsis in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("plate figure labels stay on-plate on phone", () => {
  /* Mistake #72 (2026-12-21): the @GrokSet plate's ASCII bar
     figure is a 54-char line, 414px at 12.5px mono, in a 254px
     plate at 360 — the -8.3%/-37.5% labels sat off-plate behind
     overflow-x:auto, bars running to the edge with no scale.
     An 18-cell narrow rendering (same 8.3/37.5 ratio) swaps in
     under 560px. Mistake #93 (2026-12-21): its fixed 11.5px
     still sheared the labels at 320/340 (242px line in a
     214/234px plate) — size tracks 3.05vw under the 11.5 cap. */
  it("fig-narrow rendering swaps in under 560px", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const page = read("app/experimental/Experimental.tsx");
    const ok =
      page.includes('className="fig-narrow"') &&
      page.includes('className="fig-wide"') &&
      css.includes(".idx-fig .fig-narrow{display:none}") &&
      css.includes(".idx-fig .fig-wide{display:none}") &&
      css.includes(".idx-fig .fig-narrow{display:block;font-size:min(11.5px,3.05vw)}");
    if (!ok)
      violation(
        "plate figure % labels clipped off the phone plate again",
        "keep the fig-wide/fig-narrow pair in Experimental.tsx and the 560px swap in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("index kicker segments stay whole", () => {
  /* Mistake #73 (2026-12-21): the Index entry kicker was a plain
     line, so at 320 four entries wrapped mid-phrase ("TEAM /
     OF 5", "AIWILD / WORKSHOP", "Santa Cruz, / California") —
     the panel kicker got segment spans in #38, the Index never
     did. Segments nowrap; breaks land on the separators. */
  it("idx-when renders seg spans, CSS keeps them nowrap", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const page = read("app/experimental/Experimental.tsx");
    const ok =
      page.includes('n.when.split(" · ")') &&
      css.includes(".idx-when .seg{white-space:nowrap}");
    if (!ok)
      violation(
        "index kicker splitting phrases mid-thought at 320 again",
        "keep the seg spans in Experimental.tsx idx-when and .idx-when .seg nowrap in experimental.css",
        "app/experimental/Experimental.tsx",
      );
  });
});

describe("hero stat labels break clean wherever they wrap", () => {
  /* Mistake #74 (2026-12-21): the phone band's text-wrap:balance
     stranded the slash in "students / qtr" — balance prefers
     8/5 chars ("STUDENTS" / "/ QTR") over 10/3 even though
     "STUDENTS /" fits the 62px cell at 9.5px (57px). The first
     fix only un-balanced <=340px, but the label wraps (and the
     slash strands) at 360/390 portrait and across the whole
     short-landscape band too. Both wrapping bands run greedy;
     no hero-stats label rule may balance. */
  it("both wrapping bands un-balance hero-stats small", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      !/\.hero-stats small\{[^}]*text-wrap:balance/.test(css) &&
      (css.match(/\.hero-stats small\{[^}]*min-height:2\.7em[^}]*text-wrap:wrap/g) || [])
        .length >= 2;
    if (!ok)
      violation(
        "hero stat label stranding its slash again (balance at 360/390 or short landscape)",
        "keep text-wrap:wrap (never balance) on .hero-stats small in both the <=760px phone band and the short-landscape band of experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("desktop panel cap reclaims the dead band", () => {
  /* Mistake #76 (2026-12-21): the desktop panel cap reserved
     126px of chrome, leaving a 32px dead band under the nav
     (panel top 102, nav bottom 70) while @GrokSet overflowed
     28px at 1440x900 — Dataset chip sheared in the footer fade,
     scroll forced for one chip row. Same dead band as the phone
     sheet's #66, desktop surface. Cap 102 + 24px top padding. */
  it("base .panel-scroll cap is 100dvh-102 with 24px top padding", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok = css.includes(
      ".panel-scroll{border-radius:22px;padding:var(--space-4) var(--space-5) 0;max-height:calc(100dvh - 102px)",
    );
    if (!ok)
      violation(
        "desktop panel dead band back — near-fit entry shears its tag chips again",
        "keep base .panel-scroll padding:var(--space-4) var(--space-5) 0 (8pt grid, reel 25) and max-height:calc(100dvh - 102px) in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("chrome text links wake with an underline draw", () => {
  /* Mistake #77 (2026-12-21): nav zone/Index links and the hero
     social row only tinted colour on hover — rest/hover crops of
     GITHUB at 1440 differed by brightness alone, the last control
     family not answering the pointer (#70 pill wash family).
     Loud-hi rule draws in via background-size on hover and
     keyboard focus, reduced-motion instant. */
  it("nav + social links draw a loud-hi underline on hover/focus", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      css.includes(
        "background-image:linear-gradient(var(--loud-hi),var(--loud-hi))",
      ) &&
      css.includes(".hero-social a:hover{background-size:calc(100% - 24px) 2px}") &&
      css.includes(".hero-social a:focus-visible{background-size:calc(100% - 24px) 2px}") &&
      css.includes("background-size:calc(100% - 20px) 2px");
    if (!ok)
      violation(
        "chrome text links back to colour-only hover (no underline wake)",
        "keep the background-size underline draw for .map-nav .links and .hero-social a in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("press feedback on non-CalmButton controls", () => {
  /* Mistake #78 (2026-12-21): CalmButtons scale .97 on press, but
     globe pills, panel close, menu button and panel prev/next
     answered with hover tint only — the press read as nothing
     until the panel moved (#70/#77 immediate-feedback family).
     Standalone scale property so pill JS transforms are untouched. */
  it("pills/close/menu/chips scale .97 on :active", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      css.includes(
        ".globe-node:active,.pclose:active,.menu-btn:active,\n.map-panel .pchip:active{scale:.97}",
      ) && css.includes("scale .18s cubic-bezier(.2,.8,.2,1)");
    if (!ok)
      violation(
        "press on pills/close/menu/chips reading as dead again",
        "keep the :active scale:.97 press feedback in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("forced-colors hero keeps its planet", () => {
  /* Mistake #79 (2026-12-21): forced-colors hides the globe
     canvas (#24) and nothing replaced it — the hero was a white
     void with pills floating where the disc should be, the
     composition's subject missing. CanvasText limb + GrayText
     equator ellipse at the home geometry (geom() mirror). */
  it("mapsec draws limb + equator in forced colors", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      css.includes(".mapsec::before{content:\"\";position:absolute;left:50%;top:54.5%;") &&
      css.includes("width:81vmin;height:81vmin;transform:translate(-50%,-50%);") &&
      css.includes("border:1.5px solid CanvasText;border-radius:50%") &&
      css.includes("border:1px solid GrayText;border-radius:50%") &&
      css.includes(".mapsec::before{top:46%;width:91vw;height:91vw}") &&
      css.includes(".mapsec::before{top:57.2%;width:70.4vmin;height:70.4vmin}");
    if (!ok)
      violation(
        "forced-colors hero back to a void — pills floating with no planet outline",
        "keep the forced-colors .mapsec::before limb + ::after equator at geom() home geometry in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("panel traps Tab while open", () => {
  /* Mistake #80 (2026-12-21): the menu sheet traps Tab, the
     detail panel did not — Tab past prev/next escaped into the
     Index cover links below the fold, page scrolling away under
     the still-open panel (menu trap, second surface). */
  it("selected panel cycles Tab within its controls", () => {
    const src = read("app/experimental/MapPage.tsx");
    const ok =
      src.includes("The detail panel is modal for the keyboard too") &&
      src.includes('panel.querySelectorAll<HTMLElement>(\n          "a, button, input, textarea, select")') &&
      src.includes("if (e.shiftKey && (active === first || !items.includes(active)))");
    if (!ok)
      violation(
        "panel Tab escapes to the Index under the open panel again",
        "keep the selected-panel Tab cycle in MapPage.tsx (panelRef controls, wrap both ends)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("mini cities read as blocks, not rubble", () => {
  /* Mistake #81 (2026-12-21): 23/17 towers per city merged into
     rubble at hero scale and confetti on descent. Fewer, larger
     towers (15/12, w .033-.053) let blocks/streets/signature read. */
  it("tower count and footprint stay in the readable band", () => {
    const src = read("app/experimental/MapPage.tsx");
    const ok =
      /* wave 85 supersede: 15/12 tier count -> one tower per
         content item (#196); width keeps .033-.053 under cap */
      !src.includes("n.tier === 1 ? 15 : 12") &&
      src.includes("w: Math.min(0.033 + rnd() * 0.02, 0.26 * P),");
    if (!ok)
      violation(
        "mini cities back to rubble-density towers",
        "keep one tower per content item (#196) at w min(0.033+rnd()*0.02, 0.26*P) in MapPage.tsx CITIES",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("corner pill fade follows card overlap", () => {
  /* Mistake #82 (2026-12-21): the far-side corner fade was a flat
     0.18 inside a crude zone (lx < .32w / > .68w, ly > h-225), so
     pills clear of both corner cards ghosted at 0.18 mid-drag —
     Course Assistant / UCSC Researcher legible fragments beside
     the role/stats corners at 1440. Fade by modelled card overlap. */
  it("no flat 0.18 corner zone; overlap-depth ramp instead", () => {
    const src = read("app/experimental/MapPage.tsx");
    const ok =
      !src.includes("q.op *= 0.18") &&
      src.includes("const depth = Math.max(depthL, depthR, 0);") &&
      src.includes("if (depth > 0) q.op *= 1 - clamp(depth / 56, 0, 1);");
    if (!ok)
      violation(
        "corner pills ghosting at flat 0.18 clear of the cards again",
        "keep the overlap-depth corner fade in MapPage.tsx (clear = opaque, 56px overlap = gone)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("print layout is paper geometry, not tablet bands", () => {
  /* Mistake #85 (2026-12-21): A4 print width (~794px) fell into the
     max-width:920 tablet bands — cover stacked, portrait on page 2,
     page 1 half blank, colophon squeezed in halves, entries
     break-inside:avoid leaving half-page voids (12 pages), root
     print URL expansion bloating the Paper pill, Back-to-globe
     printing dead. */
  it("print block sets two-column cover/close, flowing entries, bare pills", () => {
    const css = read("app/experimental/experimental.css");
    const ok =
      css.includes(".idx-cover{grid-template-columns:1fr 290px;gap:34px;padding-top:10px}") &&
      css.includes(".idx-close{grid-template-columns:1fr 290px;gap:34px;padding-top:44px}") &&
      css.includes(".idx-entry{padding:20px 6px;break-inside:avoid}") &&
      css.includes(".idx-links a::after,.idx-close-links a::after{content:none !important}") &&
      css.includes("footer a{display:none !important}");
    if (!ok)
      violation(
        "print fell back to tablet-band layout (half-blank pages, dead buttons)",
        "keep the print geometry block at the end of experimental.css (290px side column, break-inside:auto, bare pills, no footer link)",
        "app/experimental/experimental.css",
      );
  });
});

describe("zone flight dims bystanders, keeps its own pills", () => {
  /* Mistake #86 (2026-12-21): goZone flew to the zone's signature
     city but dimmed nothing — non-zone pills stayed full-loud and
     the zone's own limb pill (SkillOptimizer, Research flight)
     faded to .52, active zone weaker than bystanders. */
  it("zone keep-set drives focusKeep/dimF and the limb-fade floor", () => {
    const src = read("app/experimental/MapPage.tsx");
    const ok =
      src.includes("const zoneKeep = !focusId && zoneRef.current") &&
      src.includes(": zoneKeep;") &&
      src.includes("zoneKeep ? 1 - clamp(dive / 0.75, 0, 1) * 0.58 : 0.72") &&
      src.includes("(zoneKeep?.has(n.id) ? 0.1 : 0.25)");
    if (!ok)
      violation(
        "zone flight hierarchy gone (bystanders full-loud, zone pill ghosted)",
        "keep zoneKeep as the no-focus keep-set in MapPage.tsx with dive-ramped dimF and the 0.1 limb-fade floor for zone pills",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("short narrow sheet footer coords yield, not shear", () => {
  /* Mistake #87 (2026-12-21): at 320x568 the short-height two-row
     footer put Paper/BibTeX (~196px) and coords (~79px) on one row
     in a ~250px inner width — coords sheared at the sheet edge
     ("16°N · 38", 17px past the footer). */
  it("coords hide only in the short+narrow band when actions present", () => {
    const css = read("app/experimental/experimental.css");
    const ok =
      css.includes("@media (max-height:640px) and (min-height:561px) and (max-width:356px)") &&
      css.includes(".map-panel .pfoot:has(.plinks) .pmeta{display:none}");
    if (!ok)
      violation(
        "sheet footer coords shearing at the edge again (320 short)",
        "keep the short+narrow band in experimental.css hiding .pmeta when .plinks present (kicker + prev/next carry position)",
        "app/experimental/experimental.css",
      );
  });
});

describe("contact panel keeps its action stack in short windows", () => {
  /* Mistake #88 (2026-12-21): the short-height footer's
     flex-wrap:nowrap undid the contact stack (#61) — Send+GitHub+
     LinkedIn ran ~387px in one row, LinkedIn offscreen at 390/360
     and the nowrap max-content blew the footer grid past the panel
     at every width (next pill x=1518 at 1440, 846 at 768). */
  it("short band restacks contact actions full-width", () => {
    const css = read("app/experimental/experimental.css");
    const ok =
      css.includes(".map-panel .pfoot:has(.plinks-contact){grid-template-columns:1fr}") &&
      css.includes(".map-panel .plinks-contact{flex-wrap:wrap}") &&
      css.includes(".map-panel .pfoot:has(.plinks-contact) .pchips{grid-row:3}");
    if (!ok)
      violation(
        "contact footer blowing out of the panel in short windows again",
        "keep the short-band contact restack in experimental.css (1fr footer grid, wrapped plinks-contact, walk on row 3)",
        "app/experimental/experimental.css",
      );
  });
});

describe("kicker separator rides with its segment", () => {
  /* Mistake #89 (2026-12-21): seg spans (#38/#73) kept phrases
     whole but the " · " separator sat OUTSIDE the nowrap span, so
     the phone-sheet wrap left it dangling at line end — "01.1 ·
     PAPER ·" / "ICML 2026 · AIWILD WORKSHOP" at 360, same shape
     waiting in the Index kicker at 320. */
  it("panel kind-only top row; when/Index separators inside seg spans", () => {
    const map = read("app/experimental/MapPage.tsx");
    const exp = read("app/experimental/Experimental.tsx");
    const ok =
      /* 2026-12-26 deslop (#206): panel pk-top is kind only —
         no idx numeral, no separator before the kind */
      map.includes('<span className="pk-top">') &&
      map.includes('<span className="seg">{sel.kind}</span>') &&
      !map.includes("· {sel.kind}") &&
      !map.includes("<b>{sel.idx}</b>") &&
      map.includes('<span key={seg}> <span className="seg">· <CaseKeep text={seg} /></span></span>') /* wave 130 supersede: case-keep tokens (#289) */ &&
      exp.includes('<span key={seg}> <span className="seg">· <CaseKeep text={seg} /></span></span>') &&
      !map.includes('> · <span className="seg">') &&
      !exp.includes('> · <span className="seg">');
    if (!ok)
      violation(
        "kicker separator dangling at line end again (360 sheet)",
        "keep panel pk-top kind-only (no idx, no separator before kind, #206) and later when/Index separators inside the following .seg span in MapPage.tsx + Experimental.tsx idx-when, never as loose text before the span",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("limb fade floors out instead of ghosting", () => {
  /* Mistake #90 (2026-12-21): the zone limb-fade floor (#86)
     widened the fade band until a far-limb zone pill sat at .12
     opacity — UCSC Researcher a legible smudge beside the role
     copy in the Work flight at 1440, already pointer-events
     none. Same ghost family as #82's flat corner zone. */
  it("fade ramp is floored at .22 with a continuous remap", () => {
    const src = read("app/experimental/MapPage.tsx");
    const ok =
      src.includes("const fadeRaw = clamp((p.z - (zoneKeep?.has(n.id) ? 0.1 : 0.25)) / 0.12, 0, 1);") &&
      src.includes("const fadeT = clamp((fadeRaw - 0.22) / 0.78, 0, 1);");
    if (!ok)
      violation(
        "limb pill ghosting at ~.12 opacity again (Work flight)",
        "keep the fadeRaw floor remap in MapPage.tsx ((fadeRaw - 0.22) / 0.78) so sub-.22 pills are gone, not smudges",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("social row joins the load-in", () => {
  /* Mistake #91 (2026-12-21): the staggered load-in covered the
     globe, name, corners, nav and coords — but not .hero-social,
     so first paint was an empty field with GITHUB / LINKEDIN /
     EMAIL floating alone over their clearing ellipse for ~1s
     while everything else was backwards-filled invisible. The
     comment even promised "corners/links/chrome rise". */
  it("hero-social rises after stats, before nav; reduced motion exempt", () => {
    const css = read("app/experimental/experimental.css");
    const ok =
      css.includes(".hero-social{animation:unslop-rise .8s cubic-bezier(.2,.8,.2,1) 1.31s backwards}") &&
      css.includes(".hero-stats,.hero-social,.map-nav,.map-coords{animation:none}");
    if (!ok)
      violation(
        "social row floating alone on first paint again",
        "keep .hero-social on unslop-rise 1.31s backwards in experimental.css and in the reduced-motion animation:none list",
        "app/experimental/experimental.css",
      );
  });
});

describe("limb towers sink under the backdrop name", () => {
  /* Mistake #92 (2026-12-21): sixteenth surface of #13 — the pills
     shelf clear of BERAT's T / ERCEVIK's E, but the limb cities
     stood over the letters (UC Santa Cruz towers eating the E
     lower stem at 1024/1440/1920, SkillOptimizer grazing the T
     foot). Towers intruding into either word zone in the cap band
     sink + fade by intrusion depth; focus/descent exempt. */
  it("tower nameK sink+fade mirrors nameKeepOut geometry", () => {
    const src = read("app/experimental/MapPage.tsx");
    const ok =
      src.includes("let nameK = 0;") &&
      src.includes("nameK = clamp(depth / 28, 0, 1) * (1 - dive);") &&
      src.includes("hScale *= 1 - 0.55 * nameK;") &&
      src.includes("(1 - 0.72 * nameK)") &&
      src.includes("!isFocus && selectedRef.current !== n.id");
    if (!ok)
      violation(
        "limb city towers fragmenting the backdrop name again",
        "keep the per-tower nameK sink (0.55) + fade (0.72) keyed to the nameKeepOut word zones/cap band in MapPage.tsx, focus/selected exempt",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("pill face legibility over the bright limb", () => {
  /* Mistake #95 (2026-12-21): the calm .78/.72 pill face over the
     bright north limb let the 90°W graticule label and city
     towers print through SkillOptimizer's pill, washing its
     10.5px PAPER meta to ~3.5:1 at 1024/1280/1440/1920 home
     (#21/#83 print-through family, label surface). */
  it("pill face .86/.82/.86, frost blur 14, meta ink #b7c4e8", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      css.includes(
        "background:linear-gradient(180deg,rgba(36,52,92,var(--face,.86)),rgba(25,36,64,calc(var(--face,.86) - .04)) 40%,rgba(20,29,54,var(--face,.86)))",
      ) &&
      css.includes("backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}") &&
      css.includes(".globe-node .gn-meta{color:#b7c4e8}");
    if (!ok)
      violation(
        "pill meta washed out over the bright limb again (PAPER ~3.5:1, graticule through the face)",
        "keep the .globe-node face var(--face,.86) with -.04 mid-stop (w74 law, ghost shares it w89 #205) with blur(14px) frost and .gn-meta ink #b7c4e8 in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("hover never outranks selection in the focus hierarchy", () => {
  /* Mistake #96 (2026-12-21): focusId was hover || selected in
     both the canvas keep-set and the React dimNodes memo, so
     clicking SkillOptimizer and holding the mouse still let the
     Say hello pill slide under the cursor during descent —
     hover stole the keep-set and the selected pill dimmed to
     bystander opacity .4 (measured) beside its own open panel,
     while Say hello sat full-loud. */
  it("focusKeep and dimNodes union hover + selected with neighbours", () => {
    const src = read("app/experimental/MapPage.tsx");
    const ok =
      src.includes("const focusIds = [hoverRef.current, selectedRef.current]") &&
      src.includes("focusIds.flatMap((id) => [id, ...LINKS.flatMap") &&
      /* wave 50 supersede: lit also ORs quote source->match arcs */
      src.includes("const lit = focusIds.some((id) => arc.a === id || arc.b === id) ||") &&
      src.includes("const ids = [hover, selected].filter((id): id is string => !!id);") &&
      !src.includes("const focusId = hover || selected;");
    if (!ok)
      violation(
        "selected pill dimming to bystander .4 when a hovered pill slides under a still cursor",
        "keep the focus keep-set as the union of hover and selected (canvas focusIds + React dimNodes ids) in MapPage.tsx, never hover || selected",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("pill edge inset holds under cursor parallax", () => {
  /* Mistake #97 (2026-12-21): cursor parallax translates the
     globe layer -7px*par.x, pills included, but the pill edge
     clamps modelled layer coords as viewport coords — cursor
     parked right, a pill clamped to the 12px phone inset sat 9px
     off the bezel (Retention/SkillOptimizer measured at 390/320
     after a drag; Orchestrade 10px right with cursor left, 768
     pills 12px vs the 14px inset). #56 second surface. */
  it("every pill x-clamp bound shifts by parShift = par.x * 7", () => {
    const src = read("app/experimental/MapPage.tsx");
    const ok =
      src.includes("const parShift = par.current.x * 7;") &&
      src.includes("half + edge + parShift, w - half - edge + parShift") &&
      src.includes("A.half + 12 + parShift, w - A.half - 12 + parShift") &&
      src.includes("B.half + 12 + parShift, w - B.half - 12 + parShift") &&
      src.includes("q.half + edge + parShift, w - q.half - edge + parShift");
    if (!ok)
      violation(
        "limb pill reading clipped against the bezel when the cursor parks at a screen edge (parallax eats the inset)",
        "shift every pill edge-clamp bound by parShift (par.current.x * 7) in MapPage.tsx so the 12/14px inset holds in viewport space",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("contact action pair fills its row", () => {
  /* Mistake #98 (2026-12-21): the contact stack (#61) gave Send
     a full row but GitHub/LinkedIn hugged content under it,
     leaving ~40% of the second row dead beside LinkedIn at 1440
     — the deliberate stack read unfinished. */
  it("plinks-contact pair flexes 1 1 0 under the full-row primary", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      css.includes(".map-panel .plinks-contact>*:first-child{flex:1 1 100%}") &&
      css.includes(".map-panel .plinks-contact>*:not(:first-child){flex:1 1 0}");
    if (!ok)
      violation(
        "contact GitHub/LinkedIn pair hugging content with dead row beside it under full-width Send",
        "keep .plinks-contact>*:not(:first-child){flex:1 1 0} in experimental.css so the pair splits the row evenly",
        "app/experimental/experimental.css",
      );
  });
});

describe("panel entries are deep-linkable", () => {
  /* Gap #99 (2026-12-21): the open panel owned no URL — a specific
     paper/role could not be shared, and a reload always landed on
     the home view with the panel closed. The hash now names the
     open entry (#grokset), replaceState only so walks/open-close
     never spam history, and closing clears it only when it still
     names an entry (Index anchors survive). */
  it("hash syncs to the open entry, restores on load, intro yields", () => {
    const src = read("app/experimental/MapPage.tsx");
    const ok =
      src.includes('window.history.replaceState(null, "", `#${selected}`)') &&
      src.includes("if (cur && byId[cur])") &&
      src.includes("const openFromHash = () => {") &&
      src.includes('window.addEventListener("hashchange", openFromHash)') &&
      src.includes("!byId[window.location.hash.slice(1)]") &&
      src.includes("!deepLinkOpen.current") &&
      !src.includes("history.pushState");
    if (!ok)
      violation(
        "open panel with no shareable URL / reload losing the entry, or history spam from pushState walks",
        "keep replaceState hash sync + openFromHash restore + intro/focus yield for deep links in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("panel copy-link affordance", () => {
  /* Gap #100 (2026-12-21): entries became deep-linkable (#99) but
     nothing on the panel could grab the link — on a phone there is
     no visible address bar to copy from, so the shareable URL was
     unreachable where sharing actually happens. */
  it("copy-link button copies origin+path+#id at a 44px target", () => {
    const islands = read("app/experimental/islands.tsx");
    const css = stripComments(read("app/experimental/experimental.css"));
    const src = read("app/experimental/MapPage.tsx");
    const ok =
      islands.includes("export function CopyLinkButton") &&
      islands.includes("`${window.location.origin}${window.location.pathname}#${id}`") &&
      islands.includes("Link copied to clipboard") &&
      src.includes("<CopyLinkButton key={sel.id} id={sel.id} />") &&
      css.includes(".plink-copy{position:absolute;top:13px;right:62px;z-index:2;min-height:44px") &&
      css.includes(".map-panel .pk-top{padding-right:132px;white-space:nowrap}");
    if (!ok)
      violation(
        "deep-linkable entry with no way to copy its link from the panel (phone has no address bar)",
        "keep CopyLinkButton beside the panel close button copying origin+pathname+#id, 44px target, kicker top-row reserve 132px",
        "app/experimental/islands.tsx",
      );
  });
});

describe("index stats grid blowout at 320", () => {
  /* Mistake #101 (2026-12-21): .idx-stat had no min-width:0, so
     grid items sized to min-content — at 320 the first column blew
     out to 166px and pushed the second stat to x=323, past the
     viewport, columns visibly unequal (166/139). Superseded
     wave 73: the idx-stats band duplicated hero STATS 4/4 and
     was deleted whole; the guard is now its absence. */
  it("idx-stat band deleted, no dead CSS (wave 73 supersede)", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    if (css.includes(".idx-stat"))
      violation(
        "idx-stats band CSS back — the band duplicated hero STATS 4/4 and was deleted wave 73",
        "keep .idx-stat/.idx-stats out of experimental.css; the numbers live in the entries (wave 93: STATS export deleted)",
        "app/experimental/experimental.css",
      );
  });
});

describe("arrow keys from body focus on the hero", () => {
  /* Mistake #102 (2026-12-21): the arrow handler required focus
     inside .mapsec, but a deep-link landing (#99) and a finished
     drag both leave focus on <body> — ArrowRight on a #grokset
     landing never walked the panel, arrows after a drag never
     rotated. Body-focus arrows belong to the hero while it still
     occupies the viewport; in the Index they keep native scroll. */
  it("body-focus arrows reach the hero behind the occupancy gate", () => {
    const src = read("app/experimental/MapPage.tsx");
    const ok =
      src.includes('t === document.body') &&
      src.includes("getBoundingClientRect().bottom ?? 0) > window.innerHeight * 0.35") &&
      !src.includes('t.closest(".mapsec") && e.key.startsWith("Arrow")');
    if (!ok)
      violation(
        "arrow keys dead after deep-link landing / drag (focus on body, handler scoped to .mapsec)",
        "keep the body-focus + hero-occupancy gate on the arrow handler in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("nav row fits its pill under 360", () => {
  /* Mistake #103 (2026-12-21): brand + Resume + menu need ~307px
     at phone sizes, but the nav pill is 292px at 320 — the menu
     button overflowed the pill and sheared at the bezel
     (272-322 in a 320 viewport); at 340 it ate the right padding. */
  it("compact nav band under 360px", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      css.includes("@media (max-width:359px)") &&
      css.includes(".map-nav nav{padding:0 6px 0 8px;gap:8px}") &&
      css.includes(".map-nav .links a.nav-resume{padding-inline:14px}") &&
      css.includes(".map-nav .menu-btn{min-width:44px;padding-inline:0}");
    if (!ok)
      violation(
        "menu button overflowing the nav pill / shearing at the bezel under 360px",
        "keep the max-width:359px compact nav band (slimmer brand/Resume padding, menu at 44px floor) in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("colophon caption holds one line under 390", () => {
  /* Mistake #104 (2026-12-21): fixed 10.5px mono at .1em tracking
     needs ~301px, plate inner width is 252px at 320 — caption
     wrapped with "cities." orphaned on a second centred line at
     320/340/360 (h=35 vs 17 at 390). Fig-narrow #93 family. */
  it("caption size tracks the plate under 390px", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      css.includes("@media (max-width:389px)") &&
      css.includes(".col-globe-fig figcaption{font-size:min(10.5px,2.9vw);letter-spacing:.04em}");
    if (!ok)
      violation(
        "colophon caption orphan-wrapping under 390px (fixed mono size in a narrow plate)",
        "keep the max-width:389px caption band (font-size min(10.5px,2.9vw), letter-spacing .04em) in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("panel kicker is two deliberate rows", () => {
  /* Mistake #105 (2026-12-21): the copy-link reserve (#100) cut
     the one-line kicker row from 348px to 216px at desktop, so
     10 of 14 kickers wrapped with the second line opening on a
     stranded separator ("01.2 · PAPER" / "· arXiv · FEBRUARY
     2026" at 1440; #89's dangling separator, other end). */
  it("pk splits idx/kind and when rows, neither wraps", () => {
    const map = read("app/experimental/MapPage.tsx");
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      map.includes('<span className="pk-top">') &&
      map.includes('<span className="pk-when">') &&
      map.includes('<span key={seg} className="seg"><CaseKeep text={seg} /></span>') /* wave 130 supersede: case-keep tokens (#289) */ &&
      css.includes(".map-panel .pk{display:flex;flex-direction:column;gap:2px") &&
      css.includes(".map-panel .pk-top{padding-right:132px;white-space:nowrap}") &&
      css.includes(".map-panel .pk-when{white-space:nowrap}") &&
      !css.includes(".map-panel .pk{padding-right:132px");
    if (!ok)
      violation(
        "panel kicker wrapping with a stranded separator again",
        "keep the two-row pk (pk-top idx/kind with 132px reserve, pk-when full-width, first when segment separator-free) in MapPage.tsx + experimental.css",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("index kicker two rows under 360", () => {
  /* Mistake #106 (2026-12-21): the one-line phone Index kicker
     fits the 250px column at 360, but the column is 210px at
     320 — four entries wrapped with the second line opening on
     a stranded separator ("PAPER · ICML 2026" / "· AIWILD
     WORKSHOP"; panel kicker #105, Index surface). */
  it("idx-when stacks kind/when under 360, separator dropped", () => {
    const page = read("app/experimental/Experimental.tsx");
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      page.includes('<span className="idx-when-rest">') &&
      page.includes('<span className="idx-sep"> · </span>') &&
      css.includes("@media (max-width:359px){\n  .idx-when{display:flex;flex-direction:column;gap:2px}") &&
      css.includes(".idx-when .idx-sep{display:none}") &&
      css.includes(".idx-when-rest{white-space:nowrap}");
    if (!ok)
      violation(
        "index kicker wrapping onto a stranded separator under 360px",
        "keep the max-width:359px two-row idx-when band (kind row, when row nowrap, .idx-sep hidden) in experimental.css + idx-when-rest markup in Experimental.tsx",
        "app/experimental/experimental.css",
      );
  });
});

describe("next-token prediction arcs stay predicted, not real", () => {
  /* Swarm slice (2026-12-22): dwell prediction could creep into
     clutter or read as real routes — cap count/alpha, gate it
     off panel/menu, keep labels/percentages out. Wave 2: the
     scorer learns and spin temperature flattens margin alphas
     while dragging (arcs may show mid-drag, flattened — never
     sharper than the dwell ranks, never a numeric readout). */
  it("3-arc cap, alpha caps, dwell + panel/menu gates, no % labels", () => {
    const map = read("app/experimental/MapPage.tsx");
    const ok =
      map.includes("function predictTargets(id: string, learn?: LearnState): string[]") &&
      map.includes("const flat = fanAlphas(pid, survivors, learn.current)") &&
      !stripComments(map).includes("[0.55, 0.28, 0.16]") && /* wave 93: margin alphas, not rank constants (#214) */
      map.includes("dwellMs >= 600") &&
      map.includes("!selectedRef.current && !menuOpenRef.current") &&
      map.includes("dashPhase") &&
      !/predict[^}]*%/.test(map.slice(map.indexOf("next-token prediction: after"), map.indexOf("next-token prediction: after") + 2600));
    if (!ok)
      violation(
        "next-token prediction arcs uncapped, ungated, or labelled",
        "keep predictTargets capped at 3 real relations, fan alphas = 0.55*share/share_max via fanAlphas (#214), 600ms dwell, panel/menu gates, dashed march, no percentage labels in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("index strand braid stays in the gutter", () => {
  /* Swarm slice (2026-12-22): the two-voice braid must stay
     decorative, gutter-only, and gone where the gutter collapses
     or paper/forced-colors take over. */
  it("aria-hidden, pointer-events none, alpha caps, <=920/print/forced-colors off", () => {
    const page = read("app/experimental/Experimental.tsx");
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      page.includes('<svg className="idx-strand" aria-hidden="true"') &&
      /* #323 supersedes: binary linked -> partner lookup grading ring area */
      page.includes("const partner = LINKS.find(([a, b]) => a === id || b === id);") &&
      css.includes(".idx-strand{position:absolute;left:14px;top:0;width:18px;height:100%;") &&
      css.includes("pointer-events:none;opacity:.8") &&
      css.includes(".idx-strand .strand-h{stroke:rgba(203,234,251,.35);stroke-width:1.2}") &&
      css.includes(".idx-strand .strand-m{stroke:rgba(92,161,255,.45);stroke-width:1.5}") &&
      css.includes("@media (max-width:920px){.idx-strand,.idx-strand-dot{display:none}}") &&
      css.includes(".idx-strand,.idx-strand-dot{display:none}") &&
      css.includes(".idx-ghost,.idx-strand,.idx-strand-dot{display:none !important}");
    if (!ok)
      violation(
        "index strand escaping the gutter or surviving print/forced-colors",
        "keep .idx-strand aria-hidden in the 14px lane (wave 93 EMPTY GUTTER), alphas .35/.45, hidden <=920px, in print, and in forced-colors (Experimental.tsx + experimental.css)",
        "app/experimental/experimental.css",
      );
  });
});

describe("top-k chips replace prev/next, rank only", () => {
  /* Swarm wave 2 (2026-12-22): the panel footer prev/next pair
     is deleted; up to three clear-glass chips from the learned
     predictTargets(selected) walk the panel instead. Rank bar
     width encodes rank only — percentages/logits/temperature
     readouts are fake precision on a measurement researcher's
     site and stay out. Hero gains zero elements. */
  it("chips from predictTargets, prev/next gone, no numeric readout", () => {
    const map = read("app/experimental/MapPage.tsx");
    const css = stripComments(read("app/experimental/experimental.css"));
    const chipJsx = map.slice(map.indexOf('className="pchips"'),
      map.indexOf("</aside>"));
    const ok =
      map.includes("? predictTargets(sel.id, learnState)") &&
      map.includes(".filter((tid) => !pruned.has(`${sel.id}>${tid}`))") &&
      !map.includes("prevNode") && !map.includes("nextNode") &&
      !map.includes('className="pnav"') && !css.includes(".pnav") &&
      chipJsx.includes("`Open ${n.title}. Swipe sideways or press Delete to prune this prediction.") /* #254 supersedes: SR-only restore suffix may follow while an undo is live */ &&
      chipJsx.includes('className="pchip-bar"') /* #265 supersedes rank bar: width is share/peak */ &&
      !chipJsx.includes("%") && !/logit|p\(next\)|T\s*=/.test(chipJsx) &&
      css.includes(".map-panel .pchip-bar i{width:calc(var(--bar-w,1)*100%)}") /* #265 supersedes 100/55/30 rank widths */ &&
      !css.includes(".pchip-bar.rank");
    if (!ok)
      violation(
        "panel footer prev/next restored, chips detached from predictTargets, or a numeric readout in the chips",
        "keep TOP-K chips = predictTargets(sel.id, learnState) with title + margin bar (share/peak, #265) only, no prev/next footer, no %/logit/T readout in MapPage.tsx + experimental.css",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("planet learns session-only, clamped, epsilon third", () => {
  /* Swarm wave 2: committed clicks train relation weights
     (chosen up, unchosen predictions down), decaying toward the
     prior, clamped, session-only — no storage, no persistence.
     Third slot is epsilon: least-visited real relation, so the
     planet cannot converge into a filter bubble. */
  it("learnStep gradient + clamp + decay + epsilon, no storage", () => {
    const map = read("app/experimental/MapPage.tsx");
    const ok =
      map.includes("function learnStep(learn: LearnState, from: string | null, to: string,") /* wave 123 supersede (#275): pruned arg */ &&
      map.includes("const delta = c.id === to ? eta * (1 - p)") &&
      map.includes("predicted.includes(c.id) ? -eta * p : 0") &&
      map.includes("clamp((learn.weights.get(key) ?? 0) + delta, -0.9, 1.2)") &&
      map.includes("const LEARN_HALF_LIFE_MS = 240000;") /* wave 132 supersede (#292): named constant, decayFactor is the one definition */ &&
      map.includes("Math.pow(0.5, (now - at) / LEARN_HALF_LIFE_MS)") /* wave 133 supersede (#294): ageFactor one definition for weights+visits */ &&
      map.includes("/* epsilon slot: least-visited remaining real relation */") &&
      map.includes("const transferFrom = selectedRef.current ?? learn.current.last;") && /* #190 supersede */
      map.includes("learnStep(learn.current, transferFrom, id, performance.now(), prunedRef.current);") /* wave 123 supersede (#275): pruned set passed */ &&
      !map.includes("localStorage") && !map.includes("sessionStorage");
    if (!ok)
      violation(
        "learned weights unclamped, persisted, or epsilon slot learned away",
        "keep learnStep session-only (no local/sessionStorage), weights clamped [-0.9, 1.2], decay half-life 240000ms toward prior, epsilon = least-visited relation in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("spin temperature flattens ranks, never displayed", () => {
  /* Swarm wave 2: temperature is invisible physics — fast drag
     flattens prediction rank alphas toward their mean, release
     re-sharpens while the loop stays busy; reduced motion pins
     it at zero. No readout element anywhere. */
  it("flatten formula, reduced pin, settle busy, no readout", () => {
    const map = read("app/experimental/MapPage.tsx");
    const render = map.slice(map.indexOf("const chipTargets"));
    const ok =
      map.includes("const tempTarget = reduced.current ? 0 : clamp(speed / 0.016, 0, 1);") &&
      map.includes("const shown = flat.map((a) => a + (mean - a) * spinTemp.current * 0.85);") &&
      map.includes("spinTemp.current > 0.04 ? predict.current.id : null") &&
      map.includes("if (!reduced.current && spinTemp.current > 0.01 &&") &&
      !render.includes("spinTemp");
    if (!ok)
      violation(
        "spin temperature displayed, unpinned under reduced motion, or ranks not flattening/re-sharpening",
        "keep spinTemp physics-only in MapPage.tsx: reduced pins 0, alphas flatten toward mean by spinTemp*0.85, loop busy while cooling, never rendered",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("gather lean only on globe->panel commit, fenced", () => {
  /* Swarm wave 3 (2026-12-22): the vendored Liquid Glass
     gatherPage lean answers a fresh pill commit only. Fences:
     warmLean inside the 600ms prediction dwell, gather only
     with a pill origin opening from closed, panel-walk /
     deep-link / reduced-motion skipped, canGather() guard,
     panel+ghost out of the picture, vendored files untouched
     (manifest #5), no sweepPage/pullPage creep. */
  it("warm in dwell, gather fenced to fresh commit, guards present", () => {
    const map = read("app/experimental/MapPage.tsx");
    const ok =
      map.includes('import { canGather, gatherPage, warmLean } from "@/components/liquid-glass/glass-gather";') &&
      map.includes("const gatherSkip = (el: Element) =>") &&
      map.includes('"map-panel", "pill-ghost", "globe-node", "globe-name"') &&
      map.includes("GATHER_SKIP.some((c) => el.classList.contains(c))") &&
      map.includes("const wasOpen = !!selectedRef.current;") &&
      map.includes("if (origin && !wasOpen && !deepLinkOpen.current && !reduced.current) {") &&
      map.includes("if (canGather())\n            gatherPage(") &&
      map.includes("if (selectedRef.current !== id || reduced.current) return;") &&
      map.includes("keep: panelRef.current ?? undefined,") &&
      map.includes("skip: gatherSkip,") &&
      !map.includes("sweepPage") && !map.includes("pullPage") &&
      !map.includes("leanPage");
    if (!ok)
      violation(
        "gather lean unfenced (panel-walk/deep-link/reduced-motion) or panel in its picture",
        "keep gatherPage behind origin && !wasOpen && !deepLinkOpen.current && !reduced.current with canGather(), gatherSkip for .map-panel/.pill-ghost, keep: panelRef in MapPage.tsx; no sweepPage/pullPage/leanPage",
        "app/experimental/MapPage.tsx",
      );
  });
  it("warmLean only inside the prediction dwell, never at rest", () => {
    const map = read("app/experimental/MapPage.tsx");
    const hoverFx = map.slice(map.indexOf("hoverRef.current = hover;"),
      map.indexOf("/* A new entry starts at its title"));
    const ok =
      hoverFx.includes("predict.current = { id: hover, since: performance.now(), lastPulse: 0 };") &&
      hoverFx.includes("if (!hover || selectedRef.current || menuOpenRef.current ||") &&
      hoverFx.includes("hoverRef.current !== hover || selectedRef.current ||") &&
      hoverFx.includes("pointers.current.size > 0) return;") &&
      hoverFx.includes("if (canGather())\n          warmLean(") &&
      hoverFx.includes("}, 200);") &&
      hoverFx.includes("return () => window.clearTimeout(t);") &&
      (map.match(/warmLean\(/g) ?? []).length === 1 &&
      (map.match(/gatherPage\(/g) ?? []).length === 1;
    if (!ok)
      violation(
        "warmLean outside the dwell or gather called from a second site",
        "keep exactly one warmLean (200ms into hover/focus dwell, panel/menu/reduced/drag gated, timer cleared) and one gatherPage call site in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("shake deleted, pulse stays deleted (superseded by #120)", () => {
  /* Swarm wave 11 (2026-12-22): QUERY THE PLANET deletes SHAKE
     (wave 4) in the same commit — detector, sampler, packet
     rattle, arc wobble all gone, no agitation re-hosted
     (POWDERFALL dies with it). This check is superseded by #120;
     it keeps only the deletion assertions + the wave-4
     double-click pulse deletion, which stays spent. */
  it("shake detector/sampler/agitation absent from app code", () => {
    const map = read("app/experimental/MapPage.tsx");
    const ok =
      !map.includes("shakeFeed") &&
      !map.includes("ShakeState") &&
      !map.includes("SHAKE_") &&
      !map.includes("sampleEntry") &&
      !map.includes("shakeLevel") &&
      !map.includes("shake.current");
    if (!ok)
      violation(
        "SHAKE restored alongside QUERY — two samplers, blind resampling back",
        "keep shakeFeed/ShakeState/SHAKE_*/sampleEntry/shakeLevel absent from MapPage.tsx; QUERY is the only sampler (#120)",
        "app/experimental/MapPage.tsx",
      );
  });
  it("dblclick pulse deleted, no shake/query hint copy", () => {
    const map = read("app/experimental/MapPage.tsx");
    const render = map.slice(map.indexOf('className={`map-view'));
    const ok =
      !map.includes("onDoubleClick") &&
      !map.includes("wave.current") &&
      !map.includes("waveAmpAt") &&
      !map.includes("cityWave") &&
      !/shake|query the planet|hold to query/i.test(render);
    if (!ok)
      violation(
        "double-click pulse restored or verb hint copy added",
        "keep the ferrofluid pulse deleted (no onDoubleClick/wave/waveAmpAt) and no shake/query copy in the rendered hero in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("prune the chips, negative reward, fenced gesture", () => {
  /* Swarm wave 5 (2026-12-22): swipe a TOP-K chip sideways to
     prune it — negative CORRECT delta reusing the pick step,
     excluded until panel close/QUERY commit, survivors renormalize by
     softmax share, pruned arc withers to the 0.16 floor. Fences:
     tap still picks, short drag springs back, vertical-first
     axis-locks to sheet scroll/dismiss, last chip unprunable,
     zero new chrome/hint copy. */
  it("negative delta reuses correctStep, exclusion + QUERY/close clear, last-chip guard", () => {
    const map = read("app/experimental/MapPage.tsx");
    const ok =
      map.includes("function correctStep(learn: LearnState): number") &&
      map.includes("const eta = correctStep(learn);") &&
      map.includes("shown: readonly string[])") && /* #300 supersedes: prune grades the shown hand, signature gains shown */
      map.includes("const delta = -correctStep(learn) * (1 - p);") &&
      map.includes("const next = clamp((prev ?? 0) + delta, -0.9, 1.2);") /* #254 supersedes; wave 147 (#326): next captured for applied delta */ &&
      map.includes("learn.weights.set(key, next);") &&
      map.includes(".filter((tid) => !pruned.has(`${sel.id}>${tid}`))") &&
      map.includes("function chipShares(id: string, targets: string[], learn: LearnState): number[]") &&
      map.includes("flexGrow: chipShare[i] ?? 1,") &&
      (map.match(/prunedRef\.current = new Set\(\);/g) ?? []).length >= 3 &&
      map.includes("if (targets.length <= 1 || !targets.includes(to)) return false;") &&
      map.includes("pruneAnim.current = reduced.current") &&
      map.includes(": 0.16;");
    if (!ok)
      violation(
        "prune delta invented/sign-flipped, exclusion or clear paths broken, last chip prunable",
        "keep pruneStep delta = -correctStep(learn) * (1 - p) at the [-0.9, 1.2] clamp, pruned relations filtered from chipTargets, prunedRef cleared on panel close + fresh open + QUERY commit, last-chip guard targets.length <= 1, arc wither to 0.16 in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
  it("gesture thresholds, axis lock, keyboard prune, no new chrome/copy", () => {
    const map = read("app/experimental/MapPage.tsx");
    const css = stripComments(read("app/experimental/experimental.css"));
    const chipJsx = map.slice(map.indexOf('className="pchips"'),
      map.indexOf("</aside>"));
    const ok =
      map.includes("const PRUNE_COMMIT_PX = 56;") &&
      map.includes("const PRUNE_FLICK_PX = 40;") &&
      map.includes("const PRUNE_FLICK_V = 0.5;") &&
      map.includes("const PRUNE_AXIS_PX = 12;") &&
      map.includes("g.axis = Math.abs(dy) > Math.abs(dx) ? \"y\" : \"x\";") &&
      map.includes("Math.abs(dx) >= PRUNE_COMMIT_PX") &&
      map.includes("Math.abs(dx) >= PRUNE_FLICK_PX && Math.abs(vx) >= PRUNE_FLICK_V") /* #282 superseded: windowed chipVx, was stale EMA g.vx */ &&
      map.includes("if (suppressChipClick.current) {") &&
      map.includes("if (chipFlying.current) { suppressChipClick.current = true; return; }") &&
      map.includes('e.key === "Delete" || e.key === "Backspace"') &&
      map.includes("commitPrune(tid, 1, true);") &&
      css.includes("touch-action:pan-y") &&
      css.includes("flex-grow .45s cubic-bezier(.22,1,.36,1)") &&
      !/undo|swipe to|drag to/i.test(chipJsx.replace(/aria-label=\{`[^`]*`\}/, ""));
    if (!ok)
      violation(
        "prune gesture thresholds/axis lock drifted, keyboard path gone, or hint/undo chrome added",
        "keep PRUNE_COMMIT_PX 56 / PRUNE_FLICK_PX 40 at PRUNE_FLICK_V 0.5 / PRUNE_AXIS_PX 12 axis lock, click suppression after drag, Delete/Backspace commitPrune, touch-action:pan-y, no visible hint or undo copy in the chip footer",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("elastic turn-taking, two bodies, no docking timer", () => {
  /* Swarm wave 6 (2026-12-22): @GrokSet dampening as momentum —
     six packets + 9s docking timer deleted for two opposite-
     direction bodies (ice human, azure model) colliding with
     1D elastic equations, restitution 0.55, model mass 2.5 so
     the human rebounds slower each exchange. Drag friction
     couples yaw velocity into the human body; docking burst
     only on a collision near a front-facing city; reduced
     motion parks both (loop gate unchanged); no trails/squash/
     sound/labels/numbers. */
  it("physics constants, elastic step, timer and six-packets deleted", () => {
    const map = read("app/experimental/MapPage.tsx");
    const ok =
      map.includes("const TURN_HUMAN_MASS = 1;") &&
      map.includes("const TURN_MODEL_MASS = 2.5;") &&
      map.includes("const TURN_RESTITUTION = 0.55;") &&
      map.includes("const TURN_SEP = 0.16;") &&
      map.includes("function turnStep(h: TurnBody, m: TurnBody, drive: number, k = 1): number") /* #235 supersedes: returns restitution loss */ &&
      map.includes("TURN_MODEL_MASS * e * (m.vel - h.vel)) / (TURN_HUMAN_MASS + TURN_MODEL_MASS)") &&
      map.includes("if (d * rel >= 0) return 0;") /* #235 supersedes */ &&
      map.includes("const bodies = [orbit.current.human, orbit.current.model];") &&
      map.includes("for (let i = 0; i < 2; i++) {") &&
      !map.includes("dockCycle") &&
      !map.includes("dockBell") &&
      !map.includes("(i / 6) * Math.PI * 2") &&
      !map.includes("performance.now() / 9000");
    if (!ok)
      violation(
        "turn-taking physics drifted or docking timer / six packets restored",
        "keep TURN masses 1/2.5, restitution 0.55, TURN_SEP 0.16, elastic turnStep with separating guard, exactly two bodies, and no dockCycle/dockBell/9000 timer in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
  it("drag coupling bounded, collision-only docking, no readout copy", () => {
    const map = read("app/experimental/MapPage.tsx");
    const render = map.slice(map.indexOf('className={`map-view'));
    const ok =
      map.includes("const drive = clamp(vel.current.yaw, -0.022, 0.022) * 0.004;") &&
      map.includes("turnStep(orbit.current.human, orbit.current.model, drive * h, h));") /* #235 supersedes: max-loss caller */ &&
      map.includes("let best: string | null = null, bestD = R * 0.55;") &&
      map.includes("if (best) burstRef.current(best);") &&
      map.includes("h.vel = clamp(h.vel + drive, -0.006, 0.006);") &&
      !/collide|dampen|momentum/i.test(render);
    if (!ok)
      violation(
        "drag coupling unbounded, docking off-collision, or turn-taking readout copy added",
        "keep drive = clamp(vel.yaw, -0.022, 0.022) * 0.004 into turnStep, burst only for the nearest front city within 0.55R of a collision, human vel clamped 0.006, no collide/dampen/momentum copy in the rendered hero",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("pin then compare, stationary hold, footer replaced", () => {
  /* Swarm wave 7 (2026-12-22): hold a city >=500ms stationary
     (<8px) to pin an ice bead (6s window, keyboard P), TOP-K
     footer replaced by compare candidates, second distinct tap
     splits the panel into two columns of shared fields only.
     Naive drags/clicks must never complete a compare; no new
     chrome or hint copy may grow around the verb. */
  it("hold threshold, movement-cancel, life, second-distinct-tap guard", () => {
    const map = read("app/experimental/MapPage.tsx");
    const ok =
      map.includes("const PIN_HOLD_MS = 500;") &&
      map.includes("const PIN_MOVE_PX = 8;") &&
      map.includes("const PIN_LIFE_MS = 6000;") &&
      map.includes("}, PIN_HOLD_MS);") &&
      map.includes(
        "Math.hypot(e.clientX - hold.x, e.clientY - hold.y) >= PIN_MOVE_PX") &&
      /* wave 125 supersede (#278): tick form, engagement deferral */
      map.includes("pinTimer.current = window.setTimeout(tick, PIN_LIFE_MS);") &&
      map.includes("if (!pinned || id === pinned) return false;") &&
      map.includes("if (pinnedRef.current === n.id) { clearPin(); return; }") &&
      map.includes("if (pinnedRef.current && completeCompare(n.id)) return;") &&
      map.includes("if (pinnedRef.current && completeCompare(tid)) return;") &&
      map.includes('e.key === "p" || e.key === "P"') &&
      map.includes('if (e.key === "Escape" && pinnedRef.current)') &&
      map.includes("if (!wasDrag && !suppressPillClick.current &&");
    if (!ok)
      violation(
        "pin hold/movement/life thresholds drifted, movement-cancel dropped, or compare no longer requires a second distinct tap",
        "keep PIN_HOLD_MS 500 / PIN_MOVE_PX 8 movement-cancel / PIN_LIFE_MS 6000, completeCompare distinct-tap guard, pill+chip compare intercepts, P to pin, Escape unpins first in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
  it("footer replaced not duplicated, shared-fields-only rows, no new chrome", () => {
    const map = read("app/experimental/MapPage.tsx");
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      (map.match(/className="pchips"/g) ?? []).length === 1 &&
      map.includes('className={`pfoot${pinnedId ? " pfoot-compare" : ""}`}') &&
      /* wave 51 supersede: guard also fences answering chips */
      map.includes("if (!from || chipFlying.current || pinnedRef.current ||") &&
      map.includes("quoteAnswering()) return false;") &&
      map.includes(".filter((r): r is [string, string] => !!r[0] && !!r[1])") &&
      map.includes('className="pin-bead" aria-hidden="true"') &&
      css.includes(".map-panel .pcmp-row.diff>span{color:var(--loud-hi)}") &&
      css.includes(".map-panel .pcmp-row.same>span{color:#cbeafb}") &&
      !/>\s*(Compare|Pin|Hold to|Press and hold)\s*</.test(map);
    if (!ok)
      violation(
        "compare footer duplicated, prune unfenced while pinned, invented/missing-field rows, or new compare chrome/copy added",
        "keep one .pchips footer switched by pfoot-compare, prune fenced while pinned, compareRows both-fields filter, aria-hidden bead, azure diff / ice same rows, no visible compare/pin button or hint copy",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("sinter the powder, dwell-fused discs, pool deleted", () => {
  /* Swarm wave 8 (2026-12-22): sustained attention fuses dither
     grains under a city into a solid disc; naive drags/taps must
     never fuse, the ferrofluid pool/droplets stay deleted, and
     no chrome/copy may grow around the material change. */
  it("dwell/hold gates, panel-closed initiation, drag/reduced fences", () => {
    const map = read("app/experimental/MapPage.tsx");
    const ok =
      map.includes("const SINTER_DWELL_MS = 600, SINTER_HOLD_MS = 250, SINTER_RAMP_MS = 1150;") &&
      /* #322 supersedes: SINTER_RADIUS deleted w145 (dead disc
         radius; pole sigma brackets it), cap/relax unchanged */
      map.includes("const SINTER_MAX = 4, SINTER_RELAX_MS = 180000;") &&
      !map.includes("SINTER_RADIUS") &&
      map.includes("if (!reduced.current) { const hold = holdRef.current;") &&
      map.includes("src = hold.id; heatAt = hold.since + SINTER_HOLD_MS;") &&
      map.includes("hoverRef.current && !selectedRef.current && !menuOpenRef.current && pointers.current.size === 0") &&
      map.includes("heatAt = predict.current.since + SINTER_DWELL_MS;") &&
      map.includes("sn.active && sn.discs.has(sn.active)") &&
      map.includes("if (sinter.current.busy) busy = true;");
    if (!ok)
      violation(
        "sinter dwell gate lowered, panel-open initiation, or drag/reduced fence dropped",
        "keep SINTER_DWELL_MS 600 / HOLD 250 / RAMP 1150, hover initiation panel+menu-closed with no pointers, PIN-hold initiation, continuation only for a disc already heating, reduced fence in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
  it("pool/droplets + dot grain cells deleted, cap + relax, no copy", () => {
    const map = read("app/experimental/MapPage.tsx");
    const render = map.slice(map.indexOf('className={`map-view'));
    const ok =
      !map.includes("poolR") &&
      !map.includes("satellite droplets beading") &&
      map.includes("if (sn.discs.size > SINTER_MAX)") &&
      map.includes("oldest.relaxMs = Math.min(oldest.relaxMs, now - oldest.lastHeat + 4000);") &&
      /* 2026-12-26 (#206): grain-boundary dot cells deleted with
         the dot body; heating state + relax remain, fluid is the
         surface now */
      !map.includes("const cosEdge = Math.cos(") && /* #322: disc draw stays deleted */
      map.includes("const eff = disc.heat * (age < 15000 ? 1 :") &&
      map.includes("if (eff < 0.02 && id !== src) { sn.discs.delete(id); continue; }") &&
      !/sinter|fused disc|powder/i.test(render);
    if (!ok)
      violation(
        "ferrofluid pool/droplets restored, disc cap/relax dropped, grain boundaries smoothed, or sinter copy added",
        "keep poolR/satellite droplets and dot grain cells deleted (#206), SINTER_MAX cap with oldest relaxing first, eff decay deleting spent discs, no sinter/powder copy in the rendered hero",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("backchannel, energy only from a person, drip deleted", () => {
  /* Swarm wave 9 (2026-12-22): ELASTIC's fake re-energizing
     lerp deleted for sign-preserving floors; ocean double-tap
     (or B) boosts the human body, model yields. Naive drags/
     single taps/city taps/panel-open taps must never boost,
     and no copy may grow around the verb. */
  it("drip deleted, floors/boost constants, brightness tracks momentum", () => {
    const map = read("app/experimental/MapPage.tsx");
    const ok =
      !map.includes("* 0.0002") &&
      map.includes("const TURN_HUMAN_FLOOR = 0.12, TURN_MODEL_FLOOR = 0.55;") &&
      map.includes("const BACK_BOOST = 0.18, BACK_YIELD = 0.96;") &&
      map.includes("function backchannelBoost(h: TurnBody, m: TurnBody)") &&
      map.includes("Math.abs(h.vel) + BACK_BOOST * TURN_HUMAN_HOME") &&
      map.includes("turnFloor(h, TURN_HUMAN_HOME, TURN_HUMAN_FLOOR);") &&
      map.includes("turnFloor(m, TURN_MODEL_HOME, TURN_MODEL_FLOOR);") &&
      map.includes("0.45 + 0.55 * clamp(Math.abs(bodies[0].vel) / TURN_HUMAN_HOME, 0, 1)");
    if (!ok)
      violation(
        "re-energizing drip restored, floors/boost drifted, or human brightness decoupled from momentum",
        "keep no * 0.0002 toward-home term, TURN floors 0.12/0.55, BACK_BOOST 0.18 / BACK_YIELD 0.96 capped at home, brightness 0.45+0.55*velocity ratio in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
  it("ocean fence, panel/pin disarm, keyboard, no copy, pan-y kept", () => {
    const map = read("app/experimental/MapPage.tsx");
    const css = stripComments(read("app/experimental/experimental.css"));
    const render = map.slice(map.indexOf('className={`map-view'));
    const ok =
      map.includes("const BACK_TAP_MS = 250, BACK_TAP_PX = 10, BACK_GAP_MS = 320;") &&
      map.includes("const BACK_NEAR_PX = 48, BACK_CITY_PX = 24, BACK_RATE_MS = 900;") &&
      map.includes("e.timeStamp - press.downAt < BACK_TAP_MS") &&
      map.includes("!selectedRef.current && !pinnedRef.current &&") &&
      map.includes("e.clientX > r.left - BACK_CITY_PX") &&
      map.includes('e.key === "b" || e.key === "B"') &&
      css.includes(".map-view{position:absolute;inset:0;overflow:hidden;cursor:grab;touch-action:pan-y;z-index:1}") &&
      !/backchannel|encourage|mm-hmm/i.test(render);
    if (!ok)
      violation(
        "backchannel fence/disarm dropped, keyboard path lost, scroll touch-action changed, or verb copy added",
        "keep BACK_TAP 250ms/10px, GAP 320ms, NEAR 48px, CITY fence 24px, RATE 900ms, panel/pin/compare/menu disarm, B key hero-gated, .map-view touch-action:pan-y (#33), no backchannel/encourage copy in the rendered hero",
        "app/experimental/MapPage.tsx",
      );
  });
});


describe("fluid canvas under 2D canvas, drag stretch only (was dither tide)", () => {
  /* Superseded 2026-12-26 (#206): square dither cells + tide
     shear deleted with the dot body. Replacement invariants:
     fluid canvas renders under the 2D canvas with dataset.fluid
     readout, drag velocity stretches the shader body, reduced
     motion pins a static frame. No wake/halo/copy. */
  it("fluid canvas first, dataset.fluid, no dot cells", () => {
    const map = mapSrc();
    const fluidAt = map.indexOf('className="fluid-canvas"');
    const globeAt = map.indexOf('className="globe-canvas"');
    const ok =
      exists("app/experimental/Ferrofluid.ts") &&
      map.includes('import { createFerrofluid, type Ferrofluid } from "./Ferrofluid";') &&
      fluidAt > 0 && globeAt > fluidAt &&
      /* wave 90 (#207): creation carries the onState callback and
         fluidOk is gated on !fluidLost — superseded in place */
      map.includes("fluidRef.current = createFerrofluid(fluidCanvasRef.current, (ok) => {") &&
      map.includes('canvas.dataset.fluid = fluidRef.current ? "webgl" : "fallback";') &&
      map.includes("const fluidOk = !!fluidRef.current && !fluidLost.current;") &&
      !map.includes("tideCap") && !map.includes("tideStill") &&
      noDotBody(map);
    if (!ok)
      violation(
        "fluid canvas missing/reordered over the 2D canvas, dataset.fluid gone, or dither cells restored",
        "keep Ferrofluid.ts imported, .fluid-canvas before .globe-canvas, createFerrofluid + dataset.fluid webgl/fallback in MapPage.tsx; no tide/dot body (#206)",
        "app/experimental/MapPage.tsx + Ferrofluid.ts",
      );
  });
  it("drag stretch in shader, reduced static, no wake/halo/copy", () => {
    const map = mapSrc();
    const fluid = fluidSrc();
    const render = map.slice(map.indexOf('className={`map-view'));
    const ok =
      fluid.includes("uniform vec2 uStretch;") &&
      fluid.includes("p = sd * along * aw * n + perp * pw * n;") /* #251 supersedes: incompressible warp, coefficients retained */ &&
      map.includes("stretchX: clamp(vel.current.yaw * 14, -0.5, 0.5) * stretchK,") &&
      map.includes("stretchY: clamp(-vel.current.pitch * 14, -0.5, 0.5) * stretchK,") &&
      map.includes("const stretchK = reduced.current ? 0 : 1;") &&
      map.includes("time: reduced.current ? 7.3 : now / 1000,") &&
      map.includes("magStr: fStr,") &&
      !/dither tide|tide shear|ferrofluid world/i.test(render);
    if (!ok)
      violation(
        "drag stretch lost, reduced-motion fluid started moving, or fluid copy added to hero",
        "keep uStretch anisotropic warp (0.35 along / 0.18 perp), stretch from vel clamped +-0.5 and zeroed under reduced motion, static time 7.3 reduced, no fluid/tide copy in rendered hero (#206)",
        "app/experimental/Ferrofluid.ts + MapPage.tsx",
      );
  });
});
describe("query the planet, sampled opens never train", () => {
  /* Swarm wave 11 (2026-12-22): hold still on open ocean
     (450ms, <8px, >64px from every front pill, panel/menu/pin/
     compare closed) arms QUERY — rotation locks, drag aims,
     arcs carry sqrt(p/maxP), release inside samples the real
     softmax (base = aggregated incoming CORRECT weight clamped
     [-0.9, 1.2], declared spatial prior -2.3*d/R, temp 0.85;
     prototype tier/now/plate weights banned), release outside
     1.05R discards. Sampled opens never train; prune set clears
     on commit; Q/arrows/Esc keyboard; busy-loop term so the
     fuse/flash cannot idle-stop. SHAKE deleted same commit. */
  it("constants, base formula, fences, sampled path, prune-clear, busy term", () => {
    const map = read("app/experimental/MapPage.tsx");
    const render = map.slice(map.indexOf('className={`map-view'));
    const sampledPath = map.slice(
      map.indexOf("if (deepLinkOpen.current || sampled)"),
      map.indexOf("} else {", map.indexOf("if (deepLinkOpen.current || sampled)"))); /* #190 supersede */
    const ok =
      map.includes("const QUERY_ARM_MS = 450, QUERY_STILL_PX = 8, QUERY_PILL_FENCE_PX = 64;") &&
      map.includes("const QUERY_DISCARD_R = 1.05, QUERY_AIM_CLAMP_R = 0.98;") &&
      map.includes("const QUERY_K_DIST = 2.3, QUERY_TEMP = 0.85;") &&
      map.includes("const QUERY_FLASH_MS = 300, QUERY_FLASH_REDUCED_MS = 60;") &&
      map.includes("const QUERY_TOUCH_LIFT_PX = 56;") &&
      map.includes("const QUERY_BASE_MIN = -0.9, QUERY_BASE_MAX = 1.2;") &&
      !map.includes("shakeFeed") && !map.includes("ShakeState") &&
      !map.includes("SHAKE_") && !map.includes("sampleEntry") &&
      map.includes(".filter((k) => k.endsWith(`>${id}`))") /* wave 132 supersede (#292): queryBase reads decayed weightOf, not raw */ &&
      map.includes(".reduce((a, k) => a + weightOf(learn, k), 0),") &&
      map.includes("QUERY_BASE_MIN, QUERY_BASE_MAX);") &&
      map.includes("(c.base - QUERY_K_DIST * Math.hypot(c.x - qx, c.y - qy) / R) /") &&
      map.includes("(QUERY_TEMP * (1 + temp))") && /* wave 75 supersede */
      !/tier === 1 \? 0\.85|WEIGHTS/.test(map) &&
      map.includes("Math.hypot(pr.left + pr.width / 2 - e.clientX,") &&
      map.includes("pr.top + pr.height / 2 - e.clientY) > QUERY_PILL_FENCE_PX;") &&
      map.includes("y - QUERY_TOUCH_LIFT_PX") &&
      map.includes("rawDist > R * QUERY_DISCARD_R && qDist >= R * 0.97") &&
      map.includes("learn.current.prev = learn.current.last;") && /* #190 supersede: sampled sets prev+last, trains nothing */
      !sampledPath.includes("learnStep") &&
      /* wave 122 supersede (#273): sampled/deep-linked arrivals
         count as visited (exposure), still train nothing */
      sampledPath.includes("visitStep(learn.current, id,") /* wave 133 supersede (#294): visitStep materialises ageing */ &&
      map.includes("prunedRef.current = new Set();\n      setPruned(new Set());\n      pruneAnim.current = null;\n      select(pick, true, 0, undefined, true);") &&
      map.includes("select(pick, true, 0, undefined, true);") &&
      map.includes("prune-clear inheritance: the sampled commit reopens the") &&
      map.includes('if (query.current.phase !== "idle") busy = true;') &&
      map.includes('e.key === "q" || e.key === "Q"') &&
      map.includes("const QUERY_ARROW_PX = 26;") &&
      !/query the planet|hold to query|audio|AudioContext/i.test(render) &&
      /* wave 39 supersedes blanket audio ban: exactly one
         AudioContext, lazily inside the PLUCK release gesture */
      (map.match(/new AudioContext/g) || []).length === 1 &&
      map.includes("pluckAudio.current ??= new AudioContext();");
    if (!ok)
      violation(
        "QUERY constants/base/fences drifted, SHAKE or tier weights restored, sampled open trains, prune-clear or busy term dropped, or query copy/audio added",
        "keep QUERY_ARM_MS 450 / STILL 8 / PILL_FENCE 64 / DISCARD 1.05R / CLAMP 0.98R / K 2.3 / TEMP 0.85 / FLASH 300+60 / LIFT 56, base = aggregated incoming clamped [-0.9, 1.2] with no tier term, sampled select path learn.last only (no learnStep), prune-clear before sampled select, busy-loop query term, no audio/query copy in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("procedural noise field + fluid hash lattice, deterministic", () => {
  /* Reel 24 #1 (2026-12-22): sine-fbm landAt replaced by true
     value-noise fbm (hash lattice on the sphere, 4 octaves,
     precomputed per dot) so coastlines lose sine periodicity;
     ocean micro-noise breaks halftone regularity at descent zoom.
     Fences: same seed = same planet, land fraction above the
     0.52 coast threshold in [0.3, 0.55] (home hemisphere never
     empties, never floods), noise modulates alpha/radius only,
     no per-frame field sampling, colophon plate = same planet. */
  it("seed/octaves/gain pinned, sine fbm gone, fraction + determinism hold", () => {
    const map = read("app/experimental/MapPage.tsx");
    const exp = read("app/experimental/Experimental.tsx");
    const fluid = fluidSrc();
    const pins =
      map.includes("const NOISE_SEED = 24, NOISE_OCTAVES = 4;") &&
      map.includes("Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263)") &&
      map.includes("clamp((noiseFbm(x, y, z) - 0.5) * 3.4 + 0.33, 0, 1)") &&
      map.includes("valueNoise(x * 13.7, y * 13.7, z * 13.7, NOISE_SEED + 777)") &&
      !map.includes("a *= 1 + oceanF * (d.micro - 0.5) * 0.55;") && /* alpha shimmer deleted by #8 caustics (#129) */
      /* 2026-12-26 (#206): micro radius + ocean currents deleted
         with the dot body; surface noise is the shader hash
         lattice now */
      !map.includes("CURRENT_LAND[`${lat}:${lon}`]") &&
      fluid.includes("vec2 hash2(vec2 p){") &&
      fluid.includes("return fract(sin(p) * 43758.5453);") &&
      fluid.includes("float hash1(vec2 p)") &&
      noDotBody(stripComments(map)) &&
      !map.includes("Math.sin(x * 3.1 + y * 1.7)") &&
      !exp.includes("Math.sin(x * 3.1 + y * 1.7)") &&
      exp.includes("24 + o * 101") &&
      exp.includes("(sum / norm - 0.5) * 3.4 + 0.33");
    /* recompute the field from the pinned constants: determinism
       (two passes identical) + land fraction over the same 5400
       fibonacci dots the page precomputes */
    const hash = (ix: number, iy: number, iz: number, seed: number) => {
      let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263)
        ^ Math.imul(iz, 1274126177) ^ Math.imul(seed, 1442695041);
      h = Math.imul(h ^ (h >>> 13), 1103515245);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    const vnoise = (x: number, y: number, z: number, seed: number) => {
      const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
      const ax = x - ix, ay = y - iy, az = z - iz;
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
    const landAt = (x: number, y: number, z: number) => {
      let amp = 0.5, freq = 1.9, sum = 0, norm = 0;
      for (let o = 0; o < 4; o++) {
        sum += amp * vnoise(x * freq, y * freq, z * freq, 24 + o * 101);
        norm += amp; amp *= 0.5; freq *= 2.03;
      }
      return Math.min(1, Math.max(0, (sum / norm - 0.5) * 3.4 + 0.33));
    };
    const field = () => {
      const N = 5400, ga = Math.PI * (3 - Math.sqrt(5)), out: number[] = [];
      for (let i = 0; i < N; i++) {
        const y = 1 - (i / (N - 1)) * 2;
        const r = Math.sqrt(Math.max(0, 1 - y * y)), t = ga * i;
        out.push(landAt(Math.cos(t) * r, y, Math.sin(t) * r));
      }
      return out;
    };
    const a = field(), b = field();
    const frac = a.filter((v) => v > 0.52).length / a.length;
    const deterministic = a.every((v, i) => v === b[i]);
    const inRange = a.every((v) => v >= 0 && v <= 1);
    if (!(pins && deterministic && inRange && frac >= 0.3 && frac <= 0.55))
      violation(
        `noise field drifted (pins=${pins}, deterministic=${deterministic}, land fraction=${frac.toFixed(3)})`,
        "keep NOISE_SEED 24 / 4 octaves / base freq 1.9 / gain 3.4 / bias 0.33 value-noise fbm in MapPage.tsx + identical colophon field in Experimental.tsx, shader hash2/hash1 lattice in Ferrofluid.ts, no currents/dot body/sine-fbm, land fraction in [0.3, 0.55] (#206)",
        "app/experimental/MapPage.tsx",
      );
  });
});


describe("normal-mapped fluid relief, height-gradient normals (reel 24 #2)", () => {
  /* Superseded 2026-12-26 (#206): per-dot terrain normals deleted
     with the dot body. Relief is the shader heightfield gradient:
     finite-difference normals over dome+cones, one light. */
  it("gradient normals pinned, tilt two-signed, unit by construction", () => {
    const fluid = fluidSrc();
    const ok =
      fluid.includes("float e = 0.010;") &&
      fluid.includes("float hx = height(px + vec2(e, 0.0), t, tx);") &&
      fluid.includes("float hy = height(px + vec2(0.0, e), t, ty);") &&
      fluid.includes("vec2 grad = vec2((hx - h) / e, (hy - h) / e);") /* wave 116 supersede: grad vector + stretch Jacobian (#261) */ &&
      fluid.includes("vec3 n = normalize(vec3(-grad * 0.16, 1.0));") &&
      fluid.includes("float dome = r < 1.0 ? sqrt(max(0.0, 1.0 - r * r)) * 0.9") &&
      fluid.includes("float dif = max(dot(n, L), 0.0);") &&
      noDotBody(mapSrc());
    /* numeric: gradient sign flips normal tilt both ways */
    const tilt = (dh: number) => -(dh / 0.01) * 0.16;
    const numeric = tilt(0.01) < 0 && tilt(-0.01) > 0 &&
      Math.abs(tilt(0.01) + tilt(-0.01)) < 1e-12;
    if (!(ok && numeric))
      violation(
        "fluid normals flattened or dot terrain relief restored",
        "keep height-gradient normals e=0.010, tilt factor 0.16, dome sqrt(1-r^2)*0.9, dif=max(dot(n,L),0) in Ferrofluid.ts; no dot body in MapPage.tsx (#206)",
        "app/experimental/Ferrofluid.ts",
      );
  });
});

describe("roughness split, sharp glint + soft sheen (reel 24 #3)", () => {
  /* Superseded 2026-12-26 (#206): per-dot roughness/glint deleted
     with the dot body. The split is now two specular lobes on the
     fluid: sharp ice glint (340) + broad azure sheen (90). */
  it("spec exponents 340/90, gains and env band pinned", () => {
    const fluid = fluidSrc();
    const ok =
      fluid.includes("float spec = pow(max(dot(n, normalize(L + V)), 0.0), 340.0) * 2.2;") &&
      /* SE sun + spec2 deleted, superseded in place by #298 (wave 134 ONE SUN) */
      !fluid.includes("spec2") && !/\bL2\b/.test(fluid) &&
      fluid.includes("vec3 L = normalize(vec3(-0.451, 0.621, 0.641));") &&
      fluid.includes("float envBand = smoothstep(-0.6, 0.9, Rr.y);") &&
      noDotBody(mapSrc());
    /* numeric: sharp lobe falls far faster off-axis than sheen */
    const sharp = Math.pow(0.98, 340), sheen = Math.pow(0.98, 90);
    const numeric = sharp < sheen / 50 && Math.pow(1, 340) === 1;
    if (!(ok && numeric))
      violation(
        "fluid glint broadened into sheen, or dot roughness map restored",
        "keep spec pow340 x2.2, one sun L(-0.451,0.621,0.641)=LIGHT_DIR, no SE sun/spec2, envBand smoothstep(-0.6,0.9) in Ferrofluid.ts (#206, superseded #298)",
        "app/experimental/Ferrofluid.ts",
      );
  });
});

describe("ambient occlusion, fluid valleys sink (reel 24 #4)", () => {
  /* Superseded 2026-12-26 (#206): per-dot AO deleted with the dot
     body. Occlusion is valley AO on the heightfield: low height
     darkens, crests stay open, coverage cuts outside the body.
     Wave 138 (#307) supersedes the AO argument/range pins:
     AO reads height above the dome film, not raw h (radius
     fiction); coverage pins survive verbatim. */
  it("valley AO factor + coverage cut pinned, crests open", () => {
    const fluid = fluidSrc();
    const ok =
      fluid.includes("col *= 0.38 + 0.62 * smoothstep(-0.10, 0.20, h - domeM);") &&
      fluid.includes("float cov = smoothstep(-0.02, 0.03, h);") &&
      fluid.includes("if (cov <= 0.001){ o = vec4(0.0); return; }") &&
      noDotBody(mapSrc());
    const sstep = (a: number, b: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const ao = (hd: number) => 0.38 + 0.62 * sstep(-0.10, 0.20, hd);
    const numeric = Math.abs(ao(-0.10) - 0.38) < 1e-9 &&
      Math.abs(ao(0.20) - 1) < 1e-9 && ao(0) > ao(-0.10) && ao(0.20) > ao(0);
    if (!(ok && numeric))
      violation(
        "fluid valley AO flattened, or dot AO restored",
        "keep col *= 0.38+0.62*smoothstep(-0.10,0.20,h-domeM) valley AO + coverage cut in Ferrofluid.ts; no dot body (#206, superseded #307)",
        "app/experimental/Ferrofluid.ts",
      );
  });
});

describe("soft directional light, one sun + cast shadows (reel 24 #5)", () => {
  /* Superseded 2026-12-26 (#206): per-dot penumbra deleted with
     the dot body. One sun remains: shader L for the fluid,
     SUN_SHADOW for 2D cast shadows, dive dimming on the body. */
  it("one light direction, diffuse clamp, dim + cast shadow pinned", () => {
    const fluid = fluidSrc();
    const map = mapSrc();
    const ok =
      fluid.includes("vec3 L = normalize(vec3(-0.451, 0.621, 0.641));") && /* superseded in place by #298 (wave 134) */
      fluid.includes("float dif = max(dot(n, L), 0.0);") &&
      fluid.includes("col *= 1.0 - uDim * 0.45;") &&
      map.includes("const SUN_SHADOW = (() => {") &&
      map.includes("bubble(3.1 * Math.cos(shA), 3.1 * Math.sin(shA));") && /* superseded in place by #315 (wave 141): counter-rotated packet shadow */
      !map.includes("ctx.shadowBlur") &&
      noDotBody(map);
    const len = Math.hypot(-0.451, 0.621, 0.641);
    const numeric = Math.abs(len - 1) < 0.001 && Math.abs(0.621 / 0.451 - 1.3769) < 0.001;
    if (!(ok && numeric))
      violation(
        "second sun / shadowBlur crept in, or dot penumbra restored",
        "keep shader L=LIGHT_DIR(-0.451,0.621,0.641), dif clamp, uDim x0.45 body dim in Ferrofluid.ts, SUN_SHADOW cast shadows + no shadowBlur in MapPage.tsx (#206, superseded #298)",
        "app/experimental/Ferrofluid.ts + MapPage.tsx",
      );
  });
});

describe("tip glow past the terminator, no painted gradient (reel 24 #6)", () => {
  /* Superseded 2026-12-26 (#206): per-dot SSS band + painted
     terminator gradient deleted with the dot body. Light through
     the material is now cone-tip glow gated by specular, plus
     the azure env streak — computed, never painted. */
  it("tip glow + env streak pinned, terminator gradient absent", () => {
    const fluid = fluidSrc();
    const map = mapSrc();
    const ok =
      fluid.includes("col += vec3(0.55, 0.75, 1.0) * tip * (spec * 0.9 + 0.10 * dif / 0.641);") && /* superseded in place by #298 (wave 134) */
      fluid.includes("env += vec3(0.45, 0.65, 0.85) * pow(max(Rr.y, 0.0), 10.0) * 0.55;") &&
      fluid.includes("tip = max(tip, smoothstep(0.5, 0.95, cone));") &&
      !map.includes("term.addColorStop") &&
      !map.includes("limbShade") &&
      noDotBody(map);
    /* numeric: tip glow is spec-gated, floor stays faint */
    const glow = (tip: number, spec: number, dif: number) => tip * (spec * 0.9 + 0.10 * dif / 0.641);
    const numeric = Math.abs(glow(1, 0, 0.641) - 0.1) < 1e-12 && glow(1, 0, 0) === 0 &&
      glow(1, 1, 0.641) > glow(1, 0, 0.641) * 9 && glow(0, 1, 1) === 0;
    if (!(ok && numeric))
      violation(
        "painted terminator/limb gradient restored, or tip glow ungated",
        "keep tip glow vec3(0.55,0.75,1.0)*tip*(spec*0.9+0.10*dif/0.641) sun-gated floor + ice env streak in Ferrofluid.ts; no term/limbShade gradients or dot body in MapPage.tsx (#206, superseded #298)",
        "app/experimental/Ferrofluid.ts + MapPage.tsx",
      );
  });
});

describe("fresnel rim light, computed grazing reflection (reel 24 #9)", () => {
  /* Superseded 2026-12-26 (#206): per-dot fresnel deleted with
     the dot body; the shader term is the same law — grazing
     pow3, azure rim, env scaled by fresnel, no painted arc. */
  it("schlick pow3 rim, env coupling, painted arc absent", () => {
    const fluid = fluidSrc();
    const map = mapSrc();
    const ok =
      fluid.includes("float fres = pow(1.0 - max(dot(n, V), 0.0), 3.0);") &&
      fluid.includes("vec3 col = base + env * (0.55 + 1.15 * fres)") &&
      fluid.includes("col += vec3(0.20, 0.38, 0.80) * fres * 0.5;") &&
      !map.includes("Math.PI * 0.95, Math.PI * 1.65") &&
      noDotBody(map);
    const fres = (ndv: number) => Math.pow(1 - Math.max(ndv, 0), 3);
    const numeric = fres(1) === 0 && fres(0) === 1 && fres(0.5) === 0.125;
    if (!(ok && numeric))
      violation(
        "fresnel rim flattened/painted, or dot fresnel restored",
        "keep fres=pow(1-max(dot(n,V),0),3), env*(0.55+1.15*fres), azure rim x0.5 in Ferrofluid.ts; no painted arc/dot body in MapPage.tsx (#206)",
        "app/experimental/Ferrofluid.ts",
      );
  });
});

describe("env reflection, fluid mirrors the sky (reel 24 #7)", () => {
  /* Superseded 2026-12-26 (#206): per-dot planar reflection
     deleted with the dot body. Reflection is the shader env
     sample off reflect(-V,n): midnight below, azure band, ice
     streak — the only colour a black fluid shows. */
  it("reflect-vector env sample pinned, pool absent", () => {
    const fluid = fluidSrc();
    const map = mapSrc();
    const ok =
      fluid.includes("vec3 Rr = reflect(-V, n);") &&
      fluid.includes("float envBand = smoothstep(-0.6, 0.9, Rr.y);") &&
      fluid.includes("env += vec3(0.11, 0.42, 0.78)") &&
      fluid.includes("* pow(max(dot(Rr, normalize(vec3(-0.451, 0.621, 0.641))), 0.0), 14.0) * 0.8;") && /* env sun superseded in place by #298 (wave 134) */
      !map.includes("spec.addColorStop") &&
      !map.includes("poolR") &&
      noDotBody(map);
    if (!ok)
      violation(
        "env reflection dropped to flat fill, or dot reflection/pool restored",
        "keep Rr=reflect(-V,n), envBand smoothstep(-0.6,0.9,Rr.y), azure env lobe pow14 x0.8 in Ferrofluid.ts; no spec pool/dot body in MapPage.tsx (#206)",
        "app/experimental/Ferrofluid.ts",
      );
  });
});

describe("evidence arcs over the fluid, shallows deleted (reel 24 #8)", () => {
  /* Superseded 2026-12-26 (#206): caustic dot bed deleted with
     the dot body. The evidence itself stays drawn: 8 arcs over
     the fluid, width/alpha by shared vocabulary, severed by
     ERASE. Derived arc set recomputed from data. */
  it("8 evidence arcs derived, drawn over fluid, caustic bed gone", async () => {
    const map = mapSrc();
    const { EVIDENCE_ARCS, ARC_MIN_SHARED } =
      await import("../../app/experimental/data");
    const degrees = new Map<string, number>();
    for (const a of EVIDENCE_ARCS) {
      degrees.set(a.a, (degrees.get(a.a) ?? 0) + 1);
      degrees.set(a.b, (degrees.get(a.b) ?? 0) + 1);
    }
    const ok =
      ARC_MIN_SHARED === 3 && EVIDENCE_ARCS.length === 8 &&
      degrees.get("algoverse") === 3 &&
      !degrees.has("trustd") && !degrees.has("retention") &&
      !degrees.has("discord") &&
      map.includes("for (const arc of ARCS) {") &&
      map.includes("lit ? 0.65 : (0.18 + 0.045 * (arc.shared - 3)) * arcDim,") &&
      map.includes("? 1 - eraseCharge : 1);") &&
      !map.includes("const caust = CAUSTIC_ALPHA") &&
      noDotBody(map);
    if (!ok)
      violation(
        `evidence arcs drifted or caustic dot bed restored (arcs=${EVIDENCE_ARCS.length} min=${ARC_MIN_SHARED})`,
        "keep 8 EVIDENCE_ARCS at ARC_MIN_SHARED 3 (algoverse 3, trustd/retention/discord island-free), arc alpha 0.18+0.045*(shared-3), ERASE sever 1-eraseCharge in MapPage.tsx; no caustic draw/dot body (#206)",
        "app/experimental/MapPage.tsx + data.ts",
      );
  });
});

describe("body dimming + env haze, fog deleted (reel 24 #10)", () => {
  /* Superseded 2026-12-26 (#206): per-dot airmass fog + limb
     shade deleted with the dot body. Atmosphere is now dive
     dimming (uDim) over the env gradient; centre stays clear
     because the fluid material, not a fog layer, carries it. */
  it("uDim extinction + env gradient pinned, fog/limbShade absent", () => {
    const fluid = fluidSrc();
    const map = mapSrc();
    const ok =
      fluid.includes("uniform float uDim;") &&
      fluid.includes("col *= 1.0 - uDim * 0.45;") &&
      map.includes("dim: dive * 0.5,") &&
      fluid.includes("vec3 env = mix(vec3(0.004, 0.005, 0.012), vec3(0.035, 0.065, 0.13), envBand);") &&
      !map.includes("const airmass =") &&
      !map.includes("limbShade") &&
      noDotBody(map);
    const dim = (d: number) => 1 - d * 0.45;
    const numeric = dim(0) === 1 && Math.abs(dim(0.5) - 0.775) < 1e-9 &&
      dim(1) > 0.5;
    if (!(ok && numeric))
      violation(
        "fog/limbShade restored, or dive dimming dropped from the fluid",
        "keep uDim col*=1-uDim*0.45 with dim=dive*0.5, env gradient in Ferrofluid.ts/MapPage.tsx; no airmass fog, limbShade or dot body (#206)",
        "app/experimental/Ferrofluid.ts + MapPage.tsx",
      );
  });
});
describe("emissive bloom, registry composite", () => {
  /* Reel 24 #11 (2026-12-23): no HDR buffer, so true emitters
     register into a 1/4-res buffer composited additively in two
     octaves; painted pulse/beacon halo discs deleted. Emitters
     only — limb dots never register (fresnel/reflection/caustics
     already brighten the limb), back-side bodies never register. */
  it("emitters bloom, halo fakes stay deleted, limb unregistered", () => {
    const map = read("app/experimental/MapPage.tsx");
    const emitSites = (map.match(/emit\(/g) || []).length;
    const pins =
      map.includes("const BLOOM_ALPHA = 0.5;") &&
      map.includes('ctx.globalCompositeOperation = "lighter";') &&
      map.includes("ctx.globalAlpha = BLOOM_ALPHA * 0.6;") &&
      map.includes("Math.round(w / 4)") &&
      map.includes("Math.round(w / 8)") &&
      map.includes("if (front) emit(px2, py2") &&
      /* wave 137 #305 supersedes: beacon glow rides the lean */
      map.includes("if (front) emit(sx + 13.4 * Math.sin(rot) * sc, sy - 13.4 * Math.cos(rot) * sc") &&
      map.includes("emit(cx + pr.x * R, cy - pr.y * R, 16") &&
      map.includes("emit(tx, ty, 15") &&
      map.includes("emit(axx, ayy - ah, 15") &&
      !map.includes("0.18 * blink * alpha") &&
      !map.includes("cy - pr.y * R, 7.5") &&
      map.indexOf("bloom composite (reel 24 #11)") >
        map.indexOf("QUERY THE PLANET (wave 11)");
    /* peak added fraction at an emitter core: first octave
       BLOOM_ALPHA * max emitter a (pulse 0.8) + second octave
       BLOOM_ALPHA*0.6 * quarter-res average (<=0.35 of core) */
    const peak = 0.5 * 0.8 + 0.5 * 0.6 * 0.35;
    if (!(pins && emitSites >= 6 && peak <= 0.55))
      violation(
        `bloom drifted (pins=${pins}, emitSites=${emitSites}, peak=${peak.toFixed(3)})`,
        "keep BLOOM_ALPHA 0.5, emissive registry (front packets/satellite, pulse heads, beacons, focus), 1/4+1/8 'lighter' octaves after QUERY, pulse/beacon halo discs absent in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});


describe("ACES tone mapping, fitted shoulder in shader (reel 24 #12)", () => {
  /* Superseded 2026-12-26 (#206): per-dot ACES LUT application
     deleted with the dot body; the fitted curve now rolls off
     the fluid shader output with the same coefficients. */
  it("ACES coefficients pinned, toe/mids/shoulder recompute", () => {
    const fluid = fluidSrc();
    const ok =
      fluid.includes("col = col * (2.51 * col + 0.03) / (col * (2.43 * col + 0.59) + 0.14);") &&
      fluid.includes("o = vec4(col * cov + grain * cov, cov);") /* #211 supersedes: premultiplied output + grain */ &&
      noDotBody(mapSrc());
    const aces = (x: number) =>
      x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14);
    const numeric =
      aces(0) === 0 && Math.abs(aces(0.05) - 0.044) < 0.01 &&
      Math.abs(aces(0.5) - 0.616) < 0.01 &&
      aces(2) > 0.85 && aces(2) < 1 && aces(10) < 1.05 &&
      aces(0.2) < aces(0.5) && aces(0.5) < aces(2);
    if (!(ok && numeric))
      violation(
        `ACES shoulder drifted (toe=${aces(0.1).toFixed(3)} mid=${aces(0.5).toFixed(3)} hi=${aces(2).toFixed(3)})`,
        "keep col*(2.51col+0.03)/(col*(2.43col+0.59)+0.14) as the last colour step before premultiplied output (#211) in Ferrofluid.ts; no dot-body ACES (#206)",
        "app/experimental/Ferrofluid.ts",
      );
  });
});
describe("THE EDIT, panel as a draft the visitor judges", () => {
  /* Swarm wave 24 (2026-12-23): SkillOptimizer's propose/judge
     loop as the panel itself. Failure modes: a fabricated or
     non-substring `from` (strike renders nowhere / wrong text),
     plain==dense (taste learns nothing), proposal during
     descent/compare, a second footer, judgement not teaching. */
  it("10 honest pairs, one footer, judgement teaches taste", async () => {
    const map = read("app/experimental/MapPage.tsx");
    const css = read("app/experimental/experimental.css");
    const { NODES } = await import("../../app/experimental/data");
    const edited = NODES.filter((n) => n.edit);
    const pairsOk = edited.length >= 8 && edited.every((n) => {
      const e = n.edit!;
      return n.body[e.bullet]?.includes(e.from) &&
        e.plain !== e.dense && e.plain !== e.from && e.dense !== e.from &&
        !/[<>]/.test(e.from + e.plain + e.dense);
    });
    const pins =
      map.includes("const EDIT_DELAY_MS = 900;") &&
      map.includes("const EDIT_TASTE_STEP = 0.34;") &&
      map.includes('className="edit-from"') &&
      map.includes('className="edit-to edit-frosted"') &&
      map.includes("<FrostEdit from={editLive.from}") &&
      !map.includes("pchip-edit") &&
      (map.match(/className="pchips"/g) ?? []).length === 1 &&
      map.includes("editedRef.current.has(n.id)") &&
      css.includes(".map-panel .edit-from{") &&
      css.includes(".map-panel .frost-edit{position:relative;flex:1 1 100%");
    /* taste: accept plain -> next leans plain; keep plain -> dense */
    const step = (t: number, lean: string, use: boolean) =>
      Math.min(1, Math.max(-1,
        t + (lean === "dense" ? 1 : -1) * (use ? 1 : -1) * 0.34));
    const learns = step(0, "plain", true) < -0.05 &&
      step(0, "plain", false) > 0.05 &&
      step(0, "dense", true) > 0.05 && step(0, "dense", false) < -0.05;
    if (!(pairsOk && pins && learns))
      violation(
        `THE EDIT drifted (edited=${edited.length}, pairsOk=${pairsOk}, pins=${pins}, learns=${learns})`,
        "keep >=8 nodes with edit.from an exact body substring, plain!=dense, EDIT_DELAY_MS 900, EDIT_TASTE_STEP 0.34, strike/ins render, frost judgement inside the one .pchips footer (wave 57 superseded chips), beacon tick in MapPage.tsx/data.ts",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE MODEL NEVER SLEEPS, cities keep local time", () => {
  /* Swarm wave 33 (2026-12-23): window flicker + beacon blink
     ran on seeded clocks blind to the planet. Failure modes:
     human windows burning at midnight, model windows going
     dark, beacon blinking off-terminator, flicker creeping
     back, invented per-entry voice proportions. */
  it("ice extinguishes into night, azure burns through, beacon peaks at terminator", () => {
    const map = read("app/experimental/MapPage.tsx");
    const pins =
      map.includes("const MODEL_OCC = 0.85;") &&
      map.includes("const SOLAR_DAWN_LO = -0.55, SOLAR_DAWN_HI = -0.05;") &&
      map.includes("const SOLAR_NOON_LO = 0.75, SOLAR_NOON_HI = 1.0, SOLAR_NOON_DIP = 0.35;") &&
      map.includes("const SOLAR_BEACON_W = 0.18;") &&
      map.includes("const occH = humanOcc(solar) * life * polGain(pol.human);") /* wave 38 life x wave 40 Malus */ &&
      map.includes("const occM = MODEL_OCC * (0.35 + 0.65 * life) * polGain(pol.model);") &&
      map.includes("const beacon = beaconI(solar) * life;") &&
      (map.match(/windowVoice\(hsh, t\.seed/g) ?? []).length === 2 &&
      map.includes("rgba(107,167,255,") &&
      (map.match(/0\.75 \* beacon \* alpha/g) ?? []).length === 2 &&
      !map.includes("0.0024 + t.seed") &&
      !map.includes("planFlick") &&
      !/const flick =/.test(map);
    const clamp = (v: number, lo: number, hi: number) =>
      Math.min(hi, Math.max(lo, v));
    const sstep = (a: number, b: number, x: number) => {
      const t = clamp((x - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    };
    const humanOcc = (s: number) =>
      sstep(-0.55, -0.05, s) * (1 - 0.35 * sstep(0.75, 1.0, s));
    const beaconI = (s: number) => Math.exp(-((s / 0.18) ** 2));
    /* occupancy shape: night 0, morning full, noon dipped */
    const shape =
      humanOcc(-1) === 0 && humanOcc(-0.55) === 0 &&
      Math.abs(humanOcc(-0.05) - 1) < 1e-9 &&
      Math.abs(humanOcc(0.5) - 1) < 1e-9 &&
      Math.abs(humanOcc(1) - 0.65) < 1e-9 &&
      beaconI(0) === 1 && beaconI(0.5) < 0.001 && beaconI(-0.5) < 0.001 &&
      beaconI(0.18) > 0.36 && beaconI(0.18) < 0.38;
    /* voice cells over a deterministic hash grid: day mixed,
       night azure-only, model count solar-invariant */
    const voice = (hsh: number, seed: number, r: number, c: number,
      occH: number, occM: number) => {
      const v = (hsh * 7.31 + seed * 0.137 + r * 0.6180339887
        + c * 0.3819660113) % 1;
      return v < 0.5 ? (hsh < occH ? 1 : 0) : (hsh < occM ? 2 : 0);
    };
    const count = (solar: number) => {
      let human = 0, model = 0;
      for (let i = 0; i < 2000; i++) {
        const hsh = ((i * 2654435761) % 10000) / 10000;
        const v = voice(hsh, (i % 97) * 1.03, i % 7, i % 3,
          humanOcc(solar), 0.85);
        if (v === 1) human++; else if (v === 2) model++;
      }
      return { human, model };
    };
    const day = count(0.4), night = count(-0.9), noon = count(1);
    const cells =
      day.human > 300 && day.model > 300 &&
      night.human === 0 && night.model === day.model &&
      noon.human < day.human && noon.model === day.model;
    if (!(pins && shape && cells))
      violation(
        `local-time windows drifted (pins=${pins}, shape=${shape}, cells=${cells}, day=${day.human}/${day.model}, night=${night.human}/${night.model}, noon=${noon.human}/${noon.model})`,
        "keep MODEL_OCC 0.85, dawn smoothstep -0.55..-0.05, noon dip 0.35 over 0.75..1.0, beacon gaussian SOLAR_BEACON_W 0.18 registering in bloom, windowVoice at plan+elevation, no window flicker / city beacon blink timer in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("GRAVITY CAPTURE, cities bend the flick", () => {
  /* Swarm wave 34 (2026-12-23): uniform inertia decay meant a
     flick's landing owed nothing to what it passed. Failure
     modes: torque acting on slow releases / pointer-down /
     reduced motion, every flick capturing (hard flicks must
     slingshot past), capture creeping forever or fighting the
     idle auto-rotation, invented mass counts. */
  it("slow identical, medium captures, hard slingshots, settles finite", async () => {
    const map = read("app/experimental/MapPage.tsx");
    const pins =
      map.includes("const GRAV_G = 0.004;") &&
      map.includes("const GRAV_SIGMA = 0.42;") &&
      map.includes("const GRAV_THIN = 0.06;") &&
      map.includes("const GRAV_MIN_VEL = 0.0025;") &&
      map.includes("const GRAV_ESCAPE_VEL = 0.013;") &&
      map.includes("const GRAV_Z_MIN = 0.15;") &&
      map.includes("const GRAV_MAX_FRAMES = 150;") &&
      read("app/experimental/data.ts").includes("(n.tier === 1 ? 3 : 1) + 0.5 * n.tags.length + 0.5 * n.body.length +") /* #248 supersedes: CITY_MASS defined in data.ts */ &&
      map.includes("torque -= GRAV_G * CITY_MASS[n.id] * pr.x * g;") &&
      map.includes("decay = 0.88 + GRAV_THIN * well;") &&
      map.includes('grav.current.mode === "capture" ||') &&
      map.includes("pointers.current.size > 0 || reduced.current ||");
    const { NODES } = await import("../../app/experimental/data");
    const raw = NODES.map((n) =>
      (n.tier === 1 ? 3 : 1) + 0.5 * n.tags.length + 0.5 * n.body.length +
      0.25 * (n.authors ? n.authors.split(",").length : 0));
    const max = Math.max(...raw);
    const mu = Object.fromEntries(NODES.map((n, i) => [n.id, raw[i] / max]));
    const D2R = Math.PI / 180;
    const vec = (lat: number, lon: number) => ({
      x: Math.cos(lat * D2R) * Math.sin(lon * D2R),
      y: Math.sin(lat * D2R),
      z: Math.cos(lat * D2R) * Math.cos(lon * D2R),
    });
    /* the shipped integrator, frame for frame: release-speed
       classification, restoring torque, flyby approach-only,
       well-thinned decay, 150-frame cap, settle disarm */
    const run = (offsetDeg: number, v0: number, gravOn = true) => {
      const city = NODES.find((n) => n.id === "grokset")!;
      let yaw = -city.lon * D2R + offsetDeg * D2R, v = v0;
      const pitch = 0.26;
      let mode = !gravOn || Math.abs(v0) <= 0.0025 ? "off"
        : Math.abs(v0) <= 0.013 ? "capture" : "flyby";
      let settle = -1, armed = 0, crossings = 0, peakV = Math.abs(v0);
      let prevSign = Math.sign(offsetDeg) || 1, extremum = 0;
      for (let f = 0; f < 600; f++) {
        let torque = 0, well = 0;
        if (mode === "capture" || mode === "flyby") {
          for (const n of NODES) {
            const vv = vec(n.lat, n.lon);
            const x1 = vv.x * Math.cos(yaw) + vv.z * Math.sin(yaw);
            const z1 = -vv.x * Math.sin(yaw) + vv.z * Math.cos(yaw);
            const z2 = vv.y * Math.sin(pitch) + z1 * Math.cos(pitch);
            if (z2 <= 0.15) continue;
            const dth = Math.acos(Math.min(1, Math.max(-1, z2)));
            const g = Math.exp(-(dth * dth) / (2 * 0.42 * 0.42));
            torque -= 0.004 * mu[n.id] * x1 * g;
            well = Math.max(well, mu[n.id] * g);
          }
        }
        if ((mode === "capture" || mode === "flyby") &&
            (armed >= 150 || (Math.abs(v) < 0.0004 && Math.abs(torque) < 0.00015)))
          mode = "spent";
        if (mode === "spent" && Math.abs(v) <= 0.0025) mode = "off";
        if (Math.abs(v) > 0.00004 || mode === "capture" || mode === "flyby") {
          if (mode === "capture" || mode === "flyby") {
            if (mode === "capture" || Math.sign(torque) === Math.sign(v)) v += torque;
            armed++;
          }
          yaw += v;
          v *= (mode === "capture" || mode === "flyby") ? 0.88 + 0.06 * well : 0.88;
          peakV = Math.max(peakV, Math.abs(v));
          extremum = Math.max(extremum, (yaw - (-city.lon * D2R)) / D2R);
        } else { settle = f; break; }
        const off = (yaw - (-city.lon * D2R)) / D2R;
        const s = Math.sign(off);
        if (s !== 0 && s !== prevSign) { crossings++; prevSign = s; }
      }
      return {
        final: (yaw - (-city.lon * D2R)) / D2R,
        settle, armed, crossings, peakV, extremum,
      };
    };
    const massOk = mu.grokset === 1 && mu.skillopt > 0.9 &&
      mu.contact < 0.4 && Math.max(...Object.values(mu)) === 1;
    const slow = run(-20, 0.002), slowBase = run(-20, 0.002, false);
    const slowOk = slow.final === slowBase.final &&
      slow.settle === slowBase.settle && slow.armed === 0;
    const med = run(-25, 0.008);
    const medOk = Math.abs(med.final) < 8 && med.extremum > 3 &&
      med.crossings === 1 && med.settle > 0 && med.settle < 156 &&
      med.peakV > 0.008;
    const hard = run(-25, 0.022), hardBase = run(-25, 0.022, false);
    const hardOk = hard.final > 8 && hard.crossings === 1 &&
      hardBase.final < -8 && hard.settle > 0 && hard.settle <= 156;
    if (!(pins && massOk && slowOk && medOk && hardOk))
      violation(
        `gravity capture drifted (pins=${pins}, mass=${massOk}, slow=${slowOk} ${slow.final.toFixed(2)}, med=${medOk} final=${med.final.toFixed(2)} ext=${med.extremum.toFixed(2)} settle=${med.settle}, hard=${hardOk} final=${hard.final.toFixed(2)} settle=${hard.settle})`,
        "keep GRAV_G 0.004 / SIGMA 0.42 / THIN 0.06 / MIN_VEL 0.0025 / ESCAPE_VEL 0.013 / Z_MIN 0.15 / MAX_FRAMES 150, content-mass formula, restoring torque sign, flyby approach-only, pointer/reduced gates in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("HAPAX, tags are a frequency register not chips", () => {
  /* Swarm wave 35 (2026-12-23): 48 tags, almost every term a hapax,
     yet identical pill chips implied a shared taxonomy that does
     not exist. Failure modes: chip border/face/capsule creeping
     back on either surface, frequency hardcoded instead of derived
     from NODES, the scale flattening (HAPAX_STEP 0), plate tags
     dimming below the .96 plate-text floor (#83). */
  it("derived counts, monotonic scale, no chip box on either surface", async () => {
    const data = read("app/experimental/data.ts");
    const hapax = data.slice(
      data.indexOf("export const HAPAX_BASE"),
      data.indexOf("/* Meaningful cross-links"),
    );
    const pins =
      data.includes("export const HAPAX_BASE = 11.5;") &&
      data.includes("export const HAPAX_STEP = 0.18;") &&
      hapax.includes("t.trim().toLowerCase()") &&
      hapax.includes("for (const n of NODES)") &&
      /* derived, never hardcoded: no tag name in the logic */
      !/"Python"|"LLM [Ee]valuation"|"\.NET"/.test(hapax);
    const surfaces = ["app/experimental/MapPage.tsx", "app/experimental/Experimental.tsx"]
      .every((f) => {
        const src = read(f);
        return src.includes("tagreg") && src.includes("tagRegister(t)") &&
          src.includes("tagClass(r.count)") &&
          /* 2026-12-26 deslop (#206): printed tag counts deleted;
             frequency reads through size/weight/colour only */
          !src.includes("<sup>×{r.count}</sup>") &&
          src.includes("style={{ fontSize: r.fontSize }}") &&
          !src.includes("<span key={t}>{t}</span>");
      });
    const css = stripComments(read("app/experimental/experimental.css"));
    const chipBox = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      /* #239: margin-rail apparatus rule (hairline + space-2) is
         not a chip box; every other tag rule stays box-free */
      .filter((m) => /\.tagreg|\.ptags|\.idx-tags/.test(m[1]) &&
        !m[1].includes(".idx-entry:not(.plate) .idx-tags"))
      .some((m) =>
        /border\s*:\s*(?!0\b|none)/.test(m[2]) ||
        /border-radius/.test(m[2]) ||
        /background\s*:\s*(?!none)/.test(m[2]) ||
        /padding/.test(m[2]));
    const steps =
      css.includes('.tagreg .tag + .tag::before{content:"·"') &&
      css.includes(".tagreg .tag-x2{color:var(--body);font-weight:550}") &&
      css.includes(".tagreg .tag-x3{color:#cbeafb;font-weight:650}") &&
      css.includes(".tagreg .tag-x4{color:var(--loud-hi);font-weight:750}") &&
      css.includes(".idx-entry.plate .tagreg .tag{color:rgba(238,248,255,.96)}") &&
      css.includes(".idx-entry.plate .tagreg .tag-rep{color:#ffffff}");
    const { NODES, tagRegister, HAPAX_BASE, HAPAX_STEP } =
      await import("../../app/experimental/data");
    /* independent recount, case-insensitive */
    const freq = new Map<string, number>();
    for (const n of NODES)
      for (const t of n.tags) {
        const k = t.trim().toLowerCase();
        freq.set(k, (freq.get(k) ?? 0) + 1);
      }
    const counts = [...freq.values()];
    const repeated = [...new Set(counts.filter((c) => c > 1))].sort();
    const corpus =
      NODES.reduce((a, n) => a + n.tags.length, 0) === 48 &&
      counts.filter((c) => c === 1).length >= 35 &&
      JSON.stringify(repeated) === JSON.stringify([2, 3, 4]);
    /* every rendered tag agrees with the recount; size strictly
       grows with count, hapax at base (wave 125 supersede #279:
       area steps by HAPAX_STEP, x4/base is sqrt(1.54)=1.241) */
    const sizeByCount = new Map<number, number>();
    let agree = true;
    for (const n of NODES)
      for (const t of n.tags) {
        const r = tagRegister(t);
        if (r.count !== freq.get(t.trim().toLowerCase())) agree = false;
        sizeByCount.set(r.count, r.fontSize);
      }
    const sizes = [1, 2, 3, 4].map((c) => sizeByCount.get(c) ?? NaN);
    const scale =
      HAPAX_STEP > 0 &&
      sizes[0] === HAPAX_BASE &&
      sizes.every((s, i) => i === 0 || s > sizes[i - 1]) &&
      Math.abs((sizes[3] / sizes[0]) ** 2 - (1 + HAPAX_STEP * 3)) < 1e-9;
    if (!(pins && surfaces && !chipBox && steps && corpus && agree && scale))
      violation(
        `hapax register drifted (pins=${pins}, surfaces=${surfaces}, chipBox=${chipBox}, steps=${steps}, corpus=${corpus}, agree=${agree}, scale=${scale} sizes=${sizes.join("/")})`,
        "keep HAPAX_BASE 11.5 / HAPAX_STEP 0.18 with case-insensitive frequency derived from NODES in data.ts (no hardcoded tag names), tagRegister/tagClass + fontSize scale on panel ptags and Index idx-tags with NO printed sup counts (#206), middot register with x2 body / x3 ice / x4 loud-hi steps and .96 plate floor in experimental.css, and no border/background/radius/padding on any tagreg/ptags/idx-tags rule",
        "app/experimental/data.ts + MapPage.tsx + Experimental.tsx + experimental.css",
      );
  });
});

describe("MARGIN MAP, saturation is classification margin", () => {
  /* Swarm wave 36 (2026-12-23): every dot belongs to its nearest
     city (spherical Voronoi) and drains to slate where the two
     nearest cities tie. Failure modes: desat flattening to 0
     (boundaries vanish), slate drifting purple (r > g), the
     press window eating BACKCHANNEL taps or QUERY holds, owner
     computed per frame instead of precomputed. */
  it("voronoi owners, margin spread, press window fences", async () => {
    const src = read("app/experimental/MapPage.tsx");
    const pins =
      src.includes("const MARGIN_SCALE = 0.18;") &&
      src.includes("const MARGIN_DESAT = 0.85;") &&
      src.includes("const MARGIN_SLATE = [96, 112, 140];") &&
      src.includes("const MARGIN_PRESS_MIN_MS = 250;") &&
      src.includes("const MARGIN_PRESS_MAX_MS = 700;") &&
      src.includes("pressMs >= MARGIN_PRESS_MIN_MS && pressMs < MARGIN_PRESS_MAX_MS") &&
      src.includes("!selectedRef.current && !pinnedRef.current") &&
      src.includes("owner, margin, iso, isoRim, isle, isleOwner });") && /* #147/#158/#188 supersede: isostasy+island+sea-owner fields ride the same precompute */
      /* 2026-12-26 (#206): territory desat dot draw deleted with
         the dot body; margin press + owner lookup remain live */
      !src.includes("desat * 0.1") &&
      src.includes("const marginOwnerAt = useCallback((vx: number, vy: number) => {") &&
      noDotBody(stripComments(src)) &&
      !/margin|territory|classif/i.test(
        src.slice(src.indexOf("return ("), src.indexOf("return (") + 4000));
    const { NODES } = await import("../../app/experimental/data");
    const D2R = Math.PI / 180;
    const vecs = NODES.map((n) => ({
      x: Math.cos(n.lat * D2R) * Math.sin(n.lon * D2R),
      y: Math.sin(n.lat * D2R),
      z: Math.cos(n.lat * D2R) * Math.cos(n.lon * D2R),
    }));
    const owners = new Array(NODES.length).fill(0);
    let boundary = 0, confident = 0, marginSum = 0;
    const N = 5400, ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const x = Math.cos(ga * i) * r, z = Math.sin(ga * i) * r;
      let owner = 0, top1 = -2, top2 = -2;
      vecs.forEach((c, ni) => {
        const cos = x * c.x + y * c.y + z * c.z;
        if (cos > top1) { top2 = top1; top1 = cos; owner = ni; }
        else if (cos > top2) top2 = cos;
      });
      owners[owner]++;
      const margin = Math.min(1, Math.max(0, (top1 - top2) / 0.18));
      marginSum += margin;
      if (margin < 0.05) boundary++;
      if (margin > 0.9) confident++;
    }
    const spread =
      owners.every((c) => c > 50) &&
      boundary > 100 && confident > 100 &&
      marginSum / N > 0.15 && marginSum / N < 0.85;
    if (!(pins && spread))
      violation(
        `margin map drifted (pins=${pins}, spread=${spread} owners=${owners.join("/")} boundary=${boundary} confident=${confident} mean=${(marginSum / N).toFixed(3)})`,
        "keep MARGIN_SCALE 0.18 / MARGIN_DESAT 0.85 / slate [96,112,140] (g>r) / press window 250-700ms past BACKCHANNEL (QUERY-armed release wins) with panel/pin/compare/menu fences, owner+margin precomputed, marginOwnerAt lookup live, no desat dot draw/dot body in MapPage.tsx (#206)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("ELIDE THE COMMON GROUND, grounded cities go quiet", () => {
  /* Swarm wave 37 (2026-12-23): every city re-introduced itself
     at full volume forever. Opening grounds it for the session:
     pill sheds kind meta, Index entry collapses to title+dates
     (hover/focus/print repair), revisit descent + panel kicker
     elide. Contact never elides. Failure modes: elision on
     first mention, Contact grounding, print losing prose. */
  it("grounding, elided surfaces, contact + print fences", () => {
    const src = read("app/experimental/MapPage.tsx");
    const css = read("app/experimental/experimental.css");
    const pins =
      src.includes("const ELIDE_DESCENT_MS = 380;") &&
      src.includes('const ELIDE_NEVER = "contact";') &&
      src.includes("const revisit = groundedRef.current.has(id);") &&
      src.includes("if (id !== ELIDE_NEVER) {") /* wave 95: revisit refreshes its window slot (#218) */ &&
      src.includes("revisit ? ELIDE_DESCENT_MS : phone ? 980 : 1020") &&
      src.includes("@media screen{#idx-${id} h3{opacity:.85}") &&
      src.includes(":not(:hover):not(:focus-within) .idx-main>p") &&
      src.includes('grounded.has(n.id) ? " grounded"') &&
      src.includes('panelElided ? " elided"') &&
      css.includes(".globe-node.grounded .gn-meta{display:none}") &&
      css.includes(".map-panel .pk.elided .pk-when{display:none}");
    if (!pins)
      violation(
        `elide drifted (pins=${pins})`,
        "keep ELIDE_DESCENT_MS 380 / ELIDE_NEVER contact / revisit-before-grounding / pill meta + Index prose + pk-when elision with hover/focus/print repair in MapPage.tsx + experimental.css",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("POPULATION, cities keep calendar time", () => {
  /* Swarm wave 38 (2026-12-23): all 14 cities stood full-height
     forever as if concurrent. 75s loop Sep24->Dec26 (68s fwd +
     7s rewind); life from real spans: foundation 0.35, grow to
     1 across span, ruin 0.62 after end; papers/contact/skills
     run to present; reduced motion frozen at present; labels
     date-invariant. Failure: invented dates, jump-cut reset,
     contact ruining, model windows fully out in ruins. */
  it("calendar loop, span-derived life, present fences", () => {
    const src = read("app/experimental/MapPage.tsx");
    const data = read("app/experimental/data.ts");
    const pins =
      !src.includes("POP_CYCLE_MS") && /* #139 pin superseded by #157: auto loop deleted */
      src.includes("const POP_T0 = 2024.58, POP_T1 = AUTHORED_PRESENT;") && /* #215 */
      src.includes("const POP_FOUND = 0.35, POP_RUIN = 0.62;") &&
      src.includes("const life = popLife(spanOf(n, presentRef.current), crank.current.year);") && /* #215 */
      src.includes("const occH = humanOcc(solar) * life * polGain(pol.human);") &&
      src.includes("const occM = MODEL_OCC * (0.35 + 0.65 * life) * polGain(pol.model);") &&
      src.includes("* (0.45 + 0.55 * life) * eraseSink(n.id, eraseId, eraseCharge);") /* #139 pin superseded by #142 erase sink */ &&
      data.includes('span: [2024.58, 2026.99]') &&
      (data.match(/span: \[/g) || []).length === 15;
    /* recompute: concurrency peak + life endpoints from spans */
    const spans = [...data.matchAll(/span: \[(\d+\.\d+), (\d+\.\d+)\]/g)]
      .map((m) => [parseFloat(m[1]), parseFloat(m[2])] as const);
    let peak = 0;
    for (let y = 2024.58; y <= 2026.99; y += 0.01)
      peak = Math.max(peak, spans.filter(([a, b]) => y >= a && y <= b).length);
    const sstep = (a: number, b: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const life = (span: readonly [number, number], year: number) =>
      year < span[0] ? 0.35
      : year <= span[1] ? 0.35 + 0.65 * sstep(span[0], Math.min(span[1], span[0] + 0.6), year)
      : 1 - 0.38 * sstep(span[1], span[1] + 0.5, year);
    const trustd = spans.find(([a]) => a === 2024.75)!;
    const ok = pins && spans.length === 14 && peak >= 6 && peak <= 10 &&
      life(trustd, 2024.6) === 0.35 && life(trustd, 2025.17) > 0.95 &&
      Math.abs(life(trustd, 2026.5) - 0.62) < 0.001 &&
      spans.every(([, b]) => b <= 2026.99);
    if (!ok)
      violation(
        `population drifted (pins=${pins} spans=${spans.length} peak=${peak})`,
        "keep POP_FOUND 0.35/POP_RUIN 0.62, span-derived life scaling height+occupancy+beacon from the crank cursor, 14 real spans in data.ts (wave 58: auto loop deleted)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("PLUCK THE CITY, cities are strings tuned to mass", () => {
  /* Swarm wave 39 (2026-12-23): radial drag on a pill stretches a
     dither string, release past fire+dwell snaps with one tone
     pitched by CITY_MASS. Failure: tangential spin engaging,
     flick firing, invented pitch, mute chrome. */
  it("radial fence, dwell fence, mass pitch", () => {
    const src = read("app/experimental/MapPage.tsx");
    const pins =
      src.includes("const PLUCK_ENGAGE_PX = 28;") &&
      src.includes("const PLUCK_FIRE_PX = 56;") &&
      src.includes("const PLUCK_RADIAL_RATIO = 1.6;") &&
      src.includes("const PLUCK_DWELL_MS = 180;") &&
      src.includes("PLUCK_BASE_HZ * Math.pow(2, CITY_MASS[id] ?? 0.5)") &&
      src.includes("radial >= PLUCK_RADIAL_RATIO * tang") &&
      src.includes("pk.stretch >= PLUCK_FIRE_PX") &&
      src.includes("performance.now() - pk.engagedAt >= PLUCK_DWELL_MS") &&
      src.includes('e.key !== "ArrowUp"');
    /* recompute pitch ordering: heaviest mass rings highest */
    const hz = (m: number, st: number) =>
      196 * Math.pow(2, m) * Math.sqrt(1 + st / 56);
    const ok = pins && hz(1, 56) > hz(0.31, 56) &&
      Math.abs(hz(1, 0) - 392) < 0.01 && hz(0.5, 112) > hz(0.5, 0);
    if (!ok)
      violation(
        `pluck drifted (pins=${pins})`,
        "keep PLUCK_ENGAGE_PX 28 / FIRE 56 / RADIAL_RATIO 1.6 / DWELL 180, pitch from CITY_MASS, ArrowUp keyboard pluck in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("CROSSED POLARIZERS, yaw is the analyzer", () => {
  /* Swarm wave 40 (2026-12-24): voices orthogonally polarized,
     Malus cos^2/sin^2 on yaw, home frame both half. Failure:
     home hero drifting, extinction floor gone, dot pulse back. */
  it("Malus antiphase, home balanced, floor held, pulse deleted", () => {
    const src = read("app/experimental/MapPage.tsx");
    const pins =
      src.includes("const POL_FLOOR = 0.12;") &&
      src.includes("const POL_HOME_YAW = 0.74;") &&
      src.includes("const HOME = { yaw: 0.74,") &&
      src.includes("Math.cos(yaw - POL_HOME_YAW + Math.PI / 4)") &&
      src.includes("polGain(pol.human)") &&
      src.includes("polGain(pol.model)") &&
      !src.includes("now / 340");
    const T = (yaw: number) => {
      const c = Math.cos(yaw - 0.74 + Math.PI / 4);
      return { human: c * c, model: 1 - c * c };
    };
    const gain = (t: number) => Math.min(1, 0.12 + 2 * 0.88 * t);
    const home = T(0.74), extH = T(0.74 + Math.PI / 4),
      extM = T(0.74 - Math.PI / 4);
    const ok = pins &&
      Math.abs(home.human - 0.5) < 1e-9 &&
      Math.abs(gain(home.human) - 1) < 1e-9 &&
      extH.human < 1e-9 && extH.model > 1 - 1e-9 &&
      extM.model < 1e-9 && extM.human > 1 - 1e-9 &&
      gain(0) === 0.12 && gain(1) === 1 &&
      [0, 0.5, 1.3, 2.9].every((y) =>
        Math.abs(T(y).human + T(y).model - 1) < 1e-9);
    if (!ok)
      violation(
        `polarizers drifted (pins=${pins})`,
        "keep POL_FLOOR 0.12, POL_HOME_YAW == HOME.yaw 0.74, Malus cos^2/sin^2 antiphase on packets+ring+windows, steady dots (no now/340 pulse) in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("ERASE TO TEST IT, ablation shows dependents", () => {
  /* Swarm wave 41 (2026-12-24): long-hold past PIN ablates a
     city; dependents sink by their real relation prior.
     Failure: invented dependencies, erase firing on drags/taps,
     charge leaking after release, territory/arc sever lost. */
  it("inverse-relation dependents, hold fence, restore on release", () => {
    const src = read("app/experimental/MapPage.tsx");
    const pins =
      src.includes("const ERASE_HOLD_MS = 1400;") &&
      src.includes("const ERASE_SINK = 0.15;") &&
      src.includes("const ERASE_DEP_SINK = 0.45;") &&
      src.includes("const ERASE_TERRITORY = 0.82;") &&
      src.includes("inv[c.id].push({ id: n.id, prior: c.prior });") &&
      src.includes("const ERASE_DEP_CAP = 3;") &&
      src.includes("eraseSink(n.id, eraseId, eraseCharge)") &&
      /* 2026-12-26 (#206): dot-territory sink deleted with the
         dot body; arcs sever, cities sink, dataset.erase readout */
      !src.includes("d.owner === eraseOwner") &&
      src.includes("canvas.dataset.erase = er.id") &&
      src.includes("? 1 - eraseCharge : 1);") &&
      src.includes("arc.a === eraseId || arc.b === eraseId") &&
      src.includes('e.key === "ArrowDown"') &&
      src.includes("erase.current.target = 0;");
    /* sink math: retrieved prior deepest, erased sinks to .15,
       unrelated city untouched, charge 0 restores exactly;
       dependent counts recomputed in the wave-71 check */
    const sink = (depPrior: number | null, self: boolean, charge: number) =>
      self ? 1 - 0.85 * charge
      : depPrior === null ? 1 : 1 - 0.45 * depPrior * charge;
    const ok = pins &&
      Math.abs(sink(null, true, 1) - 0.15) < 1e-9 &&
      Math.abs(sink(1, false, 1) - 0.55) < 1e-9 &&
      sink(1, false, 1) < sink(0.6, false, 1) &&
      sink(0.6, false, 1) < sink(0.28, false, 1) &&
      sink(null, false, 1) === 1 &&
      sink(1, false, 0) === 1 && sink(null, true, 0) === 1;
    if (!ok)
      violation(
        `erase drifted (pins=${pins})`,
        "keep ERASE_HOLD_MS 1400 / SINK 0.15 / DEP_SINK 0.45 / TERRITORY 0.82, ERASE_DEP as inverse of relationCandidates capped ERASE_DEP_CAP 3, arcs sever 1-eraseCharge, cities sink via eraseSink, dataset.erase readout, ArrowDown keyboard erase, target=0 restore in MapPage.tsx; no dot-territory sink (#206)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("SAY IT AGAIN, repair initiation on the open city", () => {
  /* Swarm wave 42 (2026-12-24): re-activating the open city was
     a redundant re-descent; now it runs the repair grammar —
     open initiator, partial repeat, candidate understanding,
     resolve. Failure: repair leaking across select, candidate
     inventing wording, EDIT proposal judged by a repair click,
     an entry with no trouble source to isolate. */
  it("stage cycle, honest candidate, clears on select", async () => {
    const src = read("app/experimental/MapPage.tsx");
    const css = read("app/experimental/experimental.css");
    const { NODES } = await import("../../app/experimental/data");
    const pins =
      src.includes("const advanceRepair = useCallback((id: string) => {") /* #246 supersedes: hoisted above keyboard effect */ &&
      src.includes("if (selectedRef.current === n.id) { advanceRepair(n.id); return; }") &&
      src.includes("setRepair(null);") &&
      src.includes('className="repair-src"') &&
      src.includes('className="repair-cand"') &&
      src.includes("cur === ed.plain ? ed.from : ed.plain") &&
      css.includes(".panel-body.repair-2 .pb li:not(.repair-li)") &&
      css.includes("@keyframes repair-redo") &&
      css.includes(".panel-body.repair-2>*{animation:none}");
    /* every entry carries a trouble source: edit.from is an exact
       body substring and plain/dense/from are three distinct
       honest phrasings, so stages 2-3 never render nowhere */
    const allSourced = NODES.length === 14 && NODES.every((n) => {
      const e = n.edit;
      return !!e && n.body[e.bullet]?.includes(e.from) &&
        e.plain !== e.from && e.dense !== e.from && e.plain !== e.dense;
    });
    /* stage machine: null -> 1 -> 2 -> 3 -> null, other city
       restarts at 1; candidate is always the other phrasing */
    const next = (r: { id: string; stage: number } | null, id: string) =>
      !r || r.id !== id ? { id, stage: 1 }
      : r.stage < 3 ? { id, stage: r.stage + 1 } : null;
    let r: { id: string; stage: number } | null = null;
    const seq: number[] = [];
    for (let i = 0; i < 5; i++) { r = next(r, "grokset"); seq.push(r?.stage ?? 0); }
    const cand = (cur: string, from: string, plain: string) =>
      cur === plain ? from : plain;
    const ok = pins && allSourced &&
      seq.join(",") === "1,2,3,0,1" &&
      next({ id: "a", stage: 2 }, "b")?.stage === 1 &&
      cand("plain-x", "from-x", "plain-x") === "from-x" &&
      cand("from-x", "from-x", "plain-x") === "plain-x" &&
      cand("dense-x", "from-x", "plain-x") === "plain-x";
    if (!ok)
      violation(
        `repair drifted (pins=${pins}, allSourced=${allSourced}, seq=${seq})`,
        "keep advanceRepair stage cycle 1-2-3-resolve, setRepair(null) in select, candidate = other honest phrasing, all 14 entries with edit.from exact substring in MapPage.tsx/data.ts",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("INSERTION SEQUENCE, tied margin asks instead of guessing", () => {
  /* Wave 43: margin press on a Voronoi boundary opened the
     nearest city on a tie — silent wrong guess. Failure:
     threshold drift (asks everywhere / never), insertion leaking
     across select/drag/Escape, candidates limb-faded unclickable,
     idle rotation moving the question. */
  it("low margin suspends, resolution/lapse clear, candidates rise", () => {
    const src = read("app/experimental/MapPage.tsx");
    const css = read("app/experimental/experimental.css");
    const pins =
      src.includes("const INSERT_MARGIN = 0.12;") &&
      src.includes("marginHit.margin < INSERT_MARGIN") &&
      src.includes("setInsert([marginHit.first, marginHit.second])") &&
      src.includes("else if (marginHit) select(marginHit.first);") &&
      src.includes("setInsert(null); /* any selection resolves/lapses insertion */") &&
      src.includes('else if (e.key === "Escape" && insertionRef.current)') &&
      src.includes("if (wasDrag && insertionRef.current) setInsert(null);") &&
      src.includes("!insertionRef.current &&") &&
      src.includes("q.op = Math.max(q.op, 0.97)") &&
      css.includes(".globe-node.insertion{") &&
      css.includes(".globe-node.insertion-dim{");
    /* threshold is a tie band, not a second classifier: a press
       at margin 0 asks, at 0.5 opens, boundary exclusive */
    const asks = (m: number) => m < 0.12;
    const ok = pins && asks(0) && asks(0.119) && !asks(0.12) && !asks(0.5) && !asks(1);
    if (!ok)
      violation(
        `insertion drifted (pins=${pins})`,
        "keep INSERT_MARGIN 0.12 tie band, setInsert pair on low margin, select/drag/Escape clear, idle stills, candidate opacity floor in MapPage.tsx + experimental.css",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("FOOTING STACK, name shears by who is speaking", () => {
  /* Wave 44: backdrop name was one flat plane. Failure: shear
     at rest (hero/name-geometry drift), invented authorship
     ordinals, ghosts leaking into print/forced-colors, or
     footing labels/chrome growing on the calm hero. */
  it("registered at rest, author shear from real ordinal, ghosts fenced", () => {
    const src = read("app/experimental/MapPage.tsx");
    const css = read("app/experimental/experimental.css");
    const data = read("app/experimental/data.ts");
    const pins =
      src.includes("const FOOT_SHEAR = 16;") &&
      src.includes('n.zone === "research" ? "author" : n.zone === "work" ? "animator" : "principal"') &&
      src.includes('parts.findIndex((p) => p.includes("<b>"))') &&
      src.includes("FOOT_SHEAR * (0.45 + authorShare(footNode))") &&
      src.includes("opacity: foot && v !== foot ? (v === \"principal\" ? 0.5 : 0.34) : 0") &&
      src.includes('className={`foot-ghost foot-${v}`}') &&
      css.includes(".foot-ghost{position:absolute;inset:0") &&
      css.includes(".foot-ghost{display:none}") &&
      !src.includes("footing-label") && !css.includes(".foot-label");
    /* recompute shares from the real author lists in data.ts */
    const share = (id: string) => {
      const block = data.slice(data.indexOf(`id: "${id}"`));
      const m = block.match(/authors: "([^"]+)"/);
      if (!m) return -1;
      const parts = m[1].split(", ");
      return (parts.findIndex((p) => p.includes("<b>")) + 1) / parts.length;
    };
    const grok = share("grokset"), skill = share("skillopt");
    const shear = (s: number) => 16 * (0.45 + s);
    const ok = pins &&
      Math.abs(grok - 2 / 8) < 1e-9 && Math.abs(skill - 5 / 9) < 1e-9 &&
      shear(grok) > 8 && shear(skill) > shear(grok) && shear(skill) <= 16 * 1.45;
    if (!ok)
      violation(
        `footing drifted (pins=${pins}, grok=${grok}, skill=${skill})`,
        "keep FOOT_SHEAR 16, zone footing map, authorShare parsed from authors, rest opacity 0, print/forced-colors ghost fence in MapPage.tsx + experimental.css",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("CAPILLARY BRIDGES, arcs are liquid not laser rules", () => {
  /* Wave 45: uniform-width arcs clipped dead at the limb.
     Failure: neck flattening back to a rule, invented spans,
     bead leaking onto dashed predictions or both-front arcs. */
  it("neck thins with true span, snap bead far-side only", () => {
    const src = read("app/experimental/MapPage.tsx");
    const pins =
      src.includes("const CAP_NECK = 0.32;") &&
      src.includes("const CAP_NECK_ALPHA = 0.45;") &&
      src.includes("clamp(1.18 - span / 2.2, CAP_NECK, 1)") &&
      src.includes("const neck = dashPhase === null ? capNeck(span) : 1;") &&
      src.includes("ctx.lineWidth = width * (0.55 + 0.75 * prof);") &&
      src.includes("if (snap && dashPhase === null)") &&
      src.includes("if (farZ < 0)") &&
      !src.includes("ctx.lineWidth = width;");
    const clamp = (v: number, a: number, b: number) =>
      Math.min(b, Math.max(a, v));
    const neck = (span: number) => clamp(1.18 - span / 2.2, 0.32, 1);
    /* real arc spans: shortest zone hop 65deg, longest 140deg */
    const short = neck(65 * Math.PI / 180);
    const long = neck(140 * Math.PI / 180);
    const prof = (n: number, t: number) =>
      n + (1 - n) * Math.pow(Math.abs(2 * t - 1), 1.5);
    const ok = pins && short > 0.6 && long === 0.32 &&
      prof(long, 0) === 1 && prof(long, 0.5) === 0.32 &&
      prof(short, 0.5) > prof(long, 0.5);
    if (!ok)
      violation(
        `capillary drifted (pins=${pins}, short=${short}, long=${long})`,
        "keep CAP_NECK 0.32 / CAP_NECK_ALPHA 0.45, span-derived neck, meniscus profile, far-side snap bead, dashed predictions exempt in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("ISOSTASY, the crust sags under its data", () => {
  /* Wave 46: CITY_MASS moved flicks and tuned strings but the
     surface under a 182K-conversation city was as flat as under
     a contact card. Failure: depth flattening to a uniform
     dimple, invented masses, rim leaking to basin centre, or
     polar wander creeping onto the name plane. */
  it("basin depth/radius scale with derived mass, rim at the edge only", () => {
    const src = read("app/experimental/MapPage.tsx");
    const pins =
      src.includes("const ISO_DEPTH = 0.42;") &&
      src.includes("const ISO_RIM = 0.3;") &&
      src.includes("const ISO_RADIUS = 0.17;") &&
      src.includes("mass * Math.exp(-Math.pow(ang / (ISO_RADIUS * Math.sqrt(mass)), 2))") &&
      src.includes("const mass = CITY_MASS[NODES[ni].id];") &&
      /* 2026-12-26 (#206): basin/rim dot draw deleted with the
         dot body; mass field precompute remains, fluid surface */
      !src.includes("a *= 1 - ISO_DEPTH * d.iso;") &&
      !src.includes("a *= 1 + ISO_RIM * d.isoRim * p.z;") &&
      noDotBody(stripComments(src)) &&
      !src.includes("polarWander");
    const basin = (m: number, ang: number) =>
      m * Math.exp(-Math.pow(ang / (0.17 * Math.sqrt(m)), 2));
    const rim = (m: number, ang: number) =>
      m * Math.exp(-Math.pow((ang - 0.17 * (0.85 + 0.55 * m)) / 0.035, 2));
    /* @GrokSet mass 1 vs Say hello 0.313 (wave 34 derivation) */
    const heavy = basin(1, 0), light = basin(0.313, 0);
    const heavyEdge = basin(1, 0.17), lightEdge = basin(0.313, 0.17);
    const ok = pins &&
      heavy === 1 && Math.abs(light - 0.313) < 1e-9 &&
      Math.abs(heavyEdge - Math.exp(-1)) < 1e-9 &&
      lightEdge < heavyEdge / 4 &&
      rim(1, 0.238) > 0.99 && rim(1, 0) < 0.001 &&
      rim(0.313, 0.17 * (0.85 + 0.55 * 0.313)) < 0.32;
    if (!ok)
      violation(
        `isostasy drifted (pins=${pins}, heavy=${heavy}, light=${light}, heavyEdge=${heavyEdge}, lightEdge=${lightEdge})`,
        "keep ISO_DEPTH 0.42 / ISO_RIM 0.3 / ISO_RADIUS 0.17, sqrt(mass) basin from CITY_MASS precomputed, rim ring at basin edge, no polar wander, no basin dot draw/dot body in MapPage.tsx (#206)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("NOLLI INVERSION, descent flips figure and ground", () => {
  /* Wave 47: towers were the substance at every zoom and the
     street grid the faintest ink, even descended into the city
     whose research is public conversation. Failure: inversion
     leaking to hero/bystanders, void without street light (just
     dimming), or windows dying with the faces. */
  it("selected city only, on the dive ramp, void towers + lit streets", () => {
    const src = read("app/experimental/MapPage.tsx");
    const pins =
      src.includes("const NOLLI_VOID = 0.78;") &&
      src.includes("const NOLLI_STREET = 2.6;") &&
      src.includes("const nolli = selectedRef.current === n.id ? dive : 0;") &&
      src.includes("const streetK = 1 + NOLLI_STREET * nolli;") &&
      src.includes("0.11 * streetK * fade") &&
      src.includes("0.2 * streetK * fade") &&
      src.includes("const voidK = 1 - NOLLI_VOID * nolli;") &&
      src.includes("(140 - rt * 56) * voidK");
    const voidAt = (dive: number) => 1 - 0.78 * dive;
    const streetAt = (dive: number) => 1 + 2.6 * dive;
    const ok = pins && voidAt(0) === 1 && streetAt(0) === 1 &&
      Math.abs(voidAt(1) - 0.22) < 1e-9 && Math.abs(streetAt(1) - 3.6) < 1e-9 &&
      0.2 * streetAt(1) > 0.7;
    if (!ok)
      violation(
        `nolli inversion drifted (pins=${pins})`,
        "keep NOLLI_VOID 0.78 / NOLLI_STREET 2.6, selected-only on dive ramp, tower rgb x voidK, street/lamp alpha x streetK in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("EIGHT LANES, eight at once in Jan 2026", () => {
  /* Wave 62: interval colouring of the 12 real spans (skills +
     contact excluded as non-events, education laned) must stay
     exactly 8 lanes with max concurrency 8 — wave-61's strata
     form silently made both numbers 7. Lane-mates never overlap
     (touching allowed); CONCURRENT is symmetric and honest. */
  it("8 lanes / 12 laned, lane count == sweep max concurrency == 8", async () => {
    const { NODES, LANE_EXCLUDED, LANES, LANE_OF, CONCURRENT,
      LANE_MAX_CONCURRENT, LANE_MAX_AT } =
      await import("../../app/experimental/data");
    const laned = NODES.filter((n) => !LANE_EXCLUDED.has(n.id));
    const byId = new Map(NODES.map((n) => [n.id, n]));
    const flat = LANES.flat();
    let sweep = 0;
    for (const n of laned)
      sweep = Math.max(sweep, laned.filter(
        (m) => m.span[0] <= n.span[0] && n.span[0] < m.span[1]).length);
    const noLaneOverlap = LANES.every((ids) =>
      ids.every((a, i) => ids.slice(i + 1).every((b) =>
        byId.get(a)!.span[1] <= byId.get(b)!.span[0] ||
        byId.get(b)!.span[1] <= byId.get(a)!.span[0])));
    const concOk = laned.every((a) => {
      const set = CONCURRENT.get(a.id)!;
      return set.has(a.id) && laned.every((b) => {
        const overlap = a.id === b.id ||
          (a.span[0] < b.span[1] && b.span[0] < a.span[1]);
        return set.has(b.id) === overlap &&
          CONCURRENT.get(b.id)!.has(a.id) === overlap;
      });
    });
    const ok = LANES.length === 8 && flat.length === 12 &&
      new Set(flat).size === 12 && LANE_OF.size === 12 &&
      LANE_EXCLUDED.has("skills") && LANE_EXCLUDED.has("contact") &&
      !LANE_EXCLUDED.has("education") && flat.includes("education") &&
      sweep === 8 && LANE_MAX_CONCURRENT === 8 &&
      LANES.length === sweep && LANE_MAX_AT === 2026 &&
      noLaneOverlap && concOk;
    if (!ok)
      violation(
        `eight-lanes derivation drifted (lanes=${LANES.length} laned=${flat.length} sweep=${sweep} max=${LANE_MAX_CONCURRENT} at=${LANE_MAX_AT} overlap=${noLaneOverlap} conc=${concOk})`,
        "keep LANE_EXCLUDED = skills+contact only (education laned), greedy interval colouring by span[0] ties by idx, touching allowed, CONCURRENT symmetric incl. self in data.ts",
        "app/experimental/data.ts",
      );
  });
  it("plate replaces permutation, anchors + :has dimming, colours g>r", async () => {
    const src = read("app/experimental/Experimental.tsx");
    const css = read("app/experimental/experimental.css");
    const { LANES } = await import("../../app/experimental/data");
    const anchorsOk = LANES.flat().length === 12 &&
      src.includes("id={`idx-${n.id}`}") &&
      src.includes("href={`#idx-${id}`}");
    const laneCss = css.split("\n").filter((l) => l.includes(".idx-lanes"));
    const coloursOk = laneCss.every((l) =>
      [...l.matchAll(/rgba?\((\d+),(\d+),(\d+)/g)]
        .every((m) => +m[2] > +m[1]));
    const pins =
      src.includes("function LanesPlate()") &&
      src.includes("<LanesPlate />") &&
      src.includes("data-conc=") &&
      src.includes(':has(a[data-id="${id}"]:hover)') &&
      src.includes(':has(a[data-id="${id}"]:focus-visible)') &&
      /* 2026-12-26 deslop (#206): fig head + lane idx numerals
         deleted; titles only, width from title length */
      !stripComments(src).includes("FIG. 01") &&
      !src.includes("LANES.length} LANES") &&
      !src.includes("{n.idx} {n.title}") &&
      !src.includes("`${n.idx} ${n.title}`") &&
      src.includes("const w = n.title.length * LANE_CHAR;") &&
      src.includes("<title>{n.title}</title>") &&
      !src.includes("PermutationPlate") && !src.includes("idx-perm") &&
      !css.includes(".idx-perm") &&
      css.includes(".idx-lanes .lane-now{") &&
      css.includes("@media print{.idx-lanes a{opacity:1!important}");
    if (!pins || !anchorsOk || !coloursOk)
      violation(
        `eight-lanes plate drifted (pins=${pins} anchors=${anchorsOk} colours=${coloursOk})`,
        "keep LanesPlate replacing PermutationPlate with NO fig head / lane idx numerals (#206), title-only labels sized by title length, generated :has concurrency dimming + now-line, #idx- anchors, azure/ice g>r only, print reset",
        "app/experimental/Experimental.tsx",
      );
  });
});

describe("EACH TOWER IS A BULLET, skyline from real content", () => {
  /* Wave 49: tower heights were pure seed noise. Each
     non-signature tower now maps cyclically to a real entry item
     (body bullets, tags, authors) and scales with its text
     length. Failure: heights decoupling from content, the clamp
     vanishing (one long bullet towers over the signature), or
     the signature cap dropping. */
  it("content-mapped heights, clamped, signature caps the rest", () => {
    const src = read("app/experimental/MapPage.tsx");
    const data = read("app/experimental/data.ts");
    /* #189 supersede: constants + item mapping moved to data.ts
       (printed city, one definition); MapPage imports them */
    const pins =
      data.includes("export const CONTENT_H_MIN = 0.64;") &&
      data.includes("export const CONTENT_H_MAX = 1.14;") &&
      data.includes("export const CONTENT_LEN_CAP = 240;") &&
      src.includes("const CONTENT_SIG_CAP = 0.94;") &&
      data.includes("[...n.body, ...n.tags, ...(n.authors ? n.authors.split(\",\") : [])]") &&
      src.includes("contentHOf, contentItemsOf,") &&
      /* wave 85 supersede: cyclic mapping -> one tower per item,
         pure content height (#196) */
      !src.includes("% contentItems.length") &&
      src.includes("h: 0.105 * contentHOf(len),") &&
      src.includes("towers[i].h = Math.min(towers[i].h, towers[0].h * CONTENT_SIG_CAP);");
    const f = (len: number) =>
      0.64 + (1.14 - 0.64) * Math.sqrt(Math.min(len, 240) / 240);
    const ok = pins &&
      Math.abs(f(0) - 0.64) < 1e-9 &&
      Math.abs(f(240) - 1.14) < 1e-9 &&
      f(1000) === f(240) &&
      f(10) < 0.75 && f(150) > 1.0 && f(150) > f(80) && f(80) > f(10);
    if (!ok)
      violation(
        `tower-content mapping drifted (pins=${pins})`,
        "keep CONTENT_H_MIN 0.64 / CONTENT_H_MAX 1.14 / CONTENT_LEN_CAP 240 single-defined in data.ts (#189), CONTENT_SIG_CAP 0.94, body+tags+authors one-tower-per-item mapping via contentItemsOf/contentHOf (#196), signature exempt and capping in MapPage.tsx CITIES",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("SAY IT BACK, quoting rings shared-vocabulary cities", () => {
  /* Wave 50: selecting a phrase in the panel/Index rings other
     cities sharing its content tokens. Failure: stopword or
     min-length filter dropping ('the' rings everything), the
     source ringing itself, or quoting training the planet
     (choice trains, quoting does not). The matcher is extracted
     from MapPage source and run against real NODES so the cases
     test the shipped code, not a copy. */
  it("matcher cases + no-train fence hold", () => {
    const src = read("app/experimental/MapPage.tsx");
    const css = read("app/experimental/experimental.css");
    const data = read("app/experimental/data.ts");
    /* entry ids + raw field text per entry, parsed from data.ts */
    const strip = (h: string) =>
      h.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&")
        .replace(/&nbsp;/g, " ").trim();
    const m = data.match(/export const QUOTE_MIN_LEN[\s\S]*?\n\}\n/);
    let agents: string[] = [], the: number = -1, stop: number = -1,
      self: boolean = true, pipe: string[] = [];
    if (m) {
      const js = m[0].replace(/export /g, "")
        /* wave 51 supersede: hits carry {token, n} (QuoteHit);
           wave 52: matcher lives in data.ts (one token definition) */
        .replace(/: Map<string, QuoteHit>/g, "")
        .replace(/Map<string, QuoteHit>/g, "Map")
        .replace(/\.get\(n\.id\)!/g, ".get(n.id)")
        .replace(/: string/g, "");
      /* NODES stand-in: rebuild token source fields from the
         parsed data below via the real entry ids/titles/bodies */
      const nodes = [...data.matchAll(
        /id: "([\w-]+)", zone: "\w+", idx: "[\d.]+", kind: "[^"]+",\s*span: \[[^\]]+\],\s*when: "[^"]+", title: "([^"]+)"/g,
      )].map((x) => ({ id: x[1], title: x[2], meta: [] as string[],
        body: [] as string[], tags: [] as string[] }));
      /* fill meta/body/tags by slicing each entry block */
      const blocks = data.split(/\n  \{\n    id: "/).slice(1);
      for (const b of blocks) {
        const id = b.slice(0, b.indexOf('"'));
        const node = nodes.find((n) => n.id === id);
        if (!node) continue;
        const arr = (key: string) => {
          const a = b.match(new RegExp(key + ": \\[([\\s\\S]*?)\\],"));
          return a ? [...a[1].matchAll(/"((?:[^"\\]|\\.)*)"/g)]
            .map((s) => s[1]) : [];
        };
        node.meta = arr("meta"); node.body = arr("body");
        node.tags = arr("tags");
      }
      const quoteMatches = new Function("NODES", "stripHtml",
        js + "; return quoteMatches;")(nodes, strip) as
        (t: string, s: string) =>
          Map<string, { token: string; n: number }>;
      agents = [...quoteMatches("agents", "skillopt").keys()];
      the = quoteMatches("the", "skillopt").size;
      stop = quoteMatches("with from that this", "skillopt").size;
      const own = quoteMatches(
        "SkillOptimizer agents pipeline", "skillopt");
      self = own.has("skillopt");
      pipe = [...own.keys()];
    }
    /* quote path must never train: slice the selection effect */
    const eff = src.slice(src.indexOf("SAY IT BACK: native text selection"),
      src.indexOf("Keep the frame-cost caches current"));
    const pins =
      src.includes('document.addEventListener("selectionchange", onSel)') &&
      src.includes("timer = window.setTimeout(readQuote, 250)") &&
      src.includes('el.closest(".map-panel")') &&
      src.includes('el.closest(".idx-entry")') &&
      src.includes("quote-hit") &&
      css.includes(".globe-node.quote-hit{border-color:var(--loud-hi)") &&
      css.includes(".globe-node.quote-hit{outline:2px solid Highlight") &&
      css.includes(".map-panel .panel-scroll{user-select:text") &&
      !/learnStep|learn\.current|setLearnState|pruneStep/.test(eff);
    const ok = pins && !!m && nodes14(data) &&
      agents.length === 1 && agents[0] === "genplay" &&
      the === 0 && stop === 0 && !self &&
      pipe.includes("genplay") && pipe.includes("grokset");
    if (!ok)
      violation(
        `say-it-back drifted (pins=${pins}, agents=${agents}, the=${the}, stop=${stop}, self=${self}, pipe=${pipe})`,
        "keep QUOTE_MIN_LEN 4 + QUOTE_STOP + source exclusion in quoteMatches, 250ms-debounced selectionchange scoped to .map-panel/.idx-entry, quote-hit ring + forced-colors Highlight, and no learn call in the quote path (MapPage.tsx/experimental.css)",
        "app/experimental/MapPage.tsx",
      );
    function nodes14(d: string) {
      return [...d.matchAll(/id: "[\w-]+", zone:/g)].length === 14;
    }
  });
});

describe("THE ANSWERING TURN, a panel quote takes the footer", () => {
  /* Wave 51: while a quote sourced from the OPEN panel is live
     with >= 2 hits, TOP-K chips are replaced by answering
     cities ranked by shared-token count. Failures: source
     answering itself, ranking ignoring n, an Index quote
     hijacking the footer, prune training against answering
     chips (they are not predictions). Matcher + derivation are
     extracted from MapPage source and run on real NODES. */
  it("ranked derivation + source guard + prune fence hold", () => {
    const src = read("app/experimental/MapPage.tsx");
    const data = read("app/experimental/data.ts");
    const strip = (h: string) =>
      h.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&")
        .replace(/&nbsp;/g, " ").trim();
    const m = data.match(/export const QUOTE_MIN_LEN[\s\S]*?\n\}\n/);
    const am = src.match(/function answeringTargets\([\s\S]*?\n\}\n/);
    let order: string[] = [], ns: number[] = [], selfIn: boolean = true,
      synth: string[] = [];
    if (m && am) {
      const js = m[0].replace(/export /g, "")
        .replace(/: Map<string, QuoteHit>/g, "")
        .replace(/Map<string, QuoteHit>/g, "Map")
        .replace(/\.get\(n\.id\)!/g, ".get(n.id)")
        .replace(/: string/g, "");
      const ajs = am[0]
        .replace(/sourceId: string, hits: ReadonlyMap<string, QuoteHit>/,
          "sourceId, hits")
        .replace(/\): \{ id: string; token: string; n: number \}\[\] \{/,
          ") {");
      const nodes = [...data.matchAll(
        /id: "([\w-]+)", zone: "\w+", idx: "[\d.]+", kind: "[^"]+",\s*span: \[[^\]]+\],\s*when: "[^"]+", title: "([^"]+)"/g,
      )].map((x) => ({ id: x[1], title: x[2], meta: [] as string[],
        body: [] as string[], tags: [] as string[] }));
      const blocks = data.split(/\n  \{\n    id: "/).slice(1);
      for (const b of blocks) {
        const id = b.slice(0, b.indexOf('"'));
        const node = nodes.find((n) => n.id === id);
        if (!node) continue;
        const arr = (key: string) => {
          const a = b.match(new RegExp(key + ": \\[([\\s\\S]*?)\\],"));
          return a ? [...a[1].matchAll(/"((?:[^"\\]|\\.)*)"/g)]
            .map((s) => s[1]) : [];
        };
        node.meta = arr("meta"); node.body = arr("body");
        node.tags = arr("tags");
      }
      /* synthetic priors stub for the answering tie-break */
      const priors = (id: string) => id === "skillopt"
        ? [{ id: "ucsc-research", prior: 1 },
           { id: "grokset", prior: 0.6 },
           { id: "contact", prior: 0.28 }]
        : [];
      const fns = new Function("NODES", "stripHtml", "relationCandidates",
        js + "\n" + ajs + "; return { quoteMatches, answeringTargets };")(
        nodes, strip, priors) as {
          quoteMatches: (t: string, s: string) =>
            Map<string, { token: string; n: number }>;
          answeringTargets: (s: string,
            h: Map<string, { token: string; n: number }>) =>
            { id: string; token: string; n: number }[];
        };
      const hits = fns.quoteMatches(
        "four-stage pipeline generates skills agents", "skillopt");
      const ans = fns.answeringTargets("skillopt", hits);
      order = ans.map((a) => a.id);
      ns = ans.map((a) => a.n);
      selfIn = order.includes("skillopt");
      /* synthetic: source with the biggest n still never answers;
         n ranks first, prior breaks the n tie, cap is 3 */
      synth = fns.answeringTargets("skillopt", new Map([
        ["skillopt", { token: "skills", n: 9 }],
        ["genplay", { token: "agents", n: 2 }],
        ["ucsc-research", { token: "skills", n: 2 }],
        ["trustd", { token: "pipeline", n: 1 }],
        ["grokset", { token: "pipeline", n: 1 }],
      ])).map((a) => a.id);
    }
    const pins =
      /* footer swap only for an open-panel-sourced quote */
      src.includes("!!quoteSrc?.panel && quoteSrc.id === sel.id") &&
      src.includes("quoteHits.size >= 2 && !pinnedId && !compareId && !editLive") &&
      src.includes("answering.map((a) => a.n)") &&
      src.includes("setQuote(source, quoteMatches(text, source), fromPanel)") &&
      /* prune fenced in quote mode at all three entry points */
      src.includes("quoteRef.current.panel &&") &&
      src.includes("quoteRef.current.source === selectedRef.current") &&
      (src.match(/quoteAnswering\(\)/g) ?? []).length >= 2 &&
      /* answering pick trains via the normal chip select path */
      src.includes("select(tid, true,");
    const ok = pins && !!m && !!am && !selfIn &&
      order.join(",") === "ucsc-research,genplay,grokset" &&
      ns.join(",") === "2,2,1" &&
      synth.join(",") === "ucsc-research,genplay,grokset";
    if (!ok)
      violation(
        `answering-turn drifted (pins=${pins}, order=${order}, ns=${ns}, self=${selfIn}, synth=${synth})`,
        "keep quoteMatches {token,n} + answeringTargets ranked n-desc/prior tie-break/cap 3/source excluded, footer swap only when quoteSrc.panel && quoteSrc.id === sel.id with >=2 hits and no pin/compare/edit, flexGrow = n, and quoteAnswering() fencing commitPrune/chip Delete (swipe springs back via the commitPrune fence) (MapPage.tsx)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("ONE TABLE OF TITLES, cover lists each title once (#178)", () => {
  /* Wave 76 supersedes #153 (coverage contents): the cover
     printed all 14 titles in coverage rows under the plate
     AND 12 of them again in the lanes plate below the cover.
     One table now inside .idx-cover-side: lanes (12 real
     spans) + two quiet finale rows (skills/contact), exactly
     14 unique #idx- anchors. Failures: a second contents
     table creeping back, lanes leaving the cover side, a
     finale row dropping/duplicating a title, coverage code
     returning to data.ts, tablet lanes squeezed in a split
     track, or lane anchors losing their focus outline. */
  it("no second table, lanes inside cover side in source order", () => {
    const exp = read("app/experimental/Experimental.tsx");
    const css = read("app/experimental/experimental.css");
    const data = read("app/experimental/data.ts");
    const order = ['className="idx-cover-side"', 'className="plate-fig"',
      'className="idx-table"', "<LanesPlate />", 'className="idx-finale"',
      'className="idx-thread-list"'].map((x) => exp.indexOf(x));
    const ok =
      !exp.includes("idx-contents") && !css.includes(".idx-contents") &&
      !exp.includes("coverageOrder") && !data.includes("coverageOrder") &&
      !data.includes("COVERAGE_TOTAL") && data.includes("ENTRY_TOKENS") &&
      (exp.match(/<LanesPlate \/>/g) ?? []).length === 1 &&
      order.every((v, i) => v >= 0 && (i === 0 || v > order[i - 1])) &&
      exp.includes('<nav className="idx-table" aria-label="Index contents">');
    if (!ok)
      violation(
        `one-table drifted (order=${order})`,
        "keep exactly one cover table: no .idx-contents/coverageOrder anywhere, ENTRY_TOKENS stays, single <LanesPlate /> inside nav.idx-table in .idx-cover-side under the plate, finale rows after it (Experimental.tsx/data.ts/experimental.css)",
        "app/experimental/Experimental.tsx",
      );
  });
  it("14 unique anchors: 12 lanes + skills/contact finale", async () => {
    const exp = read("app/experimental/Experimental.tsx");
    const css = read("app/experimental/experimental.css");
    const { NODES, LANES } = await import("../../app/experimental/data");
    const anchors = [...LANES.flat(), "skills", "contact"];
    const ok =
      anchors.length === 14 && new Set(anchors).size === 14 &&
      NODES.every((n) => anchors.includes(n.id)) &&
      exp.includes('{["skills", "contact"].map((id) => {') &&
      exp.includes("href={`#idx-${id}`}") &&
      css.includes(".idx-cover-side .idx-lanes{margin:0;max-width:100%}") &&
      css.includes(".idx-lanes a:focus-visible{outline:2px solid var(--loud-hi)") &&
      /@media \(min-width:641px\) and \(max-width:920px\)\{[\s\S]*?\.idx-cover-side \.idx-table\{grid-column:1\/-1/.test(css) &&
      css.includes("@media print{.idx-lanes a{opacity:1!important}");
    if (!ok)
      violation(
        `one-table anchors drifted (anchors=${anchors})`,
        "keep 12 lane anchors + skills/contact finale rows = 14 unique #idx- anchors covering every NODES id, lanes in-column with focus outline, tablet table grid-column:1/-1, print lanes reset (Experimental.tsx/experimental.css)",
        "app/experimental/Experimental.tsx",
      );
  });
});

describe("CITIES LAG THE PLANET, skylines have inertia", () => {
  /* Wave 55: skyline spring lag ∝ spin velocity x CITY_MASS^2.
     Failures: mass term flattening to a constant (every city
     trails alike, contact as much as @GrokSet), cap escaping
     the plaza, spring never settling to exact 0 (idle hero
     drifts / loop never stops), lag leaking into pill/plaza,
     or reduced-motion deformation. Helpers extracted + run. */
  it("mass ordering, cap, settle and fences hold", () => {
    const src = read("app/experimental/MapPage.tsx");
    const m = src.match(/const LAG_K[\s\S]*?\n\};\n\/\*[\s\S]*?\*\/\nconst lagStepK[\s\S]*?\n\};/); /* #212 supersedes: lagStep -> lagStepK, k=1 below */
    let heavy = -1, light = -1, mid = -1, cap390 = -1,
      settle = -1, overshoot = false, restExact = false;
    if (m) {
      const js = m[0]
        .replace(/: number/g, "")
        .replace(/s: \{[^}]*\}/, "s")
        .replace(/t: \{[^}]*\}/, "t");
      const fns = new Function(
        js + "; return { lagTarget, lagStepK };")() as {
          lagTarget: (vy: number, vp: number, R: number, mass: number) =>
            { x: number; y: number };
          lagStepK: (s: { x: number; y: number; vx: number; vy: number },
            t: { x: number; y: number }, mass: number, k: number) =>
            { x: number; y: number; vx: number; vy: number };
        };
      heavy = Math.abs(fns.lagTarget(0.01, 0, 364, 1).x);
      mid = Math.abs(fns.lagTarget(0.01, 0, 364, 0.6).x);
      light = Math.abs(fns.lagTarget(0.01, 0, 364, 0.313).x);
      cap390 = Math.hypot(...Object.values(
        fns.lagTarget(0.022, 0.02, 177, 1)));
      restExact = fns.lagTarget(0, 0, 364, 1).x === 0;
      let s = { x: 0, y: 0, vx: 0, vy: 0 };
      const t = fns.lagTarget(0.01, 0, 364, 1);
      for (let f = 0; f < 20; f++) s = fns.lagStepK(s, t, 1, 1);
      for (let f = 0; f < 54; f++) {
        s = fns.lagStepK(s, { x: 0, y: 0 }, 1, 1);
        if (s.x > 0.2) overshoot = true;
      }
      settle = Math.abs(s.x);
    }
    const pins =
      src.includes("const LAG_K = 2.2") &&
      src.includes("const LAG_CAP_R = 0.017") &&
      src.includes("const LAG_LEAN = 0.6") &&
      src.includes("ground(lag.x, lag.y)") &&
      src.includes("lag.x * (1 + LAG_LEAN)") &&
      src.includes("cityLag.current[n.id] = { x: 0, y: 0, vx: 0, vy: 0 }") &&
      /* reduced motion zeroes the springs in the loop */
      /if \(reduced\.current\) \{\s*if \(cur\.x/.test(src) &&
      /* pill placement never reads lag */
      !/labelSize[\s\S]{0,400}lag\./.test(src);
    const ok = pins && !!m &&
      heavy >= 4 && light <= 1 && heavy > mid && mid > light &&
      cap390 <= 3.01 && restExact && overshoot && settle < 0.05;
    if (!ok)
      violation(
        `city-lag drifted (pins=${pins}, heavy=${heavy}, mid=${mid}, light=${light}, cap390=${cap390}, settle=${settle}, overshoot=${overshoot}, rest=${restExact})`,
        "keep lagTarget ∝ vel x CITY_MASS^2 capped min(9, R*LAG_CAP_R), lagStepK spring (k=1, #212) settling to exact 0, towers/streets lagging with LAG_LEAN while plaza/pill stay rigid, reduced-motion zeroing (MapPage.tsx)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("FIVE GENRES, ONE PAGE, Index registers by zone", () => {
  /* Wave 56: uniform entry template deleted; genre derived from
     zone, five CSS registers. Failures: genre hardcoded per entry
     (new entry gets a costume decision), a register flattening
     back to the template, or invented furniture creeping in. */
  it("genre derived from zone, five distinct registers present", () => {
    const exp = read("app/experimental/Experimental.tsx");
    const css = read("app/experimental/experimental.css");
    const pins =
      exp.includes("genre-${n.zone}") &&
      !/genre-(research|work|projects|education|contact)"/.test(exp) &&
      css.includes(".idx-entry.genre-research .idx-authors{font-variant:small-caps;") &&
      css.includes(".idx-entry.genre-research .idx-main p{text-align:justify;hyphens:auto;max-width:600px}") &&
      css.includes(".idx-entry.genre-work .idx-main p{border-top:1px solid var(--line);") &&
      /* wave 90 (#208): clause numerals deleted (deslop completion)
         — projects register is the links rule, no counter */
      !css.includes("counter(clause") &&
      css.includes(".idx-entry.genre-projects .idx-links{border-top:1px solid var(--line2);") &&
      css.includes(".idx-entry.genre-education .idx-main p{border-bottom:1px dotted") &&
      css.includes(".idx-entry.genre-contact .idx-main{border-left:3px solid var(--loud-hi);") &&
      css.includes(".idx-entry.genre-research .idx-main p{text-align:left;hyphens:none}");
    if (!pins)
      violation(
        "five-genres register drifted",
        "keep genre-${n.zone} derived in Experimental.tsx (never hardcoded per entry) and the five CSS registers in experimental.css: journal small-caps/justified, timesheet ruled rows, projects links rule with NO clause counter (#208), transcript dotted rows, address loud rule, phone justification off",
        "app/experimental/Experimental.tsx",
      );
  });
});

describe("SCRATCH THE FROST, the glass is the EDIT button", () => {
  /* Wave 57: EDIT judgement chips deleted; candidate under frost,
     rub >= FROST_ACCEPT accepts, tap keeps, keyboard buttons
     focus-revealed. Failures: chips returning as duplicate chrome,
     accept threshold drifting to tap-accept, frost leaking into
     scroll (touch-action), candidate readable inline (theatre). */
  it("frost constants, no chips, tap/rub fences, ghost inline", () => {
    const map = read("app/experimental/MapPage.tsx");
    const css = read("app/experimental/experimental.css");
    const pins =
      map.includes("const FROST_ACCEPT = 0.65;") &&
      map.includes("const FROST_BRUSH = 30;") &&
      map.includes("const FROST_TAP_MS = 350;") &&
      map.includes("cleared() >= FROST_ACCEPT") &&
      map.includes("d.path < 8 && performance.now() - d.t < FROST_TAP_MS && cleared() < 0.05") &&
      map.includes('className="edit-to edit-frosted"') &&
      map.includes('globalCompositeOperation = "destination-out"') &&
      !map.includes("pchip-edit") &&
      css.includes("touch-action:none") &&
      css.includes(".map-panel .edit-frosted{filter:blur(7px);opacity:.4") &&
      css.includes(".map-panel .frost-key:focus-visible{");
    if (!pins)
      violation(
        "scratch-the-frost drifted",
        "keep FROST_ACCEPT 0.65 / FROST_BRUSH 30 / FROST_TAP_MS 350, rub-accept + tap-keep fences, destination-out erase, blurred inline ghost, touch-action:none, focus-revealed keyboard buttons, and NO pchip-edit chips in MapPage.tsx/experimental.css",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("CRANK THE YEARS, the wheel is a calendar", () => {
  /* Wave 58: wheel-zoom + 75s auto time-lapse deleted; plain wheel
     cranks the year cursor, wheel-down at present releases to page
     scroll, ctrl-wheel zooms, span crossings pluck, 4s idle eases
     home. Failures: zoom returning on plain wheel, scroll trap at
     present, cursor resting in the past, invented ignition dates. */
  it("crank constants, scroll release, ease-home, crossing plucks", () => {
    const src = read("app/experimental/MapPage.tsx");
    const data = read("app/experimental/data.ts");
    const pins =
      src.includes("const CRANK_RATE = 0.0012;") &&
      src.includes("const CRANK_IDLE_MS = 4000;") &&
      src.includes("const crank = useRef({ year: POP_T1, at: 0 });") &&
      src.includes("clamp(from + dy * CRANK_RATE, POP_T0, presentRef.current)") && /* #215 */
      src.includes("performance.now() - crank.current.at > CRANK_IDLE_MS") &&
      src.includes("crankToneRef.current(h.id, 24, h.ratio, i, hits.length)") /* wave 99 supersede: temporal index/count args (#225) */ &&
      !src.includes("popYear") && !src.includes("e.ctrlKey ? 0.01 : 0.0016");
    /* audit recompute: max ignitions in any 0.25yr window <= 9 */
    const starts = [...data.matchAll(/span: \[(\d+\.\d+),/g)]
      .map((m) => parseFloat(m[1])).sort((a, b) => a - b);
    let worst = 0;
    for (const a of starts)
      worst = Math.max(worst, starts.filter((b) => b >= a && b < a + 0.25).length);
    if (!pins || worst > 9)
      violation(
        `crank-the-years drifted (pins=${pins} worstWindow=${worst})`,
        "keep CRANK_RATE 0.0012 / CRANK_IDLE_MS 4000, cursor resting at the live present (authored floor POP_T1, #215), plain wheel cranking (never zooming), crossing plucks, ease-home, no popYear auto loop in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("FOURTEEN ISLANDS, ONE OCEAN, land where the history is", () => {
  /* Wave 59: uniform dither ocean replaced by an archipelago —
     potential = strongest city's gaussian (radius ∝ sqrt mass),
     noise-wobbled coast, unwritten ocean sunk. Failures: coast
     threshold drifting to all-land/all-ocean, a city stranded in
     open water, islands merging into one continent blob. */
  it("island constants, ocean sink, coast ink, coverage audit", () => {
    const src = read("app/experimental/MapPage.tsx");
    const data = read("app/experimental/data.ts");
    const pins =
      src.includes("const ISLE_R = 0.36;") &&
      src.includes("const ISLE_T = 0.42;") &&
      src.includes("const ISLE_OCEAN = 0.34;") &&
      src.includes("Math.exp(-Math.pow(ang / (ISLE_R * Math.sqrt(mass)), 2))") &&
      src.includes("isle += ISLE_NOISE * (land - 0.5);") &&
      /* 2026-12-26 (#206): ocean-sink/coast dot draw deleted
         with the dot body; island potential precompute remains */
      !src.includes("a *= ISLE_OCEAN + (1 - ISLE_OCEAN) * isleK;") &&
      !src.includes("a += ISLE_COAST * isleBand * p.z;") &&
      noDotBody(stripComments(src));
    /* audit recompute (mean-mass radius, no noise wobble): land
       fraction in the archipelago band, closest pair > 20deg */
    const nodes = [...data.matchAll(/idx: "([\d.]+)"[\s\S]*?lat: (-?[\d.]+), lon: (-?[\d.]+),/g)]
      .map((m) => ({ lat: +m[2], lon: +m[3] }));
    const vec = (lat: number, lon: number) => {
      const la = lat * Math.PI / 180, lo = lon * Math.PI / 180;
      return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)];
    };
    const vs = nodes.map((n) => vec(n.lat, n.lon));
    let land = 0; const N = 5400, ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(Math.max(0, 1 - y * y)), t = ga * i;
      const d = [Math.cos(t) * r, y, Math.sin(t) * r];
      let pot = 0;
      for (const v of vs) {
        const ang = Math.acos(Math.min(1, Math.max(-1, d[0] * v[0] + d[1] * v[1] + d[2] * v[2])));
        pot = Math.max(pot, Math.exp(-Math.pow(ang / (0.36 * Math.sqrt(0.55)), 2)));
      }
      if (pot > 0.42) land++;
    }
    const frac = land / N;
    let closest = 180;
    for (let i = 0; i < vs.length; i++)
      for (let j = i + 1; j < vs.length; j++) {
        const c = vs[i][0] * vs[j][0] + vs[i][1] * vs[j][1] + vs[i][2] * vs[j][2];
        closest = Math.min(closest, Math.acos(Math.min(1, Math.max(-1, c))) * 180 / Math.PI);
      }
    if (!pins || nodes.length !== 14 || frac < 0.1 || frac > 0.4 || closest < 20)
      violation(
        `fourteen-islands drifted (pins=${pins} frac=${frac.toFixed(3)} closest=${closest.toFixed(1)})`,
        "keep ISLE_R 0.36 / ISLE_T 0.42 / ISLE_OCEAN 0.34, strongest-city gaussian ∝ sqrt(CITY_MASS), noise-wobbled coast precomputed, no ocean-sink/coast dot draw or dot body in MapPage.tsx (#206)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("ANNEAL THE PANEL, stressed glass remembers reading", () => {
  /* Wave 60: panel fringes could intercept input, sit over text,
     exceed the alpha cap, drift off-palette (rainbow birefringence),
     forget per-city dwell across close/reopen, anneal while closed
     or hidden, or animate under reduced motion. */
  it("anneal constants, fringe overlay fence, per-city memory", () => {
    const src = read("app/experimental/MapPage.tsx");
    const css = read("app/experimental/experimental.css");
    const fringe = css.match(/\.anneal-fringe\{[^}]*\}/)?.[0] ?? "";
    const pins =
      src.includes("const ANNEAL_FULL_MS = 10000;") &&
      src.includes("const ANNEAL_ALPHA = 0.18;") &&
      !src.includes("ANNEAL_SCROLL_MS") /* wave 131 supersede: scroll boost is readMsOf(id)/2 (#291) */ &&
      src.includes("return 1 - (1 - t) * (1 - t);") &&
      src.includes("annealDwell.current.get(selected)") &&
      src.includes("if (document.hidden) return;") &&
      src.includes("if (!reduced.current) setAnneal(annealOf(dwell, fullMs));") /* wave 131 supersede: per-entry fullMs (#291) */ &&
      src.includes("(el.scrollTop / range) * readMsOf(id) / 2") /* wave 131 supersede: half of entry full read (#291) */ &&
      src.includes('className="anneal-fringe" aria-hidden="true"') &&
      src.includes("style={{ opacity: 1 - anneal }}") &&
      src.includes("if (anneal >= 1) return null;") &&
      fringe.includes("pointer-events:none") &&
      fringe.includes("mix-blend-mode:screen") &&
      fringe.includes("z-index:0") &&
      css.includes(".map-panel .panel-scroll{position:relative;z-index:1}");
    /* every fringe colour blue-leaning (g > r), alpha capped */
    const rings = [...src.matchAll(/c: "(\d+),(\d+),(\d+)", o: ([\d.]+)/g)];
    const paletteOk = rings.length === 7 &&
      rings.every((m) => +m[2] > +m[1] && 0.18 * +m[4] <= 0.18);
    /* ease-out recompute: early change visible, full at 10s */
    const annealOf = (d: number) => {
      const t = Math.min(1, d / 10000);
      return 1 - (1 - t) * (1 - t);
    };
    const curveOk = annealOf(0) === 0 && annealOf(10000) === 1 &&
      annealOf(2500) > 0.4 && annealOf(5000) === 0.75;
    if (!pins || !paletteOk || !curveOk)
      violation(
        `anneal-the-panel drifted (pins=${pins} palette=${paletteOk} curve=${curveOk})`,
        "keep ANNEAL_FULL_MS 10000 anchor / ANNEAL_ALPHA 0.18, ease-out annealOf(dwell, fullMs), scroll boost readMsOf(id)/2 (wave 131), per-city annealDwell memory, hidden-pause, reduced-motion static, fringe pointer-events:none + screen blend + z-index 0 behind panel-scroll text in MapPage.tsx/experimental.css",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE REPLIES DIE OUT, 37.5% fewer replies as physics", () => {
  /* Wave 61: the decay coefficient is his @GrokSet finding, never
     tuned for looks; Toolbox-as-hub would flatten the decay;
     threshold drift fragments the graph so replies stop reaching
     most of the record; the wave must exist only after a panel
     open (calm hero untouched) and stand static under reduced
     motion. */
  it("decay 1-0.375, excluded hubs, connected 12-city graph, capped hops", async () => {
    const src = read("app/experimental/MapPage.tsx");
    const data = read("app/experimental/data.ts");
    const { REPLY_DECAY, REPLY_MIN_SHARED, REPLY_MAX_HOP, REPLY_EXCLUDED,
      REPLY_GRAPH, replyWave } = await import("../../app/experimental/data");
    const pins =
      data.includes("export const REPLY_DECAY = 1 - ENGAGEMENT_FIG.replies / 100;") && /* wave 136 supersede: one datum (#303) */
      src.includes("const REPLY_MS = 1600;") &&
      src.includes("const REPLY_STAGGER_MS = 140;") &&
      src.includes("hits: replyWave(id)") &&
      src.includes("rw.source === selectedRef.current") &&
      src.includes("if (!reduced.current) {") &&
      src.includes("REPLY_MS + 3 * REPLY_STAGGER_MS) busy = true;");
    const edges = [...REPLY_GRAPH.values()]
      .reduce((s, v) => s + v.length, 0) / 2;
    /* one component over the 12 non-excluded cities */
    const seen = new Set<string>();
    const queue = [[...REPLY_GRAPH.keys()][0]];
    while (queue.length) {
      const u = queue.pop()!;
      if (seen.has(u)) continue;
      seen.add(u);
      queue.push(...REPLY_GRAPH.get(u)!);
    }
    const graphOk = REPLY_GRAPH.size === 12 && edges === 17 &&
      seen.size === 12 &&
      !REPLY_GRAPH.has("skills") && !REPLY_GRAPH.has("contact") &&
      REPLY_EXCLUDED.has("skills") && REPLY_EXCLUDED.has("contact");
    const wave = replyWave("grokset");
    const waveOk = REPLY_DECAY === 1 - 0.375 && REPLY_MIN_SHARED === 2 &&
      REPLY_MAX_HOP === 3 &&
      !wave.has("grokset") && !wave.has("skills") && !wave.has("contact") &&
      [...wave.values()].every((h) =>
        h.hop >= 1 && h.hop <= 3 && h.amp === REPLY_DECAY ** h.hop) &&
      wave.get("algoverse")?.hop === 1 &&
      replyWave("skills").size === 0 && replyWave("contact").size === 0;
    if (!pins || !graphOk || !waveOk)
      violation(
        `replies-die-out drifted (pins=${pins} graph=${graphOk} wave=${waveOk} edges=${edges} seen=${seen.size})`,
        "keep REPLY_DECAY = 1 - ENGAGEMENT_FIG.replies/100 = 0.625 (his finding, never tune), REPLY_MIN_SHARED 2 + LINKS, skills/contact excluded, 12 cities / 17 edges / one component, hops capped at 3, panel-open trigger + reduced-motion static rings in data.ts/MapPage.tsx",
        "app/experimental/data.ts",
      );
  });
});

describe("CONDITION ON A PREFIX, typing narrows the candidate set", () => {
  /* Wave 63: hero typing conditions on a true title prefix.
     Failures: substring matching ("rok" lighting @GrokSet),
     the near-antipodal g-pair hiding its far-side match (no
     limb bead), q/b/p firing mid-prefix, typing hijacking a
     form field, or an input box/chrome sneaking in. Matcher
     recomputed over the real 14 titles; fences source-scanned. */
  it("matcher: unique <=3, @-optional, g-pair, never substring", async () => {
    const { NODES, prefixMatches, prefixFillLen, prefixNorm } =
      await import("../../app/experimental/data");
    const set = (p: string) => [...prefixMatches(p)].sort().join(",");
    const unique3 = NODES.every((n) => {
      const t = prefixNorm(n.title);
      return [1, 2, 3].some((k) => set(t.slice(0, k)) === n.id);
    });
    const firsts = new Map<string, number>();
    for (const n of NODES) {
      const c = prefixNorm(n.title)[0];
      firsts.set(c, (firsts.get(c) ?? 0) + 1);
    }
    const pairs = [...firsts].filter(([, v]) => v === 2)
      .map(([k]) => k).sort().join("");
    const ok =
      prefixMatches("").length === 14 &&
      set("g") === "genplay,grokset" &&
      set("@g") === "genplay,grokset" &&
      set("GROK") === "grokset" &&
      set("ge") === "genplay" &&
      set("uc") === "education,ucsc-research" &&
      set("uc ") === "education" &&
      set("ucs") === "ucsc-research" &&
      prefixMatches("rok").length === 0 &&
      prefixMatches("play").length === 0 &&
      prefixMatches("anta").length === 0 &&
      prefixMatches("x").length === 0 &&
      unique3 && pairs === "agstu" &&
      prefixFillLen("@GrokSet", "g") === 2 &&
      prefixFillLen("@GrokSet", "@gr") === 3 &&
      prefixFillLen("GenPlay AI", "ge") === 2 &&
      prefixFillLen("GenPlay AI", "gr") === 0 &&
      prefixFillLen("UC Santa Cruz", "uc ") === 3;
    if (!ok)
      violation(
        `prefix matcher drifted (g=${set("g")} uc=${set("uc")} rok=${prefixMatches("rok").length} unique3=${unique3} pairs=${pairs})`,
        "keep prefixMatches a case-insensitive @-optional true prefix (startsWith, never includes) over real titles in data.ts; every title unique within 3 chars, five first-letter pairs a/g/s/t/u",
        "app/experimental/data.ts",
      );
  });
  it("fences, limb bead, refused shake, no input box", () => {
    const src = read("app/experimental/MapPage.tsx");
    const css = read("app/experimental/experimental.css");
    const pins =
      src.includes("prefixMatches, prefixNorm") &&
      src.includes('t.closest("input,textarea,select")') &&
      src.includes("!t.isContentEditable") &&
      src.includes("query.current.phase === \"idle\"") &&
      src.includes("!selectedRef.current && !pinnedRef.current") &&
      src.includes("!compareRef.current && !menuOpenRef.current") &&
      src.includes("!insertionRef.current") &&
      src.includes("prefixRef.current\n                ? !/^[q]$/i.test(e.key)\n                : !/^[qbp]$/i.test(e.key)") /* #242 supersedes: q is the QUERY verb even mid-prefix (no title contains q), b/p literal */ &&
      src.includes("!prefixRef.current") &&
      src.includes('e.key === "Backspace"') &&
      src.includes('e.key === "Enter"') &&
      src.includes("const PREFIX_REFUSE_MS = 240, PREFIX_REFUSE_PX = 2;") &&
      src.includes("const PREFIX_BEAD_Z = 0.37;") &&
      src.includes("canvas.dataset.prefixBeads = beadIds.join(\",\");") &&
      src.includes("delete canvas.dataset.prefix;") &&
      src.includes('" prefix-hit"') &&
      src.includes("prefixTitle(n.title, prefix)") &&
      !src.includes("<input") &&
      css.includes(".globe-node .gn-fill{color:var(--loud-hi);") &&
      css.includes(".globe-node.prefix-hit{border-color:var(--loud-hi);") &&
      css.includes(".globe-node.prefix-hit{outline:2px solid Highlight");
    if (!pins)
      violation(
        `prefix conditioning drifted (pins=${pins})`,
        "keep form/modifier/panel/menu/pin/compare/QUERY/insertion fences, b/p literal while prefix non-empty and q always the QUERY verb (#242), far-side limb bead at PREFIX_BEAD_Z with dataset readout deleted at rest, 2px refused shake, gn-fill/prefix-hit CSS, and no <input> in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("ARCS ARE EVIDENCE, NOT ADJACENCY", () => {
  /* Wave 64: permanent arcs are the derived >=3-shared-token graph,
     not zone-sequential hairlines (two joined zero-shared entries).
     Failures: threshold drift (2 = the 17-edge reply graph, a
     hairball), a LINKS strand losing its evidence, skills/contact
     hubbing, the zone loop creeping back, or weight formulas
     flattening so shared vocabulary stops reading as weight. */
  it("evidence graph: 8 arcs, LINKS subset, no hub, no excluded endpoints", async () => {
    const { EVIDENCE_ARCS, ARC_MIN_SHARED, LINKS } =
      await import("../../app/experimental/data");
    const key = (a: string, b: string) => [a, b].sort().join("|");
    const arcKeys = new Set(EVIDENCE_ARCS.map((e) => key(e.a, e.b)));
    const deg = new Map<string, number>();
    for (const e of EVIDENCE_ARCS) {
      deg.set(e.a, (deg.get(e.a) ?? 0) + 1);
      deg.set(e.b, (deg.get(e.b) ?? 0) + 1);
    }
    const sorted = [...EVIDENCE_ARCS].sort((x, y) => y.shared - x.shared ||
      x.a.localeCompare(y.a) || x.b.localeCompare(y.b));
    const ok =
      ARC_MIN_SHARED === 3 &&
      EVIDENCE_ARCS.length === 8 &&
      Math.min(...EVIDENCE_ARCS.map((e) => e.shared)) >= 3 &&
      Math.max(...EVIDENCE_ARCS.map((e) => e.shared)) === 8 &&
      LINKS.every(([a, b]) => arcKeys.has(key(a, b))) &&
      EVIDENCE_ARCS.every((e) =>
        e.a !== "skills" && e.b !== "skills" &&
        e.a !== "contact" && e.b !== "contact") &&
      Math.max(...deg.values()) <= 3 &&
      JSON.stringify(EVIDENCE_ARCS) === JSON.stringify(sorted);
    if (!ok)
      violation(
        `evidence arcs drifted (n=${EVIDENCE_ARCS.length} min=${ARC_MIN_SHARED} maxDeg=${Math.max(...deg.values())})`,
        "keep ARC_MIN_SHARED 3 with exactly 8 EVIDENCE_ARCS derived from ENTRY_TOKENS in data.ts (skills/contact excluded, LINKS all pass 8/5/8, degree max 3, shared-desc order) — threshold 2 duplicates the reply graph",
        "app/experimental/data.ts",
      );
  });
  it("no zone-sequential arc construction; weight formulas pinned", () => {
    const src = read("app/experimental/MapPage.tsx");
    const pins =
      src.includes("EVIDENCE_ARCS.map(({ a, b, shared })") &&
      src.includes("cross: LINKS.some(([x, y])") &&
      !src.includes("ns[i].id}>${ns[i + 1].id}") &&
      !src.includes("sequential within each zone") &&
      !src.includes("Plain\n       zone arcs stay hairlines") &&
      src.includes("(0.18 + 0.045 * (arc.shared - 3)) * arcDim") &&
      src.includes("1.0 + 0.22 * (arc.shared - 3)") &&
      src.includes("lit ? 0.65") &&
      src.includes("cross: false, shared: 0");
    if (!pins)
      violation(
        `evidence arc draw drifted (pins=${pins})`,
        "build ARCS only from EVIDENCE_ARCS with cross = pair in LINKS, no zone-sequential loop, non-cross width 1.0+0.22*(shared-3) and rest alpha (0.18+0.045*(shared-3))*arcDim with lit 0.65/1.8 in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE LONG CITIES ARE WIDE", () => {
  /* Wave 65: city footprint was tier-only uniform — 0.17yr discord
     and the 2.32yr degree occupied identical ground, tier-1
     orchestrade (0.41yr) the largest plaza. Footprint derives from
     duration now. Failures: reference-year drift flattening every
     city to PLAN_MIN, skills/contact (invented spans) becoming the
     widest cities, plaza spilling past its mass island coast, or
     pill clearance keeping an unscaled copy of the plaza formula. */
  it("planScaleOf: duration-derived, pinned pair exactly 1, contained", async () => {
    const { NODES, PLAN_REF_YEARS, PLAN_MIN, PLAN_MAX, planScaleOf } =
      await import("../../app/experimental/data");
    const byId = new Map(NODES.map((n) => [n.id, n]));
    const scale = (id: string) => planScaleOf(byId.get(id)!);
    const scales = NODES.map((n) => planScaleOf(n));
    const raw = NODES.map((n) =>
      (n.tier === 1 ? 3 : 1) + 0.5 * n.tags.length + 0.5 * n.body.length +
      0.25 * (n.authors ? n.authors.split(",").length : 0));
    const maxRaw = Math.max(...raw);
    /* coast angular radius: islePot crosses ISLE_T 0.42 at
       ang = ISLE_R 0.36 * sqrt(mass) * sqrt(-ln 0.42) */
    const contained = NODES.every((n, i) => {
      const plazaAng = Math.atan(
        (n.tier === 1 ? 0.15 : 0.132) * planScaleOf(n));
      const coastAng = 0.36 * Math.sqrt(raw[i] / maxRaw) *
        Math.sqrt(-Math.log(0.42));
      return plazaAng < coastAng;
    });
    const ok =
      PLAN_REF_YEARS === 1 && PLAN_MIN === 0.55 && PLAN_MAX === 1.6 &&
      scale("skills") === 1 && scale("contact") === 1 &&
      scale("education") === Math.max(...scales) &&
      scale("discord") === Math.min(...scales) &&
      scale("orchestrade") < scale("tutor") &&
      Math.max(...scales) / Math.min(...scales) >= 2.5 &&
      NODES.filter((n) => Math.abs(planScaleOf(n) - 1) <= 0.1).length === 2 &&
      contained;
    if (!ok)
      violation(
        `plan scale drifted (edu=${scale("education")} discord=${scale("discord")} contact=${scale("contact")} contained=${contained})`,
        "keep PLAN_REF_YEARS 1 / PLAN_MIN 0.55 / PLAN_MAX 1.6 with planScaleOf = clamp(sqrt(years)) in data.ts, skills/contact pinned to exactly 1 (invented spans, LANE_EXCLUDED precedent), education widest / discord narrowest, plaza inside island coast",
        "app/experimental/data.ts",
      );
  });
  it("one plazaR feeds draw + pill clearance; heights stay content", () => {
    const src = read("app/experimental/MapPage.tsx");
    const pins =
      src.includes("const plazaR = (n: MapNode, R: number)") &&
      src.includes("R * (n.tier === 1 ? 0.15 : 0.132) * planScaleOf(n)") &&
      src.includes("const pr = plazaR(n, R);") &&
      src.includes("const pr = plazaR(n, R) * 0.9;") &&
      /* wave 85 supersede: rawDist spread/profile -> ring radii
         as fractions of P = plazaR(n, 1), planScale inside P */
      src.includes("const P = plazaR(n, 1);") &&
      src.includes("base: place(radii[ri] * P, ang),") &&
      (src.match(/0\.132/g) ?? []).length === 1;
    if (!pins)
      violation(
        `plaza plan wiring drifted (pins=${pins})`,
        "keep one hoisted plazaR (tier x planScaleOf) called by both plaza draw and pill clearance (0.9), tower bases on rings radii[ri]*P with P = plazaR(n, 1) (planScale inside, never re-applied), heights pure content, and no second 0.132 formula copy in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("JOIN ORDER, Index prints as one thread (wave 66)", () => {
  /* Wave 66: five zone blocks hid wave 56's genres (register
     switched 4/13 steps). Entries print in join order now.
     Failures: zone sections creeping back, order drifting from
     span starts, same-month joiners counting each other in
     depth, finale entries claiming a join, genre switches
     collapsing. */
  it("join order + depth recompute from spans; genre switches 9/11", async () => {
    const { NODES, JOIN_ORDER, JOIN_DEPTH, LANE_EXCLUDED } =
      await import("../../app/experimental/data");
    const real = NODES.filter((n) => !LANE_EXCLUDED.has(n.id));
    const expectOrder = [...real]
      .sort((a, b) => a.span[0] - b.span[0] || a.idx.localeCompare(b.idx))
      .map((n) => n.id);
    const byId = new Map(NODES.map((n) => [n.id, n]));
    let switches = 0;
    JOIN_ORDER.forEach((id, i) => {
      if (i && byId.get(id)!.zone !== byId.get(JOIN_ORDER[i - 1])!.zone)
        switches += 1;
    });
    const depthOk = JOIN_ORDER.every((id) => {
      const n = byId.get(id)!;
      const d = real.filter((m) =>
        m.id !== id && m.span[0] < n.span[0] && n.span[0] < m.span[1]).length;
      return JOIN_DEPTH.get(id) === d;
    });
    const ok =
      JSON.stringify(JOIN_ORDER) === JSON.stringify(expectOrder) &&
      JOIN_ORDER.length === 12 &&
      JOIN_ORDER[JOIN_ORDER.length - 1] === "orchestrade" &&
      switches === 9 && depthOk &&
      JOIN_DEPTH.get("discord") === 0 && JOIN_DEPTH.get("vitae") === 7 &&
      !JOIN_DEPTH.has("skills") && !JOIN_DEPTH.has("contact");
    if (!ok)
      violation(
        `join order drifted (order=${JOIN_ORDER.join(",")} switches=${switches} depthOk=${depthOk})`,
        "keep JOIN_ORDER = 12 real entries by span[0] (idx tie-break) and JOIN_DEPTH = strictly-earlier still-open entries in data.ts; skills/contact pinned finale with no depth; genre switches 9/11",
        "app/experimental/data.ts",
      );
  });
  it("zone sections + depth dots deleted; thread list wired, idx-num absent (wave 93)", () => {
    const exp = read("app/experimental/Experimental.tsx");
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      /* wave 121 supersede: one THREAD_ORDER source, finale
         derived in data.ts, inline literal deleted */
      exp.includes("{THREAD_ORDER.map((id) => (") &&
      !exp.includes('[...JOIN_ORDER, "skills", "contact"]') &&
      exp.includes('className="idx-thread-list"') &&
      /* 2026-12-26 deslop (#206): depth dots + printed idx
         deleted; wave 93 deleted the empty idx-num spacer too */
      !exp.includes('className="idx-depth"') &&
      !exp.includes("idx-num") &&
      !stripComments(exp).includes("{n.idx}") &&
      !exp.includes("idx-zone") && !exp.includes("idx-shead") &&
      !css.includes(".idx-zone") && !css.includes(".idx-shead");
    if (!ok)
      violation(
        "Index zone sections back or join thread unwired",
        "print [...JOIN_ORDER, skills, contact] in .idx-thread-list in Experimental.tsx with NO depth dots / printed idx (#206) and no idx-num spacer (wave 93); no .idx-zone/.idx-shead in Experimental.tsx or experimental.css",
        "app/experimental/Experimental.tsx",
      );
  });
});

describe("FAR SIDE INCLUSIONS, planet is glass (wave 67)", () => {
  /* Wave 67: far cities were culled to ghost dots; NOW was
     invisible at home. Failures: alpha creeping past the SSS
     cap into a competing skyline, ghost dots returning,
     inclusions drawn over the surface instead of inside it. */
  it("inclusion alpha capped under SSS; compression fixed", () => {
    const src = read("app/experimental/MapPage.tsx");
    const num = (name: string) =>
      Number(src.match(new RegExp(`const ${name} = ([0-9.]+)`))?.[1]);
    const ok =
      num("INCL_K") === 0.55 &&
      num("INCL_ALPHA") > 0 && num("INCL_ALPHA") <= num("SSS_ALPHA");
    if (!ok)
      violation(
        `inclusion constants drifted (K=${num("INCL_K")} alpha=${num("INCL_ALPHA")} sss=${num("SSS_ALPHA")})`,
        "keep INCL_K 0.55 and INCL_ALPHA <= SSS_ALPHA in MapPage.tsx so far-side inclusions stay inside the glass, never a second skyline",
        "app/experimental/MapPage.tsx",
      );
  });
  it("ghost dots + inclusions deleted; back orbit clipped behind fluid", () => {
    const src = read("app/experimental/MapPage.tsx");
    const ok =
      /* 2026-12-26 (#206): far-side inclusion draw deleted with
         the dot body — the fluid is opaque; back orbit/satellite
         clip out of the body disc instead */
      !src.includes("far-side inclusions (wave 67)") &&
      src.includes('ctx.clip("evenodd");') &&
      src.includes("drawSat(false);") &&
      src.includes("drawOrbit(false);") &&
      src.indexOf('className="fluid-canvas"') <
        src.indexOf('className="globe-canvas"') &&
      !src.includes("backside ghost markers") &&
      noDotBody(stripComments(src));
    if (!ok)
      violation(
        "far-side inclusions unwired or ghost dots back",
        "keep far-side inclusions/ghost dots deleted (#206), back orbit/satellite clipped out of the fluid disc (evenodd clip), fluid canvas under 2D canvas in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("FOUNDING BEARING, city plans rotate by founding date (wave 68)", () => {
  /* Wave 68: every avenue cross faced local east/north, so street
     grids carried no information. Theta = (span[0] - 2025.75) *
     36deg/yr; same-era cities share orientation like strata.
     Failures: rate creeping to 48 (aliases past the cross's 90deg
     symmetry — old cities read as new), invented-span pair
     claiming a bearing, towers rotating without streets (or the
     reverse) so buildings detach from avenues, pill clearance
     rotating with the plan and unparking pills from name/nav. */
  it("bearingOf: founding-derived, trio identical, pinned pair 0, no alias", async () => {
    const { NODES, BEARING_REF_YEAR, BEARING_DEG_PER_YEAR, bearingOf } =
      await import("../../app/experimental/data");
    const byId = new Map(NODES.map((n) => [n.id, n]));
    const deg = (id: string) => (bearingOf(byId.get(id)!) * 180) / Math.PI;
    const degs = NODES.map((n) => (bearingOf(n) * 180) / Math.PI);
    const spread = Math.max(...degs) - Math.min(...degs);
    const ok =
      BEARING_REF_YEAR === 2025.75 && BEARING_DEG_PER_YEAR === 36 &&
      Math.abs(deg("discord") - -42) < 1 &&
      Math.abs(deg("orchestrade") - 30) < 1 &&
      Math.abs(deg("grokset") - -12) < 1 &&
      deg("grokset") === deg("algoverse") &&
      deg("grokset") === deg("retention") &&
      deg("skillopt") === 0 && deg("ucsc-research") === 0 &&
      deg("skills") === 0 && deg("contact") === 0 &&
      spread > 60 && spread <= 80;
    if (!ok)
      violation(
        `founding bearing drifted (discord=${deg("discord")} orchestrade=${deg("orchestrade")} grokset=${deg("grokset")} spread=${spread})`,
        "keep BEARING_REF_YEAR 2025.75 / BEARING_DEG_PER_YEAR 36 with bearingOf = (span[0]-ref)*rate in data.ts (48 aliases against the avenue cross's 90deg symmetry), 2025.42 trio identical, skills/contact pinned to exactly 0 (invented spans, LANE_EXCLUDED precedent), spread <= 80deg",
        "app/experimental/data.ts",
      );
  });
  it("towers + plaza rotate together; pill basis untouched", () => {
    const src = read("app/experimental/MapPage.tsx");
    const ok =
      src.includes("const th = bearingOf(n);") &&
      src.includes("const a = a0 * Math.cos(th) - b0 * Math.sin(th);") &&
      src.includes("const CITY_BASIS") &&
      src.includes("project(CITY_BASIS[n.id].east)") &&
      src.includes("project(CITY_BASIS[n.id].north)") &&
      (src.match(/project\(NODE_BASIS/g) ?? []).length === 2;
    if (!ok)
      violation(
        "founding bearing wiring drifted (towers/plaza rotation split or pill basis rotated)",
        "rotate tower ground offsets by bearingOf(n) in the CITIES precompute and draw plaza/streets/lamps/trees through CITY_BASIS (NODE_BASIS rotated by the same theta) in MapPage.tsx; pill clearance keeps plain NODE_BASIS (plaza disc extent is rotation-invariant, pills stay parked)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE COURIER SAMPLES, seeded route over mass (wave 69)", () => {
  /* Wave 69: walker was an idx-order metronome with fixed dwell.
     Failures: sampler trapping on heavy cities (tabu removed /
     temp collapsed), route going stateful (panel/reduced-motion
     freeze breaks), candidate ghosts or warmth rings creeping
     over the evidence arcs / into a selection read, dwell
     flattening back to fixed. */
  it("route covers all 12 graph entries, no trap, dwell scales with mass, deterministic", async () => {
    /* wave 140 (#313) supersedes in place: pool is REPLY_GRAPH
       neighbours, so visits 14->12, legsToAll 32->31, cands
       exactly-3 -> 1..3 sorted, dwell contact -> retention
       (contact is never a destination; old clause would throw). */
    const { NODES, COURIER_TEMP, COURIER_TABU, courierRoute } =
      await import("../../app/experimental/data");
    const raw = NODES.map((n) => (n.tier === 1 ? 3 : 1) +
      0.5 * n.tags.length + 0.5 * n.body.length +
      0.25 * (n.authors ? n.authors.split(",").length : 0));
    const mx = Math.max(...raw);
    const mass = Object.fromEntries(NODES.map((n, i) => [n.id, raw[i] / mx]));
    const route = courierRoute(mass);
    const again = courierRoute(mass);
    const visits = new Map<string, number>();
    for (const l of route) visits.set(l.to, (visits.get(l.to) ?? 0) + 1);
    const seen = new Set<string>([route[0].from]);
    let legsToAll = Infinity;
    route.forEach((l, i) => {
      seen.add(l.to);
      if (seen.size === 12 && legsToAll === Infinity) legsToAll = i + 1;
    });
    const maxShare = Math.max(...visits.values()) / route.length;
    const dwell = (id: string) =>
      route.find((l) => l.to === id)!.dur -
      route.find((l) => l.to === id)!.travelFrac *
        route.find((l) => l.to === id)!.dur;
    const ok =
      COURIER_TEMP === 0.5 && COURIER_TABU === 0.85 &&
      route.length === 64 && visits.size === 12 &&
      legsToAll <= 31 && maxShare <= 0.25 &&
      route.every((l, i) => l.from !== l.to &&
        (i === 0 || route[i - 1].to === l.from) &&
        l.cands.length >= 1 && l.cands.length <= 3 &&
        l.cands.every((c, j) => j === 0 || l.cands[j - 1].p >= c.p)) &&
      dwell("grokset") > dwell("retention") + 1 &&
      JSON.stringify(route) === JSON.stringify(again);
    if (!ok)
      violation(
        `courier sampler drifted (legsToAll=${legsToAll} maxShare=${maxShare.toFixed(2)} visits=${visits.size})`,
        "keep COURIER_TEMP 0.5 / COURIER_TABU 0.85 tabu-fatigue sampler in data.ts courierRoute (seeded, precomputed 64-leg cycle, dwell 0.8+2.2*mass): all 12 graph entries visited within 31 legs, max share <=25%, 1-3 candidates per leg, deterministic across calls (wave 140 #313)",
        "app/experimental/data.ts",
      );
  });
  it("ghost + warmth alphas capped; walker reads the sampled route", () => {
    const src = read("app/experimental/MapPage.tsx");
    const ghost = src.match(/COURIER_GHOST_ALPHA = ([\d.]+)/);
    const warm = src.match(/COURIER_WARM_ALPHA = ([\d.]+)/);
    const ok =
      !!ghost && parseFloat(ghost[1]) <= 0.3 &&
      !!warm && parseFloat(warm[1]) <= 0.16 &&
      src.includes("const COURIER_ROUTE = courierRoute(CITY_MASS);") &&
      src.includes("const A = NODE_VEC[cleg.from];") &&
      !src.includes("ORDERED[(leg + 1) % ORDERED.length]");
    if (!ok)
      violation(
        "courier ghost/warmth caps or route wiring drifted",
        "keep COURIER_GHOST_ALPHA <= 0.3 and COURIER_WARM_ALPHA <= 0.16 in MapPage.tsx (decision ghosts under evidence arcs, warmth never a selection read) and the walker on COURIER_ROUTE legs, never back to idx-order legs",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("SECOND PLUCK TUNED BY EVIDENCE (wave 70)", () => {
  /* Wave 70: a plucked city rang alone; evidence partners now
     answer at shared-semitone intervals. Failures: interval
     hardcoded/tuned instead of derived from arc.shared, crank
     year-crossings triggering echo chords, degree creep turning
     answers into a fan, unfolded answer going shrill, echo
     alpha creeping over prediction rank-1. */
  it("evidence intervals are real: 8 arcs, shared 3-8, degree <=3, >=5 distinct, ceiling caps worst case" /* wave 136 supersede: fold -> saturate (#302) */, async () => {
    const { EVIDENCE_ARCS } = await import("../../app/experimental/data");
    const degree = new Map<string, number>();
    for (const a of EVIDENCE_ARCS) {
      degree.set(a.a, (degree.get(a.a) ?? 0) + 1);
      degree.set(a.b, (degree.get(a.b) ?? 0) + 1);
    }
    const distinct = new Set(EVIDENCE_ARCS.map((a) => a.shared));
    /* worst answer: mass 1, max stretch 140, widest interval */
    const f1 = 196 * 2 * Math.sqrt(1 + 140 / 56);
    const raw = f1 * Math.pow(2, Math.max(...distinct) / 12);
    const folded = Math.min(raw, 990); /* wave 136 supersede (#302) */
    const ok =
      EVIDENCE_ARCS.length === 8 &&
      EVIDENCE_ARCS.every((a) => a.shared >= 3 && a.shared <= 8) &&
      Math.max(...degree.values()) <= 3 &&
      distinct.size >= 5 &&
      folded <= 990 &&
      ["trustd", "retention", "discord"].every((id) => !degree.has(id));
    if (!ok)
      violation(
        `second-pluck interval data drifted (arcs=${EVIDENCE_ARCS.length} distinct=${[...distinct]} maxDegree=${Math.max(...degree.values())} folded=${folded.toFixed(0)})`,
        "keep EVIDENCE_ARCS at 8 arcs with shared 3-8, degree <=3, >=5 distinct shared counts so the semitone interval encoding stays legible; arcless cities ring alone",
        "app/experimental/data.ts",
      );
  });
  it("interval derives from arc.shared; echo only from firePluck, never crank", () => {
    const src = read("app/experimental/MapPage.tsx");
    const alpha = src.match(/ECHO_ALPHA = ([\d.]+)/);
    const ok =
      src.includes("const f = f1 * Math.pow(2, shared / 12);") &&
      src.includes("return Math.min(f, ECHO_CEIL_HZ);") && /* wave 136 supersede (#302) */
      src.includes("pluckTone(pk.id, pk.stretch, true, true, 1, 0," /* wave 130 supersede: loudness gainScale arg (#288) */) &&
      src.split("pluckTone(pk.id, pk.stretch, true, true, 1, 0," /* wave 130 supersede: loudness gainScale arg (#288) */).length === 2 &&
      src.includes("crankToneRef.current(h.id, 24, h.ratio, i, hits.length);") /* wave 99 supersede: temporal index/count args (#225) */ &&
      src.includes("dataset.pluckEcho") &&
      !!alpha && parseFloat(alpha[1]) <= 0.45;
    if (!ok)
      violation(
        "second-pluck wiring drifted (interval formula, echo call site, or alpha cap)",
        "keep echoHz = f1 * 2^(shared/12) saturated at ECHO_CEIL_HZ, never folded, echo passed only by firePluck (crank contour is the third arg, echo still only from firePluck), ECHO_ALPHA <= 0.45 under prediction rank-1",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("RECALL@3, the panel retrieves (wave 71)", () => {
  /* Wave 71: pool was adjacency fiction — 14/38 TOP-3 slots
     zero-shared, epsilon had one candidate, trained misses
     weighted a city never scored. Failures: zone/Index
     neighbours creep back, pool cap shrinks epsilon to a
     formality, hub floods footer, erase inverse uncaps into
     near-global collapse, learn union drops (void reopens). */
  it("retrieved pools: zero-shared only contact exception, pool 5 x9, hub <=6, erase <=3", async () => {
    const { ENTRY_TOKENS, LINKS, NODES } =
      await import("../../app/experimental/data");
    const src = read("app/experimental/MapPage.tsx");
    const cap = Number(src.match(/const RECALL_POOL = (\d+);/)?.[1]);
    const eraseCap = Number(src.match(/const ERASE_DEP_CAP = (\d+);/)?.[1]);
    const ordered = [...NODES].sort((a, b) => a.idx.localeCompare(b.idx));
    const sharedOf = (a: string, b: string) => {
      let n = 0;
      for (const t of ENTRY_TOKENS.get(b)!) if (ENTRY_TOKENS.get(a)!.has(t)) n += 1;
      return n;
    };
    const poolOf = (id: string) => {
      if (id === "contact")
        return [{ id: "skillopt", prior: 0.4 }, { id: "skills", prior: 0.28 }];
      const linked = new Set(LINKS.flatMap(([a, b]) =>
        a === id ? [b] : b === id ? [a] : []));
      return ordered
        .filter((m) => m.id !== id && m.id !== "skills" && m.id !== "contact")
        .map((m) => ({ id: m.id, shared: sharedOf(id, m.id),
          idx: ordered.indexOf(m) }))
        .filter((c) => c.shared >= 1)
        .sort((a, b) => b.shared - a.shared ||
          Number(linked.has(b.id)) - Number(linked.has(a.id)) || a.idx - b.idx)
        .slice(0, cap)
        .map((c) => ({ id: c.id,
          prior: Math.min(1, 0.25 + 0.11 * c.shared) }));
    };
    const pools = new Map(NODES.map((n) => [n.id, poolOf(n.id)]));
    const top3 = [...pools].flatMap(([id, pool]) =>
      pool.slice(0, 3).map((c) => ({ from: id, to: c.id })));
    const zeroShared = top3.filter((s) =>
      s.from !== "contact" && sharedOf(s.from, s.to) === 0);
    const hub = new Map<string, number>();
    for (const s of top3) hub.set(s.to, (hub.get(s.to) ?? 0) + 1);
    const inv = new Map<string, number>(NODES.map((n) => [n.id, 0]));
    for (const pool of pools.values())
      for (const c of pool) inv.set(c.id, (inv.get(c.id) ?? 0) + 1);
    const capped = [...inv.values()].map((n) => Math.min(n, eraseCap));
    const ok =
      cap === 5 && eraseCap === 3 &&
      top3.length === 40 && zeroShared.length === 0 &&
      [...pools.values()].filter((p) => p.length === 5).length === 9 &&
      [...pools.values()].every((p) => p.length <= 5) &&
      Math.max(...hub.values()) <= 6 &&
      [...pools].every(([id, pool]) => id === "contact" ||
        pool.every((c) => c.id !== "skills" && c.id !== "contact")) &&
      Math.max(...capped) <= 3 && (inv.get("contact") ?? 0) === 0;
    if (!ok)
      violation(
        `recall pools drifted (cap=${cap} eraseCap=${eraseCap} slots=${top3.length} zeroShared=${zeroShared.length} pool5=${[...pools.values()].filter((p) => p.length === 5).length} hubMax=${Math.max(...hub.values())})`,
        "keep RECALL_POOL 5 retrieved by shared ENTRY_TOKENS (skills/contact never candidates, contact editorial source exception), ERASE_DEP_CAP 3 so ablation never collapses the planet",
        "app/experimental/MapPage.tsx",
      );
  });
  it("prior formula, learn union at 4 call sites, answering/erase stay learn-free", () => {
    const src = read("app/experimental/MapPage.tsx");
    const ok =
      src.includes("prior: Math.min(1, 0.25 + 0.11 * c.shared)") &&
      src.includes('pool.push({ id: to, prior: 0.1 });') &&
      src.includes("relationCandidates(id, learn)") &&
      src.includes("relationCandidates(from, learn)") &&
      src.split("relationCandidates(from, learn)").length === 3 &&
      src.includes("relationCandidates(sourceId)") &&
      !src.includes("zone[(zi + 1)") &&
      !src.includes("ORDERED[(oi + 1)");
    if (!ok)
      violation(
        "recall wiring drifted (prior formula, learn union, or adjacency fiction back)",
        "keep prior min(1, 0.25 + 0.11*shared), learn union prior 0.1 passed by predict/learn/prune/chipShares only, no zone/Index neighbour pushes in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("DOWNLINK WINDOW, real passes only (wave 72)", () => {
  /* Wave 72: the satellite was a screen ellipse with fake
     pulsing arcs aimed at nothing (front arc pointed away from
     the planet, zero tier-1 cities ever reachable). It now
     flies a real orbit vector; packets mean a real pass.
     Failures: swath shrinks until tier-1 coverage dies, orbit
     basis flips so the park lands on a city / name, fake
     sin-pulse arcs return, beam draws over the open panel. */
  it("coverage recomputed from NODES: >=8 cities, tier-1 3/3, duty 8-18%, multi <=2%, park clear, first pass @GrokSet <60s", async () => {
    const { NODES } = await import("../../app/experimental/data");
    const src = read("app/experimental/MapPage.tsx");
    const num = (name: string) =>
      Number(src.match(new RegExp(`const ${name} = ([\\d.]+);`))?.[1]);
    const vec = (name: string) =>
      src.match(new RegExp(`const ${name}[^=]*= \\[([^\\]]+)\\]`))?.[1]
        .split(",").map((v) => Number(v.trim())) ?? [];
    const e1 = vec("SAT_E1"), e2 = vec("SAT_E2");
    const satR = num("SAT_R"), u0 = num("SAT_U0"), ang0 = num("SAT_ANG0");
    const rate = num("SAT_RATE"), cos = num("DOWNLINK_COS");
    const zMin = num("DOWNLINK_Z_MIN");
    const D2R = Math.PI / 180;
    const cityVec = NODES.map((n) => {
      const la = n.lat * D2R, lo = n.lon * D2R;
      return { id: n.id, tier: n.tier,
        x: Math.cos(la) * Math.sin(lo), y: Math.sin(la),
        z: Math.cos(la) * Math.cos(lo) };
    });
    const sdAt = (ang: number) => {
      const u = u0 - (ang - ang0) * rate;
      return [0, 1, 2].map((i) => Math.cos(u) * e1[i] + Math.sin(u) * e2[i]);
    };
    /* park: SW front clear sky at load / reduced motion */
    const park = sdAt(ang0);
    const parkX = satR * park[0], parkY = -satR * park[1];
    const frames = 120000;
    let yaw = 0.74, ang = ang0;
    const pitch = 0.26, cp = Math.cos(pitch), sp = Math.sin(pitch);
    const hits = new Set<string>();
    let duty = 0, multi = 0, cur = 0, passSum = 0, passN = 0;
    let firstAt = -1, firstId = "", loadTarget = false;
    for (let f = 0; f < frames; f++) {
      const sd = sdAt(ang);
      const lit: string[] = [];
      if (sd[2] > 0) {
        const cy = Math.cos(yaw), sy = Math.sin(yaw);
        for (const c of cityVec) {
          const x1 = c.x * cy + c.z * sy, z1 = -c.x * sy + c.z * cy;
          const y2 = c.y * cp - z1 * sp, z2 = c.y * sp + z1 * cp;
          if (z2 > zMin && x1 * sd[0] + y2 * sd[1] + z2 * sd[2] > cos)
            lit.push(c.id);
        }
      }
      if (f === 0) loadTarget = lit.length > 0;
      if (lit.length) {
        duty += 1; cur += 1;
        if (lit.length > 1) multi += 1;
        for (const id of lit) hits.add(id);
        if (firstAt < 0) { firstAt = f / 60; firstId = lit[0]; }
      } else if (cur) { passSum += cur; passN += 1; cur = 0; }
      yaw += 0.00042; ang += 0.0016;
    }
    const tier1 = cityVec.filter((c) => c.tier === 1);
    const meanPass = passN ? passSum / passN / 60 : 0;
    const ok =
      hits.size >= 8 &&
      tier1.every((c) => hits.has(c.id)) &&
      duty / frames >= 0.08 && duty / frames <= 0.18 &&
      multi / frames <= 0.02 &&
      meanPass >= 4 && meanPass <= 20 &&
      !loadTarget && firstId === "grokset" && firstAt > 0 && firstAt < 60 &&
      Math.abs(parkX + 1.07) < 0.05 && Math.abs(parkY - 0.62) < 0.05 &&
      park[2] > 0;
    if (!ok)
      violation(
        `downlink coverage drifted (cities=${hits.size} tier1=${tier1.filter((c) => hits.has(c.id)).length}/3 duty=${(duty / frames).toFixed(3)} multi=${(multi / frames).toFixed(4)} meanPass=${meanPass.toFixed(1)}s first=${firstId}@${firstAt.toFixed(0)}s park=(${parkX.toFixed(2)},${parkY.toFixed(2)}) loadTarget=${loadTarget})`,
        "keep the real orbit (SAT_E1 [0.8660254, 0.5, 0], SAT_U0 2.618 park SW clear sky, DOWNLINK_COS 0.9511 cos18 swath, z>0.35) so passes cover >=8 cities incl. all tier-1 at 8-18% duty, first pass @GrokSet inside a minute",
        "app/experimental/MapPage.tsx",
      );
  });
  it("constants pinned, dataset hook present, fake pulse arcs gone, panel/focus fence", () => {
    const src = read("app/experimental/MapPage.tsx");
    const alpha = src.match(/const DOWNLINK_ALPHA = ([\d.]+);/);
    const ok =
      src.includes("const SAT_R = 1.42;") &&
      src.includes("const SAT_E1: [number, number, number] = [0.8660254, 0.5, 0];") &&
      src.includes("const SAT_E2: [number, number, number] = [0, 0, 1];") &&
      src.includes("const SAT_U0 = 2.618;") &&
      src.includes("const SAT_RATE = 0.62;") &&
      src.includes("const DOWNLINK_COS = 0.9511;") &&
      src.includes("const DOWNLINK_Z_MIN = 0.35;") &&
      src.includes("const DOWNLINK_PACKETS = 3;") &&
      !!alpha && parseFloat(alpha[1]) <= 0.45 &&
      src.includes("canvas.dataset.downlink") &&
      src.includes("if (front && downlink && !selectedRef.current && !focusWithin.current)") &&
      !src.includes("now * 0.0032") &&
      !src.includes("w >= 921 ? 3.42");
    if (!ok)
      violation(
        "downlink wiring drifted (constants, dataset hook, fence, or fake arcs back)",
        "keep SAT_*/DOWNLINK_* constants as audited, dataset.downlink readout on change, beam fenced off while panel open or focus within, no sin(now*0.0032) fake signal arcs, no width-band phase split",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("DEPARTURES, next to join (wave 73)", () => {
  /* Wave 73: join order printed arrivals, never departures.
     7 of 12 real entries have ended; each names the next entry
     to join at/after its end. Failures: >= flipped to > loses
     Discord->Trustd same-month (2024.75), terminal GenPlay
     gains an invented successor, still-running or invented-span
     entries claim a departure, "successor" copy creeps in. */
  it("7 departed, 6 next-joins, GenPlay terminal, fan-in <=2, discord->trustd same month", async () => {
    const { NODES, DEPARTURES, LANE_EXCLUDED } =
      await import("../../app/experimental/data");
    const byId = new Map(NODES.map((n) => [n.id, n]));
    const expectMap: Record<string, string | null> = {
      discord: "trustd", trustd: "tutor", algoverse: "genplay",
      retention: "genplay", "ucsc-research": "orchestrade",
      vitae: "orchestrade", genplay: null,
    };
    const fan = new Map<string, number>();
    for (const next of DEPARTURES.values())
      if (next) fan.set(next, (fan.get(next) ?? 0) + 1);
    const ok =
      DEPARTURES.size === 7 &&
      [...DEPARTURES.values()].filter((v) => v !== null).length === 6 &&
      DEPARTURES.get("genplay") === null &&
      Object.entries(expectMap).every(([k, v]) => DEPARTURES.get(k) === v) &&
      [...DEPARTURES].every(([id, next]) => {
        const n = byId.get(id)!;
        return !LANE_EXCLUDED.has(id) && n.span[1] < 2026.99 &&
          (next === null ||
            (byId.get(next)!.span[0] >= n.span[1] &&
              byId.get(next)!.span[0] - n.span[1] <= 0.171));
      }) &&
      NODES.filter((n) => !LANE_EXCLUDED.has(n.id) && n.span[1] >= 2026.99)
        .every((n) => !DEPARTURES.has(n.id)) &&
      Math.max(...fan.values()) === 2 &&
      byId.get("discord")!.span[1] === byId.get("trustd")!.span[0];
    if (!ok)
      violation(
        `departures drifted (size=${DEPARTURES.size} map=${JSON.stringify([...DEPARTURES])} fanMax=${Math.max(...fan.values())})`,
        "keep DEPARTURES derived in data.ts: real entries ending before 2026.99 map to smallest span start >= end (idx tie-break), GenPlay terminal null, skills/contact excluded, still-running absent",
        "app/experimental/data.ts",
      );
  });
  it("quiet line wired under kicker, contents link grammar, no successor copy", () => {
    /* Wave 98 supersession, named: the hardcoded-present pin
       "n.span[1] < 2026.99" and the inline-Experimental line
       pins move to departuresOf(present) + the DepartureLine
       island (islands.tsx) — the authored table above survives
       via the DEPARTURES alias, and #223 covers the 2027
       table this pin could not see. Strictly stronger.
       Wave 150 supersession, named: "next to join →" pin moves
       to the handoverW arrow span (#333); label unchanged. */
    const data = read("app/experimental/data.ts");
    const page = read("app/experimental/Experimental.tsx");
    const islands = read("app/experimental/islands.tsx");
    const css = read("app/experimental/experimental.css");
    const ok =
      data.includes("export const DEPARTURES = departuresOf(AUTHORED_PRESENT)") &&
      data.includes("m.span[0] >= n.span[1]") &&
      data.includes("!n.open") &&
      data.includes("n.span[1] < present") &&
      !data.includes("n.span[1] < 2026.99") &&
      islands.includes('className="idx-departure"') &&
      islands.includes("next to join ") && islands.includes("handoverW(next.span[0] - source.span[1])") &&
      islands.includes('"last departure"') &&
      islands.includes("href={`#idx-${next.id}`}") &&
      page.includes("{!LANE_EXCLUDED.has(n.id) && <DepartureLine id={n.id} />}") &&
      !page.toLowerCase().includes("successor") &&
      !islands.toLowerCase().includes("successor") &&
      css.includes(".idx-departure{font-family:var(--mono);font-size:11px");
    if (!ok)
      violation(
        "departures wiring drifted (derivation, quiet line, anchor, or successor copy)",
        "keep departuresOf(present) beside JOIN_ORDER in data.ts (>= end, !n.open, span end < present; DEPARTURES = authored alias), DepartureLine island mounted on all 12 real entries in Experimental.tsx, one .idx-departure mono line linking #idx-<next>, label 'next to join' / 'last departure', never 'successor' (wave 98 supersedes the wave-73 hardcoded-present pin)",
        "app/experimental/Experimental.tsx",
      );
  });
});


describe("COLOPHON + STATS DELETED, no numbering (wave 73 + 2026-12-26)", () => {
  /* Wave 73 deleted the colophon counts dl + idx-stats band as
     duplicates; 2026-12-26 deslop (#206) deleted the hero stats
     block and every figure caption numeral too. Colophon globe
     stays, uncaptioned; stats print nowhere on the hero/Index. */
  it("colophon globe present without fig caption or dl counts", () => {
    const page = read("app/experimental/Experimental.tsx");
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      page.includes('className="idx-colophon"') &&
      page.includes("<ColophonGlobe />") &&
      !/Fig\. \d|FIG\. \d/.test(stripComments(page)) &&
      !page.includes("The globe, at rest.") &&
      !page.includes("<dl>") &&
      !css.includes(".idx-colophon dl") &&
      !css.includes(".idx-colophon dt") &&
      !css.includes(".idx-colophon dd");
    if (!ok)
      violation(
        "colophon counts dl / figure caption back, or colophon globe deleted with them",
        "keep idx-colophon + ColophonGlobe only, no Fig./FIG. numerals, no globe caption, no counts dl in Experimental.tsx (#206)",
        "app/experimental/Experimental.tsx",
      );
  });
  it("hero stats + idx-stats absent everywhere in JSX", () => {
    const page = expSrc();
    const map = mapSrc();
    const ok =
      !page.includes("idx-stats") &&
      !page.includes("idx-stat") &&
      !map.includes("hero-stats") &&
      !map.includes("hero-social") &&
      !map.includes("STATS.map") &&
      !map.includes("CountUp");
    if (!ok)
      violation(
        "hero stats / social row / idx-stats band restored",
        "keep hero stats, thesis/social row and idx-stats deleted from MapPage.tsx + Experimental.tsx JSX (#206); numbers live in panel/Index entries",
        "app/experimental/MapPage.tsx + Experimental.tsx",
      );
  });
});
describe("CRITICAL ANGLE pill material (wave 74)", () => {
  /* Wave 74 glass slice: pill face was a fixed .82-.86 slab at
     disc centre and a clickable-but-illegible ghost at the limb
     (op .35, title ~2.9:1 dark / 2.07 bright limb) — the inverse
     of the disc's own fresnel. Face alpha now rises toward the
     limb, element opacity snaps to a .70 floor over the clickable
     threshold, meta sheds under scale .85, pill shadows fall SE
     at k*SUN_SHADOW. Failures: floor sinks back into illegibility,
     snap eats the spatial fades (nav/panel/sheet), pointer
     threshold moves onto snapped op (bystanders un-click), or
     straight-down pill shadows return. */
  it("face fresnel + op snap constants and write-site wiring", () => {
    const map = read("app/experimental/MapPage.tsx");
    const num = (name: string) =>
      Number(map.match(new RegExp(`const ${name} = ([0-9.]+)`))?.[1]);
    const floor = num("PILL_FACE_FLOOR");
    const span = num("PILL_FACE_SPAN");
    const opFloor = num("PILL_OP_FLOOR");
    const ok =
      floor >= 0.66 &&
      floor + span <= 0.97 &&
      opFloor >= 0.7 &&
      map.includes("PILL_FACE_FLOOR + PILL_FACE_SPAN *") &&
      map.includes("(1 - clamp(q.z, 0, 1)) ** 2") &&
      map.includes('q.el.style.setProperty("--face"') &&
      map.includes('q.el.style.setProperty("--shadow-a"') &&
      map.includes('const shed = q.scale < 0.85 ? "1" : ""') &&
      map.includes("q.el.dataset.shed = shed") &&
      map.includes("PILL_OP_FLOOR + (1 - PILL_OP_FLOOR) * (q.opBase - 0.35) / 0.65") &&
      map.includes("clamp(q.op / q.opBase, 0, 1)") &&
      map.includes("q.el.style.opacity = String(writeOp)") &&
      map.includes('q.el.style.pointerEvents = q.op > 0.35 ? "auto" : "none"');
    if (!ok)
      violation(
        `critical-angle wiring drifted (faceFloor=${floor} span=${span} opFloor=${opFloor})`,
        "keep PILL_FACE_FLOOR>=.66, floor+span<=.97, PILL_OP_FLOOR>=.70 in MapPage.tsx; --face/--shadow-a written quantised in placement loop, data-shed at scale<.85, op snap on opBase with spatial-fade ratio at write site only, pointer threshold on original q.op>.35",
        "app/experimental/MapPage.tsx",
      );
  });
  it("pill CSS reads var(--face), sun-true shadows, focus pin, meta shed", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      css.includes("rgba(36,52,92,var(--face,.86))") &&
      css.includes("backdrop-filter:blur(14px)") &&
      css.includes('.globe-node[data-shed="1"] .gn-meta{display:none}') &&
      css.includes(".globe-node:focus-visible{--face:.86 !important}") &&
      css.includes("box-shadow:5.9px 8.1px 26px") &&
      css.includes("1.2px 1.6px 6px") &&
      css.includes("box-shadow:8.2px 11.3px 34px") &&
      css.includes("box-shadow:7.1px 9.7px 30px") &&
      css.includes("inset 1px 1px 0 rgba(203,234,251,.12)") &&
      !css.includes("box-shadow:0 10px 26px") &&
      !css.includes("box-shadow:0 14px 34px") &&
      !css.includes("box-shadow:0 12px 30px") &&
      css.lastIndexOf("@media (forced-colors:active){.globe-node{background:Canvas") >
        css.indexOf("rgba(36,52,92,var(--face,.86))");
    if (!ok)
      violation(
        "pill face/shadow CSS drifted (var(--face), sun offsets, focus pin, or forced-colors order)",
        "keep pill gradient stops on var(--face) with blur(14px), shadows at k*SUN_SHADOW (5.9/8.1 rest, 8.2/11.3 hover/sel, 7.1/9.7 plate, inset 1px 1px NW), data-shed + focus --face pin, forced-colors re-assert after the pill override; no straight-down pill shadow",
        "app/experimental/experimental.css",
      );
  });
});

describe("ROOTS OF THE THREAD join depth inside the glass (wave 74)", () => {
  /* Wave 74 world slice: JOIN_DEPTH (wave 66 Index dots) becomes
     radial dither roots inside the glass marble (wave 67) —
     Discord depth 0 rootless, Vitae depth 7 to r 0.38, bimodal
     strata (nobody at depth 3-4), skills/contact no join claim
     no root. Failures: invented-span entries grow roots, alpha
     climbs over the inclusion cap and roots read as cracks,
     far roots detach from their compressed inclusions, or the
     pass moves over the surface dots. */
  it("rooted set and endpoint radii recompute from JOIN_DEPTH", async () => {
    const { JOIN_DEPTH } = await import("../../app/experimental/data");
    const map = read("app/experimental/MapPage.tsx");
    const frac = Number(
      map.match(/const ROOT_MAX_DEPTH_FRAC = ([0-9.]+)/)?.[1]);
    const rooted = [...JOIN_DEPTH].filter(([, d]) => d > 0);
    const rEnd = (id: string) =>
      1 - ((JOIN_DEPTH.get(id) ?? 0) / 7) * frac;
    const ok =
      JOIN_DEPTH.get("discord") === 0 &&
      !JOIN_DEPTH.has("skills") &&
      !JOIN_DEPTH.has("contact") &&
      rooted.length === 11 &&
      Math.abs(rEnd("vitae") - 0.38) <= 0.02 &&
      Math.abs(rEnd("education") - 0.91) <= 0.02 &&
      ![...JOIN_DEPTH.values()].some((d) => d === 3 || d === 4);
    if (!ok)
      violation(
        `roots drifted (frac=${frac} rooted=${rooted.length} vitae rEnd=${rEnd("vitae")})`,
        "keep roots on JOIN_DEPTH depth>0 only (11 rooted, discord 0 rootless, skills/contact absent), ROOT_MAX_DEPTH_FRAC 0.62 so Vitae ends r0.38 and depth-1 r0.91, bimodal strata intact",
        "app/experimental/MapPage.tsx",
      );
  });
  it("root draw deleted with dot body, constants under inclusion cap", () => {
    const map = read("app/experimental/MapPage.tsx");
    const num = (name: string) =>
      Number(map.match(new RegExp(`const ${name} = ([0-9.]+)`))?.[1]);
    const ok =
      num("ROOT_ALPHA") <= num("INCL_ALPHA") &&
      num("ROOT_BEADS") === 14 &&
      /* 2026-12-26 (#206): root bead draw deleted with the dot
         body; JOIN_DEPTH derivation (previous check) remains */
      !map.includes("const jd = JOIN_DEPTH.get(n.id);") &&
      !map.includes("ROOT_ALPHA * (0.55 + 0.45 * Math.abs(p.z))") &&
      noDotBody(stripComments(map));
    if (!ok)
      violation(
        "roots draw pass drifted (alpha cap, beads, colour rule, or pass order)",
        "keep ROOT_ALPHA<=INCL_ALPHA + ROOT_BEADS 14 constants, root bead draw deleted with the dot body (#206), no dot body in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("DIRECTED EVIDENCE arc alpha skew (wave 75)", () => {
  /* Wave 75 conversation slice: evidence arcs were symmetric though
     the record has a speaking order — 6 of 8 arcs orient by span
     start, 2 same-month ties (grokset|algoverse, skillopt|
     ucsc-research) stay symmetric as the honesty proof. Alpha skews
     DIR_SKEW_MIN 0.62 -> 1.00 toward the later-joining city, ceiling
     byte-identical. Failures: skew brightens past today's ceiling,
     ties gain a direction, prediction/echo arcs inherit a skew they
     already encode, or cross-link voices skew apart. */
  it("orientation list recomputes from span starts, skew profile pinned", async () => {
    const { EVIDENCE_ARCS, NODES } = await import(
      "../../app/experimental/data");
    const map = read("app/experimental/MapPage.tsx");
    const min = Number(map.match(/const DIR_SKEW_MIN = ([0-9.]+)/)?.[1]);
    const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));
    const dirOf = (a: string, b: string) =>
      byId[a].span[0] < byId[b].span[0] ? 1
        : byId[a].span[0] > byId[b].span[0] ? -1 : 0;
    const ties = EVIDENCE_ARCS.filter(({ a, b }) => dirOf(a, b) === 0)
      .map(({ a, b }) => [a, b].sort().join("|")).sort();
    const out = new Map<string, number>(), into = new Map<string, number>();
    for (const { a, b } of EVIDENCE_ARCS) {
      const d = dirOf(a, b);
      if (!d) continue;
      const [src, sink] = d > 0 ? [a, b] : [b, a];
      out.set(src, (out.get(src) ?? 0) + 1);
      into.set(sink, (into.get(sink) ?? 0) + 1);
    }
    const ok =
      EVIDENCE_ARCS.length === 8 &&
      EVIDENCE_ARCS.filter(({ a, b }) => dirOf(a, b) !== 0).length === 6 &&
      ties.join(",") === "algoverse|grokset,skillopt|ucsc-research" &&
      out.get("education") === 2 &&
      into.get("orchestrade") === 2 &&
      [...out.values()].filter((v) => v > 1).length === 1 &&
      [...into.values()].filter((v) => v > 1).length === 1 &&
      min === 0.62 &&
      1 / min > 1.5;
    if (!ok)
      violation(
        `directed evidence drifted (min=${min} ties=${ties.join(",")})`,
        "keep 6/8 arcs orienting by span start with ties grokset|algoverse + skillopt|ucsc-research symmetric, education double source, orchestrade double sink, DIR_SKEW_MIN 0.62 (1.61x source:sink, ceiling 1.00)",
        "app/experimental/MapPage.tsx",
      );
  });
  it("dir derived from spans, skew in drawArc, prediction/echo exempt", () => {
    const map = read("app/experimental/MapPage.tsx");
    const ok =
      /* wave 80 supersede: sa/sb locals (copres derivation), echo/predict gain copres: 1 */
      map.includes("dir: (sa[0] < sb[0] ? 1") &&
      map.includes(": sa[0] > sb[0] ? -1 : 0)") &&
      map.includes("const skew = arc.dir === 0 ? 1") &&
      map.includes("DIR_SKEW_MIN + (1 - DIR_SKEW_MIN) *") &&
      map.includes("(arc.dir > 0 ? t : 1 - t)") &&
      map.includes("alpha * taper * clear * neckFade * skew") &&
      (map.match(/cross: false, shared: 0, dir: 0, copres: 1/g) ?? []).length === 2 &&
      /* #319 supersede: echo alpha graded by shared, exemption intent unchanged */
      map.includes("drawArc({ ...arc, dir: 0, copres: 1 }, LOUD, echoAlphaOf(partner.shared)");
    if (!ok)
      violation(
        "directed skew wiring drifted (derivation, drawArc factor, or exemptions)",
        "derive dir from byId span[0] comparison (never assume EVIDENCE_ARCS order), skew factor DIR_SKEW_MIN+(1-DIR_SKEW_MIN)*t' inside drawArc so cross strands skew together, prediction arcs dir:0 (both sites), pluck echo dir:0",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THROW HOT latched spin temperature (wave 75)", () => {
  /* Wave 75 gesture slice: spinTemp only flattened prediction
     alphas; QUERY always sampled at T=0.85 however the planet was
     caught. Temp now latches at candidate creation (pointer +
     keyboard Q — latch-at-arm would lose half the heat to the
     450ms fuse cooling) and T = 0.85*(1+latched). Cold path
     byte-identical: keyboard/reduced-motion never heat spinTemp.
     Failures: latch moves to armQuery, mapping reverts to
     0.7+1.3s re-tuning every ordinary QUERY, or fan/commit
     distributions diverge. */
  it("cold distribution identical, hot flattens, mapping pinned", () => {
    const map = read("app/experimental/MapPage.tsx");
    const T = Number(map.match(/QUERY_TEMP = ([0-9.]+)/)?.[1]);
    const dist = (temp: number) => {
      const logits = [0, 0.3, 0.6, 0.9, 1.2, 1.5].map((d) =>
        (-2.3 * d) / (T * (1 + temp)));
      const peak = Math.max(...logits);
      const exps = logits.map((l) => Math.exp(l - peak));
      const total = exps.reduce((a, b) => a + b, 0);
      return exps.map((e) => e / total);
    };
    const cold = dist(0), hot = dist(1);
    const entropy = (p: number[]) =>
      -p.reduce((a, x) => a + x * Math.log(x), 0);
    const ok =
      T === 0.85 &&
      map.includes("(QUERY_TEMP * (1 + temp))") &&
      !map.includes("0.7 + 1.3") &&
      Math.abs(Math.max(...cold) - 0.56) < 0.01 &&
      Math.abs(Math.max(...hot) - 0.366) < 0.01 &&
      entropy(hot) > entropy(cold) + 0.3 &&
      Math.abs(cold.reduce((a, b) => a + b, 0) - 1) < 1e-9;
    if (!ok)
      violation(
        `throw-hot mapping drifted (T=${T} coldMax=${Math.max(...cold)} hotMax=${Math.max(...hot)})`,
        "keep T = QUERY_TEMP*(1+temp) with QUERY_TEMP 0.85 so cold QUERY is byte-identical (p-max .560) and fully hot flattens to p-max .366; never 0.7+1.3s",
        "app/experimental/MapPage.tsx",
      );
  });
  it("latch at both candidate creations, never at arm, both callers threaded", () => {
    const map = read("app/experimental/MapPage.tsx");
    const arm = map.slice(map.indexOf("const armQuery"),
      map.indexOf("const commitQuery"));
    const ok =
      (map.match(/temp: spinTemp\.current/g) ?? []).length === 2 &&
      !arm.includes("spinTemp") &&
      (map.match(/queryDistribution\(entries, q\.qx, q\.qy, R, q\.temp\)/g) ?? []).length === 2 &&
      map.includes("canvasRef.current.dataset.queryTemp = q.temp.toFixed(3)") &&
      map.includes("(0.25 + 0.6 * prog) * (1 + 0.5 * q.temp)");
    if (!ok)
      violation(
        "throw-hot latch wiring drifted (creation latch, arm, or callers)",
        "latch temp: spinTemp.current at BOTH candidate creations (pointer + keyboard Q), never in armQuery (fuse cooling halves heat), thread q.temp at fan + commitQuery, dataset.queryTemp readout on arm",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("TWO-FINGER CRANK, touch gets the calendar (#179)", () => {
  /* Wave 76: the crank was wheel-only; touch pinch zoomed and
     one finger spun, so phone visitors never saw the years
     move. Two fingers sliding sideways now crank through the
     same crankTo writer as wheel and [ ]. Failures: a second
     direct year writer diverging (plucks/dataset), the 12px
     latch dropping so pinch and crank fight, vertical
     centroid stealing pan-y scroll, zoom moving while
     cranking, latch surviving pointer end, or cranking under
     an open panel/menu. */
  it("crankTo is sole writer besides ease-home; all verbs route through it", () => {
    const src = read("app/experimental/MapPage.tsx");
    const writers = src.match(/crank\.current\.year =/g) ?? [];
    const ok =
      writers.length === 3 && /* #215: + lifecycle present-raise */
      src.includes("const crankTo = useCallback((toIn: number) => {") &&
      src.includes("crankTo(clamp(from + dy * CRANK_RATE, POP_T0, presentRef.current))") && /* #215 */
      src.includes("crankTo(crank.current.year + (cx - pm.lastCx) * CRANK_TOUCH_RATE)") &&
      src.includes('e.key === "]" ? CRANK_KEY_STEP : -CRANK_KEY_STEP') &&
      src.includes("const CRANK_TOUCH_RATE = 0.0036;") &&
      src.includes("const CRANK_KEY_STEP = 0.12;");
    if (!ok)
      violation(
        `two-finger crank writers drifted (writers=${writers.length})`,
        "keep crankTo the sole crank-year writer besides idle ease-home and the lifecycle present-raise (#215); wheel, centroid-x slide (0.0036yr/px) and [ ] (-/+0.12yr) all route through crankTo (MapPage.tsx)",
        "app/experimental/MapPage.tsx",
      );
  });
  it("12px latch, centroid-x only, zoom frozen, resets + fences", () => {
    const src = read("app/experimental/MapPage.tsx");
    const twoStart = src.indexOf("if (pointers.current.size === 2) {");
    const two = src.slice(twoStart, src.indexOf("const { R } = geom();", twoStart));
    const resets = src.match(/pinchMode\.current\.mode = "";/g) ?? [];
    const pinchResets = src.match(/lastPinch\.current = 0;/g) ?? [];
    const ok =
      src.includes("const CRANK_LATCH_PX = 12;") &&
      two.includes("const cx = (a.x + b.x) / 2;") &&
      /* #238: centroid-y exists once, as the pinch zoom anchor;
         crank still reads centroid-x only */
      (two.match(/\(a\.y \+ b\.y\) \/ 2/g) ?? []).length === 1 &&
      two.includes("zoomAnchor((cx - pinchRect.left - g.cx) / g.R,") &&
      !/cy0|lastCy/.test(two) &&
      two.includes("Math.max(dd, dcx) >= CRANK_LATCH_PX") &&
      two.includes('pm.mode = dd >= dcx ? "pinch" : "crank";') &&
      (two.match(/rot\.current\.zoom =/g) ?? []).length === 1 &&
      two.includes('if (pm.mode === "pinch")') &&
      two.includes('else if (pm.mode === "crank" &&') &&
      two.includes("!selectedRef.current && !menuOpenRef.current") &&
      resets.length === pinchResets.length && resets.length >= 4 &&
      src.includes('e.key === "[" || e.key === "]") &&') &&
      src.includes("!selectedRef.current && !menuOpenRef.current) {\n        /* [ ] crank");
    if (!ok)
      violation(
        `two-finger crank latch drifted (resets=${resets.length}/${pinchResets.length})`,
        "keep CRANK_LATCH_PX 12 (distance-dominant=pinch, centroid-x-dominant=crank), centroid-x only never vertical (pan-y owns y), zoom written only in pinch mode, latch reset wherever lastPinch resets, no crank with panel/menu open (MapPage.tsx)",
        "app/experimental/MapPage.tsx",
      );
  });
});


describe("EVIDENCE SHALLOWS wiring deleted, constants fenced (#180 + 2026-12-26)", () => {
  /* Superseded 2026-12-26 (#206): caustic shallows draw deleted
     with the dot body. Constants/corridor precompute stay fenced
     at audited values; no shelf, no draw consumption. */
  it("constants pinned, shelf + draw absent, clamp at init only", () => {
    const map = read("app/experimental/MapPage.tsx");
    const ok =
      map.includes("const CAUSTIC_ALPHA = 0.12;") &&
      map.includes("const CAUSTIC_SIGMA = 0.05;") &&
      map.includes("const CAUSTIC_FLOOR = 0.30;") &&
      map.includes("const CAUSTIC_W_MAX = 0.60;") &&
      !map.includes("const shelf =") &&
      map.includes("const caustW = Math.min(CAUSTIC_W_MAX,") &&
      map.includes("const corridor = causticCorridor(x, y, z);") &&
      map.split("causticCorridor(").length === 2 &&
      !map.includes("if (d.caustW > 0.02) {") &&
      !map.includes("const caust = CAUSTIC_ALPHA") &&
      noDotBody(stripComments(map));
    if (!ok)
      violation(
        "evidence shallows draw restored or constants drifted",
        "keep CAUSTIC_ALPHA 0.12 SIGMA 0.05 FLOOR 0.30 W_MAX 0.60, shelf deleted, caustW clamped at init only, no caustic draw/dot body in MapPage.tsx (#206)",
        "app/experimental/MapPage.tsx",
      );
  });
});
describe("THIRD VOICE mediator footer (#181)", () => {
  /* Wave 77: compare was strictly dyadic though multi-party
     conversation is the @GrokSet thesis. Failures: max
     scoring letting a one-sided hub in, gate lowered so
     closed dyads get rescued, skills/contact entering the
     pool or either side, mediator chip losing keyboard
     focus on swap (key change unmounts the button), footer
     growing instead of shrinking 3 chips -> 1. The audit
     runs the real mediatorOf so mutations move it. */
  it("66-pair audit: 32 gated, demos exact, islands honest", async () => {
    const { ENTRY_TOKENS, NODES, mediatorOf } =
      await import("../../app/experimental/data");
    const real = NODES.map((n) => n.id)
      .filter((id) => id !== "skills" && id !== "contact");
    const sharedOf = (a: string, b: string) => {
      let n = 0;
      for (const t of ENTRY_TOKENS.get(b)!)
        if (ENTRY_TOKENS.get(a)!.has(t)) n += 1;
      return n;
    };
    const bestMin = (a: string, b: string) => Math.max(...real
      .filter((id) => id !== a && id !== b)
      .map((id) => Math.min(sharedOf(a, id), sharedOf(b, id))));
    let pairs = 0, gated = 0, at1 = 0, at3 = 0, retention = 0;
    let poolLeak = 0;
    for (let i = 0; i < real.length; i++)
      for (let j = i + 1; j < real.length; j++) {
        pairs++;
        const m = mediatorOf(real[i], real[j]);
        if (m) {
          gated++;
          if (m === "skills" || m === "contact") poolLeak++;
          if (real[i] === "retention" || real[j] === "retention")
            retention++;
        }
        if (bestMin(real[i], real[j]) >= 1) at1++;
        if (bestMin(real[i], real[j]) >= 3) at3++;
      }
    const ok =
      pairs === 66 && gated === 32 && at1 === 58 && at3 === 6 &&
      mediatorOf("grokset", "education") === "algoverse" &&
      mediatorOf("skillopt", "algoverse") === "grokset" &&
      mediatorOf("orchestrade", "genplay") === "trustd" &&
      mediatorOf("orchestrade", "vitae") === null &&
      retention === 1 && poolLeak === 0 &&
      mediatorOf("skills", "grokset") === null &&
      mediatorOf("grokset", "contact") === null &&
      mediatorOf("skills", "contact") === null;
    if (!ok)
      violation(
        `third voice audit drifted (pairs=${pairs} gated=${gated} at1=${at1} at3=${at3} retention=${retention} poolLeak=${poolLeak} groksetXeducation=${mediatorOf("grokset", "education")} orchestradeXvitae=${mediatorOf("orchestrade", "vitae")})`,
        "keep MEDIATOR_MIN_SHARED 2, min(sharedA,sharedB) scoring tie sum-desc, real-12 pool, both-sides-real fence in data.ts mediatorOf",
        "app/experimental/data.ts",
      );
  });
  it("wiring: gate pinned, lone chip share [1], stable mediator key", () => {
    const data = read("app/experimental/data.ts");
    const map = read("app/experimental/MapPage.tsx");
    const ok =
      data.includes("export const MEDIATOR_MIN_SHARED = 2;") &&
      data.includes("const min = Math.min(sharedA, sharedB);") &&
      data.includes("if (REPLY_EXCLUDED.has(a) || REPLY_EXCLUDED.has(b)) return null;") &&
      map.includes("? mediatorOf(sel.id, compareId) : null;") &&
      map.includes(": mediator ? [mediator]") &&
      map.includes(": mediator ? [1]") &&
      map.includes('key={mediator ? "mediator" : tid}') &&
      map.includes("instead of ${byId[compareId].title}");
    if (!ok)
      violation(
        "third voice wiring drifted (gate/min-scoring/fence/share/key/aria)",
        "keep mediator branch in chipTargets/chipShare ([mediator]/[1]), stable key=\"mediator\" focus fence, instead-of aria-label in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("NON-SEQUITUR SEAMS join-order borders (#182)", () => {
  /* Wave 78: the Index braid claimed one continuous conversation
     while 6 of 11 consecutive join-order turns share zero
     vocabulary. Failures: seam derivation creeping across the
     finale boundary (orchestrade->skills / skills->contact are
     non-events), strong threshold lowered so one-word threads
     read as evidence joins, seam living only in the braid (hidden
     <=920), a hue/copy/control sneaking in with the border. The
     audit recomputes from real ENTRY_TOKENS + JOIN_ORDER and
     cross-checks the exported SEAM_SHARED map. */
  it("11 seams trimodal {0:6, 1:2, strong:3}, finale fenced out", async () => {
    const { ENTRY_TOKENS, JOIN_ORDER, SEAM_SHARED, SEAM_STRONG_MIN } =
      await import("../../app/experimental/data");
    const recomputed = new Map<string, number>();
    for (let i = 0; i < JOIN_ORDER.length - 1; i++) {
      const a = ENTRY_TOKENS.get(JOIN_ORDER[i])!;
      const b = ENTRY_TOKENS.get(JOIN_ORDER[i + 1])!;
      let shared = 0;
      for (const t of a) if (b.has(t)) shared += 1;
      recomputed.set(JOIN_ORDER[i], shared);
    }
    const vals = [...SEAM_SHARED.values()];
    const strong = [...SEAM_SHARED.entries()]
      .filter(([, v]) => v >= SEAM_STRONG_MIN).map(([k]) => k).sort();
    const ok =
      SEAM_SHARED.size === 11 &&
      vals.filter((v) => v === 0).length === 6 &&
      vals.filter((v) => v === 1).length === 2 &&
      vals.filter((v) => v >= SEAM_STRONG_MIN).length === 3 &&
      SEAM_STRONG_MIN === 3 &&
      strong.join(",") === "genplay,grokset,skillopt" &&
      SEAM_SHARED.get("grokset") === 8 &&
      SEAM_SHARED.get("skillopt") === 5 &&
      SEAM_SHARED.get("genplay") === 6 &&
      !SEAM_SHARED.has("orchestrade") &&
      !SEAM_SHARED.has("skills") && !SEAM_SHARED.has("contact") &&
      [...recomputed.entries()].every(([k, v]) => SEAM_SHARED.get(k) === v);
    if (!ok)
      violation(
        `seam audit drifted (size=${SEAM_SHARED.size} zeros=${vals.filter((v) => v === 0).length} ones=${vals.filter((v) => v === 1).length} strong=${strong.join(",")} min=${SEAM_STRONG_MIN})`,
        "derive SEAM_SHARED over consecutive JOIN_ORDER pairs only (finale fenced), SEAM_STRONG_MIN = ARC_MIN_SHARED = 3 in data.ts",
        "app/experimental/data.ts",
      );
  });
  it("wiring: seam classes on Entry, border/gap CSS, no hue", () => {
    const exp = read("app/experimental/Experimental.tsx");
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      exp.includes("const seam = SEAM_SHARED.get(n.id);") &&
      exp.includes('seam === 0 ? " seam-0"') &&
      exp.includes('seam >= SEAM_STRONG_MIN ? " seam-strong" : " seam-1"') &&
      css.includes(".idx-entry.seam-0{border-bottom:1px dashed var(--line2);margin-bottom:18px}") &&
      css.includes(".idx-entry.seam-1{border-bottom-color:color-mix(in srgb,var(--line) 45%,transparent)}") &&
      /* wave 122 supersede (#272): strong seams grade alpha by
         --seam-t, t=1 reproduces the flat ink exactly */
      css.includes(".idx-entry.seam-strong{border-bottom:3px double color-mix(in srgb,var(--line2) calc(55% + 45%*var(--seam-t,1)),transparent)}") &&
      css.includes(".idx-entry.plate.seam-strong{border-bottom-color:rgba(238,248,255,calc(.55*(.55 + .45*var(--seam-t,1))))}");
    if (!ok)
      violation(
        "seam wiring drifted (class derivation or border/gap rules)",
        "keep seam-0 dashed+18px / seam-1 faded / seam-strong double in experimental.css, class from SEAM_SHARED in Experimental.tsx Entry",
        "app/experimental/experimental.css",
      );
  });
});

describe("PALM MUTE ocean damp (#183)", () => {
  /* Wave 78: a rung city + echo partners could not be stopped —
     sound was the only verb with no inverse. Failures: pluck
     voices routing back to destination (mute ramps an empty bus),
     ocean fence dropping so pill taps mute instead of opening,
     crank tones getting muted/chorded, bus restored early letting
     decaying voices back in, keyboard ArrowUp re-plucking over
     the ring, mute eating the drag/backchannel/QUERY arming. */
  it("wiring: bus routing, ocean fence, 80ms ramp, keyboard parity", () => {
    const map = read("app/experimental/MapPage.tsx");
    const ok =
      /* wave 80 supersede: shared pluckBus -> per-generation
         pluckBuses, reset-to-1 deleted, mute ramps all (#187) */
      map.includes("const pluckBuses = useRef<") &&
      map.includes("gen.connect(ac.destination);") &&
      map.includes("panner.connect(gen ?? ac.destination);") /* wave 116 supersede: gain->panner->bus, gain.connect is fallback only (#260) */ &&
      map.includes("pluckTone(pk.id, pk.stretch, true, true, 1, 0," /* wave 130 supersede: loudness gainScale arg (#288) */) &&
      map.includes("crankToneRef.current(h.id, 24, h.ratio, i, hits.length);") /* wave 99 supersede: temporal index/count args (#225) */ &&
      !map.includes("gain.setValueAtTime(1, t)") &&
      map.includes("g.gain.gain.linearRampToValueAtTime(0, t + 0.08);") &&
      map.includes("if (pluckSpring.current) pluckSpring.current.t0 -= 500;") &&
      map.includes("pluckEcho.current = null;") &&
      map.includes("cv.dataset.pluckMute = ringing.id;") &&
      map.includes("if (!onPill && ringingRef.current &&") &&
      map.includes("performance.now() < ringingRef.current.until) mutePluck();") &&
      map.includes("if (ringingRef.current?.id === n.id &&") &&
      map.includes("palmMutedKey.current = n.id;");
    if (!ok)
      violation(
        "palm mute wiring drifted (bus/fence/ramp/keyboard)",
        "keep pluck+echo on per-generation pluckBuses (crank two-arg on destination, no reset-to-1), ocean-only fence, 80ms ramp over all generations, dataset.pluckMute, ArrowUp mute parity in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
  it("ring window exact: 1200 + echoSpanMs (max 2060), degree <= 3 (#264, wave 120 supersedes)", async () => {
    const { EVIDENCE_ARCS } = await import("../../app/experimental/data");
    const map = read("app/experimental/MapPage.tsx");
    const degree = new Map<string, number>();
    for (const arc of EVIDENCE_ARCS) {
      degree.set(arc.a, (degree.get(arc.a) ?? 0) + 1);
      degree.set(arc.b, (degree.get(arc.b) ?? 0) + 1);
    }
    const maxDegree = Math.max(...degree.values());
    /* wave 120: span = max onset, algoverse 860 (8,4,3 partners),
       so the window max is 1200+860=2060, was 2000 */
    const spanOf = (id: string) => Math.max(...EVIDENCE_ARCS
      .filter((a) => a.a === id || a.b === id)
      .map((a) => a.shared).sort((x, y) => y - x)
      .map((sh, k) => k * 160 + 720 - 60 * sh));
    const maxSpan = Math.max(...[...degree.keys()].map(spanOf));
    const ok =
      maxDegree <= 3 && maxSpan === 860 && 1200 + maxSpan === 2060 &&
      map.includes("until: performance.now() + 1200 +") &&
      map.includes("(partners.length && !reduced.current ? echoSpanMs(partners)") &&
      map.includes(": ECHO_STEP_MS * Math.max(0, partners.length - 1)),");
    if (!ok)
      violation(
        `palm mute ring window drifted (maxDegree=${maxDegree})`,
        "ringingRef.until = now + 1200 + echoSpanMs (non-RM) / step-only (RM) in firePluck (#264, wave 120), echo degree <= 3, max window 2060",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("ERRATIC ISLETS co-author fringe (#184)", () => {
  /* Wave 79: the two papers are the only multi-author cities
     but their islands looked solo. Failures: bead count
     drifting from authors - 1 (a solo city trailing islets, a
     co-author dropped), shrink-only placement stranding beads
     in the SkillOptimizer contact/discord wedge under the
     0.30 clearance gate, rejection stacking a bead on the
     next bead's base bearing, ring sinking to the coast,
     alpha climbing past the inclusion ceiling, square root
     beads escaping to the surface. The audit parses the
     shipped constants and replays the placement from real
     lat/lon/authors, so mutating a constant moves it. */
  it("placement replay: 8/7 beads, ring/clearance/bead floors hold", async () => {
    const { NODES } = await import("../../app/experimental/data");
    const map = read("app/experimental/MapPage.tsx");
    const num = (name: string) =>
      Number(map.match(new RegExp(`const ${name} = ([0-9.]+);`))?.[1]);
    const alpha = num("ERRATIC_ALPHA");
    const clearGate = num("ERRATIC_CLEAR");
    const ringMin = num("ERRATIC_RING_MIN");
    const ringMax = num("ERRATIC_RING_MAX");
    const beadGate = num("ERRATIC_BEAD_MIN");
    const tries = Number(
      map.match(/for \(let k = 0; k < (\d+) && !found; k\+\+\)/)?.[1]);
    const D2R = Math.PI / 180;
    const vec = (lat: number, lon: number) => ({
      x: Math.cos(lat * D2R) * Math.sin(lon * D2R),
      y: Math.sin(lat * D2R),
      z: Math.cos(lat * D2R) * Math.cos(lon * D2R),
    });
    const V = Object.fromEntries(NODES.map((n) => [n.id, vec(n.lat, n.lon)]));
    const ang = (a: typeof V[string], b: typeof V[string]) =>
      Math.acos(Math.min(1, Math.max(-1, a.x * b.x + a.y * b.y + a.z * b.z)));
    const GA = Math.PI * (3 - Math.sqrt(5));
    const counts = new Map<string, number>();
    let minClear = Infinity, minBead = Infinity, rejections = 0;
    let allFound = true, ringsOk = true;
    for (const n of NODES) {
      if (!n.authors) { counts.set(n.id, 0); continue; }
      const count = n.authors.split(", ").length - 1;
      const c = V[n.id];
      const el = Math.hypot(c.z, c.x) || 1;
      const east = { x: c.z / el, y: 0, z: -c.x / el };
      const north = {
        x: c.y * east.z - c.z * east.y,
        y: c.z * east.x - c.x * east.z,
        z: c.x * east.y - c.y * east.x,
      };
      const placed: (typeof c)[] = [];
      for (let i = 0; i < count; i++) {
        let found: { v: typeof c; ring: number; k: number } | null = null;
        for (let k = 0; k < tries && !found; k++) {
          const bearing = (i + k) * GA;
          const dx = Math.cos(bearing) * east.x + Math.sin(bearing) * north.x;
          const dy = Math.cos(bearing) * east.y + Math.sin(bearing) * north.y;
          const dz = Math.cos(bearing) * east.z + Math.sin(bearing) * north.z;
          for (let ring = ringMax; ring >= ringMin - 1e-9; ring -= 0.01) {
            const v = {
              x: Math.cos(ring) * c.x + Math.sin(ring) * dx,
              y: Math.cos(ring) * c.y + Math.sin(ring) * dy,
              z: Math.cos(ring) * c.z + Math.sin(ring) * dz,
            };
            const clear = Math.min(...NODES
              .filter((m) => m.id !== n.id)
              .map((m) => ang(v, V[m.id])));
            const beadMin = placed.length
              ? Math.min(...placed.map((q) => ang(v, q))) : Infinity;
            if (clear >= clearGate && beadMin >= beadGate) {
              found = { v, ring, k };
              if (clear < minClear) minClear = clear;
              if (beadMin < minBead) minBead = beadMin;
              break;
            }
          }
        }
        if (!found) { allFound = false; continue; }
        if (found.k > 0) rejections++;
        if (found.ring < 0.38 - 1e-9 || found.ring > 0.52 + 1e-9)
          ringsOk = false;
        placed.push(found.v);
      }
      counts.set(n.id, placed.length);
    }
    const solo = NODES.filter((n) => !n.authors);
    const ok =
      counts.get("skillopt") === 8 && counts.get("grokset") === 7 &&
      solo.length === 12 && solo.every((n) => counts.get(n.id) === 0) &&
      allFound && ringsOk && rejections >= 2 &&
      minClear >= 0.30 && minClear < 0.32 &&
      minBead >= 0.15 && alpha <= 0.16 && alpha > 0 &&
      clearGate === 0.30 && ringMin === 0.38 && ringMax === 0.46;
    if (!ok)
      violation(
        `erratic placement drifted (skillopt=${counts.get("skillopt")} grokset=${counts.get("grokset")} allFound=${allFound} ringsOk=${ringsOk} rejections=${rejections} minClear=${minClear.toFixed(3)} minBead=${minBead.toFixed(3)} alpha=${alpha})`,
        "keep bearing rejection (bearing + k*golden, ring shrink 0.46->0.38) with ERRATIC_CLEAR 0.30 / ERRATIC_BEAD_MIN 0.15 / ERRATIC_ALPHA <=0.16 in MapPage.tsx ERRATICS",
        "app/experimental/MapPage.tsx",
      );
  });
  it("wiring: count from authors, round knots, pass under arcs", () => {
    const map = read("app/experimental/MapPage.tsx");
    const drawAt = map.indexOf("for (const e of ERRATICS)");
    const arcsAt = map.indexOf("/* arcs — the cross-links");
    const dotsAt = map.indexOf("for (const d of DOTS)");
    const ok =
      map.includes('const count = n.authors.split(", ").length - 1;') &&
      map.includes("const bearing = (i + k) * ERRATIC_GOLDEN;") &&
      map.includes("if (clear >= ERRATIC_CLEAR && beadMin >= ERRATIC_BEAD_MIN)") &&
      map.includes("[1.7, 1.85, 2.0].map((r, j)") &&
      map.includes("const d = 0.012;") &&
      map.includes("ERRATIC_ALPHA * clamp(p.z / 0.35, 0.35, 1)") &&
      map.includes("knot.r * R / 340") &&
      dotsAt >= 0 && drawAt > dotsAt && arcsAt > drawAt;
    if (!ok)
      violation(
        "erratic wiring drifted (count/bearing/knot/alpha/pass order)",
        "keep authors-1 count, golden bearing rejection, round 3-bead knots r 1.7/1.85/2.0 at R/340 within 0.012 rad, flat alpha under 0.16 cap, draw after DOTS before arcs in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("OVERLAP BRACKETS + figure sequence (#185)", () => {
  /* Wave 79: the transcript Index never printed overlap
     notation, and its four figures carried three numbering
     logics (FIG. 00 printed twice + false PLATE 1/1, lanes
     FIG. 01, engagement Fig. 01.2 by entry idx, colophon
     Fig. 06 by section — Figs. 02-05 nonexistent). Failures:
     bracket derivation creeping onto the invented-span finale,
     segment geometry drifting off LANE_DOMAIN, a legend/label
     added to explain it, figure numbers duplicating or
     skipping again. Audit recomputes from real spans. */
  it("12 brackets at audited span positions, finale fenced", async () => {
    const { LANE_DOMAIN, LANE_EXCLUDED, NODES, SPAN_BRACKET } =
      await import("../../app/experimental/data");
    const [t0, t1] = LANE_DOMAIN;
    const near = (a: number, b: number) => Math.abs(a - b) < 0.05;
    const spot = (id: string, top: number, height: number) => {
      const b = SPAN_BRACKET.get(id);
      return !!b && near(b.top, top) && near(b.height, height);
    };
    const ok =
      SPAN_BRACKET.size === 12 &&
      !SPAN_BRACKET.has("skills") && !SPAN_BRACKET.has("contact") &&
      LANE_DOMAIN[0] === 2024.5 && LANE_DOMAIN[1] === 2027.0 &&
      spot("discord", 3.2, 6.8) && spot("education", 6.8, 92.8) &&
      spot("tutor", 30, 69.6) && spot("grokset", 36.8, 62.8) &&
      spot("vitae", 60, 20) && spot("orchestrade", 83.2, 16.4) &&
      NODES.filter((n) => !LANE_EXCLUDED.has(n.id)).every((n) => {
        const b = SPAN_BRACKET.get(n.id)!;
        return near(b.top, ((n.span[0] - t0) / (t1 - t0)) * 100) &&
          near(b.height, ((n.span[1] - n.span[0]) / (t1 - t0)) * 100) &&
          b.top >= 0 && b.top + b.height <= 100.05;
      });
    if (!ok)
      violation(
        `span bracket audit drifted (size=${SPAN_BRACKET.size} discord=${JSON.stringify(SPAN_BRACKET.get("discord"))} education=${JSON.stringify(SPAN_BRACKET.get("education"))} orchestrade=${JSON.stringify(SPAN_BRACKET.get("orchestrade"))})`,
        "derive SPAN_BRACKET from real spans on LANE_DOMAIN [2024.5,2027] excluding LANE_EXCLUDED finale in data.ts — 12 brackets, no hardcoded percents",
        "app/experimental/data.ts",
      );
  });
  it("wiring: brackets + figure numerals deleted, captions plain", () => {
    const exp = read("app/experimental/Experimental.tsx");
    const figs = [...stripComments(exp).matchAll(/Fig\. (\d\d)|FIG\. (\d\d)/g)]
      .map((m) => m[1] ?? m[2]);
    const ok =
      /* 2026-12-26 deslop (#206): overlap brackets + all figure
         numerals deleted; SPAN_BRACKET derivation (previous
         check) remains, captions print without numbers */
      !exp.includes("SPAN_BRACKET.has(n.id)") &&
      !exp.includes('className="idx-bracket"') &&
      figs.length === 0 &&
      !exp.includes("PLATE 1 / 1") &&
      exp.includes("<figcaption>Grok posts vs. comparison, engagement difference (track = 40%)</figcaption>") && /* wave 136 supersede: caption gains axis, still no numeral (#303) */
      !exp.includes("<figcaption>Self-portrait, in profile.");
    if (!ok)
      violation(
        `bracket/figure numbering restored (figs=${figs.join(",")})`,
        "keep overlap brackets + FIG./Fig. numerals deleted (#206), engagement caption plain, no PLATE 1/1 in Experimental.tsx; SPAN_BRACKET derivation stays in data.ts",
        "app/experimental/Experimental.tsx",
      );
  });
});

describe("NEVER IN THE ROOM co-presence arcs (#186)", () => {
  /* Wave 80: all 8 evidence arcs drew as the same presence,
     but co-presence is categorical — 5 nested, 0.50, 0.22, and
     orchestrade-vitae exactly 0 (Vitae ended 2026.50,
     Orchestrade joined 2026.58: shared merge vocabulary across
     a gap is memory, not presence). Failures: copres hardcoded
     per-arc instead of derived from spans, floor raised until
     the dimming vanishes, beading leaking onto partial-overlap
     strands or reading as dash (predicted), echo/prediction
     arcs dimmed though they ring now. Audit recomputes copres
     from real spans. */
  it("copresence recomputed from spans: 5x1, 0.50, 0.22, 0 beaded", async () => {
    const { EVIDENCE_ARCS, NODES } =
      await import("../../app/experimental/data");
    const byId = new Map(NODES.map((n) => [n.id, n]));
    const copres = EVIDENCE_ARCS.map(({ a, b }) => {
      const sa = byId.get(a)!.span, sb = byId.get(b)!.span;
      const overlap = Math.max(0,
        Math.min(sa[1], sb[1]) - Math.max(sa[0], sb[0]));
      return {
        id: `${a}|${b}`,
        v: Math.min(1, Math.max(0, overlap /
          Math.min(sa[1] - sa[0], sb[1] - sb[0]))),
      };
    });
    const sorted = copres.map((c) => c.v).sort((x, y) => x - y);
    const zeros = copres.filter((c) => c.v === 0).map((c) => c.id);
    const near = (a: number, b: number) => Math.abs(a - b) < 0.005;
    const ok =
      copres.length === 8 &&
      near(sorted[0], 0) && near(sorted[1], 0.22) &&
      near(sorted[2], 0.5) &&
      sorted.slice(3).every((v) => near(v, 1)) &&
      zeros.length === 1 && zeros[0] === "orchestrade|vitae";
    if (!ok)
      violation(
        `co-presence audit drifted (${copres.map((c) => `${c.id}=${c.v.toFixed(3)}`).join(" ")})`,
        "copres = clamp(span overlap / shorter span, 0, 1) derived in ARCS from real spans — 5 nested at 1, ucsc-research-algoverse 0.50, orchestrade-genplay 0.22, orchestrade|vitae exactly 0",
        "app/experimental/MapPage.tsx",
      );
  });
  it("wiring: floor 0.45, bead only at zero, echo/predict copres 1", () => {
    const map = read("app/experimental/MapPage.tsx");
    const ok =
      map.includes("const COPRES_FLOOR = 0.45;") &&
      map.includes("copres: clamp(overlap /") &&
      map.includes("const copresF = COPRES_FLOOR +") &&
      map.includes("(1 - COPRES_FLOOR) * arc.copres;") &&
      map.includes("alpha * taper * clear * neckFade * skew * copresF") &&
      map.includes("if (prev && arc.copres === 0 && i % 3 === 2)") &&
      map.includes("drawArc({ ...arc, dir: 0, copres: 1 }") &&
      (map.match(/dir: 0, copres: 1/g) ?? []).length === 3;
    if (!ok)
      violation(
        "co-presence wiring drifted (floor/bead/echo-predict override)",
        "keep COPRES_FLOOR 0.45 alpha factor (ceiling byte-identical), beading skip i%3===2 gated on arc.copres === 0 exactly, echo + both prediction arcs copres: 1 in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("BARGE-IN DUCKING per-generation buses (#187)", () => {
  /* Wave 80: one shared pluckBus + reset-to-1 meant a second
     pluck while the first rang stacked both at full gain (and
     un-muted a palm-muted ring). Interruption is gain staging:
     the interrupted generation yields to the reply decay
     0.625. Failures: shared bus creeping back, reset-to-1
     restoring ringing voices, duck factor drifting to 1
     (no yield) or 0 (palm mute's verb), mute silencing only
     the latest generation, crank tones ducking (calendar is
     not a speaker), unbounded generations on rapid plucking.
     Audio is unprovable headless — source pins + dataset
     readout are the proof (PALM MUTE precedent). */
  it("wiring: fresh gain per fire, duck 0.625, mute-all, crank free", () => {
    const map = read("app/experimental/MapPage.tsx");
    const ok =
      map.includes("const BARGE_DUCK = REPLY_DECAY;") /* wave 138 supersede: duck derives from the engagement datum, never literal (#309) */ &&
      map.includes("gen = ac.createGain();") &&
      map.includes("live.push({ gain: gen, until: t + 1.2 + stagger, id });") &&
      map.includes("g.gain.gain.linearRampToValueAtTime(BARGE_DUCK, t + 0.06);") &&
      !map.includes("gain.setValueAtTime(1, t)") &&
      !map.includes("pluckBus.current") &&
      map.includes("while (live.length >= 4)") &&
      map.includes("for (const g of pluckBuses.current)") &&
      map.includes("pluckBuses.current = [];") &&
      map.includes("cv.dataset.pluckDuck =") &&
      map.includes("delete cv.dataset.pluckDuck;") &&
      map.includes("panner.connect(gen ?? ac.destination);") /* wave 116 supersede: gain->panner->bus, gain.connect is fallback only (#260) */ &&
      map.includes("crankToneRef.current(h.id, 24, h.ratio, i, hits.length);") /* wave 99 supersede: temporal index/count args (#225) */ &&
      map.includes("pluckTone(pk.id, pk.stretch, true, true, 1, 0," /* wave 130 supersede: loudness gainScale arg (#288) */);
    if (!ok)
      violation(
        "barge-in ducking wiring drifted (generations/duck/mute-all/crank)",
        "keep per-generation pluckBuses: fresh gain per bus fire, previous live generations ramp to BARGE_DUCK = REPLY_DECAY derived (never literal, #309) over 60ms, no reset-to-1, cap 4, mutePluck ramps ALL generations, echo on the new bus only, crank destination-routed (contour third arg, echo/bus false) never ducked, dataset.pluckDuck readout in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("SEA LEVEL IS THE CALENDAR island thresholds (#188)", () => {
  /* Wave 81: islands were date-invariant while cities popLife
     on the crank — rewinding unbuilt towers but left full
     present-day land. T_i = ISLE_T + SEA_RISE*max(0,
     popLife(span,POP_T1)-popLife(span,year)), skills/contact
     fenced. Failures: SEA_RISE drifting to 0 (calendar stops
     flooding), fence dropped (invented spans claim a sea),
     popLife(span,POP_T1) replaced by 1 (rest frame changes,
     ruins flood as if alive), sea read off d.owner instead of
     the potential winner isleOwner (765 dots disagree). */
  it("thresholds from real spans + wiring: SEA_RISE/fence/isleOwner", async () => {
    const { NODES } = await import("../../app/experimental/data");
    const clamp = (v: number, a: number, b: number) =>
      Math.min(b, Math.max(a, v));
    const sstep = (a: number, b: number, x: number) => {
      const t = clamp((x - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    };
    const popLife = (span: [number, number], year: number) => {
      if (year < span[0]) return 0.35;
      if (year <= span[1])
        return 0.35 + 0.65 * sstep(span[0], Math.min(span[1], span[0] + 0.6), year);
      return 1 - 0.38 * sstep(span[1], span[1] + 0.5, year);
    };
    const seaT = (id: string, year: number) => {
      const n = NODES.find((m) => m.id === id)!;
      return id === "skills" || id === "contact" ? 0.42
        : 0.42 + 0.28 * Math.max(0, popLife(n.span, 2026.99) - popLife(n.span, year));
    };
    const near = (a: number, b: number) => Math.abs(a - b) < 0.001;
    const restOk = NODES.every((n) => near(seaT(n.id, 2026.99), 0.42));
    const unborn = ["skillopt", "grokset", "education", "orchestrade", "tutor"];
    const ruins = ["ucsc-research", "algoverse", "trustd", "vitae", "retention", "discord"];
    const ok = restOk &&
      unborn.every((id) => near(seaT(id, 2024.58), 0.602)) &&
      ruins.every((id) => near(seaT(id, 2024.58), 0.496)) &&
      near(seaT("genplay", 2024.58), 0.527) &&
      near(seaT("skills", 2024.58), 0.42) &&
      near(seaT("contact", 2024.58), 0.42);
    if (!ok)
      violation(
        `sea thresholds drifted (restOk=${restOk} skillopt=${seaT("skillopt", 2024.58).toFixed(3)} trustd=${seaT("trustd", 2024.58).toFixed(3)} genplay=${seaT("genplay", 2024.58).toFixed(3)} skills=${seaT("skills", 2024.58).toFixed(3)})`,
        "T_i = 0.42 + 0.28*max(0, popLife(span,2026.99)-popLife(span,year)) with skills/contact fenced to 0.42 — rest all 0.420, at 2024.58 unborn/living 0.602, ruins 0.496, genplay 0.527",
        "app/experimental/MapPage.tsx",
      );
    const map = read("app/experimental/MapPage.tsx");
    const wiringOk =
      map.includes("const SEA_RISE = 0.28;") &&
      map.includes('n.id === "skills" || n.id === "contact" ? ISLE_T') &&
      map.includes("popLife(spanOf(n, presentRef.current), presentRef.current) - popLife(spanOf(n, presentRef.current), crank.current.year)") && /* #215 */
      map.includes("if (pot > isle) { isle = pot; isleOwner = ni; }") &&
      /* 2026-12-26 (#206): isleK/isleBand dot draw deleted with
         the dot body; sea thresholds + dataset readout remain */
      !map.includes("const isleK = clamp((d.isle - seaT[d.isleOwner])") &&
      !map.includes("const isleBand = Math.exp(-Math.pow((d.isle - seaT[d.isleOwner])") &&
      !map.includes("(d.isle - ISLE_T)") &&
      map.includes("canvas.dataset.seaLand = String(landDots);") &&
      map.includes("canvas.dataset.seaYear = seaYear;");
    if (!wiringOk)
      violation(
        "sea-level wiring drifted (rise/fence/isleOwner substitutions)",
        "keep SEA_RISE 0.28, skills/contact fenced to ISLE_T, seaT from popLife(spanOf,present)-popLife(spanOf,crank year) (#215), isleOwner = potential winner at init, dataset.seaLand/seaYear readouts, no isleK/isleBand dot draw in MapPage.tsx (#206)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("PRINTED CITY index skyline from real content (#189)", () => {
  /* Wave 81: the Index skyline was coordinate-seed noise
     (8-10 towers normalised to a cap) while globe cities stood
     on wave-49 content heights. Now one tower per content item,
     absolute 14-40, never renormalised. Failures: seed heights
     restored for entries, cap renormalisation creeping back
     (every entry stamps at one tallest roof), tower count
     reverting to a tier/seed count, constants redefined in
     MapPage instead of single-defined in data.ts. */
  it("counts/heights recomputed from NODES + node-prop wiring", async () => {
    const { NODES, contentItemsOf, printedSkyline } =
      await import("../../app/experimental/data");
    const byId = new Map(NODES.map((n) => [n.id, n]));
    const counts = Object.fromEntries(
      NODES.map((n) => [n.id, printedSkyline(n).length]));
    const allH = NODES.flatMap((n) => printedSkyline(n));
    const skillopt = printedSkyline(byId.get("skillopt")!);
    const items = contentItemsOf(byId.get("skillopt")!);
    const longest = items.indexOf(Math.max(...items));
    const ok =
      counts.skillopt === 14 && counts.grokset === 14 &&
      counts.education === 6 && counts.orchestrade === 6 &&
      counts.genplay === 6 && counts["ucsc-research"] === 6 &&
      counts.algoverse === 6 && counts.trustd === 5 &&
      counts.vitae === 5 && counts.tutor === 4 &&
      counts.discord === 4 && counts.retention === 4 &&
      counts.skills === 8 && counts.contact === 3 &&
      Math.max(...allH) <= 40 && Math.min(...allH) >= 14 &&
      skillopt[longest] === Math.max(...skillopt) &&
      skillopt[0] > skillopt[2]; /* long bullet tower > tag tower */
    const exp = read("app/experimental/Experimental.tsx");
    const map = read("app/experimental/MapPage.tsx");
    const data = read("app/experimental/data.ts");
    const wiring =
      exp.includes("node?: MapNode") &&
      exp.includes("const heights = heightsIn ?? printedSkyline(node!);") && /* superseded wave 126 (#281): districts pass heights */
      /* slot pin superseded wave 114 (#256 SAME SCALE): one
         PRINTED_SLOT for every city, width renormalisation gone */
      exp.includes("const slot = PRINTED_SLOT;") &&
      !exp.includes("236 / heights.length") &&
      !exp.includes("capH") && /* superseded wave 126 (#281): renormalisation deleted */
      exp.includes("node={n} />") &&
      map.includes("contentHOf, contentItemsOf,") &&
      !map.includes("const CONTENT_H_MIN") &&
      !map.includes("const CONTENT_LEN_CAP") &&
      data.includes("14 + 26 * (contentHOf(len) - CONTENT_H_MIN)");
    if (!(ok && wiring))
      violation(
        `printed city drifted (counts=${JSON.stringify(counts)} maxH=${Math.max(...allH).toFixed(1)} wiring=${wiring})`,
        "keep one tower per content item via printedSkyline in data.ts (papers 14, retention 4, contact 3, skills 8), absolute heights 14-40 never renormalised (node hs=1), one PRINTED_SLOT for every city (#256, supersedes slot min(34,236/count)), node prop on entry Skyline, CONTENT_* single-defined in data.ts with MapPage importing contentHOf/contentItemsOf",
        "app/experimental/data.ts + Experimental.tsx + MapPage.tsx",
      );
  });
});

describe("TRANSFER order-2 prediction (#190)", () => {
  /* Wave 82: prediction was Markov order-1. Grounded tokens
     (A n B) carry into B's prediction decayed by REPLY_DECAY.
     Failures: step tuned down (flips vanish), bonus widened to
     shared(A,C) (context swamps current city), back-boost fence
     dropped ("go back" becomes the prediction), a score site
     bypassing scoreOf (widths contradict order), prev set before
     learnStep (trains against a distribution never shown). */
  it("flips recomputed from ENTRY_TOKENS + scoreOf wiring", async () => {
    const { NODES, ENTRY_TOKENS, LINKS, TRANSFER_STEP, transferBonus } =
      await import("../../app/experimental/data");
    const ORDERED = [...NODES].sort((a, b) => a.idx.localeCompare(b.idx));
    const poolOf = (id: string) => {
      if (id === "contact")
        return [{ id: "skillopt", prior: 0.4 }, { id: "skills", prior: 0.28 }];
      const mine = ENTRY_TOKENS.get(id)!;
      const linked = new Set(LINKS.flatMap(([a, b]) =>
        a === id ? [b] : b === id ? [a] : []));
      return ORDERED
        .filter((m) => m.id !== id && m.id !== "skills" && m.id !== "contact")
        .map((m) => {
          let shared = 0;
          for (const t of ENTRY_TOKENS.get(m.id)!) if (mine.has(t)) shared += 1;
          return { id: m.id, shared, idx: ORDERED.indexOf(m) };
        })
        .filter((c) => c.shared >= 1)
        .sort((a, b) => b.shared - a.shared ||
          Number(linked.has(b.id)) - Number(linked.has(a.id)) || a.idx - b.idx)
        .slice(0, 5)
        .map((c) => ({ id: c.id, prior: Math.min(1, 0.25 + 0.11 * c.shared) }));
    };
    const rank1 = (prev: string | null, curr: string) =>
      poolOf(curr)
        .map((c) => ({ ...c, score: c.prior + transferBonus(prev, curr, c.id) }))
        .sort((a, b) => b.score - a.score || b.prior - a.prior)[0]?.id;
    const real = NODES.map((n) => n.id)
      .filter((id) => id !== "skills" && id !== "contact");
    let flips = 0, total = 0;
    for (const a of real) for (const b of real) {
      if (a === b) continue;
      total += 1;
      if (rank1(a, b) !== rank1(null, b)) flips += 1;
    }
    const ok =
      TRANSFER_STEP === 0.22 && total === 132 && flips === 12 &&
      rank1(null, "discord") === "genplay" &&
      rank1("education", "discord") === "tutor" &&
      transferBonus(null, "discord", "tutor") === 0 &&
      transferBonus("education", "discord", "education") === 0 &&
      transferBonus("skills", "discord", "tutor") === 0 &&
      transferBonus("education", "contact", "skillopt") === 0 &&
      transferBonus("education", "discord", "skills") === 0;
    const map = read("app/experimental/MapPage.tsx");
    const wiring =
      (map.match(/scoreOf\(/g) ?? []).length === 5 &&
      /* wave 140 (#312): wiring string survives inside the
         ctx/eps wrapper; ageing pinned by #312, census here
         is the f=1 table and stands verbatim. */
      map.includes("ctx * transferBonus(learn?.prev ?? null, id, cand)") &&
      map.includes("prev: string | null;") &&
      map.indexOf("learnStep(learn.current, transferFrom, id") <
        map.indexOf("learn.current.prev = transferFrom;") &&
      map.includes("learn.current.prev = pinned;");
    if (!(ok && wiring))
      violation(
        `transfer drifted (flips=${flips}/${total} step=${TRANSFER_STEP} wiring=${wiring})`,
        "keep TRANSFER_STEP 0.22, bonus = step*REPLY_DECAY*|A n B n C| with cand===prev + skills/contact fenced to 0 (12/132 rank-1 flips, education->discord predicts tutor not genplay), one scoreOf at predict/learn/prune/chipShares, prev assigned after learnStep in select + completeCompare",
        "app/experimental/data.ts + MapPage.tsx",
      );
  });
});

describe("THE NAME ANNEALS index bookends (#191)", () => {
  /* Wave 82: cover BERAT disperses on exit, close BERAT anneals
     on entry; outlined ERCEVIK fenced by its own letter-spacing.
     Failures: dispersion endpoint collapsing to rest (motion
     deleted), surname tracking dropped (outline joins the
     animation and breaks its measured width budget), keyframes
     escaping the reduced-motion fence, print animating. */
  it("scroll-timeline tracking + surname fence + print/RM", () => {
    const css = read("app/experimental/experimental.css");
    const supports = css.slice(css.indexOf("@supports (animation-timeline:view())"));
    const ok =
      supports.includes(".idx-name{animation:name-disperse linear both;animation-timeline:view();") &&
      supports.includes("animation-range:exit 0% exit 70%}") &&
      supports.includes(".idx-close-name{animation:name-anneal linear both;animation-timeline:view();") &&
      supports.includes("animation-range:entry 0% entry 60%}") &&
      supports.includes("@keyframes name-disperse{from{letter-spacing:-.02em}to{letter-spacing:.14em}}") &&
      supports.includes("@keyframes name-anneal{from{letter-spacing:.14em}to{letter-spacing:-.035em}}") &&
      supports.indexOf("@media (prefers-reduced-motion:no-preference)") <
        supports.indexOf("@keyframes name-disperse") &&
      css.includes(".idx-name span{letter-spacing:.09em}") &&
      css.includes(".idx-close-name .surname{letter-spacing:.08em}") &&
      css.includes(".idx-ghost,.idx-colophon,.idx-name,.idx-close-name{animation:none}");
    if (!ok)
      violation(
        "name anneal drifted (ranges/endpoints/surname fence/print)",
        "keep name-disperse exit 0-70% -.02em->.14em + name-anneal entry 0-60% .14em->-.035em inside @supports view-timeline + no-preference, surname letter-spacing .09em/.08em intact (outline never animates), print animation:none covers both names in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("RELEASE ARTICULATION turn-final velocity (#192)", () => {
  /* Wave 83: release velocity was a per-event EMA — same hand
     speed read 4x slower at 240Hz than 60Hz, gravity classified
     the device; held-still flicks flung stale velocity. Now
     re-articulated from a 90ms timestamped window at release.
     Failures: window widening (stale fling returns, velocity
     dilutes), articulation deleted (EMA release returns),
     pinch samples resurrecting, clamps dropped. */
  it("window formula rate-invariant, stale=0, wiring pinned", () => {
    const map = read("app/experimental/MapPage.tsx");
    const win = Number(map.match(/RELEASE_WINDOW_MS = (\d+)/)?.[1]);
    const frame = Number(map.match(/RELEASE_FRAME_MS = ([\d.]+)/)?.[1]);
    const clampN = (v: number, a: number, b: number) =>
      Math.min(b, Math.max(a, v));
    const releaseVel = (
      samples: { t: number; x: number; y: number }[],
      now: number, x: number, R: number,
    ) => {
      const w = samples.filter((sm) => sm.t >= now - win);
      if (!w.length) return 0;
      const dt = Math.max(16, now - w[0].t);
      return clampN(((x - w[0].x) / R) * (frame / dt), -0.022, 0.022);
    };
    /* steady 300px/s drag, R=350, sampled at each event rate */
    const atRate = (hz: number) => {
      const step = 1000 / hz, samples = [];
      for (let t = 0; t <= 200; t += step)
        samples.push({ t, x: 0.3 * t, y: 0 });
      return releaseVel(samples, 200, 60, 350);
    };
    const v60 = atRate(60), v120 = atRate(120), v240 = atRate(240);
    const stale = releaseVel([{ t: 0, x: 0, y: 0 }], 300, 90, 350);
    const wiring =
      map.includes("vel.current = releaseVel(dragSamples.current, e.timeStamp,") &&
      map.includes("dataset.releaseVel") &&
      (map.match(/dragSamples\.current = \[\]/g) ?? []).length >= 3 &&
      map.includes("sm.t >= now - RELEASE_WINDOW_MS") &&
      map.includes("-0.022, 0.022") && map.includes("-0.02, 0.02");
    const ok =
      win === 90 && frame === 16.7 &&
      Math.abs(v60 - 0.0143) < 0.0005 &&
      Math.abs(v120 - v60) < 0.0005 &&
      Math.abs(v240 - v60) < 0.0005 &&
      v240 > 0.013 /* flyby at every rate, not capture */ &&
      stale === 0 && wiring;
    if (!ok)
      violation(
        `release articulation drifted (win=${win} v60=${v60} v120=${v120} v240=${v240} stale=${stale} wiring=${wiring})`,
        "keep RELEASE_WINDOW_MS 90 / RELEASE_FRAME_MS 16.7, releaseVel from timestamped window with +/-0.022/0.02 clamps (300px/s -> 0.0143 at 60/120/240Hz, stale sample -> 0), samples seeded on down, cleared on pinch/cancel/release, dataset.releaseVel readout in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("BEND/STRESS sheet strain fringes (#193)", () => {
  /* Wave 83: ANNEAL is thermal dwell stress; BEND is transient
     mechanical strain through setSheetY, saturating at the
     sheet's own 88px dismiss threshold / 38px rubber cap.
     Failures: denominator drift (fringe never saturates, silent
     feature death), opacity cap creeping over ANNEAL, fringes
     intercepting input or surviving forced-colors. */
  it("strain denominators pinned to sheet physics, CSS capped/fenced", () => {
    const map = read("app/experimental/MapPage.tsx");
    const css = read("app/experimental/experimental.css");
    const bend = css.slice(css.indexOf(".bend-fringe{"),
      css.indexOf(".bend-fringe{") + 700);
    const ok =
      map.includes("Math.min(1, y / 88)") &&
      map.includes("Math.min(1, -y / 38)") &&
      map.includes("s.dy > 88") &&
      map.includes("Math.min(38, Math.pow(-s.dy, 0.72) * 2.4)") &&
      map.includes('setProperty("--bend"') &&
      map.includes('className="bend-fringe"') &&
      bend.includes("pointer-events:none") &&
      bend.includes("mix-blend-mode:screen") &&
      bend.includes("z-index:0") &&
      bend.includes("opacity:calc(var(--bend,0)*.6)") &&
      bend.includes("rgba(107,167,255,.16)") &&
      bend.includes("rgba(203,234,251,.11)") &&
      (css.match(/\.bend-fringe\{display:none\}/g) ?? []).length === 2;
    if (!ok)
      violation(
        "bend/stress drifted (denominators/opacity cap/fences)",
        "keep setSheetY strain denominators 88 (dismiss) and 38 (rubber cap) pinned to onSheetUp/onSheetMove, --bend/--bend-dir writes, .bend-fringe pointer-events none / screen / z-0 / opacity cap .6 / loud-hi+ice only, display none in forced-colors + reduced-transparency",
        "app/experimental/MapPage.tsx + experimental.css",
      );
  });
});

describe("ROLE ROW, work kicker names the job (#194)", () => {
  /* Wave 84: meta[0] (the role) rendered on panel/card but never
     in the Index — the static/print record never said what the
     job was (0/6 work bodies carry intern/researcher). Failures:
     gate flipping to non-work (duplicated meta prints), a longer
     future role wrapping the desktop kicker silently, phone wrap
     stranding a leading separator. */
  it("work-only gate, one meta[0] render, kicker fits 768 column", async () => {
    const exp = read("app/experimental/Experimental.tsx");
    const css = read("app/experimental/experimental.css");
    const { NODES } = await import("../../app/experimental/data");
    const work = NODES.filter((n) => n.zone === "work");
    /* mono 12px ls .14em = 8.88px/char + 22px pill padding/border;
       main column 602px at 768 — one line, zero height change */
    const widest = Math.max(...work.map((n) =>
      ("Work · " + n.when + " · " + n.meta[0]).length * 8.88 + 22));
    const ok =
      work.length === 6 &&
      work.every((n) => n.meta[0]?.length > 0) &&
      widest <= 602 &&
      exp.includes('n.zone === "work" && (') &&
      exp.includes('className="seg idx-role-seg"') &&
      (exp.match(/n\.meta\[0\]/g) ?? []).length === 1 &&
      /* wave 85: phone rule extended to .idx-result-seg (#197) */
      css.includes(".idx-when .idx-role-seg,.idx-when .idx-result-seg{display:block}") &&
      css.includes(".idx-when .idx-role-seg .idx-sep,.idx-when .idx-result-seg .idx-sep{display:none}");
    if (!ok)
      violation(
        `role row drifted (work=${work.length} widest=${widest.toFixed(0)}px)`,
        "keep ROLE ROW gated n.zone === \"work\" rendering n.meta[0] exactly once as third .idx-when seg, longest kicker model <=602px at 768 (shorten the role, never wrap desktop), phone role own line with separator dropped in experimental.css",
        "app/experimental/Experimental.tsx + experimental.css",
      );
  });
});

describe("CRANK PROSODY, founding rises ending falls (#195)", () => {
  /* Wave 84: every crank crossing sounded identical (flat
     turn-finals); sentinel POP_T1 ends + invented skills/contact
     spans fired tones for endings that never happened. Failures:
     contour inverting (founding falls), fences dropping (7 fake
     tones returning to present), contour leaking into echo/bus. */
  it("ratios recompute from POP levels, fences + echo exclusion pinned", () => {
    const map = read("app/experimental/MapPage.tsx");
    const found = parseFloat(map.match(/POP_FOUND = ([\d.]+)/)?.[1] ?? "0");
    const ruin = parseFloat(map.match(/POP_RUIN = ([\d.]+)/)?.[1] ?? "0");
    const contour = (from: number, to: number) =>
      Math.sqrt((1 + to) / (1 + from));
    const founding = contour(found, 1), ending = contour(1, ruin);
    const unFound = contour(1, found), unEnd = contour(ruin, 1);
    const st = (r: number) => 12 * Math.log2(r);
    const ok =
      Math.abs(founding - 1.217) < 0.001 &&
      Math.abs(ending - 0.9) < 0.001 &&
      Math.abs(unFound - 0.822) < 0.001 &&
      Math.abs(unEnd - 1.111) < 0.001 &&
      founding > 1 && ending < 1 &&
      Math.abs(st(founding)) > Math.abs(st(ending)) &&
      map.includes("Math.sqrt((1 + to) / (1 + from))") &&
      map.includes('if (n.id === "skills" || n.id === "contact") continue;') &&
      map.includes("if (edge >= presentRef.current) return;") && /* #215 */
      map.includes("if (n.open && k === 1) return;") && /* #215: open endings silent, foundings sound */
      map.includes("dataset.crankContour") &&
      map.includes("voice(f1, t, 0.16 * gainScale * dep.gain, contour,\n        panOf(id) * dep.pan, dep.cutoff);") /* wave 148 supersede: turn tone under depth law (#328), front dep identity */ /* wave 116 supersede: pan arg (#260) */ /* wave 99 supersede: crank gainScale (#225) */ &&
      map.includes("pluckTone(id, stretch, false, false, contour,\n        index * 40, 1 / Math.sqrt(count))") &&
      map.includes("pluckTone(pk.id, pk.stretch, true, true, 1, 0," /* wave 130 supersede: loudness gainScale arg (#288) */) &&
      !map.includes("voice(echoHz(f1, partner.shared),\n          t + (k * ECHO_STEP_MS) / 1000,\n          0.16 * (partner.shared / 8) * Math.pow(0.7, k), contour)");
    if (!ok)
      violation(
        `crank prosody drifted (founding=${founding} ending=${ending})`,
        "keep crankContour sqrt((1+to)/(1+from)) over POP_FOUND/1/POP_RUIN (founding x1.217 rise, ending x0.900 fall), skills/contact + edge>=present + open-ending fences (#215), contour only on main voice via the crankToneRef assignment (wave 99: + index*40 stagger, 1/sqrt(count) gainScale, #225), dataset.crankContour readout in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE PLAN IS THE ENTRY, one tower per item (#196)", () => {
  /* Wave 85: 15/12 tier-count towers with cyclic content mapping
     meant a 3-item entry and a 14-item paper stood the same
     number of buildings and items repeated to fill the count.
     Now signature + one tower per real item in body/tags/authors
     rings. Failures: cyclic modulo returning, tier count
     returning, outer ring escaping the plaza rim, width cap
     dropping (neighbouring ring towers merge), signature cap
     silently binding and flattening real heights. */
  it("105 towers recomputed from NODES, rings contained, cap non-binding", async () => {
    const map = read("app/experimental/MapPage.tsx");
    const { NODES, contentItemsOf, contentHOf } =
      await import("../../app/experimental/data");
    const per = NODES.map((n) => 1 + contentItemsOf(n).length);
    const total = per.reduce((a, b) => a + b, 0);
    const byId = Object.fromEntries(NODES.map((n, i) => [n.id, per[i]]));
    /* signature height is the first seeded rnd per city — replay
       the exact LCG arithmetic CITIES uses */
    const capBinds = NODES.some((n, ni) => {
      let seed = 1234567 + ni * 987654;
      seed = (seed * 1103515245 + 12345) % 2147483648;
      const sigH = (0.078 + (seed / 2147483648) * 0.082) * 1.5 *
        (n.tier === 1 ? 1.28 : 1);
      const tallest = Math.max(...contentItemsOf(n).map(
        (len) => 0.105 * contentHOf(len)));
      return tallest >= sigH * 0.94;
    });
    const ok =
      total === 105 && NODES.length === 14 &&
      byId.skillopt === 15 && byId.grokset === 15 &&
      byId.education === 7 && byId.orchestrade === 7 &&
      byId.genplay === 7 && byId["ucsc-research"] === 7 &&
      byId.algoverse === 7 && byId.skills === 9 &&
      byId.trustd === 6 && byId.vitae === 6 &&
      byId.tutor === 5 && byId.discord === 5 &&
      byId.retention === 5 && byId.contact === 4 &&
      !map.includes("% contentItems.length") &&
      !map.includes("n.tier === 1 ? 15 : 12") &&
      map.includes("const RING_RADII_AUTHORS = [0.34, 0.58, 0.8];") &&
      map.includes("const RING_RADII_PLAIN = [0.42, 0.74];") &&
      map.includes("const P = plazaR(n, 1);") &&
      map.includes("base: place(radii[ri] * P, ang),") &&
      map.includes("const ang = ri * Math.PI / k + i * 2 * Math.PI / k;") &&
      map.includes("h: 0.105 * contentHOf(len),") &&
      (map.match(/w: Math\.min\(0\.033 \+ rnd\(\) \* 0\.02, 0\.26 \* P\),/g) ?? []).length === 2 &&
      map.includes("towers[i].h = Math.min(towers[i].h, towers[0].h * CONTENT_SIG_CAP);") &&
      0.8 + 0.13 < 0.97 && 0.74 + 0.13 < 0.97 &&
      !capBinds;
    if (!ok)
      violation(
        `plan-is-entry drifted (total=${total} capBinds=${capBinds} per=${per.join(",")})`,
        "keep signature + one tower per content item (105 total) on RING_RADII_AUTHORS [0.34,0.58,0.8] / RING_RADII_PLAIN [0.42,0.74] fractions of P = plazaR(n, 1), h = 0.105*contentHOf(len) pure, w capped 0.26*P, no cyclic modulo or tier count, signature cap non-binding in MapPage.tsx CITIES",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("RESULT ROW, Index prints the outcome (#197)", () => {
  /* Wave 85: vitae "~70% fewer merge conflicts" and discord
     "10K+ messages indexed" (meta[1]) rendered only in the
     compare view — the static Index never printed either
     result. Wave 86 ungated the derivation (no zone filter):
     @GrokSet's "1.09M tweets · 182K conversations" joins by
     the same numeric-core-absence rule, skillopt/retention
     stay out by derivation alone. Failures: zone gate
     returning (grokset result vanishes), absence term
     dropping (retention's duplicate meta[1] prints), a
     longer future result wrapping the desktop kicker
     silently, phone wrap stranding a separator. */
  it("derived set exactly {grokset,vitae,discord}, kicker fits 768, phone rules", async () => {
    const exp = read("app/experimental/Experimental.tsx");
    const css = read("app/experimental/experimental.css");
    const data = read("app/experimental/data.ts");
    const { NODES, RESULT_META, stripHtml } =
      await import("../../app/experimental/data");
    /* independent recompute of the derivation */
    const derived = new Set(NODES
      .filter((n) => {
        const core = (stripHtml(n.meta[1] ?? "")
          .match(/[~+\-]?\d[\d.,]*[KMB]?%?/)?.[0] ?? "")
          .replace(/[~%+\-]/g, "");
        return !stripHtml([...n.body, ...n.tags, n.when].join(" "))
          .includes(core);
      })
      .map((n) => n.id));
    /* mono 12px ls .14em = 8.88px/char; main column 602px at
       768 — longest result kicker (grokset/vitae 65ch) one line */
    const widest = Math.max(...[...RESULT_META].map((id) => {
      const n = NODES.find((m) => m.id === id)!;
      return ("Project · " + n.when + " · " +
        stripHtml(n.meta[1])).length * 8.88;
    }));
    const ok =
      derived.size === 3 && derived.has("grokset") &&
      derived.has("vitae") && derived.has("discord") &&
      !derived.has("retention") && !derived.has("skillopt") &&
      RESULT_META.size === derived.size &&
      [...derived].every((id) => RESULT_META.has(id)) &&
      widest <= 602 &&
      !data.includes('n.zone === "projects"') &&
      data.includes("return !hay.includes(core);") &&
      exp.includes("RESULT_META.has(n.id) && (") &&
      exp.includes('className="seg idx-result-seg"') &&
      exp.includes("dangerouslySetInnerHTML={{ __html: n.meta[1] }}") &&
      css.includes(".idx-when .idx-role-seg,.idx-when .idx-result-seg{display:block}") &&
      css.includes(".idx-when .idx-role-seg .idx-sep,.idx-when .idx-result-seg .idx-sep{display:none}");
    if (!ok)
      violation(
        `result row drifted (derived=${[...derived].join(",")} widest=${widest.toFixed(0)}px)`,
        "keep RESULT_META derived in data.ts ungated (meta[1] numeric core absent from body+tags+when = exactly {grokset,vitae,discord}, skillopt/retention excluded by derivation), rendered verbatim as .idx-result-seg after the role segment, longest kicker model <=602px at 768, phone own-line with separator dropped",
        "app/experimental/data.ts + Experimental.tsx + experimental.css",
      );
  });
});

describe("LIVE ARTICULATION drag velocity (#198)", () => {
  /* Wave 86: wave 83 fixed release velocity, but the live-drag
     EMA stayed per-event (0.55/0.45) — same 300px/s hand read
     .0143 at 60Hz, .0071 at 120, .0036 at 240, so tide shear,
     city lag and spin temperature classified the device; a
     drag held still froze vel hot (inertia gated on release).
     Failures: normalisation dropped (inst stays per-event,
     fixed point halves per rate doubling), alpha pinned .45
     (transient races at high Hz), age-zeroing deleted (stopped
     hand reads fast), old per-event form restored. */
  it("EMA fixed point + transient rate-invariant, wiring pinned", () => {
    const map = read("app/experimental/MapPage.tsx");
    const frame = Number(map.match(/RELEASE_FRAME_MS = ([\d.]+)/)?.[1]);
    const clampN = (v: number, a: number, b: number) =>
      Math.min(b, Math.max(a, v));
    /* steady 300px/s drag, R=350, events at each rate; vel after
       n events under the shipped time-constant form */
    const velAfter = (hz: number, ms: number) => {
      const dt = 1000 / hz;
      const dyaw = (300 / hz) / 350;
      const alpha = 1 - Math.pow(0.55, dt / frame);
      const inst = dyaw * (frame / dt);
      let vel = 0;
      for (let i = 0; i < Math.round(ms / dt); i++)
        vel = clampN(vel * (1 - alpha) + inst * alpha, -0.022, 0.022);
      return vel;
    };
    const fixed = [60, 120, 240].map((hz) => velAfter(hz, 2000));
    const transient = [60, 120, 240].map((hz) => velAfter(hz, 50.1));
    const wiring =
      map.includes("const dragAlpha = 1 - Math.pow(0.55, dragDt / RELEASE_FRAME_MS);") &&
      map.includes("const instYaw = dyaw * (RELEASE_FRAME_MS / dragDt);") &&
      map.includes("const instPitch = dpitch * (RELEASE_FRAME_MS / dragDt);") &&
      map.includes("vel.current.yaw * (1 - dragAlpha) + instYaw * dragAlpha") &&
      map.includes("vel.current.pitch * (1 - dragAlpha) + instPitch * dragAlpha") &&
      map.includes("e.timeStamp - (lastSample?.t ?? e.timeStamp - RELEASE_FRAME_MS)") &&
      map.includes("dragSamples.current[dragSamples.current.length - 1].t >") &&
      map.includes("RELEASE_WINDOW_MS) {\n        vel.current.yaw = 0;") &&
      !map.includes("vel.current.yaw * 0.55 + dyaw * 0.45") &&
      !map.includes("vel.current.pitch * 0.55 + dpitch * 0.45");
    const ok =
      frame === 16.7 && wiring &&
      fixed.every((v) => Math.abs(v - 0.0143) < 0.0005) &&
      transient.every((v) => Math.abs(v - 0.0119) < 0.0005);
    if (!ok)
      violation(
        `live articulation drifted (fixed=${fixed.map((v) => v.toFixed(5)).join("/")} transient=${transient.map((v) => v.toFixed(5)).join("/")} wiring=${wiring})`,
        "keep live-drag EMA time-constant in MapPage.tsx: alpha=1-0.55^(dt/RELEASE_FRAME_MS), inst normalised by RELEASE_FRAME_MS/dt from last drag sample before push, clamps +/-0.022/0.02, vel zeroed in motion loop when newest sample older than RELEASE_WINDOW_MS while pointer down (300px/s R350 -> .0143 fixed, .0119 at 50.1ms, at 60/120/240Hz)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE PANEL SAYS THE JOB (#199)", () => {
  /* Wave 86: the panel kicker said idx/kind/when but never the
     role (work meta[0]) or the measured result (RESULT_META
     meta[1]) — compare/Index only. Third pk-when row: work ->
     meta[0], else RESULT_META -> meta[1], else nothing (9/14).
     Failures: zone gate returning to RESULT_META (grokset
     loses its row everywhere), meta[0]/meta[1] swapped (work
     prints its result, results print taglines), a longer
     future row wrapping the nowrap panel kicker, Index result
     kicker outgrowing the 602px column. */
  it("ungated set, disjoint from work, panel conditional, widths fit", async () => {
    const map = read("app/experimental/MapPage.tsx");
    const data = read("app/experimental/data.ts");
    const { NODES, RESULT_META, stripHtml } =
      await import("../../app/experimental/data");
    /* independent recompute of the ungated derivation */
    const derived = new Set(NODES
      .filter((n) => {
        const core = (stripHtml(n.meta[1] ?? "")
          .match(/[~+\-]?\d[\d.,]*[KMB]?%?/)?.[0] ?? "")
          .replace(/[~%+\-]/g, "");
        return !stripHtml([...n.body, ...n.tags, n.when].join(" "))
          .includes(core);
      })
      .map((n) => n.id));
    const work = NODES.filter((n) => n.zone === "work");
    /* panel pk: mono 10.5px ls .05em = 6.825px/char; widest row
       grokset 33ch models inside the 252px row budget */
    const panelRows = [
      ...work.map((n) => stripHtml(n.meta[0])),
      ...[...RESULT_META].map((id) =>
        stripHtml(NODES.find((n) => n.id === id)!.meta[1])),
    ];
    const widestPanel = Math.max(...panelRows.map((r) => r.length)) * 6.825;
    /* Index result kicker: mono 12px ls .14em = 8.88px/char */
    const widestKicker = Math.max(...[...RESULT_META].map((id) => {
      const n = NODES.find((m) => m.id === id)!;
      return (n.kind + " · " + n.when + " · " +
        stripHtml(n.meta[1])).length * 8.88;
    }));
    const ok =
      derived.size === 3 && derived.has("grokset") &&
      derived.has("vitae") && derived.has("discord") &&
      !derived.has("skillopt") && !derived.has("retention") &&
      RESULT_META.size === derived.size &&
      [...derived].every((id) => RESULT_META.has(id)) &&
      work.length === 6 &&
      work.every((n) => !RESULT_META.has(n.id)) &&
      work.length + RESULT_META.size === 9 &&
      widestPanel <= 252 && widestKicker <= 602 &&
      !data.includes('n.zone === "projects"') &&
      map.includes("RESULT_META,") &&
      map.includes('{sel.zone === "work" ? (') &&
      map.includes('<span className="seg">{sel.meta[0]}</span>') &&
      map.includes(") : RESULT_META.has(sel.id) ? (") &&
      map.includes("dangerouslySetInnerHTML={{ __html: sel.meta[1] }}");
    if (!ok)
      violation(
        `panel job row drifted (derived=${[...derived].join(",")} widestPanel=${widestPanel.toFixed(0)}px widestKicker=${widestKicker.toFixed(0)}px)`,
        "keep RESULT_META ungated in data.ts (exactly {grokset,vitae,discord}, disjoint from the 6 work nodes), panel third pk-when row work->meta[0] verbatim / RESULT_META->meta[1] verbatim HTML / else nothing (9/14), widest panel row model <=252px, widest Index result kicker <=602px",
        "app/experimental/data.ts + MapPage.tsx",
      );
  });
});

describe("HOLDING IS NOT YIELDING (#200)", () => {
  /* Wave 87: sheet vy was the last per-event EMA — flick, hold
     still, release dismissed at stale velocity; same 50ms flick
     read 0.435@60Hz vs 0.597@240Hz. Timestamped
     RELEASE_WINDOW_MS window (releaseVel law in sheet units),
     empty window = 0, thresholds 88/24/0.45 untouched. */
  it("window vy rate-invariant, held release zero, wiring pinned", () => {
    const map = read("app/experimental/MapPage.tsx");
    const WIN = 90;
    const sheetVy = (samples: { t: number; y: number }[], now: number, y: number) => {
      const win = samples.filter((sm) => sm.t >= now - WIN);
      if (!win.length) return 0;
      return (y - win[0].y) / Math.max(16, now - win[0].t);
    };
    /* 50ms flick at 0.6px/ms, dy=30, sampled at 60/120/240Hz */
    const flick = [60, 120, 240].map((hz) => {
      const samples = [];
      for (let t = 0; t <= 50; t += 1000 / hz)
        samples.push({ t, y: 0.6 * t });
      return sheetVy(samples, 50, 30);
    });
    /* same flick, held still 500ms, released at dy=30 */
    const held = sheetVy(
      [{ t: 0, y: 0 }, { t: 50, y: 30 }], 550, 30);
    /* steady threshold speed reads the threshold at any rate */
    const steady = sheetVy([{ t: 0, y: 0 }], 90, 40.5);
    const wiring =
      map.includes("const sheetVy = (") &&
      (map.match(/sm\.t >= now - RELEASE_WINDOW_MS/g) ?? []).length >= 2 &&
      map.includes("samples: { t: number; y: number }[]; h: number;") &&
      map.includes("samples: [{ t: performance.now(), y: e.clientY }]") &&
      map.includes("s.samples[0].t < now - RELEASE_WINDOW_MS") &&
      map.includes("const vy = sheetVy(s.samples, performance.now(), e.clientY);") &&
      map.includes("el.dataset.sheetVy = vy.toFixed(3)") &&
      map.includes("const dismiss = s.dy > 88 || (s.dy > 24 && vy > 0.45);") &&
      map.includes("springSheet(from, s.h + 56, Math.max(vy, 0.4)") &&
      map.includes("springSheet(from, 0, vy,") &&
      !map.includes("instV") &&
      !map.includes("s.vy * 0.65");
    const ok =
      wiring &&
      flick.every((v) => Math.abs(v - 0.6) < 0.001) &&
      held === 0 &&
      Math.abs(steady - 0.45) < 0.001;
    if (!ok)
      violation(
        `sheet vy drifted (flick=${flick.map((v) => v.toFixed(3)).join("/")} held=${held} steady=${steady.toFixed(3)} wiring=${wiring})`,
        "keep sheetVy timestamped RELEASE_WINDOW_MS window in MapPage.tsx (empty window = 0, 50ms 0.6px/ms flick = 0.600 at 60/120/240Hz, held release vy=0 settles, dismiss 88/24/0.45, dataset.sheetVy readout, no per-event EMA)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("MASS IS INK (#201)", () => {
  /* Wave 87: CITY_MASS drove gravity/pluck/courier/lag but every
     pill title printed uniform 700. inkW = 400 + 400*mass
     (loaded Bricolage endpoints, mass normalised max 1);
     ghost carries the same var. Failures: law collapsing to a
     constant, mass inverting (lightest city blackest), ghost
     re-inking mid-morph, weight escaping loaded [400,800]. */
  it("weight table recomputed, monotonic, ghost carries ink", async () => {
    const map = read("app/experimental/MapPage.tsx");
    const css = read("app/experimental/experimental.css");
    const { NODES } = await import("../../app/experimental/data");
    const raw = NODES.map((n) =>
      (n.tier === 1 ? 3 : 1) + 0.5 * n.tags.length + 0.5 * n.body.length +
      0.25 * (n.authors ? n.authors.split(",").length : 0));
    const max = Math.max(...raw);
    const table = Object.fromEntries(NODES.map((n, i) =>
      [n.id, Math.round(400 + 400 * (raw[i] / max))]));
    const byMass = NODES.map((n, i) => [raw[i], table[n.id]] as const)
      .sort((a, b) => a[0] - b[0]);
    const monotonic = byMass.every(([, w], i) =>
      i === 0 || w >= byMass[i - 1][1]);
    const ok =
      table.grokset === 800 && table.skillopt === 788 &&
      table.orchestrade === 700 && table.skills === 650 &&
      table.contact === 525 &&
      Math.min(...Object.values(table)) >= 400 &&
      Math.max(...Object.values(table)) === 800 &&
      monotonic &&
      read("app/experimental/data.ts").includes("export const inkW = (id: string) => Math.round(400 + 400 * CITY_MASS[id]);") /* #248 supersedes: definition moved to data.ts so server Index prints it */ &&
      map.includes('style={{ "--ink-w": inkW(n.id) } as React.CSSProperties}') &&
      map.includes("inkW: inkW(id)") &&
      map.includes('"--ink-w": ghost.inkW') &&
      css.includes(".globe-node .gn-title{font-size:15.5px;font-weight:var(--ink-w,700);") &&
      css.includes(".pill-ghost .pg-title{font-size:15.5px;font-weight:var(--ink-w,700);") &&
      css.includes(".globe-node.tier1 .gn-title{font-size:17.5px}");
    if (!ok)
      violation(
        `mass ink drifted (table=${JSON.stringify(table)} monotonic=${monotonic})`,
        "keep inkW = 400 + 400*CITY_MASS in data.ts (#248 moved it from MapPage.tsx) (grokset 800, skillopt 788, orchestrade 700, skills 650, contact 525, monotonic in mass, within loaded 400-800), pill + ghost --ink-w var, gn-title/pg-title font-weight var(--ink-w,700), tier sizes unchanged",
        "app/experimental/MapPage.tsx + experimental.css",
      );
  });
});

describe("CONCURRENT AVENUES (#202)", () => {
  /* Wave 88: every street plan was the same compass cross —
     discord lived alone and education eight-deep had identical
     streets. One avenue per simultaneously-lived city, true
     bearing in CITY_BASIS, length = overlap. Failures: gate
     drifting to 0 (brief crossings pave streets, discord gains
     avenues), angle in NODE_BASIS (mispoints by bearingOf),
     finale fence dropped (skills/contact stripped bare or
     avenue'd on invented spans), one shared stroke path
     (merged near-parallel stems stop reading brighter). */
  it("62 directed avenues, gate in the 0.33/0.41 gap, finale fenced", async () => {
    const map = read("app/experimental/MapPage.tsx");
    const { NODES, AVENUES, AVENUE_MIN_YEARS, AVENUE_MAX_OVERLAP, avenueLen } =
      await import("../../app/experimental/data");
    const degrees = Object.fromEntries(
      NODES.map((n) => [n.id, AVENUES[n.id].length]));
    const want: Record<string, number> = {
      education: 10, grokset: 9, tutor: 9, skillopt: 7,
      "ucsc-research": 5, vitae: 5, orchestrade: 4, genplay: 4,
      algoverse: 4, retention: 4, trustd: 1, discord: 0,
      skills: 0, contact: 0,
    };
    const total = Object.values(degrees).reduce((a, b) => a + b, 0);
    /* gate gap recomputed from spans: largest excluded overlap
       below the gate, smallest included above it */
    const real = NODES.filter((n) => n.id !== "skills" && n.id !== "contact");
    let maxExcluded = -Infinity, minIncluded = Infinity;
    for (const n of real) for (const m of real) {
      if (n.id === m.id) continue;
      const ov = Math.min(n.span[1], m.span[1]) -
        Math.max(n.span[0], m.span[0]);
      if (ov >= AVENUE_MIN_YEARS) minIncluded = Math.min(minIncluded, ov);
      else maxExcluded = Math.max(maxExcluded, ov);
    }
    /* lamp total recomputed: centreline lamps at occupied ring
       radii where r < len - 0.03 */
    let lamps = 0;
    for (const n of NODES) {
      const radii = n.authors ? [0.34, 0.58, 0.8] : [0.42, 0.74];
      for (const av of AVENUES[n.id])
        for (const rr of radii)
          if (rr < avenueLen(av.overlap) - 0.03) lamps += 1;
    }
    const geomBlock = map.slice(map.indexOf("const AVENUE_GEOM"),
      map.indexOf("const HOME"));
    const ok =
      JSON.stringify(degrees) === JSON.stringify(
        Object.fromEntries(NODES.map((n) => [n.id, want[n.id]]))) &&
      total === 62 &&
      Math.abs(AVENUE_MIN_YEARS - 1 / 3) < 1e-12 &&
      maxExcluded < 1 / 3 && Math.abs(maxExcluded - 0.33) < 0.005 &&
      Math.abs(minIncluded - 0.41) < 0.005 &&
      Math.abs(AVENUE_MAX_OVERLAP - 1.74) < 0.005 &&
      Math.abs(avenueLen(0.41) - 0.687) < 0.002 &&
      Math.abs(avenueLen(1.74) - 0.97) < 1e-9 &&
      avenueLen(0.41) < avenueLen(0.66) &&
      avenueLen(0.66) < avenueLen(1.24) &&
      avenueLen(1.24) < avenueLen(1.74) &&
      lamps === 96 &&
      geomBlock.includes("CITY_BASIS[n.id]") &&
      !geomBlock.includes("NODE_BASIS") &&
      map.includes("if (LANE_EXCLUDED.has(n.id)) {") &&
      map.indexOf("if (LANE_EXCLUDED.has(n.id)) {") <
        map.indexOf("ctx.moveTo(-0.97, 0); ctx.lineTo(0.97, 0);") &&
      map.includes("AVENUE_GEOM[n.id].forEach((av, ai) => {") &&
      map.includes("ctx.moveTo(ca * 0.16, sa * 0.16);") &&
      map.includes("ai * 1.7 + rr * 23");
    if (!ok)
      violation(
        `concurrent avenues drifted (degrees=${JSON.stringify(degrees)} total=${total} maxExcluded=${maxExcluded} minIncluded=${minIncluded} max=${AVENUE_MAX_OVERLAP} lamps=${lamps})`,
        "keep AVENUE_MIN_YEARS 1/3 in data.ts (62 directed avenues, education 10 / discord 0 / skills+contact 0, gate in the 0.33/0.41 gap, max overlap 1.74, avenueLen 0.687@0.41 to 0.97@1.74, 96 centreline lamps), AVENUE_GEOM angles in CITY_BASIS never NODE_BASIS, cross/lamps/dashed only under the LANE_EXCLUDED gate, per-avenue stroke from r=0.16 with lamp phase ai*1.7+rr*23 in MapPage.tsx",
        "app/experimental/data.ts + MapPage.tsx",
      );
  });
});

describe("SEE ALSO (#203)", () => {
  /* Wave 88: globe drew 8 evidence arcs, Index named none.
     SEE_ALSO prints the full arc set in departure grammar.
     Failures: ARC_MIN_SHARED drifting to 2 (17 arcs, islands
     vanish), sort inversion (weakest neighbour first), island
     fence dropped (empty line on trustd/retention/discord),
     count numerals creeping in, phone line wrapping to 3. */
  it("evidence neighbours printed, islands absent, widths model", async () => {
    const tsx = read("app/experimental/Experimental.tsx");
    const css = read("app/experimental/experimental.css");
    const { NODES, ENTRY_TOKENS, SEE_ALSO, ARC_MIN_SHARED } =
      await import("../../app/experimental/data");
    /* recompute arcs from ENTRY_TOKENS, real 12 only */
    const real = NODES.filter((n) => n.id !== "skills" && n.id !== "contact");
    const idxOf = new Map(NODES.map((n) => [n.id, n.idx]));
    const acc = new Map<string, { id: string; shared: number }[]>();
    let arcCount = 0;
    for (let i = 0; i < real.length; i++)
      for (let j = i + 1; j < real.length; j++) {
        const a = ENTRY_TOKENS.get(real[i].id)!;
        const b = ENTRY_TOKENS.get(real[j].id)!;
        let shared = 0;
        for (const t of a) if (b.has(t)) shared += 1;
        if (shared < 3) continue;
        arcCount += 1;
        for (const [from, to] of [[real[i].id, real[j].id],
          [real[j].id, real[i].id]] as const) {
          const list = acc.get(from) ?? [];
          list.push({ id: to, shared });
          acc.set(from, list);
        }
      }
    const want = new Map([...acc].map(([id, list]) => [id, list
      .sort((x, y) => y.shared - x.shared ||
        idxOf.get(x.id)!.localeCompare(idxOf.get(y.id)!))
      .map((x) => x.id)]));
    const degrees = Object.fromEntries(NODES.map((n) =>
      [n.id, SEE_ALSO.get(n.id)?.length ?? 0]));
    /* longest printed line, in ch — titles only since the
       2026-12-26 deslop (#206) deleted idx citation numerals */
    const line = (id: string) => "see also " +
      SEE_ALSO.get(id)!.map((m) =>
        NODES.find((x) => x.id === m)!.title).join(" · ");
    const longest = Math.max(...[...SEE_ALSO.keys()].map(
      (id) => line(id).length));
    const longestPhone = longest;
    const ok =
      ARC_MIN_SHARED === 3 && arcCount === 8 &&
      JSON.stringify([...SEE_ALSO].sort()) ===
        JSON.stringify([...want].sort()) &&
      degrees.algoverse === 3 &&
      ["skillopt", "grokset", "education", "orchestrade",
        "ucsc-research"].every((id) => degrees[id] === 2) &&
      ["tutor", "genplay", "vitae"].every((id) => degrees[id] === 1) &&
      ["trustd", "retention", "discord", "skills", "contact"]
        .every((id) => !SEE_ALSO.has(id)) &&
      longest <= 66 && longest * 7.48 <= 602 &&
      tsx.includes("{SEE_ALSO.has(n.id) && (") &&
      tsx.includes('className="idx-seealso"') &&
      /* #230 supersedes: anchor carries the See also aria-label */
      tsx.includes("aria-label={`See also ${m.title}`}>{m.title}</a>") &&
      !stripComments(tsx).includes('className="cnum"') &&
      !tsx.includes("idx-seealso-title") &&
      !/see also[^<]*\{[^}]*shared/.test(tsx) &&
      css.includes(".idx-seealso{font-family:var(--mono);font-size:11px;letter-spacing:.08em;");
    if (!ok)
      violation(
        `see also drifted (arcs=${arcCount} degrees=${JSON.stringify(degrees)} longest=${longest}ch phone=${longestPhone}ch)`,
        "keep SEE_ALSO derived from EVIDENCE_ARCS in data.ts (ARC_MIN_SHARED 3, 8 arcs, algoverse 3 / five 2 / three 1, trustd+retention+discord islands absent, shared-desc then idx, no count/idx numerals #206), departure-grammar .idx-seealso title-only line with #idx- anchors in Experimental.tsx",
        "app/experimental/data.ts + Experimental.tsx + experimental.css",
      );
  });
});

describe("WALL-CLOCK TURNS (#204)", () => {
  /* Wave 89: world clocks were per-rAF-tick — encounter every
     19.2s @60Hz vs 4.8s @240, capture window 2.5s vs 0.62s,
     pulses/spinTemp/erase advancing per pointermove in draw().
     k = elapsed/FRAME_MS (cap 250ms) rescales step + draw
     clocks; k=1 at 60Hz byte-identical. cityLag held. */
  it("rates fps-invariant, coast telescopes, k pins hold", () => {
    const map = read("app/experimental/MapPage.tsx");
    const FRAME_MS = 1000 / 60, CAP = 250;
    const kAt = (fps: number) =>
      Math.min(1000 / fps, CAP) / FRAME_MS;
    let ratesOk = true;
    for (const fps of [60, 120, 240]) {
      const k = kAt(fps), per = (inc: number) => inc * k * fps;
      ratesOk &&=
        Math.abs(per(0.00042) * 180 / Math.PI - 1.444) < 0.01 &&
        Math.abs(2 * Math.PI / per(0.0016) - 65.4) < 0.1 &&
        Math.abs(2 * Math.PI / per(0.0032) - 32.7) < 0.1 &&
        Math.abs(2 * Math.PI / per(0.00224) - 46.7) < 0.1 &&
        Math.abs(2 * Math.PI / per(0.00544) - 19.2) < 0.1 &&
        Math.abs(150 / (k * fps) - 2.5) < 1e-9 &&
        Math.abs(1 / per(0.007) - 2.38) < 0.01 &&
        Math.abs((2026.99 - 2024.58) / per(0.02) - 2.01) < 0.01;
    }
    const halfLifeMs = Math.log(0.5) / Math.log(0.88) * FRAME_MS;
    /* 3fps headless: cap-limited 75% rate, declared */
    const capRatio = kAt(3) * 3 / 60;
    /* coast integral telescopes over any partition */
    let vel = 0.0143, coast = 0;
    for (let r = 0; r < 20; r++)
      for (const k of [15, 0.25, 4, 1, 2, 0.5]) {
        const dk = Math.pow(0.88, k);
        coast += vel * (1 - dk) / 0.12;
        vel *= dk;
      }
    /* lerp partition law */
    let grow = 0;
    for (const k of [4, 0.25, 15, 1])
      grow += (1 - grow) * (1 - Math.pow(0.89, k));
    const ok = ratesOk &&
      Math.abs(halfLifeMs - 90.4) < 0.5 &&
      capRatio >= 0.7 && Math.abs(capRatio - 0.75) < 1e-9 &&
      Math.abs(coast - 0.0143 / 0.12) < 1e-9 &&
      Math.abs(grow - (1 - Math.pow(0.89, 20.25))) < 1e-12 &&
      map.includes("const FRAME_MS = 1000 / 60, FRAME_DT_CAP_MS = 250;") &&
      map.includes("const k = Math.min(nowMs - lastStepT.current, FRAME_DT_CAP_MS) / FRAME_MS;") &&
      map.includes("lastStepT.current = performance.now() - FRAME_MS;") &&
      map.includes("rot.current.yaw += 0.00042 * k;") &&
      map.includes("orbit.current.ang += 0.0016 * k;") &&
      map.includes("vel.current.yaw += torque * k;") &&
      map.includes("grav.current.frames += k;") &&
      map.includes("const dk = Math.pow(decay, k);") &&
      map.includes("vel.current.yaw * (1 - dk) / (1 - decay)") &&
      map.includes("turnStep(orbit.current.human, orbit.current.model, drive * h, h)") &&
      map.includes("h.ang += h.vel * k;") &&
      map.includes("m.ang += m.vel * k;") &&
      map.includes("p.t += p.v * frameK;") &&
      map.includes("(1 - Math.pow(0.86, frameK))") &&
      map.includes("0.6 : 0.975, frameK") &&
      map.includes("cv.dataset.frameK = k.toFixed(3);") &&
      map.includes("crank.current.year + 0.02 * k") &&
      !map.includes("rot.current.yaw += 0.00042;") &&
      !map.includes("p.t += p.v;") &&
      !map.includes("grav.current.frames++;");
    if (!ok)
      violation(
        `wall-clock turns drifted (ratesOk=${ratesOk} halfLife=${halfLifeMs} capRatio=${capRatio} coast=${coast} grow=${grow})`,
        "keep FRAME_MS 1000/60 + FRAME_DT_CAP_MS 250, k from lastStepT seeded in kick, auto-yaw/orbit/torque/frames/crank scaled by k, inertia exact-integral Math.pow(decay,k), turnStep substepped drive*h/h, draw frameK scaling pulses/spinTemp/erase, dataset.frameK readout in MapPage.tsx; no per-tick increments restored",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE GHOST KEEPS ITS GLASS (#205)", () => {
  /* Wave 89: ghost face was a frozen .86/.82/.86 photograph of a
     mid-sphere pill — centre pill (.66) darkened +.20 in one
     frame, limb (.96) cleared, frost 14px -> 0, shadow flat .28.
     spawnGhost now reads the live pill dataset.face (clamped to
     the pill law's [.66,.96], .86 fallback) and the ghost carries
     --face/--shadow-a beside --ink-w (w87). Rest frame identical:
     ghost unmounted at rest. */
  it("face law endpoints, shadow coupling, ghost material pins", () => {
    const map = read("app/experimental/MapPage.tsx");
    const css = read("app/experimental/experimental.css");
    const faceAt = (z: number) =>
      Math.round((0.66 + 0.30 * (1 - Math.min(1, Math.max(0, z))) ** 2) * 100) / 100;
    const shadowA = (face: number) => 0.42 * face / 0.86;
    const ghostBlock = css.slice(css.indexOf(".pill-ghost{"),
      css.indexOf(".pill-ghost .pg-idx"));
    const ok =
      faceAt(1) === 0.66 && faceAt(0) === 0.96 &&
      Math.abs(faceAt(0.31) - 0.80) < 0.005 &&
      Math.abs(shadowA(0.66) - 0.322) < 0.001 &&
      Math.abs(shadowA(0.80) - 0.391) < 0.001 &&
      Math.abs(shadowA(0.86) - 0.420) < 1e-9 &&
      Math.abs(shadowA(0.96) - 0.469) < 0.001 &&
      map.includes("const raw = Number(labelRefs.current.get(id)?.dataset.face);") &&
      map.includes("const face = Number.isFinite(raw) ? Math.min(.96, Math.max(.66, raw)) : .86;") &&
      map.includes('"--face": ghost.face,') &&
      map.includes('"--shadow-a": (0.42 * ghost.face / 0.86).toFixed(3),') &&
      map.includes('"--ink-w": ghost.inkW,') &&
      ghostBlock.includes("rgba(36,52,92,var(--face,.86))") &&
      ghostBlock.includes("rgba(25,36,64,calc(var(--face,.86) - .04))") &&
      ghostBlock.includes("rgba(20,29,54,var(--face,.86))") &&
      ghostBlock.includes("backdrop-filter:blur(14px)") &&
      ghostBlock.includes("rgba(6,11,26,var(--shadow-a,.42))") &&
      !ghostBlock.includes("rgba(36,52,92,.86)") &&
      !ghostBlock.includes("rgba(25,36,64,.82)") &&
      css.includes("@media (prefers-reduced-transparency:reduce){.pill-ghost{background:#1e2c52;backdrop-filter:none;-webkit-backdrop-filter:none}}") &&
      css.includes("@media (forced-colors:active){") &&
      /\.pill-ghost\{display:none\}/.test(css);
    if (!ok)
      violation(
        `ghost glass drifted (face centre=${faceAt(1)} limb=${faceAt(0.31)} far=${faceAt(0)} shadow=${shadowA(0.66)}/${shadowA(0.96)})`,
        "keep spawnGhost reading dataset.face clamped [.66,.96] with .86 fallback, ghost --face/--shadow-a (0.42*face/0.86) beside --ink-w in MapPage.tsx, .pill-ghost gradient var(--face,.86) with -.04 mid-stop + blur(14px) + var(--shadow-a,.42), no hard-coded .86/.82 stops, reduced-transparency opaque + forced-colors hidden in experimental.css",
        "app/experimental/MapPage.tsx + experimental.css",
      );
  });
});

describe("FERROFLUID WORLD + DESLOP LAW (#206, 2026-12-26)", () => {
  /* His order: entire world ferrofluid (WebGL shader body under
     the 2D canvas, dot globe deleted), name once on the first
     screen, no numbering, no coordinate readouts, no hero
     stats/thesis/legend/socials. Failures: dot body or numbering
     creeping back, brand text duplicating the backdrop name,
     fluid fallback/reduced-motion path dropped. */
  it("fluid body wired: shader, fallback blob, reduced static, DPR cap", () => {
    const map = mapSrc();
    const fluid = fluidSrc();
    const ok =
      exists("app/experimental/Ferrofluid.ts") &&
      fluid.includes('canvas.getContext("webgl2"') &&
      fluid.includes("if (!gl) return null;") &&
      fluid.includes("float cones(vec2 p, float s, float t, float ord, float fld, out float tip){") /* #253 supersedes: fld parameter */ &&
      fluid.includes("uniform vec2 uMag;") &&
      fluid.includes("const dpr = Math.min(1.5, window.devicePixelRatio || 1);") &&
      fluid.includes("gl!.enable(gl!.SCISSOR_TEST);") &&
      map.indexOf('className="fluid-canvas"') <
        map.indexOf('className="globe-canvas"') &&
      map.includes('canvas.dataset.fluid = fluidRef.current ? "webgl" : "fallback";') &&
      map.includes("if (!fluidOk) {") &&
      map.includes("blob.addColorStop(0, `rgba(${Math.round(27 * dimK)},${Math.round(44 * dimK)},${Math.round(82 * dimK)},1)`);") /* #287 supersedes: dimK-scaled stops, exact at dive 0 */ &&
      map.includes("blob.addColorStop(1, `rgba(${Math.round(4 * dimK)},${Math.round(6 * dimK)},${Math.round(15 * dimK)},1)`);") /* #287 supersedes */ &&
      map.includes("time: reduced.current ? 7.3 : now / 1000,") &&
      map.includes("magStr: fStr,") &&
      map.includes("shiftX: HOME.yaw * 0.55 - (2 / 3) * (rot.current.yaw - HOME.yaw),") /* #247 supersedes: yaw shift decreases, spikes turn WITH the world */ &&
      noDotBody(map);
    if (!ok)
      violation(
        "ferrofluid world unwired: shader/fallback/reduced path dropped or dot body restored",
        "keep Ferrofluid.ts WebGL2 cones+magnet, DPR cap 1.5, scissor, fluid canvas under 2D canvas, dataset.fluid, no-WebGL fallback blob (27,44,82)->(4,6,15) dimK-scaled (#287), reduced static time 7.3, pattern shift with yaw/pitch; no dot loop/body gradient/graticule/dial (#206)",
        "app/experimental/Ferrofluid.ts + MapPage.tsx",
      );
  });
  it("name once on first screen: brand is a dot, backdrop name is the h1", () => {
    const map = mapSrc();
    const brandAt = map.indexOf('className="brand"');
    const brand = map.slice(brandAt, map.indexOf("</button>", brandAt));
    const h1s = map.split('className="globe-name"').length - 1;
    const ok =
      brandAt > 0 &&
      brand.includes('aria-label="Berat Ercevik — overview"') &&
      brand.includes('<span className="brand-dot" aria-hidden="true" />') &&
      !/>[^<]*Berat/.test(brand) &&
      !brand.includes("BERAT") &&
      h1s === 1 &&
      map.includes('<h1 className="globe-name" aria-label="Berat Ercevik">') &&
      map.includes('BERAT <span className="cy">ERCEVIK</span>');
    if (!ok)
      violation(
        `name duplicated on first screen (brand text back or backdrop h1 count=${h1s})`,
        "keep nav brand as fluid-dot mark with aria-label only (no name text) and exactly one .globe-name h1 backdrop in MapPage.tsx (#206)",
        "app/experimental/MapPage.tsx",
      );
  });
  it("no numbering, no coordinate readouts, no hero stats in JSX", () => {
    const jsx = mapSrc() + "\n" + expSrc();
    const banned = [
      "gn-idx", "lnum", "cnum", "pg-idx", "sk-num", "m-count",
      "pmeta", "map-coords", "idx-coords", "idx-depth",
      "idx-bracket", "idx-ghost-num", "idx-num", "hero-stats", "hero-social",
      "coordsRef", "<MeridianPlate", "<sup>×",
      "{n.idx}", "{sel.idx}", "{next.idx}", "{m.idx}",
      "{ghost.idx}", "{z.num}", "{r.num}", "<b>{sel.idx}</b>",
    ];
    const found = banned.filter((t) => jsx.includes(t));
    const ok =
      found.length === 0 &&
      !/Fig\. \d|FIG\. \d/.test(jsx) &&
      !jsx.includes("idx-num"); /* wave 93: spacer deleted with its column */
    if (!ok)
      violation(
        `numbering/coordinate/stats chrome restored in JSX: ${found.join(", ")}`,
        "keep gn-idx/lnum/cnum/FIG./idx-num/pmeta/map-coords/hero-stats and all printed idx/num/sup-count tokens out of MapPage.tsx + Experimental.tsx JSX (#206; wave 93 deleted the idx-num spacer)",
        "app/experimental/MapPage.tsx + Experimental.tsx",
      );
  });
});

describe("THE WORLD NEVER VANISHES (#207, wave 90, 2026-12-26)", () => {
  /* Context loss after creation left a transparent fluid canvas
     forever: fluidOk stayed true so the fallback blob never
     painted, dataset.fluid lied "webgl", and a restored context
     held dead GL objects. Failures: restored listener dropped,
     fluidOk un-gated from fluidLost, onState(false) dropped so
     MapPage never learns, dataset/kick wake dropped so reduced
     motion never repaints the blob. */
  it("context loss paints blob, restore re-inits GL and resumes fluid", () => {
    const map = mapSrc();
    const fluid = fluidSrc();
    const ok =
      fluid.includes("onState?: (ok: boolean) => void") &&
      fluid.includes("const init = (): boolean => {") &&
      fluid.includes("if (!init()) return null;") &&
      fluid.includes('canvas.addEventListener("webglcontextlost"') &&
      fluid.includes("e.preventDefault(); lost = true; onState?.(false);") &&
      fluid.includes('canvas.addEventListener("webglcontextrestored"') &&
      fluid.includes("lost = !init(); onState?.(!lost);") &&
      map.includes("const fluidLost = useRef(false);") &&
      map.includes("fluidLost.current = !ok;") &&
      map.includes('canvasRef.current.dataset.fluid = ok ? "webgl" : "fallback";') &&
      map.includes("const fluidOk = !!fluidRef.current && !fluidLost.current;") &&
      /* kick wake inside the creation callback, before fluidOk */
      map.indexOf("kickRef.current();", map.indexOf("fluidLost.current = !ok;")) <
        map.indexOf("const fluidOk") &&
      map.indexOf("kickRef.current();", map.indexOf("fluidLost.current = !ok;")) > 0 &&
      /* kickRef declared exactly once (hoisted beside fluidRef) */
      map.split("const kickRef = useRef").length - 1 === 1 &&
      map.indexOf("const kickRef = useRef") <
        map.indexOf("createFerrofluid(fluidCanvasRef.current");
    if (!ok)
      violation(
        "context-loss fallback unwired: world can vanish silently again",
        "keep Ferrofluid onState + init() re-run on webglcontextrestored, onState?.(false) on loss, MapPage fluidLost gating fluidOk, dataset.fluid flip + kickRef wake in the creation callback, single hoisted kickRef (#207)",
        "app/experimental/Ferrofluid.ts + MapPage.tsx",
      );
  });
});

describe("TOOLBOX REVERSE INDEX + CLAUSE COUNTER DELETED (#208, wave 90, 2026-12-26)", () => {
  /* 17 skills cited nowhere they were used; exact-component tag
     match derives where each worked (12 cite, 5 honestly empty).
     Failures: substring match (React -> Retention false-cite),
     finale exclusion dropped (skills self-cites), split dropped
     (BERTopic/React/PostgreSQL rows break), hand-added ref,
     idx numerals instead of titles, clause counter restored
     (last rendered numbering deslop's JSX scan could not see). */
  it("skill refs recomputed exact, 12 cited / 5 empty, titles only", async () => {
    const tsx = read("app/experimental/Experimental.tsx");
    const css = read("app/experimental/experimental.css");
    const { NODES, SKILLS, SKILL_REFS, JOIN_ORDER } =
      await import("../../app/experimental/data");
    const comps = (s: string) =>
      s.split(/[/&·]/).map((c) => c.trim().toLowerCase());
    const byId = new Map(NODES.map((n) => [n.id, n]));
    const want = new Map<string, string[]>();
    for (const g of SKILLS) for (const skill of g.items) {
      const w = new Set(comps(skill));
      const refs = JOIN_ORDER.filter((id) =>
        byId.get(id)!.tags.some((t) => comps(t).some((c) => w.has(c))));
      if (refs.length) want.set(skill, refs);
    }
    const all = SKILLS.flatMap((g) => g.items);
    const empty = all.filter((s) => !SKILL_REFS.has(s));
    const line = (s: string) => SKILL_REFS.get(s)!
      .map((id) => byId.get(id)!.title).join(" · ");
    const longest = Math.max(...[...SKILL_REFS.keys()].map((s) => line(s).length));
    const ok =
      all.length === 17 && SKILL_REFS.size === 12 &&
      JSON.stringify([...SKILL_REFS].sort()) ===
        JSON.stringify([...want].sort()) &&
      JSON.stringify(SKILL_REFS.get("Python")) ===
        JSON.stringify(["algoverse", "ucsc-research", "genplay", "orchestrade"]) &&
      JSON.stringify(SKILL_REFS.get("React / Next.js")) ===
        JSON.stringify(["trustd"]) &&
      JSON.stringify(empty.sort()) === JSON.stringify(
        ["C / C++", "Data collection & analysis", "Java",
         "Multi-agent systems", "SQL"].sort()) &&
      [...SKILL_REFS.values()].flat()
        .every((id) => id !== "skills" && id !== "contact") &&
      longest === 54 &&
      tsx.includes('className="sk-refs"') &&
      tsx.includes("SKILL_REFS.has(i)") &&
      /* #230 supersedes: anchor carries the where-used aria-label */
      tsx.includes("aria-label={`${m.title}, where ${i} was used`}>{m.title}</a>") &&
      !/sk-refs[\s\S]{0,400}\{m\.idx\}/.test(tsx) &&
      css.includes(".idx-skillcol li{display:flex;align-items:baseline;flex-wrap:wrap;") &&
      css.includes(".sk-refs a{color:var(--muted);white-space:nowrap}") &&
      css.includes(".idx-skillcol .sk-name{white-space:nowrap}") &&
      css.includes("#index .sk-refs a::after{content:none}") &&
      !css.includes("counter(clause");
    if (!ok)
      violation(
        `toolbox reverse index drifted (cited=${SKILL_REFS.size} empty=${empty.join(",")} longest=${longest}ch)`,
        "keep SKILL_REFS exact-component tag match in data.ts (split / & ·, finale excluded, JOIN_ORDER refs, 12 cited / 5 named empty, Python 4 in join order), title #idx- anchors in .sk-refs, flex-wrap + ref nowrap + print suppression in experimental.css, no counter(clause anywhere (#208)",
        "app/experimental/data.ts + Experimental.tsx + experimental.css",
      );
  });
});

describe("LATENCY IS COPRESENCE (#209, wave 91, 2026-12-26)", () => {
  /* Pulse speed was a die roll (0.006 + random*0.004); a turn
     between parties never in the room together now arrives
     later — speed reads off the same co-presence that already
     dims/beads the strand. Endpoints are the old random range
     verbatim. Failures: law inverted (never-together fastest),
     random v restored, predict pulse routed through the law
     (a prediction is not a reply; it would silently speed
     0.007 -> 0.010), endpoints silently retuned. */
  it("copresence table and pulse speeds recomputed from spans", async () => {
    const { NODES, EVIDENCE_ARCS, pulseSpeedOf, PULSE_V_MIN, PULSE_V_SPAN } =
      await import("../../app/experimental/data");
    const byId = new Map(NODES.map((n) => [n.id, n]));
    const rows = EVIDENCE_ARCS.map(({ a, b }) => {
      const sa = byId.get(a)!.span, sb = byId.get(b)!.span;
      const overlap = Math.max(0,
        Math.min(sa[1], sb[1]) - Math.max(sa[0], sb[0]));
      const copres = Math.min(1, Math.max(0, overlap /
        Math.min(sa[1] - sa[0], sb[1] - sb[0])));
      return { id: [a, b].sort().join("|"), copres, v: pulseSpeedOf(copres) };
    });
    const copresSorted = rows.map((r) => r.copres).sort((x, y) => x - y);
    const wantCopres = [0, 0.219512, 0.5, 1, 1, 1, 1, 1];
    const vSorted = rows.map((r) => r.v).sort((x, y) => x - y);
    const wantV = [0.006, 0.006878, 0.008, 0.01, 0.01, 0.01, 0.01, 0.01];
    const byCopres = [...rows].sort((x, y) => x.copres - y.copres);
    const ok =
      rows.length === 8 &&
      copresSorted.every((c, i) => Math.abs(c - wantCopres[i]) <= 0.005) &&
      rows.find((r) => r.copres === 0)?.id === "orchestrade|vitae" &&
      vSorted.every((v, i) => Math.abs(v - wantV[i]) <= 1e-6) &&
      byCopres.every((r, i) => i === 0 || r.v >= byCopres[i - 1].v) &&
      PULSE_V_MIN === 0.006 && PULSE_V_SPAN === 0.004 &&
      pulseSpeedOf(0) === 0.006 && pulseSpeedOf(1) === 0.01 &&
      Math.abs(1 / (60 * pulseSpeedOf(0)) - 2.778) < 0.001 &&
      Math.abs(1 / (60 * pulseSpeedOf(1)) - 1.667) < 0.001;
    if (!ok)
      violation(
        `latency law drifted (rows=${rows.map((r) => `${r.id}:${r.copres.toFixed(4)}->${r.v.toFixed(6)}`).join(" ")})`,
        "keep pulseSpeedOf = 0.006 + 0.004*copres in data.ts; 8 arcs, copres {0, 0.219512, 0.5, 1x5}, zero arc orchestrade|vitae, speeds {0.006, 0.006878, 0.008, 0.010x5}, transit 2.778s/1.667s (#209)",
        "app/experimental/data.ts",
      );
  });
  it("spawnPulse wired to the law; predict pulse fenced at 0.007", () => {
    const map = read("app/experimental/MapPage.tsx");
    const data = read("app/experimental/data.ts");
    const spawnAt = map.indexOf("const spawnPulse");
    const spawn = map.slice(spawnAt, map.indexOf("const burst", spawnAt));
    const ok =
      map.includes("v: pulseSpeedOf(a.copres)") &&
      spawn.length > 0 && !spawn.includes("Math.random() * 0.004") &&
      map.includes("v: 0.007, loud: true") &&
      !map.includes("pulseSpeedOf(1)") &&
      data.includes("export const PULSE_V_MIN = 0.006;") &&
      data.includes("export const PULSE_V_SPAN = 0.004;");
    if (!ok)
      violation(
        "pulse wiring drifted (random v back, or predict pulse routed through the latency law)",
        "spawnPulse v: pulseSpeedOf(a.copres) with no Math.random() * 0.004; predict pulse stays v: 0.007, loud: true and never pulseSpeedOf(1); PULSE_V_MIN/SPAN pinned 0.006/0.004 in data.ts (#209)",
        "app/experimental/MapPage.tsx + data.ts",
      );
  });
});

describe("THE CITATION PRINTS (#210, wave 91, 2026-12-26)", () => {
  /* Print/no-JS lost the only three entry destinations (bare
     Paper/View code pills; no attr(href) anywhere) and the
     BibTeX text existed only behind a JS clipboard button —
     the Index billed as the complete print record missing the
     one content class a paper record exists to carry. The
     control now degrades into the content: JS screen keeps
     the pills, print/no-JS get destination + full BibTeX.
     Failures: dest rendered for contact (mailto leaks into
     print), pre-wrap dropped (163ch author line overflows
     Letter), screen display:none dropped (rest frame moves),
     noscript reveal dropped, hand-typed dest string drifting
     from data.ts. Resume href is a relative path — fenced
     out, no domain invented. */
  it("3 destinations / 2 bibs recomputed; JSX/CSS/noscript pins", async () => {
    const tsx = read("app/experimental/Experimental.tsx");
    const css = read("app/experimental/experimental.css");
    const page = read("app/experimental/page.tsx");
    const { NODES } = await import("../../app/experimental/data");
    const dest = (h: string) => h.replace(/^https:\/\//, "");
    const linked = NODES.filter((n) => n.link && n.id !== "contact");
    const bibbed = NODES.filter((n) => n.bib);
    const dests = Object.fromEntries(linked.map((n) => [n.id, dest(n.link!.href)]));
    const maxDest = Math.max(...Object.values(dests).map((d) => d.length));
    const maxBibLine = Math.max(...bibbed.flatMap((n) =>
      n.bib!.split("\n").map((l) => l.length)));
    const printAt = css.indexOf("@media print{\n  @page");
    const print = css.slice(printAt, css.indexOf("\n}", printAt));
    const ok =
      JSON.stringify(dests) === JSON.stringify({
        skillopt: "openreview.net/forum?id=nZYF0aPAMP",
        grokset: "arxiv.org/abs/2602.21236",
        discord: "github.com/bercev/Discord-Chatbot-AI",
      }) &&
      maxDest === 36 &&
      JSON.stringify(bibbed.map((n) => n.id).sort()) ===
        JSON.stringify(["grokset", "skillopt"]) &&
      bibbed.every((n) => n.bib!.split("\n").length === 7) &&
      maxBibLine === 163 &&
      !linked.some((n) => n.id === "skills") &&
      tsx.split('className="idx-dest"').length === 2 &&
      tsx.indexOf('n.id === "contact"') < tsx.indexOf('className="idx-dest"') &&
      tsx.includes('className="idx-dest">{n.link.href.replace(/^https:\\/\\//, "")}</span>') &&
      tsx.includes('className="idx-bib">{n.bib}</pre>') &&
      tsx.includes('<span className="idx-bibbtn"><BibButton') &&
      !tsx.includes("openreview") && !tsx.includes("arxiv.org") &&
      !tsx.includes("Discord-Chatbot-AI") &&
      css.includes(".idx-dest{display:none;flex-basis:100%") &&
      css.includes(".idx-bib{display:none;flex-basis:100%") &&
      print.includes(".idx-dest{display:block;flex-basis:100%") &&
      print.includes(".idx-bib{display:block;flex-basis:100%") &&
      print.includes("white-space:pre-wrap") &&
      print.includes(".idx-bibbtn{display:none}") &&
      page.includes(".idx-dest,.idx-bib{display:block !important}") &&
      page.includes(".idx-bibbtn{display:none !important}");
    if (!ok)
      violation(
        `citation print drifted (dests=${JSON.stringify(dests)} maxDest=${maxDest} maxBibLine=${maxBibLine})`,
        "keep dest/bib rendered from n.link.href (https stripped) / n.bib in the non-contact idx-links branch only, idx-bibbtn wrapper on BibButton, screen display:none + print display:block/pre-wrap/bibbtn-hide in experimental.css, noscript reveal + bibbtn hide in page.tsx; 3 dests / 2 bibs, max dest 36ch, max bib line 163ch (#210)",
        "app/experimental/Experimental.tsx + experimental.css + page.tsx",
      );
  });
});

describe("CITY POLES + PREMULTIPLY/GRAIN (#211, wave 92, 2026-12-26)", () => {
  /* The body was the one surface that knew nothing: height() had
     no city term, translucent plazas let full spikes show
     through, CITY_MASS drove every system except the fluid.
     Each front city is now a pole: cradle amp z-gated
     clamp(z*2.2)*(0.45+0.55m), invR2 58-32m, max-not-sum,
     suppression 1-0.62*pole on the base spike term only (magnet
     added untaxed after — pointer field stronger than pole
     field), lift pole*0.09. Cradle lives in warped space and
     breathes with the silhouette — declared, not compensated.
     Fold: output was unpremultiplied vec4(col, cov) into
     premultiplied blending + compositor (bright halo in the cov
     band); now col*cov plus +-0.5 LSB grain scaled by cov.
     Failures: z-gate dropped (back city cradles through body),
     mass constant, suppression deleted, array shrinks below
     NODES, max->sum trench, magnet taxed by pole, premultiply
     reverted, grain unscaled (speckle outside body). */
  it("mass/amp/suppression/lift/invR2 table recomputed; shader + fill pins", async () => {
    const fluid = read("app/experimental/Ferrofluid.ts");
    const map = read("app/experimental/MapPage.tsx");
    const { NODES } = await import("../../app/experimental/data");
    const raw = NODES.map((n) =>
      (n.tier === 1 ? 3 : 1) + 0.5 * n.tags.length + 0.5 * n.body.length +
      0.25 * (n.authors ? n.authors.split(",").length : 0));
    const max = Math.max(...raw);
    const mass = Object.fromEntries(NODES.map((n, i) => [n.id, raw[i] / max]));
    const anchors: Record<string, number> = {
      grokset: 1, skillopt: 0.969, orchestrade: 0.75,
      skills: 0.625, contact: 0.3125,
    };
    const table = Object.fromEntries(Object.entries(anchors).map(([id, m]) => {
      const amp = 0.45 + 0.55 * m; // full z-gate
      return [id, {
        amp: +amp.toFixed(3),
        spike: +(1 - 0.62 * amp).toFixed(3),
        lift: +(amp * 0.09).toFixed(3),
        invR2: +(58 - 32 * m).toFixed(1),
        r1e: +Math.pow(58 - 32 * m, -0.5).toFixed(3),
      }];
    }));
    const ok =
      NODES.length === 14 &&
      Object.entries(anchors).every(([id, m]) =>
        Math.abs(mass[id] - m) < 0.001) &&
      JSON.stringify(table) === JSON.stringify({
        grokset: { amp: 1, spike: 0.38, lift: 0.09, invR2: 26, r1e: 0.196 },
        skillopt: { amp: 0.983, spike: 0.391, lift: 0.088, invR2: 27, r1e: 0.192 },
        orchestrade: { amp: 0.863, spike: 0.465, lift: 0.078, invR2: 34, r1e: 0.171 },
        skills: { amp: 0.794, spike: 0.508, lift: 0.071, invR2: 38, r1e: 0.162 },
        contact: { amp: 0.622, spike: 0.614, lift: 0.056, invR2: 48, r1e: 0.144 },
      }) &&
      fluid.includes("uniform vec4 uPoles[14];") &&
      fluid.includes("pole = max(pole, uPoles[i].z * exp(-u));") /* #245 supersedes: u factored out for the meniscus ring */ &&
      !fluid.includes("pole += uPoles[i].z") &&
      fluid.includes("float baseAmp = (mix(0.30, 0.42, uVisc) + 0.05 * sin(t * 0.5)) * (1.0 - 0.62 * pole);") /* #249 supersedes: baseAmp, field folded */ &&
      fluid.includes("float spikeField = 0.5 * mag + 0.42 * pay;") &&
      fluid.includes("float h = dome + pole * 0.09 +") &&
      fluid.includes("gl!.uniform4fv(uPoles, f.poles);") &&
      fluid.includes('uPoles = U("uPoles[0]");') &&
      fluid.includes("o = vec4(col * cov + grain * cov, cov);") &&
      fluid.includes("(hash1(gl_FragCoord.xy) - 0.5) * (1.0 / 255.0)") &&
      !fluid.includes("vec4(col, cov)") &&
      map.includes("const poleBuf = useRef(new Float32Array(56));") &&
      map.includes("const m = CITY_MASS[n.id];") &&
      map.includes("const amp0 = zfade * (0.45 + 0.55 * m);") /* #322 supersedes #224 form: amp0 named, eff lerps to zfade, selected decay after */ &&
      map.includes("pb[i * 4 + 2] = (amp0 + (zfade - amp0) * eff) *") &&
      map.includes("(selectedRef.current === n.id ? 1 - 0.62 * dive : 1);") &&
      map.includes("pb[i * 4 + 3] = 58 - 32 * m;") &&
      map.includes("poles: poleBuf.current,");
    if (!ok)
      violation(
        `city poles drifted (mass=${JSON.stringify(mass)} table=${JSON.stringify(table)})`,
        "keep uPoles[14] max-not-sum cradles, amp clamp(p.z * 2.2, 0, 1)*(0.45+0.55*CITY_MASS), invR2 58-32*m, suppression on base spike term only with + 0.5 * mag untaxed, pole * 0.09 lift, premultiplied o = vec4(col * cov + grain * cov, cov) with grain (1.0 / 255.0) scaled by cov (#211)",
        "app/experimental/Ferrofluid.ts + MapPage.tsx",
      );
  });
});

describe("THE SKYLINES KEEP WALL TIME (#212, wave 92, 2026-12-26)", () => {
  /* lagStep was the last per-rAF-tick spring: skyline lean
     (mass-tuned, wave 55) settled in wall time inversely
     proportional to refresh rate — t90 at m=0.5 was 167ms
     @30Hz, 83 @60, 42 @120, 21 @240; snap 733ms @60 vs 183
     @240. The step is linear (u=[x-t,v], u'=M*u, det M=keep,
     eigenvalues sqrt(keep)e^{+-i theta}), so M^k = alpha*M +
     beta*I exactly (Cayley-Hamilton): k-scaling with zero new
     constants, partition-invariant, k=1 alpha=1/beta=0 so the
     60Hz hero is byte-identical. Failures: alpha exponent
     drift / naive alpha=k scaling, call site passing 1 instead
     of k, beta sign flip (invisible at k=1, caught at k=10),
     snap thresholds or caller cap drifting. */
  it("alpha/beta, theta table, partition invariance, t90 fps table; pins", () => {
    const map = read("app/experimental/MapPage.tsx");
    const law = (mass: number, k: number) => {
      const stiff = 0.16 / (0.45 + mass);
      const keep = 1 - (0.16 + 0.1 * mass);
      const theta = Math.acos((1 - keep * stiff + keep) / (2 * Math.sqrt(keep)));
      return {
        stiff, keep, theta,
        alpha: Math.pow(keep, (k - 1) / 2) * Math.sin(k * theta) / Math.sin(theta),
        beta: -Math.pow(keep, k / 2) * Math.sin((k - 1) * theta) / Math.sin(theta),
      };
    };
    const stepK = (
      s: { x: number; vx: number }, t: number, mass: number, k: number,
    ) => {
      const { stiff, keep, alpha, beta } = law(mass, k);
      const u = s.x - t;
      const mu = (1 - keep * stiff) * u + keep * s.vx;
      const mv = -keep * stiff * u + keep * s.vx;
      return { x: t + alpha * mu + beta * u, vx: alpha * mv + beta * s.vx };
    };
    const masses = [0.3125, 0.5, 1];
    const thetaDeg = masses.map((m) => +(law(m, 1).theta * 180 / Math.PI).toFixed(1));
    const k1Exact = masses.every((m) => {
      const { alpha, beta } = law(m, 1);
      return Math.abs(alpha - 1) < 1e-12 && Math.abs(beta) < 1e-12;
    });
    /* partition invariance: 10x k=1 = 1x k=10 = 2x k=5 = 20x k=0.5 */
    const partition = masses.every((m) => {
      const run = (n: number, k: number) => {
        let s = { x: 0, vx: 0 };
        for (let i = 0; i < n; i++) s = stepK(s, 9, m, k);
        return s;
      };
      const ref = run(10, 1);
      return [run(1, 10), run(2, 5), run(20, 0.5)].every((s) =>
        Math.abs(s.x - ref.x) < 1e-9 && Math.abs(s.vx - ref.vx) < 1e-9);
    });
    /* t90 at m=0.5, target 9: same wall time at every refresh */
    const t90 = [30, 60, 120, 240].map((hz) => {
      const k = 60 / hz;
      let s = { x: 0, vx: 0 };
      for (let tick = 1; tick < 10000; tick++) {
        s = stepK(s, 9, 0.5, k);
        if (s.x >= 8.1) return tick * (1000 / hz);
      }
      return -1;
    });
    const ok =
      JSON.stringify(thetaDeg) === JSON.stringify([24.3, 21.2, 15.4]) &&
      k1Exact && partition &&
      JSON.stringify(t90.map((ms) => +ms.toFixed(1))) ===
        JSON.stringify([100, 83.3, 75, 70.8]) && /* tick-quantised readings of one continuous crossing ~70ms; old per-tick spread was 167/83/42/21 */
      map.includes("const nxt = lagStepK(cur, t, CITY_MASS[n.id], k);") &&
      map.includes("Math.pow(keep, (k - 1) / 2) * Math.sin(k * theta) / Math.sin(theta)") &&
      map.includes("-Math.pow(keep, k / 2) * Math.sin((k - 1) * theta) / Math.sin(theta)") &&
      map.includes("Math.acos((1 - keep * stiff + keep) / (2 * Math.sqrt(keep)))") &&
      !map.includes("lagStep(cur") &&
      !map.includes("cityLag spring held") &&
      map.includes("Math.abs(nxt.x) < 0.05") &&
      map.includes("Math.abs(nxt.vx) < 0.02") &&
      map.includes("const cap = Math.min(9, R * LAG_CAP_R);");
    if (!ok)
      violation(
        `skylines wall time drifted (theta=${thetaDeg} k1=${k1Exact} partition=${partition} t90=${t90.map((v) => v.toFixed(1))})`,
        "keep lagStepK exact M^k = alpha*M + beta*I (alpha keep^((k-1)/2) sin(k theta)/sin theta, beta -keep^(k/2) sin((k-1) theta)/sin theta), call site lagStepK(cur, t, CITY_MASS[n.id], k), snap 0.05/0.02 and cap min(9, R*LAG_CAP_R) unchanged (#212)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("EMPTY GUTTER, no dead numeral column (#213, wave 93)", () => {
  /* Deslop (#206) deleted the numeral's text, not its column: all
     14 entries reserved a 64px grid column (+18px gap) for an
     empty div, prose starting 96px in, and ~73 lines of CSS
     styled classes nothing rendered (ghost numeral, meridian
     plate, coords, bracket, depth, cnum, sk-num), plus dead
     MeridianPlate code and the unread STATS export. Wave 93:
     single-column entry, strand lane is the left padding.
     Failures: 64px/36px grid restored, cascade override losing
     its 40 (prose falls back to 14 under the braid), strand
     re-keyed to the dead column, orphan class/code restored,
     phone lane padding leaking past 920 where the braid hides. */
  it("single column, lane geometry, orphans absent", () => {
    const exp = read("app/experimental/Experimental.tsx");
    const cssRaw = read("app/experimental/experimental.css");
    const css = stripComments(cssRaw);
    const data = read("app/experimental/data.ts");
    const orphans = [
      "idx-num", "idx-ghost-num", "idx-meridian", "idx-coords",
      "idx-bracket", "idx-depth", "idx-numwrap", "cnum", "sk-num",
      "MeridianPlate",
    ];
    const found = orphans.filter((t) => exp.includes(t) || cssRaw.includes(t));
    const num = (re: RegExp) => Number(css.match(re)?.[1]);
    const strand = num(/\.idx-strand\{position:absolute;left:(\d+)px/);
    const dot = num(/\.idx-strand-dot\{position:absolute;left:(\d+)px/);
    const plateStrand = num(/\.idx-entry\.plate \.idx-strand\{left:(\d+)px\}/);
    const plateDot = num(/\.idx-entry\.plate \.idx-strand-dot\{left:(\d+)px;/);
    const cap = num(/\.idx-main p\{[^}]*max-width:(\d+)px/);
    const skyline = num(/@media \(min-width:1101px\)\{\s*\.idx-ghost \.idx-skyline\{width:(\d+)px/);
    const gutter = 1124 - 18 - skyline - (40 + cap);
    const ok =
      found.length === 0 &&
      !/export const STATS/.test(data) &&
      !exp.includes("JOIN_DEPTH") && !exp.includes("SPAN_BRACKET") &&
      css.includes(".idx-entry{position:relative;overflow:hidden;display:grid;grid-template-columns:1fr;gap:18px;padding:28px 14px 28px 40px;") &&
      css.includes(".idx-entry{padding:38px 14px 38px 40px}") &&
      css.includes("@media (max-width:920px){.idx-entry{padding-left:14px}}") &&
      css.includes("  .idx-entry{grid-template-columns:1fr;gap:10px;padding:24px 6px}") &&
      !css.includes("grid-template-columns:64px 1fr;") &&
      !css.includes("grid-template-columns:36px 1fr;") &&
      css.includes(".idx-ghost{position:static;grid-column:1;") &&
      strand === 14 && dot === 20 && strand + 9 === dot + 3 &&
      plateStrand === 28 && plateDot === 34 && plateStrand + 9 === plateDot + 3 &&
      css.includes("margin:14px -14px;padding-left:54px;") &&
      css.includes(".idx-entry.plate{margin:12px -6px;padding-left:20px;") &&
      cap === 656 && gutter === 134 && gutter >= 100;
    if (!ok)
      violation(
        `empty gutter restored or lane geometry drifted (orphans=${found.join(",")} strand=${strand} dot=${dot} plate=${plateStrand}/${plateDot} cap=${cap} gutter=${gutter})`,
        "keep single-column .idx-entry (1fr, padding-left 40 at BOTH the base rule and the 38px cascade override, 14 at <=920 after the cascade), strand/dot 14/20 (plate 28/34, centres equal), plate padding-left 54 desktop / 20 phone, cap 656, and idx-num/ghost-num/meridian/coords/bracket/depth/numwrap/cnum/sk-num/MeridianPlate/STATS deleted (#213)",
        "app/experimental/experimental.css + Experimental.tsx + data.ts",
      );
  });
});

describe("THE FAN PRINTS ITS MARGIN (#214, wave 93)", () => {
  /* Held w89/w91/w92: the prediction fan drew rank-constant
     alphas [0.55, 0.28, 0.16] — a confident ranking where the
     scorer ties exactly (trustd 1/3-1/3-1/3, skills top-two,
     genplay 2nd/3rd) while panel chips draw true softmax
     shares. Alpha = 0.55 * share / share_max over survivors
     (chipShares): ceiling identical, ties equal. Failures:
     rank constants restored, share not normalised by share_max
     (ceiling sinks to ~0.29), commitPrune wither starting from
     a rank constant instead of the shown alpha, spin-temp
     flattening or the 0.16 prune floor drifting. */
  it("alpha table recomputed for all 14, ties equal, wiring pinned", async () => {
    const { NODES, ENTRY_TOKENS, LINKS } =
      await import("@/app/experimental/data");
    const ORDERED = [...NODES].sort((a, b) => a.idx.localeCompare(b.idx));
    const candidates = (id: string) => {
      if (id === "contact")
        return [{ id: "skillopt", prior: 0.4 }, { id: "skills", prior: 0.28 }];
      const mine = ENTRY_TOKENS.get(id)!;
      const linked = new Set(LINKS.flatMap(([a, b]) =>
        a === id ? [b] : b === id ? [a] : []));
      return ORDERED
        .filter((m) => m.id !== id && m.id !== "skills" && m.id !== "contact")
        .map((m) => {
          let shared = 0;
          for (const t of ENTRY_TOKENS.get(m.id)!) if (mine.has(t)) shared += 1;
          return { id: m.id, shared, idx: ORDERED.indexOf(m) };
        })
        .filter((c) => c.shared >= 1)
        .sort((a, b) => b.shared - a.shared ||
          Number(linked.has(b.id)) - Number(linked.has(a.id)) || a.idx - b.idx)
        .slice(0, 5)
        .map((c) => ({ id: c.id, prior: Math.min(1, 0.25 + 0.11 * c.shared) }));
    };
    const predict = (id: string) => {
      const scored = candidates(id)
        .map((c) => ({ ...c, score: c.prior }))
        .sort((a, b) => b.score - a.score || b.prior - a.prior);
      if (scored.length <= 2) return scored.map((c) => c.id);
      const epsilon = scored.slice(2).sort((a, b) => b.score - a.score)[0];
      return [...scored.slice(0, 2).map((c) => c.id), epsilon.id];
    };
    /* fresh learn state: score = prior, shares = softmax(priors) */
    const alphasOf = (id: string) => {
      const targets = predict(id);
      const pool = candidates(id);
      const scores = targets.map((t) =>
        pool.find((c) => c.id === t)?.prior ?? 0.1);
      const peak = Math.max(...scores);
      const exps = scores.map((v) => Math.exp(v - peak));
      const total = exps.reduce((a, b) => a + b, 0);
      const shares = exps.map((v) => v / total);
      const shareMax = Math.max(...shares);
      return shares.map((share) => 0.55 * share / shareMax);
    };
    const want: Record<string, number[]> = {
      skillopt: [0.55, 0.493, 0.395], grokset: [0.55, 0.403, 0.324],
      education: [0.55, 0.361, 0.324], orchestrade: [0.55, 0.395, 0.354],
      genplay: [0.55, 0.354, 0.354], "ucsc-research": [0.55, 0.493, 0.395],
      algoverse: [0.55, 0.403, 0.361], tutor: [0.55, 0.29, 0.29],
      trustd: [0.55, 0.55, 0.55], vitae: [0.55, 0.493, 0.441],
      retention: [0.55, 0.493], discord: [0.55, 0.493, 0.493],
      skills: [0.55, 0.55, 0.493], contact: [0.55, 0.488],
    };
    const tableOk = NODES.length === 14 && NODES.every((n) => {
      const got = alphasOf(n.id);
      const exp = want[n.id];
      return exp && got.length === exp.length &&
        got.every((a, i) => Math.abs(a - exp[i]) <= 0.0015) &&
        Math.abs(Math.max(...got) - 0.55) < 1e-9;
    });
    const tiesOk =
      alphasOf("trustd").every((a) => Math.abs(a - 0.55) < 1e-9) &&
      Math.abs(alphasOf("skills")[0] - alphasOf("skills")[1]) < 1e-9 &&
      Math.abs(alphasOf("genplay")[1] - alphasOf("genplay")[2]) < 1e-9 &&
      Math.abs(alphasOf("tutor")[1] - alphasOf("tutor")[2]) < 1e-9;
    const map = stripComments(read("app/experimental/MapPage.tsx"));
    const ok =
      tableOk && tiesOk &&
      map.includes("function fanAlphas(id: string, targets: string[], learn: LearnState): number[]") &&
      map.includes("const shares = chipShares(id, targets, learn);") &&
      map.includes("return shares.map((share) => 0.55 * share / peak);") &&
      map.includes("const flat = fanAlphas(pid, survivors, learn.current);") &&
      map.includes("const shown = flat.map((a) => a + (mean - a) * spinTemp.current * 0.85);") &&
      map.includes("fanAlphaRef.current.set(key, alpha * ramp);") &&
      map.includes("const rankAlpha = fanAlphaRef.current.get(key) ??") &&
      map.includes("fanAlphas(from, targets, learn.current)[targets.indexOf(to)] ?? 0.16;") &&
      !map.includes("[0.55, 0.28, 0.16]") &&
      map.includes("anim.from + (0.16 - anim.from)");
    if (!ok)
      violation(
        `fan margin drifted (table=${tableOk} ties=${tiesOk} trustd=${alphasOf("trustd").map((a) => a.toFixed(3))} skillopt=${alphasOf("skillopt").map((a) => a.toFixed(3))})`,
        "keep fanAlphas = 0.55*share/share_max over chipShares survivors in draw, spin-temp flattening + 0.16 prune floor unchanged, commitPrune rankAlpha from fanAlphaRef (actual shown alpha, fanAlphas fallback), no rank-constant alphas (#214)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE PRESENT EXPIRES (#215, wave 94)", () => {
  /* The authored present 2026.99 was the whole calendar: from
     2027-01-01 NOW would claim a role that ended Dec 2026, and
     bumping the ceiling would ruin papers/Toolbox/mailbox with
     the job (sentinel ends conflated ended vs never-ends).
     Failures: open set drifting, present rewinding below the
     authored record, badge dying Dec 29 (present<=span[1]),
     open founding silenced, sea reference left in the past. */
  it("open set, present law, ruin table, badge gate, wiring", async () => {
    const { NODES, AUTHORED_PRESENT, clockYearOf, presentOf, spanOf, nowLive } =
      await import("../../app/experimental/data");
    const open = NODES.filter((n) => n.open).map((n) => n.id).sort();
    const realEnds = NODES
      .filter((n) => !n.open && n.span[1] === AUTHORED_PRESENT)
      .map((n) => n.id).sort();
    const sstep = (a: number, b: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const popLife = (span: [number, number], year: number) =>
      year < span[0] ? 0.35
        : year <= span[1]
          ? 0.35 + 0.65 * sstep(span[0], Math.min(span[1], span[0] + 0.6), year)
          : 1 - 0.38 * sstep(span[1], span[1] + 0.5, year);
    const orch = NODES.find((n) => n.id === "orchestrade")!;
    const tableOk =
      JSON.stringify(open) ===
        JSON.stringify(["contact", "grokset", "skillopt", "skills"]) &&
      JSON.stringify(realEnds) ===
        JSON.stringify(["education", "orchestrade", "tutor"]) &&
      AUTHORED_PRESENT === 2026.99 &&
      presentOf(2026.984) === 2026.99 && presentOf(2027.5) === 2027.5 &&
      clockYearOf(new Date(2027, 0, 1)) === 2027 &&
      clockYearOf(new Date(2026, 11, 26)) < 2026.99 &&
      NODES.filter((n) => n.open)
        .every((n) => popLife(spanOf(n, 2027.5), 2027.5) === 1) &&
      realEnds.every((id) =>
        Math.abs(popLife(spanOf(NODES.find((n) => n.id === id)!, 2027.5), 2027.5) - 0.62) < 1e-9) &&
      NODES.filter((n) => n.span[1] === AUTHORED_PRESENT)
        .every((n) => popLife(spanOf(n, 2026.99), 2026.99) === 1) &&
      nowLive(orch, 2026.995) && !nowLive(orch, 2027.0);
    const map = stripComments(read("app/experimental/MapPage.tsx"));
    const exp = stripComments(read("app/experimental/Experimental.tsx"));
    const isl = stripComments(read("app/experimental/islands.tsx"));
    const ok = tableOk &&
      map.includes("const p = presentOf(clockYearOf(new Date()));") &&
      map.includes("{nowLive(n, present) && <span className=\"gn-now\">NOW</span>}") &&
      map.includes("if (n.open && k === 1) return;") &&
      !/clamp\(toIn, POP_T0, POP_T1\)|edge >= POP_T1|popLife\(n\.span, POP_T1\)/.test(map) &&
      exp.includes("{n.now && <NowChip end={n.span[1]} />}") &&
      isl.includes("export function NowChip({ end }: { end: number })") &&
      isl.includes("presentOf(clockYearOf(new Date())) >= Math.floor(end) + 1");
    if (!ok)
      violation(
        `present-expires drifted (table=${tableOk} open=${open} realEnds=${realEnds})`,
        "keep open on skillopt/grokset/skills/contact only, presentOf floored at AUTHORED_PRESENT 2026.99, spanOf/nowLive year-end gate, effect-only clock reads in MapPage + NowChip island, no bare POP_T1 ceiling at crank/sea/idle/wheel sites (#215)",
        "app/experimental/data.ts",
      );
  });
});

describe("ONE DOOR PER ENTRY + THE OUTLINE READS THE RECORD (#217, wave 95)", () => {
  /* 4 of 14 entries carry n.link; each rendered the destination
     twice (title anchor + labelled pill / contact primary) — 8 tab
     stops, 4 destinations. Skill-group heads were h3 siblings of
     the 14 entry h3s though contained in the Toolbox entry, and
     print .idx-entry h3 26px beat their 12px mono rule on a
     specificity tie. Failures: title anchor or its CSS returning,
     a 5th linked entry re-opening the audit unnoticed, skill heads
     back to h3, JSX/CSS rename orphaning either side. */
  it("linked set, one href template, bare titles, h4 skill groups", async () => {
    const { NODES, SKILLS } = await import("../../app/experimental/data");
    const linked = NODES.filter((n) => n.link).map((n) => n.id).sort();
    const hrefs = NODES.filter((n) => n.link).map((n) => n.link!.href).sort();
    const exp = stripComments(read("app/experimental/Experimental.tsx"));
    const css = stripComments(read("app/experimental/experimental.css"));
    const h3Block = exp.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)?.[1] ?? "";
    const ok =
      JSON.stringify(linked) ===
        JSON.stringify(["contact", "discord", "grokset", "skillopt"]) &&
      hrefs.length === 4 && new Set(hrefs).size === 4 &&
      (exp.match(/href=\{n\.link\.href\}/g) ?? []).length === 1 &&
      !/<a[\s>]/.test(h3Block) && h3Block.includes("{n.title}") &&
      (exp.match(/<h3[\s>]/g) ?? []).length === 1 &&
      exp.includes("<h4>{s.head}</h4>") &&
      SKILLS.length === 3 && NODES.length === 14 &&
      !css.includes(".idx-entry h3 a") &&
      !css.includes(".idx-skillcol h3") &&
      css.includes(".idx-skillcol h4{") &&
      css.includes(".idx-skillcol h4 span{");
    if (!ok)
      violation(
        `one-door/outline drifted (linked=${linked} hrefTemplates=${(exp.match(/href=\{n\.link\.href\}/g) ?? []).length})`,
        "keep exactly the 4 linked entries, one href={n.link.href} template (the labelled pill), bare <h3>{n.title}</h3> as the only h3 template, <h4>{s.head}</h4> with .idx-skillcol h4 CSS, zero .idx-entry h3 a / .idx-skillcol h3 tokens (#217)",
        "app/experimental/Experimental.tsx",
      );
  });
});

describe("THE CONTEXT WINDOW SLIDES (#218, wave 95)", () => {
  /* Grounded was an unbounded Set: up to 13 of 14 entries
     collapsed, meta-less and ceremony-skipped for the whole
     session, while learn weights decay. Common ground is a
     window of the RECALL_POOL most recent groundings (Set
     insertion order): revisit refreshes, new grounding evicts
     oldest, evicted city is re-introduced in full. Failures:
     cap dropped, refresh dropped (revisit evicted while stale
     entries stay), contact consuming a slot, eviction from the
     wrong end. */
  it("window table recomputed from NODES + wiring pins", async () => {
    const { NODES } = await import("../../app/experimental/data");
    const groundable = NODES.map((n) => n.id).filter((id) => id !== "contact");
    const CAP = 5; // RECALL_POOL, pinned in source below
    const ground = (set: Set<string>, id: string) => {
      const revisit = set.has(id);
      if (id !== "contact") {
        set.delete(id);
        set.add(id);
        while (set.size > CAP) {
          const oldest = set.values().next().value;
          if (oldest === undefined) break;
          set.delete(oldest);
        }
      }
      return revisit;
    };
    // Open every groundable city in record order: only the last
    // CAP stay collapsed (was 13), oldest evicted first.
    const all = new Set<string>();
    for (const id of groundable) ground(all, id);
    const tableAll = [...all];
    // Revisit refresh: reopening the oldest of a full window
    // moves it to newest, so the next new grounding evicts the
    // second-oldest instead.
    const win = new Set<string>();
    for (const id of groundable.slice(0, CAP)) ground(win, id);
    const refreshed = ground(win, groundable[0]);
    ground(win, groundable[CAP]);
    // Contact never grounds and consumes no slot; an evicted
    // city reopens as a first mention (full ceremony).
    const contactRevisit = ground(win, "contact");
    const evictedRevisit = ground(new Set(tableAll), groundable[0]);
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const ok =
      NODES.length === 14 && groundable.length === 13 &&
      JSON.stringify(tableAll) ===
        JSON.stringify(groundable.slice(groundable.length - CAP)) &&
      refreshed === true &&
      JSON.stringify([...win]) === JSON.stringify([
        groundable[2], groundable[3], groundable[4],
        groundable[0], groundable[CAP],
      ]) &&
      contactRevisit === false && !win.has("contact") && win.size === CAP &&
      evictedRevisit === false &&
      src.includes("const RECALL_POOL = 5;") &&
      src.includes("while (next.size > RECALL_POOL) {") &&
      src.includes("const oldest = next.values().next().value;") &&
      src.includes("next.delete(id);\n      next.add(id);") &&
      src.includes("if (id !== ELIDE_NEVER) {") &&
      !src.includes("if (id !== ELIDE_NEVER && !revisit)");
    if (!ok)
      violation(
        `context window drifted (all=${tableAll} win=${[...win]})`,
        "keep grounded capped at RECALL_POOL via Set insertion order — delete+add refresh on revisit, evict values().next() oldest past cap, contact fenced by ELIDE_NEVER, revisit read before grounding (#218)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE SHEET REMEMBERS WHERE YOUR HAND CAUGHT IT + A CANCELLED SHEET IS NOT A DISMISSAL (#219, wave 96)", () => {
  /* Grabbing the sheet mid-spring/mid-dismiss seeded dy=0, so
     the first move snapped it to rest: 37.28px catching a
     settle from the 88px threshold 100ms in (60Hz discrete
     sim; substepping makes 30Hz identical), the whole flight
     catching a dismiss. And pointercancel ran the release
     verdict, committing dismissal the user never released —
     the globe and chips already state cancel never commits.
     Failures: dy reseeded from 0, naive base without the
     rubber-band inverse (5px snap at the -38 cap), sheetYRef
     not cleared at dismiss-done, cancel rebound to onSheetUp. */
  it("catch continuity + inverse table + cancel target recomputed; wiring pins", () => {
    // Settle sim: k=260 c=30 from y=88, code's substep h<=1/60,
    // 100ms at 60Hz frames.
    let y = 88, v = 0;
    for (let f = 0; f < 6; f++) {
      let dt = 1 / 60;
      while (dt > 0) {
        const h = Math.min(dt, 1 / 60);
        v += (-260 * y - 30 * v) * h;
        y += v * h;
        dt -= h;
      }
    }
    const display = (dy: number) =>
      dy >= 0 ? dy : -Math.min(38, Math.pow(-dy, 0.72) * 2.4);
    const baseRaw = (base: number) =>
      base >= 0 ? base : -Math.pow(-base / 2.4, 1 / 0.72);
    // First move after a catch displays where the sheet was,
    // both sides of rest and at the rubber-band cap.
    const caught = [y, 200, 60, 0, -10, -20, -38];
    const continuous = caught.every(
      (base) => Math.abs(display(baseRaw(base)) - base) < 0.1);
    // Inverse table: raw dy behind the displayed rubber band.
    const inverse =
      Math.abs(baseRaw(-38) - -46.35) < 0.01 &&
      Math.abs(baseRaw(-20) - -19.01) < 0.01 &&
      Math.abs(baseRaw(-10) - -7.26) < 0.01;
    // Dismiss verdict reads dy from the caught position:
    // caught at 60, +30 more travel dismisses at displayed 90;
    // +20 does not (vy=0).
    const dismiss = (dy: number, vy: number) =>
      dy > 88 || (dy > 24 && vy > 0.45);
    const threshold =
      dismiss(baseRaw(60) + 30, 0) && !dismiss(baseRaw(60) + 20, 0);
    // Cancel never dismisses: target is rest even past the
    // threshold, where a release would fly to h+56.
    const cancelTarget = (dy: number) => dy * 0;
    const cancel = cancelTarget(120) === 0 && dismiss(120, 0);
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const ok =
      Math.abs(y - 37.28) < 0.1 && continuous && inverse &&
      threshold && cancel &&
      (src.match(/sheetYRef\.current = /g) ?? []).length === 2 &&
      src.includes("sheetYRef.current = y;") &&
      src.includes("sheetYRef.current = 0;") &&
      src.includes("-Math.pow(-base / 2.4, 1 / 0.72)") &&
      src.includes("dy: baseRaw, baseRaw,") &&
      src.includes("s.dy = s.baseRaw + (e.clientY - s.y0);") &&
      !src.includes("id: e.pointerId, y0: e.clientY, dy: 0,") &&
      src.includes("const dismiss = s.dy > 88 || (s.dy > 24 && vy > 0.45);") &&
      src.includes("onPointerCancel={onSheetCancel}") &&
      !src.includes("onPointerCancel={onSheetUp}") &&
      src.includes("springSheet(sheetYRef.current, 0, 0,");
    if (!ok)
      violation(
        `sheet catch/cancel drifted (settle100=${y.toFixed(2)} continuous=${continuous} inverse=${inverse} threshold=${threshold} cancel=${cancel})`,
        "keep sheetYRef written only by setSheetY + cleared at dismiss-done, seed baseRaw via the -( |base|/2.4 )^(1/0.72) inverse above rest, dy = baseRaw + travel, and onPointerCancel springs to rest via onSheetCancel — never the dismiss verdict (#219)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE NON-VISUAL INDEX HAS THE SAME STRUCTURE + TAB READS THE THREAD (#220, wave 96)", () => {
  /* Heading nav read the name twice (h1 + cover h2) and never
     "Index" (a plain span, sole meta-row child, dead span/b
     rules and a numbering-ghost comment beside it); 12 lane
     links announced title only; 14 articles were unnamed; and
     the lanes plate rendered lane-major while entries print
     in JOIN_ORDER, so tab traversal read a scrambled record
     (9 of 12 stops displaced, current role 9th). Failures:
     cover name back to h2, lane label back to title-only,
     lane-major render returning, labelledby dropped, JOIN_ORDER
     tie-break flipped so contents and entries diverge. */
  it("outline, lane labels/order, entry names recomputed; wiring pins", async () => {
    const { NODES, JOIN_ORDER, LANES, LANE_OF, LANE_EXCLUDED } =
      await import("../../app/experimental/data");
    const byId = new Map(NODES.map((n) => [n.id, n]));
    // Thread order recomputed from spans + idx tie-break,
    // independent of the imported JOIN_ORDER it is checked
    // against; laned set is the same 12 by construction.
    const expected = NODES.filter((n) => !LANE_EXCLUDED.has(n.id))
      .sort((a, b) => a.span[0] - b.span[0] || a.idx.localeCompare(b.idx))
      .map((n) => n.id);
    const laned = LANES.flat();
    const labels = JOIN_ORDER.map((id) => {
      const n = byId.get(id)!;
      return `${n.title}, ${n.kind}, ${n.when}`;
    });
    const exp = stripComments(read("app/experimental/Experimental.tsx"));
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      JOIN_ORDER.length === 12 && laned.length === 12 &&
      JSON.stringify(JOIN_ORDER) === JSON.stringify(expected) &&
      JSON.stringify([...JOIN_ORDER].sort()) ===
        JSON.stringify([...laned].sort()) &&
      LANE_OF.size === 12 &&
      JOIN_ORDER.every((id) => LANES[LANE_OF.get(id)!].includes(id)) &&
      labels.every((l) => l.length >= 32 && l.length <= 50) &&
      new Set(labels).size === 12 &&
      (exp.match(/<h2>Index<\/h2>/g) ?? []).length === 1 &&
      (exp.match(/<h2[\s>]/g) ?? []).length === 1 &&
      !exp.includes('<h2 className="idx-name">') &&
      exp.includes('<div className="idx-name">') &&
      css.includes(".idx-meta-row h2{font:inherit;margin:0}") &&
      !css.includes(".idx-meta-row span") &&
      !css.includes(".idx-meta-row b{") &&
      exp.includes('aria-label={`${n.title}, ${n.kind}, ${n.when}`}') &&
      exp.includes("{JOIN_ORDER.map((id) => {") &&
      exp.includes("const lane = LANE_OF.get(id)!;") &&
      exp.includes("LANE_OF, LANES,") &&
      !exp.includes("LANES.map((ids, lane)") &&
      /* wave 121 supersede: entries print THREAD_ORDER (#270) */
      exp.includes("{THREAD_ORDER.map((id) => (") &&
      exp.includes('aria-labelledby={`idx-title-${n.id}`}') &&
      exp.includes('<h3 id={`idx-title-${n.id}`}>');
    if (!ok)
      violation(
        `non-visual Index drifted (join=${JOIN_ORDER} labels=${labels.map((l) => l.length)})`,
        "keep <h2>Index</h2> as the only h2 with the cover name a div, lane links announcing title/kind/when and rendering in JOIN_ORDER via LANE_OF (same order the entries print), articles named by aria-labelledby to their h3 id, dead meta-row span/b rules deleted (#220)",
        "app/experimental/Experimental.tsx",
      );
  });
});

describe("FALLBACK CRADLES + BREATHES IN PHASE (#221, wave 97, 2026-12-26)", () => {
  /* The degraded body knew no city and kept no clock: pole fill
     sat inside if (fluidRef.current), so no-WebGL / context-lost
     left poleBuf all-zero and the fallback blob painted no
     cradle plinths; its outline phases were frozen constants
     (1.2 / -0.6 / 2.1) while the shader silhouette wobbles live,
     so context loss visibly jumped the outline to a different
     phase — the one moment the fallback announces itself. Fill
     is hoisted above the guard (WebGL pays only what it paid),
     fallback paints each pole's lift (0.09*amp, the shader
     coefficient) as a 3-stop gradient sampling the Gaussian at
     exp(-1)/exp(-4) to radius 2R/sqrt(invR2), clipped to the
     outline, and the outline runs the shader wobble with
     ang = -a on the shared clock (reduced pins t = 7.3).
     Failures: fill re-nested in the guard (#211 pins are
     position-blind), clip dropped (plinths spill past the
     limb), alpha coefficient drift, 2-stop gradient (36%-
     overbright mid-ring halo), cy + pb*R y-flip (cradles mirror
     through the equator), frozen phase restored, 0.35t sign
     flip, reduced t off 7.3. */
  it("amp/invR2/gradR/alpha table recomputed; hoist + fallback pins", async () => {
    const map = read("app/experimental/MapPage.tsx");
    const { NODES } = await import("../../app/experimental/data");
    const raw = NODES.map((n) =>
      (n.tier === 1 ? 3 : 1) + 0.5 * n.tags.length + 0.5 * n.body.length +
      0.25 * (n.authors ? n.authors.split(",").length : 0));
    const max = Math.max(...raw);
    const mass = Object.fromEntries(NODES.map((n, i) => [n.id, raw[i] / max]));
    const table = [1, 0.5, 0.3125].map((m) => {
      const amp = 0.45 + 0.55 * m; // full z-gate
      const invR2 = 58 - 32 * m;
      return {
        amp: +amp.toFixed(4), invR2,
        gradR: +(2 / Math.sqrt(invR2)).toFixed(4),
        alpha0: +(0.09 * amp).toFixed(4),
      };
    });
    const fbStart = map.indexOf("if (!fluidOk) {");
    const fb = map.slice(fbStart, map.indexOf("ctx.save();", fbStart + 10) > 0
      ? map.indexOf("\n    ctx.save();\n    ctx.beginPath(); ctx.arc(cx, cy, R * 1.06", fbStart)
      : fbStart);
    const ok =
      Math.abs(mass.grokset - 1) < 0.001 &&
      Math.abs(mass.contact - 0.3125) < 0.001 &&
      JSON.stringify(table) === JSON.stringify([
        { amp: 1, invR2: 26, gradR: 0.3922, alpha0: 0.09 },
        { amp: 0.725, invR2: 42, gradR: 0.3086, alpha0: 0.0653 },
        { amp: 0.6219, invR2: 48, gradR: 0.2887, alpha0: 0.056 },
      ]) &&
      Math.abs(Math.exp(-1) - 0.3679) < 0.0001 &&
      Math.abs(Math.exp(-4) - 0.0183) < 0.0001 &&
      // position pin: fill above the fluid guard, after fluidOk
      map.indexOf("const fluidOk = !!fluidRef.current") <
        map.indexOf("const pb = poleBuf.current;") &&
      map.indexOf("const pb = poleBuf.current;") <
        map.indexOf("if (fluidRef.current) {") &&
      fbStart > 0 && fb.includes("const pb = poleBuf.current;") &&
      fb.includes("if (amp < 0.001) continue;") &&
      fb.includes("const gx = cx + pb[i * 4] * R, gy = cy - pb[i * 4 + 1] * R;") &&
      !fb.includes("cy + pb[i * 4 + 1] * R") &&
      fb.includes("const gr = 2 * R / Math.sqrt(pb[i * 4 + 3]);") &&
      fb.includes("g.addColorStop(0, `rgba(203,234,251,${0.09 * amp * dimK})`);") /* #287 supersedes: plinth dims with dive */ &&
      fb.includes("g.addColorStop(0.5, `rgba(203,234,251,${0.09 * amp * 0.3679 * dimK})`);") /* #287 supersedes */ &&
      fb.includes("g.addColorStop(1, `rgba(203,234,251,${0.09 * amp * 0.0183 * dimK})`);") /* #287 supersedes */ &&
      fb.includes("ctx.closePath();") &&
      fb.indexOf("ctx.closePath();") < fb.indexOf("ctx.clip();") &&
      fb.indexOf("ctx.clip();") < fb.indexOf("const blob =") &&
      fb.includes("ctx.restore();") &&
      fb.includes("const t = reduced.current ? 7.3 : now / 1000;") &&
      fb.includes("0.045 * Math.sin(a * 3 - 0.35 * t)") &&
      fb.includes("0.035 * Math.sin(a * 5 + 0.27 * t)") &&
      fb.includes("0.02 * Math.sin(a * 8 - 0.5 * t)") &&
      !fb.includes("Math.sin(a * 3 + 1.2)") &&
      !fb.includes("Math.sin(a * 5 - 0.6)") &&
      !fb.includes("Math.sin(a * 8 + 2.1)");
    if (!ok)
      violation(
        `fallback cradles/breathes drifted (table=${JSON.stringify(table)})`,
        "keep pole fill hoisted above if (fluidRef.current) so the fallback reads a filled poleBuf, cradle plinths as 3-stop ice gradients 0.09*amp*dimK / *0.3679*dimK / *0.0183*dimK (#287) to 2R/sqrt(invR2) at cy - pb*R clipped to the outline, outline on the shader wobble phases (a*3 - 0.35t / a*5 + 0.27t / a*8 - 0.5t) with t = reduced ? 7.3 : now/1000 (#221)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("VISCOSITY IS THE CALENDAR (#222, wave 97, 2026-12-26)", () => {
  /* Cranking the calendar rewound the cities (popLife) and
     flooded the coast (sea level, wave 81) but the fluid body
     itself was date-invariant — present-thick spikes under a
     2024 skyline of three towers. Cone density and base spike
     height are now the record's thickness: visc =
     clamp((crank.year - POP_T0) / (POP_T1 - POP_T0), 0, 1),
     cones mix(4.3, 5.2, uVisc) both layers, spikeAmp base
     mix(0.30, 0.42, uVisc), magnet term untaxed outside (the
     visitor's hand is present-tense). Authored denominator,
     never presentRef: a live present past 2026.99 must not
     thin today's fluid. No reduced-motion special case: crank
     keys/wheel are ungated, so forcing visc=1 would rewind
     cities over present-thick fluid — reduced rest is present
     (visc 1 naturally), reduced cranked is honest thin fluid.
     mix endpoints exact at visc=1, so rest / crank-home /
     >=2027 frames are pixel-identical. #206/#211 cone/spikeAmp
     substring pins superseded in place to the mix forms.
     Failures: presentRef denominator, only c1 scaled (layers
     disagree), reduced-forced visc, mix endpoints swapped
     (past denser than present), magnet taxed by viscosity. */
  it("visc table recomputed; uVisc plumbing + formula pins", async () => {
    const map = read("app/experimental/MapPage.tsx");
    const fluid = read("app/experimental/Ferrofluid.ts");
    const { AUTHORED_PRESENT } = await import("../../app/experimental/data");
    const POP_T0 = 2024.58, POP_T1 = AUTHORED_PRESENT;
    const viscOf = (y: number) =>
      Math.min(1, Math.max(0, (y - POP_T0) / (POP_T1 - POP_T0)));
    const table = [2024.58, 2025.5, 2026.0, 2026.99, 2027.5].map((y) => {
      const v = viscOf(y);
      return {
        y, visc: +v.toFixed(4),
        cone: +(4.3 + (5.2 - 4.3) * v).toFixed(4),
        base: +(0.30 + (0.42 - 0.30) * v).toFixed(4),
      };
    });
    const viscLine = map.split("\n").find((l) => l.includes("visc: clamp(")) ?? "";
    const ok =
      POP_T1 === 2026.99 &&
      JSON.stringify(table) === JSON.stringify([
        { y: 2024.58, visc: 0, cone: 4.3, base: 0.3 },
        { y: 2025.5, visc: 0.3817, cone: 4.6436, base: 0.3458 },
        { y: 2026, visc: 0.5892, cone: 4.8303, base: 0.3707 },
        { y: 2026.99, visc: 1, cone: 5.2, base: 0.42 },
        { y: 2027.5, visc: 1, cone: 5.2, base: 0.42 },
      ]) &&
      viscLine.includes(
        "visc: clamp((crank.current.year - POP_T0) / (POP_T1 - POP_T0), 0, 1),") &&
      !viscLine.includes("presentRef") &&
      !viscLine.includes("reduced") &&
      fluid.includes("visc: number;") &&
      fluid.includes("uniform float uVisc;") &&
      fluid.includes("uVisc: WebGLUniformLocation | null = null,") /* #231 supersedes: uOrder declaration follows */ &&
      fluid.includes('uVisc = U("uVisc");') &&
      fluid.includes("gl!.uniform1f(uVisc, f.visc);") &&
      fluid.includes("float c1 = cones(q, mix(4.3, 5.2, uVisc), t, ord, mag, tip1);") /* #231 supersedes in place */ &&
      fluid.includes("float c2 = cones(q * 1.9 + 3.1, mix(4.3, 5.2, uVisc), t * 1.3, ord, mag, tip2);") /* #231 ord reaches c2 */ &&
      (fluid.match(/mix\(4\.3, 5\.2, uVisc\)/g) ?? []).length === 2 &&
      fluid.includes(
        "float baseAmp = (mix(0.30, 0.42, uVisc) + 0.05 * sin(t * 0.5)) * (1.0 - 0.62 * pole);") /* #249 supersedes */ &&
      fluid.includes("float spikeField = 0.5 * mag + 0.42 * pay;") &&
      !fluid.includes("mix(5.2, 4.3, uVisc)") &&
      !fluid.includes("mix(0.42, 0.30, uVisc)");
    if (!ok)
      violation(
        `viscosity calendar drifted (table=${JSON.stringify(table)} line=${viscLine})`,
        "keep visc = clamp((crank.current.year - POP_T0) / (POP_T1 - POP_T0), 0, 1) with authored denominator (never presentRef, no reduced special case), uVisc declared/located/set, both cone layers mix(4.3, 5.2, uVisc), spikeAmp base mix(0.30, 0.42, uVisc) with + 0.5 * mag untaxed outside (#222)",
        "app/experimental/Ferrofluid.ts + MapPage.tsx",
      );
  });
});

describe("LAST DEPARTURE (#223, wave 98, 2026-12-26)", () => {
  /* Departures was the last consumer reading the authored
     present 2026.99 as the calendar (wave 94 fixed NOW/
     popLife): the hardcoded filter admitted 7 entries with
     GenPlay sole terminal, so "last departure" printed true
     in Dec 2026 and false from 2027-01-01, when education/
     orchestrade/tutor (end 2026.99, none open) also end the
     thread and the old filter never admits them at all.
     departuresOf(present) is pure, open-fenced (papers
     survived before only via sentinel end == authored
     present); DEPARTURES is the authored alias so SSR/no-JS/
     print stay byte-identical; the superlative prints only
     while exactly one terminal exists — suppression, no
     invented copy. Island mounted on all 12 real entries:
     the three Jan terminals render no line today, so there
     would be nothing to hydrate if it mounted per-line.
     Wave-73 substring pin superseded in place (named there).
     Failures: !n.open dropped (papers depart, 12 entries at
     2027.5), sole-terminal guard dropped (4 superlatives),
     hardcoded 2026.99 restored (2027.5 table collapses to
     7), island mounted only on today's 7 (Jan terminals can
     never appear), clock read in render (SSR drift). */
  it("tables at 2026.99 + 2027.5 recomputed; guard + 12-mount pins", async () => {
    const data = read("app/experimental/data.ts");
    const page = read("app/experimental/Experimental.tsx");
    const islands = read("app/experimental/islands.tsx");
    const { AUTHORED_PRESENT, DEPARTURES, NODES, departuresOf } =
      await import("../../app/experimental/data");
    const authored = departuresOf(2026.99);
    const future = departuresOf(2027.5);
    const terminalsOf = (m: Map<string, string | null>) =>
      [...m].filter(([, v]) => v === null).map(([k]) => k).sort();
    const expectJoins: Record<string, string> = {
      discord: "trustd", trustd: "tutor", algoverse: "genplay",
      retention: "genplay", "ucsc-research": "orchestrade",
      vitae: "orchestrade",
    };
    const real = NODES.filter((n) => n.id !== "skills" && n.id !== "contact");
    const island = islands.slice(
      islands.indexOf("export function DepartureLine"));
    const ok =
      AUTHORED_PRESENT === 2026.99 &&
      authored.size === 7 &&
      JSON.stringify(terminalsOf(authored)) ===
        JSON.stringify(["genplay"]) &&
      Object.entries(expectJoins).every(([k, v]) => authored.get(k) === v) &&
      // authored alias is the same table SSR prints today
      JSON.stringify([...DEPARTURES]) === JSON.stringify([...authored]) &&
      future.size === 10 &&
      JSON.stringify(terminalsOf(future)) === JSON.stringify(
        ["education", "genplay", "orchestrade", "tutor"]) &&
      Object.entries(expectJoins).every(([k, v]) => future.get(k) === v) &&
      !future.has("skillopt") && !future.has("grokset") &&
      !future.has("skills") && !future.has("contact") &&
      real.length === 12 &&
      // rendered superlative count: 1 authored, 0 once 4 terminals
      (terminalsOf(authored).length === 1 ? 1 : 0) === 1 &&
      (terminalsOf(future).length === 1 ? 1 : 0) === 0 &&
      data.includes("export const departuresOf = (present: number)") &&
      data.includes("!LANE_EXCLUDED.has(n.id) && !n.open") &&
      data.includes("n.span[1] < present") &&
      !data.includes("n.span[1] < 2026.99") &&
      data.includes(
        "export const DEPARTURES = departuresOf(AUTHORED_PRESENT);") &&
      // sole-terminal guard, exact form
      island.includes("if (!next && terminals !== 1) return null;") &&
      // authored first paint; clock only inside the effect
      island.includes("useState(AUTHORED_PRESENT)") &&
      island.indexOf("useEffect(() => {") >= 0 &&
      island.indexOf("useEffect(() => {") <
        island.indexOf("presentOf(clockYearOf(new Date()))") &&
      // mounted on all 12 real entries, never gated on today's 7
      page.includes("{!LANE_EXCLUDED.has(n.id) && <DepartureLine id={n.id} />}") &&
      (page.match(/<DepartureLine/g) ?? []).length === 1 &&
      !page.includes("DEPARTURES.has(n.id)");
    if (!ok)
      violation(
        `last departure drifted (authored=${authored.size}/${terminalsOf(authored)} future=${future.size}/${terminalsOf(future)})`,
        "keep departuresOf(present) pure + open-fenced in data.ts (2026.99: 7 entries, genplay sole terminal; 2027.5: 10 entries, terminals education/genplay/orchestrade/tutor, papers absent), DEPARTURES = departuresOf(AUTHORED_PRESENT) alias, DepartureLine island on all 12 real entries with authored first paint, clock in useEffect only, 'last departure' only when terminals === 1 (#223)",
        "app/experimental/data.ts + islands.tsx + Experimental.tsx",
      );
  });
});

describe("THE SELECTED PLAZA RE-MAGNETIZES (#224, wave 98, 2026-12-26)", () => {
  /* Selection descended into a city but its pole tax stayed:
     the shader suppresses spikes by (1 - 0.62 * pole), so the
     one plaza being read was the flattest fluid on the disc
     (@GrokSet amp 1.000, spike factor 0.380, lift 0.090 under
     its own panel). The selected node's pole amp now decays
     with the dive by the shader's own tax constant, amp *=
     (1 - 0.62 * dive): full dive @GrokSet amp 0.380, factor
     0.764, lift 0.034; lightest city (m 0.3125) amp 0.6219 ->
     0.2363, factor 0.614 -> 0.854, lift 0.056 -> 0.021.
     Half-dive linear (amp 0.690, factor 0.572). Nothing
     selected at rest, factor 1 — rest frame pixel-identical.
     Fallback plinths read the same pb amp, so the selected
     plinth dims with it (declared, consistent). Hover never
     re-magnetizes. #211 amp-line pin superseded in place,
     named. Failures: fence dropped (every plaza rises on
     dive), sign flip (selected plaza flattens further),
     dive -> boolean (pop instead of ramp), hover fence added
     (uncommitted attention loses its cradle). */
  it("amp/factor/lift table recomputed; fence + dive-source pins", async () => {
    const map = read("app/experimental/MapPage.tsx");
    const fluid = read("app/experimental/Ferrofluid.ts");
    const { NODES } = await import("../../app/experimental/data");
    const raw = NODES.map((n) =>
      (n.tier === 1 ? 3 : 1) + 0.5 * n.tags.length + 0.5 * n.body.length +
      0.25 * (n.authors ? n.authors.split(",").length : 0));
    const max = Math.max(...raw);
    const mass = Object.fromEntries(NODES.map((n, i) => [n.id, raw[i] / max]));
    const row = (m: number, dive: number) => {
      const amp = (0.45 + 0.55 * m) * (1 - 0.62 * dive); // full z-gate
      return {
        m, dive, amp: +amp.toFixed(4),
        factor: +(1 - 0.62 * amp).toFixed(4),
        lift: +(0.09 * amp).toFixed(4),
      };
    };
    const table = [row(1, 0), row(1, 0.5), row(1, 1),
      row(0.3125, 0), row(0.3125, 1)];
    const fillStart = map.indexOf("const pb = poleBuf.current;");
    const fill = map.slice(fillStart,
      map.indexOf("if (fluidRef.current) {", fillStart));
    const ok =
      Math.abs(mass.grokset - 1) < 0.001 &&
      Math.abs(Math.min(...Object.values(mass)) - 0.3125) < 0.001 &&
      JSON.stringify(table) === JSON.stringify([
        { m: 1, dive: 0, amp: 1, factor: 0.38, lift: 0.09 },
        { m: 1, dive: 0.5, amp: 0.69, factor: 0.5722, lift: 0.0621 },
        { m: 1, dive: 1, amp: 0.38, factor: 0.7644, lift: 0.0342 },
        { m: 0.3125, dive: 0, amp: 0.6219, factor: 0.6144, lift: 0.056 },
        { m: 0.3125, dive: 1, amp: 0.2363, factor: 0.8535, lift: 0.0213 },
      ]) &&
      // selected fence + decay, exact form, inside the pole fill
      /* #322 supersedes form: fusion lerp first, selected decay after */
      fill.includes("pb[i * 4 + 2] = (amp0 + (zfade - amp0) * eff) *") &&
      fill.includes("(selectedRef.current === n.id ? 1 - 0.62 * dive : 1);") &&
      !fill.includes("hover") &&
      // dive is the zoom clamp, defined before the fill reads it
      map.includes("const dive = clamp((rot.current.zoom - 1) / 0.16, 0, 1);") &&
      map.indexOf("const dive = clamp(") < fillStart &&
      // decay constant is the shader's own tax, lift its own 0.09
      fluid.includes("(1.0 - 0.62 * pole)") &&
      fluid.includes("float h = dome + pole * 0.09 +");
    if (!ok)
      violation(
        `selected plaza drifted (table=${JSON.stringify(table)})`,
        "keep selected node's pole amp *= (1 - 0.62 * dive) inside the pole fill (selectedRef fence, else 1 so rest is pixel-identical, no hover term), dive from clamp((zoom - 1) / 0.16, 0, 1), 0.62 matching the shader tax (1.0 - 0.62 * pole) (#224)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE CRANK DOESN'T QUEUE OR CLIP (#225, wave 99, 2026-12-26)", () => {
  /* Two sound flaws, one function. (a) Queue: pluckTone scheduled
     unconditionally, but the wheel crank reaches it with no user
     activation — a wheel-first session creates the AudioContext
     suspended, currentTime frozen, every crossing stacks at t=0
     and the whole stale stack fires gain-summed on the first
     real gesture; Safari 'interrupted' missed the ===
     "suspended" check entirely. Now state !== "running" defers
     to the resume promise and drops tones older than 250ms;
     pluckHz reports only a pitch that actually scheduled.
     (b) Clip: crankTo fired every crossed edge synchronously in
     record order at peak 0.216/voice — a 0.6yr trackpad flick
     crosses 7 edges, summed peak 1.51. Crossings are collected,
     sorted temporally in travel direction, staggered 40ms,
     peak 0.16/sqrt(n) (summed <= 0.216*sqrt(n), 19 -> 0.9415);
     n=1 is delay 0 / gain 0.16, identical to before. Crank
     voices bypass the bus, so palm-mute cannot stop them —
     declared, they end <=1.49s. Rest frame identical.
     Failures: unconditional schedule restored (stale stack),
     === "suspended" restored (interrupted queues), gainScale
     dropped (clip), sort dropped (record order), stagger 0. */
  it("edges/window maxima/peak bound/order recomputed; gate + stagger pins", async () => {
    const map = mapSrc();
    const raw = read("app/experimental/MapPage.tsx");
    const { NODES, AUTHORED_PRESENT } =
      await import("../../app/experimental/data");
    // sounding edges at authored present, crankTo's own fences
    const record: number[] = [];
    for (const n of NODES) {
      if (n.id === "skills" || n.id === "contact") continue;
      n.span.forEach((edge, k) => {
        if (edge >= AUTHORED_PRESENT) return;
        if (n.open && k === 1) return;
        record.push(edge);
      });
    }
    const edges = [...record].sort((a, b) => a - b);
    const windowMax = (w: number) =>
      Math.max(...edges.map((e) =>
        edges.filter((x) => x >= e && x < e + w).length));
    const peak = (n: number) => +(0.16 / Math.sqrt(n)).toFixed(4);
    const bound = (n: number) => +(0.216 * Math.sqrt(n)).toFixed(4);
    const gate = map.indexOf('if (ac.state !== "running") {');
    const ok =
      AUTHORED_PRESENT === 2026.99 &&
      edges.length === 19 &&
      edges[0] === 2024.58 && edges[18] === 2026.67 &&
      // max crossings per crankTo call by travel: key/wheel/flick/full
      [0.12, 0.3, 0.6, 1.2].map(windowMax).join() === "3,5,7,12" &&
      edges.length === 19 && // full-range backward sweep
      // peak law + summed bound (old law clipped from n=5: 1.08)
      [1, 3, 5, 7, 12, 19].map(peak).join() ===
        "0.16,0.0924,0.0716,0.0605,0.0462,0.0367" &&
      [1, 5, 7, 19].map(bound).join() === "0.216,0.483,0.5715,0.9415" &&
      bound(19) < 1 &&
      // n=1 identity: delay 0, gain 0.16; 7 crossings rattle 240ms
      0 * 40 === 0 && peak(1) === 0.16 && (7 - 1) * 40 === 240 &&
      // temporal order both ways, from record order
      [...record].sort((a, b) => a - b).join() === edges.join() &&
      [...record].sort((a, b) => b - a).join() ===
        [...edges].reverse().join() &&
      // (a) no scheduling while not running; interrupted covered
      gate >= 0 &&
      !map.includes('ac.state === "suspended"') &&
      map.includes("performance.now() - calledAt <= 250") &&
      map.includes('ac.state === "running" &&') &&
      gate < map.indexOf("const t = ac.currentTime + delayMs / 1000;") &&
      map.indexOf("voice(f1, t, 0.16 * gainScale * dep.gain, contour,") /* wave 116 supersede (#260) */ <
        map.indexOf("cv.dataset.pluckHz = f1.toFixed(1);") &&
      gate < map.indexOf("cv.dataset.pluckHz = f1.toFixed(1);") &&
      !raw.includes("created lazily inside the release gesture only") &&
      // (b) collect + temporal sort + stagger + sqrt gain
      map.includes("hits.push({ id: n.id, edge,") &&
      map.includes(
        "hits.sort((a, b) => to > from ? a.edge - b.edge : b.edge - a.edge);") &&
      map.includes("crankToneRef.current(h.id, 24, h.ratio, i, hits.length);") &&
      map.includes("index * 40, 1 / Math.sqrt(count)") &&
      map.includes("voice(f1, t, 0.16 * gainScale * dep.gain, contour,\n        panOf(id) * dep.pan, dep.cutoff);") /* wave 148 supersede: turn tone under depth law (#328), front dep identity */ /* wave 116 supersede: pan arg (#260) */;
    if (!ok)
      violation(
        `crank queue/clip drifted (edges=${edges.length} windows=${[0.12, 0.3, 0.6, 1.2].map(windowMax)})`,
        "keep pluckTone scheduling only while ac.state === \"running\" (defer to resume, drop >250ms stale, pluckHz inside the scheduled branch) and crankTo collecting crossings, sorting temporally in travel direction, 40ms stagger, peak 0.16/sqrt(n) with n=1 identical (#225)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("FOCUS IS A MAGNET TOO (#226, wave 99, 2026-12-26)", () => {
  /* Pill onFocus set hover (city grows, sinter heats) but
     ferro.x/y/target were written only in onPointerMove and the
     step loop's 2600ms stale rule zeroed the chase target — tab
     all 14 cities and the signature material stayed flat.
     Keyboard (:focus-visible) focus now names a focusMagRef;
     draw owns ferro.target while it is set: desired rides the
     city's projection in through the 700ms focus flight (focus
     already flies the city dead centre, so settled strength is
     1.00 for every city; limb/back values are flight transients),
     eased 1-0.86^frameK, snap only on first acquire, strength =
     pointer distance law x pole z-fade clamp(p.z*2.2,0,1). No
     1.15 press boost, no dwell bonus (dwellF gated !focusMag).
     Zero under selected (never stack +0.5 on the re-magnetized
     plaza, #224), query armed/flash, reduced. onBlur clears the
     ref AND zeroes the target (else it strands); pointermove
     clears the ref before its ferro writes — hand outranks
     keyboard. Mouse/rest frames pixel-identical (ref null, no
     writes). Failures: focus-visible fence dropped (click-focus
     double field), stale gate dropped (field dies at 2.6s
     mid-tab-tour), dwell gate dropped (+35% misattributed),
     ease -> snap (teleport), selected fence dropped (stacks on
     plaza), 1.15 boost added. */
  it("strength table recomputed; fence/gate/ease pins", () => {
    const map = mapSrc();
    const clamp = (v: number, a: number, b: number) =>
      Math.min(b, Math.max(a, v));
    // R = 1: distance law from the pointer block x z-fade
    const strength = (d: number, z: number) =>
      +(clamp(1.25 - d / 1.18, 0, 1) * clamp(z * 2.2, 0, 1)).toFixed(4);
    const blockStart = map.indexOf("if (focusMagRef.current && !queryLive) {"); /* #240 supersedes: query entropy field owns ferro while armed/flash, focus block skipped */
    const block = map.slice(blockStart,
      map.indexOf("const dwellF =", blockStart));
    const ok =
      strength(0, 1) === 1 &&        // settled centre, every city
      strength(1, 0) === 0 &&        // limb, z-fade closed
      strength(0.5, 0.455) === 0.8263 &&
      strength(0.5, 1) === 0.8263 && // z-fade saturated past 0.455
      strength(1.475, 1) === 0 &&    // distance law floor
      // spike term +0.5 at centre: plaza cradle overcome exactly
      // as pointer-centred today (@GrokSet, lightest city)
      +(0.42 * (1 - 0.62) + 0.5).toFixed(4) === 0.6596 &&
      +(0.42 * (1 - 0.62 * 0.6219) + 0.5).toFixed(3) === 0.758 &&
      // tab hop: position 90% in ~15 frames, never a teleport
      Math.abs(Math.log(0.1) / Math.log(0.86) - 15.27) < 0.01 &&
      // focus-visible fence, set + kick
      map.includes('e.currentTarget.matches(":focus-visible")') &&
      map.includes("focusMagRef.current = n.id;") &&
      // blur clears ref and zeroes target (no stranded field)
      map.includes("if (focusMagRef.current === n.id) {") &&
      map.includes("ferro.current.target = 0;") &&
      // draw block: desired projection, ease, snap, z-fade, fences
      blockStart >= 0 &&
      block.includes("const dx = cx + p.x * R, dy = cy - p.y * R;") &&
      block.includes("const ease = 1 - Math.pow(0.86, frameK);") &&
      block.includes("if (f.x < -9000) { f.x = dx; f.y = dy; }") &&
      block.includes("clamp(1.25 - d / (R * 1.18), 0, 1) *") &&
      block.includes("clamp(p.z * 2.2, 0, 1)") &&
      block.includes("if (reduced.current) ferro.current.target = 0;") &&
      block.includes("f.target = selectedRef.current ? 0") /* #240: armed/flash zero moved to the queryLive skip above */ &&
      !block.includes("1.15") &&
      // dwell + stale gates
      map.includes("const dwellF = reduced.current || focusMagRef.current ||") /* #240: + queryLive gate */ &&
      map.includes("queryLive ? 0") &&
      map.includes("const stale = !focusMagRef.current &&") &&
      // pointermove clears before its own target write
      map.indexOf("focusMagRef.current = null;") >= 0 &&
      map.indexOf("focusMagRef.current = null;") <
        map.indexOf("f.target = reduced.current ? 0"); /* #240: pointermove query-zero removed, draw overwrites armed/flash */
    if (!ok)
      violation(
        `focus magnet drifted (table=${[strength(0, 1), strength(1, 0), strength(0.5, 1), strength(1.475, 1)]})`,
        "keep :focus-visible-only focusMagRef, draw owning ferro.target while set (desired = cx+p.x*R/cy-p.y*R eased 1-0.86^frameK, snap on first acquire, strength clamp(1.25-d/(R*1.18),0,1)*clamp(p.z*2.2,0,1), no 1.15), 0 under selected/query/reduced, blur zeroing target, dwellF + stale gated on !focusMagRef, pointermove clearing the ref (#226)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("INTERRUPTION KEEPS ITS PROSODY (#227, wave 100, 2026-12-26)", () => {
  /* flyTo cancelled the live flight and restarted the ease from
     zero velocity: a 1-rad quart descent interrupted at t=.5
     toward +0.5 rad more jumped 0.490 -> 1.961 rad/s in one
     frame; a reversal flipped +0.490 -> -3.922 through zero
     instantly; held arrows (repeat 150ms) dropped 0.948 -> 0 and
     re-peaked 2.133; the focus tab tour (700ms flights, stops
     <700ms apart) lurched every hop. A live flight now hands
     its derivative to a Hermite carry over the requested dur,
     alpha = m0*dur/d clamped [-1.5, 3] per axis (carry-through
     <= 0.102*|d|, no overshoot), terminal derivative 0, zoom
     evaluated-clamped [0.72, 1.5] in the Hermite branch only
     (alpha -1.5 from 0.72 toward +0.78 dips to 0.640 raw).
     Fresh flights byte-identical; reduced motion dur=0 clears
     the ref and never evaluates the carry; external cancels
     (Q-arm, ctrl-wheel, pointerdown) invalidate the ref.
     Failures: m0 forced 0 (lurch returns), alpha clamp removed
     (overshoot/carry-through unbounded), in-out derivative 12->6
     (midpoint velocity halved), pointerdown invalidation dropped
     (stale velocity inherited after a grab), zoom guard dropped
     (0.640 undershoot). */
  it("derivative/Hermite table recomputed; carry + invalidation pins", () => {
    const map = mapSrc();
    const clamp = (v: number, a: number, b: number) =>
      Math.min(b, Math.max(a, v));
    const quart = (t: number, dur: number, d: number) =>
      4 * Math.pow(1 - t, 3) / dur * d;
    const inout = (t: number, dur: number, d: number) =>
      (t < 0.5 ? 12 * t * t : 12 * (1 - t) * (1 - t)) / dur * d;
    // Hermite position, dur normalised into alpha = m0*dur/d
    const herm = (s: number, d: number, alpha: number) =>
      d * (3 * s * s - 2 * s * s * s) +
      alpha * d * (s * s * s - 2 * s * s + s);
    const grid = Array.from({ length: 1001 }, (_, i) => i / 1000);
    const flyStart = map.indexOf("const flyTo = useCallback(");
    const fly = map.slice(flyStart, map.indexOf("const goHome", flyStart));
    const near = (anchor: string, back: number) => {
      const i = map.indexOf(anchor);
      return i >= 0 ? map.slice(Math.max(0, i - back), i) : "";
    };
    const ok =
      // quart-out derivative table, 1 rad over 1020ms (rad/s)
      [0, 0.25, 0.5, 0.75].map((t) => +quart(t, 1.02, 1).toFixed(3))
        .join() === "3.922,1.654,0.49,0.061" &&
      // the flaw: fresh-ease restart peaks vs live velocity
      +quart(0, 1.02, 0.5).toFixed(3) === 1.961 &&
      +quart(0, 1.02, -1).toFixed(3) === -3.922 &&
      // retarget at t=.5 to +0.5 more: alpha exactly 1, velocity
      // continuous 0.490 -> 0.490, Hermite p-table
      Math.abs(quart(0.5, 1.02, 1) * 1.02 / 0.5 - 1) < 1e-9 &&
      [0.25, 0.5, 0.75].map((s) => +herm(s, 0.5, 1).toFixed(3))
        .join() === "0.148,0.313,0.445" &&
      // reversal carry-through bounded by the alpha -1.5 worst case
      Math.max(...grid.map((s) => herm(s, -1, -0.5))) <= 0.1021 &&
      Math.max(...grid.map((s) => herm(s, -1, -0.5))) > 0 &&
      // held arrow: 150ms repeat of 450ms in-out, d=0.32
      +inout(1 / 3, 0.45, 0.32).toFixed(3) === 0.948 &&
      // tab tour: 700ms in-out retarget at 350ms, d=0.8, alpha=3
      +inout(0.5, 0.7, 0.8).toFixed(3) === 3.429 &&
      Math.abs(inout(0.5, 0.7, 0.8) * 0.7 / 0.8 - 3) < 1e-9 &&
      // in-out derivative continuous at t=.5 (3/dur both sides)
      Math.abs(12 * 0.25 / 0.7 - 3 / 0.7) < 1e-12 &&
      // C0 at retarget, lands exactly on target, terminal deriv 0
      herm(0, 0.5, 1) === 0 && herm(1, 0.5, 1) === 0.5 &&
      (0.5 * (6 - 6) + 1 * 0.5 * (3 - 4 + 1)) === 0 &&
      // alpha bounds: -1.5 min -0.10204*d at s=1/7; 3 max 1.0*d
      +herm(1 / 7, 1, -1.5).toFixed(5) === -0.10204 &&
      Math.min(...grid.map((s) => herm(s, 1, -1.5))) >= -0.1021 &&
      Math.max(...grid.map((s) => herm(s, 1, 3))) <= 1 &&
      // zoom guard: raw undershoot 0.640, clamped floor 0.72
      +(0.72 + herm(1 / 7, 0.78, -1.5)).toFixed(3) === 0.64 &&
      clamp(0.72 + herm(1 / 7, 0.78, -1.5), 0.72, 1.5) === 0.72 &&
      // fresh ease strings verbatim, fresh branch assignments intact
      flyStart >= 0 &&
      fly.includes("? (t: number) => 1 - Math.pow(1 - t, 4)") &&
      fly.includes(
        ": (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);") &&
      fly.includes("rot.current.yaw = from.yaw + dyaw * e;") &&
      fly.includes(
        "rot.current.zoom = from.zoom + (clamp(zoom, 0.72, 1.5) - from.zoom) * e;") &&
      // live-flight fence + derivative extraction, all three forms
      fly.includes("if (prev && dur > 0 && prev.dur > 0 && t0 - prev.t0 < prev.dur) {") &&
      fly.includes("prev.d[k] * (6 * s - 6 * s * s)") &&
      fly.includes("prev.m0[k] * prev.dur * (3 * s * s - 4 * s + 1)) / prev.dur") &&
      fly.includes("4 * Math.pow(1 - s, 3) / prev.dur * prev.d[k]") &&
      fly.includes("(s < 0.5 ? 12 * s * s : 12 * (1 - s) * (1 - s)) / prev.dur * prev.d[k]") &&
      // alpha clamp + tiny-delta guard + Hermite form + zoom guard
      fly.includes("Math.abs(d[k]) < 1e-6 ? 0") &&
      fly.includes("clamp(deriv(k) * dur / d[k], -1.5, 3) * d[k] / dur") &&
      fly.includes("from[k] + d[k] * (3 * t * t - 2 * t * t * t) +") &&
      fly.includes('m0[k] * dur * (t * t * t - 2 * t * t + t)') &&
      fly.includes('rot.current.zoom = clamp(hermite("zoom"), 0.72, 1.5);') &&
      fly.includes('rot.current.pitch = clamp(hermite("pitch"), -1.15, 1.15);') &&
      // dataset readout inside the retarget branch only
      fly.indexOf("dataset.flightRetarget") >
        fly.indexOf("if (prev && dur > 0") &&
      fly.indexOf("dataset.flightRetarget") <
        fly.indexOf("flightRef.current = dur > 0") &&
      fly.includes('(deriv("yaw") * 1000).toFixed(3) + ">" + (m0.yaw * 1000).toFixed(3)') &&
      // ref written per flight, cleared at t=1 and reduced dur=0
      fly.includes("flightRef.current = dur > 0 ? { from, d, t0, dur, dive, m0 } : null;") &&
      fly.includes("else { flightRef.current = null; kick(); }") &&
      // three external cancels invalidate, position-aware
      map.split("flightRef.current = null;").length - 1 === 4 &&
      near("query.current.timer = window.setTimeout(armQuery", 400)
        .includes("flightRef.current = null;") &&
      near("rot.current.zoom = clamp(z0 * Math.exp(clamp(-dy * 0.01,", 200) /* #238 capped form */
        .includes("flightRef.current = null;") &&
      near("setDragging(true);", 200)
        .includes("flightRef.current = null;");
    if (!ok)
      violation(
        `interruption prosody drifted (quart=${quart(0.5, 1.02, 1)} arrow=${inout(1 / 3, 0.45, 0.32)})`,
        "keep flightRef beside anim, live-flight derivative extraction (quart 4(1-s)^3, in-out 12s^2/12(1-s)^2, Hermite chain), alpha clamp [-1.5, 3] with |d|<1e-6 guard, Hermite carry over requested dur with zoom clamped [0.72, 1.5], fresh ease byte-identical, ref cleared at t=1 + Q-arm/ctrl-wheel/pointerdown, dataset.flightRetarget retarget-only (#227)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("TWO HANDS, ONE FIELD (#228, wave 100, 2026-12-26)", () => {
  /* The ferro block runs at the top of onPointerMove, before
     the size===2 pinch/crank branch, and wrote f.x/y from
     whichever finger moved last at a flat 1.15 press boost, with
     the dwell reset on every >16px jump — two-handed, the
     Gaussian centre teleported the full finger separation per
     event, the lean flipped with it, and the dwell bonus could
     never accrue. Two hands now share one field at their
     centroid (the same point the two-finger crank reads, so the
     field rides the years as they scrub), composed from the
     event position plus the OTHER pointer in the map (the map
     is one event stale for the mover, so a map-only centroid
     lags one event). Strength: distance law x (0.9 +
     0.25*clamp(sep/R, 0, 1)) replacing flat 1.15 — cap is
     today's press boost, never above; dwell stack cap
     1.15*1.35 = 1.5525 identical to single-press today.
     pointer/dwell read the centroid, so dwell accrues under a
     held two-hand grip. focusMag clear stays first (any
     pointermove kills the keyboard field); query/reduced fence
     inherited (first two-hand move of an armed query writes 0,
     declared); size>=3 keeps last-mover, declared; 1->2 / 2->1
     hand over sep/2 on the next move, declared snap.
     Single-pointer/hover/rest byte-identical. Failures:
     map-only centroid (one-event lag), cap dropped (factor
     grows past 1.15), fence size>=1 (single finger regresses),
     flat 1.15 restored, focusMag clear dropped/moved after the
     block (keyboard field fights the hand). */
  it("centroid/factor table recomputed; fence/compose/clear pins", () => {
    const map = mapSrc();
    const clamp = (v: number, a: number, b: number) =>
      Math.min(b, Math.max(a, v));
    const factor = (sepOverR: number) =>
      +(0.9 + 0.25 * clamp(sepOverR, 0, 1)).toFixed(4);
    const base = (dOverR: number) =>
      +clamp(1.25 - dOverR / 1.18, 0, 1).toFixed(4);
    const ok =
      // separation factor: together softer, parted = today's cap
      [0, 0.4, 1, 1.5].map(factor).join() === "0.9,1,1.15,1.15" &&
      // centroid distance law: centre / limb / floor
      [0, 1, 1.475].map(base).join() === "1,0.4025,0" &&
      // centred + sep>=R: target 1.15, spike term +0.575
      +(base(0) * factor(1)).toFixed(4) === 1.15 &&
      +(0.5 * 1.15).toFixed(4) === 0.575 &&
      // limb + sep>=R
      +(clamp(1.25 - 1 / 1.18, 0, 1) * 1.15).toFixed(3) === 0.463 &&
      // dwell stack cap identical to single-press today
      +(1.15 * 1.35).toFixed(4) === 1.5525 &&
      +(0.5 * 1.5525).toFixed(3) === 0.776 &&
      // fence: exactly two pointers, mover among them
      map.includes("const twoHand = pointers.current.size === 2 &&") &&
      map.includes("pointers.current.has(e.pointerId);") &&
      // event-composed centroid: other from map, mover from event
      map.includes(".find(([id]) => id !== e.pointerId)![1];") &&
      map.includes("sep = Math.hypot(e.clientX - other.x, e.clientY - other.y);") &&
      map.includes("nx = (nx + other.x - r.left) / 2;") &&
      map.includes("ny = (ny + other.y - r.top) / 2;") &&
      // capped separation factor replaces flat 1.15 two-handed;
      // single-pointer factor untouched
      map.includes("(twoHand ? 0.9 + 0.25 * clamp(sep / R, 0, 1)") &&
      map.includes(": pointers.current.size ? 1.15 : 1);") &&
      // reduced fence ahead of the factor; query armed/flash
      // overwritten by draw's entropy field (#240 supersedes
      // the pointermove query-zero: centroid must not leak)
      map.includes("f.target = reduced.current ? 0") &&
      // focusMag clear first, ahead of the two-hand compose
      map.indexOf("focusMagRef.current = null;") >= 0 &&
      map.indexOf("focusMagRef.current = null;") <
        map.indexOf("const twoHand =") &&
      map.indexOf("const twoHand =") <
        map.indexOf("f.target = reduced.current ? 0") &&
      // pointer/dwell read the (possibly centroid) nx/ny
      map.includes("pointer.current = { x: nx, y: ny, t: performance.now() };") &&
      map.includes("if (Math.hypot(nx - dwell.current.x, ny - dwell.current.y) > 16)");
    if (!ok)
      violation(
        `two-hands field drifted (factor=${[0, 0.4, 1, 1.5].map(factor)} base=${[0, 1, 1.475].map(base)})`,
        "keep the size===2 + has(e.pointerId) fence, centroid composed from event position + other pointer from the map, strength clamp(1.25-dCentre/(R*1.18),0,1) * (0.9 + 0.25*clamp(sep/R,0,1)) two-handed with single-pointer 1.15/1 untouched, focusMag clear ahead of the block, query/reduced fence, pointer/dwell reading centroid nx/ny (#228)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE SKYLINE LEANS INTO THE FIELD (#229, wave 101, 2026-12-26)", () => {
  /* The magnet moved only the fluid: spikes grow and lean
     toward it (Ferrofluid.ts mag = uMagStr*exp(-md^2*2.6))
     while the cities standing in that fluid stayed bolted —
     their only displacement spin lag, which knows nothing
     about the field. The lag spring target now also carries
     the field GRADIENT pull g(d) = d*exp(-2.6d^2) (d =
     city-to-magnet screen distance / R, shader's own 2.6),
     normalised by g's max 0.2660 at d = 1/sqrt(5.2) = 0.4385,
     scaled by the existing lag cap min(9, R*LAG_CAP_R),
     ferro strength (NOT dwell-boosted fStr — dwell is spike
     tremble, not bulk force) and diveK (never slide under
     the open panel), gated under 0.01px to exact 0 so the
     rest snap / byte-identical idle survive. Centred city
     feels nothing (gradient zero at d=0, held; neighbours
     lean in). Focus magnet + two-hands centroid feed the
     same ferro state. Failures: exp-only (centred city
     pulled max — wrong physics), fStr substituted, diveK
     dropped, gate dropped (rest snap dies), direction
     flipped (skyline flees the hand). */
  it("gradient table recomputed; form/strength/diveK/gate/cap pins", () => {
    const map = mapSrc();
    const fluid = fluidSrc();
    const g = (d: number) => d * Math.exp(-2.6 * d * d);
    /* #240 supersedes: magnet width k is the query-entropy
       width (2.6 at rest); gradient g = d*sqrt(2k)*exp(-k d^2+0.5)
       exact-normalised (max 1 at d=1/sqrt(2k), MAG_GRAD_MAX
       retired), ord locality in the shader stays literal 2.6 */
    const shaderK = /float ord = uOrder \* exp\(-md \* md \* ([\d.]+)\)/.exec(fluid)?.[1];
    const m = map.match(
      /const magnetPull[\s\S]*?\n\};/);
    let peak = { x: 0, y: 1 }, press = { x: 0, y: 0 },
      far = { x: 0, y: 0 }, centred = { x: 1, y: 1 },
      gated = { x: 1, y: 1 }, dived = { x: 1, y: 1 },
      rest = { x: 1, y: 1 }, left = { x: 0, y: 0 };
    if (m) {
      const js = m[0].replace(/: number/g, "");
      const mp = new Function(
        "const LAG_CAP_R = 0.017;\n" + js +
        "; return magnetPull;")() as (dx: number, dy: number,
          R: number, s: number, dk: number, k: number) =>
          { x: number; y: number };
      peak = mp(0.4385 * 340, 0, 340, 1, 1, 2.6);
      press = mp(0.4385 * 340, 0, 340, 1.15, 1, 2.6);
      far = mp(340, 0, 340, 1, 1, 2.6);
      centred = mp(0, 0, 340, 1, 1, 2.6);
      gated = mp(0.4385 * 340, 0, 340, 0.001, 1, 2.6);
      dived = mp(0.4385 * 340, 0, 340, 1, 0, 2.6);
      rest = mp(0.4385 * 340, 0, 340, 0, 1, 2.6);
      left = mp(-0.4385 * 340, 0, 340, 1, 1, 2.6);
    }
    const ok =
      // gradient table, normalised by the 0.2660 max
      [0, 0.2, 0.4385, 0.62, 1]
        .map((d) => (g(d) / 0.2660).toFixed(3)).join() ===
        "0.000,0.678,1.000,0.858,0.279" &&
      // max location/value: d = 1/sqrt(5.2), g = 0.2660
      +(1 / Math.sqrt(5.2)).toFixed(4) === 0.4385 &&
      +g(1 / Math.sqrt(5.2)).toFixed(4) === 0.2660 &&
      // 2.6 tied to the shader's magnet constant
      shaderK === "2.6" && fluid.includes("exp(-md * md * uMagK)") &&
      // helper extracted and evaluated: cap-scale peak pull,
      // press 1.15, d=1 falloff, centred/gated/dived/rest
      // exact 0, direction toward the magnet
      m !== null &&
      Math.abs(peak.x - 5.78) < 0.01 && peak.y === 0 &&
      Math.abs(press.x - 6.647) < 0.01 &&
      Math.abs(far.x - 1.614) < 0.01 &&
      centred.x === 0 && centred.y === 0 &&
      gated.x === 0 && gated.y === 0 &&
      dived.x === 0 && dived.y === 0 &&
      rest.x === 0 && rest.y === 0 &&
      left.x < 0 && Math.abs(left.x + peak.x) < 1e-9 &&
      // gradient form (d*exp, not exp alone), cap reuse,
      // strength x diveK, 0.01px gate, toward-magnet return
      !map.includes("MAG_GRAD_MAX") /* #240 retired */ &&
      map.includes(
        "const g = d * Math.sqrt(2 * k) * Math.exp(-k * d * d + 0.5);") &&
      map.includes(
        "const pull = Math.min(9, R * LAG_CAP_R) * strength * diveK * g;") &&
      map.includes("const LAG_CAP_R = 0.017;") &&
      map.includes("if (pull < 0.01) return { x: 0, y: 0 };") &&
      map.includes(
        "return { x: dx / dist * pull, y: dy / dist * pull };") &&
      // call site: magnet minus city projection, ferro
      // strength (not dwell fStr), diveK, added to lag target
      map.includes(
        "const mp = magnetPull(ferro.current.x - (cx + p.x * R),") &&
      map.includes("ferro.current.y - (cy - p.y * R), R,") &&
      map.includes("ferro.current.strength /") /* #240: strength/sqrt(k/2.6) */ &&
      map.includes("Math.sqrt(ferro.current.k / 2.6)") &&
      map.includes("diveK, ferro.current.k);") &&
      !map.includes("magnetPull(ferro.current.x - (cx + p.x * R),\n" +
        "            ferro.current.y - (cy - p.y * R), R,\n" +
        "            fStr") &&
      map.includes("t.x += mp.x; t.y += mp.y;");
    if (!ok)
      violation(
        `skyline field-lean drifted (peak=${peak.x} press=${press.x} far=${far.x} shaderK=${shaderK})`,
        "keep magnetPull gradient g(d)=d*exp(-2.6d^2)/0.2660 with 2.6 tied to Ferrofluid.ts exp(-md*md*2.6), scale min(9, R*LAG_CAP_R) x ferro.current.strength (not dwell fStr) x diveK, pull<0.01 gated to exact 0, direction city->magnet added to the lag spring target (#229)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("EVERY CROSS-LINK SAYS WHY (#230, wave 101, 2026-12-26)", () => {
  /* The Index prints 54 internal anchors whose visible text
     is a bare entry title (lanes 12 + finale 2 + see-also 16
     + skill-refs 18 + departures 6, recomputed below). Only
     the lane anchors carried a rich aria-label; the other 40
     — see-also, skill-refs, departure — were indistinguishable
     in a screen-reader links list: "Orchestrade" 8 times as
     anchor text with three relations hiding behind one name,
     the relation printed OUTSIDE the anchor. Wave 96 fixed
     traversal order; purpose was still visual-only. Each
     family now carries an aria-label naming its relation in
     words already printed beside it; visible text, print and
     no-JS byte-identical. Failures: a family label dropped,
     see-also labelled with the bare title (relation lost),
     a title hardcoded into a template (rots with the data). */
  it("census recomputed; three relation templates pinned", async () => {
    const tsx = read("app/experimental/Experimental.tsx");
    const islands = read("app/experimental/islands.tsx");
    const { NODES, LANE_EXCLUDED, SEE_ALSO, SKILL_REFS, DEPARTURES } =
      await import("../../app/experimental/data");
    const seeAlso = [...SEE_ALSO.values()].flat();
    const skillRefs = [...SKILL_REFS.values()].flat();
    const departures = [...DEPARTURES.values()]
      .filter((v) => v !== null);
    const lanes = NODES.length - LANE_EXCLUDED.size;
    const bare = lanes + LANE_EXCLUDED.size + seeAlso.length +
      skillRefs.length + departures.length;
    const orchestrade = 1 +
      seeAlso.filter((id) => id === "orchestrade").length +
      skillRefs.filter((id) => id === "orchestrade").length +
      departures.filter((id) => id === "orchestrade").length;
    const ok =
      // census: 54 bare-title anchors, 40 newly labelled
      lanes === 12 && LANE_EXCLUDED.size === 2 &&
      seeAlso.length === 16 && SEE_ALSO.size === 9 &&
      skillRefs.length === 18 && SKILL_REFS.size === 12 &&
      departures.length === 6 && DEPARTURES.size === 7 &&
      bare === 54 &&
      seeAlso.length + skillRefs.length + departures.length === 40 &&
      // the worst offender: one title, eight anchors
      orchestrade === 8 &&
      // three relation templates, derived titles only
      tsx.includes("aria-label={`See also ${m.title}`}>{m.title}</a>") &&
      tsx.includes(
        "aria-label={`${m.title}, where ${i} was used`}>{m.title}</a>") &&
      islands.includes(
        "aria-label={`Next to join after ${source.title}: ${next.title}`}>") &&
      islands.includes(
        "const source = NODES.find((m) => m.id === id)!;") &&
      // no bare-title label, no hardcoded title in any template
      !tsx.includes("aria-label={m.title}") &&
      !/aria-label=\{`[^`]*Orchestrade/.test(tsx) &&
      !/aria-label=\{`[^`]*Orchestrade/.test(islands);
    if (!ok)
      violation(
        `cross-link purpose drifted (bare=${bare} seeAlso=${seeAlso.length}/${SEE_ALSO.size} skillRefs=${skillRefs.length}/${SKILL_REFS.size} departures=${departures.length}/${DEPARTURES.size} orchestrade=${orchestrade})`,
        "keep aria-labels on all 40 cross-links: see-also `See also ${m.title}`, skill-ref `${m.title}, where ${i} was used`, departure `Next to join after ${source.title}: ${next.title}` with source from NODES.find on the id prop; visible text untouched (#230)",
        "app/experimental/Experimental.tsx + islands.tsx",
      );
  });
});

describe("DWELL ORDERS THE LATTICE (#231, wave 102, 2026-12-26)", () => {
  /* Holding the magnet still only raised gain (+35% dwellF);
     the spike pattern stayed permanently disordered (seed
     jitter 0.58 cell, amp 0.75+-0.45). Real ferrofluid under a
     sustained field settles into a regular Rosensweig lattice;
     sustained attention converging is the SkillOptimizer result
     as material. uOrder = dwellF, locality on the magnet's own
     Gaussian exp(-md^2*2.6): jitter 0.58->0.145, amp spread
     0.45->0.18 at full dwell, residual never zero (liquid, not
     wallpaper), both octaves. Rest identical (uOrder=0).
     Failures: global ord (whole disc orders, locality lost),
     perfect lattice (jitter factor 1.0), uOrder=strength
     (orders on hover, no stillness), c2 unannealed (two
     materials), melt inverted. */
  it("dwell/jitter/amp/locality tables recomputed; plumbing pinned", () => {
    const map = mapSrc();
    const fluid = fluidSrc();
    const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
    const dwell = (holdMs: number) =>
      clamp01((holdMs - 350) / 1400);
    const jitter = (ord: number) => +(0.58 * (1 - 0.75 * ord)).toFixed(4);
    const ampLo = (ord: number) => +(0.75 - 0.45 * (1 - 0.6 * ord)).toFixed(4);
    const ampHi = (ord: number) => +(0.75 + 0.45 * (1 - 0.6 * ord)).toFixed(4);
    const loc = (d: number) => +Math.exp(-2.6 * d * d).toFixed(4);
    const ok =
      // dwell ramp: 350ms grace, full at 1750ms
      dwell(350) === 0 && dwell(700) === 0.25 && dwell(1050) === 0.5 &&
      dwell(1400) === 0.75 && dwell(1750) === 1 &&
      // jitter / amp tables at ord 0/.5/1, residual > 0
      jitter(0) === 0.58 && jitter(0.5) === 0.3625 && jitter(1) === 0.145 &&
      jitter(1) > 0 &&
      ampLo(0) === 0.3 && ampHi(0) === 1.2 &&
      ampLo(0.5) === 0.435 && ampHi(0.5) === 1.065 &&
      ampLo(1) === 0.57 && ampHi(1) === 0.93 &&
      // locality from the shader's own 2.6
      loc(0) === 1 && loc(0.3) === 0.7914 && loc(0.62) === 0.3681 &&
      loc(1) === 0.0743 &&
      fluid.includes("float mag = uMagStr * exp(-md * md * uMagK);") /* #240: mag width is entropy; ord locality below stays literal 2.6 */ &&
      // plumbing: order is dwellF itself, never gain/strength
      map.includes("order: dwellF,") &&
      !map.includes("order: fStr") &&
      !map.includes("order: ferro.current.strength") &&
      fluid.includes("order: number;") &&
      fluid.includes("uniform float uOrder;") &&
      fluid.includes("uOrder: WebGLUniformLocation | null = null,") /* #235 supersedes: uPay joins declaration */ &&
      fluid.includes('uOrder = U("uOrder");') &&
      fluid.includes("gl!.uniform1f(uOrder, f.order);") &&
      // locality + both octaves + residual forms
      fluid.includes("float ord = uOrder * exp(-md * md * 2.6);") &&
      !fluid.includes("float ord = uOrder;") &&
      fluid.includes(
        "vec2 seed = c + 0.5 + 0.58 * (1.0 - 0.75 * ord) * (hash2(c) - 0.5);") &&
      fluid.includes(
        "float amp = 0.75 + 0.45 * (1.0 - 0.6 * ord) * sin(t * 0.7 + ph);") &&
      fluid.includes("float c1 = cones(q, mix(4.3, 5.2, uVisc), t, ord, mag, tip1);") &&
      fluid.includes(
        "float c2 = cones(q * 1.9 + 3.1, mix(4.3, 5.2, uVisc), t * 1.3, ord, mag, tip2);") &&
      !fluid.includes("(1.0 - 1.0 * ord)");
    if (!ok)
      violation(
        "dwell lattice ordering drifted (locality/residual/octaves/wiring)",
        "keep order: dwellF (not fStr/strength), uOrder declared/located/set, ord = uOrder * exp(-md * md * 2.6), jitter 0.58*(1.0-0.75*ord) residual 0.145, amp 0.75+0.45*(1.0-0.6*ord) sin, ord into both cones calls (#231)",
        "app/experimental/Ferrofluid.ts + MapPage.tsx",
      );
  });
});

describe("ARRIVAL ECHOES ITS EVIDENCE (#232, wave 102, 2026-12-26)", () => {
  /* Arrival marked only the arrived entry (:target tick);
     its SEE_ALSO neighbours stayed indistinguishable from the
     honest islands screens away in JOIN_ORDER. Generated
     :has() CSS from SEE_ALSO lights neighbours' strand dots
     and lanes brackets under @media screen: 9 rules, islands
     emit nothing, symmetric by construction. Failures: lanes
     half dropped (cover contents stop echoing), rules emitted
     for islands (absence becomes a claim), screen wrapper
     dropped (print echoes from a hashed URL), hardcoded id
     (rots with the data), asymmetric arc echoing one-way. */
  it("census + symmetry recomputed; generated-rule templates pinned", async () => {
    const tsx = read("app/experimental/Experimental.tsx");
    const { NODES, SEE_ALSO } = await import("../../app/experimental/data");
    const degrees = Object.fromEntries(
      [...SEE_ALSO].map(([id, ns]) => [id, ns.length]));
    const islands = NODES.map((n) => n.id)
      .filter((id) => !SEE_ALSO.has(id));
    const directed = [...SEE_ALSO.values()].flat().length;
    const symmetric = [...SEE_ALSO].every(([id, ns]) =>
      ns.every((n) => SEE_ALSO.get(n)?.includes(id)));
    const ok =
      SEE_ALSO.size === 9 && directed === 16 && symmetric &&
      degrees.algoverse === 3 &&
      ["skillopt", "grokset", "education", "orchestrade",
        "ucsc-research"].every((id) => degrees[id] === 2) &&
      ["tutor", "genplay", "vitae"].every((id) => degrees[id] === 1) &&
      islands.join(",") === "trustd,retention,discord,skills,contact" &&
      // generated from SEE_ALSO, screen-only, both surfaces;
      // wave 121 supersede: per-neighbour graded rules (#271)
      tsx.includes("const echoCss = `@media screen{${[...SEE_ALSO].flatMap(([id, ns]) =>") &&
      tsx.includes(
        "return `.idx-wrap:has(#idx-${id}:target) #idx-${n} .idx-strand-dot{background:${ink};box-shadow:0 0 0 4px rgba(107,167,255,${(0.12 + 0.16 * t).toFixed(3)})}` +") &&
      tsx.includes(
        "`.idx-wrap:has(#idx-${id}:target) .idx-lanes a[data-id=\"${n}\"] path{stroke:${ink}}` +") &&
      tsx.includes(
        "`.idx-wrap:has(#idx-${id}:target) .idx-lanes a[data-id=\"${n}\"] text{fill:${ink};font-weight:${400 + 300 * t}}`;") &&
      tsx.includes("<style>{echoCss}</style>") &&
      // no hardcoded entry id in the echo generation
      !/echoCss[\s\S]{0,900}#idx-(algoverse|orchestrade|grokset)/.test(tsx);
    if (!ok)
      violation(
        `arrival echo drifted (keys=${SEE_ALSO.size} directed=${directed} symmetric=${symmetric} islands=${islands})`,
        "keep echoCss generated from SEE_ALSO under @media screen: strand-dot + lanes path/text rules per entry with neighbours, islands emit nothing, no hardcoded id (#232)",
        "app/experimental/Experimental.tsx",
      );
  });
});

describe("GRAB POINT TRACKS THE FINGER (#233, wave 103, 2026-12-26)", () => {
  /* Drag gain was dx/R, dy/R wherever the ball was grabbed,
     but project() gives the grabbed point screen velocity
     R*z1*dyaw, R*pz*dpitch: feature travel per 100px finger
     was 96.6 centre, 58.0 at (0.8,0), 37.4 top limb — the
     city slid out from under the hand. Denominators are the
     inverse (pz, z1=-py*sin(pitch)+pz*cos(pitch)), floored
     0.5 (gain cap 2x, no arcball reversal, top residual
     25.2px/100px declared); releaseVel takes the same denoms
     or limb flicks under-read. Failures: floor dropped (gain
     ->inf at limb), pz for both axes (top yaw 62.4 not 74.8),
     current instead of prev position (one-event lag), release
     denoms dropped (limb flick under-reads), z1 sign flip
     (top/bottom invert). */
  it("feature-travel table recomputed; prev-position + release wiring pinned", () => {
    const map = mapSrc();
    const pitch = 0.26; /* HOME */
    const denoms = (px: number, py: number) => {
      const pz = Math.sqrt(Math.max(0, 1 - px * px - py * py));
      const z1 = -py * Math.sin(pitch) + pz * Math.cos(pitch);
      return { pz, z1, yaw: Math.max(z1, 0.5), pitch: Math.max(pz, 0.5) };
    };
    /* feature travel per 100px finger = 100 * true / denom */
    const travel = (px: number, py: number) => {
      const d = denoms(px, py);
      return [+(100 * d.z1 / d.yaw).toFixed(1), +(100 * d.pz / d.pitch).toFixed(1)];
    };
    const t = (px: number, py: number) => travel(px, py).join("/");
    /* release: steady 300px/s, R=340, per-frame units */
    const rel = (px: number, py: number) =>
      Math.min(0.022, (300 / (340 * denoms(px, py).yaw)) * 16.7 / 1000);
    const ok =
      t(0, 0) === "100/100" && t(0.8, 0) === "100/100" &&
      t(-0.8, 0) === "100/100" && t(0, 0.8) === "74.8/100" &&
      t(0, -0.8) === "100/100" && t(0.6, 0.6) === "71.4/100" &&
      /* outside disc: capped 2x both axes, never infinite */
      denoms(1.2, 0).yaw === 0.5 && denoms(1.2, 0).pitch === 0.5 &&
      /* centre release 0.0152 (exact tracking, +3.5%); limb clamp binds */
      +rel(0, 0).toFixed(4) === 0.0152 && rel(0.8, 0) === 0.022 &&
      /* helper form + floors */
      map.includes("const grabDenoms = (px: number, py: number, pitch: number) => {") &&
      map.includes("const pz = Math.sqrt(Math.max(0, 1 - px * px - py * py));") &&
      map.includes("const z1 = -py * Math.sin(pitch) + pz * Math.cos(pitch);") &&
      map.includes("return { yaw: Math.max(z1, 0.5), pitch: Math.max(pz, 0.5) };") &&
      /* drag reads PREVIOUS pointer position, raw-px dragMoved intact */
      map.includes("grabDenoms((prev.x - grabRect.left - cx) / R,") &&
      map.includes("(cy - (prev.y - grabRect.top)) / R, rot.current.pitch)") &&
      map.includes("const dyaw = dx / (R * den.yaw), dpitch = dy / (R * den.pitch);") &&
      !map.includes("const dyaw = dx / R, dpitch = dy / R;") &&
      map.includes("dragMoved.current += Math.abs(dx) + Math.abs(dy);") &&
      /* release takes the same denominators at the release point */
      map.includes("grabDenoms((e.clientX - relRect.left - g.cx) / g.R,") &&
      map.includes("e.clientX, e.clientY, g.R, relDen);") &&
      map.includes("yaw: clamp(((x - s0.x) / (R * den.yaw)) * (RELEASE_FRAME_MS / dt), -0.022, 0.022),") &&
      map.includes("pitch: clamp(((y - s0.y) / (R * den.pitch)) * (RELEASE_FRAME_MS / dt), -0.02, 0.02),");
    if (!ok)
      violation(
        `grab-point tracking drifted (centre=${t(0, 0)} limb=${t(0.8, 0)} top=${t(0, 0.8)} relCentre=${rel(0, 0)} relLimb=${rel(0.8, 0)})`,
        "keep grabDenoms pz/z1 inverse floored at 0.5, drag gain dx/(R*den.yaw) dy/(R*den.pitch) from prev pointer position, releaseVel divided by the same denoms at the release point (#233)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE DOOR PRINTS ITS ADDRESS (#234, wave 103, 2026-12-26)", () => {
  /* 11 outbound Index anchors (cover 4, contact 4, entry
     doors 3; 9 new-tab, 2 mailto). The two Paper doors
     (OpenReview vs arXiv) were identical visually and in a
     links list; .idx-dest existed but screen-hidden (print/
     no-JS only, wave 91). Cover glyphs were not aria-hidden
     (Email wore one, opens no tab) and no new-tab was
     announced anywhere. Now: hover/focus-within reveal of
     the existing dest span, host-derived entry labels,
     new-tab suffixes on the 6 static new-tab anchors,
     glyphs aria-hidden. Rest byte-identical. Failures:
     focus-within dropped (keyboard loses address), host
     hardcoded (rots), mailto labelled new-tab, glyph
     un-hidden, reveal ungated from hover (touch trap). */
  it("outbound census recomputed; reveal + label templates pinned", async () => {
    const tsx = read("app/experimental/Experimental.tsx");
    const css = read("app/experimental/experimental.css");
    const { NODES } = await import("../../app/experimental/data");
    const doors = NODES.filter((n) => n.link && n.id !== "contact");
    const papers = doors.filter((n) => n.link!.label === "Paper");
    const hosts = papers.map((n) => new URL(n.link!.href).hostname);
    const count = (s: string, sub: string) => s.split(sub).length - 1;
    const ok =
      doors.length === 3 && papers.length === 2 &&
      hosts.join(",") === "openreview.net,arxiv.org" &&
      /* reveal: hover-gated + focus-within, rest still none */
      css.includes(".idx-dest{display:none;flex-basis:100%") &&
      css.includes("@media(hover:hover){.idx-links:hover .idx-dest{display:block}}") &&
      css.includes(".idx-links:focus-within .idx-dest{display:block}") &&
      count(tsx, 'className="idx-dest"') === 1 &&
      /* entry label host-derived, mailto fenced, no hardcode */
      tsx.includes('aria-label={n.link.href.startsWith("mailto") ? undefined : `${n.link.label} on ${new URL(n.link.href).hostname.replace(/^www\\./, "")}, opens in new tab`}') &&
      !tsx.includes("openreview.net") && !tsx.includes("arxiv.org") &&
      /* 6 static new-tab labels + 1 entry template = 7 suffixes;
         the 2 mailto anchors carry none */
      count(tsx, "opens in new tab") === 7 &&
      tsx.includes('aria-label="Resume (PDF), opens in new tab"') &&
      tsx.includes('aria-label="GitHub, github.com/bercev, opens in new tab"') &&
      tsx.includes('aria-label="LinkedIn, in/berat-ercevik, opens in new tab"') &&
      tsx.includes('aria-label="Resume, opens in new tab"') &&
      !/<a className="close-primary" href=\{EMAIL_HREF\}[^>]*aria-label/.test(tsx) &&
      !/<a href=\{EMAIL_HREF\}[^>]*aria-label/.test(tsx) &&
      /* all 4 cover glyphs aria-hidden, none bare */
      count(tsx, '<i aria-hidden="true">↗</i>') === 4 &&
      !tsx.includes("<i>↗</i>");
    if (!ok)
      violation(
        `door address drifted (doors=${doors.length} hosts=${hosts} suffixes=${count(tsx, "opens in new tab")} glyphs=${count(tsx, '<i aria-hidden="true">↗</i>')})`,
        "keep .idx-dest hover(hover:hover)/focus-within reveal over display:none rest, host-derived entry aria-label with mailto fence and no hardcoded host, new-tab suffix on exactly the 9 new-tab doors (6 static + entry template), 4 cover glyphs aria-hidden (#234)",
        "app/experimental/Experimental.tsx + experimental.css",
      );
  });
});

describe("EXCHANGE PAYS THE FLUID (#235, wave 104, 2026-12-26)", () => {
  /* Every human/model exchange destroyed KE by restitution
     (e=0.55, masses 1/2.5) and the loss vanished; turnStep
     returned a bare boolean spent only on a city burst, while
     the fluid knew only pointer/calendar/dwell/poles. The two
     signature systems never touched. Now turnStep returns the
     PRE-FLOOR restitution loss (turnFloor re-injects energy as
     a clamp — paying that would glow forever from nothing),
     the caller lands it on the 0.92R rim scaled by frontness,
     and the shader raises spikes + swells the zone with no
     lean and no lattice order (a splash is not a hand).
     Payments self-quieten to ~9% of home at the floors, so
     the dampening calm survives. Rest uPay.z=0 identical.
     Failures: loss after turnFloor, e->1, lean/order terms on
     pay, decay gate dropped, busy gate inside orbit freeze. */
  it("loss table recomputed; pre-floor + shader fences pinned", () => {
    const map = mapSrc();
    const fluid = fluidSrc();
    const mu = 1 * 2.5 / (1 + 2.5);
    const loss = (rel: number) => 0.5 * mu * (1 - 0.55 * 0.55) * rel * rel;
    const home = loss(0.0032 + 0.00224);
    const floor = loss(0.0032 * 0.12 + 0.00224 * 0.55);
    const flick = loss(0.006 + 0.005);
    const ok =
      Math.abs(mu - 0.7142857) < 1e-6 &&
      Math.abs(home - 7.372e-6) < 1e-9 &&
      +(floor / home).toFixed(3) === 0.088 &&
      +(flick / home).toFixed(3) === 4.089 &&
      /* derived constants, no new magic numbers */
      map.includes("const TURN_MU = TURN_HUMAN_MASS * TURN_MODEL_MASS /") &&
      map.includes("const TURN_KE_HOME = 0.5 * TURN_MU *") &&
      map.includes("(TURN_HUMAN_HOME + TURN_MODEL_HOME) *") &&
      /* loss from pre-collision rel, before velocity rewrite */
      map.includes("const loss = 0.5 * TURN_MU * (1 - e * e) * rel * rel;") &&
      map.indexOf("const loss = 0.5 * TURN_MU") <
        map.indexOf("const hv = (TURN_HUMAN_MASS") &&
      map.includes("return loss;") &&
      map.includes("if (Math.abs(d) >= TURN_SEP) return 0;") &&
      /* caller: max over substeps, rim clamp, frontness, cap */
      map.includes("loss = Math.max(loss,") &&
      map.includes("if (loss > 0) {") &&
      map.includes("if (dr > 0.92) { dx *= 0.92 / dr; dy *= 0.92 / dr; }") &&
      map.includes("const frontness = 0.30 + 0.70 * clamp(Math.sin(t), 0, 1);") &&
      map.includes("amp: clamp(loss / TURN_KE_HOME, 0, 1.25) * frontness,") &&
      /* decay tau 850 exact-zero gate; busy outside orbit gate */
      map.includes("const str = pay.amp * Math.exp(-(now - pay.at) / 850);") &&
      map.includes("return str < 0.004 ? 0 : str;") &&
      map.includes("if (payStrength(payRef.current, nowMs) >= 0.004) busy = true;") &&
      map.includes("const payStr = reduced.current ? 0 : payStrength(pay, now);") &&
      map.includes("pay: [pay?.x ?? 0, pay?.y ?? 0, payStr, pay ? now - pay.at : 0],") /* #262 supersedes: age rides uPay.w */ &&
      /* shader: splash terms present, lean/order untouched */
      fluid.includes("uniform vec4 uPay;") /* #262 supersedes: vec4 age */ &&
      fluid.includes("float pay = gPay.z / (1.0 + pa) * exp(-pd * pd * 4.2 / (1.0 + pa));") /* #262 supersedes: diffusion */ /* #243 supersedes: pay anchor warped gPay */ &&
      fluid.includes("float spikeField = 0.5 * mag + 0.42 * pay;") /* #249 supersedes: pay folded once */ &&
      fluid.includes("float zone = zone0 + mag * 1.1 + pay * 0.55;") /* #249 supersedes */ &&
      /* #276 supersedes: pay divisor now reads ord/leanRen to
         repay their deposit tax (compensation, not coupling) —
         fence narrowed to pay never entering the lean warp or
         the ord definition itself */
      !fluid.includes("float ord = uOrder * exp(-md * md * 2.6) + pay") &&
      !/vec2 q =[^;]*pay/.test(fluid) &&
      fluid.includes("gl!.uniform4f(uPay, f.pay[0], f.pay[1], f.pay[2], f.pay[3]);") /* #262 supersedes */;
    if (!ok)
      violation(
        `exchange payment drifted (home=${home} floorRatio=${floor / home} flickRatio=${flick / home})`,
        "keep turnStep returning pre-floor loss 0.5*TURN_MU*(1-e*e)*rel*rel, rim clamp 0.92 + frontness 0.30+0.70*sin + cap 1.25, decay exp(-age/850) gated exact 0 below 0.004, shader pay in spikeAmp/zone, divisor tax-compensation only (#276), never lean warp/ord definition, uPay.z=0 at rest (#235)",
        "app/experimental/MapPage.tsx + Ferrofluid.ts",
      );
  });
});

describe("THE BRAID BREAKS AT THE NON-SEQUITUR (#236, wave 104, 2026-12-26)", () => {
  /* SEAM_SHARED is trimodal (6 seams share 0 tokens, 2 share
     1, 3 strong) and wave 78 typeset that in the bottom
     border, but the strand braid knotted into every border
     claiming one continuous conversation — two surfaces,
     opposite claims. CSS masks now dissolve the braid at
     seam-0 (successor starts fresh below the border), thin
     it to 45% at seam-1, and leave seam-strong/finale full.
     Composition rules: trustd/tutor/vitae follow a seam-0
     AND end in one; mask-image is one property and the
     sibling selector outranks the foot rule, so both fades
     must live in one mask or 3 of 6 breaks re-knot.
     Failures: sibling top-fade dropped, composition dropped,
     mask leaking to seam-strong, fade geometry drift. */
  it("seam census recomputed; mask + composition selectors pinned", async () => {
    const css = read("app/experimental/experimental.css");
    const { SEAM_SHARED, SEAM_STRONG_MIN } =
      await import("../../app/experimental/data");
    const vals = [...SEAM_SHARED.values()];
    const zeros = vals.filter((v) => v === 0).length;
    const ones = vals.filter((v) => v === 1).length;
    const strong = vals.filter((v) => v >= SEAM_STRONG_MIN).length;
    const ok =
      vals.length === 11 && zeros === 6 && ones === 2 && strong === 3 &&
      css.includes(".idx-entry.seam-0 .idx-strand{") &&
      css.includes("mask-image:linear-gradient(to bottom,#000 calc(100% - 34px),transparent calc(100% - 6px))") &&
      css.includes(".idx-entry.seam-0 + .idx-entry .idx-strand{") &&
      css.includes("mask-image:linear-gradient(to bottom,transparent 6px,#000 34px)") &&
      css.includes(".idx-entry.seam-1 .idx-strand{") &&
      css.includes("rgba(0,0,0,.45) calc(100% - 6px)") &&
      /* composition: both fades in one mask */
      css.includes(".idx-entry.seam-0 + .idx-entry.seam-0 .idx-strand{") &&
      css.includes(".idx-entry.seam-0 + .idx-entry.seam-1 .idx-strand{") &&
      css.includes("transparent 6px,#000 34px,#000 calc(100% - 34px),transparent calc(100% - 6px)") &&
      /* seam-strong / finale never masked */
      !css.includes(".seam-strong .idx-strand{") ||
      !/seam-strong[^{]*\{[^}]*mask-image/.test(css);
    if (!ok)
      violation(
        `braid seam masks drifted (seams=${vals.length} zero=${zeros} one=${ones} strong=${strong})`,
        "keep seam-0 foot dissolve 34px->6px + sibling top fade 6px->34px, seam-1 45% foot, composition masks for seam-0 successors ending in seam-0/seam-1, no mask on seam-strong/finale (#236)",
        "app/experimental/experimental.css",
      );
  });
});

describe("EIGHT-POINT GRID + FOUR-SIZE UI TYPE (#237, reel 25, 2026-12-26)", () => {
  /* Reel DhbUZHMgvhZ (@zeeuiux): don't ask "make it modern" —
     8-point grid + type scale cut to four. Audit: spacing was
     240/417 values off even a 4px grid, ~30 font sizes. Tokens
     now enforce the grid/scale on UI chrome (nav/panel/Index
     column); display type (backdrop name, titles, genres) is
     hierarchy, exempt. Failures: token drift off-grid, a fifth
     UI size, core surfaces back to ad-hoc px. */
  it("tokens on-grid, exactly four UI sizes, core surfaces use them", () => {
    const css = read("app/experimental/experimental.css");
    const space = [...css.matchAll(/--space-\d+:(\d+)px/g)].map((m) => +m[1]);
    const text = [...css.matchAll(/--text-[a-z]+:(\d+)px/g)].map((m) => +m[1]);
    const ok =
      JSON.stringify(space) === JSON.stringify([4, 8, 16, 24, 32, 40, 48, 64]) &&
      space.every((v) => v % 4 === 0) &&
      JSON.stringify(text) === JSON.stringify([11, 14, 16, 21]) &&
      css.includes("font-size:var(--text-body)") &&
      css.includes(".map-nav{position:absolute;top:var(--space-3);") &&
      css.includes("padding:0 var(--space-2) 0 var(--space-4)") &&
      css.includes("bottom:var(--space-4);right:var(--space-4)") &&
      css.includes("padding:var(--space-4) var(--space-5) 0") &&
      css.includes("margin:var(--space-4) calc(-1 * var(--space-5)) 0") &&
      css.includes(".idx-wrap{max-width:1180px;margin:0 auto;padding:0 var(--space-5) var(--space-6)}") &&
      css.includes("font-size:var(--text-micro)") &&
      css.includes("font-size:var(--text-ui)");
    if (!ok)
      violation(
        `8pt grid / four-size type drifted (space=${space} text=${text})`,
        "keep --space-* = 4/8/16/24/32/40/48/64 and --text-* = 11/14/16/21 exactly, nav/panel/Index column on tokens, no fifth UI size (reel 25, #237)",
        "app/experimental/experimental.css",
      );
  });
});

describe("ZOOM KEEPS ITS POINT + NOTCH CAP (#238, wave 105, 2026-12-26)", () => {
  /* Ctrl-wheel/pinch zoomed about disc centre wherever the
     hand pointed: a city at 0.8R drifted 64.8px per x1.25
     dive (R=324) and exited the disc by zoom 1.5; one mouse
     notch (dy=100, Firefox 99, page ~800) spent e^1 of log —
     136% of the whole 0.72-1.5 range — slamming 1 -> 1.5 in
     one tick, while keyboard +/- steps x1.25 and plain-wheel
     crank already spends one key step per notch. Now both
     zoom verbs cap at ZOOM_STEP=1.25 (notch == key press)
     and zoomAnchor exact-solves yaw/pitch so the surface
     point under cursor / pinch centroid stays under it:
     drift 0.00px inner disc, limb fade w=min(1,pz/0.5)
     leaves 28.9px at (0.95,0), zoom-out anchors only the
     inner disc (fade (0.85-r)/0.2: (0.8,0) k=0.8 w=0.25
     drift 38.9 of 51.8, (0.9,0) w=0 recentres fully).
     k comes from the CLAMPED zoom at both call sites or
     zoom at its bound phantom-spins. Failures: cap dropped
     (notch slams again), dyaw sign flipped (point flees 2x),
     k unclamped, zoom-out/limb fade dropped, pinch raw
     ratio restored, axis 0/0 NaN poisoning yaw. */
  it("notch + anchor drift tables recomputed; cap/anchor wiring pinned", () => {
    const map = mapSrc();
    const clamp = (v: number, a: number, b: number) =>
      Math.min(b, Math.max(a, v));
    const ZOOM_STEP = 1.25;
    const capK = (dy: number) => Math.exp(clamp(dy * 0.01,
      -Math.log(ZOOM_STEP), Math.log(ZOOM_STEP)));
    const anchor = (px: number, py: number, k: number, pitch: number) => {
      const r2 = px * px + py * py;
      if (k === 1 || r2 >= 1) return { dyaw: 0, dpitch: 0 };
      const pz = Math.sqrt(1 - r2), r = Math.sqrt(r2);
      const w = Math.min(1, pz / 0.5) *
        (k >= 1 ? 1 : clamp((0.85 - r) / 0.2, 0, 1));
      if (!w) return { dyaw: 0, dpitch: 0 };
      const tx = px * (k - w * (k - 1)), ty = py * (k - w * (k - 1));
      let qx = tx / k, qy = ty / k;
      const qr = Math.hypot(qx, qy);
      if (qr > 0.98) { qx *= 0.98 / qr; qy *= 0.98 / qr; }
      const y = py * Math.cos(pitch) + pz * Math.sin(pitch);
      const z1 = -py * Math.sin(pitch) + pz * Math.cos(pitch);
      const Rr = Math.hypot(px, z1), phi = Math.atan2(px, z1);
      const a = Math.asin(clamp(qx / Rr, -1, 1));
      const dyaw = Rr < 1e-9 ? 0 :
        Math.abs(a - phi) < Math.abs(Math.PI - a - phi)
          ? a - phi : Math.PI - a - phi;
      const z1n = -px * Math.sin(dyaw) + z1 * Math.cos(dyaw);
      const Rr2 = Math.hypot(y, z1n), psi = Math.atan2(z1n, y);
      const b = Math.acos(clamp(qy / Rr2, -1, 1));
      const dpitch = Rr2 < 1e-9 ? 0 :
        Math.abs(b - psi - pitch) < Math.abs(-b - psi - pitch)
          ? b - psi - pitch : -b - psi - pitch;
      return { dyaw, dpitch };
    };
    /* drift of the pointed surface point, px at R=324,
       pitch 0.26 (HOME), project() yaw-then-pitch */
    const pitch = 0.26, R = 324;
    const drift = (px: number, py: number, k: number) => {
      const pz = Math.sqrt(1 - px * px - py * py);
      const v = { x: px,
        y: py * Math.cos(pitch) + pz * Math.sin(pitch),
        z: -py * Math.sin(pitch) + pz * Math.cos(pitch) };
      const { dyaw, dpitch } = anchor(px, py, k, pitch);
      const x1 = v.x * Math.cos(dyaw) + v.z * Math.sin(dyaw);
      const z1 = -v.x * Math.sin(dyaw) + v.z * Math.cos(dyaw);
      const y2 = v.y * Math.cos(pitch + dpitch) -
        z1 * Math.sin(pitch + dpitch);
      return Math.hypot(x1 * k - px, y2 * k - py) * R;
    };
    const cot = Math.cos(pitch) / Math.sin(pitch);
    const axis = anchor(0, cot / Math.sqrt(1 + cot * cot), 1.25, pitch);
    const count = (sub: string) => map.split(sub).length - 1;
    const ok =
      /* notch table: 99/100/800 capped at the key step,
         trackpad ticks under it untouched */
      capK(99) === 1.25 && capK(100) === 1.25 && capK(800) === 1.25 &&
      +capK(10).toFixed(3) === 1.105 && +capK(-100).toFixed(3) === 0.8 &&
      /* anchor table: inner disc pinned exactly */
      drift(0, 0, 1.25) <= 0.01 && drift(0.4, 0, 1.25) <= 0.01 &&
      drift(0.8, 0, 1.25) <= 0.01 && drift(0.6, 0.6, 1.25) <= 0.01 &&
      drift(0, 0.8, 1.25) <= 0.01 && drift(-0.7, 0.5, 1.05) <= 0.01 &&
      drift(0.4, 0, 0.8) <= 0.01 &&
      /* declared fades: limb partial, zoom-out partial then none */
      +drift(0.95, 0, 1.25).toFixed(1) === 28.9 &&
      +drift(0.8, 0, 0.8).toFixed(1) === 38.9 &&
      +drift(0.9, 0, 0.8).toFixed(1) === 58.3 &&
      /* fences: at-bound k, outside disc, rotation axis */
      anchor(0.5, 0.5, 1, pitch).dyaw === 0 &&
      anchor(1.1, 0, 1.25, pitch).dpitch === 0 &&
      Number.isFinite(axis.dyaw) && Number.isFinite(axis.dpitch) &&
      /* helper form + fades + axis guards */
      map.includes("const ZOOM_STEP = 1.25;") &&
      map.includes("const zoomAnchor = (px: number, py: number, k: number, pitch: number) => {") &&
      map.includes("if (k === 1 || r2 >= 1) return { dyaw: 0, dpitch: 0 };") &&
      map.includes("const w = Math.min(1, pz / 0.5) *") &&
      map.includes("(k >= 1 ? 1 : clamp((0.85 - r) / 0.2, 0, 1));") &&
      map.includes("const tx = px * (k - w * (k - 1)), ty = py * (k - w * (k - 1));") &&
      map.includes("if (qr > 0.98) { qx *= 0.98 / qr; qy *= 0.98 / qr; }") &&
      map.includes("const dyaw = Rr < 1e-9 ? 0 :") &&
      map.includes("const dpitch = Rr2 < 1e-9 ? 0 :") &&
      map.includes("return { dyaw, dpitch };") &&
      /* both call sites: capped verb, k from clamped zoom,
         pitch clamp on apply; uncapped forms gone */
      map.includes("-Math.log(ZOOM_STEP), Math.log(ZOOM_STEP))), 0.72, 1.5);") &&
      map.includes("1 / ZOOM_STEP, ZOOM_STEP), 0.72, 1.5);") &&
      count("rot.current.zoom / z0, rot.current.pitch);") === 2 &&
      count("clamp(rot.current.pitch + anch.dpitch, -1.15, 1.15)") === 2 &&
      count("rot.current.yaw += anch.dyaw;") === 2 &&
      !map.includes("Math.exp(-dy * 0.01)") &&
      !map.includes("rot.current.zoom * (d / lastPinch.current)") &&
      /* keyboard zoom centre-anchored, unchanged */
      map.includes("rot.current.zoom * 1.25, 520") &&
      map.includes("rot.current.zoom / 1.25, 520");
    if (!ok)
      violation(
        `zoom anchor/notch cap drifted (notch=${capK(100)} limb=${drift(0.8, 0, 1.25)} fade=${drift(0.95, 0, 1.25)} out=${drift(0.8, 0, 0.8)})`,
        "keep ZOOM_STEP=1.25 capping ctrl-wheel exp and pinch ratio, zoomAnchor exact solve with limb + zoom-out fades, k from clamped zoom at both call sites, pitch clamp on apply, keyboard zoom untouched (#238)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE MARGIN APPARATUS — tags take the rail (#239, wave 105, 2026-12-26)", () => {
  /* At >=1101 the tag register leaves the prose column for the
     margin rail under the skyline (apparatus under its figure,
     edges flush with the 276px ghost plate); links stay with
     the text. Plate fenced (thread+skyline ghost is taller
     than the rail budget), skills/contact render no tags.
     Screen fence keeps print/phone/no-JS byte-identical;
     forced-colors hides the ghost, so the rail restores to
     static flow. Failures: screen fence dropped (rail prints),
     :not(.plate) dropped (plate tags hit the thread ghost),
     rail width off the skyline's 276 (edges unflush), top
     without the 32px skyline half-height (tags under the
     figure), forced-colors restore dropped (tags float alone
     in a margin whose figure was removed), ad-hoc px spacing
     in the rail block (276/32 are the skyline's own box). */
  it("spread census recomputed; rail geometry + fences pinned", async () => {
    const css = read("app/experimental/experimental.css");
    const { NODES, JOIN_ORDER } =
      await import("../../app/experimental/data");
    const byId = new Map(NODES.map((n) => [n.id, n]));
    const rendered = NODES.filter(
      (n) => n.id !== "skills" && n.id !== "contact",
    );
    const spread = JOIN_ORDER.filter((id) => !byId.get(id)?.plate);
    const tagLens = spread.map(
      (id) => byId.get(id)!.tags.join(" · ").length,
    );
    const skylineW = css.match(
      /\.idx-ghost \.idx-skyline\{width:(\d+)px;height:64px\}/,
    )?.[1];
    const rail = css.match(
      /@media screen and \(min-width:1101px\)\{\s*\.idx-entry:not\(\.plate\) \.idx-tags\{([^}]*)\}/,
    )?.[1] ?? "";
    const railPx = [...rail.matchAll(/(\d+)px/g)].map((m) => +m[1]);
    const ok =
      NODES.length === 14 &&
      NODES.filter((n) => n.plate).map((n) => n.id).join() === "grokset" &&
      rendered.length === 12 &&
      spread.join() ===
        "discord,education,trustd,tutor,algoverse,retention,skillopt,ucsc-research,vitae,genplay,orchestrade" &&
      Math.max(...tagLens) === 50 &&
      /* render fence the census rests on */
      expSrc().includes('n.id !== "skills" && n.id !== "contact"') &&
      /* rail: screen-fenced, plate-fenced, flush with skyline */
      rail.includes("position:absolute") &&
      rail.includes("right:var(--space-1)") &&
      rail.includes(`width:${skylineW}px`) &&
      skylineW === "276" &&
      rail.includes("top:calc(50% + 32px + var(--space-3))") &&
      rail.includes("margin:0") &&
      rail.includes("padding-top:var(--space-2)") &&
      rail.includes("border-top:1px solid var(--line)") &&
      /* token-clean: only the skyline box (276/32) + hairline */
      railPx.every((v) => [276, 32, 1].includes(v)) &&
      /* exactly two rail selectors: the rail + its restore */
      css.split(".idx-entry:not(.plate) .idx-tags").length - 1 === 2 &&
      /* forced-colors restores static flow, margin included */
      /@media \(forced-colors:active\)\{\s*\.idx-entry:not\(\.plate\) \.idx-tags\{position:static;width:auto;\s*margin-top:20px;border-top:0;padding-top:0\}/.test(
        css,
      );
    if (!ok)
      violation(
        `margin apparatus drifted (spread=${spread.length} maxTag=${Math.max(...tagLens)} skylineW=${skylineW} railPx=${railPx})`,
        "keep the >=1101 screen-fenced rail .idx-entry:not(.plate) .idx-tags{position:absolute;right:var(--space-1);width:276px (= skyline width);top:calc(50% + 32px + var(--space-3));margin:0;padding-top:var(--space-2);border-top:1px solid var(--line)} + forced-colors static restore with margin-top:20px; plate/skills/contact stay out of the rail (#239)",
        "app/experimental/experimental.css",
      );
  });
});

describe("PANEL SLAB CASTS ITS SUN — honest glass, sun-vector cast (#241, wave 106, 2026-12-26)", () => {
  /* The panel escaped every material law: tint 0.68 (calm cap) on a
     .70 CSS face = 0.904 composite opacity vs his specced panel
     0.56, a stale .97 face rule above it, a straight-down shadow
     while reel-24's one sun casts everything else along
     SUN_SHADOW (0.588,0.810) ratio 1.38, and the 0-3-0 face rule
     beat the reduced-transparency (0-2-0) and forced-colors
     (0-1-0) fences. Now: tint 0.56 + single .45 face = 0.758,
     two-tap penumbra on the sun vector lengthening with --dive
     (landing tap keeps 24px/.28), fence re-asserts at .mapsec
     specificity. Failures: face/tint creep (composite > 0.76),
     second face rule returns, shadow x -> 0 (straight-down
     relapse), fence prefix dropped (specificity escape). */
  it("composite recomputed; single face; sun ratio; fences pinned", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const src = mapSrc();
    const faceRules = [...css.matchAll(/\.map-panel \.panel-card\[class\]\{background-color:rgba\(25,36,64,([\d.]+)\) !important\}/g)];
    const face = faceRules.length === 1 ? parseFloat(faceRules[0][1]) : NaN;
    const tint = /tint=\{(0\.\d+)\} blur=\{22\}[^>]*className="panel-card"/.test(src)
      ? parseFloat(src.match(/tint=\{(0\.\d+)\} blur=\{22\}[^>]*className="panel-card"/)![1])
      : NaN;
    const composite = 1 - (1 - tint) * (1 - face);
    const shadow = css.match(/\.map-panel \.panel-card\[class\]\{box-shadow:([^}]*)\}/)?.[1] ?? "";
    const taps = [...shadow.matchAll(/calc\(([\d.]+)px \+ ([\d.]+)px\*var\(--dive,0\)\) calc\(([\d.]+)px \+ ([\d.]+)px\*var\(--dive,0\)\)/g)]
      .map((m) => [+m[1], +m[2], +m[3], +m[4]]);
    const ratio = (t: number[], dive: number) => (t[2] + t[3] * dive) / (t[0] + t[1] * dive);
    const ok =
      face === 0.45 &&
      tint === 0.56 &&
      Math.abs(composite - 0.758) < 0.001 &&
      composite <= 0.76 &&
      !css.includes("rgba(25,36,64,.97)") &&
      !css.includes("box-shadow:0 24px 60px") &&
      taps.length === 2 &&
      taps.every((t) => Math.abs(ratio(t, 0) - 1.38) < 0.01 && Math.abs(ratio(t, 1) - 1.38) < 0.01) &&
      Math.abs(taps[0][2] + taps[0][3] - 24) < 0.01 &&
      shadow.includes("60px rgba(6,11,26,calc(.20 + .08*var(--dive,0)))") &&
      shadow.includes("inset 1px 1px 0 rgba(203,234,251,.12)") &&
      css.includes(".mapsec .map-panel .panel-card[class]{background-color:#182344 !important}") &&
      css.includes(".mapsec .map-panel .panel-card[class]{background:Canvas !important;box-shadow:none !important}");
    if (!ok)
      violation(
        `panel slab drifted (face=${face} tint=${tint} composite=${composite.toFixed(3)} taps=${JSON.stringify(taps)})`,
        "keep panel tint={0.56} + single .45 face (composite 0.758 <= 0.76), two-tap sun-vector shadow ratio 1.38 lengthening with --dive (landing 24px/.28), .mapsec fence re-asserts in reduced-transparency + forced-colors (#241)",
        "app/experimental/experimental.css",
      );
  });
});

describe("QUERY ENTROPY — uncertainty is a broad low field, certainty tall narrow (#240, wave 106, 2026-12-26)", () => {
  /* Armed/flash forced ferro target 0, so the fluid decayed
     x0.945/frame under the query fan (half-life 204ms; x0.36
     after the 300ms flash) — arcs over dead fluid in a world
     that is entirely ferrofluid — and sqrt(p/maxP) arcs hid
     absolute confidence (max arc identical at p_max .143 and
     .629). Now normalised entropy h=H(p)/ln(max(2,n)) shapes
     the magnet energy-conservingly: ratio=1.5^(1-2h),
     k=2.6*ratio (uMagK), target s0*ratio, integral str*pi/k
     held at s0*pi/2.6; flash collapses h=0 and loser arcs/dots
     fade x(1-prog). Rest k=2.6 exact (snap), dwell/stale/focus
     fenced, ord locality stays literal 2.6. Failures: exponent
     sign flip (uncertain tall), ratio dropped from target
     (integral not conserved), mag back to literal / ord onto
     uMagK, flash h from p / loser fade dropped. */
  it("entropy table recomputed; conservation + fences pinned", () => {
    const map = mapSrc();
    const fluid = fluidSrc();
    const m = map.match(
      /const QUERY_ENTROPY_F = 1\.5;[\s\S]*?function queryField[\s\S]*?\n\}/);
    let qf: ((ps: number[], flash: boolean) =>
      { h: number; k: number; ratio: number }) | null = null;
    if (m) {
      const js = m[0]
        .replace(/: number\[\]/g, "").replace(/: boolean/g, "")
        .replace(/:\s*\{ h: number; k: number; ratio: number \}/g, "");
      qf = new Function(js + "; return queryField;")() as typeof qf;
    }
    const t = (ps: number[], flash = false) => {
      const f = (qf as unknown as (ps: number[], flash: boolean) => { h: number; k: number; ratio: number })(ps, flash);
      return [f.h, f.ratio, f.k].map((v) => +v.toFixed(4)).join();
    };
    const ok =
      m !== null && qf !== null &&
      // uniform / one-hot / binary tables
      t(Array(7).fill(1 / 7)) === "1,0.6667,1.7333" &&
      t([1, 0, 0]) === "0,1.5,3.9" &&
      t([0.75, 0.25]) === "0.8113,0.7769,2.02" &&
      // flash collapses h to 0 whatever p says
      t([0.2, 0.3, 0.5], true) === "0,1.5,3.9" &&
      // integral conserved: ratio/k = 1/2.6 at every h
      [[1 / 7, 1 / 7, 1 / 7, 1 / 7, 1 / 7, 1 / 7, 1 / 7],
       [0.75, 0.25], [1, 0, 0]].every((ps) => {
        const f = (qf as unknown as (ps: number[], flash: boolean) => { h: number; k: number; ratio: number })(ps, false);
        return Math.abs(f.ratio / f.k - 1 / 2.6) < 1e-12;
      }) &&
      // shader: mag width is uMagK, ord locality literal 2.6
      fluid.includes("uniform float uMagK;") &&
      fluid.includes("float mag = uMagStr * exp(-md * md * uMagK);") &&
      fluid.includes("float ord = uOrder * exp(-md * md * 2.6);") &&
      !fluid.includes("exp(-md * md * uMagK) *") &&
      fluid.includes("magK: number;") &&
      fluid.includes('uMagK = U("uMagK");') &&
      fluid.includes("gl!.uniform1f(uMagK, f.magK);") &&
      // draw owns armed/flash: same distribution as the fan
      map.split("queryDistribution(entries, q.qx, q.qy, R, q.temp)")
        .length - 1 === 2 &&
      map.includes("const field = queryField(dist.map((d) => d.p),") &&
      map.includes("f.x = q.qx; f.y = q.qy;") &&
      map.includes(": s0 * field.ratio;") &&
      map.includes("f.target = reduced.current || selectedRef.current ? 0") &&
      map.includes("canvas.dataset.queryEntropy = field.h.toFixed(3);") &&
      map.includes("magK: ferro.current.k,") &&
      // k eases, rest snaps exact 2.6
      map.includes("if (Math.abs(f.k - 2.6) < 0.001) f.k = 2.6;") &&
      // fences: focus skipped, dwell + stale gated
      map.includes("if (focusMagRef.current && !queryLive) {") &&
      map.includes("queryLive ? 0") &&
      map.includes('query.current.phase !== "armed" &&') &&
      map.includes('query.current.phase !== "flash" &&') &&
      // flash collapse: latch + loser fade, winner untouched
      map.includes("q.flashAt = performance.now();") &&
      map.includes("const loserK = win ? 1 : 1 - queryFlashProg;") &&
      map.includes("clamp((now - q.flashAt) / QUERY_FLASH_MS, 0, 1) : 0;");
    if (!ok)
      violation(
        "query entropy field drifted (h/k/ratio, conservation, or fences)",
        "keep queryField ratio=1.5^(1-2h) k=2.6*ratio target s0*ratio (integral s0*pi/2.6), uMagK mag width with ord literal 2.6, flash h=0 + loser x(1-prog) fade, focus/dwell/stale fenced, rest k=2.6 snap (#240)",
        "app/experimental/MapPage.tsx + Ferrofluid.ts",
      );
  });
});

describe("PREFIX IS THE PRIOR — typed evidence conditions QUERY (#242, wave 107, 2026-12-26)", () => {
  /* Arming QUERY discarded the typed prefix: pool was front
     hemisphere only and setPrefixBoth("") erased the strongest
     evidence given, so a unique typed match on the far side had
     p=0 exactly and an in-pool singleton 1.5R from the aim lost
     0.019 vs 0.624 to a non-match. Keyboard q mid-prefix was a
     literal that always refused (no title contains q). Now the
     prefix latches as the prior at arm: ids join the pool, each
     prior base gains QUERY_K_DIST (one radius of aim, outside
     the [-0.9,1.2] clamp), far-side entries land on the limb
     bead, q arms QUERY, cancel hands the prefix back. Empty
     prefix is byte-identical. Failures: bonus sign/scale drift,
     pool union dropped (far match p=0 again), q literal again,
     bonus inside the clamp, restore dropped. */
  it("prior table recomputed; latch/union/bonus/q/restore pinned", async () => {
    const { NODES, prefixMatches, prefixNorm } =
      await import("../../app/experimental/data");
    const map = mapSrc();
    const kDist = parseFloat(
      map.match(/const QUERY_K_DIST = ([\d.]+), QUERY_TEMP = ([\d.]+);/)?.[1] ?? "NaN");
    const temp = parseFloat(
      map.match(/const QUERY_K_DIST = ([\d.]+), QUERY_TEMP = ([\d.]+);/)?.[2] ?? "NaN");
    const dist = (bases: number[], ds: number[]) => {
      const logits = bases.map((b, i) => (b - kDist * ds[i]) / temp);
      const peak = Math.max(...logits);
      const exps = logits.map((l) => Math.exp(l - peak));
      const total = exps.reduce((a, b) => a + b, 0);
      return exps.map((e) => e / total);
    };
    const ent = (ps: number[]) =>
      -ps.reduce((a, p) => a + (p > 0 ? p * Math.log(p) : 0), 0) /
      Math.log(Math.max(2, ps.length));
    const r4 = (v: number) => +v.toFixed(4);
    const none = dist(Array(7).fill(0), Array(7).fill(0.5));
    const single = dist([kDist, 0, 0, 0, 0, 0, 0], Array(7).fill(0.5));
    const pair = dist([kDist, kDist, 0, 0, 0, 0, 0], Array(7).fill(0.5));
    const farPrior = dist([kDist, 0], [1.5, 0.2]);
    const farNone = dist([0, 0], [1.5, 0.2]);
    const latchAt = map.indexOf("q.prior = prefixRef.current");
    const clearAt = map.indexOf('setPrefixBoth("");', latchAt);
    const ok =
      kDist === 2.3 && temp === 0.85 &&
      /* pool-7 at d=0.5: uniform / singleton / pair + entropy */
      none.every((p) => r4(p) === 0.1429) && r4(ent(none)) === 1 &&
      r4(single[0]) === 0.7138 && r4(single[1]) === 0.0477 &&
      r4(ent(single)) === 0.5711 &&
      r4(pair[0]) === 0.4284 && r4(pair[2]) === 0.0286 &&
      r4(ent(pair)) === 0.6346 &&
      /* aim can still override: far match vs near non-match */
      r4(farPrior[0]) === 0.3075 && r4(farPrior[1]) === 0.6925 &&
      r4(farNone[0]) === 0.0288 &&
      /* equal-aim odds are e^(K/T) = x15.0, one radius of aim */
      Math.abs(Math.exp(kDist / temp) - 14.9675) < 0.001 &&
      /* q can never extend a prefix: no title contains it */
      NODES.every((n) => !/q/i.test(n.title)) &&
      NODES.every((n) => {
        const t = prefixNorm(n.title);
        return [1, 2, 3].every(
          (k) => prefixMatches(t.slice(0, k) + "q").length === 0);
      }) &&
      /* latch precedes the clear; union dedupes into the pool */
      latchAt > 0 && clearAt > latchAt &&
      map.includes("ids: prefixMatches(prefixRef.current) }") &&
      map.includes("if (!pool.includes(id)) pool.push(id);") &&
      /* one helper, bonus outside the clamp, limb endpoint */
      map.split("q.pool, q.prior, learn.current, cx, cy, R, project)")
        .length - 1 === 2 &&
      map.includes("(priorIds?.has(id) ? QUERY_K_DIST : 0)") &&
      map.includes("const base = queryBase(learn, id) +") &&
      map.includes("cx + ux * R * 0.995, y: cy + uy * R * 0.995") &&
      map.includes("if (pr.z > 0.05)") &&
      /* q arms, b/p literal; cancel restores, completion nulls */
      map.includes("? !/^[q]$/i.test(e.key)") &&
      map.includes(": !/^[qbp]$/i.test(e.key)") &&
      map.includes("if (query.current.prior && !selectedRef.current &&") &&
      map.includes("setPrefixBoth(query.current.prior.prefix);") &&
      map.split("prior: null").length - 1 === 3 &&
      map.split("query.current.prior = null;").length - 1 === 2;
    if (!ok)
      violation(
        `prefix prior drifted (kDist=${kDist} single=${single[0]?.toFixed(4)} pair=${pair[0]?.toFixed(4)} far=${farPrior[0]?.toFixed(4)})`,
        "keep the prefix latched as prior at arm (before setPrefixBoth(\"\")), pool = front hemisphere union prior ids, prior base += QUERY_K_DIST outside the clamp via queryPoolEntries at both draw and commit, far-side limb bead 0.995, q always the QUERY verb with b/p literal, cancel restores the prefix (#242)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE MAGNET IS WHERE THE HAND IS — anchors warp with the surface (#243, wave 107, 2026-12-26)", () => {
  /* main() warped the sample point (drag stretch + angular
     wobble) but height() measured magnet/pay anchors unwarped,
     so the field peak sat where warp(screen)=uMag — displaced
     from the hand by the inverse warp: wobble alone ~20px at
     r=0.8/R=340, drag stretch sl=0.5 ~58px. That contradicted
     the centred-city magnet (gradient-zero at the city), the
     wave-106 entropy swell centre, the pay splash rim point
     and dwell ord locality, all of which assume centre=hand.
     Now warp() is extracted verbatim and gMag/gPay ride it;
     poles stay unwarped (breathing cradle). Rest identical:
     uMagStr=0/uPay.z=0 multiply every anchor term to +0.0, and
     the atan origin guard keeps warp(0,0)=(0,0) defined.
     Failures: anchor left unwarped, lean reverted, pay left
     behind, guard dropped (NaN at rest on some drivers). */
  it("warp offset recomputed; warped anchors pinned, unwarped absent", () => {
    const fluid = fluidSrc();
    /* pre-fix peak displacement: solve rs*(1-wob*ss(.4,1,rs))=r */
    const ss = (x: number) => {
      const t = Math.min(1, Math.max(0, (x - 0.4) / 0.6));
      return t * t * (3 - 2 * t);
    };
    const offsetPx = (r: number, wob: number) => {
      let lo = 0, hi = 2;
      for (let i = 0; i < 60; i++) {
        const mid = (lo + hi) / 2;
        if (mid * (1 - wob * ss(mid)) < r) lo = mid; else hi = mid;
      }
      return (lo - r) * 340;
    };
    const ok =
      /* the flaw was real: double-digit px off-hand near rim */
      offsetPx(0.6, 0.08) > 4 && offsetPx(0.8, 0.08) > 15 &&
      offsetPx(0.92, 0.1) > 30 &&
      /* warp extracted verbatim, anchors + sample ride it */
      fluid.includes("vec2 warp(vec2 p, float t){") &&
      fluid.includes("vec2 gMag;") && fluid.includes("vec4 gPay;") /* #262 supersedes */ &&
      fluid.includes("gMag = warp(uMag, t);") &&
      fluid.includes("gPay = vec4(warp(uPay.xy, t), uPay.z, uPay.w);") /* #262 supersedes */ &&
      fluid.includes("px = warp(px, t);") &&
      fluid.includes("float md = length(p - gMag);") &&
      fluid.includes("vec2 q = p + uShift - (gMag - p) * mag * 0.22;") &&
      fluid.includes("float pd = length(p - gPay.xy);") &&
      fluid.includes("float pay = gPay.z / (1.0 + pa) * exp(-pd * pd * 4.2 / (1.0 + pa));") /* #262 supersedes: diffusion */ &&
      /* no unwarped anchor survives in height() */
      !fluid.includes("length(p - uMag)") &&
      !fluid.includes("(uMag - p)") &&
      !fluid.includes("length(p - uPay.xy)") &&
      !fluid.includes("float pay = uPay.z") &&
      /* origin guard: warp(0,0) defined, rest frame identical */
      fluid.includes("(p.x == 0.0 && p.y == 0.0) ? 0.0 : atan(p.y, p.x)") &&
      /* wobble/stretch constants unchanged by the extraction */
      fluid.includes("float aw = 1.0 - sl * 0.35;") && fluid.includes("float pw = 1.0 + sl * 0.18;") /* #251 supersedes: authored coefficients factored, Jacobian normalized */ &&
      fluid.includes("float wob = 0.045 * sin(ang * 3.0 + t * 0.35)");
    if (!ok)
      violation(
        `magnet warp drifted (offset0.8=${offsetPx(0.8, 0.08).toFixed(1)}px)`,
        "keep warp() extracted verbatim in Ferrofluid.ts with gMag=warp(uMag,t), gPay=vec4(warp(uPay.xy,t),uPay.z,uPay.w) /* #262 supersedes */, px=warp(px,t) before the height taps; md/lean/pd/pay read gMag/gPay only, no unwarped uMag/uPay anchor in height(), atan origin guard kept (#243)",
        "app/experimental/Ferrofluid.ts",
      );
  });
});

describe("EVIDENCE IS INK — see-also ink grades the shared count (#244, wave 108, 2026-12-26)", () => {
  /* SEE_ALSO discarded the shared counts that ordered it, so a
     shared-8 neighbour printed in the same ink as a shared-3
     while the globe graded the same quantity three ways. Worse,
     the plate entry's see-also line had no plate override:
     label --dim 2.03:1 and refs --muted 2.62:1 on the #2160b0
     top stop, the worst small text on the page (departure line
     latent same bug). Now --ev-t ramps ink muted->ink and
     weight 400->700 (weight survives forced-colors), plate
     anchors ride --ev-a .88->1 ice, label/departure .96.
     Failures: ramp inverted, alpha floor lowered under AA,
     plate override dropped, weight channel dropped, count
     printed as a numeral. */
  it("arc census + contrast recomputed; ramp/plate/print pins", async () => {
    const { EVIDENCE_ARCS, EVIDENCE_MAX_SHARED, SHARED_OF, SEE_ALSO, evidenceT } =
      await import("../../app/experimental/data");
    const tsx = expSrc();
    const css = stripComments(read("app/experimental/experimental.css"));
    const dist: Record<number, number> = {};
    for (const v of SHARED_OF.values()) dist[v] = (dist[v] ?? 0) + 1;
    const lum = (rgb: number[]) => {
      const f = (c: number) => {
        c /= 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
    };
    const ratio = (a: number[], b: number[]) => {
      const [hi, lo] = [Math.max(lum(a), lum(b)), Math.min(lum(a), lum(b))];
      return (hi + 0.05) / (lo + 0.05);
    };
    const plate = [0x21, 0x60, 0xb0], ice = [238, 248, 255];
    const midnight = [0x10, 0x15, 0x2b], muted = [0x9a, 0xa7, 0xcf], ink = ice;
    const onPlate = (alpha: number) =>
      ratio(ice.map((c, i) => c * alpha + plate[i] * (1 - alpha)), plate);
    const ramp = (shared: number) =>
      ratio(ink.map((c, i) => c * evidenceT(shared) + muted[i] * (1 - evidenceT(shared))), midnight);
    const ok =
      EVIDENCE_ARCS.length === 8 && EVIDENCE_MAX_SHARED === 8 &&
      SHARED_OF.size === 16 &&
      JSON.stringify(dist) === JSON.stringify({ 3: 4, 4: 4, 5: 2, 6: 2, 8: 4 }) &&
      EVIDENCE_ARCS.every((a) =>
        SHARED_OF.get(`${a.a}|${a.b}`) === a.shared &&
        SHARED_OF.get(`${a.b}|${a.a}`) === a.shared) &&
      [...SEE_ALSO.entries()].every(([id, refs]) =>
        refs.every((r) => SHARED_OF.has(`${id}|${r}`))) &&
      evidenceT(3) === 0 && evidenceT(8) === 1 &&
      [3, 4, 5, 6, 8].every((s, i, arr) =>
        i === 0 || evidenceT(s) > evidenceT(arr[i - 1])) &&
      /* the bug was real, the fix clears AA with margin */
      ratio([0x84, 0x92, 0xbd], plate) < 2.1 &&
      ratio(muted, plate) < 2.7 &&
      onPlate(0.88) >= 4.8 && onPlate(0.904) >= 5.0 &&
      onPlate(0.96) >= 5.4 && onPlate(1) >= 5.7 &&
      ramp(3) >= 7.5 && ramp(8) >= 16.7 &&
      [4, 5, 6, 8].every((s, i, arr) => ramp(s) > ramp(i === 0 ? 3 : arr[i - 1])) &&
      /* wiring: custom props only, no numeral, both channels */
      tsx.includes("const t = evidenceT(SHARED_OF.get(`${n.id}|${m.id}`)!);") &&
      tsx.includes('"--ev-t": t, "--ev-a": 0.88 + 0.12 * t') &&
      css.includes("color:color-mix(in srgb,var(--ink) calc(var(--ev-t)*100%),var(--muted))") &&
      css.includes("font-weight:calc(400 + 300*var(--ev-t))") &&
      css.includes(".idx-entry.plate .idx-seealso,.idx-entry.plate .idx-departure{color:rgba(238,248,255,.96)}") &&
      css.includes(".idx-entry.plate .idx-seealso a{color:rgba(238,248,255,var(--ev-a))}") &&
      css.includes(".idx-entry.plate .idx-departure a{color:rgba(238,248,255,.96)}") &&
      css.includes(".idx-seealso a{color:color-mix(in srgb,var(--ink) calc(var(--ev-t)*100%),var(--muted)) !important}") &&
      css.includes(".idx-seealso a,.idx-entry.plate .idx-seealso a{color:LinkText}");
    if (!ok)
      violation(
        `evidence ink drifted (arcs=${EVIDENCE_ARCS.length} sharedOf=${SHARED_OF.size} plateFloor=${onPlate(0.88).toFixed(2)} ramp3=${ramp(3).toFixed(2)})`,
        "keep SHARED_OF/evidenceT derived from EVIDENCE_ARCS in data.ts, --ev-t/--ev-a (0.88+0.12t) on the see-also anchor in Experimental.tsx, color-mix ink ramp + weight 400+300t, plate label/departure .96 ice and anchor var(--ev-a), print !important mix, forced-colors LinkText (#244)",
        "app/experimental/data.ts + Experimental.tsx + experimental.css",
      );
  });
});

describe("MENISCUS — the fluid climbs each plaza (#245, wave 108, 2026-12-26)", () => {
  /* Pole cradles suppressed spikes and lifted the dome, but
     the contact line had no surface tension: lift fell off as
     a plain Gaussian, plaza laid on glass. men = u*exp(1-u),
     u = k*d^2, rings at d = sigma (the cradle's own width,
     no new parameter): crest lift 0.09/e + 0.045 = 0.078 of
     amp at u=1, below the centre's 0.090 — a raised rim that
     never craters (coefficient 0.09 would total 0.123).
     max not sum, like pole. Failures: coefficient up to a
     crater wall, ring peak moved to centre, rings stacking,
     meniscus taxing spikes instead of lifting the surface. */
  it("profile/sigma recomputed; ring form pinned, crater excluded", () => {
    const fluid = fluidSrc();
    const lift = (u: number, c = 0.045) => 0.09 * Math.exp(-u) + c * u * Math.exp(1 - u);
    const sigma = (m: number) => 1 / Math.sqrt(58 - 32 * m);
    const ok =
      Math.abs(lift(0) - 0.09) < 1e-9 &&
      Math.abs(lift(0.25) - 0.0939) < 0.0005 &&
      Math.abs(lift(1) - 0.0781) < 0.0005 && lift(1) < lift(0) &&
      Math.abs(lift(2) - 0.0453) < 0.0005 &&
      Math.abs(lift(4) - 0.0106) < 0.0005 &&
      /* the mutation bound: 0.09 craters, 0.045 does not */
      lift(1, 0.09) > lift(0) &&
      Math.abs(sigma(0.3125) - 0.144) < 0.001 &&
      Math.abs(sigma(0.6) - 0.161) < 0.001 &&
      Math.abs(sigma(1) - 0.196) < 0.001 &&
      fluid.includes("float men = 0.0;") &&
      fluid.includes("float u = dot(pd, pd) * uPoles[i].w;") &&
      fluid.includes("pole = max(pole, uPoles[i].z * exp(-u));") &&
      fluid.includes("men  = max(men,  uPoles[i].z * u * exp(1.0 - u));") &&
      fluid.includes("float h = dome + pole * 0.09 + men * 0.045 +") &&
      !fluid.includes("men +=") &&
      !fluid.includes("uniform float uMen") &&
      fluid.includes("(1.0 - 0.62 * pole)");
    if (!ok)
      violation(
        `meniscus drifted (crest=${lift(1).toFixed(4)} centre=${lift(0).toFixed(4)})`,
        "keep men = max over poles of amp*u*exp(1.0-u) with u = dot(pd,pd)*uPoles[i].w in Ferrofluid.ts height(), added to h as men * 0.045 beside pole * 0.09, max not sum, no new uniform, pole tax (1.0 - 0.62 * pole) unchanged (#245)",
        "app/experimental/Ferrofluid.ts",
      );
  });
});


describe("HUH? IS A KEY (#246, wave 109, 2026-12-26)", () => {
  /* Repair had exactly one call site — pill re-click — but
     opening traps Tab in the panel and the phone sheet covers
     the pill, so keyboard/phone readers could do everything
     except repair the turn on screen; SR heard nothing at
     stage 1 (both ? glyphs aria-hidden). ? key + phone title
     tap funnel into advanceRepair, clipped live span speaks
     the stages via the aside's aria-live (no nested role).
     Failures: ? stolen by prefix, key repeat machine-guns
     stages, pin/compare fences dropped, tap eats dismiss,
     nested live region double-announces, rest DOM grows. */
  it("three call sites, fences, spoken stages pinned", () => {
    const map = mapSrc();
    const css = stripComments(read("app/experimental/experimental.css"));
    const calls = map.split("advanceRepair(").length - 1;
    /* stage machine replay: null -> 1 -> 2 -> 3 -> 0 -> 1 */
    const step = (r: number | null) =>
      r === null || r === 0 ? 1 : r === 1 ? 2 : r === 2 ? 3 : 0;
    const seq: number[] = []; let cur: number | null = null;
    for (let i = 0; i < 5; i++) { cur = step(cur); seq.push(cur); }
    const ok =
      calls === 3 && seq.join(",") === "1,2,3,0,1" &&
      map.includes('else if (e.key === "?" && !e.repeat && selectedRef.current &&') &&
      map.includes("!pinnedRef.current && !compareRef.current && !menuOpenRef.current) {") &&
      map.indexOf('e.key === "?"') < map.indexOf("else if ((prefixRef.current") &&
      map.includes('title: !!t.closest(".map-panel h2"), t0: performance.now(),') &&
      map.includes("if (s.title && Math.abs(s.dy - s.baseRaw) <= 6 && dt < BACK_TAP_MS &&") &&
      map.includes("const advanceRepair = useCallback((id: string) => {") &&
      map.includes('aria-keyshortcuts={selected === n.id ? "?" : undefined}') &&
      map.includes('<span className="repair-live">{repairLive}</span>') &&
      !map.includes('<span className="repair-live" role=') &&
      map.includes("repairStage === 1 ? `${sel.title}?`") &&
      map.includes("repairCur === repairEd.plain ? repairEd.from : repairEd.plain") &&
      map.includes("repair?.id === sel.id ? sel.title : \"\"") &&
      map.includes("repair.stage > 0 &&") &&
      css.includes(".map-panel .repair-live{position:absolute;width:1px;height:1px;overflow:hidden;") &&
      css.includes(".repair-q,.map-panel .repair-src,.map-panel .repair-cand{color:Highlight}");
    if (!ok)
      violation(
        `repair unreachable again (calls=${calls} seq=${seq.join(",")})`,
        "keep ? key branch before prefix with !repeat + selected/pinned/compare/menu fences, phone title tap <=6px/BACK_TAP_MS in onSheetUp, advanceRepair useCallback with exactly 3 call sites, clipped .repair-live spoken stages with NO nested role, aria-keyshortcuts on selected pill only, forced-colors Highlight (#246)",
        "app/experimental/MapPage.tsx + experimental.css",
      );
  });
});

describe("FLUID TURNS WITH THE WORLD (#247, wave 109, 2026-12-26)", () => {
  /* Pattern is a function of q = p + uShift, so spike feature
     velocity is -d(shift)/d(angle); project() cities move +z
     per yaw rad, -z per pitch rad. Yaw shift INCREASED with
     yaw: spikes counter-rotated (-0.55 vs +z, 52.7px shear per
     0.1 rad at R340) while the header claimed the fluid turns
     with the world. 2/3 = E[z] over the disc minimises RMS
     slip; HOME anchor keeps rest shift (0.407, 0.117) exact.
     Failures: sign flipped back, 0.55 kept, anchor dropped
     (rest frame moves), pitch sign "fixed" into disagreement. */
  it("E[z]/RMS slip recomputed; HOME-anchored shift pinned", () => {
    const map = mapSrc();
    /* numeric disc integrals: E[z], E[z^2], z=sqrt(1-r^2) */
    let ez = 0, ez2 = 0; const N = 20000;
    for (let i = 0; i < N; i++) {
      const r = (i + 0.5) / N, z = Math.sqrt(1 - r * r);
      ez += z * 2 * r / N; ez2 += z * z * 2 * r / N;
    }
    const rms = (k: number) => Math.sqrt(ez2 - 2 * k * ez + k * k);
    const ok =
      Math.abs(ez - 2 / 3) < 0.001 && Math.abs(ez2 - 0.5) < 0.001 &&
      /* old yaw velocity -0.55 vs new +2/3; pitch -0.45 vs -2/3 */
      Math.abs(rms(-0.55) - 1.239) < 0.002 &&
      Math.abs(rms(2 / 3) - 0.236) < 0.002 &&
      Math.abs(rms(0.45) - 0.320) < 0.002 && /* pitch slip is z-0.45: signs already agreed */
      rms(2 / 3) < rms(0.55) && rms(2 / 3) < rms(-2 / 3) &&
      /* rest identity: HOME shift is the pre-fix floats */
      Math.abs(0.74 * 0.55 - 0.407) < 1e-9 &&
      Math.abs(0.26 * 0.45 - 0.117) < 1e-9 &&
      map.includes("shiftX: HOME.yaw * 0.55 - (2 / 3) * (rot.current.yaw - HOME.yaw),") &&
      map.includes("shiftY: HOME.pitch * 0.45 + (2 / 3) * (rot.current.pitch - HOME.pitch),") &&
      !map.includes("shiftX: rot.current.yaw * 0.55") &&
      !map.includes("shiftY: rot.current.pitch * 0.45");
    if (!ok)
      violation(
        `fluid counter-rotates again (Ez=${ez.toFixed(4)} rmsOld=${rms(-0.55).toFixed(3)} rmsNew=${rms(2 / 3).toFixed(3)})`,
        "keep shiftX HOME-anchored decreasing in yaw and shiftY increasing in pitch, coefficient 2/3 = E[z] over the disc, in MapPage.tsx fluid render call; feature velocity is -d(shift)/d(angle) (#247)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("MASS IS INK PRINTED (#248, wave 110, 2026-12-27)", () => {
  /* Pill/ghost carried mass ink (w87) but panel h2 + Index h3
     printed flat 800: morph re-inked at landing mean +181,
     13/14 entries, contact +275. One definition in data.ts
     (server Index cannot import client MapPage); every title
     surface prints --ink-w. Failures: flat 800 restored,
     compressed second ramp, duplicate CITY_MASS, compare h2
     or Index article var dropped, fallback drift. */
  it("14-weight table exact; one definition; all headings print it", async () => {
    const map = mapSrc();
    const exp = expSrc();
    const data = stripComments(read("app/experimental/data.ts"));
    const css = stripComments(read("app/experimental/experimental.css"));
    const { NODES, CITY_MASS, inkW } = await import("../../app/experimental/data");
    const expectW: Record<string, number> = {
      grokset: 800, skillopt: 788, orchestrade: 700, skills: 650,
      education: 600, genplay: 600, "ucsc-research": 600, algoverse: 600,
      trustd: 575, vitae: 575, tutor: 550, retention: 550, discord: 550,
      contact: 525,
    };
    const tableOk = NODES.length === 14 && NODES.every((n) => inkW(n.id) === expectW[n.id]);
    const meanJump = NODES.reduce((a, n) => a + (800 - inkW(n.id)), 0) / NODES.length;
    const defs = (data + map + exp).split("const CITY_MASS").length - 1;
    const ok =
      tableOk && Math.abs(meanJump - 181.2) < 0.1 &&
      CITY_MASS.grokset === 1 && defs === 1 &&
      data.includes("export const CITY_MASS") &&
      !map.includes("const CITY_MASS") && !map.includes("const inkW") &&
      (map.split('"--ink-w": inkW(sel.id)').length - 1) === 2 &&
      map.includes('"--ink-w": inkW(compareId)') &&
      /* wave 122 supersede (#272): article style also carries
         the strong-only --seam-t spread beside --ink-w */
      exp.includes('style={{ "--ink-w": inkW(n.id),') &&
      css.includes(".map-panel h2{font-size:35px;font-weight:var(--ink-w,800);") &&
      css.includes(".idx-entry h3{font-size:clamp(26px,3.4vw,38px);font-weight:var(--ink-w,800);") &&
      !css.includes(".map-panel h2{font-size:35px;font-weight:800") &&
      !css.includes("font-weight:800;letter-spacing:-.015em;line-height:1.1");
    if (!ok)
      violation(
        `headings re-ink again (tableOk=${tableOk} meanJump=${meanJump.toFixed(1)} defs=${defs})`,
        "keep CITY_MASS/inkW defined once in data.ts, --ink-w on panel h2 + both compare h2s + Index article, .map-panel h2/.idx-entry h3 font-weight var(--ink-w,800) (#248)",
        "app/experimental/data.ts + MapPage.tsx + Experimental.tsx + experimental.css",
      );
  });
});

describe("ONE FIELD, ONE COUNT (#249, wave 110, 2026-12-27)", () => {
  /* mag/pay entered both spikeAmp and zone, so height ~
     spikeAmp*zone carried quadratic excess 0.55m^2+0.737mp+
     0.231p^2: query entropy deposited +20.8% more at certainty
     than uniform (w106 claimed conserved), exchange pay rose
     per joule (w104), dwell +35% read x1.533. Folding the
     field by zone0/zone: spikeAmp*zone = baseAmp*zone +
     spikeField*zone0 exactly, linear in each field, rest exact.
     Failures: /zone dropped, zone0->zone numerator, coefficient
     bump to compensate, zone0 absorbing a field. */
  it("linearity/identity recomputed; folded form pinned", () => {
    const fluid = fluidSrc();
    const a = 0.42, Z = 0.8193;
    const prod = (m: number, p: number) => {
      const zone = Z + 1.1 * m + 0.55 * p;
      const amp = a + (0.5 * m + 0.42 * p) * Z / zone;
      return amp * zone;
    };
    const d = (m: number, p: number) => prod(m, p) - a * Z;
    const ok =
      Math.abs(d(0, 0)) < 1e-12 &&
      Math.abs(d(0.5, 0) - 0.4358) < 0.001 &&
      Math.abs(d(1, 0) - 0.8717) < 0.001 &&
      Math.abs(d(1.35, 0) / d(1, 0) - 1.35) < 1e-9 &&
      /* no cross term: joint = sum of singles */
      Math.abs(d(1, 1) - d(1, 0) - d(0, 1)) < 1e-9 &&
      Math.abs(d(0, 1) - 0.5751) < 0.001 &&
      fluid.includes("float spikeField = 0.5 * mag + 0.42 * pay;") &&
      fluid.includes("float zone = zone0 + mag * 1.1 + pay * 0.55;") &&
      fluid.includes("float spikeAmp = baseAmp + spikeField * zone0 / zone;") &&
      fluid.includes("float baseAmp = (mix(0.30, 0.42, uVisc) + 0.05 * sin(t * 0.5)) * (1.0 - 0.62 * pole);") &&
      !fluid.includes("spikeAmp += 0.42 * pay") &&
      !fluid.includes("+ 0.5 * mag;");
    if (!ok)
      violation(
        `fields counted twice again (d1=${d(1, 0).toFixed(4)} dwell=${(d(1.35, 0) / d(1, 0)).toFixed(3)} cross=${(d(1, 1) - d(1, 0) - d(0, 1)).toFixed(4)})`,
        "keep spikeField folded by zone0/zone in Ferrofluid.ts height() so spikeAmp*zone is linear in mag and pay, rest exact, no compensating coefficient (#249)",
        "app/experimental/Ferrofluid.ts",
      );
  });
});

describe("NAME THE SECOND TURN (#250, wave 111, 2026-12-27)", () => {
  /* Pinning opens the panel and its Tab trap confines keyboard
     focus to panel controls, so the only compare targets were
     the footer chips = predictTargets top-2+epsilon: keyboard
     reached <=3 of 13 second turns (2 for contact) vs pointer
     13, arrows destroyed the pin via select(), prefix typing
     was fenced off, and the 6s expiry was silent with no
     keystroke re-arming it. While pinned, typing now names the
     answering entry with the hero prefix machinery, Enter
     completes to the front-most non-pinned match, every
     keystroke re-arms. Failures: self-compare reachable,
     re-arm dropped, stale prefix after expiry, typing into a
     settled compare, bead countdown not restarted. */
  it("13/13 name-reachable recomputed; fence/exclusion/re-arm pinned", async () => {
    const map = mapSrc();
    const { NODES, prefixMatches, prefixNorm } =
      await import("../../app/experimental/data");
    let pairs = 0, reachable = 0;
    for (const pinned of NODES) for (const target of NODES) {
      if (pinned.id === target.id) continue;
      pairs++;
      const t = prefixNorm(target.title);
      for (let L = 1; L <= 3 && L <= t.length; L++) {
        const ids = prefixMatches(t.slice(0, L))
          .filter((id) => id !== pinned.id);
        if (ids.length === 1 && ids[0] === target.id) { reachable++; break; }
      }
    }
    const branch = map.slice(
      map.indexOf("else if (pinnedRef.current && !compareRef.current"),
      map.indexOf("else if ((prefixRef.current"),
    );
    const ok =
      pairs === 182 && reachable === 182 &&
      branch.length > 0 &&
      branch.includes("!menuOpenRef.current") &&
      branch.includes('query.current.phase === "idle"') &&
      branch.includes(".filter((id) => id !== pinned)") &&
      branch.includes(".some((id) => id !== pinned)") &&
      branch.includes("completeCompare(front)") &&
      branch.includes("setPrefixBoth(cand)") &&
      !branch.includes("select(") &&
      /* accept + refuse + Enter-refuse + Backspace re-arm:
         Backspace, Enter-refuse, shared accept/refuse = 3 */
      branch.split("armPinExpiry(pinned);").length - 1 === 3 &&
      /* empty-prefix p keeps the unpin verb */
      branch.includes("!/^[p]$/i.test(e.key)") &&
      /* pinned first turn stays in the prefix keep-set */
      map.includes("[...prefixIds, pinnedRef.current]") &&
      /* bead countdown restarts with the timer */
      map.includes("setPinEpoch((n) => n + 1)") &&
      map.includes("key={pinEpoch}") &&
      /* prefix cleared on every pin exit (10 clear sites) */
      map.split('setPrefixBoth("")').length - 1 === 10;
    if (!ok)
      violation(
        `second turn unnameable again (reachable=${reachable}/${pairs} branch=${branch.length} rearm=${branch.split("armPinExpiry(pinned);").length - 1})`,
        "keep the pinned naming branch before CONDITION ON A PREFIX in MapPage.tsx: fence pinned && !compare && !menu && query idle, Enter filters id !== pinned and completeCompare(front) never select(), every keystroke armPinExpiry(pinned), empty-prefix p unpins, prefix cleared on pin exits, bead keyed by pinEpoch (#250)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("INCOMPRESSIBLE DRAG STRETCH (#251, wave 111, 2026-12-27)", () => {
  /* warp() factors (1-0.35sl)/(1+0.18sl) have det J =
     1-0.17sl-0.063sl^2 < 1, so screen area 1/detJ grew with
     every drag (+2.6% brisk sl=0.14, +6.2% max yaw flick
     sl=0.308, +8.9% diagonal sl=0.416) and height unscaled
     meant volume grew identically — the world inflated under
     the hand and deflated as inertia decayed. Scaling both
     factors by inversesqrt(aw*pw) makes area/volume exactly
     conserved, authored coefficients + anisotropy ratio kept,
     rest byte-identical. Failures: n dropped from one term,
     inversesqrt(aw) overcorrection, symmetric coefficients. */
  it("area exactly 1 recomputed; normalized warp pinned", () => {
    const fluid = fluidSrc();
    const axes = (sl: number) => {
      const aw = 1 - 0.35 * sl, pw = 1 + 0.18 * sl;
      const n = 1 / Math.sqrt(aw * pw);
      return { a: 1 / (aw * n), b: 1 / (pw * n) };
    };
    const table = [0.05, 0.14, 0.308, 0.416].map(axes);
    const ok =
      table.every(({ a, b }) => Math.abs(a * b - 1) < 1e-12) &&
      Math.abs(table[2].a - 1.0876) < 0.001 &&
      Math.abs(table[2].b - 0.9194) < 0.001 &&
      /* anisotropy ratio is the authored one, unchanged */
      Math.abs(table[2].a / table[2].b - (1 + 0.18 * 0.308) / (1 - 0.35 * 0.308)) < 1e-12 &&
      fluid.includes("float aw = 1.0 - sl * 0.35;") &&
      fluid.includes("float pw = 1.0 + sl * 0.18;") &&
      fluid.includes("float n = inversesqrt(aw * pw);") &&
      fluid.includes("p = sd * along * aw * n + perp * pw * n;") &&
      !fluid.includes("p = sd * along * (1.0 - sl * 0.35)") &&
      fluid.includes("if (sl > 0.001){");
    if (!ok)
      violation(
        `drag creates fluid again (area@0.308=${(table[2].a * table[2].b).toFixed(4)} a=${table[2].a.toFixed(4)} b=${table[2].b.toFixed(4)})`,
        "keep warp() in Ferrofluid.ts factoring aw=1-0.35sl, pw=1+0.18sl, n=inversesqrt(aw*pw), p = sd*along*aw*n + perp*pw*n inside the sl>0.001 gate so det J = 1 and rest is byte-identical (#251)",
        "app/experimental/Ferrofluid.ts",
      );
  });
});

describe("BRAID WIDTH IS JOIN DEPTH (#252, wave 112, 2026-12-27)", () => {
  /* The braid was one constant path (amp 7, width 10.5px) on all
     14 entries: discord (depth 0, first voice) braided as wide as
     vitae (depth 7), finale wore the loudest width with no join
     claim, depth printed nowhere in the Index. amp(d)=1.6+5.4d/7,
     max = old constant (only narrows), finale null = parallel.
     Failures: constant amp, slope flip, finale ?? MAX, /8
     normaliser, MIN widened until strands merge. */
  it("amp table recomputes from spans; finale parallel; calm max", async () => {
    const { NODES, JOIN_DEPTH, LANE_EXCLUDED, braidAmpOf, BRAID_AMP_MIN, BRAID_AMP_MAX, JOIN_DEPTH_MAX } =
      await import("../../app/experimental/data");
    const exp = expSrc();
    const real = NODES.filter((n) => !LANE_EXCLUDED.has(n.id));
    const depthOf = (id: string) => {
      const n = NODES.find((m) => m.id === id)!;
      return real.filter((m) => m.id !== id && m.span[0] < n.span[0] && n.span[0] < m.span[1]).length;
    };
    const width: Record<number, number> = { 0: 2.40, 1: 3.56, 2: 4.71, 5: 8.19, 6: 9.34, 7: 10.50 };
    const ok =
      JOIN_DEPTH_MAX === 7 && BRAID_AMP_MAX === 7 && BRAID_AMP_MIN === 1.6 &&
      [...JOIN_DEPTH].every(([id, d]) =>
        d === depthOf(id) &&
        Math.abs(1.5 * (braidAmpOf(id) ?? -1) - width[d]) < 0.01) &&
      braidAmpOf("skills") === null && braidAmpOf("contact") === null &&
      braidAmpOf("vitae") === 7 && braidAmpOf("discord") === 1.6 &&
      ![...JOIN_DEPTH.values()].some((d) => d === 3 || d === 4) &&
      2 * 0.75 * BRAID_AMP_MIN > 1.2 + 1.5 - 0.31 &&
      exp.includes("braidAmpOf(id)") &&
      exp.includes('"M10.2 0 L10.2 100"') && exp.includes('"M7.8 0 L7.8 100"') &&
      !exp.includes("C16 8 16 17") && !exp.includes("C2 8 2 17");
    if (!ok)
      violation(
        "braid width no longer prints join depth (constant/finale-claiming/wider-than-rest)",
        "keep braidAmpOf in data.ts (1.6 + 5.4*d/JOIN_DEPTH_MAX, finale null) and Strand templating amp with parallel finale paths in Experimental.tsx (#252)",
        "app/experimental/data.ts",
      );
  });
});

describe("CONE SHARPENS (#253, wave 112, 2026-12-27)", () => {
  /* Cone exponent was field-independent: half-max radius pinned
     0.1873 cell, dwell made fat cones not needles. expo =
     2.3(1+0.22fld) sharpens (d1/2 0.1576 mag1, 0.1449 dwell,
     0.1413 query) and renorm conserves int cone^2 (sharpening
     alone destroys 22-34% volume, w110/w111 class reversed).
     fld = mag both octaves, never pay; rest exact. Failures:
     0.22->0, ren dropped, fld=pay, ren coefficient drift. */
  it("sharpening table + L2 conservation recomputed; fld pinned to mag", () => {
    const fluid = fluidSrc();
    const rows = [0, 0.4, 1, 1.5525, 1.725].map((m) => {
      const expo = 2.3 * (1 + 0.22 * m);
      const ren = Math.sqrt(1 + 0.33409 * m + 0.027709 * m * m);
      return {
        m, expo, ren,
        dh: 0.72 * (1 - Math.pow(0.5, 1 / expo)),
        l2: ren * ren * (5.6 * 6.6) / ((2 * expo + 1) * (2 * expo + 2)),
      };
    });
    const ok =
      rows.every((r) => Math.abs(r.l2 - 1) < 2e-4) &&
      rows[0].expo === 2.3 && rows[0].ren === 1 &&
      Math.abs(rows[0].dh - 0.1873) < 1e-3 &&
      Math.abs(rows[2].dh - 0.1576) < 1e-3 && Math.abs(rows[2].ren - 1.167) < 1e-3 &&
      Math.abs(rows[3].dh - 0.1449) < 1e-3 && Math.abs(rows[3].ren - 1.259) < 1e-3 &&
      Math.abs(rows[4].dh - 0.1413) < 1e-3 && Math.abs(rows[4].ren - 1.288) < 1e-3 &&
      fluid.includes("float expo = 2.3 * (1.0 + 0.22 * fld);") &&
      fluid.includes("float ren = sqrt(1.0 + 0.33409 * fld + 0.027709 * fld * fld);") &&
      fluid.includes("pow(max(0.0, 1.0 - d / 0.72), expo) * amp * ren") &&
      fluid.includes("ord, mag, tip1") && fluid.includes("ord, mag, tip2") &&
      !fluid.includes("pow(max(0.0, 1.0 - d / 0.72), 2.3)");
    if (!ok)
      violation(
        `cones stopped sharpening or sharpening destroys fluid (d1/2@1=${rows[2].dh.toFixed(4)} L2@1=${rows[2].l2.toFixed(4)})`,
        "keep expo=2.3(1+0.22fld) + L2 renorm in cones() with fld=mag at both call sites in Ferrofluid.ts, never pay (#253)",
        "app/experimental/Ferrofluid.ts",
      );
  });
});

describe("TAKE IT BACK (#254, wave 113, 2026-12-27)", () => {
  /* Prune was the only learned signal with no repair: mis-swipe
     wrote -correctStep*(1-p) (~-0.37 first prune at p=1/3) that
     only decayed. One-level exact restore (prev weight incl.
     absent + prevUpdates) via chip hold / u key; any intervening
     training kills it. Failures: prevUpdates dropped (eta ladder
     rewound), clear-on-select dropped (stale undo), hold literal
     drift, half-undo (exclusion kept), u stealing pinned naming,
     click not suppressed after hold, iOS callout over the hold. */
  it("eta/delta table + exact restore + fences/clear sites pinned", () => {
    const map = mapSrc();
    const css = stripComments(read("app/experimental/experimental.css"));
    const eta = [0, 1, 2, 3, 9].map((u) => (u < 3 ? 0.55 - u * 0.1 : 0.22));
    const clears = (map.match(/clearTakeBack\(\);/g) ?? []).length;
    const ok =
      eta.every((v, i) => Math.abs(v - [0.55, 0.45, 0.35, 0.22, 0.22][i]) < 1e-9) &&
      Math.abs(-eta[0] * (1 - 1 / 3) - -0.3667) < 1e-3 &&
      map.includes("const prev = learn.weights.get(key);") &&
      map.includes("const prevUpdates = learn.updates;") &&
      map.indexOf("const prev = learn.weights.get(key);") <
        map.indexOf("learn.weights.set(key, next);") && /* wave 147 (#326) */
      map.includes("return { key, prev, prevUpdates, delta: next - (prev ?? 0) };") &&
      map.includes("if (hit < 0) return null;") &&
      map.includes("if (lp.prev === undefined) learn.current.weights.delete(lp.key);") &&
      map.includes("else learn.current.weights.set(lp.key, lp.prev);") &&
      map.includes("learn.current.updates = lp.prevUpdates;") &&
      map.includes("next.delete(lp.key);") &&
      clears >= 3 &&
      map.includes("window.clearTimeout(takeBackTimer.current);") &&
      map.includes("}, PIN_HOLD_MS);") &&
      !map.includes("}, 400);") &&
      map.includes("if (Math.hypot(dx, dy) >= PIN_MOVE_PX)") &&
      map.includes("suppressChipClick.current = true;") &&
      /\/\^\[u\]\$\/i\.test\(e\.key\) && !e\.repeat && selectedRef\.current &&\s+!pinnedRef\.current && !compareRef\.current/.test(map) &&
      map.includes('query.current.phase === "idle" &&') &&
      map.includes("!prefixRef.current && !insertionRef.current &&") &&
      map.includes("lastPruneRef.current?.from === selectedRef.current") &&
      map.includes("Press U or hold to restore ${byId[lastPrune.to].title}.") &&
      map.includes("`${restored} restored`") &&
      css.includes("-webkit-touch-callout:none");
    if (!ok)
      violation(
        "prune lost its exact take-back (restore/clear/hold/u fence/callout broken)",
        "keep pruneStep capturing prev/prevUpdates, takeBackPrune exact restore incl. prev-undefined delete + exclusion removal, clearTakeBack at select/pinEntry/completeCompare, hold PIN_HOLD_MS cancel PIN_MOVE_PX with click suppressed, u fenced !pinned/!compare/!menu/query-idle/!insertion, SR suffix + restored live text, -webkit-touch-callout:none on .pchip (#254)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("LEAN WITHOUT THICKENING (#255, wave 113, 2026-12-27)", () => {
  /* Lean warp q=p+uShift-(gMag-p)*mag*0.22 has Jacobian
     det=(1+a)(1+a-0.44*k*mag*md^2): pattern densification
     manufactured +49% mean-square spike energy at mag 1 (+90%
     query-certain) atop spikeAmp's declared deposit, undoing
     #253 in screen space. Cone sum / sqrt(det); u=2 annulus
     (det<1) repaid. Failures: renorm dropped, naive 1/(1+la)
     (annulus taxed), 0.44->0.22, uMagK->2.6 (query width lost). */
  it("det/RMS/annulus table recomputed; renorm on cone sum only", () => {
    const fluid = fluidSrc();
    const det = (S: number, k: number, md: number) => {
      const mag = S * Math.exp(-k * md * md);
      const a = 0.22 * mag;
      return (1 + a) * (1 + a - 0.44 * k * mag * md * md);
    };
    const centre: [number, number][] = [
      [0.4, 1.184], [1, 1.488], [1.15, 1.570], [1.5525, 1.800], [1.725, 1.903],
    ];
    const annulus: [number, number, number][] = [
      [1, 2.6, 0.938], [1.5525, 2.6, 0.901], [1.725, 3.9, 0.889],
    ];
    const ok =
      det(0, 2.6, 0) === 1 && det(0, 3.9, 1) === 1 &&
      centre.every(([S, d]) => Math.abs(det(S, 2.6, 0) - d) < 1e-3) &&
      Math.abs(1 / Math.sqrt(det(1, 2.6, 0)) - 0.820) < 1e-3 &&
      Math.abs(1 / Math.sqrt(det(1.725, 3.9, 0)) - 0.725) < 1e-3 &&
      annulus.every(([S, k, d]) =>
        Math.abs(det(S, k, Math.sqrt(2 / k)) - d) < 2e-3) &&
      fluid.includes("float la = 0.22 * mag;") &&
      fluid.includes("float leanRen = inversesqrt((1.0 + la) *") &&
      fluid.includes("(1.0 + la - 0.44 * uMagK * mag * md * md));") &&
      fluid.includes("(c1 * 0.9 + c2 * 0.22) * leanRen * spikeAmp * zone * attach") &&
      !fluid.includes("1.0 / (1.0 + la)") &&
      !fluid.includes("pay * leanRen") && !fluid.includes("pole * 0.09 * leanRen");
    if (!ok)
      violation(
        "lean warp thickens again (Jacobian renorm dropped/naive/query-width lost)",
        "keep leanRen=inversesqrt((1+la)(1+la-0.44*uMagK*mag*md*md)), la=0.22*mag, multiplying the cone sum only in Ferrofluid.ts height() (#255)",
        "app/experimental/Ferrofluid.ts",
      );
  });
});

describe("SAME SCALE EVERY CITY (#256, wave 114, 2026-12-27)", () => {
  /* Heights absolute since wave 81, width still renormalised:
     slot min(34,236/n) made sparse towers 31 wide vs papers'
     13.86 (2.24x), education (6 items) inked 4672 > @GrokSet
     (14) 4348, all 6-item entries within +-7% of papers. One
     PRINTED_SLOT derived from the largest entry; papers
     byte-identical. Failures: per-entry slot restored, slot
     derived from wrong max, max hardcoded (future entry breaks
     common scale silently), centring dropped, heights
     renormalised, district seeded path disturbed. */
  it("slot/ink table recomputed from NODES; one slot pinned", async () => {
    const { NODES, PRINTED_MAX_ITEMS, PRINTED_SLOT, printedSkyline } =
      await import("../../app/experimental/data");
    const exp = expSrc();
    const data = stripComments(read("app/experimental/data.ts"));
    const ink = (id: string) => {
      const n = NODES.find((x) => x.id === id)!;
      return (PRINTED_SLOT - 3) *
        printedSkyline(n).reduce((a, b) => a + b, 0);
    };
    const cluster = (n: number) => PRINTED_SLOT * n;
    const ok =
      PRINTED_MAX_ITEMS === 14 &&
      Math.abs(PRINTED_SLOT - 236 / 14) < 1e-9 &&
      Math.abs(PRINTED_SLOT - Math.min(34, 236 / 14)) < 1e-9 &&
      Math.abs(cluster(14) - 236) < 1e-9 &&
      Math.abs(cluster(6) - 101.1) < 0.1 &&
      Math.abs(cluster(5) - 84.3) < 0.1 &&
      Math.abs(cluster(4) - 67.4) < 0.1 &&
      Math.abs(cluster(3) - 50.6) < 0.1 &&
      ink("education") < ink("grokset") &&
      Math.abs(ink("grokset") - 4348) < 2 &&
      Math.abs(ink("education") - 2088) < 2 &&
      Math.abs(ink("contact") / ink("grokset") - 0.228) < 0.002 &&
      data.includes("Math.max(...NODES.map((n) => contentItemsOf(n).length))") &&
      data.includes("export const PRINTED_SLOT = 236 / PRINTED_MAX_ITEMS;") &&
      exp.includes("PRINTED_SLOT,") &&
      exp.includes("const slot = PRINTED_SLOT;") &&
      exp.includes("const startX = (248 - slot * heights.length) / 2;") &&
      !exp.includes("236 / heights.length") &&
      !exp.includes("Math.min(34,") &&
      !exp.includes("while (x < 226)") && /* superseded wave 126 (#281): seeded district path deleted */
      !exp.includes("capH");
    if (!ok)
      violation(
        `Index cities left the common scale (max=${PRINTED_MAX_ITEMS} slot=${PRINTED_SLOT} eduInk=${ink("education").toFixed(0)} grokInk=${ink("grokset").toFixed(0)})`,
        "keep PRINTED_SLOT = 236 / PRINTED_MAX_ITEMS derived from Math.max over NODES in data.ts and const slot = PRINTED_SLOT in Experimental.tsx Skyline, startX centring intact, no per-entry 236/count or 34 cap (#256)",
        "app/experimental/data.ts + Experimental.tsx",
      );
  });
});

describe("ORDER CONSERVES ENERGY (#257, wave 114, 2026-12-27)", () => {
  /* Dwell ordering narrows amp spread 0.45->0.18: E[amp^2]
     0.66375->0.57870, -12.8% cone mean-square at full dwell,
     masked by fStr +35%. Jitter narrowing is translation-
     invariant, leaks nothing. renOrd restores E exactly, ord=0
     identity. Failures: renOrd dropped, coefficient halved,
     spread retuned without coefficients, renOrd squared. */
  it("E[amp^2]/renOrd table recomputed; source constants pinned", () => {
    const fluid = fluidSrc();
    const E = (ord: number) => {
      const A = 0.45 * (1 - 0.6 * ord);
      return 0.75 * 0.75 + (A * A) / 2;
    };
    const renOrd = (ord: number) =>
      1 / Math.sqrt(1 - 0.18305 * ord + 0.054915 * ord * ord);
    const rows: [number, number, number][] = [
      [0, 0.66375, 1], [0.25, 0.63565, 1.02186], [0.5, 0.61211, 1.04133],
      [0.75, 0.59313, 1.05786], [1, 0.57870, 1.07097],
    ];
    const ok =
      rows.every(([ord, e, r]) =>
        Math.abs(E(ord) - e) < 1e-4 && Math.abs(renOrd(ord) - r) < 1e-4 &&
        Math.abs(E(ord) * renOrd(ord) * renOrd(ord) - E(0)) < 1e-4) &&
      Math.abs(E(1) / E(0) - 0.8719) < 1e-3 &&
      renOrd(0) === 1 &&
      fluid.includes(
        "float renOrd = inversesqrt(1.0 - 0.18305 * ord + 0.054915 * ord * ord);") &&
      fluid.includes("* amp * ren * renOrd;") &&
      fluid.includes("0.58 * (1.0 - 0.75 * ord)") &&
      fluid.includes("0.45 * (1.0 - 0.6 * ord)") &&
      fluid.includes("float amp = 0.75 +");
    if (!ok)
      violation(
        "dwell ordering destroys cone energy again (renOrd dropped/drifted)",
        "keep renOrd=inversesqrt(1-0.18305ord+0.054915ord^2) multiplying cone beside ren in Ferrofluid.ts cones(), coefficients tied to amp 0.75 + 0.45(1-0.6ord) (#257)",
        "app/experimental/Ferrofluid.ts",
      );
  });
});

describe("FOOTER KEEPS ITS MASS (#258, wave 115, 2026-12-27)", () => {
  /* Pill/ghost/panel h2/compare h2s/Index h3 print inkW since
     w87/w110, but footer chips — a morph origin, click spawns
     the ghost from the chip rect — printed flat 600: 21/40 rest
     slots re-inked mid-flight, @GrokSet +200. Chip title now
     takes --ink-w: inkW(tid); action buttons stay flat (not
     titles); no font-weight in the chip transition (a weight
     tween re-inks in public). Failures: inkW(sel.id) source-mass
     chips, var dropped, 700 cap smuggled, transition tween. */
  it("inkW/slot census recomputed; chip var + css pins", async () => {
    const { NODES, ENTRY_TOKENS, LINKS, inkW } =
      await import("../../app/experimental/data");
    const map = mapSrc();
    const css = stripComments(read("app/experimental/experimental.css"));
    const ORDERED = [...NODES].sort((a, b) => a.idx.localeCompare(b.idx));
    const predict = (id: string): string[] => {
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
          .slice(0, 5)
          .map((c) => ({ id: c.id, prior: Math.min(1, 0.25 + 0.11 * c.shared) }));
      }
      const scored = [...pool].sort((a, b) => b.prior - a.prior);
      if (scored.length <= 2) return scored.map((c) => c.id);
      return [...scored.slice(0, 2).map((c) => c.id), scored[2].id];
    };
    const slots = NODES.flatMap((n) => predict(n.id));
    const changed = slots.filter((id) => inkW(id) !== 600);
    const meanAbs = slots.reduce((a, id) => a + Math.abs(inkW(id) - 600), 0) / slots.length;
    const transAt = css.indexOf("transition:color .2s,box-shadow .2s,transform");
    const ok =
      inkW("grokset") === 800 && inkW("skillopt") === 788 &&
      inkW("orchestrade") === 700 && inkW("contact") === 525 &&
      NODES.filter((n) => inkW(n.id) === 600).length === 4 &&
      slots.length === 40 && changed.length === 21 &&
      Math.abs(meanAbs - 64.4) < 0.1 &&
      slots.filter((id) => id === "grokset").length === 6 &&
      map.includes('"--ink-w": inkW(tid)') &&
      !map.includes('"--ink-w": inkW(sel.id),') &&
      (map.match(/"--ink-w"/g) ?? []).length === 6 &&
      css.includes(".map-panel .pchip-title{max-width:100%;overflow:hidden;" +
        "text-overflow:ellipsis;white-space:nowrap;font-weight:var(--ink-w,600)}") &&
      !css.includes("min(var(--ink-w)") &&
      transAt >= 0 && !css.slice(transAt, transAt + 220).includes("font-weight");
    if (!ok)
      violation(
        `footer chips lost their mass (slots=${slots.length} changed=${changed.length} meanAbs=${meanAbs.toFixed(1)})`,
        "keep \"--ink-w\": inkW(tid) on the chip style in MapPage.tsx and font-weight:var(--ink-w,600) on .pchip-title in experimental.css, no cap, no font-weight in the chip transition, action buttons flat (#258)",
        "app/experimental/MapPage.tsx + experimental.css",
      );
  });
});

describe("TIP PAYS THE SAME TAXES (#259, wave 115, 2026-12-27)", () => {
  /* tip read raw cone x clamp(zone): plaza spikes taxed to 0.38
     height glinted at 1.000 (2.63x glint-per-height), detached
     crown (attach 0.198 at r1.3) kept max 1.6, past fluid
     glinted like present, w112 ren raised tipMean +16..29%
     while leanRen taxed height back. Factor attach*leanRen*
     spikeAmp/(0.42+0.05sin(t/2)) is exactly 1 on present ocean
     r<=1.03 (rest byte-identical there); outer min(1.6) keeps
     the ceiling — only taxes, never brightens. Failures: attach
     or leanRen dropped, denominator retuned away from baseAmp,
     cap dropped, spikeAmp->baseAmp (magnet credit lost). */
  it("factor table recomputed; shader pins + identity constants", () => {
    const fluid = fluidSrc();
    const sstep = (a: number, b: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const zone0 = (r: number) =>
      0.5 + 0.95 * sstep(0.15, 1.05, r) + 0.85 * sstep(0.85, 1.12, r);
    const attach = (r: number) => Math.exp(-Math.max(0, r - 1.03) * 6);
    const factor = (r: number, spikeAmp: number, leanRen = 1, zone = zone0(r)) =>
      Math.min(1.6, Math.min(1.6, Math.max(0, zone)) *
        attach(r) * leanRen * spikeAmp / 0.42);
    const magZone = zone0(0.5) + 1.1;
    const magSpike = 0.42 + 0.5 * zone0(0.5) / magZone;
    const magUncapped = Math.min(1.6, magZone) * (1 / 1.22) * magSpike / 0.42;
    const ok =
      Math.abs(factor(0.5, 0.42) - 0.819) < 0.002 &&
      Math.abs(factor(0.5, 0.42 * 0.38) / factor(0.5, 0.42) - 0.38) < 1e-9 &&
      Math.abs(factor(1.2, 0.42) - 0.577) < 0.002 &&
      Math.abs(attach(1.3) - 0.198) < 0.002 &&
      Math.abs(factor(0.5, 0.30) - 0.585) < 0.002 &&
      magUncapped > 1.9 && factor(0.5, magSpike, 1 / 1.22, magZone) === 1.6 &&
      fluid.includes("tip = max(tip1, tip2 * 0.7) * min(1.6, clamp(zone, 0.0, 1.6)") &&
      fluid.includes("* attach * leanRen * spikeAmp / (0.42 + 0.05 * sin(t * 0.5)));") &&
      fluid.includes("float baseAmp = (mix(0.30, 0.42, uVisc) + 0.05 * sin(t * 0.5)) * (1.0 - 0.62 * pole);") &&
      fluid.includes("float attach = exp(-max(0.0, r - 1.03) * 6.0);") &&
      !fluid.includes("tip = max(tip1, tip2 * 0.7) * clamp(zone, 0.0, 1.6);") &&
      !fluid.includes("* baseAmp / (0.42");
    if (!ok)
      violation(
        "tip glint escaped its taxes (plaza/crown/past glint untaxed again)",
        "keep tip = max(tip1, tip2*0.7) * min(1.6, clamp(zone,0,1.6) * attach * leanRen * spikeAmp / (0.42+0.05*sin(t*0.5))) in Ferrofluid.ts height(), denominator tied to baseAmp's mix(0.30,0.42,uVisc)+0.05sin (#259)",
        "app/experimental/Ferrofluid.ts",
      );
  });
});

describe("ANSWER FROM WHERE IT STANDS (#260, wave 116, 2026-12-27)", () => {
  /* Sound was mono dead-centre while every other pluck channel
     is spatial: skillopt (pan -0.557) and ucsc-research (+0.613)
     answered from the same point. pan = 0.8*projected x from
     cityScreen/geom (rotates with planet; static lon would
     freeze the room), cap 0.8 (far-ear 0.156, one earbud hears
     all), equal-power L^2+R^2 conserved, mono only quiets.
     Graph gain->panner->bus keeps mute/duck staging; echo takes
     partner pan; feature-detect fallback = old graph. Failures:
     cap 1.0, pan from lon, echo reusing source pan, fallback
     dropped, panner/bus inverted. */
  it("HOME pan table + equal-power/mono bounds recomputed; pins", async () => {
    const map = read("app/experimental/MapPage.tsx");
    const { NODES } = await import("../../app/experimental/data");
    const D2R = Math.PI / 180, yaw = 0.74;
    const panOf = (id: string) => {
      const n = NODES.find((m) => m.id === id)!;
      const la = n.lat * D2R, lo = n.lon * D2R;
      const x = Math.cos(la) * Math.sin(lo), z = Math.cos(la) * Math.cos(lo);
      return 0.8 * (x * Math.cos(yaw) + z * Math.sin(yaw));
    };
    const L = (pan: number) => Math.cos((pan + 1) * Math.PI / 4);
    const R = (pan: number) => Math.sin((pan + 1) * Math.PI / 4);
    const monoDb = (pan: number) =>
      20 * Math.log10((L(pan) + R(pan)) / Math.SQRT2);
    const tier1 = NODES.filter((n) => n.tier === 1);
    const ok =
      Math.abs(panOf("skillopt") + 0.557) < 0.01 &&
      Math.abs(panOf("grokset") - 0.059) < 0.01 &&
      Math.abs(panOf("ucsc-research") - 0.613) < 0.01 &&
      Math.abs(panOf("algoverse") + 0.613) < 0.01 &&
      Math.abs(panOf("education") - 0.354) < 0.01 &&
      Math.abs(panOf("tutor") + 0.348) < 0.01 &&
      NODES.every((n) => Math.abs(panOf(n.id)) <= 0.8) &&
      tier1.every((n) => n.id === "grokset" ||
        Math.abs(panOf(n.id)) > Math.abs(panOf("grokset"))) &&
      [0, 0.354, 0.557, 0.613, 0.8].every((pan) =>
        Math.abs(L(pan) ** 2 + R(pan) ** 2 - 1) < 1e-9) &&
      Math.min(L(0.8), R(-0.8)) >= 0.15 &&
      Math.abs(monoDb(0.613) + 1.05) < 0.05 &&
      Math.abs(monoDb(0.8) + 1.84) < 0.05 && Math.abs(monoDb(0)) < 1e-9 &&
      map.includes("return clamp(0.8 * (cs.x - cx) / R, -0.8, 0.8);") &&
      map.includes("const cs = cityScreen.current.get(pid);") &&
      !map.includes("panOf = (pid: string) => {\n        const n =") &&
      map.includes('typeof ac.createStereoPanner === "function"') &&
      map.includes("head.connect(panner);") /* #266 supersedes: optional far-side lowpass sits gain->lp->panner, head=gain when cutoff 0 */ &&
      map.includes("panner.connect(gen ?? ac.destination);") &&
      map.includes("} else head.connect(gen ?? ac.destination);") /* #266 supersedes, same */ &&
      map.includes("voice(f1, t, 0.16 * gainScale * dep.gain, contour,\n        panOf(id) * dep.pan, dep.cutoff);") /* wave 148 supersede: turn tone under depth law (#328), front dep identity */ &&
      map.includes("panOf(partner.id) * edep.pan, edep.cutoff);") /* wave 148: echo dep renamed edep (#328) */ /* #266 supersedes: echo pan depth-compressed */ &&
      !map.includes("0.16 * (partner.shared / 8) * Math.pow(0.7, k), 1,\n          panOf(id));") &&
      map.includes("cv.dataset.pluckPan =") &&
      map.includes("pluckTone(id, stretch, false, false, contour,");
    if (!ok)
      violation(
        "voices lost their place (mono centre / frozen room / staging broken)",
        "keep panOf = clamp(0.8*(cs.x-cx)/R,-0.8,0.8) from cityScreen/geom, gain->panner->(gen ?? destination) behind createStereoPanner feature-detect with gain.connect fallback, main panOf(id), echo panOf(partner.id), dataset.pluckPan in MapPage.tsx (#260)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("STRETCH BENDS THE NORMAL (#261, wave 116, 2026-12-27)", () => {
  /* main() finite-differences in warped space; screen gradient
     is J^T grad, J eigenvalues aw*n / pw*n (wave 111 warp).
     Raw warped grad: tilt x0.870 along / x1.149 across at
     sl 0.5, aligned glints overbright ~1.5x. Transform grad
     vector only, sl<=0.001 untouched (rest byte-identical),
     wobble Jacobian declared residual. Failures: aw/pw swapped,
     nrm dropped, threshold raised, taps warped instead. */
  it("eigenvalue + facet spec table recomputed; shader pins", () => {
    const fluid = fluidSrc();
    const eig = (sl: number) => {
      const aw = 1 - sl * 0.35, pw = 1 + sl * 0.18;
      const n = 1 / Math.sqrt(aw * pw);
      return { along: aw * n, perp: pw * n, aniso: pw / aw };
    };
    const specRatio = (scale: number) => {
      const tilt = Math.atan(scale * Math.tan(23 * Math.PI / 180));
      return Math.pow(Math.cos(tilt - 23 * Math.PI / 180), 340);
    };
    const count = (sub: string) => fluid.split(sub).length - 1;
    const ok =
      Math.abs(eig(0.1).along - 0.974) < 0.002 &&
      Math.abs(eig(0.25).along - 0.935) < 0.002 &&
      Math.abs(eig(0.5).along - 0.870) < 0.002 &&
      Math.abs(eig(0.5).perp - 1.149) < 0.002 &&
      Math.abs(eig(0.707).along - 0.817) < 0.002 &&
      Math.abs(eig(0.707).perp - 1.224) < 0.002 &&
      Math.abs(eig(0.5).aniso - 1.321) < 0.002 &&
      Math.abs(eig(0.5).along * eig(0.5).perp - 1) < 1e-9 &&
      Math.abs(specRatio(eig(0.5).along) - 0.68) < 0.02 &&
      Math.abs(specRatio(eig(0.5).perp) - 0.63) < 0.02 &&
      fluid.includes("vec2 grad = vec2((hx - h) / e, (hy - h) / e);") &&
      fluid.includes("grad = sd * ga * aw * nrm + (grad - sd * ga) * pw * nrm;") &&
      count("inversesqrt(aw * pw)") === 2 &&
      count("if (sl > 0.001)") === 2 &&
      fluid.includes("vec3 n = normalize(vec3(-grad * 0.16, 1.0));") &&
      !fluid.includes("normalize(vec3(-(hx - h) / e * 0.16");
    if (!ok)
      violation(
        "drag normal escaped the stretch Jacobian (tilt wrong anisotropically)",
        "keep grad transform sd*ga*aw*nrm + (grad-sd*ga)*pw*nrm with nrm=inversesqrt(aw*pw) under sl>0.001 in Ferrofluid.ts main(), taps unwarped (#261)",
        "app/experimental/Ferrofluid.ts",
      );
  });
});

describe("SPLASH SPREADS (#262, wave 117, 2026-12-27)", () => {
  /* Exchange splash sigma was 0.345R at every age: integral
     pi*str/4.2 evaporated in place. Diffusion pa=min(age/850,2):
     sigma .345->.598R capped, peak /(1+pa), plane integral exact
     at every age, rim spill -14..-23% declared, str=0 rest
     byte-identical. Failures: peak divisor dropped (integral x2
     at 850ms), cap dropped, age wired 0, tau drift shader-only. */
  it("sigma/peak/integral table recomputed; vec4 plumbing pins", () => {
    const fluid = fluidSrc(); const map = mapSrc();
    const rows = [0, 425, 850, 1700, 3400].map((age) => {
      const pa = Math.min(age / 850, 2);
      const str = Math.exp(-age / 850);
      return { pa, sigma: 1 / Math.sqrt(2 * 4.2 / (1 + pa)),
        peak: str / (1 + pa), integral: Math.PI * str / 4.2 };
    });
    const ok =
      rows.every((r, i) => Math.abs(r.sigma - [0.345, 0.423, 0.488, 0.598, 0.598][i]) < 0.002) &&
      rows.every((r, i) => Math.abs(r.peak - [1, 0.404, 0.184, 0.045, 0.006][i]) < 0.002) &&
      rows.every((r, i) => Math.abs(r.integral - [0.748, 0.454, 0.275, 0.101, 0.014][i]) < 0.002) &&
      fluid.includes("float pa = min(gPay.w / 850.0, 2.0);") &&
      fluid.includes("float pay = gPay.z / (1.0 + pa) * exp(-pd * pd * 4.2 / (1.0 + pa));") &&
      fluid.includes("pay: [number, number, number, number];") &&
      fluid.includes("uniform vec4 uPay;") && fluid.includes("vec4 gPay;") &&
      fluid.includes("gPay = vec4(warp(uPay.xy, t), uPay.z, uPay.w);") &&
      fluid.includes("gl!.uniform4f(uPay, f.pay[0], f.pay[1], f.pay[2], f.pay[3]);") &&
      map.includes("pay: [pay?.x ?? 0, pay?.y ?? 0, payStr, pay ? now - pay.at : 0],") &&
      map.includes("return str < 0.004 ? 0 : str;");
    if (!ok)
      violation(
        "splash stopped diffusing (integral evaporates / cap or age wiring lost)",
        "keep pa=min(gPay.w/850.0,2.0), pay=gPay.z/(1.0+pa)*exp(-pd*pd*4.2/(1.0+pa)), vec4 uPay/gPay plumbing, MapPage age pass pay?now-pay.at:0, 0.004 exact-zero gate (#262)",
        "app/experimental/Ferrofluid.ts + MapPage.tsx",
      );
  });
});

describe("EACH GLYPH KEEPS ITS OWN INK (#263, wave 117, 2026-12-27)", () => {
  /* Five bands flattened 935/1675 portrait cells (: denser than
     middle dot, = denser than -). Seven bands, split alphas
     conserve each old band's count-weighted mean ink exactly;
     print RGB means conserved likewise. Failures: alphas swapped,
     mean broken, print split dropped, regex re-grouped. */
  it("census + mean conservation recomputed; band pins", () => {
    const exp = expSrc(); const css = stripComments(read("app/experimental/experimental.css"));
    const data = read("app/experimental/data.ts");
    const portrait = data.slice(data.indexOf("export const PORTRAIT = `") + 25);
    const body = portrait.slice(0, portrait.indexOf("`"));
    const census = (ch: string) => body.split(ch).length - 1;
    const hex = (h: string) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    const meanHex = (a: string, b: string, na: number, nb: number, legacy: string) =>
      hex(a).every((v, i) => Math.abs((na * v + nb * hex(b)[i]) / (na + nb) - hex(legacy)[i]) <= 2);
    const alphas = [0.07, 0.139, 0.34, 0.482, 0.82];
    const ok =
      census(":") === 548 && census("·") === 83 && census("-") === 133 &&
      census("=") === 171 && census("+") === 108 && census("#") === 103 &&
      census("@") === 529 && census(" ") === 181 &&
      Math.abs((83 * 0.07 + 548 * 0.139) / 631 - 0.13) < 0.002 &&
      Math.abs((133 * 0.34 + 171 * 0.482) / 304 - 0.42) < 0.002 &&
      alphas.every((a, i) => i === 0 || a > alphas[i - 1]) &&
      meanHex("dbe4f2", "c6d2e7", 83, 548, "c9d4e8") &&
      meanHex("a9bce0", "7b90b5", 133, 171, "8fa3c8") &&
      exp.includes("([·]+|[:]+|[-]+|[=]+|\\++|#+|@+)") &&
      !exp.includes("[·:]+") && !exp.includes("[-=]+") &&
      css.includes("pre.ascii .a1{color:rgba(203,234,251,.139)}") &&
      css.includes("pre.ascii .a3{color:rgba(203,234,251,.482)}") &&
      css.includes("pre.ascii .a6{color:#eef8ff;font-weight:700}") &&
      css.includes("pre.ascii .a0{color:#dbe4f2}") &&
      css.includes("pre.ascii .a6{color:#10152b}");
    if (!ok)
      violation(
        "portrait glyphs lost their own ink (bands re-flattened / mean ink manufactured)",
        "keep seven bands · : - = + # @ with alphas .07/.139/.34/.482/.82/azure/ice conserving old means .13/.42, print split dbe4f2/c6d2e7/a9bce0/7b90b5/4a6396/1d6bc6/10152b (#263)",
        "app/experimental/Experimental.tsx + experimental.css",
      );
  });
});

describe("ANSWER SOUNDS ON ARRIVAL (#264, wave 118, 2026-12-27)", () => {
  /* Echo voice onset was k*160ms (pulse departure), plaza ring
     k*160+480 (arrival): every answer sounded 480ms early, decayed
     to 5.5-8% of peak by arrival. Onset now travel+step; bus
     stagger + ringing window carry travel; RM immediate (static
     brighten <300ms). Failures: travel dropped from any of the
     three sites, RM fence dropped, step/travel swapped. */
  it("onset=arrival table recomputed; three-site pins", () => {
    const map = mapSrc();
    /* wave 120 supersede: travel is per-shared 720-60*shared,
       onset still equals arrival for every partner */
    const onset = (k: number, shared: number) => 720 - 60 * shared + k * 160;
    const arrival = onset;
    const decayAtArrival = Math.exp(Math.log(0.0001 / 0.16) * 0.48 / 1.2);
    const ok =
      [3, 4, 5, 6, 8].every((sh) => [0, 1, 2].every((k) =>
        onset(k, sh) === arrival(k, sh))) &&
      onset(2, 3) === 860 && onset(0, 4) === 480 &&
      decayAtArrival > 0.04 && decayAtArrival < 0.09 &&
      map.includes("const echoTravelMs = (shared: number) => 720 - 60 * shared;") &&
      map.includes("t + ((reduced.current ? 0 : echoTravelMs(partner.shared)) +") &&
      map.includes("k * ECHO_STEP_MS) / 1000,") &&
      map.includes("const stagger = partners.length && !reduced.current") &&
      map.includes("? echoSpanMs(partners) / 1000") &&
      map.includes("(partners.length && !reduced.current ? echoSpanMs(partners)") &&
      !map.includes("t + (k * ECHO_STEP_MS) / 1000,");
    if (!ok)
      violation(
        "echo answer sounds before it arrives (onset/stagger/ringing travel drifted)",
        "keep onset = (RM?0:echoTravelMs(shared))+k*ECHO_STEP_MS, stagger and ringingRef.until carrying echoSpanMs for non-RM partners (#264, wave 120 supersede)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("BAR PRINTS ITS MARGIN (#265, wave 118, 2026-12-27)", () => {
  /* Footer bar printed rank (100/55/30 + opacity) while flexGrow
     and the w93 fan draw true softmax shares: mean |bar-rel| .220
     over 40 rest slots, 7/7 exact ties unequal, rank-2 ink .12 vs
     true rel floor .527. Width = share/peak, opacity flat.
     Failures: denominator dropped, chipShare[0] as peak (breaks
     answering ties), rank opacity restored. */
  it("rest census recomputed; --bar-w pins", async () => {
    const { NODES, ENTRY_TOKENS, LINKS } =
      await import("../../app/experimental/data");
    const map = mapSrc();
    const css = stripComments(read("app/experimental/experimental.css"));
    const ORDERED = [...NODES].sort((a, b) => a.idx.localeCompare(b.idx));
    let slots = 0, err = 0, ties = 0, floor = 1;
    for (const n of NODES) {
      let pool: { id: string; prior: number }[];
      if (n.id === "contact") {
        pool = [{ id: "skillopt", prior: 0.4 }, { id: "skills", prior: 0.28 }];
      } else {
        const mine = ENTRY_TOKENS.get(n.id)!;
        const linked = new Set(LINKS.flatMap(([a, b]) =>
          a === n.id ? [b] : b === n.id ? [a] : []));
        pool = ORDERED
          .filter((m) => m.id !== n.id && m.id !== "skills" && m.id !== "contact")
          .map((m) => {
            let shared = 0;
            for (const t of ENTRY_TOKENS.get(m.id)!) if (mine.has(t)) shared += 1;
            return { id: m.id, shared, idx: ORDERED.indexOf(m) };
          })
          .filter((c) => c.shared >= 1)
          .sort((a, b) => b.shared - a.shared ||
            Number(linked.has(b.id)) - Number(linked.has(a.id)) ||
            a.idx - b.idx)
          .slice(0, 5)
          .map((c) => ({ id: c.id, prior: Math.min(1, 0.25 + 0.11 * c.shared) }));
      }
      const scored = [...pool].sort((a, b) => b.prior - a.prior);
      const targets = scored.length <= 2 ? scored
        : [...scored.slice(0, 2), scored[2]];
      const exps = targets.map((c) => Math.exp(c.prior - Math.max(...targets.map((t) => t.prior))));
      const shares = exps.map((v) => v / exps.reduce((a, b) => a + b, 0));
      const peak = Math.max(...shares);
      const rankBar = [1, 0.55, 0.30];
      targets.forEach((c, i) => {
        slots += 1;
        const rel = shares[i] / peak;
        err += Math.abs(rankBar[i] - rel);
        floor = Math.min(floor, rel);
        for (let j = 0; j < i; j += 1) if (shares[i] === shares[j]) ties += 1;
      });
    }
    const ok =
      slots === 40 && Math.abs(err / slots - 0.220) < 0.01 &&
      ties === 7 && Math.abs(floor - 0.527) < 0.01 &&
      map.includes('"--bar-w": (chipShare[i] ?? 1) /') &&
      map.includes("Math.max(...chipShare, 1e-9)") &&
      !map.includes("pchip-bar rank") &&
      css.includes(".map-panel .pchip-bar i{width:calc(var(--bar-w,1)*100%)}") &&
      !css.includes(".pchip-bar.rank");
    if (!ok)
      violation(
        `footer bar stopped printing its margin (slots=${slots} meanErr=${(err / slots).toFixed(3)} ties=${ties} floor=${floor.toFixed(3)})`,
        "keep --bar-w = chipShare[i]/max(chipShare), flat opacity, no rank widths (#265)",
        "app/experimental/MapPage.tsx + experimental.css",
      );
  });
});

describe("FAR SIDE SOUNDS THROUGH THE PLANET (#266, wave 119, 2026-12-27)", () => {
  /* Ring blooms only p.z>0.05, dots skip z<=-0.02, but echo voice
     ignored depth: 5 of 8 arcs answer from behind the planet at
     full gain panned +-0.8, unseen. Occlusion t=(0.05-z)/1.05:
     front identity, antipode gain x0.32 / pan x0.35 / LP 500Hz,
     limb LP 3000 (no step). Source/crank cutoff 0 unchanged.
     Failures: z dropped, depth applied to source, pan compression
     dropped, cutoff step at limb. */
  it("arc census + occlusion table recomputed; pins", async () => {
    const { NODES, EVIDENCE_ARCS } =
      await import("../../app/experimental/data");
    const map = mapSrc();
    const D2R = Math.PI / 180;
    const vec = (id: string) => {
      const n = NODES.find((m) => m.id === id)!;
      const la = n.lat * D2R, lo = n.lon * D2R;
      return [Math.cos(la) * Math.sin(lo), Math.sin(la),
        Math.cos(la) * Math.cos(lo)];
    };
    /* partner behind (z<0) with source centred <=> arc angle >90 */
    const behind = EVIDENCE_ARCS.filter((a) => {
      const A = vec(a.a), B = vec(a.b);
      return A[0] * B[0] + A[1] * B[1] + A[2] * B[2] < 0;
    }).length;
    const dep = (z: number) => {
      const t = Math.min(1, Math.max(0, (0.05 - z) / 1.05));
      return { gain: 1 - 0.68 * t, pan: 1 - 0.65 * t,
        cutoff: t > 0 ? 3000 - 2500 * t : 0 };
    };
    const ok =
      EVIDENCE_ARCS.length === 8 && behind === 5 &&
      dep(1).gain === 1 && dep(0.05).gain === 1 && dep(0.05).cutoff === 0 &&
      Math.abs(dep(-1).gain - 0.32) < 1e-9 &&
      Math.abs(dep(-1).pan - 0.35) < 1e-9 && dep(-1).cutoff === 500 &&
      Math.abs(20 * Math.log10(dep(-1).gain) + 9.9) < 0.2 &&
      dep(0).cutoff > 2800 && dep(0).gain > 0.96 &&
      map.includes("z: p.z") &&
      map.includes("const tOcc = clamp((0.05 - z) / 1.05, 0, 1);") &&
      map.includes("gain: 1 - 0.68 * tOcc,") &&
      map.includes("pan: 1 - 0.65 * tOcc,") &&
      map.includes("cutoff: tOcc > 0 ? 3000 - 2500 * tOcc : 0,") &&
      map.includes("Math.pow(0.7, k) * edep.gain, 1,") /* wave 148 (#328) */ &&
      map.includes("panOf(partner.id) * edep.pan, edep.cutoff);") /* wave 148: echo dep renamed edep (#328) */ &&
      map.includes('lp.type = "lowpass";') &&
      map.includes("voice(f1, t, 0.16 * gainScale * dep.gain, contour,\n        panOf(id) * dep.pan, dep.cutoff);") /* wave 148 supersede: turn tone under depth law (#328), front dep identity */;
    if (!ok)
      violation(
        `far-side answers sound through open air (behind=${behind}/8)`,
        "keep depthOf occlusion (0.05-z)/1.05, gain 1-0.68t, pan 1-0.65t, cutoff 3000-2500t on echo partners + turn tone (wave 148 #328 supersedes echo-only), source/crank cutoff 0 (#266)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("MAGNET BORROWS ITS FILM (#267, wave 119, 2026-12-27)", () => {
  /* Magnet deposit (1.1*baseAmp+0.5*zone0)*mag integrated 0.205
     at hover k=2.6 = +76% of rest spike volume 0.271, created
     from nowhere. Borrow 0.169*uMagStr*0.25*exp(-md^2*uMagK/4):
     profile integral pi/k (deposit's 1/k law), depth 0.042*S,
     pay exempt, rest -0.0. Failures: coeff 0, profile halved,
     uMagStr^2, keyed to mag. */
  it("deposit vs borrow integrals recomputed; pins", () => {
    const fluid = fluidSrc();
    /* radial integral of deposit factor at k=2.6, E[cone]=0.163
       (Monte-Carlo of cones(), lens B w119), baseAmp 0.42,
       zone0(r)=0.5+0.95*smoothstep(.15,1.05,r)+0.85*smoothstep(.85,1.12,r),
       spike factor (0.9+0.22)*E[cone] folded in lens census:
       dV = 0.205, rest spike vol 0.271 (pinned census). */
    const borrow = (k: number) => 0.169 * Math.PI / k;
    /* wave 123 supersede (#274): flat line gained the bF tax fit;
       k=1.3/5.2 assertions were unreachable (k in 1.733-3.9) and
       are replaced by the reachable endpoints. */
    const ok =
      Math.abs(borrow(2.6) - 0.205) / 0.205 < 0.03 &&
      Math.abs(borrow(1.733) - 0.306) / 0.306 < 0.03 &&
      Math.abs(borrow(3.9) - 0.136) / 0.136 < 0.03 &&
      Math.abs(0.205 / 0.271 - 0.76) < 0.02 &&
      Math.abs(0.169 * 0.25 - 0.042) < 0.001 &&
      fluid.includes(
        "h -= 0.169 * bF * uMagStr * 0.25 * exp(-md * md * uMagK * 0.25);") &&
      !fluid.includes("0.169 * mag") &&
      !fluid.includes("0.169 * bF * uMagStr * uMagStr"); /* wave 123 supersede (#274): bF R(S) legitimately carries uMagStr^2; borrow itself stays linear */
    if (!ok)
      violation(
        "magnet creates spike volume from nowhere (borrow drifted)",
        "keep h -= 0.169*bF*uMagStr*0.25*exp(-md*md*uMagK*0.25), integral pi/k, pay exempt (#267, bF #274)",
        "app/experimental/Ferrofluid.ts",
      );
  });
});

describe("LATENCY IS AGREEMENT (#268, wave 120, 2026-12-27)", () => {
  /* Pitch/gain/arc/order encode shared, travel was flat 480:
     shared-8 arrived as slowly as shared-3. Travel 720-60*shared
     (anchor shared4=480), gaps 160+60*deltaShared >= 160.
     Failures: slope 0, intercept drift, sign flip, RM fence
     dropped, constant restored at any site. */
  it("travel/onset/span tables recomputed from arcs; pins", async () => {
    const { EVIDENCE_ARCS } = await import("../../app/experimental/data");
    const map = mapSrc();
    const travel = (sh: number) => 720 - 60 * sh;
    const bySource = new Map<string, number[]>();
    for (const a of EVIDENCE_ARCS) {
      bySource.set(a.a, [...(bySource.get(a.a) ?? []), a.shared]);
      bySource.set(a.b, [...(bySource.get(a.b) ?? []), a.shared]);
    }
    let minGap = Infinity, maxSpan = 0;
    for (const shareds of bySource.values()) {
      const onsets = [...shareds].sort((x, y) => y - x)
        .map((sh, k) => k * 160 + travel(sh));
      onsets.forEach((o, k) => {
        if (k) minGap = Math.min(minGap, o - onsets[k - 1]);
      });
      maxSpan = Math.max(maxSpan, ...onsets);
    }
    const ok =
      EVIDENCE_ARCS.length === 8 &&
      travel(8) === 240 && travel(6) === 360 && travel(5) === 420 &&
      travel(4) === 480 && travel(3) === 540 &&
      EVIDENCE_ARCS.every((a) => travel(a.shared) >= 240 &&
        travel(a.shared) <= 540) &&
      minGap === 220 && maxSpan === 860 && 1200 + maxSpan === 2060 &&
      map.includes("const echoTravelMs = (shared: number) => 720 - 60 * shared;") &&
      map.includes("Math.max(...partners.map((p, k) => k * ECHO_STEP_MS + echoTravelMs(p.shared)))") &&
      map.includes("const total = echoSpanMs(echo.partners) + 420;") &&
      map.includes("const travel = echoTravelMs(partner.shared);") &&
      map.includes("const head = clamp(local / travel, 0, 1);") &&
      map.includes("if (local >= travel) {") &&
      map.includes("? echoSpanMs(partners) / 1000") &&
      map.includes("t + ((reduced.current ? 0 : echoTravelMs(partner.shared)) +") &&
      !map.includes("ECHO_TRAVEL_MS");
    if (!ok)
      violation(
        `latency stopped being agreement (minGap=${minGap} maxSpan=${maxSpan})`,
        "keep echoTravelMs=720-60*shared at draw/onset, echoSpanMs at total/stagger/ringing, RM onset k*160, no ECHO_TRAVEL_MS (#268)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("SPLASH PAYS THE SAME EVERYWHERE (#269, wave 120, 2026-12-27)", () => {
  /* w117 conserved the pay field integral, but deposit weight
     (0.55*baseAmp+0.42*zone0)*attach is 0.441 centre / 1.045 rim /
     0.237 crown: +17.7% landing spread, +7.5% created spreading
     from centre, -25.6% destroyed from rim. Field divided by
     its weight: deposit integral 0.5555*pi/4.2=0.4155 everywhere.
     Failures: Wref drift, attach dropped, coeff swap, line cut. */
  it("weight table + old drift vs new constant recomputed; pins", () => {
    const fluid = fluidSrc();
    const ss = (a: number, b: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const w = (r: number) => (0.55 * 0.42 + 0.42 *
      (0.5 + 0.95 * ss(0.15, 1.05, r) + 0.85 * ss(0.85, 1.12, r))) *
      Math.exp(-Math.max(0, r - 1.03) * 6);
    const integ = (r0: number, pa: number, fresh: boolean) => {
      const N = 200, lo = -2.2, dx = 4.4 / N;
      let tot = 0;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const x = lo + (i + 0.5) * dx, y = lo + (j + 0.5) * dx;
        const pay = Math.exp(-((x - r0) ** 2 + y * y) * 4.2 / (1 + pa)) /
          (1 + pa);
        tot += fresh ? 0.5555 * pay : w(Math.hypot(x, y)) * pay;
      }
      return tot * dx * dx;
    };
    const ok =
      Math.abs(w(0) - 0.441) < 0.002 && Math.abs(w(0.5) - 0.575) < 0.002 &&
      Math.abs(w(1) - 1.045) < 0.002 && Math.abs(w(1.3) - 0.237) < 0.002 &&
      Math.abs(integ(0, 0, false) - 0.4155) < 0.004 &&
      Math.abs(integ(0.6, 0, false) / integ(0, 0, false) - 1.177) < 0.01 &&
      Math.abs(integ(0, 2, false) / integ(0, 0, false) - 1.075) < 0.01 &&
      Math.abs(integ(1, 2, false) / integ(1, 0, false) - 0.744) < 0.01 &&
      Math.abs(0.5555 * Math.PI / 4.2 - 0.4155) < 0.001 &&
      Math.abs(integ(0, 0, true) - 0.4155) < 0.004 &&
      Math.abs(integ(0.6, 0, true) - 0.4155) < 0.004 &&
      Math.abs(0.5555 / w(0) - 1.260) < 0.01 &&
      Math.abs(0.5555 / w(1) - 0.532) < 0.01 &&
      /* superseded in place (wave 124, #276): exact-line pin now
         the three-line form with leanRen/Lc/ord cross-taxes;
         weight/integral recompute above unchanged (mag=ord=0) */
      fluid.includes(
        "pay *= 0.5555 / ((0.55 * baseAmp + 0.42 * zone0) * attach\n" +
        "    * leanRen * (1.0 - 0.088 * mag + 0.006 * mag * mag)\n" +
        "    * (1.0 + 0.093 * ord));") &&
      fluid.split("float attach = exp(-max(0.0, r - 1.03) * 6.0);")
        .length === 2 &&
      fluid.includes("float spikeField = 0.5 * mag + 0.42 * pay;") &&
      fluid.includes("float zone = zone0 + mag * 1.1 + pay * 0.55;");
    if (!ok)
      violation(
        "splash deposit depends on where it landed (weight normalization drifted)",
        "keep pay *= 0.5555/((0.55*baseAmp+0.42*zone0)*attach) after pay, attach defined once before it (#269)",
        "app/experimental/Ferrofluid.ts",
      );
  });
});

describe("ARROWS READ THE THREAD (#270, wave 121, 2026-12-27)", () => {
  /* Three orders coexisted: Index/lanes JOIN_ORDER+finale, panel
     walk + chip slide idx order (11/14 displaced, mean |d| 4.43,
     9/13 steps backward in span-start, ArrowRight agreed with
     thread-next 2/14, chip sign flipped 96/182), pill Tab raw
     array order (Tab-next agreed 1/14). THREAD_ORDER is the one
     reading order; finale derived from LANE_EXCLUDED. Panel
     arrows also lacked the pin/compare/menu fence every other
     verb carries — walking destroyed pin+compare silently.
     Failures: idx-sorted THREAD_ORDER, walk/chip/pill re-pointed
     back, finale hand-listed, fence deleted. */
  it("order recomputed; consumers + fence pinned", async () => {
    const { JOIN_ORDER, LANE_EXCLUDED, NODES, THREAD_ORDER } =
      await import("../../app/experimental/data");
    const map = mapSrc();
    const exp = expSrc();
    const data = stripComments(read("app/experimental/data.ts"));
    const finale = NODES.filter((n) => LANE_EXCLUDED.has(n.id))
      .sort((a, b) => a.idx.localeCompare(b.idx)).map((n) => n.id);
    const idxOrder = [...NODES]
      .sort((a, b) => a.idx.localeCompare(b.idx)).map((n) => n.id);
    const displaced = THREAD_ORDER
      .filter((id, i) => idxOrder[i] !== id).length;
    const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));
    const real = THREAD_ORDER.filter((id) => !LANE_EXCLUDED.has(id));
    const backward = real.slice(1)
      .filter((id, i) => byId[id].span[0] < byId[real[i]].span[0]).length;
    const ok =
      THREAD_ORDER.length === 14 &&
      new Set(THREAD_ORDER).size === 14 &&
      THREAD_ORDER.slice(0, JOIN_ORDER.length).join(",") ===
        JOIN_ORDER.join(",") &&
      THREAD_ORDER.slice(JOIN_ORDER.length).join(",") ===
        finale.join(",") &&
      THREAD_ORDER[0] === "discord" &&
      THREAD_ORDER[13] === "contact" &&
      displaced === 11 && backward === 0 &&
      // finale derived, never hand-listed beside THREAD_ORDER
      data.includes("export const THREAD_ORDER: string[] = [...JOIN_ORDER,") &&
      !/THREAD_ORDER[^;]*"skills"/.test(data) &&
      // four consumers read the thread
      map.includes("const i = THREAD_ORDER.indexOf(selectedRef.current);") &&
      map.includes("select(THREAD_ORDER[(i + dir + THREAD_ORDER.length) % THREAD_ORDER.length], true, dir);") &&
      map.includes("const selIdx = sel ? THREAD_ORDER.indexOf(sel.id) : -1;") &&
      map.includes("select(tid, true, THREAD_ORDER.indexOf(tid) >= selIdx ? 1 : -1);") &&
      map.includes("{THREAD_ORDER.map((id) => byId[id]).map((n) => (") &&
      exp.includes("{THREAD_ORDER.map((id) => (") &&
      !exp.includes('[...JOIN_ORDER, "skills", "contact"]') &&
      // pin/compare/menu fence on the panel arrow branch
      map.includes("if (pinnedRef.current || compareRef.current || menuOpenRef.current) return;");
    if (!ok)
      violation(
        `thread order drifted (displaced=${displaced} backward=${backward} order=${THREAD_ORDER})`,
        "keep THREAD_ORDER = JOIN_ORDER ++ idx-sorted LANE_EXCLUDED in data.ts; walk/selIdx/chip/pill/Index read it; panel arrows fenced by pin/compare/menu (#270)",
        "app/experimental/data.ts",
      );
  });
});

describe("ARRIVAL ECHO GRADES ITS EVIDENCE (#271, wave 121, 2026-12-27)", () => {
  /* w102 echo lit every see-also neighbour at full ink: 16
     directed echoes, t census {0:4,.2:4,.4:2,.6:2,1:4} — 12/16
     printed strength they did not earn while the arrived
     entry's own see-also anchors graded the same numbers.
     Per-neighbour rules grade ink 45+55t, shadow .12+.16t,
     weight 400+300t; t=1 reproduces the old echo exactly.
     Failures: t flattened to 1, shadow slope dropped, :is()
     grouping restored, weight flat 700, screen fence dropped. */
  it("echo t census recomputed; graded generation pinned", async () => {
    const { SEE_ALSO, SHARED_OF, evidenceT } =
      await import("../../app/experimental/data");
    const tsx = read("app/experimental/Experimental.tsx");
    const census: Record<string, number> = {};
    for (const [id, ns] of SEE_ALSO)
      for (const n of ns) {
        const t = evidenceT(SHARED_OF.get(`${id}|${n}`)!);
        census[t] = (census[t] ?? 0) + 1;
      }
    const ok =
      census[0] === 4 && census[0.2] === 4 && census[0.4] === 2 &&
      census[0.6] === 2 && census[1] === 4 &&
      tsx.includes("[...SEE_ALSO].flatMap(([id, ns]) =>") &&
      tsx.includes("const t = evidenceT(SHARED_OF.get(`${id}|${n}`)!);") &&
      tsx.includes("color-mix(in srgb,var(--ink) ${45 + 55 * t}%,var(--muted))") &&
      tsx.includes("rgba(107,167,255,${(0.12 + 0.16 * t).toFixed(3)})") &&
      tsx.includes("font-weight:${400 + 300 * t}") &&
      tsx.includes("const echoCss = `@media screen{") &&
      !tsx.includes(":is(${ns.map((n) => `#idx-${n}`)");
    if (!ok)
      violation(
        `arrival echo grading drifted (census=${JSON.stringify(census)})`,
        "keep per-neighbour echoCss graded by evidenceT(SHARED_OF): ink 45+55t, shadow .12+.16t, weight 400+300t, @media screen (#271)",
        "app/experimental/Experimental.tsx",
      );
  });
});

describe("SEAMS GRADE + SHADOW/TREES FIT THEIR TOWN (#272, wave 122, 2026-12-27)", () => {
  /* The three strong seams span shared 5/6/8 and printed one
     ink while anchors (w108) and echo (w121) grade the same
     number; alpha now grades .55+.45t (45% = seam-1's own
     constant), t=1 exact. Shadow stayed 236 wide after w114
     made town width honest (contact 4.67x) and plaza trees
     stood outside the cluster in 12/14 entries; both take
     clusterW, papers/districts byte-identical. Failures: slope
     flattened, --seam-t emitted for weak seams, ink-mix formula
     (inverts ordering), rx restored 118, diameter/radius swap,
     throw deleted, tree scale dropped. */
  it("seam alpha + shadow/tree tables recomputed; wiring pinned", async () => {
    const { NODES, PRINTED_SLOT, SEAM_SHARED, SEAM_STRONG_MIN,
      evidenceT, printedSkyline } =
      await import("../../app/experimental/data");
    const exp = read("app/experimental/Experimental.tsx");
    const css = stripComments(read("app/experimental/experimental.css"));
    const strong = [...SEAM_SHARED.entries()]
      .filter(([, v]) => v >= SEAM_STRONG_MIN)
      .sort((a, b) => a[1] - b[1]);
    const alphas = strong.map(([, v]) =>
      +(0.36 * (0.55 + 0.45 * evidenceT(v))).toFixed(3));
    const widths = NODES.map((n) => PRINTED_SLOT * printedSkyline(n).length);
    const rx = widths.map((w) => +(w / 2).toFixed(1));
    const ratio = widths.map((w) => +(236 / w).toFixed(2));
    const ok =
      strong.map(([k, v]) => `${k}:${v}`).join(",") ===
        "skillopt:5,genplay:6,grokset:8" &&
      alphas.join(",") === "0.263,0.295,0.36" &&
      Math.max(...widths) === 236 && Math.min(...widths) > 50 &&
      Math.min(...widths) < 51 &&
      rx.filter((r) => r === 118).length === 2 &&
      Math.max(...ratio) === 4.67 &&
      exp.includes('"--seam-t": evidenceT(seam)') &&
      exp.includes("seam !== undefined && seam >= SEAM_STRONG_MIN") &&
      css.includes("calc(55% + 45%*var(--seam-t,1))") &&
      css.includes("calc(.55*(.55 + .45*var(--seam-t,1)))") &&
      !/seam-strong\{[^}]*var\(--ink\)/.test(css) &&
      exp.includes("const clusterW = PRINTED_SLOT * towers.length;") && /* superseded wave 126 (#281): districts take own width */
      exp.includes("rx={clusterW / 2}") && exp.includes("cx={130}") &&
      !exp.includes("rx={118}") &&
      exp.includes("const tx = 124 + (tx0 - 124) * (clusterW / 236);") &&
      exp.includes("x1={118 - clusterW / 2}") && /* superseded wave 147 (#327): ground fits town, papers 0-248 exact */
      exp.includes("x2={130 + clusterW / 2}");
    if (!ok)
      violation(
        `seam/shadow grading drifted (strong=${strong} alphas=${alphas} rx=${rx} ratio=${ratio})`,
        "grade strong-seam alpha by evidenceT via --seam-t (strong-only, t=1 exact); shadow rx=clusterW/2 and trees scaled about 124 by clusterW/236, papers 236 exact, districts own width since wave 126 (#272/#281)",
        "app/experimental/Experimental.tsx + experimental.css",
      );
  });
});

describe("EXPOSURE IS NOT PREFERENCE (#273, wave 122, 2026-12-27)", () => {
  /* Sampled/deep-linked arrivals grounded but never counted as
     visited, so the epsilon slot (least-visited) could re-offer
     a just-met elided city as exploration; compare's second
     entry trained+visited but never grounded, re-introducing
     itself at full ceremony. Exposure now bookkeeps on every
     arrival that showed the entry; weights still train only on
     committed picks. Failures: visits line dropped, compare
     grounding dropped, sampled branch trains, contact grounds,
     revisit read after grounding. */
  it("epsilon census recomputed; arrival bookkeeping pinned", async () => {
    const { NODES, ENTRY_TOKENS, LINKS } =
      await import("../../app/experimental/data");
    const map = read("app/experimental/MapPage.tsx");
    const ordered = [...NODES].sort((a, b) => a.idx.localeCompare(b.idx));
    const census: Record<string, number> = {};
    for (const n of NODES) {
      if (n.id === "contact") continue;
      const mine = ENTRY_TOKENS.get(n.id)!;
      const linked = new Set(LINKS.flatMap(([a, b]) =>
        a === n.id ? [b] : b === n.id ? [a] : []));
      const pool = ordered
        .filter((m) => m.id !== n.id && m.id !== "skills" && m.id !== "contact")
        .map((m) => {
          let shared = 0;
          for (const t of ENTRY_TOKENS.get(m.id)!) if (mine.has(t)) shared += 1;
          return { id: m.id, shared, idx: ordered.indexOf(m) };
        })
        .filter((c) => c.shared >= 1)
        .sort((a, b) => b.shared - a.shared ||
          Number(linked.has(b.id)) - Number(linked.has(a.id)) ||
          a.idx - b.idx)
        .slice(0, 5)
        .map((c) => ({ id: c.id, prior: Math.min(1, 0.25 + 0.11 * c.shared) }))
        .sort((a, b) => b.prior - a.prior);
      for (const c of pool.slice(2))
        census[c.id] = (census[c.id] ?? 0) + 1;
    }
    const sampledPath = map.slice(
      map.indexOf("if (deepLinkOpen.current || sampled)"),
      map.indexOf("} else {", map.indexOf("if (deepLinkOpen.current || sampled)")));
    const ok =
      Object.values(census).reduce((a, b) => a + b, 0) === 30 &&
      census["ucsc-research"] === 6 && census["trustd"] === 5 &&
      census["grokset"] === 4 && census["algoverse"] === 1 &&
      sampledPath.includes("visitStep(learn.current, id,") /* wave 133 supersede (#294): visitStep materialises ageing */ &&
      !sampledPath.includes("learnStep") &&
      (map.match(/groundEntry\(id\);/g) || []).length === 2 &&
      map.includes("const groundEntry = useCallback((id: string) => {") &&
      map.includes("if (id !== ELIDE_NEVER) {") &&
      map.indexOf("const revisit = groundedRef.current.has(id);") <
        map.indexOf("groundEntry(id);") &&
      map.includes("groundEntry(id); /* shown side-by-side = met (wave 122) */");
    if (!ok)
      violation(
        `exposure bookkeeping drifted (census=${JSON.stringify(census)})`,
        "sampled/deep-linked arrivals count visits without training; groundEntry called from select + completeCompare, ELIDE_NEVER fenced, revisit read before grounding (#273)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("BORROW OVER-BORROWS (#274, wave 123, 2026-12-27)", () => {
  /* w119 borrow was position-independent but the deposit is
     taxed by limb spill (attach), leanRen and cone L1 sharpening
     Lc=1-.088f+.006f^2: deposit/borrow .899 centre hover, .722
     rim press, .823 query-certain, .653 r0=1.1 — film drawn
     down 11-53% more than spikes received. bF fits the taxed
     deposit (max 2.68% over 132 reachable points), clamp guards
     the -9999 sentinel, rest -0.0. Failures: bF->1, clamp
     dropped, bL*bq interaction dropped, R sign flip, mag-keyed,
     uOrder factor dropped. */
  it("taxed deposit vs borrow recomputed; bF pins", () => {
    const fluid = fluidSrc();
    const ss = (a: number, b: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const dep = (S: number, r0: number, k: number) => {
      const N = 200, lo = -2.2, dx = 4.4 / N;
      let tot = 0;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const x = lo + (i + 0.5) * dx, y = lo + (j + 0.5) * dx;
        const r = Math.hypot(x, y), md2 = (x - r0) ** 2 + y * y;
        const mag = S * Math.exp(-md2 * k), la = 0.22 * mag;
        const lean = 1 / Math.sqrt((1 + la) *
          (1 + la - 0.44 * k * mag * md2));
        const zone0 = 0.5 + 0.95 * ss(0.15, 1.05, r) +
          0.85 * ss(0.85, 1.12, r);
        const attach = Math.exp(-Math.max(0, r - 1.03) * 6);
        const lc = 1 - 0.088 * mag + 0.006 * mag * mag;
        tot += 0.1826 * lc * lean * attach *
          (1.1 * 0.42 + 0.5 * zone0) * mag;
      }
      return tot * dx * dx;
    };
    const ratio = (S: number, r0: number, k: number) =>
      dep(S, r0, k) / (0.169 * S * Math.PI / k);
    const bF = (S: number, r0: number, k: number) => {
      const bq = Math.min(r0, 1.1) ** 2, bL = Math.log(k / 2.6);
      return (0.986 - 0.108 * S + 0.023 * S * S) *
        (1 + 0.006 * bq - 0.219 * bq * bq +
          bL * (0.707 * bq - 0.463 * bq * bq)) *
        (1 - 0.044 * bL - 0.070 * bL * bL);
    };
    const cases: [number, number, number, number][] = [
      [1, 0, 2.6, 0.899], [0.463, 1, 2.6, 0.722],
      [1.725, 0, 3.9, 0.823], [0.318, 1.1, 2.6, 0.653]];
    const ok =
      cases.every(([S, r0, k, pin]) =>
        Math.abs(ratio(S, r0, k) - pin) < 0.01 &&
        Math.abs(bF(S, r0, k) / pin - 1) < 0.03) &&
      fluid.includes("float bq = min(length(gMag), 1.1); bq *= bq;") &&
      fluid.includes("float bL = log(uMagK / 2.6);") &&
      fluid.includes("0.986 - 0.108 * uMagStr + 0.023 * uMagStr * uMagStr") &&
      fluid.includes("bL * (0.707 * bq - 0.463 * bq * bq)") &&
      fluid.includes("* (1.0 + 0.04 * uOrder) * bCal;") && /* superseded wave 126 (#280): bCal factor */
      fluid.includes(
        "h -= 0.169 * bF * uMagStr * 0.25 * exp(-md * md * uMagK * 0.25);") &&
      !fluid.includes("0.169 * mag") &&
      !fluid.includes("h -= 0.169 * uMagStr");
    if (!ok)
      violation(
        "borrow over-borrows again (bF tax fit drifted)",
        "keep bF fit (clamped bq, bL interaction, uOrder factor) on the borrow line; deposit/borrow .899/.722/.823/.653 (#274)",
        "app/experimental/Ferrofluid.ts",
      );
  });
});

describe("GRADE THE SHOWN HAND (#275, wave 123, 2026-12-27)", () => {
  /* learnStep incremented visits[to] before predictTargets, so
     picking the epsilon chip evicted itself from the recomputed
     slot (9/12 epsilon picks at rest, 9/182 directed picks) and
     penalised a fourth, never-shown city -eta*p (mean -0.094 at
     eta 0.55). Pruned chips likewise re-penalised on the next
     pick. predicted now snapshots before decay/visits and
     filters pruned keys; p reads decayed scores over the graded set since #300.
     Failures: snapshot below visits, filter dropped, call site
     drops prunedRef, census drift. */
  it("swap census recomputed; snapshot order + filter pinned", async () => {
    const { NODES, ENTRY_TOKENS, LINKS } =
      await import("../../app/experimental/data");
    const map = read("app/experimental/MapPage.tsx");
    const ordered = [...NODES].sort((a, b) => a.idx.localeCompare(b.idx));
    const poolOf = (id: string) => {
      if (id === "contact")
        return [{ id: "skillopt", prior: 0.4 }, { id: "skills", prior: 0.28 }];
      const mine = ENTRY_TOKENS.get(id)!;
      const linked = new Set(LINKS.flatMap(([a, b]) =>
        a === id ? [b] : b === id ? [a] : []));
      return ordered
        .filter((m) => m.id !== id && m.id !== "skills" && m.id !== "contact")
        .map((m) => {
          let shared = 0;
          for (const t of ENTRY_TOKENS.get(m.id)!) if (mine.has(t)) shared += 1;
          return { id: m.id, shared, idx: ordered.indexOf(m) };
        })
        .filter((c) => c.shared >= 1)
        .sort((a, b) => b.shared - a.shared ||
          Number(linked.has(b.id)) - Number(linked.has(a.id)) ||
          a.idx - b.idx)
        .slice(0, 5)
        .map((c) => ({ id: c.id, prior: Math.min(1, 0.25 + 0.11 * c.shared) }));
    };
    const predict = (id: string, visits: Map<string, number>) => {
      const scored = poolOf(id)
        .map((c) => ({ ...c, score: c.prior }))
        .sort((a, b) => b.score - a.score || b.prior - a.prior);
      if (scored.length <= 2) return scored.map((c) => c.id);
      const eps = scored.slice(2).sort((a, b) =>
        (visits.get(a.id) ?? 0) - (visits.get(b.id) ?? 0) ||
        b.score - a.score)[0];
      return [...scored.slice(0, 2).map((c) => c.id), eps.id];
    };
    let picks = 0, swaps = 0, epsSources = 0, epsSwaps = 0;
    const deltas: number[] = [];
    for (const n of NODES) {
      const shown = predict(n.id, new Map());
      if (shown.length === 3) epsSources += 1;
      for (const to of ordered.map((m) => m.id)) {
        if (to === n.id) continue;
        picks += 1;
        const after = predict(n.id, new Map([[to, 1]]));
        const phantom = after.filter((id) => !shown.includes(id));
        if (phantom.length) {
          swaps += 1;
          if (shown[2] === to) epsSwaps += 1;
          const pool = poolOf(n.id);
          const peak = Math.max(...pool.map((c) => c.prior));
          const tot = pool.reduce(
            (a, c) => a + Math.exp(c.prior - peak), 0);
          for (const id of phantom) {
            const c = pool.find((m) => m.id === id)!;
            deltas.push(0.55 * Math.exp(c.prior - peak) / tot);
          }
        }
      }
    }
    const mean = deltas.reduce((a, b) => a + b, 0) / deltas.length;
    const step = map.slice(map.indexOf("function learnStep("),
      map.indexOf("/* PRUNE THE CHIPS"));
    const ok =
      picks === 182 && swaps === 9 && epsSources === 12 &&
      epsSwaps === 9 && Math.abs(mean - 0.094) < 0.002 &&
      step.indexOf("const predicted = from && from !== to") >= 0 &&
      step.indexOf("const predicted = from && from !== to") <
        step.indexOf("decayWeights(learn, now);") &&
      step.includes(".filter((id) => !pruned?.has(`${from}>${id}`))") &&
      !step.includes("const predicted = predictTargets(from, learn);") &&
      (map.match(/, prunedRef\.current\);/g) || []).length === 2;
    if (!ok)
      violation(
        `grading penalises an unshown city (picks=${picks} swaps=${swaps} eps=${epsSwaps}/${epsSources} mean=${mean})`,
        "snapshot predicted before decay/visits, filter pruned keys, pass prunedRef.current at both learnStep call sites (#275)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("SPLASH PAYS UNDER THE HAND (#276, wave 124, 2026-12-27)", () => {
  /* w120 divided out the deposit weight but assumed cones and
     leanRen = 1: a coincident hand taxes paid integral via
     leanRen (w113), cone L1 Lc=1-.088mag+.006mag^2 (w112),
     repaid partly by dwell order (1+.093ord) (w114) — sink
     6-13.7% reachable, worst query-certain coincident mobile.
     Divisor now carries the three local factors; mag=ord=0
     each exactly 1.0, handless splash bit-identical.
     Failures: leanRen/Lc/ord factor dropped, ord sign flip,
     local mag/ord swapped for uMagStr/uOrder scalars. */
  it("cross-tax factor recomputed; coefficients extracted + pinned", () => {
    const fluid = fluidSrc();
    const factor = (rs: number, hr: number, S: number, k: number,
      ordAmp: number, pa = 0,
      div?: (lean: number, lc: number, ord: number) => number) => {
      const N = 240, lo = -1.8, dx = 3.6 / N;
      let num = 0, den = 0;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const x = lo + (i + 0.5) * dx, y = lo + (j + 0.5) * dx;
        const pd2 = (x - rs) ** 2 + y * y, md2 = (x - hr) ** 2 + y * y;
        const pay = Math.exp(-pd2 * 4.2 / (1 + pa)) / (1 + pa);
        const mag = S * Math.exp(-md2 * k), la = 0.22 * mag;
        const lean = 1 / Math.sqrt((1 + la) *
          (1 + la - 0.44 * k * mag * md2));
        const lc = 1 - 0.088 * mag + 0.006 * mag * mag;
        const ord = ordAmp * Math.exp(-md2 * 2.6);
        let cross = lean * lc * (1 + 0.093 * ord);
        if (div) cross /= div(lean, lc, ord);
        num += pay * cross; den += pay;
      }
      return num / den;
    };
    /* coefficients parsed from the shader, not assumed: post-fix
       cancellation is pointwise for any divisor, so the string
       pins are load-bearing */
    const m = fluid.match(
      /\* leanRen \* \(1\.0 - ([\d.]+) \* mag \+ ([\d.]+) \* mag \* mag\)\s*\* \(1\.0 \+ ([\d.]+) \* ord\)\);/);
    const coeffsOk = !!m && m[1] === "0.088" && m[2] === "0.006" &&
      m[3] === "0.093";
    const full = (lean: number, lc: number, ord: number) =>
      lean * lc * (1 + 0.093 * ord);
    let floor = 9;
    for (let i = 0; i <= 200; i++) {
      const md2 = (i / 100) ** 2;
      const mag = 1.725 * Math.exp(-md2 * 3.9), la = 0.22 * mag;
      const lean = 1 / Math.sqrt((1 + la) *
        (1 + la - 0.44 * 3.9 * mag * md2));
      floor = Math.min(floor, lean * (1 - 0.088 * mag + 0.006 * mag * mag));
    }
    const ok = coeffsOk &&
      Math.abs(factor(0.30, 0.30, 1.7177, 3.9, 0) - 0.863) < 0.01 &&
      Math.abs(factor(0.30, 0.30, 1.1451, 2.6, 0) - 0.868) < 0.01 &&
      Math.abs(factor(0.36, 0.36, 1.467, 2.6, 1) - 0.884) < 0.01 &&
      Math.abs(factor(0.60, 0.60, 1.25 - 0.60 / 1.18, 2.6, 0) - 0.909) < 0.01 &&
      Math.abs(factor(0.92, 0.92, 1.25 - 0.92 / 1.18, 2.6, 0) - 0.939) < 0.01 &&
      Math.abs(factor(0.36, 0.36, 1.467, 2.6, 1, 2) - 0.962) < 0.01 &&
      Math.abs(factor(0.30, 0.30, 1.7177, 3.9, 0, 0, full) - 1) < 0.02 &&
      Math.abs(factor(0.36, 0.36, 1.467, 2.6, 1, 0, full) - 1) < 0.02 &&
      floor > 0.62 && floor < 0.64 &&
      fluid.split("* leanRen * (1.0 - 0.088 * mag").length === 2 &&
      fluid.includes("* (1.0 + 0.093 * ord));") &&
      !fluid.includes(
        "pay *= 0.5555 / ((0.55 * baseAmp + 0.42 * zone0) * attach);") &&
      !fluid.includes("0.088 * uMagStr") &&
      !fluid.includes("0.093 * uOrder") &&
      fluid.indexOf("float mag =") < fluid.indexOf("float leanRen =") &&
      fluid.indexOf("float leanRen =") < fluid.indexOf("float ord =") &&
      fluid.indexOf("float ord =") < fluid.indexOf("pay *= 0.5555") &&
      fluid.indexOf("pay *= 0.5555") <
        fluid.indexOf("float spikeField =");
    if (!ok)
      violation(
        `splash shrinks under the hand (floor=${floor})`,
        "keep pay divisor * leanRen * (1.0-0.088mag+0.006mag^2) * (1.0+0.093ord), local mag/ord not scalars (#276)",
        "app/experimental/Ferrofluid.ts",
      );
  });
});

describe("WARMTH ARRIVES WITH HIM (#277, wave 124, 2026-12-27)", () => {
  /* Leg warmth snapshot counts the destination as arrived:
     warmth[to] exactly 1.0 on 64/64 legs while travel is mean
     75.6% of each leg — brightest ring always a plaza not yet
     reached, true pre-arrival warmth mean 0.233, 42/64 below
     the 0.3 draw threshold, origin never brightest (census
     superseded wave 140 #313: thread route revisits sooner,
     mean 0.357, 31/64 below, travel mean 0.746). Warmth
     loop blends previous leg snapshot by travel ease te;
     arrival/dwell/RM identical. #168 alpha-cap/route pins
     stand; only snapshot-reading superseded, named here.
     Failures: blend factor te->1, pleg index identity. */
  it("pre-arrival warmth census recomputed; blend pinned", async () => {
    const { CITY_MASS, courierRoute } =
      await import("../../app/experimental/data");
    const map = mapSrc();
    const legs = courierRoute(CITY_MASS);
    const prev = legs.map((l, i) =>
      legs[(i + legs.length - 1) % legs.length].warmth[l.to]);
    const prevMean = prev.reduce((a, b) => a + b, 0) / legs.length;
    const below = prev.filter((v) => v < 0.3).length;
    const travelMean = legs.reduce((a, l) => a + l.travelFrac, 0) /
      legs.length;
    const ok =
      legs.length === 64 &&
      legs.every((l) => l.warmth[l.to] === 1) &&
      Math.abs(prevMean - 0.357) < 0.01 && below === 31 &&
      Math.abs(travelMean - 0.746) < 0.01 &&
      map.includes("const pleg = COURIER_ROUTE[") &&
      map.includes("(legIdx + COURIER_ROUTE.length - 1) % COURIER_ROUTE.length];") &&
      map.includes("const warm = (pleg.warmth[n.id] ?? 0) +") &&
      map.includes("((cleg.warmth[n.id] ?? 0) - (pleg.warmth[n.id] ?? 0)) * te;") &&
      !map.includes("const warm = cleg.warmth[n.id] ?? 0;");
    if (!ok)
      violation(
        `warmth precedes the courier (prevMean=${prevMean} below=${below})`,
        "blend pleg.warmth into cleg.warmth by travel ease te in the warmth loop (#277)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE BEAD LISTENS (#278, wave 125, 2026-12-27)", () => {
  /* Naming keystrokes and any globe pointerup re-armed the 6s
     pin life, but parked focus/hover on the compare candidates
     did not: bead died mid-choice, Enter silently flipped verb
     compare -> open on the same chip node. Expiry now defers a
     full life (bead refills) while a chip holds focus or
     hover-capable hover; chip entry/departure re-arms. Rest
     byte-identical, naive pin still self-expires. Failures:
     deferral dropped, hover gate dropped, epoch not refilled. */
  it("label census recomputed; deferral + handlers pinned", async () => {
    const { NODES, ENTRY_TOKENS, LINKS } =
      await import("../../app/experimental/data");
    const ORDERED = [...NODES].sort((a, b) => a.idx.localeCompare(b.idx));
    const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));
    const rel = (id: string) => {
      if (id === "contact")
        return [{ id: "skillopt", prior: 0.4 }, { id: "skills", prior: 0.28 }];
      const mine = ENTRY_TOKENS.get(id)!;
      const linked = new Set(LINKS.flatMap(([a, b]) =>
        a === id ? [b] : b === id ? [a] : []));
      return ORDERED
        .filter((m) => m.id !== id && m.id !== "skills" && m.id !== "contact")
        .map((m) => {
          let shared = 0;
          for (const t of ENTRY_TOKENS.get(m.id)!) if (mine.has(t)) shared += 1;
          return { id: m.id, shared, idx: ORDERED.indexOf(m) };
        })
        .filter((c) => c.shared >= 1)
        .sort((a, b) => b.shared - a.shared ||
          Number(linked.has(b.id)) - Number(linked.has(a.id)) || a.idx - b.idx)
        .slice(0, 5)
        .map((c) => ({ id: c.id, prior: Math.min(1, 0.25 + 0.11 * c.shared) }));
    };
    const pred = (id: string) => {
      const sc = rel(id).sort((a, b) => b.prior - a.prior);
      if (sc.length <= 2) return sc.map((c) => c.id);
      return [...sc.slice(0, 2).map((c) => c.id), sc[2].id];
    };
    let slots = 0;
    const words = NODES.map((n) => {
      const t = pred(n.id);
      slots += t.length;
      return t.reduce((a, tid) =>
        a + `Compare ${n.title} with ${byId[tid].title}`.split(/\s+/).length, 0);
    });
    const mean = words.reduce((a, b) => a + b, 0) / words.length;
    const map = mapSrc();
    const count = (re: RegExp) => (map.match(re) ?? []).length;
    const ok =
      slots === 40 && Math.min(...words) === 8 &&
      Math.max(...words) === 22 && Math.abs(mean - 14.5) < 0.05 &&
      words.filter((w) => (w / 150) * 60 > 6).length === 4 &&
      map.includes("const PIN_LIFE_MS = 6000;") &&
      count(/armPinExpiry\(id\)/g) === 1 &&
      count(/armPinExpiry\(pinned\)/g) === 3 &&
      count(/armPinExpiry\(pinnedRef\.current\)/g) === 2 &&
      map.includes("if (pinnedRef.current && !compareRef.current)") &&
      map.includes('ae.closest(".pchips")') &&
      map.includes('window.matchMedia("(hover: hover)").matches') &&
      map.includes('document.querySelector(".pchip:hover")') &&
      map.includes("pinTimer.current = window.setTimeout(tick, PIN_LIFE_MS);") &&
      count(/onFocus=\{holdPin\}/g) === 1 &&
      count(/onPointerEnter=\{holdPin\}/g) === 1 &&
      count(/onBlur=\{holdPin\}/g) === 1 &&
      count(/onPointerLeave=\{holdPin\}/g) === 1;
    if (!ok)
      violation(
        `bead deaf to engagement (slots=${slots} mean=${mean})`,
        "defer pin expiry while a compare chip holds focus/hover, refill bead epoch, holdPin on chip focus/enter/blur/leave (#278)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("HAPAX AREA IS LINEAR (#279, wave 125, 2026-12-27)", () => {
  /* Linear point size made ink area quadratic: Python x4
     printed 9.49x hapax ink (+137%) at 17.71px, over the 16.5px
     Index prose. Area now steps by HAPAX_STEP (sqrt), excess
     exactly 0.18*(count-1); dead .tag sup CSS deleted. Hero and
     39 hapax instances byte-identical. #136 >1.5 ratio pin
     superseded in place. Failures: sqrt dropped, sup returns. */
  it("corpus + area table recomputed; sqrt pinned, sup gone", async () => {
    const { NODES, HAPAX_BASE, HAPAX_STEP, tagRegister } =
      await import("../../app/experimental/data");
    const freq = new Map<string, number>();
    for (const n of NODES)
      for (const t of n.tags) {
        const k = t.trim().toLowerCase();
        freq.set(k, (freq.get(k) ?? 0) + 1);
      }
    const counts = [...freq.values()];
    const sizeByCount = new Map<number, number>();
    for (const n of NODES)
      for (const t of n.tags) {
        const r = tagRegister(t);
        sizeByCount.set(r.count, r.fontSize);
      }
    const sizes = [1, 2, 3, 4].map((c) => sizeByCount.get(c) ?? NaN);
    const data = read("app/experimental/data.ts");
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      NODES.reduce((a, n) => a + n.tags.length, 0) === 48 &&
      counts.length === 42 &&
      counts.filter((c) => c === 1).length === 39 &&
      JSON.stringify([...new Set(counts.filter((c) => c > 1))].sort()) ===
        JSON.stringify([2, 3, 4]) &&
      sizes[0] === HAPAX_BASE &&
      sizes.every((sz, i) =>
        Math.abs((sz / HAPAX_BASE) ** 2 - (1 + HAPAX_STEP * i)) < 1e-9) &&
      Math.abs(sizes[3] - 14.27) < 0.01 && sizes[3] < 16.5 &&
      data.includes("Math.sqrt(1 + HAPAX_STEP * (count - 1))") &&
      !css.includes(".tag sup");
    if (!ok)
      violation(
        `hapax area superlinear again (sizes=${sizes.join("/")})`,
        "fontSize = HAPAX_BASE * sqrt(1 + HAPAX_STEP*(count-1)) in data.ts, no .tag sup rule in experimental.css (#279)",
        "app/experimental/data.ts + experimental.css",
      );
  });
});

describe("BORROW READS THE CALENDAR (#280, wave 126, 2026-12-27)", () => {
  /* bF calibrated at present baseAmp 0.42 but deposit coeff is
     1.1*baseAmp+0.5*zone0, baseAmp=B in [0.25,0.47] over the
     calendar: cranked POP_T0 over-borrow 11-18%, B=0.25 15-27%,
     breathing alone .938-1.062 at present. bCal = exact deposit
     ratio with bZ fitting taxed zone0 mean (err <=0.56%; zbar=1
     sketch 5.7% rim/crown). Failures: bCal dropped, sketch form,
     sin/mix swap, denom 0.962, pole enters bCal. */
  it("deposit ratio vs bCal recomputed over calendar; pins", () => {
    const fluid = fluidSrc();
    const ss = (a: number, b: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    /* dep(B) linear in B: A=int w, C=int w*zone0 once per case */
    const integrals = (S: number, r0: number, k: number) => {
      const N = 200, lo = -2.2, dx = 4.4 / N;
      let A = 0, C = 0;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const x = lo + (i + 0.5) * dx, y = lo + (j + 0.5) * dx;
        const r = Math.hypot(x, y), md2 = (x - r0) ** 2 + y * y;
        const mag = S * Math.exp(-md2 * k), la = 0.22 * mag;
        const lean = 1 / Math.sqrt((1 + la) *
          (1 + la - 0.44 * k * mag * md2));
        const zone0 = 0.5 + 0.95 * ss(0.15, 1.05, r) +
          0.85 * ss(0.85, 1.12, r);
        const attach = Math.exp(-Math.max(0, r - 1.03) * 6);
        const lc = 1 - 0.088 * mag + 0.006 * mag * mag;
        const w = 0.1826 * lc * lean * attach * mag;
        A += w; C += w * zone0;
      }
      return [A, C];
    };
    const bCalOf = (r0: number, k: number, B: number) => {
      const bq = Math.min(r0, 1.1) ** 2, bL = Math.log(k / 2.6);
      const bZ = 0.9636 + 0.7034 * bq - 0.1813 * bq * bq +
        bL * (-0.2949 + 0.4381 * bq);
      return (1.1 * B + 0.5 * bZ) / (0.462 + 0.5 * bZ);
    };
    const cases: [number, number, number, number][] = [
      [1, 0, 2.6, 0.802], [0.463, 1, 2.6, 0.845],
      [1.725, 0, 3.9, 0.788], [0.318, 1.1, 2.6, 0.850],
      [1, 0.6, 2.6, 0.824], [1.35, 0, 1.733, 0.816]];
    const gridOk = cases.every(([S, r0, k, pin25]) => {
      const [A, C] = integrals(S, r0, k);
      const ratio = (B: number) =>
        (1.1 * B * A + 0.5 * C) / (1.1 * 0.42 * A + 0.5 * C);
      return Math.abs(ratio(0.25) - pin25) < 0.01 &&
        [0.25, 0.30, 0.37, 0.47].every((B) =>
          Math.abs(ratio(B) / bCalOf(r0, k, B) - 1) < 0.01) &&
        bCalOf(r0, k, 0.42) === 1;
    });
    const bCalLine = fluid.split("\n")
      .filter((l) => l.includes("bCal") || l.includes("bZ ="))
      .join("\n");
    const ok = gridOk &&
      fluid.includes("float bZ = 0.9636 + 0.7034 * bq - 0.1813 * bq * bq") &&
      fluid.includes("bL * (-0.2949 + 0.4381 * bq);") &&
      fluid.includes(
        "float bCal = (1.1 * (mix(0.30, 0.42, uVisc) + 0.05 * sin(t * 0.5))") &&
      fluid.includes("+ 0.5 * bZ) / (0.462 + 0.5 * bZ);") &&
      fluid.includes("* (1.0 + 0.04 * uOrder) * bCal;") &&
      !bCalLine.includes("pole");
    if (!ok)
      violation(
        "borrow calendar-blind again (bCal drifted)",
        "keep bZ/bCal calendar ratio on bF (mix 0.30/0.42, +0.05 sin(t*0.5), denom 0.462+0.5*bZ, no pole), bCal=1 at present mid-breath, deposit ratios .788-.850 at B=0.25 (#280)",
        "app/experimental/Ferrofluid.ts",
      );
  });
});

describe("DISTRICTS PRINT THEIR CITATIONS (#281, wave 126, 2026-12-27)", () => {
  /* Districts ran seeded fiction (29 towers/17 skills, AI
     tallest 38 mean 28.7 over Tools cited-most mean 26.5) above
     honest citation rows. skillSkyline: one tower per skill,
     14+26*refs/SKILL_MAX_REFS (derived max 4), common slot,
     clusters 101.1/84.3/101.1. Failures: constant/name-length
     heights, renormalised slot, seeded branch returns. */
  it("citation tables recomputed; seeded generator gone", async () => {
    const { SKILLS, SKILL_REFS, SKILL_MAX_REFS, skillSkyline,
      PRINTED_SLOT } = await import("../../app/experimental/data");
    const exp = read("app/experimental/Experimental.tsx");
    const data = read("app/experimental/data.ts");
    const refs = SKILLS.map((s) =>
      s.items.map((i) => SKILL_REFS.get(i)?.length ?? 0));
    const heights = SKILLS.map((s) => skillSkyline(s.items));
    const ok =
      SKILL_MAX_REFS === 4 &&
      JSON.stringify(refs) ===
        JSON.stringify([[4, 1, 1, 0, 0, 0], [2, 0, 0, 2, 1],
          [1, 1, 1, 2, 1, 1]]) &&
      JSON.stringify(heights) ===
        JSON.stringify([[40, 20.5, 20.5, 14, 14, 14],
          [27, 14, 14, 27, 20.5],
          [20.5, 20.5, 20.5, 27, 20.5, 20.5]]) &&
      heights.every((hs, gi) => hs.length === SKILLS[gi].items.length &&
        hs.every((h) => h >= 14 && h <= 40)) &&
      Math.abs(PRINTED_SLOT * 6 - 101.1) < 0.1 &&
      Math.abs(PRINTED_SLOT * 5 - 84.3) < 0.1 &&
      data.includes("export const SKILL_MAX_REFS = Math.max(") &&
      data.includes("14 + 26 * (SKILL_REFS.get(i)?.length ?? 0)") &&
      exp.includes("heights={skillSkyline(s.items)}") &&
      exp.includes("const clusterW = PRINTED_SLOT * towers.length;") &&
      !exp.includes("while (x < 226)") &&
      !exp.includes("14 + rand() * 34") &&
      !stripComments(exp).includes("capH");
    if (!ok)
      violation(
        `districts fictional again (refs=${JSON.stringify(refs)} heights=${JSON.stringify(heights)})`,
        "skillSkyline one tower per skill 14+26*refs/SKILL_MAX_REFS derived max, common PRINTED_SLOT, no seeded while/capH renormalisation (#281)",
        "app/experimental/data.ts + Experimental.tsx",
      );
  });
});

describe("HOLDING IS NOT PRUNING (#282, wave 127, 2026-12-27)", () => {
  /* Chip flick was the last per-event EMA read stale at release:
     0.6px/ms read .384/.470/.583/.600 at 30/60/120/240Hz
     (springs <=60Hz), min pruning hand dx48 never@30Hz /
     0.638@60Hz vs stated 0.5, flick-hold-release pruned stale.
     chipVx = releaseVel/sheetVy law verbatim in x. Failures:
     EMA returns, stale/empty-window velocity, window drift,
     seed/push-order dropped, denominator floor dropped. */
  it("windowed law reads true velocity; EMA table stays the warning", () => {
    const map = mapSrc();
    const WIN = 90;
    const chipVx = (samples: { t: number; x: number }[], now: number, x: number) => {
      const win = samples.filter((sm) => sm.t >= now - WIN);
      if (!win.length) return 0;
      const s0 = win[0];
      return (x - s0.x) / Math.max(16, now - s0.t);
    };
    /* steady hand v to dx=48: moves at hz, axis lock 12px,
       EMA seeded at down (dt from down on first x move) */
    const sim = (v: number, hz: number) => {
      const dur = 48 / v, step = 1000 / hz;
      let vx = 0, lastX = 0, lastT = 0, axis = false;
      const samples = [{ t: 0, x: 0 }];
      for (let t = step; t < dur; t += step) {
        const x = v * t;
        samples.push({ t, x });
        while (samples.length && samples[0].t < t - WIN) samples.shift();
        if (!axis && Math.abs(x) >= 12) axis = true;
        if (!axis) continue;
        const dt = Math.max(1, t - lastT);
        vx = vx * 0.6 + ((x - lastX) / dt) * 0.4;
        lastX = x; lastT = t;
      }
      return { ema: vx, win: chipVx(samples, dur, 48), samples, dur };
    };
    const near = (a: number, b: number) => Math.abs(a - b) < 0.002;
    const move = map.slice(map.indexOf("const onChipMove"),
      map.indexOf("const onChipUp"));
    const ok =
      near(sim(0.6, 30).ema, 0.384) && near(sim(0.6, 60).ema, 0.470) &&
      near(sim(0.6, 120).ema, 0.583) && near(sim(0.6, 240).ema, 0.600) &&
      near(sim(0.75, 30).ema, 0.300) && near(sim(0.75, 60).ema, 0.588) &&
      [30, 60, 120, 240].every((hz) =>
        near(sim(0.6, hz).win, 0.6) && near(sim(0.75, hz).win, 0.75) &&
        near(sim(0.5, hz).win, 0.5)) &&
      /* flick .75->48 @60Hz then hold: EMA stale .588 prunes,
         windowed springs at 30ms hold, 0 at >=90ms */
      near(sim(0.75, 60).ema, 0.588) &&
      near(chipVx(sim(0.75, 60).samples, sim(0.75, 60).dur + 30, 48), 0.459) &&
      chipVx(sim(0.75, 60).samples, sim(0.75, 60).dur + 120, 48) === 0 &&
      /* declared edges: creep-then-burst dilutes (springs),
         burst-then-creep inside window commits */
      near(chipVx([{ t: 450, x: 17.76 }], 540, 48), 0.336) &&
      near(chipVx([{ t: 0, x: 0 }], 90, 48), 0.533) &&
      map.includes("const chipVx = (") &&
      map.includes("samples.filter((sm) => sm.t >= now - RELEASE_WINDOW_MS)") &&
      map.includes("return (x - s0.x) / Math.max(16, now - s0.t);") &&
      map.includes("samples: [{ t: e.timeStamp, x: e.clientX }]") &&
      map.includes("const vx = chipVx(g.samples, e.timeStamp, e.clientX);") &&
      map.includes("Math.abs(dx) >= PRUNE_FLICK_PX && Math.abs(vx) >= PRUNE_FLICK_V") &&
      move.indexOf("g.samples.push") > -1 &&
      move.indexOf("g.samples.push") < move.indexOf("PRUNE_AXIS_PX") &&
      !/g\.vx|\blastX\b|\blastT\b/.test(map) &&
      (map.match(/const RELEASE_WINDOW_MS = 90;/g) ?? []).length === 1;
    if (!ok)
      violation(
        "chip flick classifier rate-dependent or stale again",
        "chipVx windowed law (RELEASE_WINDOW_MS, empty=0, floor 16), seed on down, push+prune before axis lock, no g.vx/lastX/lastT EMA (#282)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("A MONTH IS NOT A DEGREE (#283, wave 127, 2026-12-27)", () => {
  /* Lanes concurrency binary over overlaps 0.08-1.74yr (41
     undirected pairs): education hover lit tutor (1.74yr) and
     discord (0.08yr) identically. laneOpacityOf grades ink
     0.34+0.66*sqrt(ov/max): .482@0.08 -> 1.000@1.74, floor
     categorically above the .16 dim. Failures: constant lit,
     sqrt dropped, hardcoded max, focus twin dropped, floor
     collapsed to dim. No superseded pins. */
  it("overlap census + opacity table recomputed; graded rules generated", async () => {
    const { NODES, CONCURRENT, LANE_EXCLUDED, OVERLAP_OF,
      OVERLAP_MAX_YEARS, LANE_LIT_FLOOR, laneOpacityOf } =
      await import("../../app/experimental/data");
    const exp = read("app/experimental/Experimental.tsx");
    const counts = new Map<string, number>();
    for (const v of OVERLAP_OF.values())
      counts.set(v.toFixed(2), (counts.get(v.toFixed(2)) ?? 0) + 1);
    const census = [...counts].sort((a, b) => +a[0] - +b[0])
      .map(([k, c]) => `${k}x${c}`).join(" ");
    const table = [0.08, 0.09, 0.25, 0.33, 0.41, 0.42, 0.5, 0.66,
      0.75, 1.24, 1.57, 1.74].map((v) => laneOpacityOf(v).toFixed(3));
    const concPairs = [...CONCURRENT].flatMap(([a, set]) =>
      [...set].filter((b) => b !== a).map((b) => `${a}|${b}`));
    const ok =
      OVERLAP_OF.size === 82 &&
      Math.abs(OVERLAP_MAX_YEARS - 1.74) < 1e-9 &&
      census === "0.08x6 0.09x2 0.25x4 0.33x8 0.41x8 0.42x10 " +
        "0.50x10 0.66x14 0.75x8 1.24x6 1.57x4 1.74x2" &&
      [...OVERLAP_OF].every(([k, v]) => {
        const [a, b] = k.split("|");
        return OVERLAP_OF.get(`${b}|${a}`) === v &&
          !LANE_EXCLUDED.has(a) && !LANE_EXCLUDED.has(b);
      }) &&
      JSON.stringify([...OVERLAP_OF.keys()].sort()) ===
        JSON.stringify(concPairs.sort()) &&
      JSON.stringify(table) === JSON.stringify(["0.482", "0.490",
        "0.590", "0.627", "0.660", "0.664", "0.694", "0.746",
        "0.773", "0.897", "0.967", "1.000"]) &&
      LANE_LIT_FLOOR === 0.34 && laneOpacityOf(0.08) > 2 * 0.16 &&
      NODES.length === 14 &&
      exp.includes("OVERLAP_OF, laneOpacityOf") &&
      exp.includes("laneOpacityOf(ov).toFixed(3)") &&
      exp.includes(':hover) a[data-id="${b}"]') &&
      exp.includes(':focus-visible) a[data-id="${b}"]') &&
      exp.includes("{opacity:.16}") &&
      !exp.includes("const month") && !exp.includes("LANE_MAX_AT");
    if (!ok)
      violation(
        `lanes lit binary again (size=${OVERLAP_OF.size} census=${census} table=${table})`,
        "OVERLAP_OF 82 directed pairs, derived max 1.74, laneOpacityOf 0.34+0.66*sqrt(ov/max), grouped hover+focus rules, dim .16 stands (#283)",
        "app/experimental/data.ts + Experimental.tsx",
      );
  });
});

describe("THE STRING VIBRATES AT ITS PITCH (#284, wave 128, 2026-12-27)", () => {
  /* Spring dots oscillated sin(age/55) flat (345.6ms) while the
     voice spans 344..733Hz. Rate = pluckHz(id,amp)/392, uniform
     135.5x slow-mo; anchor mass .5/stretch 56 bit-identical.
     Failures: rate dropped, ref halved, amp frozen at fire px. */
  it("pitch/rate table recomputed; draw site reads the sounded pitch", async () => {
    const { CITY_MASS } = await import("../../app/experimental/data");
    const map = mapSrc();
    const base = Number(map.match(/const PLUCK_BASE_HZ = (\d+);/)?.[1]);
    const fire = Number(map.match(/const PLUCK_FIRE_PX = (\d+);/)?.[1]);
    const hz = (m: number, s: number) =>
      base * Math.pow(2, m) * Math.sqrt(1 + s / fire);
    const allMass = Object.values(CITY_MASS);
    const masses = [0.3125, 0.5, 0.75, 1];
    const rows = masses.flatMap((m) => [56, 140].map((s) => hz(m, s)));
    const near = (a: number, b: number, e = 0.15) => Math.abs(a - b) < e;
    const ok =
      base === 196 && fire === 56 &&
      Math.min(...allMass) === 0.3125 && Math.max(...allMass) === 1 &&
      masses.every((m) => allMass.includes(m)) &&
      allMass.filter((m) => m === 0.5).length === 4 &&
      rows.every((v, i) => near(v,
        [344.2, 455.4, 392.0, 518.6, 466.2, 616.7, 554.4, 733.4][i])) &&
      near(hz(0.5, 56), base * 2, 1e-9) &&
      near(rows[7] / rows[0], 2.13, 0.01) &&
      rows.every((v) => near(v / ((v / (base * 2)) / (2 * Math.PI * 0.055)),
        135.5, 0.1)) &&
      map.includes("const PLUCK_VIS_REF_HZ = PLUCK_BASE_HZ * 2;") &&
      map.includes("const visRate = pluckHz(sp.id, sp.amp) / PLUCK_VIS_REF_HZ;") &&
      map.includes("Math.sin(age / 55 * visRate)") &&
      !map.includes("Math.sin(age / 55)") &&
      (map.match(/visRate/g) ?? []).length === 2;
    if (!ok)
      violation(
        `string vibrates flat again (rows=${rows.map((v) => v.toFixed(1))})`,
        "visRate = pluckHz(sp.id, sp.amp) / PLUCK_VIS_REF_HZ (PLUCK_BASE_HZ*2), sin(age/55*visRate), no bare sin(age/55) (#284)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE COURIER'S FEET TOUCH THE GROUND (#285, wave 128, 2026-12-27)", () => {
  /* Gait was wall-clock sin(now*0.011) 1.75Hz on every leg while
     ground speed spans 5.12x (leg angle 0.614..pi, travel time
     constant; census superseded wave 140 #313: thread legs
     0.971..2.760, cycle 106.084, cadence 1.11-3.14Hz median
     1.84Hz declared); limbs swung in place panel-open; footprints
     stepped 0.013 of te. Phase from cumulative arc, stride
     cycle/894 (seamless, median cadence unchanged), env
     4t(1-t), prints half-stride. Failures: hardcoded stride,
     phase from travel, env dropped, 0.013 restored. */
  it("leg-angle census + stride/cadence/seam recomputed; gait rides arc", async () => {
    const { NODES, CITY_MASS, courierRoute, COURIER_TRAVEL } =
      await import("../../app/experimental/data");
    const map = mapSrc();
    const D = Math.PI / 180;
    const vec = new Map(NODES.map((n) => [n.id, [
      Math.cos(n.lat * D) * Math.sin(n.lon * D), Math.sin(n.lat * D),
      Math.cos(n.lat * D) * Math.cos(n.lon * D)]]));
    const route = courierRoute(CITY_MASS);
    const angs = route.map((l) => {
      const a = vec.get(l.from)!, b = vec.get(l.to)!;
      return Math.acos(Math.max(-1, Math.min(1,
        a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
    });
    const sorted = [...angs].sort((a, b) => a - b);
    const total = angs.reduce((s, x) => s + x, 0);
    const stride = total / 894;
    const travelS = COURIER_TRAVEL / (0.0016 * 60 * 9);
    const cad = (a: number) => a / stride / travelS;
    const near = (a: number, b: number, e = 0.01) => Math.abs(a - b) < e;
    const ok =
      route.length === 64 &&
      near(sorted[0], 0.971, 0.001) && near(sorted[32], 1.619, 0.001) &&
      near(sorted[63], 2.760, 0.001) && near(total, 106.084, 0.001) &&
      near(stride, 0.11866, 0.00001) &&
      Number.isInteger(Math.round(total / stride)) &&
      Math.round(total / stride) === 894 &&
      near(cad(sorted[0]), 1.11) && near(cad(sorted[63]), 3.14) &&
      near(cad(sorted[32]), 1.84, 0.01) &&
      near(stride / 2 * 340, 20.1, 0.1) &&
      [0, 0.25, 0.5].every((t) =>
        near(4 * t * (1 - t), 6 * t * (1 - t) / 1.5, 1e-12)) &&
      map.includes("const COURIER_STRIDE_RAD = COURIER_CYCLE_ANG / 894;") &&
      map.includes("COURIER_CUM_ANG[legIdx] +") &&
      map.includes("COURIER_LEG_ANG[legIdx] * te) / COURIER_STRIDE_RAD") &&
      map.includes("const gaitEnv = clamp(4 * travel * (1 - travel), 0, 1);") &&
      map.includes("Math.sin(gaitPhase) * gaitEnv") &&
      map.includes("Math.abs(Math.sin(gaitPhase)) * H * 0.05 * gaitEnv") &&
      map.includes("Math.sin(gaitPhase + 1.2)") &&
      map.includes("te - k * (COURIER_STRIDE_RAD / 2) / COURIER_LEG_ANG[legIdx]") &&
      !map.includes("now * 0.011") && !map.includes("te - k * 0.013");
    if (!ok)
      violation(
        `gait metronome again (min=${sorted[0]} med=${sorted[32]} total=${total})`,
        "gaitPhase from COURIER_CUM_ANG + leg angle*te over COURIER_STRIDE_RAD=cycle/894, gaitEnv 4t(1-t), half-stride footprints, no now*0.011 (#285)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE NO IS SILENT (#286, wave 129, 2026-12-27)", () => {
  /* Prune (negative CORRECT step) and its exact-restore repair
     were mute while every positive verb sounds. Turn tone =
     pluckTone(id,0,false,false,contour,0,0.5), contour the
     crank's ending crankContour(1,POP_RUIN)=0.9 and its inverse.
     Calls sit after every guard: a refused no stays silent.
     Failures: contour swapped, gain 1, call above guard,
     echo true, stretch borrowed. */
  it("contour/gain/pitch recomputed; calls after guards only", async () => {
    const { CITY_MASS } = await import("../../app/experimental/data");
    const map = mapSrc();
    const ruin = Number(map.match(/POP_RUIN = ([\d.]+)/)?.[1]);
    const base = Number(map.match(/const PLUCK_BASE_HZ = (\d+);/)?.[1]);
    const fall = Math.sqrt((1 + ruin) / 2);
    const masses = Object.values(CITY_MASS);
    const hz = masses.map((m) => base * Math.pow(2, m));
    const near = (a: number, b: number, e = 0.001) =>
      Math.abs(a - b) < e;
    const pruneAt = map.indexOf("const commitPrune");
    const guardAt = map.indexOf(
      "if (targets.length <= 1 || !targets.includes(to)) return false;",
      pruneAt);
    const callAt = map.indexOf("turnToneRef.current(to, -1,", pruneAt); /* superseded wave 147 (#326): gain weighs applied step, tone at landing inside apply */
    const applyAt = map.indexOf("const apply = () => {", pruneAt);
    const tbAt = map.indexOf("const takeBackPrune");
    const tbCallAt = map.indexOf("turnToneRef.current(lp.to, 1,", tbAt); /* superseded wave 147 (#326) */
    const tbRestoreAt = map.indexOf("learn.current.weights", tbAt);
    const ok =
      ruin === 0.62 && base === 196 &&
      near(fall, 0.9) && near(1 / fall, 1.1111) &&
      near(12 * Math.log2(fall), -1.82, 0.01) &&
      near(Math.min(...hz), 243.4, 0.1) &&
      near(Math.max(...hz), 392.0, 0.1) &&
      map.includes("turnToneRef.current = (id, dir, gainScale) => pluckTone(id, 0,") && /* superseded wave 147 (#326): flat 0.5 -> applied-step gain */
      map.includes("false, false, dir < 0 ? crankContour(1, POP_RUIN)") &&
      map.includes(": crankContour(POP_RUIN, 1), 0, gainScale, true);") && /* wave 148 supersede: turn tone depth=true (#328) */
      (map.match(/turnToneRef\.current\(/g) ?? []).length === 2 &&
      guardAt > pruneAt && callAt > applyAt &&
      tbCallAt > tbAt && tbCallAt < tbRestoreAt &&
      (map.match(/pluckTone\(/g) ?? []).length === 4;
    if (!ok)
      violation(
        `the no went silent or a fenced no sounds (fall=${fall} hz=${Math.min(...hz)}..${Math.max(...hz)})`,
        "turnToneRef pluckTone(id,0,false,false,dir<0?crankContour(1,POP_RUIN):crankContour(POP_RUIN,1),0,gainScale,true); prune call inside apply after guards, take-back before restore (#286/#326/#328)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE FALLBACK DOESN'T DIVE (#287, wave 129, 2026-12-27)", () => {
  /* WebGL dims the fluid 1-0.5*dive*0.45 (x0.775 full dive);
     fallback blob/plinth/spec painted full-bright at any dive,
     1.29x brighter descended. dimK = 1-0.225*dive in all three
     painters, integer stops exact at dive 0. Failures: 0.45
     double-dim, painter unscaled, dimK from raw zoom. */
  it("dim product + stop table recomputed; all painters dimK", () => {
    const map = mapSrc();
    const fluid = fluidSrc();
    const raw = read("app/experimental/MapPage.tsx");
    const mapDim = Number(map.match(/dim: dive \* ([\d.]+)/)?.[1]);
    const shaderDim = Number(
      fluid.match(/1\.0 - uDim \* ([\d.]+)/)?.[1]);
    const dimK = (dive: number) => 1 - mapDim * shaderDim * dive;
    const stops: [number, number, number][] =
      [[27, 44, 82], [10, 18, 38], [4, 6, 15]];
    const scaled = (dive: number) => stops.map((rgb) =>
      rgb.map((v) => Math.round(v * dimK(dive))));
    const near = (a: number, b: number, e = 1e-9) => Math.abs(a - b) < e;
    const fb = map.slice(map.indexOf("if (!fluidOk) {"));
    const ok =
      mapDim === 0.5 && shaderDim === 0.45 &&
      near(mapDim * shaderDim, 0.225) &&
      near(dimK(0), 1) && near(dimK(0.75), 0.83125) &&
      near(dimK(1), 0.775) && near(1 / dimK(1), 1.29, 0.001) &&
      JSON.stringify(scaled(0)) ===
        JSON.stringify([[27, 44, 82], [10, 18, 38], [4, 6, 15]]) &&
      JSON.stringify(scaled(1)) ===
        JSON.stringify([[21, 34, 64], [8, 14, 29], [3, 5, 12]]) &&
      scaled(1).every(([r, g]) => g > r) &&
      fb.includes("const dimK = 1 - 0.225 * dive;") &&
      (fb.match(/dimK/g) ?? []).length >= 8 &&
      fb.includes("0.09 * amp * dimK") &&
      fb.includes("0.09 * amp * 0.3679 * dimK") &&
      fb.includes("0.09 * amp * 0.0183 * dimK") &&
      fb.includes("`rgba(203,234,251,${0.35 * dimK})`") &&
      !raw.includes("Dive\n         dim ignored") &&
      !fb.includes('"#1b2c52"') && !fb.includes('".35)"');
    if (!ok)
      violation(
        `fallback bright again at dive (mapDim=${mapDim} shaderDim=${shaderDim} scaled=${JSON.stringify(scaled(1))})`,
        "dimK = 1 - 0.225*dive (0.5*0.45) scaling blob stops, plinth alphas and spec alpha in the fallback block (#287)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("PLUCK LOUDNESS IS STRETCH (#288, wave 130, 2026-12-27)", () => {
  /* Pitch + spring amplitude scaled with stretch (8.96->22.4px)
     but peak was flat 0.16: max pull = 6.25x energy (+7.96dB)
     unheard. gainScale = stretch/PLUCK_FIRE_PX (pressure linear
     in displacement), threshold bit-identical, echo scaled by
     the same factor. Failures: sqrt law, MAX denominator, echo
     unscaled, readout dropped. */
  it("gain table + headroom recomputed; firePluck/echo/readout pinned", () => {
    const map = mapSrc();
    const fire = Number(map.match(/PLUCK_FIRE_PX = (\d+)/)?.[1]);
    const max = Number(map.match(/PLUCK_MAX_PX = (\d+)/)?.[1]);
    const step = Number(map.match(/ECHO_STEP_MS = (\d+)/)?.[1]);
    const near = (a: number, b: number, e = 1e-9) => Math.abs(a - b) < e;
    const stretches = [fire, 84, 112, max];
    const gains = stretches.map((s) => s / fire);
    const peaks = gains.map((g) => 0.16 * g);
    const dbs = gains.map((g) => 20 * Math.log10(g));
    /* exact voice envelope: exp ramp 0.0001->peak in 12ms,
       peak->0.0001 at 1.2s; worst unreachable bound = max pull
       + 3 front partners shared=8 (real degree <=3, shared
       in {3,4,5,6,8}), onsets travel 720-60*8=240 +160k */
    const env = (dt: number, peak: number) =>
      dt < 0 ? 0
      : dt < 0.012 ? 0.0001 * Math.pow(peak / 0.0001, dt / 0.012)
      : peak * Math.pow(0.0001 / peak, (dt - 0.012) / 1.188);
    const voices: [number, number][] = [
      [0, peaks[3]], [0.24, peaks[3]],
      [0.24 + step / 1000, peaks[3] * 0.7],
      [0.24 + (2 * step) / 1000, peaks[3] * 0.49],
    ];
    let bound = 0;
    for (let t = 0; t < 1800; t++)
      bound = Math.max(bound,
        voices.reduce((a, [o, pk]) => a + env(t / 1000 - o, pk), 0));
    bound *= 1.35; /* triangle voice 0.35, worst phase */
    const ok =
      fire === 56 && max === 140 && step === 160 &&
      JSON.stringify(gains) === JSON.stringify([1, 1.5, 2, 2.5]) &&
      peaks.every((p, i) => near(p, [0.16, 0.24, 0.32, 0.4][i])) &&
      dbs.every((d, i) => near(d, [0, 3.52, 6.02, 7.96][i], 0.01)) &&
      near((max / fire) ** 2, 6.25) &&
      near(fire * 0.16, 8.96) && near(max * 0.16, 22.4) &&
      bound > 0.6 && bound < 0.65 &&
      map.includes("pluckTone(pk.id, pk.stretch, true, true, 1, 0,\n        pk.stretch / PLUCK_FIRE_PX);") &&
      /* #319 supersede: gain denominator derived, loudness intent unchanged */
      map.includes("0.16 * gainScale * (partner.shared / EVIDENCE_MAX_SHARED) * Math.pow(0.7, k) * edep.gain") /* wave 148 (#328) */ &&
      map.includes("cv.dataset.pluckGain = (gainScale * dep.gain).toFixed(3);") /* wave 148 supersede: effective readout (#328) */ &&
      (map.match(/pluckTone\(/g) ?? []).length === 4 &&
      !map.includes("Math.sqrt(pk.stretch / PLUCK_FIRE_PX)") &&
      !map.includes("pk.stretch / PLUCK_MAX_PX");
    if (!ok)
      violation(
        `pluck loudness flat or clipping (gains=${gains} bound=${bound.toFixed(3)})`,
        "firePluck gainScale = pk.stretch / PLUCK_FIRE_PX (threshold 1.000 bit-identical, max 2.500), echo peak 0.16 * gainScale * (shared/max) * 0.7^k * dep.gain, dataset.pluckGain readout (#288)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("ONE TERM ONE SPELLING + CASE IS CONTENT (#289, wave 130, 2026-12-27)", () => {
  /* Tag register counted ci (one x3 term) but printed two
     spellings; kicker uppercase flattened arXiv/iOS to
     ARXIV/IOS while compare/cover/BibTeX printed them right.
     Failures: re-cased tag, regex widened, helper dropped from
     one surface, .case-keep deleted, uppercase register removed
     instead of exempting the names. */
  it("tag/kicker census recomputed; CaseKeep on both surfaces", async () => {
    const { NODES, RESULT_META, caseKeepParts, stripHtml } =
      await import("../../app/experimental/data");
    const map = read("app/experimental/MapPage.tsx");
    const exp = read("app/experimental/Experimental.tsx");
    const isl = read("app/experimental/islands.tsx");
    const css = stripComments(read("app/experimental/experimental.css"));
    const tags = NODES.flatMap((n) => n.tags);
    const exact = new Set(tags);
    const ci = new Map<string, Set<string>>();
    for (const t of tags) {
      const k = t.trim().toLowerCase();
      ci.set(k, (ci.get(k) ?? new Set()).add(t));
    }
    const freq = new Map<string, number>();
    for (const t of tags)
      freq.set(t.toLowerCase(), (freq.get(t.toLowerCase()) ?? 0) + 1);
    const fields: [string, string, string][] = [
      ...NODES.map((n) => ["kind", n.id, n.kind] as [string, string, string]),
      ...NODES.map((n) => ["when", n.id, n.when] as [string, string, string]),
      ...NODES.filter((n) => n.zone === "work")
        .map((n) => ["role", n.id, stripHtml(n.meta[0] ?? "")] as [string, string, string]),
      ...NODES.filter((n) => RESULT_META.has(n.id))
        .map((n) => ["result", n.id, stripHtml(n.meta[1] ?? "")] as [string, string, string]),
    ];
    const toks = fields.flatMap(([f, id, s]) =>
      (s.match(/[A-Za-z]+/g) ?? []).map((t) => [f, id, t] as const));
    const keep = toks.filter(([, , t]) => /^[a-z]+[A-Z]/.test(t));
    const unit = (s: string) => caseKeepParts(s).some((p) => p.keep);
    const ok =
      tags.length === 48 && exact.size === 42 && ci.size === 42 &&
      [...ci.values()].every((v) => v.size === 1) &&
      [...freq.values()].filter((v) => v === 1).length === 39 &&
      JSON.stringify([...freq.values()].filter((v) => v > 1).sort()) ===
        JSON.stringify([2, 3, 4]) &&
      !read("app/experimental/data.ts").includes('"LLM Evaluation"') &&
      fields.length === 37 && toks.length === 75 &&
      JSON.stringify(keep) === JSON.stringify(
        [["when", "grokset", "arXiv"], ["when", "retention", "iOS"]]) &&
      unit("arXiv") && unit("iOS") &&
      !unit("Sep") && !unit("Paper") && !unit("AIWILD") &&
      !unit("ICML") && !unit("LLM") &&
      NODES.every((n) =>
        caseKeepParts(n.when).map((p) => p.text).join("") === n.when) &&
      (map.match(/<CaseKeep text=\{seg\} \/>/g) ?? []).length === 2 &&
      (exp.match(/<CaseKeep text=\{seg\} \/>/g) ?? []).length === 2 &&
      isl.includes('className="case-keep"') &&
      css.includes(".case-keep{text-transform:none}") &&
      css.includes("text-transform:uppercase") &&
      map.includes('<span className="seg">{sel.kind}</span>');
    if (!ok)
      violation(
        `orthography split again (exact=${exact.size} ci=${ci.size} keep=${JSON.stringify(keep)})`,
        "one spelling per tag term (exact types === ci types === 42) and caseKeepParts/CaseKeep exempting arXiv+iOS from kicker uppercase on Index + panel, register kept (#289)",
        "app/experimental/data.ts",
      );
  });
});

describe("THE STEP-BACK TAXES THE TALLEST TOWERS + cover counts posts (#290)", () => {
  /* Wave 131: tiered towers (h>=32, tier 0.4h at 0.66w) inked
     0.864*w*h while short towers inked w*h — 62 taller-but-
     less-ink pairs, Algoverse (sum-h 134.0) out-inking GenPlay
     (143.2). Short towers pay the derived tax, centred;
     tiered byte-identical. Cover claimed "millions of real
     conversations" over 182K conversations / 1.09M tweets. */
  it("ink proportional to height for all 108 towers; cover honest", async () => {
    const { NODES, PRINTED_SLOT, PRINTED_TIER_AREA_K, PRINTED_TIER_MIN,
      SKILLS, printedSkyline, printedTowerW, skillSkyline } =
      await import("../../app/experimental/data");
    const exp = read("app/experimental/Experimental.tsx");
    const entryH = NODES.map((n) => printedSkyline(n));
    const districtH = SKILLS.map((g) => skillSkyline(g.items));
    const all = [...entryH.flat(), ...districtH.flat()];
    const tiered = all.filter((h) => h >= PRINTED_TIER_MIN);
    const area = (h: number) => PRINTED_TIER_AREA_K *
      (PRINTED_SLOT - 3) * h;
    const inversions = all.flatMap((a) => all.filter((b) =>
      b > a && area(b) < area(a))).length;
    const inkOf = (hs: number[]) => hs.reduce((s, h) => s + area(h), 0);
    const byId = Object.fromEntries(NODES.map((n, i) => [n.id, entryH[i]]));
    const ok =
      all.length === 108 && tiered.length === 17 &&
      Math.abs(PRINTED_TIER_AREA_K - 0.864) < 1e-12 &&
      PRINTED_TIER_MIN === 32 &&
      all.every((h) => Math.abs(
        printedTowerW(h) / (PRINTED_SLOT - 3) -
        (h >= 32 ? 1 : PRINTED_TIER_AREA_K)) < 1e-12) &&
      inversions === 0 &&
      inkOf(byId.algoverse) < inkOf(byId.genplay) &&
      Math.abs(inkOf(byId.algoverse) / inkOf(byId.genplay) -
        byId.algoverse.reduce((a, b) => a + b, 0) /
        byId.genplay.reduce((a, b) => a + b, 0)) < 1e-9 &&
      exp.includes("const tw = printedTowerW(h);") &&
      exp.includes("x: startX + i * slot + (slot - tw) / 2, w: tw, h,") &&
      !exp.includes("w: slot - 3") &&
      exp.includes("Across a million real posts, where people say what") &&
      !exp.includes("millions of real conversations");
    if (!ok)
      violation(
        `step-back tax returned (towers=${all.length} tiered=${tiered.length} inversions=${inversions})`,
        "printedTowerW pays PRINTED_TIER_AREA_K=0.864 on short towers centred in slot, tiered full width; cover says a million real posts (1.09M tweets / 182K conversations) (#290)",
        "app/experimental/data.ts",
      );
  });
});

describe("READING IS A REPLY, anneal reads the entry (#291)", () => {
  /* Wave 131: flat 10s anneal over bodies of 14..52 words;
     reply fired on arrival. Per-entry readMsOf anchored at
     derived median 36 words; scroll boost half of full
     (anneal 0.75, never crosses 1); first full read re-fires
     the reply wave once, visual only, never trains. */
  it("word census, read table, reply guard recomputed", async () => {
    const { NODES, READ_WORDS, READ_REF_WORDS, readMsOf, stripHtml } =
      await import("../../app/experimental/data");
    const map = read("app/experimental/MapPage.tsx");
    const census = Object.fromEntries(NODES.map((n) => [n.id,
      n.body.map(stripHtml).join(" ").split(/\s+/).filter(Boolean).length]));
    const table: Record<string, number> = {
      contact: 14, algoverse: 22, discord: 24, retention: 28,
      trustd: 29, tutor: 32, vitae: 35, "ucsc-research": 37,
      skills: 39, orchestrade: 42, skillopt: 48, genplay: 49,
      education: 52, grokset: 52,
    };
    const tick = map.slice(map.indexOf("const readRepliedRef"),
      map.indexOf("const onPanelScroll"));
    const ok =
      Object.keys(table).length === 14 &&
      Object.entries(table).every(([id, w]) =>
        census[id] === w && READ_WORDS[id] === w) &&
      READ_REF_WORDS === 36 &&
      Math.round(readMsOf("contact")) === 3889 &&
      Math.round(readMsOf("grokset")) === 14444 &&
      Math.abs(readMsOf("vitae") / 10000 - 1) < 0.03 &&
      Math.abs(readMsOf("ucsc-research") / 10000 - 1) < 0.03 &&
      map.includes("const fullMs = readMsOf(selected);") &&
      map.includes("(el.scrollTop / range) * readMsOf(id) / 2") &&
      map.includes("annealOf(dwell, readMsOf(id))") &&
      tick.includes("!readRepliedRef.current.has(selected) && !reduced.current") &&
      tick.includes("hits: replyWave(selected)") &&
      tick.includes("canvasRef.current.dataset.readReply = selected") &&
      !tick.includes("learnStep") && !tick.includes("turnTone") &&
      !map.includes("ANNEAL_SCROLL_MS");
    if (!ok)
      violation(
        `reading-is-a-reply drifted (ref=${READ_REF_WORDS} contact=${readMsOf("contact")} grokset=${readMsOf("grokset")})`,
        "readMsOf derives from body word census anchored at median 36 (contact 3889ms, grokset 14444ms), scroll boost readMsOf(id)/2, full-read reply re-fire guarded once-per-city + not reduced-motion, no training/sound in tick (#291)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("FORGETTING ONLY WHEN YOU SPEAK, readers decay (#292)", () => {
  /* Wave 132: decay materialised only on writes; scoreOf,
     queryBase and the learn-union read raw weights however old
     (shown/true 32x at 20 idle minutes, ranking flip at 176.9s
     never shown). Pure weightOf/decayFactor route all three
     readers; writers unchanged, fresh session identical. */
  it("factor/error/flip recomputed, three readers routed, one half-life", () => {
    const map = read("app/experimental/MapPage.tsx");
    const hl = Number(map.match(/LEARN_HALF_LIFE_MS = (\d+)/)?.[1]);
    const factor = (t: number) => Math.pow(0.5, t / hl);
    const table: [number, number][] = [
      [60000, 0.841], [240000, 0.5], [480000, 0.25],
      [720000, 0.125], [1200000, 0.03125],
    ];
    const err12 = 1.2 * (1 - factor(720000));
    const crossing = hl * Math.log2(0.55 / 0.33) / 1000;
    const rawGets = map.split(".weights.get(").length - 1;
    const ok =
      hl === 240000 &&
      table.every(([t, f]) => Math.abs(factor(t) - f) < 0.001) &&
      Math.abs(err12 - 1.05) < 0.001 && err12 > 0.64 &&
      Math.abs(crossing - 176.9) < 0.5 &&
      0.47 + 0.55 > 0.8 && 0.47 + 0.55 * factor(240000) < 0.8 &&
      map.split("240000").length - 1 === 1 &&
      map.includes("const LEARN_FORGET_EPS = 0.001;") &&
      map.includes("Math.pow(0.5, (now - at) / LEARN_HALF_LIFE_MS)") /* wave 133 supersede (#294): ageFactor one definition for weights+visits */ &&
      map.includes("Math.abs(weightOf(learn, key)) >= LEARN_FORGET_EPS") &&
      map.includes("learn ? weightOf(learn, `${id}>${cand}`) : 0") &&
      map.includes(".reduce((a, k) => a + weightOf(learn, k), 0)") &&
      map.includes("const decay = decayFactor(learn, now);") &&
      rawGets === 3 &&
      !map.includes("learn?.weights.get") &&
      !map.includes(".reduce((a, [, w]) => a + w, 0)");
    if (!ok)
      violation(
        `forgetting-only-when-you-speak returned (hl=${hl} err12=${err12} crossing=${crossing} rawGets=${rawGets})`,
        "weightOf/decayFactor route scoreOf, queryBase and the learn-union gate; LEARN_HALF_LIFE_MS named once, LEARN_FORGET_EPS gates pool+read, writers materialise via decayFactor (#292)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("MASS PRINTS ON COVER+COLOPHON, skill rows cite (#293)", () => {
  /* Wave 132: colophon dots binary over 3.2x mass (19/26 front
     pairs tied), cover contents titles flat (mean |delta| 176),
     skill rows flat 600 over 0..4 citations. Area ~ mass anchored
     at plate 4.6, --ink-w on lanes/finale (echo stylesheet still
     wins), skillRowW anchored Python 600. Nothing grows. */
  it("projection census, area law, ink tables recomputed", async () => {
    const {
      CITY_MASS, COLOPHON_R_MAX, JOIN_ORDER, NODES, SKILLS,
      SKILL_MAX_REFS, SKILL_REFS, colophonHaloR, colophonR,
      inkW, skillRowW,
    } = await import("../../app/experimental/data");
    const exp = read("app/experimental/Experimental.tsx");
    const css = read("app/experimental/experimental.css");
    const phi0 = (15 * Math.PI) / 180, lam0 = (-42 * Math.PI) / 180;
    const zOf = (lat: number, lon: number) => {
      const phi = (lat * Math.PI) / 180;
      const dl = (lon * Math.PI) / 180 - lam0;
      return Math.sin(phi0) * Math.sin(phi) +
        Math.cos(phi0) * Math.cos(phi) * Math.cos(dl);
    };
    const front = NODES.filter((n) => zOf(n.lat, n.lon) > -0.05);
    const back = NODES.filter((n) => zOf(n.lat, n.lon) <= -0.05);
    const backMax = Math.max(...back.map((n) => CITY_MASS[n.id]));
    const frontInk = front.reduce((a, n) =>
      a + Math.PI * colophonR(n.id) ** 2, 0);
    const monotone = (ids: string[], r: (id: string) => number) =>
      ids.every((a) => ids.every((b) =>
        CITY_MASS[a] <= CITY_MASS[b] || r(a) > r(b)));
    const skills = SKILLS.flatMap((g) => g.items);
    const dist = [0, 1, 2, 3, 4].map((c) => skills.filter((i) =>
      (SKILL_REFS.get(i)?.length ?? 0) === c).length);
    const lanes = exp.slice(exp.indexOf("function LanesPlate"),
      exp.indexOf("function IndexSection"));
    const ok =
      front.length === 8 && back.length === 6 &&
      COLOPHON_R_MAX === 4.6 &&
      colophonR("grokset") === 4.6 && colophonHaloR("grokset") === 10 &&
      Math.abs(colophonR("skillopt") - 4.53) < 0.01 &&
      Math.abs(colophonR("contact") - 2.57) < 0.01 &&
      front.every((n) => Math.abs(
        colophonR(n.id) ** 2 / CITY_MASS[n.id] - 4.6 ** 2) < 1e-9) &&
      monotone(front.map((n) => n.id), colophonR) &&
      monotone(back.map((n) => n.id),
        (id) => 2.4 * Math.sqrt(CITY_MASS[id] / backMax)) &&
      backMax === CITY_MASS.orchestrade &&
      Math.abs(2.4 * Math.sqrt(CITY_MASS.retention / backMax) - 1.7) < 0.01 &&
      frontInk < 367.5 && frontInk > 300 &&
      JOIN_ORDER.length === 12 &&
      inkW("grokset") === 800 && inkW("orchestrade") === 700 &&
      inkW("skills") === 650 && inkW("contact") === 525 &&
      exp.split('"--ink-w": inkW(id)').length - 1 === 2 &&
      lanes.includes('"--ink-w": inkW(id)') &&
      !lanes.includes("fontWeight") &&
      css.includes(".idx-lanes text{font-family:var(--mono);font-size:10.5px;fill:var(--muted);font-weight:var(--ink-w,400)}") &&
      css.includes("font-weight:var(--ink-w,600)") &&
      css.includes(".idx-lanes .lane-now-seg text{fill:var(--ink)}") &&
      !css.includes(".lane-now-seg text{fill:var(--ink);font-weight:700}") &&
      exp.includes("font-weight:${400 + 300 * t}") &&
      skills.length === 17 && SKILL_MAX_REFS === 4 &&
      dist.join(",") === "5,8,3,0,1" &&
      skillRowW("Python") === 600 &&
      skills.every((i) => skillRowW(i) ===
        400 + 50 * (SKILL_REFS.get(i)?.length ?? 0)) &&
      exp.includes("style={{ fontWeight: skillRowW(i) }}") &&
      exp.includes("r={colophonR(n.id)}") &&
      exp.includes("r={colophonHaloR(n.id)}") &&
      !exp.includes("r={n.plate ? 4.6 : 3.7}");
    if (!ok)
      violation(
        `mass-prints drifted (front=${front.length} back=${back.length} ink=${frontInk} dist=${dist})`,
        "colophon area ~ mass anchored 4.6/10 plate, back scaled to derived backMax, lanes/finale --ink-w var (echo wins), skillRowW 400+200*refs/SKILL_MAX_REFS anchored Python 600 (#293)",
        "app/experimental/data.ts",
      );
  });
});

describe("VISITS AGE LIKE WEIGHTS (#294, wave 133)", () => {
  /* Weights forgot in every reader (w132) but integer visit
     counts remembered all session: just-met ties older and
     score re-offers it (14/54 pairs), ancient counts allocate
     exploration forever. visitStep materialises per-visit
     ageing on the same half-life; visitsOf reads purely. */
  it("epsilon tie census + crossings + materialise equivalence recomputed", async () => {
    const { NODES, ENTRY_TOKENS, LINKS } =
      await import("../../app/experimental/data");
    const map = read("app/experimental/MapPage.tsx");
    const hl = Number(map.match(/LEARN_HALF_LIFE_MS = (\d+)/)?.[1]);
    const ordered = [...NODES].sort((a, b) => a.idx.localeCompare(b.idx));
    let sources = 0, slots = 0, multi = 0, pairs = 0, justWins = 0;
    let maxRange = 0;
    const census: Record<string, number> = {};
    for (const n of NODES) {
      if (n.id === "contact") continue;
      const mine = ENTRY_TOKENS.get(n.id)!;
      const linked = new Set(LINKS.flatMap(([a, b]) =>
        a === n.id ? [b] : b === n.id ? [a] : []));
      const pool = ordered
        .filter((m) => m.id !== n.id && m.id !== "skills" && m.id !== "contact")
        .map((m) => {
          let shared = 0;
          for (const t of ENTRY_TOKENS.get(m.id)!) if (mine.has(t)) shared += 1;
          return { id: m.id, shared, idx: ordered.indexOf(m) };
        })
        .filter((c) => c.shared >= 1)
        .sort((a, b) => b.shared - a.shared ||
          Number(linked.has(b.id)) - Number(linked.has(a.id)) ||
          a.idx - b.idx)
        .slice(0, 5)
        .map((c) => ({ id: c.id, prior: Math.min(1, 0.25 + 0.11 * c.shared) }))
        .sort((a, b) => b.prior - a.prior);
      const eps = pool.slice(2);
      if (!eps.length) continue;
      sources += 1; slots += eps.length;
      if (eps.length > 1) multi += 1;
      maxRange = Math.max(maxRange,
        Math.max(...eps.map((c) => c.prior)) -
        Math.min(...eps.map((c) => c.prior)));
      for (const c of eps) census[c.id] = (census[c.id] ?? 0) + 1;
      for (const just of eps) for (const older of eps) {
        if (just.id === older.id) continue;
        pairs += 1;
        if (just.prior > older.prior) justWins += 1;
      }
    }
    const f = (t: number) => Math.pow(0.5, t / hl);
    const cross = (n: number, m: number) => hl * Math.log2(n / m) / 60000;
    /* materialise equivalence: fixed visit times through the
       visitStep formula vs sum of per-visit decays */
    const times = [1000, 91000, 301000, 306000, 901000];
    let stored = 0, at = 0;
    for (const t of times) {
      if (at) stored *= f(t - at);
      stored += 1; at = t;
    }
    const now = 1501000;
    const viaStep = stored * f(now - at);
    const viaSum = times.reduce((a, t) => a + f(now - t), 0);
    const learnStepBody = map.slice(map.indexOf("function learnStep"),
      map.indexOf("function pruneStep") > 0
        ? map.indexOf("function pruneStep")
        : map.indexOf("function learnStep") + 3000);
    const sampledPath = map.slice(
      map.indexOf("if (deepLinkOpen.current || sampled)"),
      map.indexOf("} else {", map.indexOf("if (deepLinkOpen.current || sampled)")));
    const ok =
      hl === 240000 && map.split("240000").length - 1 === 1 &&
      sources === 12 && slots === 30 && multi === 9 &&
      census["ucsc-research"] === 6 && census["trustd"] === 5 &&
      census["grokset"] === 4 && census["algoverse"] === 1 &&
      pairs === 54 && justWins === 14 &&
      Math.abs(maxRange - 0.22) < 1e-6 &&
      /* effective counts: just-met 1.0 always beats older 1 aged */
      [60000, 240000, 1200000].every((t) => f(t) < 1) &&
      Math.abs(cross(3, 2) - 2.34) < 0.01 &&
      Math.abs(cross(2, 1) - 4.0) < 0.01 &&
      Math.abs(cross(3, 1) - 6.34) < 0.01 &&
      Math.abs(cross(5, 1) - 9.29) < 0.01 &&
      Math.abs(hl * Math.log2(1 / 0.001) / 60000 - 39.9) < 0.1 &&
      3 * f(39 * 60000) < 2 &&
      Math.abs(viaStep - viaSum) < 1e-12 &&
      /* global scaling preserves ordering (naive fix red) */
      [3, 2, 1].every((v, i, a) => i === 0 || a[i - 1] * 0.5 > v * 0.5) &&
      map.includes("visitsAt: number;") &&
      map.includes("visitsAt: 0,") &&
      map.includes("const ageFactor = (at: number, now = performance.now()) =>") &&
      map.includes("return ageFactor(learn.decayedAt, now);") &&
      map.includes("visitsOf(learn, a.id) - visitsOf(learn, b.id)") &&
      map.includes("const f = ageFactor(learn.visitsAt, now);") &&
      map.includes("learn.visitsAt = now;") &&
      map.includes("if (next < LEARN_FORGET_EPS) learn.visits.delete(k);") &&
      (map.match(/visitStep\(/g) || []).length === 3 &&
      map.includes("visitStep(learn, to, now);") &&
      sampledPath.includes("visitStep(learn.current, id, performance.now());") &&
      !sampledPath.includes("learnStep") &&
      learnStepBody.indexOf("const predicted") <
        learnStepBody.indexOf("visitStep(learn, to, now);") &&
      !map.includes("learn?.visits.get") &&
      !map.includes("learn.current.visits.set") &&
      !map.includes("learn.visits.set(to,");
    if (!ok)
      violation(
        `visits-age drifted (sources=${sources} slots=${slots} pairs=${pairs} justWins=${justWins} maxRange=${maxRange} viaStep=${viaStep} viaSum=${viaSum})`,
        "visits age on LEARN_HALF_LIFE_MS via ageFactor/visitsOf/visitStep at exactly learnStep+sampled sites, epsilon reads visitsOf, snapshot before visitStep, 240000 once (#294)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE HERO DOORS SAY WHERE THEY GO (#295, wave 133)", () => {
  /* Wave 103 (#234) labelled Index new-tab doors; hero/panel
     half left behind: 0/6 sites, 0/8 instances, two Paper
     doors identical names, 3 bare glyphs incl mailto Email.
     Mirror Index strings verbatim; pixels byte-identical. */
  it("hero/panel door census recomputed; label parity pinned", async () => {
    const map = read("app/experimental/MapPage.tsx");
    const exp = read("app/experimental/Experimental.tsx");
    const { NODES } = await import("../../app/experimental/data");
    const doors = NODES.filter((n) => n.link && n.id !== "contact");
    const papers = doors.filter((n) => n.link!.label === "Paper");
    const hosts = papers.map((n) => new URL(n.link!.href).hostname);
    const count = (s: string, sub: string) => s.split(sub).length - 1;
    const ok =
      doors.length === 3 && papers.length === 2 &&
      hosts.join(",") === "openreview.net,arxiv.org" &&
      /* 5 static _blank + 1 dynamic panel door = 6 sites,
         6 suffixes (5 static labels + 1 template) */
      count(map, 'target="_blank"') === 5 &&
      count(map, "opens in new tab") === 6 &&
      count(map, 'aria-label="Resume, opens in new tab"') === 1 &&
      count(map, 'aria-label="GitHub, opens in new tab"') === 2 &&
      count(map, 'aria-label="LinkedIn, opens in new tab"') === 2 &&
      map.includes('aria-label={sel.link.href.startsWith("mailto") ? undefined : `${sel.link.label} on ${new URL(sel.link.href).hostname.replace(/^www\\./, "")}, opens in new tab`}') &&
      !map.includes("openreview.net") && !map.includes("arxiv.org") &&
      /* cross-surface parity: one door, one name */
      exp.includes('aria-label="Resume, opens in new tab"') &&
      exp.includes('aria-label="GitHub, opens in new tab"') &&
      exp.includes('aria-label="LinkedIn, opens in new tab"') &&
      /* 3 menu glyphs aria-hidden, none bare; mailto unlabelled */
      count(map, '<span aria-hidden="true">↗</span>') === 3 &&
      !map.includes("GitHub ↗") && !map.includes("LinkedIn ↗") &&
      !map.includes("Email ↗") &&
      !/<a href=\{EMAIL_HREF\}[^>]*aria-label/.test(map);
    if (!ok)
      violation(
        `hero-door labels drifted (blank=${count(map, 'target="_blank"')} suffixes=${count(map, "opens in new tab")} glyphs=${count(map, '<span aria-hidden="true">↗</span>')} hosts=${hosts})`,
        "hero/panel new-tab doors carry Index-identical labels (5 static + host-derived panel template, mailto fenced, no hardcoded host), 3 menu glyphs aria-hidden (#295)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE WORLD DRAINS, THE NAME STAYS (#296, reel 26)", () => {
  /* Reel 26 page transitions: route changes were hard cuts and no
     door existed either way. Cross-document VT opt-in + drain/flood
     in globals (loads on both routes), name shared element, one
     plain-<a> door per nav surface (document navigation is what
     fires it; <Link> SPA nav would not). */
  it("VT opt-in, drain/flood, shared name, exactly-one doors pinned", () => {
    const globals = read("app/globals.css");
    const css = read("app/experimental/experimental.css");
    const map = read("app/experimental/MapPage.tsx");
    const header = read("components/sections/hero.tsx");
    const count = (s: string, sub: string) => s.split(sub).length - 1;
    const ok =
      globals.includes("@view-transition") &&
      globals.includes("navigation: auto") &&
      count(globals, "@keyframes fluid-drain") === 1 &&
      count(globals, "@keyframes fluid-flood") === 1 &&
      globals.includes("::view-transition-old(root)") &&
      globals.includes("::view-transition-new(root)") &&
      /* drain and flood share centre + radius so the world leaves
         and returns through the same point */
      count(globals, "circle(125% at 50% 45%)") === 2 &&
      count(globals, "circle(0% at 50% 45%)") === 2 &&
      count(globals, "620ms cubic-bezier(0.22, 1, 0.36, 1)") === 2 &&
      /* one shared name, named once per route */
      count(globals, "view-transition-name: berat-name") === 1 &&
      count(css, "view-transition-name:berat-name") === 1 &&
      globals.includes("::view-transition-group(berat-name)") &&
      /* reduced motion kills every VT animation */
      /prefers-reduced-motion: reduce\) \{\s*::view-transition-old\(root\)/.test(globals) &&
      /* exactly one Classic door per experimental nav surface
         (desktop links + phone menu), plain <a>, quiet register */
      count(map, '<a href="/" className="nav-index nav-classic">Classic</a>') === 1 &&
      count(map, '<span className="m-label">Classic</span>') === 1 &&
      /* exactly one Experimental door on the root masthead */
      count(header, '<a href="/experimental" className="journey-experimental-door">Experimental</a>') === 1 &&
      !header.includes("next/link") &&
      globals.includes("[data-hero-name-fallback]");
    if (!ok)
      violation(
        `page-transition drifted (optin=${globals.includes("navigation: auto")} drain=${count(globals, "@keyframes fluid-drain")} names=${count(globals, "view-transition-name: berat-name")}/${count(css, "view-transition-name:berat-name")} classic=${count(map, "nav-classic")} door=${count(header, "journey-experimental-door")})`,
        "cross-document VT: @view-transition navigation:auto + fluid-drain/flood 620ms same centre/radius + berat-name named once per route + RM kill + one plain-<a> Classic door per nav surface and one Experimental door in root hero meta, fallback name band named (#296)",
        "app/globals.css",
      );
  });
});

describe("THE SEAM HANDS OFF, THE PORTRAIT CONDENSES (#297, reel 26)", () => {
  /* Reel 26 section/media: hero->Index stacked, portrait arrived
     flat. Fluid recedes on hero exit (scale/translate compose with
     parallax transform + load-in), cover unclips (clip only, prose
     never hidden, -48px inset so plate shadow survives rest),
     portrait bands condense faint-first dense-last with ranges
     staggered by density rank. */
  it("recede/unclip/condense ranges recomputed and pinned", () => {
    const css = read("app/experimental/experimental.css");
    const count = (s: string, sub: string) => s.split(sub).length - 1;
    /* band ranges: start 8*i, end 38+8*i — monotone in density */
    const bands = [...css.matchAll(/pre\.ascii \.a(\d)\{animation-range:entry (\d+)% entry (\d+)%\}/g)]
      .map((m) => [Number(m[1]), Number(m[2]), Number(m[3])]);
    const ok =
      css.includes(".mapsec{view-timeline-name:--hero-exit}") &&
      css.includes("animation:fluid-recede linear both,unslop-globe 1s ease-out backwards") &&
      css.includes("animation-timeline:--hero-exit,auto") &&
      css.includes("animation-range:exit 0% exit 100%,normal") &&
      css.includes("to{scale:.9;translate:0 7vh;opacity:.3}") &&
      css.includes("animation:cover-unclip linear both") &&
      css.includes("from{clip-path:inset(9% -48px -48px -48px);translate:0 34px}") &&
      css.includes("to{clip-path:inset(-48px);translate:0 0}") &&
      /* cover carries prose: clip/translate only, never opacity */
      !/cover-unclip\{[^}]*opacity/.test(css) &&
      css.includes(".plate-fig{view-timeline-name:--portrait}") &&
      count(css, "@keyframes band-condense") === 1 &&
      bands.length === 7 &&
      bands.every(([i, a, b]) => a === 8 * i && b === 38 + 8 * i) &&
      /* gated: supports + no-preference + print static */
      css.includes("@supports (animation-timeline:view())") &&
      css.includes(".globe-layer,.idx-cover,pre.ascii span{animation:none}");
    if (!ok)
      violation(
        `seam/portrait drifted (bands=${JSON.stringify(bands)} recede=${css.includes("fluid-recede")} unclip=${css.includes("cover-unclip")})`,
        "hero exit recedes fluid (scale .9/7vh/.3, compositor props composing with parallax+load-in), cover unclips clip-only with -48px rest inset, portrait bands condense entry 8i%..38+8i% faint-first dense-last, supports/RM/print gated (#297)",
        "app/experimental/experimental.css",
      );
  });
});

describe("ONE SUN IN THE FLUID (#298, wave 134)", () => {
  /* The fluid lit itself from five directions (diffuse 3.75deg,
     sheen 3.28deg, env azure 8.17deg off LIGHT_DIR, plus a SE sun
     97.4deg away glinting facets the canonical sun leaves dark)
     while every cast shadow/city face/solar obeyed LIGHT_DIR.
     Diffuse/spec/env/sheen now share LIGHT_DIR exactly, SE sun
     deleted, tip floor sun-gated, 5 canvas offsets sun-aligned
     magnitude-preserving. Declared rest change, A/B judged. */
  it("one literal light direction = LIGHT_DIR, offsets + tip floor recomputed", () => {
    const fluid = fluidSrc();
    const map = mapSrc();
    const sun = map.match(/const LIGHT_DIR = \{ x: (-?[\d.]+), y: (-?[\d.]+), z: (-?[\d.]+) \}/);
    const dirs = [...fluid.matchAll(/normalize\(vec3\((-?[\d.]+), (-?[\d.]+), (-?[\d.]+)\)\)/g)]
      .map((m) => [Number(m[1]), Number(m[2]), Number(m[3])]);
    const ratio = 0.621 / 0.451;
    const offsets: [number, number, number][] = [
      [0.312, 0.43, 0.5315], [0.36, 0.495, 0.6122],
      [0.316, 0.435, 0.5374], [0.393, 0.541, 0.6685],
      [0.151, 0.207, 0.2561],
    ];
    const floor = (dif: number) => 0.1 * dif / 0.641;
    const ok =
      !!sun &&
      /* exactly the diffuse/env/sheen literals, all the one sun */
      dirs.length === 3 &&
      dirs.every((d) =>
        Math.abs(d[0] - Number(sun[1])) < 1e-9 &&
        Math.abs(d[1] - Number(sun[2])) < 1e-9 &&
        Math.abs(d[2] - Number(sun[3])) < 1e-9) &&
      !/\bL2\b/.test(fluid) && !fluid.includes("spec2") &&
      Math.abs(ratio - 1.3769) < 0.001 &&
      offsets.every(([x, y, mag]) =>
        Math.abs(y / x - ratio) < 0.01 &&
        Math.abs(Math.hypot(x, y) / mag - 1) < 0.01) &&
      map.includes("cx - R * 0.312, cy - R * 0.43") &&
      map.includes("ctx.ellipse(cx - R * 0.36, cy - R * 0.495") &&
      map.includes("ctx.arc(tx + dr * 0.151, ty + dr * 0.207") &&
      map.includes("tx - dr * 0.316, ty - dr * 0.435") &&
      map.includes("dx - dr * 0.393, dy - dr * 0.541") &&
      fluid.includes("0.10 * dif / 0.641") &&
      floor(0) === 0 && Math.abs(floor(0.641) - 0.1) < 1e-12 &&
      Math.abs(floor(1) - 0.156) < 0.001;
    if (!ok)
      violation(
        `fluid suns drifted (dirs=${JSON.stringify(dirs)} sun=${sun?.slice(1)} ratio=${ratio.toFixed(4)})`,
        "one sun: diffuse/spec/env/sheen all normalize(vec3(-0.451, 0.621, 0.641))=LIGHT_DIR, no SE sun/spec2, tip floor 0.10*dif/0.641, canvas offsets sun-aligned ratio 1.3769 magnitude-preserving in Ferrofluid.ts/MapPage.tsx (#298)",
        "app/experimental/Ferrofluid.ts",
      );
  });
});

describe("BREATHING PAYS ITS FILM (#299, wave 134)", () => {
  /* baseAmp breathes +-0.05*sin(t*0.5) (+-11.9% spike volume)
     from nowhere; disc spike volume V=0.273, dV=0.0324 (MC,
     visc-invariant). Dome film (volume 0.6*pi) repays anti-phase
     K=0.0172 on the r<1 branch only; skirt/silhouette exact. */
  it("K*0.6pi=dV, branch-only scale, phase locked to baseAmp", () => {
    const fluid = fluidSrc();
    const k = fluid.match(/\* \(1\.0 - ([\d.]+) \* sin\(t \* 0\.5\)\)/);
    const amp = fluid.match(/mix\(0\.30, 0\.42, uVisc\) \+ ([\d.]+) \* sin\(t \* 0\.5\)/);
    const domeVol = 0.6 * Math.PI;
    const ok =
      !!k && !!amp &&
      Math.abs(Number(k[1]) * domeVol / 0.0324 - 1) < 0.01 &&
      Number(amp[1]) === 0.05 &&
      fluid.includes("float dome = r < 1.0 ? sqrt(max(0.0, 1.0 - r * r)) * 0.9") &&
      /* skirt line carries no breathing scale */
      /: -\(r - 1\.0\) \* 1\.7;/.test(fluid) &&
      !/-\(r - 1\.0\) \* 1\.7[^;]*sin/.test(fluid) &&
      /* centre anti-phase amplitude ~5px at R=340, rim exact */
      Math.abs(0.9 * Number(k[1]) - 0.0155) < 0.0005;
    if (!ok)
      violation(
        `breathing repayment drifted (K=${k?.[1]} repaid=${k ? (Number(k[1]) * domeVol).toFixed(4) : "?"} amp=${amp?.[1]})`,
        "dome r<1 branch *(1.0 - 0.0172*sin(t*0.5)) repaying dV=0.0324 (K*0.6pi), skirt -(r-1.0)*1.7 unscaled, baseAmp 0.05*sin(t*0.5) phase-locked in Ferrofluid.ts (#299); never retune K, kill whole if jelly",
        "app/experimental/Ferrofluid.ts",
      );
  });
});

describe("THE DENOMINATOR GRADES THE SHOWN HAND (#300, wave 135)", () => {
  /* Wave 123 graded the shown hand but the softmax denominator
     still summed over the whole retrieved pool (<=5) while
     deltas land only on shown+pick: ungraded cities held mass
     nobody could win, every pick injected net eta*p_ungraded
     phantom weight (117/182 directed picks at rest, median
     +0.154 at eta 0.55), forgetting the only drain. Prune had
     the same leak against chipShares' renormalised widths;
     second prunes overstated |delta| median 0.150. Exps now
     live only on the graded set; pruneStep takes the shown
     hand at commit time. Pool<=3 sources bit-identical.
     Failures: graded filter dropped, pick excluded, shown arg
     dropped, survivors-after-removal denominator. */
  it("injection census recomputed; graded exps + shown prune pinned", async () => {
    const { NODES, ENTRY_TOKENS, LINKS } =
      await import("../../app/experimental/data");
    const map = read("app/experimental/MapPage.tsx");
    const ordered = [...NODES].sort((a, b) => a.idx.localeCompare(b.idx));
    const poolOf = (id: string) => {
      if (id === "contact")
        return [{ id: "skillopt", prior: 0.4 }, { id: "skills", prior: 0.28 }];
      const mine = ENTRY_TOKENS.get(id)!;
      const linked = new Set(LINKS.flatMap(([a, b]) =>
        a === id ? [b] : b === id ? [a] : []));
      return ordered
        .filter((m) => m.id !== id && m.id !== "skills" && m.id !== "contact")
        .map((m) => {
          let shared = 0;
          for (const t of ENTRY_TOKENS.get(m.id)!) if (mine.has(t)) shared += 1;
          return { id: m.id, shared, idx: ordered.indexOf(m) };
        })
        .filter((c) => c.shared >= 1)
        .sort((a, b) => b.shared - a.shared ||
          Number(linked.has(b.id)) - Number(linked.has(a.id)) ||
          a.idx - b.idx)
        .slice(0, 5)
        .map((c) => ({ id: c.id, prior: Math.min(1, 0.25 + 0.11 * c.shared) }));
    };
    const predict = (id: string) => {
      const scored = poolOf(id)
        .map((c) => ({ ...c, score: c.prior }))
        .sort((a, b) => b.score - a.score || b.prior - a.prior);
      if (scored.length <= 2) return scored.map((c) => c.id);
      const eps = scored.slice(2).sort((a, b) =>
        b.score - a.score)[0];
      return [...scored.slice(0, 2).map((c) => c.id), eps.id];
    };
    const softmax = (pool: { id: string; prior: number }[],
        set: Set<string>) => {
      const peak = Math.max(...pool.map((c) => c.prior));
      const exps = pool.map((c) =>
        set.has(c.id) ? Math.exp(c.prior - peak) : 0);
      const tot = exps.reduce((a, b) => a + b, 0);
      return new Map(pool.map((c, i) => [c.id, exps[i] / tot]));
    };
    const eta = 0.55;
    const poolSizes = NODES.map((n) => poolOf(n.id).length);
    let picks = 0, injected = 0, poolPicks = 0, poolInjected = 0;
    let maxNet = 0, maxGradedNet = 0, smallIdentical = true;
    const poolNets: number[] = [], ratios: number[] = [];
    const pruneRatios: number[] = [], secondOver: number[] = [];
    let shownSlots = 0;
    for (const n of NODES) {
      const pool = poolOf(n.id);
      const shown = predict(n.id);
      shownSlots += shown.length;
      const pPool = softmax(pool, new Set(pool.map((c) => c.id)));
      const pShown = softmax(pool, new Set(shown));
      for (const id of shown)
        pruneRatios.push(pShown.get(id)! / pPool.get(id)!);
      if (shown.length === 3)
        for (const gone of shown) {
          const survivors = shown.filter((id) => id !== gone);
          const pTwo = softmax(pool, new Set(survivors));
          for (const id of survivors)
            secondOver.push(Math.abs(
              -eta * (1 - pPool.get(id)!) + eta * (1 - pTwo.get(id)!)));
        }
      for (const to of ordered.map((m) => m.id)) {
        if (to === n.id) continue;
        picks += 1;
        const ext = pool.some((c) => c.id === to)
          ? pool : [...pool, { id: to, prior: 0.1 }];
        const graded = new Set([...shown, to]);
        const pOld = softmax(ext, new Set(ext.map((c) => c.id)));
        const pNew = softmax(ext, graded);
        let netOld = 0, netNew = 0;
        for (const c of ext) {
          const d = (p: Map<string, number>) => c.id === to
            ? eta * (1 - p.get(c.id)!)
            : shown.includes(c.id) ? -eta * p.get(c.id)! : 0;
          netOld += d(pOld); netNew += d(pNew);
          if (pool.length <= 3 && d(pOld) !== d(pNew))
            smallIdentical = false;
        }
        if (netOld > 1e-12) injected += 1;
        maxNet = Math.max(maxNet, netOld);
        maxGradedNet = Math.max(maxGradedNet, Math.abs(netNew));
        if (pool.some((c) => c.id === to)) {
          poolPicks += 1;
          if (netOld > 1e-12) poolInjected += 1;
          poolNets.push(netOld);
          ratios.push(pNew.get(to)! / pOld.get(to)!);
        }
      }
    }
    const upperMed = (xs: number[]) =>
      [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
    const med = (xs: number[]) => {
      const s = [...xs].sort((a, b) => a - b);
      return s.length % 2 ? s[(s.length - 1) / 2]
        : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
    };
    const step = map.slice(map.indexOf("function learnStep("),
      map.indexOf("/* PRUNE THE CHIPS"));
    const prune = map.slice(map.indexOf("function pruneStep("),
      map.indexOf("function chipShares("));
    const ok =
      poolSizes.filter((x) => x === 5).length === 9 &&
      poolSizes.filter((x) => x === 3).length === 3 &&
      poolSizes.filter((x) => x === 2).length === 2 &&
      shownSlots === 40 && picks === 182 && injected === 117 &&
      poolPicks === 58 && poolInjected === 45 &&
      Math.abs(upperMed(poolNets) - 0.103) < 0.002 &&
      Math.abs(maxNet - 0.206) < 0.002 && maxGradedNet < 1e-12 &&
      Math.abs(upperMed(ratios) - 1.23) < 0.01 &&
      Math.abs(Math.max(...ratios) - 1.60) < 0.01 &&
      Math.abs(med(pruneRatios) - 1.48) < 0.01 &&
      secondOver.length === 72 &&
      Math.abs(med(secondOver) - 0.150) < 0.002 &&
      Math.abs(Math.max(...secondOver) - 0.188) < 0.002 &&
      smallIdentical &&
      step.includes("pool[i].id === to || predicted.includes(pool[i].id)") &&
      step.includes("? Math.exp(v - peak) : 0);") &&
      step.includes("eta * (1 - p)") && step.includes("-eta * p") &&
      prune.includes("shown: readonly string[])") &&
      prune.includes("exps[shown.indexOf(to)]") &&
      prune.includes("const delta = -correctStep(learn) * (1 - p);") &&
      (map.match(/pruneStep\(learn\.current, from, to, performance\.now\(\), targets\)/g) || []).length === 1 &&
      (map.match(/pruneStep\(/g) || []).length === 2;
    if (!ok)
      violation(
        `denominator grades unshown cities (picks=${picks} injected=${injected} poolInj=${poolInjected}/${poolPicks} maxNet=${maxNet.toFixed(3)} gradedNet=${maxGradedNet} secondMed=${med(secondOver).toFixed(3)})`,
        "exps only on graded set (pick + predicted) in learnStep, pruneStep(..., shown) with commitPrune passing targets, delta formulas unchanged in MapPage.tsx (#300)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("PRINTED WINDOWS KEEP THE CALENDAR (#301, wave 135)", () => {
  /* Index skyline windows obeyed neither hero law: voice
     (r+c+i)%4 gave 7/56 lit azure (12.5%) against the hero's
     50/50 human/model, 8/14 entries zero azure; lit fraction
     calendar-blind (departed 22/45 vs live 34/65, GenPlay
     ended 2026.67 at 83% lit, live Tutor 20%). Voice is
     parity (27/56 azure, superset), brightness carries
     popLife ruin at the authored present: human h=life,
     model m=0.35+0.65*life (occH/occM forms), full ruin
     0.62/0.753, seven live/open/finale exactly 1, hero
     byte-identical, districts keep %4 and no vars.
     Failures: %2 back to %4, fence dropped, h/m swapped or
     flattened, svg vars dropped. Twinkle + printedSkyline
     pins survive verbatim. */
  it("window census + ruin table recomputed; voice/vars/css pinned", async () => {
    const { NODES, PRINTED_RUIN, PRINTED_SLOT, printedSkyline,
      printedTowerW, printedWinOf } =
      await import("../../app/experimental/data");
    const map = read("app/experimental/MapPage.tsx");
    const exp = read("app/experimental/Experimental.tsx");
    const css = stripComments(read("app/experimental/experimental.css"));
    const popRuin = map.match(/POP_RUIN = ([\d.]+)/);
    let lit = 0, azure2 = 0, azure4 = 0;
    for (const n of NODES) {
      let seed = Math.abs(Math.round(n.lat * 131 + n.lon * 17)) + 7;
      const rand = () => {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        return seed / 2147483648;
      };
      const heights = printedSkyline(n);
      const startX = (248 - PRINTED_SLOT * heights.length) / 2;
      const towers = heights.map((h, i) => {
        const tw = printedTowerW(h);
        return { x: startX + i * PRINTED_SLOT + (PRINTED_SLOT - tw) / 2,
          w: tw, h, tone: Math.floor(rand() * 3) };
      });
      towers.forEach((t, i) => {
        const tier = t.h >= 32;
        const tierH = tier ? t.h * 0.4 : 0;
        const tierW = t.w * 0.66;
        const tierX = t.x + (t.w - tierW) / 2;
        const bodyY = 52 - t.h + tierH;
        const rows = Math.floor((t.h - 8) / 7);
        const cols = Math.max(1, Math.floor((t.w - 4) / 6));
        for (let r = 0; r < rows; r++)
          for (let c = 0; c < cols; c++) {
            const isLit = rand() > 0.42;
            const wx = t.x + 3 + c * 6;
            const wy = 52 - t.h + 5 + r * 7;
            if (!isLit || (tier && wy < bodyY &&
                (wx < tierX + 1 || wx + 2.6 > tierX + tierW - 1)))
              continue;
            lit += 1;
            if ((r + c + i) % 2 === 0) azure2 += 1;
            if ((r + c + i) % 4 === 0) azure4 += 1;
          }
      });
    }
    const byId = new Map(NODES.map((n) => [n.id, n]));
    const win = (id: string, year?: number) =>
      printedWinOf(byId.get(id)!, year);
    const live = ["skillopt", "grokset", "education", "orchestrade",
      "tutor", "skills", "contact"];
    const ok =
      lit === 56 && azure4 === 7 && azure2 === 27 &&
      azure2 / lit > 0.4 && azure2 / lit < 0.6 &&
      !!popRuin && Number(popRuin[1]) === PRINTED_RUIN &&
      live.every((id) => win(id).h === 1 && win(id).m === 1) &&
      Math.abs(win("genplay").h - 0.7323) < 0.001 &&
      Math.abs(win("genplay").m - 0.8260) < 0.001 &&
      Math.abs(win("ucsc-research").h - 0.6204) < 0.001 &&
      Math.abs(win("vitae").m - 0.7533) < 0.001 &&
      ["algoverse", "retention", "trustd", "discord"].every((id) =>
        Math.abs(win(id).h - 0.62) < 1e-9 &&
        Math.abs(win(id).m - 0.753) < 1e-9) &&
      /* fence: open/finale never ruin, even past the present */
      win("grokset", 2027.5).h === 1 && win("skills", 2027.5).h === 1 &&
      Math.abs(win("genplay", 2027.5).h - 0.62) < 1e-9 &&
      exp.includes("(r + c + i) % (node ? 2 : 4) === 0") &&
      exp.includes("const win = node ? printedWinOf(node) : null;") &&
      exp.includes('"--win-h": win.h, "--win-m": win.m') &&
      css.includes(".idx-skyline .sky-win{fill-opacity:var(--win-h,1)}") &&
      css.indexOf(".idx-skyline .sky-win-g{fill-opacity:var(--win-m,1)}") >
        css.indexOf(".idx-skyline .sky-win{fill-opacity:var(--win-h,1)}") &&
      /\.idx-skyline \.sky-win\{fill:#124d96;animation:none;opacity:1\}/.test(css);
    if (!ok)
      violation(
        `printed windows drifted (lit=${lit} azure2=${azure2} azure4=${azure4} genplay=${JSON.stringify(win("genplay"))})`,
        "voice parity for entries (%2, districts %4), printedWinOf ruin factors as --win-h/--win-m fill-opacity vars, PRINTED_RUIN=POP_RUIN=0.62, open/finale fenced in data.ts/Experimental.tsx/experimental.css (#301)",
        "app/experimental/data.ts",
      );
  });
});

describe("STRONGEST ANSWER NEVER DROPS AN OCTAVE (wave 136, #302)", () => {
  it("ceiling saturates: 1/16 crossing, ordering preserved, 15/16 fold-identical", async () => {
    const { EVIDENCE_ARCS, CITY_MASS } = await import("../../app/experimental/data");
    const src = read("app/experimental/MapPage.tsx");
    const ceil = Number(src.match(/ECHO_CEIL_HZ = ([\d.]+)/)?.[1]);
    const base = Number(src.match(/PLUCK_BASE_HZ = ([\d.]+)/)?.[1]);
    const fire = Number(src.match(/PLUCK_FIRE_PX = ([\d.]+)/)?.[1]);
    const max = Number(src.match(/PLUCK_MAX_PX = ([\d.]+)/)?.[1]);
    const directed = EVIDENCE_ARCS.flatMap((a) => [
      { from: a.a, to: a.b, shared: a.shared }, { from: a.b, to: a.a, shared: a.shared }]);
    const f1 = (id: string, s: number) => base * Math.pow(2, CITY_MASS[id] ?? 0.5) * Math.sqrt(1 + s / fire);
    const cap = (id: string, sh: number, s: number) => Math.min(f1(id, s) * Math.pow(2, sh / 12), ceil);
    const fold = (id: string, sh: number, s: number) => { const f = f1(id, s) * Math.pow(2, sh / 12); return f > ceil ? f / 2 : f; };
    /* crossing stretch where raw answer hits ceiling, per directed partner */
    const crossings = directed.map((d) => {
      const k = ceil / (base * Math.pow(2, CITY_MASS[d.from] ?? 0.5) * Math.pow(2, d.shared / 12));
      return fire * (k * k - 1);
    }).sort((a, b) => a - b);
    let laws = directed.length === 16 && ceil === 990 &&
      Math.abs(crossings[0] - 85.7) < 0.5 && crossings[1] > max &&
      Math.abs(crossings[1] - 153.3) < 0.5 && Math.abs(crossings[2] - 169.0) < 0.5;
    for (let s = fire; s <= max; s += 4) {
      for (const d of directed) {
        const ans = cap(d.from, d.shared, s);
        if (!(ans >= f1(d.from, s) - 1e-9 && ans <= ceil)) laws = false;
        if (s > fire && ans < cap(d.from, d.shared, s - 4) - 1e-9) laws = false;
        const same = Math.abs(ans - fold(d.from, d.shared, s)) < 1e-9;
        const foldedOne = d.from === "grokset" && d.to === "algoverse" && s > crossings[0];
        if (same === foldedOne) laws = false;
      }
      /* within-source pitch sorted by shared (no inversion) */
      for (const d of directed) for (const e of directed)
        if (d.from === e.from && d.shared > e.shared &&
            cap(d.from, d.shared, s) < cap(e.from, e.shared, s) - 1e-9) laws = false;
    }
    const table = Math.abs(cap("grokset", 8, 56) - 880.0) < 0.5 &&
      cap("grokset", 8, 112) === 990 && cap("grokset", 8, 140) === 990 &&
      Math.abs(cap("grokset", 4, 140) - 924.0) < 0.5 &&
      Math.abs(f1("grokset", 140) - 733.4) < 0.5;
    const pins = src.includes("return Math.min(f, ECHO_CEIL_HZ);") &&
      !src.includes("ECHO_FOLD_HZ") &&
      src.split("echoHz(f1, partner.shared)").length === 2 &&
      src.includes("dataset.pluckEcho");
    if (!laws || !table || !pins)
      violation(
        `octave-drop returned (laws=${laws} table=${table} pins=${pins} crossings=${crossings.slice(0,3).map((c)=>c.toFixed(1))})`,
        "echo answer saturates at ECHO_CEIL_HZ=990, never folds: answer >= source, <= ceiling, monotonic, shared-ordered, 15/16 fold-identical in MapPage.tsx (#302)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("ONE SCALE FOR THE FIGURE (wave 136, #303)", () => {
  it("track=40% cells {8,36,4,17}, likes anchor, one datum definition", async () => {
    const { ENGAGEMENT_FIG, figCells, figRow, REPLY_DECAY } =
      await import("../../app/experimental/data");
    const data = read("app/experimental/data.ts");
    const exp = read("app/experimental/Experimental.tsx");
    const cells = [figCells(ENGAGEMENT_FIG.likes, 38), figCells(ENGAGEMENT_FIG.replies, 38),
      figCells(ENGAGEMENT_FIG.likes, 18), figCells(ENGAGEMENT_FIG.replies, 18)];
    let scale = ENGAGEMENT_FIG.full === 40 && ENGAGEMENT_FIG.full > ENGAGEMENT_FIG.replies &&
      JSON.stringify(cells) === "[8,36,4,17]" && REPLY_DECAY === 0.625;
    for (const track of [38, 18]) for (const pct of [ENGAGEMENT_FIG.likes, ENGAGEMENT_FIG.replies])
      if (Math.abs(figCells(pct, track) / track * ENGAGEMENT_FIG.full - pct) >
          ENGAGEMENT_FIG.full / (2 * track) + 1e-9) scale = false;
    const rows = figRow("LIKES", ENGAGEMENT_FIG.likes, 38).length === 54 &&
      figRow("REPLIES", ENGAGEMENT_FIG.replies, 38).length === 55 &&
      figRow("LIKES", ENGAGEMENT_FIG.likes, 18).length === 34 &&
      figRow("REPLIES", ENGAGEMENT_FIG.replies, 18).length === 35 &&
      figRow("REPLIES", ENGAGEMENT_FIG.replies, 38).includes("\u00b7\u00b7  \u221237.5%");
    const pins = data.includes("export const ENGAGEMENT_FIG = { full: 40, likes: 8.3, replies: 37.5 } as const;") &&
      data.includes("Math.round(track * pct / ENGAGEMENT_FIG.full)") &&
      data.includes("export const REPLY_DECAY = 1 - ENGAGEMENT_FIG.replies / 100;") &&
      data.includes("8.3% fewer likes") && data.includes("37.5% fewer replies") &&
      exp.includes('figRow("LIKES", ENGAGEMENT_FIG.likes, 38)') &&
      exp.includes('figRow("REPLIES", ENGAGEMENT_FIG.replies, 18)') &&
      exp.includes("(track = 40%)") &&
      !/\u2593{4,}/.test(exp);
    if (!scale || !rows || !pins)
      violation(
        `figure scale drifted (scale=${scale} rows=${rows} pins=${pins} cells=${cells})`,
        "one axis track=40%: ENGAGEMENT_FIG {40,8.3,37.5}, cells round(track*pct/40)={8,36,4,17}, likes anchor, figRow-rendered (no hand-counted bars), caption axis, REPLY_DECAY derives (#303)",
        "app/experimental/data.ts",
      );
  });
});

describe("SATELLITE GRADIENTS OBEY THE SUN (wave 137, #304)", () => {
  /* The panel/bus linear gradients were the only fixed-axis
     shading left: rot saturates +-0.45 (sweeping through 0 at
     the centre crossing since wave 139 #310), so panel axis sat
     +4.24/-47.32deg and bus +22.68/-28.89deg off SUN_SHADOW,
     worst (-47.32) in the parked/RM load frame. Counter-rotate
     onto SUN_SHADOW; stops/lengths/centres unchanged so mean
     colour is preserved. Slate-bus pin survives verbatim. */
  it("axis error 0 at both leans, stops/lengths anchored", () => {
    const map = read("app/experimental/MapPage.tsx");
    const ld = map.match(/LIGHT_DIR = \{ x: (-?[\d.]+), y: (-?[\d.]+)/);
    const sun = Math.atan2(Number(ld![2]), -Number(ld![1]));
    const deg = (r: number) => r * 180 / Math.PI;
    const oldErr = [Math.atan2(14, 22) + 0.45 - sun,
      Math.atan2(14, 22) - 0.45 - sun,
      Math.atan2(16, 13) + 0.45 - sun,
      Math.atan2(16, 13) - 0.45 - sun].map(deg);
    const before = Math.abs(oldErr[0] - 4.24) < 0.01 &&
      Math.abs(oldErr[1] + 47.32) < 0.01 &&
      Math.abs(oldErr[2] - 22.68) < 0.01 &&
      Math.abs(oldErr[3] + 28.89) < 0.01;
    /* new local axis sunA = sun - rot; screen axis sunA + rot = sun */
    const after = [0.45, -0.45].every((rot) =>
      Math.abs(deg(sun - rot + rot - sun)) < 1e-9);
    const stops = ["#3f517a", "#2b3b5e", "#1c2844",
      "#8ba3c9", "#5d739c", "#3c4e73"].every((h) => map.includes(h));
    const pins = map.includes(
        "const sunA = Math.atan2(SUN_SHADOW.y, SUN_SHADOW.x) - rot;") &&
      map.includes("px + 11 - Math.hypot(11, 7) * sunX") &&
      map.includes("-Math.hypot(6.5, 8) * sunX") &&
      !map.includes("createLinearGradient(px, -7, px + 22, 7)") &&
      !map.includes("createLinearGradient(-6.5, -8, 6.5, 8)") &&
      Math.abs(Math.hypot(11, 7) - 13.0384) < 0.001 &&
      Math.abs(Math.hypot(6.5, 8) - 10.3078) < 0.001;
    if (!before || !after || !stops || !pins)
      violation(
        `satellite gradients off-sun (before=${before} after=${after} stops=${stops} pins=${pins} oldErr=${oldErr.map((e) => e.toFixed(2))})`,
        "counter-rotate panel/bus gradient axes onto SUN_SHADOW (sunA = atan2(SUN_SHADOW.y,SUN_SHADOW.x) - rot, hypot half-lengths, stops unchanged) in MapPage.tsx drawSat (#304)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("BEACON + DISH ANCHORS RIDE THE ROTATION (wave 137, #305)", () => {
  /* Beacon dot local (0,-13.4), glow emitted unrotated: centre
     5.979*sc px off the dot (39.9% of glow radius) 100% of the
     time at the saturated leans (rot sweeps through 0 at the
     centre crossing since wave 139 #310; anchors exact at
     every lean). Dish tip local (0,17.4),
     beam origin assumed unrotated: 7.81*sc off. Both anchors
     now rotate with the bus (dish x sign is negative: local
     +y rotates toward -x for positive rot). */
  it("anchor offsets 0 at both leans, old offsets documented", () => {
    const map = read("app/experimental/MapPage.tsx");
    const off = (lx: number, ly: number, rot: number,
        ax: number, ay: number) => Math.hypot(
      lx * Math.cos(rot) - ly * Math.sin(rot) - ax,
      lx * Math.sin(rot) + ly * Math.cos(rot) - ay);
    let ok = true;
    for (const rot of [0.45, -0.45]) {
      if (off(0, -13.4, rot, 13.4 * Math.sin(rot),
          -13.4 * Math.cos(rot)) > 1e-9) ok = false;
      if (off(0, 17.4, rot, -17.4 * Math.sin(rot),
          17.4 * Math.cos(rot)) > 1e-9) ok = false;
      if (Math.abs(off(0, -13.4, rot, 0, -13.4) - 5.979) > 0.001)
        ok = false;
      if (Math.abs(off(0, 17.4, rot, 0, 17.4) - 7.766) > 0.01)
        ok = false;
    }
    const pins = map.includes(
        "emit(sx + 13.4 * Math.sin(rot) * sc, sy - 13.4 * Math.cos(rot) * sc") &&
      map.includes(
        "const dishX = sx - 17.4 * Math.sin(rot) * sc, dishY = sy + 17.4 * Math.cos(rot) * sc;") &&
      !map.includes("const dishX = sx, dishY = sy + 17.4 * sc;");
    if (!ok || !pins)
      violation(
        `satellite anchors detached (ok=${ok} pins=${pins})`,
        "beacon glow at sx+13.4*sin(rot)*sc, sy-13.4*cos(rot)*sc and dish origin sx-17.4*sin(rot)*sc, sy+17.4*cos(rot)*sc in MapPage.tsx drawSat (#305)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("PRINTED TOWERS KEEP THEIR RING (wave 137, #306)", () => {
  /* Hero cities zone items by genre in rings; the printed
     flattening kept the order but diced tone (body/tag/author
     each wore all three shades, 38/61 same-genre adjacencies
     differed, districts diced too). Tone is genre: body t0,
     tags t1 darkest, authors t2 lightest; districts uniform
     t0. The rand draw is consumed so windows/trees keep their
     seeded sequence byte-identical. */
  it("genre census, adjacency, seeded anchors recomputed", async () => {
    const { NODES, printedSkyline, printedToneOf } =
      await import("../../app/experimental/data");
    const exp = read("app/experimental/Experimental.tsx");
    const genre = [0, 0, 0], tones = [0, 0, 0];
    let within = 0, withinSame = 0, boundary = 0, boundaryDiff = 0;
    let anchors = 0, total = 0;
    for (const n of NODES) {
      let seed = Math.abs(Math.round(n.lat * 131 + n.lon * 17)) + 7;
      const rand = () => {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        return seed / 2147483648;
      };
      const count = printedSkyline(n).length;
      let prevGenre = -1, prevTone = -1;
      for (let i = 0; i < count; i++) {
        const seeded = Math.floor(rand() * 3);
        const tone = printedToneOf(n, i);
        genre[tone] += 1; tones[tone] += 1; total += 1;
        if (seeded === tone) anchors += 1;
        if (prevGenre === tone) {
          within += 1; if (prevTone === tone) withinSame += 1;
        } else if (prevGenre >= 0) {
          boundary += 1; if (prevTone !== tone) boundaryDiff += 1;
        }
        prevGenre = tone; prevTone = tone;
      }
    }
    const ok = total === 91 &&
      JSON.stringify(genre) === "[26,48,17]" &&
      JSON.stringify(tones) === "[26,48,17]" &&
      within === 61 && withinSame === 61 &&
      boundary === 16 && boundaryDiff === 16 &&
      anchors === 35 &&
      exp.includes("tone: node ? printedToneOf(node, i) : 0") &&
      exp.includes("rand(); /* consumed:") &&
      !exp.includes("Math.floor(rand() * 3)");
    if (!ok)
      violation(
        `printed tone drifted (total=${total} genre=${genre} within=${withinSame}/${within} boundary=${boundaryDiff}/${boundary} anchors=${anchors})`,
        "printedToneOf body t0/tags t1/authors t2, districts t0, rand draw consumed in Experimental.tsx Skyline (#306)",
        "app/experimental/data.ts",
      );
  });
});

describe("VALLEY AO READS THE SPIKES (wave 138, #307)", () => {
  /* AO took raw h, dome included: saturated 1.000 over 54.9%
     of the disc (mean 0.928), encoding radius not occlusion.
     Argument is h-domeM (breathing factor included), LO=-0.10
     is h's own offset so zero-spike valleys floor at every
     radius, HI=0.20 fitted (disc mean 0.525). */
  it("AO table, radius-independence, breathing pinned", () => {
    const fluid = fluidSrc();
    const sstep = (a: number, b: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const ao = (hd: number) => 0.38 + 0.62 * sstep(-0.10, 0.20, hd);
    const table = Math.abs(ao(-0.10) - 0.380) < 1e-9 &&
      Math.abs(ao(0) - 0.541) < 0.001 &&
      Math.abs(ao(0.05) - 0.690) < 1e-9 &&
      Math.abs(ao(0.20) - 1.000) < 1e-9;
    /* same spike height above film => same AO at r=0 and r=0.9,
       breathing included; old law saturated centre regardless */
    const dome = (r: number, s: number) =>
      Math.sqrt(Math.max(0, 1 - r * r)) * 0.9 * (1 - 0.0172 * s);
    let radiusFree = true;
    for (const s of [-1, 0, 1])
      for (const spike of [-0.10, 0, 0.05, 0.20]) {
        const a0 = ao(dome(0, s) + spike - dome(0, s));
        const a9 = ao(dome(0.9, s) + spike - dome(0.9, s));
        if (Math.abs(a0 - a9) > 1e-12) radiusFree = false;
      }
    const pins = fluid.includes(
        "col *= 0.38 + 0.62 * smoothstep(-0.10, 0.20, h - domeM);") &&
      fluid.includes("float domeM = rr < 1.0 ? sqrt(max(0.0, 1.0 - rr * rr)) * 0.9") &&
      (fluid.match(/\(1\.0 - 0\.0172 \* sin\(t \* 0\.5\)\)/g) ?? [])
        .length === 2 /* dome in height() + domeM here */ &&
      fluid.includes(": -(rr - 1.0) * 1.7;") &&
      !fluid.includes("smoothstep(-0.05, 0.6, h)");
    if (!table || !radiusFree || !pins)
      violation(
        `valley AO off-law (table=${table} radiusFree=${radiusFree} pins=${pins})`,
        "AO argument h-domeM with breathing factor, smoothstep(-0.10,0.20), skirt -(rr-1.0)*1.7 in Ferrofluid.ts (#307)",
        "app/experimental/Ferrofluid.ts",
      );
  });
});

describe("ETA AGES TOO (wave 138, #308)", () => {
  /* Weights and visits forgot on the half-life; the step
     counter never did. Return after 8 idle min: near-prior
     weights, eta still 0.22 vs fresh 0.55. updates now
     materialises on the same factor+eps in decayWeights. */
  it("eta table, crossings, equilibrium recomputed; census pinned", () => {
    const map = read("app/experimental/MapPage.tsx");
    const hl = Number(map.match(/LEARN_HALF_LIFE_MS = (\d+)/)![1]);
    const eps = Number(map.match(/LEARN_FORGET_EPS = ([\d.]+)/)![1]);
    const eta = (u: number, idleMin: number) => {
      let eff = u * Math.pow(0.5, idleMin * 60000 / hl);
      if (eff < eps) eff = 0;
      return eff < 3 ? 0.55 - eff * 0.1 : 0.22;
    };
    const table: [number, number, number][] = [
      [4, 0, 0.22], [4, 4, 0.35], [4, 8, 0.45], [4, 12, 0.50],
      [4, 20, 0.5375], [10, 4, 0.22], [10, 8, 0.30],
      [10, 12, 0.425], [10, 20, 0.5188], [20, 8, 0.22],
      [20, 12, 0.30], [20, 20, 0.4875],
    ];
    const tableOk = table.every(([u, m, e]) =>
      Math.abs(eta(u, m) - e) < 0.0001);
    /* eff<3 crossings and eps snaps, minutes */
    const cross = (u: number) => 4 * Math.log2(u / 3);
    const snap = (u: number) => 4 * Math.log2(u / eps);
    const horizons = Math.abs(cross(4) - 1.66) < 0.01 &&
      Math.abs(cross(10) - 6.95) < 0.01 &&
      Math.abs(cross(20) - 10.95) < 0.01 &&
      Math.abs(snap(4) - 47.86) < 0.01 &&
      Math.abs(snap(20) - 57.15) < 0.01 &&
      eta(20, 60) === 0.55 && eta(3, 1) > 0.29 && eta(3, 1) < 0.30;
    /* spaced picks: 2-min spacing never settles, eta 0.3086 */
    const f = Math.pow(0.5, 2 / 4);
    const effEq = f / (1 - f);
    const equilibrium = Math.abs(0.55 - effEq * 0.1 - 0.3086) < 0.001;
    const dw = map.slice(map.indexOf("function decayWeights"),
      map.indexOf("function learnStep"));
    const pins = dw.includes("learn.updates *= decay;") &&
      dw.includes("if (learn.updates < LEARN_FORGET_EPS) learn.updates = 0;") &&
      dw.indexOf("learn.updates *= decay;") <
        dw.indexOf("learn.decayedAt = now;") &&
      map.includes(
        "return learn.updates < 3 ? 0.55 - learn.updates * 0.1 : 0.22;") &&
      (map.match(/240000/g) ?? []).length === 1 &&
      (map.match(/learn\.updates \+= 1;/g) ?? []).length === 2;
    if (!tableOk || !horizons || !equilibrium || !pins)
      violation(
        `eta ageing drifted (table=${tableOk} horizons=${horizons} eq=${equilibrium} pins=${pins})`,
        "learn.updates *= decay + eps snap inside decayWeights before decayedAt=now, correctStep formula unchanged, half-life literal once in MapPage.tsx (#308)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("BARGE_DUCK DERIVES (wave 138, #309)", () => {
  /* Last literal spelling of the engagement datum: duck
     claimed the reply-wave decay identity while spelling
     0.625, defended by pin #187 (superseded in place). */
  it("derivation chain intact, literal absent, value anchored", async () => {
    const map = read("app/experimental/MapPage.tsx");
    const data = read("app/experimental/data.ts");
    const { REPLY_DECAY } = await import("../../app/experimental/data");
    const ok = map.includes("const BARGE_DUCK = REPLY_DECAY;") &&
      !map.includes("const BARGE_DUCK = 0.625;") &&
      map.includes("REPLY_DECAY, replyWave") &&
      data.includes(
        "export const REPLY_DECAY = 1 - ENGAGEMENT_FIG.replies / 100;") &&
      REPLY_DECAY === 0.625;
    if (!ok)
      violation(
        "BARGE_DUCK derivation severed",
        "const BARGE_DUCK = REPLY_DECAY imported from data.ts, never a literal, in MapPage.tsx (#309)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE LEAN NEVER SNAPS (wave 139, #310)", () => {
  /* Screen offset is one fixed line, so the atan2 aim was
     bang-bang (+60/-120deg clamped +-0.45): a 51.57deg one-frame
     snap at disc centre, peak scale/alpha, first at 17.59s idle.
     Lean is now odd/continuous in sd.x, saturated |cos u|>=1/4,
     83.91% of orbit (park/RM included) byte-identical. #304/#305
     rationale comments superseded in place named; their pins
     survive verbatim and compose at every intermediate lean. */
  it("continuous lean recomputed on orbit grid, snap documented", () => {
    const map = read("app/experimental/MapPage.tsx");
    const e1 = Number(map.match(
      /SAT_E1: \[number, number, number\] = \[([\d.]+),/)![1]);
    const rate = Number(map.match(/const SAT_RATE = ([\d.]+);/)![1]);
    const rotLine = map.match(
      /const rot = ([\d.]+) \* clamp\(sd\.x \/ \(SAT_E1\[0\] \/ ([\d.]+)\), -1, 1\);/);
    const sat = Number(rotLine![1]), div = Number(rotLine![2]);
    const clampN = (v: number) => Math.max(-1, Math.min(1, v));
    const oldLaw = (cu: number) => Math.max(-0.45, Math.min(0.45,
      Math.atan2(1.42 * e1 * cu, 0.71 * cu)));
    const newLaw = (cu: number) => sat * clampN(cu * div);
    let identical = 0, maxStep = 0, oldMaxStep = 0;
    const N = 7200, du = 0.0016 * rate;
    for (let i = 0; i < N; i++) {
      const u = (i / N) * Math.PI * 2;
      const cu = Math.cos(u), cu2 = Math.cos(u - du);
      if (Math.abs(newLaw(cu) - oldLaw(cu)) < 1e-12) identical++;
      maxStep = Math.max(maxStep, Math.abs(newLaw(cu) - newLaw(cu2)));
      oldMaxStep = Math.max(oldMaxStep,
        Math.abs(oldLaw(cu) - oldLaw(cu2)));
    }
    const deg = (r: number) => r * 180 / Math.PI;
    const rampS = 2 * Math.asin(1 / div) / (0.0016 * rate * 60);
    const ok = Math.abs(e1 - 0.8660254) < 1e-9 && sat === 0.45 &&
      div === 4 &&
      Math.abs(newLaw(-0.86603) + 0.45) < 1e-9 &&
      newLaw(0) === 0 &&
      Math.abs(newLaw(0.86603) - 0.45) < 1e-9 &&
      Math.abs(identical / N - 0.8391) < 0.001 &&
      deg(maxStep) <= 0.1024 && deg(maxStep * 15) <= 1.535 &&
      Math.abs(rampS - 8.49) < 0.01 &&
      Math.abs(deg(oldMaxStep) - 51.57) < 0.01 &&
      !map.includes("clamp(Math.atan2(-(cx - sx)") &&
      map.includes(
        "const sunA = Math.atan2(SUN_SHADOW.y, SUN_SHADOW.x) - rot;");
    if (!ok)
      violation(
        `satellite lean snaps (sat=${sat} div=${div} identical=${(identical / N).toFixed(4)} maxStepDeg=${deg(maxStep).toFixed(4)} rampS=${rampS.toFixed(2)} oldSnapDeg=${deg(oldMaxStep).toFixed(2)})`,
        "const rot = 0.45 * clamp(sd.x / (SAT_E1[0] / 4), -1, 1) in MapPage.tsx drawSat — odd/continuous lean, saturated |cos u|>=1/4, never the atan2 bang-bang aim (#310)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE PLAZA FITS ITS TOWN, COUNT INCLUDED (wave 139, #311)", () => {
  /* Wave 122 scaled tree positions to cluster width but every
     skyline planted 4 trees: contact's 50.6-wide town wore 64%
     canopy vs papers' 15% (seed state after window draws). Count scales at the
     papers' density (4 per PRINTED_MAX_ITEMS, derived);
     survivors keep ti-indexed seed bits, papers byte-identical.
     #272 tx pin survives verbatim; no pins superseded. */
  it("tree count/canopy census recomputed for all 17 skylines", async () => {
    const { NODES, SKILLS, PRINTED_MAX_ITEMS, PRINTED_SLOT,
      printedSkyline, printedTowerW, skillSkyline } =
      await import("../../app/experimental/data");
    const exp = read("app/experimental/Experimental.tsx");
    const census = (seedIn: number, heights: number[]) => {
      const n = heights.length;
      let seed = seedIn;
      const draw = () => {
        seed = (seed * 1103515245 + 12345) % 2147483648;
      };
      heights.forEach(() => draw()); /* tower-loop rand */
      heights.forEach((h) => { /* window-cell rand, pre-trees */
        const cells = Math.floor((h - 8) / 7) *
          Math.max(1, Math.floor((printedTowerW(h) - 4) / 6));
        for (let i = 0; i < cells; i++) draw();
      });
      const count = Math.max(1,
        Math.round(n / (PRINTED_MAX_ITEMS / 4)));
      const idx = count >= 4 ? [0, 1, 2, 3]
        : count === 2 ? [1, 2] : [1];
      const clusterW = PRINTED_SLOT * n;
      const trees = idx.map((ti) => {
        const tx = 124 + ([28, 96, 168, 228][ti] - 124) *
          (clusterW / 236);
        const cx = tx + ((seed >> (ti * 3)) % 5);
        const s = 0.85 + ((seed >> (ti * 5 + 1)) % 4) * 0.14;
        return { ti, cx, canopy: 9.5 * s };
      });
      return { count, trees,
        frac: trees.reduce((a, t) => a + t.canopy, 0) / clusterW };
    };
    const entries = NODES.map((n) => ({ id: n.id,
      ...census(Math.abs(Math.round(n.lat * 131 + n.lon * 17)) + 7,
        printedSkyline(n)) }));
    const districts = SKILLS.map((s, ci) => ({ id: s.head,
      ...census([...s.head].reduce(
        (a, c) => a + c.charCodeAt(0) * 31, 7) + ci * 977,
        skillSkyline(s.items)) }));
    const all = [...entries, ...districts];
    const byId = Object.fromEntries(all.map((e) => [e.id, e]));
    const total = all.reduce((a, e) => a + e.count, 0);
    const fracs = all.map((e) => e.frac);
    const paperCx = (id: string) =>
      byId[id].trees.map((t) => Math.round(t.cx));
    const ok = all.length === 17 && total === 31 &&
      byId.skillopt.count === 4 && byId.grokset.count === 4 &&
      byId.skills?.count !== 4 &&
      all.every((e) => e.frac >= 0.09 && e.frac <= 0.20) &&
      Math.abs(Math.min(...fracs) - 0.096) < 0.002 &&
      Math.abs(Math.max(...fracs) - 0.199) < 0.002 &&
      JSON.stringify(paperCx("skillopt")) === "[32,99,169,230]" &&
      JSON.stringify(paperCx("grokset")) === "[32,99,169,232]" &&
      exp.includes("PRINTED_MAX_ITEMS, PRINTED_SLOT,") &&
      exp.includes(
        "Math.round(towers.length / (PRINTED_MAX_ITEMS / 4))") &&
      exp.includes("const treeIdx = treeCount >= 4 ? [0, 1, 2, 3]\n    : treeCount === 2 ? [1, 2] : [1];") &&
      exp.includes("const tx0 = [28, 96, 168, 228][ti];") &&
      exp.includes("const cx = tx + ((seed >> (ti * 3)) % 5);") &&
      exp.includes(
        "const s = 0.85 + ((seed >> (ti * 5 + 1)) % 4) * 0.14;") &&
      !exp.includes("{[28, 96, 168, 228].map((tx0, ti)");
    if (!ok)
      violation(
        `plaza count drifted (total=${total} frac=${Math.min(...fracs).toFixed(3)}-${Math.max(...fracs).toFixed(3)} counts=${all.map((e) => e.id + ":" + e.count).join(",")} skilloptCx=${paperCx("skillopt")} groksetCx=${paperCx("grokset")})`,
        "treeCount = max(1, round(towers.length / (PRINTED_MAX_ITEMS / 4))), treeIdx subsets [0,1,2,3]/[1,2]/[1], ti-indexed seed bits in Experimental.tsx Skyline (#311)",
        "app/experimental/Experimental.tsx",
      );
  });
});

describe("CONTEXT AGES TOO (wave 140, #312)", () => {
  /* Weights (w132), visits (w133), eta (w138) forgot on the one
     half-life; prev never did — 12/132 rank-1 flips at full
     strength 40 idle minutes later. Carry ages from arrival,
     eps snap load-bearing (trustd 0.47^3 tie plateau).
     Failures: factor dropped, snap dropped, prevAt write
     missing at a site, prevAt before learnStep, ageing from
     decayedAt, half-life literal duplicated. */
  it("flip table/plateau/crossing recomputed; prevAt wiring pinned", async () => {
    const { NODES, ENTRY_TOKENS, LINKS, transferBonus } =
      await import("../../app/experimental/data");
    const map = mapSrc();
    const ORDERED = [...NODES].sort((a, b) => a.idx.localeCompare(b.idx));
    const poolOf = (id: string) => {
      if (id === "contact")
        return [{ id: "skillopt", prior: 0.4 }, { id: "skills", prior: 0.28 }];
      const mine = ENTRY_TOKENS.get(id)!;
      const linked = new Set(LINKS.flatMap(([a, b]) =>
        a === id ? [b] : b === id ? [a] : []));
      return ORDERED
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
        .slice(0, 5)
        .map((c) => ({ id: c.id, prior: Math.min(1, 0.25 + 0.11 * c.shared) }));
    };
    const predict = (prev: string | null, curr: string, f: number) => {
      const scored = poolOf(curr)
        .map((c) => ({ ...c,
          score: c.prior + f * transferBonus(prev, curr, c.id) }))
        .sort((a, b) => b.score - a.score || b.prior - a.prior);
      if (scored.length <= 2) return scored.map((c) => c.id);
      const epsilon = scored.slice(2)
        .sort((a, b) => b.score - a.score)[0];
      return [...scored.slice(0, 2).map((c) => c.id), epsilon.id];
    };
    const real = NODES.map((n) => n.id)
      .filter((id) => id !== "skills" && id !== "contact");
    let slots = 0, nonzero = 0, one = 0, two = 0, maxBonus = 0;
    for (const a of real) for (const b of real) {
      if (a === b) continue;
      for (const c of poolOf(b)) {
        slots += 1;
        const bonus = transferBonus(a, b, c.id);
        if (bonus > 0) nonzero += 1;
        if (Math.abs(bonus - 0.1375) < 1e-12) one += 1;
        if (Math.abs(bonus - 0.275) < 1e-12) two += 1;
        maxBonus = Math.max(maxBonus, bonus);
      }
    }
    const table = (f: number) => {
      let flips = 0, top3 = 0;
      const flipInto: string[] = [];
      for (const a of real) for (const b of real) {
        if (a === b) continue;
        const aged = predict(a, b, f), nul = predict(null, b, 1);
        if (aged[0] !== nul[0]) { flips += 1; flipInto.push(b); }
        if (JSON.stringify(aged) !== JSON.stringify(nul)) top3 += 1;
      }
      return { flips, top3, flipInto };
    };
    const horizonMin = Math.log2(1000) * 4;
    const writes = [...map.matchAll(
      /learn\.current\.prevAt = performance\.now\(\);/g)].length;
    const prevWrites = ["learn.current.prev = learn.current.last;",
      "learn.current.prev = transferFrom;",
      "learn.current.prev = pinned;"];
    const ok =
      slots === 561 && nonzero === 95 && one === 89 && two === 6 &&
      Math.abs(maxBonus - 0.275) < 1e-12 &&
      table(1).flips === 12 && table(1).top3 === 24 &&
      table(0.81).flips === 12 && table(0.80).flips === 4 &&
      table(0.5).flips === 4 && table(0.5).top3 === 10 &&
      table(0.25).flips === 4 && table(0.25).top3 === 9 &&
      table(0.0005).flips === 4 &&
      table(0.0005).flipInto.every((id) => id === "trustd") &&
      table(0).flips === 0 && table(0).top3 === 0 &&
      Math.abs(horizonMin - 39.86) < 0.01 &&
      map.includes("prevAt: number;") &&
      map.includes("prev: null, prevAt: 0,") &&
      writes === 3 &&
      prevWrites.every((w) => {
        const i = map.indexOf(w);
        return i >= 0 && map.indexOf(
          "learn.current.prevAt = performance.now();", i) > i &&
          map.indexOf("learn.current.prevAt = performance.now();", i) <
            i + w.length + 60;
      }) &&
      map.indexOf("learnStep(learn.current, transferFrom, id") <
        map.indexOf("learn.current.prevAt = performance.now();",
          map.indexOf("learn.current.prev = transferFrom;")) &&
      map.includes("const ctx = learn ? ageFactor(learn.prevAt) : 1;") &&
      map.includes("ctx < LEARN_FORGET_EPS ? 0") &&
      (map.match(/240000/g) ?? []).length === 1 &&
      (map.match(/scoreOf\(/g) ?? []).length === 5;
    if (!ok)
      violation(
        `context immortal again (slots=${slots} nonzero=${nonzero} f1=${table(1).flips}/${table(1).top3} f025=${table(0.25).flips}/${table(0.25).top3} plateau=${table(0.0005).flips} writes=${writes})`,
        "age the transfer carry from arrival: prevAt set after all 3 prev writes (committed/compare after learnStep), scoreOf ctx=ageFactor(learn.prevAt) with LEARN_FORGET_EPS snap, half-life literal once (#312)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE COURIER WALKS THE THREAD (wave 140, #313)", () => {
  /* Pool was every other city: 32/64 zero-token legs, 16/64
     reply edges, 8/64 to fenced skills/contact, dwell ghosts
     lied 43/64 (chosen in top-3 on 21/64, mean p 0.052).
     Pool = REPLY_GRAPH neighbours minus prev, degree-1
     fallback; park offset 348->377 keeps #25 bounds unmoved.
     Failures: all-NODES pool, fence dropped, skills/contact
     unioned, seed shopped, offset left at 348, fallback cut. */
  it("thread census recomputed; pool/offset pinned", async () => {
    const { NODES, CITY_MASS, courierRoute, REPLY_GRAPH, ENTRY_TOKENS,
      COURIER_SEED, COURIER_TEMP, COURIER_TABU, COURIER_HEAT_TAU_LEGS,
      COURIER_DIST_K } = await import("../../app/experimental/data");
    const map = mapSrc();
    const data = stripComments(read("app/experimental/data.ts"));
    const route = courierRoute(CITY_MASS);
    const shared = (a: string, b: string) => {
      let n = 0;
      for (const t of ENTRY_TOKENS.get(b)!)
        if (ENTRY_TOKENS.get(a)!.has(t)) n += 1;
      return n;
    };
    const hist: Record<number, number> = {};
    for (const l of route) hist[shared(l.from, l.to)] =
      (hist[shared(l.from, l.to)] ?? 0) + 1;
    const backtracks = route.filter((l, i) => i > 0 &&
      route[i - 1].from === l.to);
    const visitedAt = new Map<string, number>();
    route.forEach((l, i) => {
      if (!visitedAt.has(l.from)) visitedAt.set(l.from, i);
      if (!visitedAt.has(l.to)) visitedAt.set(l.to, i + 1);
    });
    const dest = new Map<string, number>();
    for (const l of route) dest.set(l.to, (dest.get(l.to) ?? 0) + 1);
    const D = Math.PI / 180;
    const vec = new Map(NODES.map((n) => [n.id, [
      Math.cos(n.lat * D) * Math.sin(n.lon * D), Math.sin(n.lat * D),
      Math.cos(n.lat * D) * Math.cos(n.lon * D)]]));
    const meanLeg = route.reduce((s, l) => {
      const a = vec.get(l.from)!, b = vec.get(l.to)!;
      return s + Math.acos(Math.max(-1, Math.min(1,
        a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) / D;
    }, 0) / route.length;
    const chosenIn = route.filter((l) =>
      l.cands.some((c) => c.id === l.to)).length;
    const candTotal = route.reduce((s, l) => s + l.cands.length, 0);
    const ok =
      route.length === 64 &&
      route.every((l) => REPLY_GRAPH.get(l.from)?.includes(l.to)) &&
      JSON.stringify(hist) ===
        JSON.stringify({ 2: 31, 3: 4, 4: 11, 5: 3, 6: 5, 8: 10 }) &&
      route.every((l) => l.to !== "skills" && l.to !== "contact" &&
        l.cands.every((c) => c.id !== "skills" && c.id !== "contact" &&
          shared(l.from, c.id) >= 2)) &&
      backtracks.length === 5 &&
      backtracks.every((l) => REPLY_GRAPH.get(l.from)!.length === 1) &&
      visitedAt.size === 12 &&
      Math.max(...visitedAt.values()) <= 31 &&
      Math.max(...dest.values()) === 10 &&
      Math.abs(meanLeg - 94.97) < 0.1 &&
      chosenIn === 63 && candTotal === 149 &&
      COURIER_SEED === 20251225 && COURIER_TEMP === 0.5 &&
      COURIER_TABU === 0.85 && COURIER_HEAT_TAU_LEGS === 6 &&
      COURIER_DIST_K === 0.35 &&
      data.includes("const nb = REPLY_GRAPH.get(cur) ?? [];") &&
      data.includes("const pool = nb.filter((id) => id !== prev);") &&
      data.includes("(pool.length ? pool : nb)") &&
      data.includes("prev = cur;") &&
      !data.includes("NODES.filter((n) => n.id !== cur)") &&
      map.includes("const wt = orbit.current.ang * 9 + 377;");
    if (!ok)
      violation(
        `courier off-thread (hist=${JSON.stringify(hist)} back=${backtracks.length} visited=${visitedAt.size} chosenIn=${chosenIn} cands=${candTotal} meanLeg=${meanLeg.toFixed(2)})`,
        "courierRoute pool = REPLY_GRAPH neighbours minus prev with degree-1 fallback, seed/constants unchanged, MapPage park offset 377 (#313, #25 bounds unmoved)",
        "app/experimental/data.ts + MapPage.tsx",
      );
  });
});

describe("TRAFFIC FOLLOWS THE EVIDENCE (wave 141, #314)", () => {
  /* Ambient pulses chose arcs uniformly (shared-3 overweighted
     1.708x, shared-8 at 0.641x of evidence share) and travelled
     voice-coupled array order, landing model pulses on the
     earlier-joining end on 4/8 arcs. Route now samples
     proportional to shared, direction follows dir to the
     answering end, ties keep the coin, burst/predict fenced.
     Failures: uniform restored, shared^2, total spelled,
     flip=!loud, dir sign flipped, tie coin dropped. */
  it("distribution + direction census recomputed; fences pinned", async () => {
    const { NODES, EVIDENCE_ARCS, AMBIENT_TOTAL, ambientArcIndex } =
      await import("../../app/experimental/data");
    const map = mapSrc();
    const data = stripComments(read("app/experimental/data.ts"));
    const shared = EVIDENCE_ARCS.map((a) => a.shared);
    const byId = new Map(NODES.map((n) => [n.id, n]));
    const dirs = EVIDENCE_ARCS.map((a) => {
      const sa = byId.get(a.a)!.span[0], sb = byId.get(a.b)!.span[0];
      return sa < sb ? 1 : sa > sb ? -1 : 0;
    });
    let cum = 0;
    const mids = shared.map((sh) => {
      const r = (cum + sh / 2) / AMBIENT_TOTAL; cum += sh; return r;
    });
    const bounds = [8, 16, 22, 27, 31, 35, 38].map((c) => c / 41);
    const ok =
      JSON.stringify(shared) === JSON.stringify([8, 8, 6, 5, 4, 4, 3, 3]) &&
      AMBIENT_TOTAL === 41 &&
      mids.every((r, i) => ambientArcIndex(r) === i) &&
      bounds.every((b, i) =>
        ambientArcIndex(b - 1e-9) === i && ambientArcIndex(b + 1e-9) === i + 1) &&
      ambientArcIndex(0) === 0 && ambientArcIndex(0.999999) === 7 &&
      JSON.stringify(dirs) ===
        JSON.stringify([1, 0, -1, 0, -1, -1, 1, -1]) &&
      data.includes("EVIDENCE_ARCS.reduce((sum, a) => sum + a.shared, 0)") &&
      map.includes("ARCS[ambientArcIndex(Math.random())]") &&
      !map.includes("Math.floor(Math.random() * ARCS.length)") &&
      map.includes("flip: flip ?? (a.dir < 0 ? true : a.dir > 0 ? false : Math.random() > 0.5)") &&
      map.includes("const tt = p.flip ? 1 - p.t + k * 0.014 : p.t - k * 0.014;") &&
      !map.includes("p.loud ? p.t") &&
      map.includes("spawnPulse(arc, true, false); spawnPulse(arc, false, true);") &&
      map.includes("t: 0, v: 0.007, loud: true, flip: false,") &&
      map.includes("v: pulseSpeedOf(a.copres)");
    if (!ok)
      violation(
        `ambient traffic off-evidence (shared=${shared} total=${AMBIENT_TOTAL} dirs=${dirs})`,
        "ambientArcIndex samples proportional to shared (derived total), flip follows dir to answering end, tie coin kept, burst/predict fenced (#314)",
        "app/experimental/data.ts + MapPage.tsx",
      );
  });
});

describe("PACKET SHADOW LEANS WITH THE BUBBLE (wave 141, #315)", () => {
  /* Packet shadow offset sat inside the lean rotate: screen
     direction 54.011deg + prot, mean error 12.15deg desktop,
     max lateral 1.122px — last of 5 SUN_SHADOW consumers
     breaking k*SUN_SHADOW in screen space. Counter-rotated
     (satellite law #304), magnitude 3.1 preserved; census
     pins close the class. Failures: -prot dropped, sign
     flipped, clamp widened, magnitude scaled, old line back. */
  it("orbit census recomputed; five-site census pinned", () => {
    const map = mapSrc();
    const lm = map.match(/const LIGHT_DIR = \{ x: (-?[\d.]+), y: (-?[\d.]+), z: (-?[\d.]+) \};/)!;
    const sx = -Number(lm[1]), sy = Number(lm[2]);
    const sl = Math.hypot(sx, sy);
    const sun = { x: sx / sl, y: sy / sl };
    const sunA = Math.atan2(sun.y, sun.x);
    const clamp = (v: number, a: number, b: number) =>
      Math.max(a, Math.min(b, v));
    const census = (w: number) => {
      const R = 340, tilt = -0.28;
      const pt = (t: number) => {
        const rx = R * (w < 760 ? 1.07 : 1.24), ry = R * (w < 760 ? 0.3 : 0.36);
        const ex = Math.cos(t) * rx, ey = Math.sin(t) * ry;
        return { x: ex * Math.cos(tilt) - ey * Math.sin(tilt),
          y: ex * Math.sin(tilt) + ey * Math.cos(tilt),
          depth: Math.sin(t) };
      };
      let meanErr = 0, maxErr = 0, clamped = 0, maxLat = 0;
      const N = 7200;
      for (let i = 0; i < N; i++) {
        const t = (i / N) * Math.PI * 2;
        const pos = pt(t), ahead = pt(t + 0.05);
        const tang = Math.atan2(ahead.y - pos.y, ahead.x - pos.x);
        const raw = Math.sin(tang) * 0.5;
        const prot = clamp(raw, -0.45, 0.45);
        if (Math.abs(raw) > 0.45) clamped++;
        const sc = (0.72 + 0.4 * Math.max(0, pos.depth)) * (w < 760 ? 0.8 : 1);
        meanErr += Math.abs(prot); maxErr = Math.max(maxErr, Math.abs(prot));
        maxLat = Math.max(maxLat, 2 * 3.1 * sc * Math.sin(Math.abs(prot) / 2));
        const shA = sunA - prot;
        if (Math.abs(prot + shA - sunA) > 1e-12) return null;
        if (Math.abs(Math.hypot(3.1 * Math.cos(shA), 3.1 * Math.sin(shA)) - 3.1) > 1e-12)
          return null;
      }
      const D = 180 / Math.PI;
      return { mean: meanErr / N * D, max: maxErr * D,
        clampFrac: clamped / N, maxLat };
    };
    const desk = census(1440)!, mob = census(390)!;
    const ok =
      Math.abs(sunA * 180 / Math.PI - 54.011) < 0.01 &&
      Math.abs(desk.mean - 12.15) < 0.05 && Math.abs(desk.max - 25.78) < 0.05 &&
      Math.abs(desk.clampFrac - 0.097) < 0.005 &&
      Math.abs(desk.maxLat - 1.122) < 0.01 &&
      Math.abs(mob.mean - 12.03) < 0.05 && Math.abs(mob.maxLat - 0.894) < 0.01 &&
      map.includes("const prot = clamp(Math.sin(tang) * 0.5, -0.45, 0.45);") &&
      map.includes("ctx.rotate(prot);") &&
      map.includes("const shA = Math.atan2(SUN_SHADOW.y, SUN_SHADOW.x) - prot;") &&
      map.includes("bubble(3.1 * Math.cos(shA), 3.1 * Math.sin(shA));") &&
      !map.includes("bubble(3.1 * SUN_SHADOW.x") &&
      map.includes("ctx.translate(cx + R * 0.12 * SUN_SHADOW.x") &&
      map.includes("ground(pr * 0.42 * SUN_SHADOW.x, pr * 0.42 * SUN_SHADOW.y);") &&
      map.includes("ctx.translate(fx + H * 0.15 * SUN_SHADOW.x") &&
      map.includes("const sunA = Math.atan2(SUN_SHADOW.y, SUN_SHADOW.x) - rot;");
    if (!ok)
      violation(
        `packet shadow off-sun (desk mean=${desk.mean.toFixed(2)} max=${desk.max.toFixed(2)} lat=${desk.maxLat.toFixed(3)} mob lat=${mob.maxLat.toFixed(3)})`,
        "counter-rotate packet shadow by prot (shA = sunA - prot), magnitude 3.1, five SUN_SHADOW consumers screen-exact (#315)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("GATHER LEANS BY MASS (wave 142, #316)", () => {
  /* Arrival lean span was mass-blind; sqrt(mass) span makes
     displaced area proportional to mass. Viewport floor applies
     BEFORE mass or 6/14 cities tie on desktop and all tie at
     390px. Grokset anchor byte-identical, min span above the
     vendored 120 floor. Failures: floor restored after scaling,
     sqrt dropped, one call site bare, mass swapped for ink. */
  it("span table recomputed at 3 widths; both sites pass id", async () => {
    const { NODES, CITY_MASS } =
      await import("../../app/experimental/data");
    const map = mapSrc();
    const base = (w: number) => Math.min(320, Math.max(220, w * 0.55));
    const span = (w: number, id: string) =>
      base(w) * Math.sqrt(CITY_MASS[id]);
    const widths = [390, 768, 1440];
    const sorted = [...NODES].sort(
      (a, b) => CITY_MASS[a.id] - CITY_MASS[b.id]);
    const monotone = widths.every((w) =>
      sorted.every((n, i) => i === 0 ||
        span(w, n.id) >= span(w, sorted[i - 1].id)));
    const ok =
      NODES.length === 14 &&
      CITY_MASS.grokset === 1 && CITY_MASS.contact === 0.3125 &&
      widths.every((w) => span(w, "grokset") === base(w)) &&
      monotone &&
      Math.abs(span(390, "contact") - 123.0) < 0.05 &&
      span(390, "contact") > 120 &&
      span(390, "contact") !== span(390, "grokset") &&
      Math.abs(span(1440, "grokset") / span(1440, "contact") -
        1 / Math.sqrt(0.3125)) < 1e-9 &&
      Math.abs(span(1440, "contact") - 178.9) < 0.05 &&
      map.includes("const gatherSpan = (id: string) =>") &&
      map.includes("Math.min(320, Math.max(220, window.innerWidth * 0.55)) *\n  Math.sqrt(CITY_MASS[id]);") &&
      map.includes("{ span: gatherSpan(hover), skip: gatherSkip }") &&
      map.includes("span: gatherSpan(id),") &&
      !map.includes("gatherSpan()");
    if (!ok)
      violation(
        `gather span off-mass (phone contact=${span(390, "contact").toFixed(1)} desk=${span(1440, "contact").toFixed(1)})`,
        "gatherSpan(id) = viewport base * sqrt(CITY_MASS[id]), floor before mass, both sites pass id (#316)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("PRINTED THREAD DECAYS (wave 142, #317)", () => {
  /* Second human turn was 44% (0.759 retention, unmeasured)
     beside the figure measuring REPLY_DECAY=0.625. Only the
     human turn decays — replies TO Grok dampen, model anchor
     66% untouched (asymmetry pin). Failures: decay dropped,
     both voices decay, anchor moved, REPLY_DECAY respelled. */
  it("thread widths recomputed from REPLY_DECAY; anchors pinned", async () => {
    const { REPLY_DECAY, ENGAGEMENT_FIG } =
      await import("../../app/experimental/data");
    const exp = expSrc();
    const h2 = 58 * REPLY_DECAY;
    const ok =
      ENGAGEMENT_FIG.replies === 37.5 &&
      REPLY_DECAY === 1 - 37.5 / 100 && REPLY_DECAY === 0.625 &&
      h2 === 36.25 &&
      Math.abs(66 / h2 - 1.821) < 0.001 &&
      Math.abs(h2 / (h2 + 66) - 0.354) < 0.001 &&
      Math.abs(66 / 82 - 0.805) < 0.001 &&
      exp.includes("REPLY_DECAY, figRow,") &&
      exp.includes('className="th-b h" style={{ width: "58%" }}') &&
      exp.includes('className="th-b m" style={{ width: "82%" }}') &&
      exp.includes("width: `${58 * REPLY_DECAY}%`") &&
      exp.includes('className="th-b m" style={{ width: "66%" }}') &&
      !exp.includes('className="th-b h" style={{ width: "44%" }}');
    if (!ok)
      violation(
        `printed thread off-decay (REPLY_DECAY=${REPLY_DECAY} h2=${h2})`,
        "h2 = 58 * REPLY_DECAY (36.25%), anchors 58/82/66 byte-identical, model never decays (#317)",
        "app/experimental/Experimental.tsx",
      );
  });
});

describe("COLOPHON PACKETS LEAN (wave 143, #318)", () => {
  /* Printed packets sat at orbit tilt, both voices leaning against
     travel 35.5/29.8deg (past hero clamp 25.78). Hero lean law
     derived on printed ellipse. Failures: sign flip, dirs swapped/
     equal, tilt restored, ORBIT respelled as literals. */
  it("leans recomputed from parsed ORBIT; hero law pinned", () => {
    const exp = expSrc(), map = mapSrc();
    const m = exp.match(/const ORBIT = \{ rx: ([\d.]+), ry: ([\d.]+), tilt: (-?[\d.]+) \}/);
    const rx = Number(m?.[1]), ry = Number(m?.[2]), tilt = Number(m?.[3]);
    const lean = (dx: number, dy: number, dir: number) => {
      const t = (tilt * Math.PI) / 180;
      const u = dx * Math.cos(t) + dy * Math.sin(t);
      const v = -dx * Math.sin(t) + dy * Math.cos(t);
      const th = Math.atan2(v / ry, u / rx);
      const du = -rx * Math.sin(th) * dir, dv = ry * Math.cos(th) * dir;
      const tang = Math.atan2(du * Math.sin(t) + dv * Math.cos(t),
        du * Math.cos(t) - dv * Math.sin(t));
      return (Math.max(-0.45, Math.min(0.45, Math.sin(tang) * 0.5)) * 180) / Math.PI;
    };
    const resid = (dx: number, dy: number) => {
      const t = (tilt * Math.PI) / 180;
      const u = dx * Math.cos(t) + dy * Math.sin(t);
      const v = -dx * Math.sin(t) + dy * Math.cos(t);
      const th = Math.atan2(v / ry, u / rx);
      return Math.hypot(u - rx * Math.cos(th), v - ry * Math.sin(th));
    };
    const h = lean(118, -40, 1), mo = lean(-112, 42, -1);
    const ok =
      rx === 128 && ry === 36 && tilt === -16 &&
      Math.abs(h - 19.52) < 0.05 && Math.abs(mo - 13.80) < 0.05 &&
      Math.abs(h - mo - 5.72) < 0.05 &&
      Math.abs(resid(118, -40) - 1.75) < 0.05 &&
      Math.abs(resid(-112, 42) - 3.93) < 0.05 &&
      Math.abs(-16 - h + 35.52) < 0.05 && Math.abs(-16 - mo + 29.80) < 0.05 &&
      exp.includes("packetLean(118, -40, 1)") &&
      exp.includes("packetLean(-112, 42, -1)") &&
      exp.includes("Math.max(-0.45, Math.min(0.45, Math.sin(tang) * 0.5))") &&
      !exp.includes("rotate(-16") &&
      map.includes("clamp(Math.sin(tang) * 0.5, -0.45, 0.45)");
    if (!ok)
      violation(
        `colophon packets off-lean (h=${h.toFixed(2)} m=${mo.toFixed(2)})`,
        "packetLean derives hero clamp(sin(tang)*0.5,+/-0.45) on ORBIT ellipse, dirs +1/-1, no printed tilt literal (#318)",
        "app/experimental/Experimental.tsx",
      );
  });
});

describe("THE ANSWER'S INK MATCHES ITS VOICE (wave 143, #319)", () => {
  /* Gain scaled shared/max, visual alpha flat 0.45: shared-3
     bloomed 2.67x its voice muted. Ink = gain ratio, shared-8
     anchor exact, under 0.55 prediction ceiling. Failures: flat
     restored, denominator spelled 8, cap raised, site missed. */
  it("alpha table recomputed from arc census; 3 sites graded", async () => {
    const { EVIDENCE_ARCS, EVIDENCE_MAX_SHARED } =
      await import("../../app/experimental/data");
    const map = mapSrc();
    const census = EVIDENCE_ARCS.map((a) => a.shared).sort((x, y) => y - x);
    const alpha = (sh: number) => 0.45 * sh / EVIDENCE_MAX_SHARED;
    const table: Record<number, number> =
      { 8: 0.45, 6: 0.3375, 5: 0.28125, 4: 0.225, 3: 0.16875 };
    const ok =
      JSON.stringify(census) === JSON.stringify([8, 8, 6, 5, 4, 4, 3, 3]) &&
      EVIDENCE_MAX_SHARED === 8 &&
      Object.entries(table).every(([sh, a]) =>
        Math.abs(alpha(Number(sh)) - a) < 0.0001) &&
      alpha(8) === 0.45 && alpha(8) < 0.55 &&
      map.includes("const ECHO_ALPHA = 0.45;") &&
      census.filter((sh) => sh < 8).length * 2 === 12 &&
      map.includes("const echoAlphaOf = (shared: number) =>\n  ECHO_ALPHA * shared / EVIDENCE_MAX_SHARED;") &&
      (map.match(/echoAlphaOf\(partner\.shared\)/g) ?? []).length === 3 &&
      !map.includes("ECHO_ALPHA * (1 -") &&
      map.includes("partner.shared / EVIDENCE_MAX_SHARED") &&
      !map.includes("partner.shared / 8");
    if (!ok)
      violation(
        `answer ink off-voice (census=${census} max=${EVIDENCE_MAX_SHARED})`,
        "echoAlphaOf = ECHO_ALPHA*shared/EVIDENCE_MAX_SHARED at all 3 visual sites, gain denominator derived, shared-8 = 0.45 (#319)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE LINE DROPS WHERE THE RECORD IS DEEPEST (wave 144, #320)", () => {
  /* Midpoint line crossed 68 simultaneous of 94 concurrent-lit;
     deepest-plateau line crosses 81, 8 entries share Jan 2026,
     trustd anchor unchanged. Failures: midpoint restored,
     plateau start, closed interval, global deepest, table. */
  it("deep table recomputed from spans; line wired to it", async () => {
    const { NODES, LANE_EXCLUDED, LANE_DEEP_AT, CONCURRENT } =
      await import("../../app/experimental/data");
    const exp = expSrc();
    const data = stripComments(read("app/experimental/data.ts"));
    const laned = NODES.filter((n) => !LANE_EXCLUDED.has(n.id));
    const aliveAt = (t: number) =>
      laned.filter((m) => m.span[0] <= t && t < m.span[1]);
    const table: Record<string, number> = {
      skillopt: 2026.04, grokset: 2026.04, education: 2026.04,
      orchestrade: 2026.625, genplay: 2026.375,
      "ucsc-research": 2026.04, algoverse: 2026.04, tutor: 2026.04,
      trustd: 2024.96, vitae: 2026.04, retention: 2026.04,
      discord: 2024.71,
    };
    const midTotal = laned.reduce((sum, n) =>
      sum + aliveAt((n.span[0] + n.span[1]) / 2).length, 0);
    const deepTotal = laned.reduce((sum, n) =>
      sum + aliveAt(LANE_DEEP_AT.get(n.id)!).length, 0);
    const concTotal = laned.reduce((sum, n) =>
      sum + (CONCURRENT.get(n.id)?.size ?? 0), 0);
    const trustd = laned.find((n) => n.id === "trustd")!;
    const ok =
      laned.length === 12 && LANE_DEEP_AT.size === 12 &&
      Object.entries(table).every(([id, t]) =>
        Math.abs(LANE_DEEP_AT.get(id)! - t) < 0.001) &&
      midTotal === 68 && deepTotal === 81 && concTotal === 94 &&
      Object.values(table).filter((t) => Math.abs(t - 2026.04) < 0.001)
        .length === 8 &&
      Math.abs(LANE_DEEP_AT.get("trustd")! -
        (trustd.span[0] + trustd.span[1]) / 2) < 0.001 &&
      laned.every((n) => {
        const t = LANE_DEEP_AT.get(n.id)!;
        return n.span[0] <= t && t < n.span[1] &&
          aliveAt(t).every((m) => CONCURRENT.get(n.id)!.has(m.id));
      }) &&
      exp.includes("x(LANE_DEEP_AT.get(id)!)") &&
      !exp.includes("(x1 + x2) / 2") &&
      data.includes("LANE_DEEP_AT.set(n.id, (best[0] + best[1]) / 2)") &&
      !data.includes("2026.04");
    if (!ok)
      violation(
        `lane line off-depth (mid=${midTotal} deep=${deepTotal} conc=${concTotal})`,
        "LANE_DEEP_AT derived deepest-plateau midpoint per entry, line uses it, no midpoint/table (#320)",
        "app/experimental/data.ts",
      );
  });
});

describe("THE LAMPS KEEP LOCAL TIME (wave 144, #321)", () => {
  /* Lamps full alpha at noon/in ruins; lampK night-mirrors occM
     over SOLAR_DAWN_*: live night 1 exact, live noon 0.35,
     outside Nolli min (descended noon 0.35 not 0.63).
     Failures: one site dropped, inside min, fresh literals,
     life dropped, sign flip, floor 0. */
  it("lamp table recomputed; both sites gated outside the min", () => {
    const map = mapSrc();
    const sstep = (a: number, b: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const lampK = (solar: number, life: number) =>
      (0.35 + 0.65 * (1 - sstep(-0.55, -0.05, solar))) *
      (0.35 + 0.65 * life);
    const rows: [number, number, number][] = [
      [-1, 1, 1], [-0.55, 1, 1], [-0.3, 1, 0.675], [-0.05, 1, 0.35],
      [1, 1, 0.35], [-1, 0.62, 0.753], [1, 0.62, 0.264],
      [-1, 0.35, 0.578], [1, 0.35, 0.202],
    ];
    const site = "Math.min(1, 0.5 * streetK) * fade * lampFlick * lamp";
    const ok =
      rows.every(([so, li, v]) => Math.abs(lampK(so, li) - v) < 0.001) &&
      lampK(-1, 1) === 1 &&
      Math.abs(Math.min(1, 0.5 * 3.6) * lampK(1, 1) - 0.35) < 0.001 &&
      Math.abs(Math.min(1, 0.5 * 3.6 * lampK(1, 1)) - 0.63) < 0.001 &&
      [-1, -0.3, 0, 1].every((so, i, arr) =>
        i === 0 || lampK(so, 1) <= lampK(arr[i - 1], 1)) &&
      map.includes("const lampK = (solar: number, life: number) =>\n  (0.35 + 0.65 * (1 - sstep(SOLAR_DAWN_LO, SOLAR_DAWN_HI, solar))) *\n  (0.35 + 0.65 * life);") &&
      map.includes("const lamp = lampK(solar, life);") &&
      (map.match(new RegExp(site.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g")) ?? []).length === 2 &&
      !map.includes("lampFlick})");
    if (!ok)
      violation(
        "lamps off local time",
        "lampK(solar,life) dawn-band night mirror at both lamp sites outside the Nolli min (#321)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE FLUID REMEMBERS ATTENTION (wave 145, #322)", () => {
  /* Sinter heating ran with zero consumers after the dot body
     was deleted: fused/temp dead, SINTER_RADIUS unreferenced,
     rAF burning through the ramp to heat nothing. eff now lerps
     the pole amp to its zfade ceiling; rest/RM bit-identical.
     Failures: eff dropped, invR2 coupling (sign flip by mass),
     selected factor inside the lerp, step below render. */
  it("amp census recomputed; step precedes pole fill; formula pinned", async () => {
    const { CITY_MASS, NODES } = await import("../../app/experimental/data");
    const map = mapSrc();
    const amp0 = (id: string) => 0.45 + 0.55 * CITY_MASS[id];
    const ids = NODES.map((n) => n.id);
    const saturated = ids.filter((id) => amp0(id) >= 1 - 1e-9);
    const material = ids.filter((id) => amp0(id) <= 0.87);
    const contact = Math.min(...ids.map(amp0));
    const ok =
      ids.length === 14 &&
      saturated.length === 1 && saturated[0] === "grokset" &&
      Math.abs(amp0("grokset") - 1) < 1e-9 &&
      Math.abs(amp0("skillopt") - 0.9828) < 0.001 &&
      material.length === 12 &&
      Math.abs(contact - 0.621875) < 1e-9 &&
      Math.abs((1 - 0.62 * contact) - 0.6144375) < 1e-9 &&
      Math.abs((1 - 0.62 * 1) - 0.38) < 1e-9 &&
      /* full dive + eff 1 keeps today's selected amp exactly */
      Math.abs(1 * (1 - 0.62 * 1) - 0.38) < 1e-9 &&
      map.indexOf("const sinterEff = new Map<string, number>();") > 0 &&
      map.indexOf("const sinterEff = new Map<string, number>();") <
        map.indexOf("const pb = poleBuf.current;") &&
      map.includes("const amp0 = zfade * (0.45 + 0.55 * m);") &&
      map.includes("const eff = sinterEff.get(n.id) ?? 0;") &&
      map.includes("pb[i * 4 + 2] = (amp0 + (zfade - amp0) * eff) *") &&
      map.includes("(selectedRef.current === n.id ? 1 - 0.62 * dive : 1);") &&
      map.includes("sinterEff.set(id, eff);") &&
      map.includes("canvas.dataset.sinter = sinterReadout;") &&
      !/\bfused\b/.test(map) &&
      !map.includes("SINTER_RADIUS") &&
      !map.includes("58 - 32 * m) * eff") &&
      !map.includes("(0.45 + 0.55 * m) * eff");
    if (!ok)
      violation(
        "fluid forgot attention (sinter eff uncoupled or misordered)",
        "sinter step above pole fill, amp = (amp0 + (zfade-amp0)*eff) then selected factor, no fused/SINTER_RADIUS (#322)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("STRAND RING GRADES ITS EVIDENCE (wave 145, #323)", () => {
  /* Ring was binary r=4.6: shared-5 pair wore the shared-8 ring
     (1.6x area overstatement). Area proportional to shared,
     anchored 4.6 at max; not evidenceT (vanishes at arc gate).
     Failures: sqrt dropped, anchor moved, binary restored,
     evidenceT substituted, denominator spelled. */
  it("shared census + radius table recomputed; sqrt form pinned", async () => {
    const { LINKS, SHARED_OF, EVIDENCE_MAX_SHARED } =
      await import("../../app/experimental/data");
    const exp = expSrc();
    const fmt = (x: number) => String(Math.round(x * 100) / 100);
    const sharedOf = LINKS.map(([a, b]) => SHARED_OF.get(`${a}|${b}`));
    const ringed = new Set(LINKS.flat());
    const r = (shared: number) => 4.6 * Math.sqrt(shared / EVIDENCE_MAX_SHARED);
    const ok =
      LINKS.length === 3 &&
      JSON.stringify(sharedOf) === JSON.stringify([8, 5, 8]) &&
      ringed.size === 6 &&
      EVIDENCE_MAX_SHARED === 8 &&
      fmt(r(8)) === "4.6" && fmt(r(5)) === "3.64" &&
      Math.abs((r(5) / r(8)) ** 2 - 0.625) < 1e-12 &&
      Math.abs(1 / 0.625 - 1.6) < 1e-12 &&
      exp.includes("r={fmt(4.6 * Math.sqrt(shared / EVIDENCE_MAX_SHARED))}") &&
      exp.includes("const partner = LINKS.find(([a, b]) => a === id || b === id);") &&
      exp.includes("SHARED_OF.get(`${id}|${partner[0] === id ? partner[1] : partner[0]}`)") &&
      exp.includes("EVIDENCE_MAX_SHARED") &&
      !exp.includes('r="4.6"') &&
      !exp.includes("evidenceT(shared") &&
      !exp.includes("Math.sqrt(shared / 8)");
    if (!ok)
      violation(
        "strand ring off evidence",
        "ring area proportional to shared via 4.6*sqrt(shared/EVIDENCE_MAX_SHARED), partner lookup (#323)",
        "app/experimental/Experimental.tsx",
      );
  });
});

describe("THE COURIER SHADOW KEEPS LOCAL TIME (wave 146, #324)", () => {
  /* Courier shadow direction obeyed SUN_SHADOW but strength was
     flat 0.32*fadeW: full shadow on the night side where the
     city incident law says mean 0.51, a tenth of the disc none.
     incidentOf hoisted, exactly 2 consumers. Failures: incidentW
     dropped, offset respelled, solar sign flip, fadeW dropped,
     z-term dropped. */
  it("incident table + cap census recomputed; two consumers pinned", () => {
    const map = mapSrc();
    const m = map.match(/const LIGHT_DIR = \{ x: (-?[\d.]+), y: (-?[\d.]+), z: (-?[\d.]+) \}/)!;
    const L = { x: +m[1], y: +m[2], z: +m[3] };
    const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
    const incidentOf = (v: { x: number; y: number; z: number }) =>
      clamp(v.z * 1.4, 0, 1) *
      clamp(0.25 + v.x * L.x + v.y * L.y + v.z * L.z, 0, 1);
    /* cap census: z uniform [0.22,1] x phi grid */
    let zero = 0, sum = 0, n = 0;
    for (let zi = 0; zi < 200; zi++) {
      const z = 0.22 + 0.78 * (zi + 0.5) / 200;
      const r = Math.sqrt(1 - z * z);
      for (let pi = 0; pi < 360; pi++) {
        const phi = pi / 360 * Math.PI * 2;
        const inc = incidentOf({ x: r * Math.cos(phi), y: r * Math.sin(phi), z });
        if (inc === 0) zero++;
        sum += inc; n++;
      }
    }
    const ok =
      Math.abs(incidentOf(L) - 0.8974) < 0.001 &&
      incidentOf({ x: 0, y: 0, z: 0.99 }) > 0 &&
      /* night: solar <= -0.25 kills at any z */
      incidentOf({ x: -2 * L.x, y: -2 * L.y, z: 0.22 }) === 0 &&
      /* solar >= 0.75 and z >= 0.714 saturates exact */
      incidentOf({ x: L.x * 0.5, y: L.y * 0.5, z: 0.99 }) === 1 &&
      Math.abs(zero / n - 0.1058) < 0.01 &&
      Math.abs(sum / n - 0.5089) < 0.01 &&
      map.includes("const incidentOf = (v: Vec) => clamp(v.z * 1.4, 0, 1) *") &&
      map.includes("clamp(0.25 + v.x * LIGHT_DIR.x + v.y * LIGHT_DIR.y") &&
      (map.match(/incidentOf\(/g) ?? []).length === 2 &&
      map.includes("const incident = incidentOf(cp);") &&
      map.includes("const incidentW = incidentOf(wp);") &&
      map.includes("0.32 * fadeW * incidentW") &&
      !map.includes("0.32 * fadeW}") &&
      (map.match(/rgba\(5,9,20/g) ?? []).length === 8;
    if (!ok)
      violation(
        "courier shadow off local time",
        "incidentOf hoisted once, city+courier consumers, alpha 0.32*fadeW*incidentW (#324)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("TITLE INK FOLLOWS THE TITLE (wave 146, #325)", () => {
  /* Departure + skill-ref anchors printed flat 400 while the
     same titles print inkW(destination) in h3/lanes/pill:
     24/24 under-inked, combined mean exactly 625. See-also
     anchors grade by evidence, untouched. Failures: one site
     dropped, capped ramp, source-id, flat spelled. */
  it("anchor census recomputed; both sites pinned before aria-label", async () => {
    const { DEPARTURES, SKILL_REFS, inkW } =
      await import("../../app/experimental/data");
    const exp = expSrc();
    const isl = stripComments(read("app/experimental/islands.tsx"));
    const dep = [...DEPARTURES.values()].filter((v) => v !== null) as string[];
    const depW = dep.map(inkW);
    const refs = [...SKILL_REFS.values()].flat();
    const refW = refs.map(inkW);
    const all = [...depW, ...refW];
    const ok =
      dep.length === 6 &&
      JSON.stringify(depW) === JSON.stringify([700, 600, 550, 700, 600, 575]) &&
      depW.reduce((a, b) => a + b, 0) === 3725 &&
      SKILL_REFS.size === 12 && refs.length === 18 &&
      Math.min(...refW) === 550 && Math.max(...refW) === 800 &&
      refW.reduce((a, b) => a + b, 0) === 11275 &&
      all.length === 24 && Math.min(...all) > 400 &&
      all.reduce((a, b) => a + b, 0) / 24 === 625 &&
      isl.includes("style={{ fontWeight: inkW(next.id) }}") &&
      isl.includes("inkW, presentOf,") &&
      exp.includes("style={{ fontWeight: inkW(m.id) }}") &&
      isl.indexOf("fontWeight: inkW(next.id)") <
        isl.indexOf("aria-label={`Next to join after") &&
      exp.indexOf("fontWeight: inkW(m.id)") <
        exp.indexOf("aria-label={`${m.title}, where ${i} was used`}");
    if (!ok)
      violation(
        "title anchor ink off mass",
        "departure inkW(next.id) + skill-ref inkW(m.id), style before aria-label (#325)",
        "app/experimental/islands.tsx",
      );
  });
});

describe("THE PRUNE TONE WEIGHS ITS STEP (wave 147, #326)", () => {
  /* Prune/take-back voiced flat gainScale 0.5 while the applied
     CORRECT step spans 3.97x across eta/p (40 chip slots, p in
     [0.253485, 0.529964], median exactly 1/3). Gain now
     0.5*|applied|/PRUNE_TONE_REF, ref = 0.55*2/3 (median chip,
     first prune — anchor keeps 0.5 exact), ceiling 0.75.
     Applied, not raw: at the -0.9 clamp re-prunes move
     0.12 then 0 while raw delta reads 0.30/0.19. Tone moved
     inside apply() at landing; refused/unapplied stays silent.
     Failures: flat 0.5, sqrt, raw delta, take-back recomputed,
     ref spelled, tone above apply. */
  it("p census + clamp sequence recomputed; applied-step wiring pinned", async () => {
    const { NODES, ENTRY_TOKENS, LINKS } =
      await import("../../app/experimental/data");
    const map = mapSrc();
    const ordered = [...NODES].sort((a, b) => a.idx.localeCompare(b.idx));
    const poolOf = (id: string) => {
      if (id === "contact")
        return [{ id: "skillopt", prior: 0.4 }, { id: "skills", prior: 0.28 }];
      const mine = ENTRY_TOKENS.get(id)!;
      const linked = new Set(LINKS.flatMap(([a, b]) =>
        a === id ? [b] : b === id ? [a] : []));
      return ordered
        .filter((m) => m.id !== id && m.id !== "skills" && m.id !== "contact")
        .map((m) => {
          let shared = 0;
          for (const t of ENTRY_TOKENS.get(m.id)!) if (mine.has(t)) shared += 1;
          return { id: m.id, shared, idx: ordered.indexOf(m) };
        })
        .filter((c) => c.shared >= 1)
        .sort((a, b) => b.shared - a.shared ||
          Number(linked.has(b.id)) - Number(linked.has(a.id)) ||
          a.idx - b.idx)
        .slice(0, 5)
        .map((c) => ({ id: c.id, prior: Math.min(1, 0.25 + 0.11 * c.shared) }));
    };
    const predict = (id: string) => {
      const scored = poolOf(id)
        .map((c) => ({ ...c, score: c.prior }))
        .sort((a, b) => b.score - a.score || b.prior - a.prior);
      if (scored.length <= 2) return scored.map((c) => c.id);
      const eps = scored.slice(2).sort((a, b) => b.score - a.score)[0];
      return [...scored.slice(0, 2).map((c) => c.id), eps.id];
    };
    const ps: number[] = [];
    for (const n of NODES) {
      const pool = poolOf(n.id);
      const shown = predict(n.id);
      const scores = shown.map((id) =>
        pool.find((c) => c.id === id)?.prior ?? 0.1);
      const peak = Math.max(...scores);
      const exps = scores.map((v) => Math.exp(v - peak));
      const tot = exps.reduce((a, b) => a + b, 0);
      shown.forEach((_, i) => ps.push(exps[i] / tot));
    }
    const sorted = [...ps].sort((a, b) => a - b);
    const REF = 0.55 * 2 / 3;
    const gain = (eta: number, p: number) => 0.5 * eta * (1 - p) / REF;
    /* clamp sequence: grokset hand priors {1, 0.69, 0.47},
       re-prune ucsc-research, eta ladder 0.55/0.45/0.35/0.22 */
    const hand = [1, 0.69, 0.47];
    let w = 0;
    const applied: number[] = [];
    [0.55, 0.45, 0.35, 0.22].forEach((eta) => {
      const scores = [hand[0], hand[1], hand[2] + w];
      const peak = Math.max(...scores);
      const exps = scores.map((v) => Math.exp(v - peak));
      const p = exps[2] / exps.reduce((a, b) => a + b, 0);
      const next = Math.max(-0.9, Math.min(1.2, w - eta * (1 - p)));
      applied.push(next - w);
      w = next;
    });
    const near = (a: number, b: number, e = 1e-4) => Math.abs(a - b) < e;
    const pruneAt = map.indexOf("const commitPrune");
    const stepAt = map.indexOf("const undone = pruneStep(", pruneAt);
    const toneAt = map.indexOf("turnToneRef.current(to, -1,", pruneAt);
    const ok =
      ps.length === 40 &&
      near(sorted[0], 0.253485, 1e-6) && near(sorted[39], 0.529964, 1e-6) &&
      near((sorted[19] + sorted[20]) / 2, 1 / 3, 1e-9) &&
      near(gain(0.55, 1 / 3), 0.5, 1e-12) &&
      near(gain(0.55, sorted[39]), 0.3525) &&
      near(gain(0.55, sorted[0]), 0.5599) &&
      near(gain(0.22, sorted[39]), 0.1410) &&
      near(gain(0.22, sorted[0]), 0.2240) &&
      near(gain(0.55, sorted[0]) / gain(0.22, sorted[39]), 3.9705, 1e-3) &&
      near(0.5 * 0.55 / REF, 0.75, 1e-12) &&
      applied.length === 4 &&
      near(applied[0], -0.4106) && near(applied[1], -0.3673) &&
      near(applied[2], -0.1221) && applied[3] === 0 &&
      map.includes("const PRUNE_TONE_REF = 0.55 * 2 / 3;") &&
      !map.includes("0.3667") &&
      map.includes("delta: next - (prev ?? 0)") &&
      map.includes("0.5 * Math.abs(undone.delta) / PRUNE_TONE_REF") &&
      map.includes("0.5 * Math.abs(lp.delta) / PRUNE_TONE_REF") &&
      map.includes("prevUpdates: number; delta: number;") &&
      !map.includes(": crankContour(POP_RUIN, 1), 0, 0.5);") &&
      (map.match(/turnToneRef\.current\(/g) ?? []).length === 2 &&
      stepAt > pruneAt && toneAt > stepAt;
    if (!ok)
      violation(
        `prune tone off its step (slots=${ps.length} p=${sorted[0]}..${sorted[39]} applied=${applied})`,
        "gain 0.5*|applied|/PRUNE_TONE_REF (ref 0.55*2/3 derived), pruneStep returns applied delta, tone inside apply, take-back reads lp.delta (#326)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE GROUND RULE FITS ITS TOWN (wave 147, #327)", () => {
  /* Shadow/trees fit clusterW since w122/w139; the ground line
     stayed full 248 for all 16 rendered skylines — 14 towns on
     a rule 2.45-4.90x their cluster, contact 79.6% empty.
     Width clusterW+12 centred on 124; 12 = papers' margin
     (248-236) so papers stay 0-248 exact. x2's 130 is 124+6,
     not the shadow's cx=130. Failures: full width restored,
     margin dropped, centred on shadow. */
  it("16-skyline census recomputed; derived ground pinned", async () => {
    const { NODES, SKILLS, PRINTED_SLOT, printedSkyline, skillSkyline } =
      await import("../../app/experimental/data");
    const exp = expSrc();
    const entries = NODES.filter((n) => n.id !== "skills")
      .map((n) => printedSkyline(n).length);
    const districts = SKILLS.map((s) => skillSkyline(s.items).length);
    const items = [...entries, ...districts];
    const census: Record<number, number> = {};
    for (const k of items) census[k] = (census[k] ?? 0) + 1;
    const widths = items.map((k) => PRINTED_SLOT * k);
    const grounds = widths.map((w) => w + 12);
    const ratios = grounds.map((g, i) => g / widths[i]);
    const near = (a: number, b: number, e = 0.01) => Math.abs(a - b) < e;
    const ok =
      items.length === 16 &&
      JSON.stringify(census) ===
        JSON.stringify({ 3: 1, 4: 3, 5: 3, 6: 7, 14: 2 }) &&
      near(Math.max(...widths), 236, 1e-9) &&
      near(Math.max(...grounds), 248, 1e-9) &&
      grounds.filter((g) => near(g, 248, 1e-9)).length === 2 &&
      near(Math.min(...grounds), 62.57) &&
      near(Math.max(...ratios), 1.237, 0.001) &&
      near(248 / Math.min(...widths), 4.904, 0.001) &&
      exp.includes("x1={118 - clusterW / 2}") &&
      exp.includes("x2={130 + clusterW / 2}") &&
      !exp.includes('<line className="sky-ground" x1={0}') &&
      exp.includes("cx={130}") && exp.includes("rx={clusterW / 2}");
    if (!ok)
      violation(
        `ground rule off its town (items=${items} census=${JSON.stringify(census)} maxRatio=${Math.max(...ratios)})`,
        "sky-ground x1=118-clusterW/2 x2=130+clusterW/2 (clusterW+12 centred 124, papers 0-248 exact) (#327)",
        "app/experimental/Experimental.tsx",
      );
  });
});

describe("NO SOUNDS THROUGH THE PLANET (wave 148, #328)", () => {
  /* Turn tone voices the chip TARGET city depth-free while echo
     partners obey depthOf since w119 — 21/40 rest chip slots
     sit at cos<0.05 from the selected city (worst -0.9282) and
     sounded full gain, hard pan, unfiltered from behind the
     planet. depth=true on turnTone only; front dep={1,1,0}
     exact so w147's step table is bit-identical front-side.
     Crank/source stay exempt (held w149 / under the hand).
     Failures: depth arg dropped, crank/firePluck given depth,
     pan unscaled, second depthOf, readout raw. */
  it("chip-slot cos census + law table recomputed; depth wiring pinned", async () => {
    const { NODES, ENTRY_TOKENS, LINKS } =
      await import("../../app/experimental/data");
    const map = mapSrc();
    const ordered = [...NODES].sort((a, b) => a.idx.localeCompare(b.idx));
    const poolOf = (id: string) => {
      if (id === "contact")
        return [{ id: "skillopt", prior: 0.4 }, { id: "skills", prior: 0.28 }];
      const mine = ENTRY_TOKENS.get(id)!;
      const linked = new Set(LINKS.flatMap(([a, b]) =>
        a === id ? [b] : b === id ? [a] : []));
      return ordered
        .filter((m) => m.id !== id && m.id !== "skills" && m.id !== "contact")
        .map((m) => {
          let shared = 0;
          for (const t of ENTRY_TOKENS.get(m.id)!) if (mine.has(t)) shared += 1;
          return { id: m.id, shared, idx: ordered.indexOf(m) };
        })
        .filter((c) => c.shared >= 1)
        .sort((a, b) => b.shared - a.shared ||
          Number(linked.has(b.id)) - Number(linked.has(a.id)) ||
          a.idx - b.idx)
        .slice(0, 5)
        .map((c) => ({ id: c.id, prior: Math.min(1, 0.25 + 0.11 * c.shared) }));
    };
    const predict = (id: string) => {
      const scored = poolOf(id)
        .map((c) => ({ ...c, score: c.prior }))
        .sort((a, b) => b.score - a.score || b.prior - a.prior);
      if (scored.length <= 2) return scored.map((c) => c.id);
      const eps = scored.slice(2).sort((a, b) => b.score - a.score)[0];
      return [...scored.slice(0, 2).map((c) => c.id), eps.id];
    };
    const vec = (id: string) => {
      const n = NODES.find((m) => m.id === id)!;
      const la = n.lat * Math.PI / 180, lo = n.lon * Math.PI / 180;
      return [Math.cos(la) * Math.cos(lo), Math.sin(la),
        Math.cos(la) * Math.sin(lo)];
    };
    const slots: { from: string; to: string; cos: number }[] = [];
    for (const n of NODES) {
      const a = vec(n.id);
      for (const to of predict(n.id)) {
        const b = vec(to);
        slots.push({ from: n.id, to,
          cos: a[0] * b[0] + a[1] * b[1] + a[2] * b[2] });
      }
    }
    const back = slots.filter((s) => s.cos < 0.05);
    const front = slots.filter((s) => s.cos >= 0.05);
    const worst = [...slots].sort((a, b) => a.cos - b.cos)[0];
    const dep = (z: number) => {
      const t = Math.max(0, Math.min(1, (0.05 - z) / 1.05));
      return { gain: 1 - 0.68 * t, pan: 1 - 0.65 * t,
        cutoff: t > 0 ? 3000 - 2500 * t : 0 };
    };
    const backGains = back.map((s) => dep(s.cos).gain);
    const near = (a: number, b: number, e = 1e-4) => Math.abs(a - b) < e;
    const ok =
      slots.length === 40 && back.length === 21 && front.length === 19 &&
      near(worst.cos, -0.9282) &&
      [worst.from, worst.to].sort().join() === "skillopt,ucsc-research" &&
      near(Math.min(...front.map((s) => s.cos)), 0.0644) &&
      near(Math.min(...backGains), 0.367, 0.001) &&
      near(Math.max(...backGains), 0.936, 0.001) &&
      dep(1).gain === 1 && dep(1).pan === 1 && dep(1).cutoff === 0 &&
      dep(0.05).gain === 1 && dep(0.05).cutoff === 0 &&
      near(dep(-1).gain, 0.32, 1e-12) && near(dep(-1).pan, 0.35, 1e-12) &&
      dep(-1).cutoff === 500 &&
      near(0.1410 * dep(-1).gain, 0.0451, 0.0001) &&
      (map.match(/const depthOf/g) ?? []).length === 1 &&
      (map.match(/depthOf\(/g) ?? []).length === 2 &&
      map.includes("depth = false) => {") &&
      map.includes("delayMs, gainScale, depth);") &&
      map.includes("const dep = depth ? depthOf(id) : { gain: 1, pan: 1, cutoff: 0 };") &&
      map.includes(": crankContour(POP_RUIN, 1), 0, gainScale, true);") &&
      map.includes("index * 40, 1 / Math.sqrt(count));") &&
      map.includes("pk.stretch / PLUCK_FIRE_PX);") &&
      map.includes("cv.dataset.pluckGain = (gainScale * dep.gain).toFixed(3);") &&
      map.includes("${id}:${(panOf(id) * dep.pan).toFixed(2)}");
    if (!ok)
      violation(
        `turn tone sounds through the planet (slots=${slots.length} back=${back.length} worst=${worst.from}>${worst.to} ${worst.cos})`,
        "depth=true on turnTone only, one depthOf (2 consumers: main dep + echo edep), front dep identity, effective pluckGain/pluckPan readout, crank/firePluck depth-free (#328)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE YEAR TICK KNOWS THE CROWD (wave 148, #329)", () => {
  /* Year ticks printed flat 400 while alive-at-Jan-1 (half-open,
     LANE_EXCLUDED fenced) is {2025:2, 2026:8=LANES.length,
     2027:0} — 2026, when the record runs eight-deep, inked no
     heavier than empty 2027. 400+400*alive/LANES.length ->
     {500,800,400}, 2027 anchor. Failures: fence dropped
     ({4,10,0}, alive exceeds lanes), ramp respelled, spelled
     denominator, flat restored. */
  it("alive census recomputed; derived tick ink pinned", async () => {
    const { NODES, LANES, LANE_EXCLUDED } =
      await import("../../app/experimental/data");
    const exp = expSrc();
    const aliveAt = (yr: number, fenced: boolean) => NODES.filter((n) =>
      (!fenced || !LANE_EXCLUDED.has(n.id)) &&
      n.span[0] <= yr && yr < n.span[1]).length;
    const years = [2025, 2026, 2027];
    const alive = years.map((y) => aliveAt(y, true));
    const unfenced = years.map((y) => aliveAt(y, false));
    const weights = alive.map((a) => 400 + 400 * a / LANES.length);
    const ok =
      LANES.length === 8 &&
      JSON.stringify(alive) === JSON.stringify([2, 8, 0]) &&
      JSON.stringify(unfenced) === JSON.stringify([4, 10, 0]) &&
      alive.every((a) => a <= LANES.length) &&
      JSON.stringify(weights) === JSON.stringify([500, 800, 400]) &&
      exp.includes("const aliveAt = (yr: number) => NODES.filter((n) =>") &&
      exp.includes("!LANE_EXCLUDED.has(n.id) && n.span[0] <= yr && yr < n.span[1]).length;") &&
      exp.includes('"--ink-w": 400 + 400 * aliveAt(yr) / LANES.length') &&
      !exp.includes("400 + 400 * aliveAt(yr) / 8");
    if (!ok)
      violation(
        `year tick blind to the crowd (alive=${alive} weights=${weights})`,
        "--ink-w 400+400*aliveAt(yr)/LANES.length on lane-tick g, aliveAt half-open + LANE_EXCLUDED fenced, derived denominator (#329)",
        "app/experimental/Experimental.tsx",
      );
  });
});

describe("THE QUOTE IS A TURN, IT TRAVELS (wave 149, #330)", () => {
  /* Quoting rang matched cities in place but the turn never
     travelled: 100 quote-hit instances over 26 body bullets
     (median 4, max 7), 73 on no authored arc. Each NEW hit now
     spawns one ice pulse source->hit, copres derived from span
     overlap/min-span (0 on 15/100, 1 on 68/100 — fallback 0
     would slow 85 to the 167-frame floor), gain n/maxN scaled
     at all 3 draw sites with ?? 1 so existing pulses are exact.
     Failures: dedupe dropped, loud true, copres fallback, gain
     flat/sqrt, core unscaled. */
  it("quote census recomputed; dedupe/copres/gain pinned", async () => {
    const { NODES, quoteMatches, pulseSpeedOf, LANE_EXCLUDED } =
      await import("../../app/experimental/data");
    const map = mapSrc();
    const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));
    let bullets = 0, inst = 0, cop0 = 0, cop1 = 0, finS = 0, finL = 0;
    const per: number[] = [], nd: Record<number, number> = {};
    const frames = new Set<number>();
    for (const n of NODES) for (const b of n.body) {
      bullets++;
      const h = quoteMatches(b, n.id);
      per.push(h.size);
      for (const [hit, hh] of h) {
        inst++; nd[hh.n] = (nd[hh.n] ?? 0) + 1;
        const c = byId[hit];
        const ov = Math.max(0, Math.min(n.span[1], c.span[1]) -
          Math.max(n.span[0], c.span[0]));
        const cop = Math.max(0, Math.min(1, ov / Math.min(
          n.span[1] - n.span[0], c.span[1] - c.span[0])));
        if (cop === 0) cop0++;
        if (cop === 1) cop1++;
        frames.add(Math.round(1 / pulseSpeedOf(cop)));
        if (LANE_EXCLUDED.has(n.id)) finS++;
        if (LANE_EXCLUDED.has(hit)) finL++;
      }
    }
    per.sort((x, y) => x - y);
    const ok =
      bullets === 26 && per[13] === 4 && Math.max(...per) === 7 &&
      inst === 100 && cop0 === 15 && cop1 === 68 &&
      finS === 19 && finL === 15 &&
      JSON.stringify(nd) === JSON.stringify({ 1: 67, 2: 19, 3: 8, 4: 4, 5: 2 }) &&
      JSON.stringify([...frames].sort((x, y) => x - y)) ===
        JSON.stringify([100, 119, 125, 127, 145, 151, 167]) &&
      map.includes("if (source) quotePulseRef.current(source, hits, prev.source, prev.hits);") &&
      map.includes("if (prevSource === source && prevHits.has(hit)) continue;") &&
      map.includes("shared: h.n, dir: 0, copres }, false, false, h.n / maxN);") &&
      !map.includes("copres: 0") &&
      map.includes("gain: gain ?? 1,") &&
      (map.match(/p\.gain \?\? 1/g) ?? []).length === 3 &&
      map.includes("const fade = (1 - k / 5) * 0.95 * (p.gain ?? 1);") &&
      map.includes("0.8 * (p.gain ?? 1));") &&
      map.includes("0.95 * (p.gain ?? 1)})`");
    if (!ok)
      violation(
        `quote turn does not travel (bullets=${bullets} inst=${inst} cop0=${cop0} cop1=${cop1})`,
        "one deduped ice pulse per new quote hit, copres overlap/min-span derived, gain n/maxN at 3 draw sites ?? 1 (#330)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE KICKER KEEPS THE SPAN (wave 149, #331)", () => {
  /* Index kicker printed flat 400: 2.32yr degree = 0.17yr bot.
     kickerW 400+300*span/KICKER_MAX_SPAN (derived max closed
     span), open/fenced 400 anchors. Failures: fence dropped
     (contact 2.41 becomes max, education 700->688), ramp 400,
     spelled denominator, flat restored. */
  it("duration census recomputed; derived kicker ink pinned", async () => {
    const { NODES, kickerW, KICKER_MAX_SPAN, LANE_EXCLUDED } =
      await import("../../app/experimental/data");
    const exp = expSrc();
    const data = stripComments(read("app/experimental/data.ts"));
    const css = stripComments(read("app/experimental/experimental.css"));
    const weights = Object.fromEntries(NODES.map((n) => [n.id, kickerW(n)]));
    const unfencedMax = Math.max(...NODES.map((n) => n.span[1] - n.span[0]));
    const ok =
      Math.abs(KICKER_MAX_SPAN - 2.32) < 1e-9 &&
      Math.abs(unfencedMax - 2.41) < 1e-9 &&
      JSON.stringify(weights) === JSON.stringify({
        skillopt: 400, grokset: 400, education: 700, orchestrade: 453,
        genplay: 454, "ucsc-research": 497, algoverse: 485, tutor: 625,
        trustd: 454, vitae: 465, retention: 485, discord: 422,
        skills: 400, contact: 400 }) &&
      data.includes("n.open || LANE_EXCLUDED.has(n.id) ? 400") &&
      data.includes("Math.round(400 + 300 * (n.span[1] - n.span[0]) / KICKER_MAX_SPAN)") &&
      !data.includes("/ 2.32") &&
      exp.includes('<div className="idx-when" style={{ fontWeight: kickerW(n) }}>') &&
      !/\.idx-when\{[^}]*font-weight/.test(css) &&
      LANE_EXCLUDED.size === 2;
    if (!ok)
      violation(
        `kicker blind to span (max=${KICKER_MAX_SPAN} weights=${JSON.stringify(weights)})`,
        "kickerW 400+300*span/KICKER_MAX_SPAN derived, open||LANE_EXCLUDED fence, fontWeight on idx-when only (#331)",
        "app/experimental/data.ts",
      );
  });
});

describe("THE CHIP FLIES FROM WHERE YOU THREW IT (wave 150, #332)", () => {
  /* Fixed dir*190 target: travel 190-|dx| shrank with throw,
     hung at 190, reversed past it. fromDx anchors flat 190.
     Failures: fixed restored, sign flip, keyboard offset,
     nonzero default, onChipUp drops dx. */
  it("travel census flat; fly form and call sites pinned", () => {
    const map = mapSrc();
    const commit = Number(map.match(/PRUNE_COMMIT_PX = (\d+)/)?.[1]);
    const flick = Number(map.match(/PRUNE_FLICK_PX = (\d+)/)?.[1]);
    const releases = [0, flick, commit, 100, 150, 190, 250, 320];
    const today = releases.map((dx) => 190 - dx);
    const shipped = releases.map((dx) => (dx + 190) - dx);
    const calls = (map.match(/commitPrune\(/g) ?? []).length;
    const ok =
      commit === 56 && flick === 40 &&
      JSON.stringify(today) === JSON.stringify([190, 150, 134, 90, 40, 0, -60, -130]) &&
      shipped.every((t) => t === 190) &&
      map.includes("viaKeyboard: boolean, fromDx = 0") &&
      map.includes('dx: fromDx + dir * 190, phase: "fly"') &&
      !map.includes("dx: dir * 190") &&
      map.includes("commitPrune(g.id, dx >= 0 ? 1 : -1, false, dx)") &&
      map.includes("commitPrune(tid, 1, true);") &&
      calls === 2 &&
      map.includes("window.setTimeout(apply, 190)") &&
      map.indexOf("if (reduced.current) { apply(); return true; }") <
        map.indexOf('dx: fromDx + dir * 190, phase: "fly"');
    if (!ok)
      violation(
        `chip flies from fixed target (calls=${calls} today=${today})`,
        "fly dx fromDx + dir*190, fromDx=0 default, gesture passes dx, keyboard bare, RM before fly (#332)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("THE HANDOVER WAITS ITS GAP (wave 150, #333)", () => {
  /* Departure arrow flat 400 for 0mo and 2.04mo waits alike.
     handoverW 700->400 over derived HANDOVER_MAX_GAP, arrow
     span only. Failures: ramp inverted, spelled denominator,
     whole-line weight, flat restored, gap from span starts. */
  it("gap census recomputed; arrow ink pinned", async () => {
    const { NODES, DEPARTURES, HANDOVER_MAX_GAP, handoverW } =
      await import("../../app/experimental/data");
    const data = stripComments(read("app/experimental/data.ts"));
    const islands = stripComments(read("app/experimental/islands.tsx"));
    const css = stripComments(read("app/experimental/experimental.css"));
    const weights = Object.fromEntries(
      [...DEPARTURES].filter(([, next]) => next !== null).map(([id, next]) => [
        id,
        handoverW(
          NODES.find((n) => n.id === next)!.span[0] -
          NODES.find((n) => n.id === id)!.span[1]),
      ]),
    );
    const ok =
      Math.abs(HANDOVER_MAX_GAP - 0.17) < 1e-6 &&
      weights.discord === 700 && weights.trustd === 559 &&
      weights["ucsc-research"] === 559 && weights.vitae === 559 &&
      weights.algoverse === 400 && weights.retention === 400 &&
      Object.keys(weights).length === 6 &&
      data.includes("Math.round(400 + 300 * (1 - gapYears / HANDOVER_MAX_GAP))") &&
      !data.includes("/ 0.17") &&
      islands.includes("handoverW(next.span[0] - source.span[1])") &&
      islands.includes("fontWeight: inkW(next.id)") &&
      !/\.idx-departure\{[^}]*font-weight/.test(css);
    if (!ok)
      violation(
        `handover blind to gap (max=${HANDOVER_MAX_GAP} weights=${JSON.stringify(weights)})`,
        "handoverW 400+300*(1-gap/HANDOVER_MAX_GAP) derived, arrow span only, css flat (#333)",
        "app/experimental/data.ts",
      );
  });
});
