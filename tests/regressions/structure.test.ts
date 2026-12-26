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
    const small = [...css.matchAll(/\.idx-entry\.plate \.idx-(?:num|when|authors)\{color:rgba\(238,248,255,([\d.]+)\)\}/g)];
    if (!pool || !stop || !cap || small.length < 3)
      violation(
        "plate pool/stop/caption/small-text alpha unparsable",
        "keep pool rgba(203,234,251,a), top stop hex, .th-cap and plate num/when/authors rgba(238,248,255,a) explicit",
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

describe("index prose clears the ghost numeral", () => {
  /* Mistake #17 (2026-12-17): prose capped at 692px on the claim it
     left a gutter before the ghost numeral, but at the 1180px wrap
     cap prose ends 96+692=788px into the 1124px entry while the
     numeral's left edge sits ~769px in — full lines ran 16px into
     the first digit at 1280/1440 (measured). Model the geometry:
     numeral "02.2" at tabular 800 weight measures ~2.16em wide. */
  const css = stripComments(read("app/experimental/experimental.css"));
  it("prose/authors/tags/links caps end >=12px before the numeral", () => {
    const font = css.match(/\.idx-ghost-num\{font-size:(\d+)px/);
    const caps = [".idx-authors", ".idx-main p", ".idx-tags", ".idx-links"].map(
      (sel) => {
        const m = css.match(
          new RegExp(sel.replace(".", "\\.") + "\\{[^}]*max-width:(\\d+)px"),
        );
        return m ? parseInt(m[1]) : NaN;
      },
    );
    if (!font || caps.some(Number.isNaN))
      violation(
        "ghost numeral size or index column caps unparsable",
        "keep .idx-ghost-num font-size and 656px max-width caps explicit in experimental.css",
        "app/experimental/experimental.css",
      );
    const ghostLeft = 1124 - 18 - 2.16 * parseInt(font![1]);
    for (const cap of caps)
      if (96 + cap > ghostLeft - 12)
        violation(
          `index column cap ${cap}px ends ${Math.round(96 + cap - ghostLeft)}px into the ghost numeral`,
          "cap prose/authors/tags/links at 656px (ends 752, numeral starts ~769 at the wrap cap)",
          "app/experimental/experimental.css",
        );
  });
  it("ghost column fits the shortest entry", () => {
    /* 2026-12-18: the >=1101px ghost column (172 numeral + 71
       skyline + 2x10 gaps + ~15 coords = 281px) outgrew the
       shortest entry (Say hello, 269px at 1440) — overflow:hidden
       sheared the numeral top and the coords sat on the bottom
       rule. Budget the column against that entry, 12px slack. */
    const wide = css.match(
      /@media \(min-width:1101px\)\{\s*\.idx-ghost \.idx-skyline\{width:(\d+)px;height:(\d+)px\}[\s\S]*?\.idx-ghost-num\{font-size:(\d+)px/,
    );
    const gap = css.match(/\.idx-ghost\{[^}]*gap:(\d+)px/);
    if (!wide || !gap)
      violation(
        "wide ghost column sizes unparsable",
        "keep the >=1101px skyline/numeral sizes and .idx-ghost gap explicit in experimental.css",
        "app/experimental/experimental.css",
      );
    const column =
      parseInt(wide![3]) + parseInt(wide![2]) + 2 * parseInt(gap![1]) + 15;
    if (column > 257)
      violation(
        `ghost column ${column}px outgrows the shortest entry (269px, 12px slack)`,
        "scale numeral + skyline down together (156 + 64 + 2x8 + 15 = 251) so the plate fits Say hello",
        "app/experimental/experimental.css",
      );
  });
  it("meridian fix stays inside its plate", () => {
    /* 2026-12-18, third surface of the plate-shear class: the
       meridian chart plotted lon/lat edge-to-edge, so extreme
       cities (Algoverse 172W, Say hello 68N/168W) put the r=9
       halo past the plate edge and overflow sheared it. The plot
       area insets by PAD >= halo radius + stroke on both axes. */
    const src = read("app/experimental/Experimental.tsx");
    const plate = src.match(/function MeridianPlate[\s\S]*?\n}/);
    const pad = plate?.[0].match(/const PAD = (\d+)/);
    if (!plate || !pad || !/x = PAD \+/.test(plate[0]) || !/y = PAD \+/.test(plate[0]))
      violation(
        "meridian plot has no inset \u2014 extreme-coordinate halos shear on the plate edge",
        "plot inside PAD >= 10 on both axes in MeridianPlate (x = PAD + ..., y = PAD + ...)",
        "app/experimental/Experimental.tsx",
      );
    if (parseInt(pad![1]) < 10)
      violation(
        `meridian PAD ${pad![1]}px is inside the r=9 halo \u2014 extreme fixes shear again`,
        "keep PAD >= 10 so the halo clears every plate edge",
        "app/experimental/Experimental.tsx",
      );
  });
  it("meridian graticule fades at its edges like the numeral", () => {
    /* 2026-12-20: the ghost numeral fades in from the left, but
       the meridian graticule behind it was hard-clipped at its
       box on all four sides — every Index entry carried a
       graph-paper rectangle with ruled edges beside the prose.
       The plate masks with the numeral's left fade plus soft
       right/top/bottom, intersected. */
    const rule = css.match(/\.idx-meridian\{[^}]*\}/)?.[0] ?? "";
    const ok = /mask-image:linear-gradient\(90deg,transparent,#000000 18%,#000000 9\d%,transparent\),linear-gradient\(180deg,transparent,#000000 1\d%,#000000 8\d%,transparent\)/.test(rule)
      && /mask-composite:intersect/.test(rule)
      && /-webkit-mask-composite:source-in/.test(rule);
    if (!ok)
      violation(
        "meridian graticule is hard-clipped at its plate edges again",
        "mask .idx-meridian with left 18% + soft right/top/bottom gradients, mask-composite:intersect (source-in for -webkit-)",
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
    const cap = src.match(/const capH = (\d+) \+ \(seedIn % (\d+)\);\s*if \(tallest\.h > capH\) \{\s*const hs = node \? 1 : capH \/ tallest\.h;/); /* #189: node skylines absolute, district keeps cap */
    const beacon = src.match(/className="sky-beacon"[^>]*cy=\{([\d.]+) - tallest\.h\} r=\{([\d.]+)\}/);
    if (!cap || !beacon)
      violation(
        "skyline height normalisation or beacon geometry unparsable",
        "keep capH = 36 + (seedIn % 4) normalisation (district skylines; node skylines absolute per #189) and sky-beacon cy={43.5 - tallest.h} r={2.6} in Experimental.tsx",
        "app/experimental/Experimental.tsx",
      );
    const maxCap = parseInt(cap![1]) + parseInt(cap![2]) - 1;
    const top = parseFloat(beacon![1]) - maxCap - parseFloat(beacon![2]);
    if (top < 0)
      violation(
        `skyline beacon top at y ${top.toFixed(1)} — clipped above the 58-tall viewBox`,
        "cap district tallest tower at 39 max so beacon cy 43.5-39=4.5 minus r 2.6 stays inside the viewBox (43.5 also clears printed-city absolute heights to 40: top y 0.9)",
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
  it("linked entry titles carry the ↗ marker, unlinked stay bare", () => {
    /* Tenth surface 2026-12-19: only 4 of 14 Index titles are links
       (papers, AI Discord Chatbot, Say hello), each duplicating the
       button below with no marker — a hidden duplicate. */
    const css = stripComments(read("app/experimental/experimental.css"));
    if (!/<h3>[\s\S]*?<i aria-hidden="true">↗<\/i>[\s\S]*?<\/h3>/.test(exp) ||
        !css.includes(".idx-entry h3 a i{"))
      violation(
        "linked entry title without ↗ marker — hidden duplicate of the Paper/View code/Send button below",
        "title link carries <i aria-hidden=\"true\">↗</i> styled by .idx-entry h3 a i, like the cover rows",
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
  it("OG card shows the calm hero, not the deleted chrome", () => {
    /* Seventh surface (found 2026-12-19): the shared-link card was
       captured before the calm pass, so every share still showed
       the bottom rail, zoom/FIT dock, hero pill row with solid
       azure Resume and the solid @GrokSet pill — the exact chrome
       deleted 2026-12-17, on the page's most-shared surface. A
       PNG cannot be source-scanned, so the reviewed capture is
       hash-pinned: regenerating the card must update this pin in
       the same commit, after looking at the new capture.
       Regenerated 2026-12-20 (second surface): the pinned card
       still showed the pre-slate solid-ice walker bubble and
       solid orbit packets (#53/#54) under heavy scanlines; the
       new capture is the current hero — slate packets/bubble,
       clear-glass pills, final stat values. Regenerated 2026-12-21
       with the fewer/larger mini-city towers (#81). */
    const png = readFileSync(join(ROOT, "public/assets/og-experimental.png"));
    const hash = createHash("sha256").update(png).digest("hex");
    if (hash !== "686b20367aacb74280e75113ffb390d8dfe1024868c45041d233ff0998f220d9")
      violation(
        "OG card changed without review — it may show deleted chrome (rail/dock/pill row/solid buttons) again",
        "capture the calm hero at 1200x630, inspect it (one nav, quiet links, no rail/dock/pills), then update the hash pin in structure.test.ts",
        "public/assets/og-experimental.png",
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
      /\.map-panel\{position:absolute;z-index:30;bottom:22px;right:22px/.test(css) &&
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
        "restore sheet-grab drag (rubber-band pow .72, dismiss dy>88 or flick vy>.45, springSheet dismiss), exitId render through close, pendingGhost pill->measured panelHeadRect, the panelHFrom height FLIP (460ms cubic-bezier(.32,.72,0,1), reduced-motion exempt), and the bottom:22px desktop panel anchor in MapPage.tsx + experimental.css",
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
      /#index \.idx-entry h3 a::after\{content:none\}/.test(blocks) &&
      /\.idx-cover-side\{display:block;max-width:none\}/.test(blocks) &&
      /\.idx-finale small\{white-space:nowrap\}/.test(blocks);
    if (!ok)
      violation(
        "print expands labelled link rows/entry titles with duplicate URLs or squeezes the cover side at print width (root print stylesheet leak)",
        "add @media print #index .idx-linkrows a::after,#index .idx-close-links a::after,#index .idx-entry h3 a::after{content:none}, #index a{text-decoration:none !important}, .idx-cover-side{display:block;max-width:none} and .idx-finale small{white-space:nowrap} in experimental.css",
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
         no keyboard scroll. Left/Right walk ORDERED like the
         footer prev/next, Up/Down scroll .panel-scroll. */
      /if \(selectedRef\.current\) \{\s*const i = ORDERED\.findIndex/.test(src) &&
      /select\(ORDERED\[\(i \+ dir \+ ORDERED\.length\) % ORDERED\.length\]\.id, true, dir\)/.test(src) &&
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
     Targeted zone rule + numeral go azure; targeted entry gets a
     gutter tick and wakes ghost/number like hover. Guards: tick
     animation is no-preference gated, forced-colors inks it
     CanvasText, print never shows it. */
  it(":target marks zone head and entry, degraded states guarded", () => {
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      /\.idx-entry:target::before\{content:"";position:absolute;left:2px/.test(css) &&
      /\.idx-entry:target \.idx-ghost-num\{-webkit-text-stroke-color:rgba\(92,161,255,\.42\)\}/.test(css) &&
      /@media \(prefers-reduced-motion:no-preference\)\{\s*\.idx-entry:target::before\{animation:arrival-tick/.test(css) &&
      /@media \(forced-colors:active\)\{\s*\.idx-entry:target::before\{background:CanvasText\}/.test(css) &&
      /@media print\{\s*\.idx-entry:target::before\{display:none\}/.test(css);
    if (!ok)
      violation(
        "anchor arrival unmarked or tick leaked into reduced-motion/forced-colors/print",
        "keep .idx-entry:target::before gutter tick + ghost wake, arrival-tick no-preference gated, CanvasText forced-colors, display:none print (zone-head target rule superseded wave 66: zone sections deleted)",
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
      /!e\.ctrlKey &&\s*\(\(dy > 0 && crank\.current\.year >= POP_T1 - 0\.001\) \|\|\s*\(dy < 0 && crank\.current\.year <= POP_T0 \+ 0\.001\)\)\) return;/.test(src) &&
      /Math\.exp\(-dy \* 0\.01\)/.test(src); /* #33 pin superseded by #157 crank form */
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
      !/\.idx-ghost-num,\.idx-thread/.test(css) &&
      /\.idx-ghost \.idx-thread\{width:min\(312px,100%\);margin-bottom:6px\}/.test(css);
    if (!ok)
      violation(
        "@GrokSet thread specimen hidden at <=1100px, plate footer is a blue void",
        "keep .idx-thread out of the <=1100px display:none list and size .idx-ghost .idx-thread to min(312px,100%) in experimental.css",
        "app/experimental/experimental.css",
      );
  });
});

describe("coastline ink carries the landmass shape", () => {
  /* Mistake #41 (2026-12-20): coast/contour alpha 0.26/0.34
     dissolved into the interior tint at hero scale — the facing
     landmass read as undifferentiated dot texture, no shoreline.
     The engraved-map read needs the lines to ink up while the
     interior falloff keeps the fill from staining. */
  it("coast and contour alpha floors hold", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const m = src.match(/a \+= d\.coast \* ([\d.]+) \* p\.z \+ d\.contour \* ([\d.]+) \* p\.z;/);
    const ok = !!m && parseFloat(m[1]) >= 0.4 && parseFloat(m[2]) >= 0.44;
    if (!ok)
      violation(
        "coastline ink thinned back into the interior tint, landmass shape lost at hero scale",
        "keep coast alpha >= 0.4 and contour alpha >= 0.44 in the dot pass in MapPage.tsx",
        "app/experimental/MapPage.tsx",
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
      /rgba\(203,234,251,\$\{Math\.min\(1, 0\.5 \* streetK\) \* fade \* lampFlick\}\)/.test(src) /* #148 supersedes: lamps take Nolli street light on descent */;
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

describe("ferrofluid cones are short fat droplets, not shards", () => {
  /* Mistake #50 (2026-12-20): at 0.105R lift with the to-magnet
     lean, the hover gather read as an inward starburst of
     arrowhead shards beside the descent panel — explosion, not
     liquid. Shorter lift, fatter base, softer ink: droplet cones
     standing in the pool. */
  it("cone lift <= 0.07R, base factor >= 4.2, ink gain <= 0.85", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const lift = src.match(/const lift = spike \* R \* ([\d.]+);/);
    const base = src.match(/rad \* \(([\d.]+) - spike \* 0\.6\)/);
    const ink = src.match(/const ink = Math\.min\(1, a \+ spike \* ([\d.]+)\);/);
    const ok =
      !!lift && parseFloat(lift[1]) <= 0.07 &&
      !!base && parseFloat(base[1]) >= 4.2 &&
      !!ink && parseFloat(ink[1]) <= 0.85;
    if (!ok)
      violation(
        "ferrofluid cones back to long thin shards, starburst not liquid",
        "keep cone lift <= 0.07R, base factor >= 4.2, ink gain <= 0.85 in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("panel glass re-measures when the corner fade ends", () => {
  /* Mistake #51 (2026-12-20): the glass-measure refresh that
     clears the stats ghost from Paper/BibTeX fired on a fixed
     700ms timer, but under descent load the corner fade sits at
     currentTime 0 for hundreds of ms — the re-snapshot still
     caught "+40%" refracted inside Paper (mistake #15, eighth
     surface). Measure on the fade's transitionend, with a late
     fallback if the event is lost. */
  it("transitionend on the stats corner triggers glass-measure, late fallback kept", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const ok =
      src.includes('stats?.addEventListener("transitionend", onEnd)') &&
      src.includes('propertyName === "opacity"') &&
      src.includes("setTimeout(measure, 1900)");
    if (!ok)
      violation(
        "panel glass re-measure back to a fixed timer racing the corner fade",
        "keep transitionend-driven glass-measure + 1900ms fallback in MapPage.tsx",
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

describe("ferrofluid cones are dark liquid, not bright bowties", () => {
  /* Mistake #64 (2026-12-20): short fat cones (#50 geometry) with
     an azure -> loud -> ice gradient at full ink read as bright
     bowties floating in a pale pool-sheen glow at descent zoom,
     fringe cones (spike > 0.02) scattered well outside the pool.
     Ferrofluid is a dark glossy mound: deep-azure body, loud-hi
     only at the crest, ice tip only on true crests. */
  it("cone gradient stays deep, ice tip gated, fringe cut", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const cone = src.slice(src.indexOf("const cone = ctx.createLinearGradient"));
    const ok =
      cone.slice(0, 420).includes("rgba(18,77,150,${ink})") &&
      !cone.slice(0, 420).includes("rgba(${INK},${ink * 0.95})") &&
      src.includes("spike > 0.55") &&
      src.includes("if (spike > 0.045)") &&
      !src.includes("poolR") && /* pool+sheen deleted wave 8 (#117) */
      src.includes("lift * 0.34 + 0.6") &&
      src.includes("const lean = fStr > 0.01 ? 0.28 : 0");
    if (!ok)
      violation(
        "ferrofluid cones back to bright bowties in a pale glow",
        "keep deep-azure cone body rgba(18,77,150), ice tip spike > 0.55, cone threshold spike > 0.045, pool deleted (no poolR, wave 8), half-width cap lift * 0.34 + 0.6, lean 0.28 in MapPage.tsx",
        "app/experimental/MapPage.tsx",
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
  it("panel-card GlassCard tint 0.68", () => {
    const src = stripComments(read("app/experimental/MapPage.tsx"));
    const panel = src.slice(src.indexOf('className="panel-card"') - 200);
    const ok =
      panel.slice(0, 260).includes("tint={0.68}") &&
      !panel.slice(0, 260).includes("tint={0.56}");
    if (!ok)
      violation(
        "bright disc streaks refract through the panel prose again",
        "keep the .panel-card GlassCard at tint={0.68} in MapPage.tsx",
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
      css.includes(".map-panel .pchip-title{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}");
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
      ".panel-scroll{border-radius:22px;padding:24px 30px 0;max-height:calc(100dvh - 102px)",
    );
    if (!ok)
      violation(
        "desktop panel dead band back — near-fit entry shears its tag chips again",
        "keep base .panel-scroll padding:24px 30px 0 and max-height:calc(100dvh - 102px) in experimental.css",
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
  it("panel + Index kickers put the separator inside the seg span", () => {
    const map = read("app/experimental/MapPage.tsx");
    const exp = read("app/experimental/Experimental.tsx");
    const ok =
      map.includes('{" "}<span className="seg">· {sel.kind}</span>') &&
      map.includes('<span key={seg}> <span className="seg">· {seg}</span></span>') &&
      exp.includes('<span key={seg}> <span className="seg">· {seg}</span></span>') &&
      !map.includes('> · <span className="seg">') &&
      !exp.includes('> · <span className="seg">');
    if (!ok)
      violation(
        "kicker separator dangling at line end again (360 sheet)",
        "keep the separator inside the following .seg span in MapPage.tsx pk (kind + later when segments; first when segment carries none, #105) and Experimental.tsx idx-when, never as loose text before the span",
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
        "keep .idx-stat/.idx-stats out of experimental.css; the numbers live once, in the hero STATS",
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
     stranded separator ("01.2 · PAPER" / "· ARXIV · FEBRUARY
     2026" at 1440; #89's dangling separator, other end). */
  it("pk splits idx/kind and when rows, neither wraps", () => {
    const map = read("app/experimental/MapPage.tsx");
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      map.includes('<span className="pk-top">') &&
      map.includes('<span className="pk-when">') &&
      map.includes('<span key={seg} className="seg">{seg}</span>') &&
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
     scorer learns and spin temperature flattens rank alphas
     while dragging (arcs may show mid-drag, flattened — never
     sharper than the dwell ranks, never a numeric readout). */
  it("3-arc cap, alpha caps, dwell + panel/menu gates, no % labels", () => {
    const map = read("app/experimental/MapPage.tsx");
    const ok =
      map.includes("function predictTargets(id: string, learn?: LearnState): string[]") &&
      map.includes("const alphas = [0.55, 0.28, 0.16]") &&
      map.includes("dwellMs >= 600") &&
      map.includes("!selectedRef.current && !menuOpenRef.current") &&
      map.includes("dashPhase") &&
      !/predict[^}]*%/.test(map.slice(map.indexOf("next-token prediction: after"), map.indexOf("next-token prediction: after") + 2600));
    if (!ok)
      violation(
        "next-token prediction arcs uncapped, ungated, or labelled",
        "keep predictTargets capped at 3 real relations, alphas [0.55, 0.28, 0.16], 600ms dwell, panel/menu gates, dashed march, no percentage labels in MapPage.tsx",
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
      page.includes("LINKS.some(([a, b]) => a === id || b === id)") &&
      css.includes(".idx-strand{position:absolute;left:78px;top:0;width:18px;height:100%;") &&
      css.includes("pointer-events:none;opacity:.8") &&
      css.includes(".idx-strand .strand-h{stroke:rgba(203,234,251,.35);stroke-width:1.2}") &&
      css.includes(".idx-strand .strand-m{stroke:rgba(92,161,255,.45);stroke-width:1.5}") &&
      css.includes("@media (max-width:920px){.idx-strand,.idx-strand-dot{display:none}}") &&
      css.includes(".idx-strand,.idx-strand-dot{display:none}") &&
      css.includes(".idx-ghost,.idx-strand,.idx-strand-dot{display:none !important}");
    if (!ok)
      violation(
        "index strand escaping the gutter or surviving print/forced-colors",
        "keep .idx-strand aria-hidden in the 78px gutter, alphas .35/.45, hidden <=920px, in print, and in forced-colors (Experimental.tsx + experimental.css)",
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
      chipJsx.includes("`Open ${n.title}. Swipe sideways or press Delete to prune this prediction.`") &&
      chipJsx.includes("pchip-bar rank${i}") &&
      !chipJsx.includes("%") && !/logit|p\(next\)|T\s*=/.test(chipJsx) &&
      css.includes(".map-panel .pchip-bar.rank0 i{width:100%}") &&
      css.includes(".map-panel .pchip-bar.rank1 i{width:55%;opacity:.65}") &&
      css.includes(".map-panel .pchip-bar.rank2 i{width:30%;opacity:.4}");
    if (!ok)
      violation(
        "panel footer prev/next restored, chips detached from predictTargets, or a numeric readout in the chips",
        "keep TOP-K chips = predictTargets(sel.id, learnState) with title + rank bar (100/55/30) only, no prev/next footer, no %/logit/T readout in MapPage.tsx + experimental.css",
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
      map.includes("function learnStep(learn: LearnState, from: string | null, to: string, now: number)") &&
      map.includes("const delta = c.id === to ? eta * (1 - p)") &&
      map.includes("predicted.includes(c.id) ? -eta * p : 0") &&
      map.includes("clamp((learn.weights.get(key) ?? 0) + delta, -0.9, 1.2)") &&
      map.includes("Math.pow(0.5, (now - learn.decayedAt) / 240000)") &&
      map.includes("/* epsilon slot: least-visited remaining real relation */") &&
      map.includes("const transferFrom = selectedRef.current ?? learn.current.last;") && /* #190 supersede */
      map.includes("learnStep(learn.current, transferFrom, id, performance.now());") &&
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
      map.includes("function pruneStep(learn: LearnState, from: string, to: string, now: number)") &&
      map.includes("const delta = -correctStep(learn) * (1 - p);") &&
      map.includes("learn.weights.set(key, clamp((learn.weights.get(key) ?? 0) + delta, -0.9, 1.2));") &&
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
      map.includes("Math.abs(dx) >= PRUNE_FLICK_PX && Math.abs(g.vx) >= PRUNE_FLICK_V") &&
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
      map.includes("function turnStep(h: TurnBody, m: TurnBody, drive: number, k = 1): boolean") &&
      map.includes("TURN_MODEL_MASS * e * (m.vel - h.vel)) / (TURN_HUMAN_MASS + TURN_MODEL_MASS)") &&
      map.includes("if (d * rel >= 0) return false;") &&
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
      map.includes("if (turnStep(orbit.current.human, orbit.current.model, drive * h, h))") &&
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
      map.includes("}, PIN_LIFE_MS);") &&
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
      map.includes("const SINTER_RADIUS = 0.17, SINTER_MAX = 4, SINTER_RELAX_MS = 180000;") &&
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
  it("pool/droplets deleted, grain-boundary cells, cap + relax, no copy", () => {
    const map = read("app/experimental/MapPage.tsx");
    const render = map.slice(map.indexOf('className={`map-view'));
    const ok =
      !map.includes("poolR") &&
      !map.includes("satellite droplets beading") &&
      map.includes("if (sn.discs.size > SINTER_MAX)") &&
      map.includes("oldest.relaxMs = Math.min(oldest.relaxMs, now - oldest.lastHeat + 4000);") &&
      map.includes("const cosEdge = Math.cos(SINTER_RADIUS * (0.8 + 0.4 * d.jitter));") &&
      map.includes("ctx.strokeStyle = `rgba(16,21,43,${0.8 * grain})`;") &&
      !/sinter|fused disc|powder/i.test(render);
    if (!ok)
      violation(
        "ferrofluid pool/droplets restored, disc cap/relax dropped, grain boundaries smoothed, or sinter copy added",
        "keep poolR and satellite droplets deleted, SINTER_MAX cap with oldest relaxing first, jittered-edge grain cells with midnight hairline strokes, no sinter/powder copy in the rendered hero",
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

describe("dither tide, square cells and drag shear only", () => {
  /* Swarm wave 10 (2026-12-22): surface dots became square
     dither cells (round = generic dotted-globe template) that
     shear against the hand on a fast drag. Density stays the
     landAt field only — no wake, no city halo, no count
     semantics, no copy — and shear is a pure function of drag
     velocity that snaps to exactly zero at rest. */
  it("square equal-area cells, night lights square, constants at spec", () => {
    const map = read("app/experimental/MapPage.tsx");
    const slice = map.slice(map.indexOf("const fRadius = R * 0.3;"),
      map.indexOf("conversation currents"));
    const ok =
      map.includes("const TIDE_SHEAR_X = 1000, TIDE_SHEAR_Y = 600;") &&
      map.includes("const TIDE_CAP_R = 0.045, TIDE_CAP_MIN = 8, TIDE_CAP_MAX = 22;") &&
      slice.includes("const side = clamp(2 * rad * 0.89, 1.25, 8.5);") &&
      slice.includes("ctx.fillRect(cellX - side / 2, cellY - side / 2, side, side);") &&
      slice.includes("const nightSide = side * 0.62;") &&
      slice.includes("ctx.fillRect(cellX - nightSide / 2, cellY - nightSide / 2, nightSide, nightSide);") &&
      !slice.includes("ctx.arc(sx0, sy0, rad,") &&
      map.includes("const N = 5400");
    if (!ok)
      violation(
        "round surface dots restored, tide constants drifted, or DOTS changed",
        "keep TIDE_SHEAR_X 1000 / Y 600, cap 0.045R clamped [8, 22], square cells side=clamp(2*rad*0.89, 1.25, 8.5) via fillRect, night lights side*0.62 square, no round arc in the base branch (spike-tip arc stays legal), DOTS N=5400 in MapPage.tsx (landAt field itself is pinned by #121 since reel 24 #1)",
        "app/experimental/MapPage.tsx",
      );
  });
  it("shear snaps to zero, reduced/dive fenced, no wake/halo/copy", () => {
    const map = read("app/experimental/MapPage.tsx");
    const slice = map.slice(map.indexOf("const fRadius = R * 0.3;"),
      map.indexOf("conversation currents"));
    const render = map.slice(map.indexOf('className={`map-view'));
    const ok =
      slice.includes("const tideCap = clamp(TIDE_CAP_R * R, TIDE_CAP_MIN, TIDE_CAP_MAX);") &&
      slice.includes("const tideStill = reduced.current ||") &&
      slice.includes("Math.abs(vel.current.yaw) < 0.0002 && Math.abs(vel.current.pitch) < 0.0002") &&
      slice.includes("clamp(-vel.current.yaw * TIDE_SHEAR_X, -tideCap, tideCap) * (1 - dive)") &&
      slice.includes("clamp(-vel.current.pitch * TIDE_SHEAR_Y, -0.6 * tideCap, 0.6 * tideCap) * (1 - dive)") &&
      slice.includes("const tideW = 0.25 + 0.75 * p.z;") &&
      !/wake|halo|trail/i.test(slice) &&
      !/dither tide|tide shear/i.test(render);
    if (!ok)
      violation(
        "tide shear lost its rest snap or reduced-motion/dive fence, or grew a wake/halo/copy",
        "keep shear a pure function of vel.current with the 0.0002 rest snap, reduced-motion force-zero, (1 - dive) fade, facing weight 0.25 + 0.75*p.z, no wake/trail/halo term in the surface loop, no tide copy in the rendered hero",
        "app/experimental/MapPage.tsx",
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
      map.includes(".filter(([k]) => k.endsWith(`>${id}`))") &&
      map.includes(".reduce((a, [, w]) => a + w, 0), QUERY_BASE_MIN, QUERY_BASE_MAX);") &&
      map.includes("(c.base - QUERY_K_DIST * Math.hypot(c.x - qx, c.y - qy) / R) /") &&
      map.includes("(QUERY_TEMP * (1 + temp))") && /* wave 75 supersede */
      !/tier === 1 \? 0\.85|WEIGHTS/.test(map) &&
      map.includes("Math.hypot(pr.left + pr.width / 2 - e.clientX,") &&
      map.includes("pr.top + pr.height / 2 - e.clientY) > QUERY_PILL_FENCE_PX;") &&
      map.includes("y - QUERY_TOUCH_LIFT_PX") &&
      map.includes("rawDist > R * QUERY_DISCARD_R && qDist >= R * 0.97") &&
      map.includes("learn.current.prev = learn.current.last;") && /* #190 supersede: sampled sets prev+last, trains nothing */
      !sampledPath.includes("learnStep") &&
      !sampledPath.includes("visits") &&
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

describe("procedural noise continent field, deterministic and in range", () => {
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
    const pins =
      map.includes("const NOISE_SEED = 24, NOISE_OCTAVES = 4;") &&
      map.includes("Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263)") &&
      map.includes("clamp((noiseFbm(x, y, z) - 0.5) * 3.4 + 0.33, 0, 1)") &&
      map.includes("valueNoise(x * 13.7, y * 13.7, z * 13.7, NOISE_SEED + 777)") &&
      !map.includes("a *= 1 + oceanF * (d.micro - 0.5) * 0.55;") && /* alpha shimmer deleted by #8 caustics (#129) */
      map.includes("* (1 + oceanF * (d.micro - 0.5) * 0.35)") &&
      map.includes("CURRENT_LAND[`${lat}:${lon}`]") &&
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
        "keep NOISE_SEED 24 / 4 octaves / base freq 1.9 / gain 3.4 / bias 0.33 value-noise fbm in MapPage.tsx + identical colophon field in Experimental.tsx, ocean micro-noise radius 0.35 ocean-gated (alpha shimmer deleted by #8, #129), CURRENT_LAND precomputed, no sine-fbm terms, land fraction in [0.3, 0.55]",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("normal-mapped terrain relief, land-gated alpha only", () => {
  /* Reel 24 #2 (2026-12-22): per-dot surface normals from the
     height-field gradient (finite differences in the tangent
     plane, precomputed at module init), one fixed upper-left
     light, relief term (N·L - p·L) modulating alpha on land
     only. Fences: constants pinned, normals unit length with a
     sane median tilt, lit AND lee slopes both present at home
     rotation, ocean untouched (gate), no per-frame field
     sampling, no new hues (alpha only). */
  it("light/strength/gate pinned, normals unit + tilted, relief two-signed", () => {
    const map = read("app/experimental/MapPage.tsx");
    const pins =
      map.includes("const LIGHT_DIR = { x: -0.451, y: 0.621, z: 0.641 };") &&
      map.includes("const NORMAL_EPS = 0.035, NORMAL_STRENGTH = 0.65, NORMAL_ALPHA = 0.85;") &&
      map.includes("const reliefGate = clamp((d.land - 0.42) / 0.18, 0, 1);") &&
      map.includes("a *= 1 + NORMAL_ALPHA * reliefGate * clamp(relief, -0.5, 0.5);") &&
      map.includes("nx: number; ny: number; nz: number") &&
      !map.includes("landAt(d.x");
    /* recompute normals from the pinned constants over the same
       5400 fibonacci dots */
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
    const fbm = (x: number, y: number, z: number) => {
      let amp = 0.5, freq = 1.9, sum = 0, norm = 0;
      for (let o = 0; o < 4; o++) {
        sum += amp * vnoise(x * freq, y * freq, z * freq, 24 + o * 101);
        norm += amp; amp *= 0.5; freq *= 2.03;
      }
      return sum / norm;
    };
    const EPS = 0.035, STR = 0.65;
    const N = 5400, ga = Math.PI * (3 - Math.sqrt(5));
    const yaw = 0.74, pitch = 0.26;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const L = { x: -0.451, y: 0.621, z: 0.641 };
    const rot = (v: number[]) => {
      const x1 = v[0] * cy + v[2] * sy, z1 = -v[0] * sy + v[2] * cy;
      return [x1, v[1] * cp - z1 * sp, v[1] * sp + z1 * cp];
    };
    let unitOk = true, lit = 0, lee = 0;
    const tilts: number[] = [];
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y)), t = ga * i;
      const x = Math.cos(t) * r, z = Math.sin(t) * r;
      const land = Math.min(1, Math.max(0, (fbm(x, y, z) - 0.5) * 3.4 + 0.33));
      let ex = z, ez = -x;
      const el = Math.hypot(ex, ez) || 1;
      ex /= el; ez /= el;
      const nnx = y * ez, nny = z * ex - x * ez, nnz = -y * ex;
      const hAt = (dx: number, dy: number, dz: number) => {
        const vx = x + dx, vy = y + dy, vz = z + dz;
        const vl = Math.hypot(vx, vy, vz) || 1;
        return fbm(vx / vl, vy / vl, vz / vl);
      };
      const ge = (hAt(EPS * ex, 0, EPS * ez) - hAt(-EPS * ex, 0, -EPS * ez)) / (2 * EPS);
      const gn = (hAt(EPS * nnx, EPS * nny, EPS * nnz)
        - hAt(-EPS * nnx, -EPS * nny, -EPS * nnz)) / (2 * EPS);
      let nx = x - STR * (ge * ex + gn * nnx);
      let ny = y - STR * (gn * nny);
      let nz = z - STR * (ge * ez + gn * nnz);
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      if (Math.abs(Math.hypot(nx, ny, nz) - 1) > 1e-9) unitOk = false;
      if (land <= 0.52) continue;
      tilts.push(Math.acos(Math.min(1, Math.max(-1, nx * x + ny * y + nz * z))) * 180 / Math.PI);
      const p = rot([x, y, z]);
      if (p[2] <= 0.012) continue;
      const nv = rot([nx, ny, nz]);
      const relief = (nv[0] * L.x + nv[1] * L.y + nv[2] * L.z)
        - (p[0] * L.x + p[1] * L.y + p[2] * L.z);
      if (relief > 0.05) lit++;
      if (relief < -0.05) lee++;
    }
    tilts.sort((a, b) => a - b);
    const medianTilt = tilts[Math.floor(tilts.length / 2)];
    const lightNorm = Math.hypot(L.x, L.y, L.z);
    if (!(pins && unitOk && medianTilt > 10 && medianTilt < 40
      && lit > 100 && lee > 100 && Math.abs(lightNorm - 1) < 0.01))
      violation(
        `normal mapping drifted (pins=${pins}, unit=${unitOk}, medianTilt=${medianTilt?.toFixed(1)}, lit=${lit}, lee=${lee}, |L|=${lightNorm.toFixed(3)})`,
        "keep LIGHT_DIR (-0.451, 0.621, 0.641) / NORMAL_EPS 0.035 / NORMAL_STRENGTH 0.65 / NORMAL_ALPHA 0.85, land gate 0.42..0.60, relief clamp ±0.5, alpha-only modulation in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("roughness map, ocean glint and rough land", () => {
  /* Reel 24 #3 (2026-12-22): per-dot roughness precomputed from
     land/micro (smooth ocean ~0.10, rough land ~0.88+, coast
     smoothstep ramp land 0.38..0.54); Blinn-Phong glint off the
     wave-13 normal toward HALF_DIR (half-vector of LIGHT_DIR and
     view), exponent 6..GLINT_POW by smoothness, strength
     (1-rough)^3 so land gets none. Fences: constants/formula
     pinned, roughness medians split ocean vs land, glint present
     on front ocean and absent on front land at home rotation,
     no per-frame field sampling, alpha + cell-size only. */
  it("roughness split + glint ocean-only at home rotation", () => {
    const map = read("app/experimental/MapPage.tsx");
    const pins =
      map.includes("const GLINT_POW = 32, GLINT_ALPHA = 1;") &&
      map.includes("const coastT = clamp((land - 0.38) / 0.16, 0, 1);") &&
      map.includes("const coastS = coastT * coastT * (3 - 2 * coastT);") &&
      map.includes("const rough = clamp(0.1 + 0.78 * coastS") &&
      map.includes("hz = LIGHT_DIR.z + 1") &&
      map.includes("a += GLINT_ALPHA * glint * limb;") &&
      map.includes("rough: number") &&
      !map.includes("landAt(d.x");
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
    const fbm = (x: number, y: number, z: number) => {
      let amp = 0.5, freq = 1.9, sum = 0, norm = 0;
      for (let o = 0; o < 4; o++) {
        sum += amp * vnoise(x * freq, y * freq, z * freq, 24 + o * 101);
        norm += amp; amp *= 0.5; freq *= 2.03;
      }
      return sum / norm;
    };
    const clamp = (v: number, lo: number, hi: number) =>
      Math.min(hi, Math.max(lo, v));
    const L = { x: -0.451, y: 0.621, z: 0.641 };
    const hl = Math.hypot(L.x, L.y, L.z + 1);
    const H = { x: L.x / hl, y: L.y / hl, z: (L.z + 1) / hl };
    const yaw = 0.74, pitch = 0.26;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const rot = (v: number[]) => {
      const x1 = v[0] * cy + v[2] * sy, z1 = -v[0] * sy + v[2] * cy;
      return [x1, v[1] * cp - z1 * sp, v[1] * sp + z1 * cp];
    };
    const EPS = 0.035, STR = 0.65, POW = 32;
    const N = 5400, ga = Math.PI * (3 - Math.sqrt(5));
    const oceanRough: number[] = [], landRough: number[] = [];
    let oceanGlint = 0, landGlint = 0;
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y)), t = ga * i;
      const x = Math.cos(t) * r, z = Math.sin(t) * r;
      const land = clamp((fbm(x, y, z) - 0.5) * 3.4 + 0.33, 0, 1);
      const micro = vnoise(x * 13.7, y * 13.7, z * 13.7, 24 + 777);
      const coastT = clamp((land - 0.38) / 0.16, 0, 1);
      const coastS = coastT * coastT * (3 - 2 * coastT);
      const rough = clamp(0.1 + 0.78 * coastS
        + 0.08 * clamp((land - 0.6) / 0.4, 0, 1) * coastS
        + (micro - 0.5) * 0.07, 0.05, 0.98);
      if (land < 0.38) oceanRough.push(rough);
      if (land > 0.6) landRough.push(rough);
      const p = rot([x, y, z]);
      if (p[2] <= 0.012) continue;
      let ex = z, ez = -x;
      const el = Math.hypot(ex, ez) || 1;
      ex /= el; ez /= el;
      const nnx = y * ez, nny = z * ex - x * ez, nnz = -y * ex;
      const hAt = (dx: number, dy: number, dz: number) => {
        const vx = x + dx, vy = y + dy, vz = z + dz;
        const vl = Math.hypot(vx, vy, vz) || 1;
        return fbm(vx / vl, vy / vl, vz / vl);
      };
      const ge = (hAt(EPS * ex, 0, EPS * ez)
        - hAt(-EPS * ex, 0, -EPS * ez)) / (2 * EPS);
      const gn = (hAt(EPS * nnx, EPS * nny, EPS * nnz)
        - hAt(-EPS * nnx, -EPS * nny, -EPS * nnz)) / (2 * EPS);
      let nx = x - STR * (ge * ex + gn * nnx);
      let ny = y - STR * (gn * nny);
      let nz = z - STR * (ge * ez + gn * nnz);
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const nv = rot([nx, ny, nz]);
      const ndh = nv[0] * H.x + nv[1] * H.y + nv[2] * H.z;
      if (ndh <= 0) continue;
      const smooth = 1 - rough;
      const glint = Math.pow(ndh, 6 + (POW - 6) * smooth * smooth)
        * smooth * smooth * smooth;
      if (land < 0.42 && glint > 0.05) oceanGlint++;
      if (land > 0.6 && glint > 0.05) landGlint++;
    }
    oceanRough.sort((a, b) => a - b);
    landRough.sort((a, b) => a - b);
    const oceanMed = oceanRough[Math.floor(oceanRough.length / 2)];
    const landMed = landRough[Math.floor(landRough.length / 2)];
    if (!(pins && oceanMed < 0.2 && landMed > 0.75
      && oceanGlint > 10 && landGlint === 0))
      violation(
        `roughness map drifted (pins=${pins}, oceanMed=${oceanMed?.toFixed(3)}, landMed=${landMed?.toFixed(3)}, oceanGlint=${oceanGlint}, landGlint=${landGlint})`,
        "keep GLINT_POW 32 / GLINT_ALPHA 1, coast smoothstep land 0.38..0.54, rough 0.1 + 0.78*coastS + height/micro terms, HALF_DIR from LIGHT_DIR + view, (1-rough)^3 glint, alpha+size-only in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("ambient occlusion, concave land sinks, ocean untouched", () => {
  /* Reel 24 #4 (2026-12-22): per-dot AO from height-field
     concavity — 6-tap ring (AO_RADIUS 0.09 rad, tangent plane)
     of noiseFbm vs the dot's own height,
     ao = sqrt(clamp((ringAvg - h) * AO_K, 0, 1)), precomputed
     at module init; draw loop alpha-only
     a *= 1 - AO_ALPHA * aoGate * ao with the gate ramping in
     over land 0.34..0.54 so coastal notches shade but open
     ocean keeps micro-noise/glint. Fences: constants/formula
     pinned, occluded valleys AND fully-open ridges both
     present on front land at home rotation, zero effective
     cut on open ocean, no per-frame field sampling. */
  it("occlusion present on land, ridges open, ocean cut zero", () => {
    const map = read("app/experimental/MapPage.tsx");
    const pins =
      map.includes("const AO_RADIUS = 0.09, AO_K = 10, AO_ALPHA = 0.75;") &&
      map.includes("const ao = Math.sqrt(clamp((ring / 6 - hC) * AO_K, 0, 1));") &&
      map.includes("Math.cos(k * Math.PI / 3) * AO_RADIUS") &&
      map.includes("const aoGate = clamp((d.land - 0.34) / 0.2, 0, 1);") &&
      map.includes("a *= 1 - AO_ALPHA * aoGate * d.ao;") &&
      map.includes("ao: number") &&
      !map.includes("landAt(d.x");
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
    const fbm = (x: number, y: number, z: number) => {
      let amp = 0.5, freq = 1.9, sum = 0, norm = 0;
      for (let o = 0; o < 4; o++) {
        sum += amp * vnoise(x * freq, y * freq, z * freq, 24 + o * 101);
        norm += amp; amp *= 0.5; freq *= 2.03;
      }
      return sum / norm;
    };
    const clamp = (v: number, lo: number, hi: number) =>
      Math.min(hi, Math.max(lo, v));
    const yaw = 0.74, pitch = 0.26;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const N = 5400, ga = Math.PI * (3 - Math.sqrt(5));
    let occluded = 0, openRidge = 0, oceanCut = 0, maxCut = 0;
    let gatedSum = 0, gated = 0;
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y)), t = ga * i;
      const x = Math.cos(t) * r, z = Math.sin(t) * r;
      const h = fbm(x, y, z);
      const land = clamp((h - 0.5) * 3.4 + 0.33, 0, 1);
      let ex = z, ez = -x;
      const el = Math.hypot(ex, ez) || 1;
      ex /= el; ez /= el;
      const nnx = y * ez, nny = z * ex - x * ez, nnz = -y * ex;
      const hAt = (dx: number, dy: number, dz: number) => {
        const vx = x + dx, vy = y + dy, vz = z + dz;
        const vl = Math.hypot(vx, vy, vz) || 1;
        return fbm(vx / vl, vy / vl, vz / vl);
      };
      let ring = 0;
      for (let k = 0; k < 6; k++) {
        const ca = Math.cos(k * Math.PI / 3) * 0.09;
        const sa = Math.sin(k * Math.PI / 3) * 0.09;
        ring += hAt(ca * ex + sa * nnx, sa * nny, ca * ez + sa * nnz);
      }
      const ao = Math.sqrt(clamp((ring / 6 - h) * 10, 0, 1));
      const gate = clamp((land - 0.34) / 0.2, 0, 1);
      const cut = 0.75 * gate * ao;
      if (gate > 0) { gatedSum += ao; gated++; }
      if (land < 0.34 && cut > oceanCut) oceanCut = cut;
      if (cut > maxCut) maxCut = cut;
      const z1 = -x * sy + z * cy;
      const pz = y * sp + z1 * cp;
      if (pz <= 0.012) continue;
      if (land > 0.54 && ao > 0.25) occluded++;
      if (land > 0.6 && ao === 0) openRidge++;
    }
    const meanAo = gatedSum / gated;
    if (!(pins && occluded > 50 && openRidge > 50
      && oceanCut === 0 && maxCut > 0.25 && maxCut <= 0.75
      && meanAo > 0.05 && meanAo < 0.35))
      violation(
        `ambient occlusion drifted (pins=${pins}, occluded=${occluded}, openRidge=${openRidge}, oceanCut=${oceanCut}, maxCut=${maxCut.toFixed(3)}, meanAo=${meanAo.toFixed(3)})`,
        "keep AO_RADIUS 0.09 / AO_K 10 / AO_ALPHA 0.75, 6-tap tangent ring, ao = sqrt(clamp((ringAvg - h) * AO_K, 0, 1)) precomputed per dot, land gate 0.34..0.54, alpha-only modulation in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("soft directional shadows, one sun", () => {
  /* Reel 24 #5 (2026-12-23): SUN_SHADOW derived from
     LIGHT_DIR (-L.x, +L.y) normalized; tower penumbra is
     three taps widening/fading from the caster; plaza,
     ground, packet and walker shadows all throw along the
     same vector; city shadows are incident-gated so they
     die at the terminator; dot self-shadow thresholds
     relief below -0.18 with a roughness-widened penumbra
     and the combined shade multiplier floored at 0.45. */
  it("one shadow direction, incident gate, penumbra taps, floor", () => {
    const map = read("app/experimental/MapPage.tsx");
    const pins =
      map.includes("const sx = -LIGHT_DIR.x, sy = LIGHT_DIR.y;") &&
      map.includes("const SHADOW_ALPHA = 0.5;") &&
      map.includes("const incident = clamp(cp.z * 1.4, 0, 1) *") &&
      map.includes("ground(pr * 0.42 * SUN_SHADOW.x, pr * 0.42 * SUN_SHADOW.y);") &&
      map.includes("[[1.25, 1, 0.2], [1.55, 1.07, 0.11], [1.9, 1.16, 0.05]]") &&
      map.includes("const spread = 1 + 0.6 * (1 - incident);") &&
      map.includes("a *= 1 - SHADOW_ALPHA * reliefGate * pen;") &&
      map.includes("a = Math.max(a, aPreShade * 0.45);") &&
      map.includes("bubble(3.1 * SUN_SHADOW.x, 3.1 * SUN_SHADOW.y);") &&
      !map.includes("ctx.shadowBlur") &&
      !map.includes("ground(pr * 0.3, pr * 0.26)") &&
      !map.includes("quad(1, wallX * 1.55");
    const L = { x: -0.451, y: 0.621, z: 0.641 };
    const sl = Math.hypot(-L.x, L.y);
    const sun = { x: -L.x / sl, y: L.y / sl };
    const ratio = sun.y / sun.x;
    const clamp = (v: number, lo: number, hi: number) =>
      Math.min(hi, Math.max(lo, v));
    /* incident over the sphere: day side lit, night side 0 */
    let dayLit = 0, nightShadow = 0;
    const N = 5400, ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y)), t = ga * i;
      const x = Math.cos(t) * r, z = Math.sin(t) * r;
      const pdl = x * L.x + y * L.y + z * L.z;
      const incident = clamp(z * 1.4, 0, 1) * clamp(0.25 + pdl, 0, 1);
      if (z > 0.5 && pdl > 0.5 && incident > 0.7) dayLit++;
      if (pdl < -0.25 && incident > 0) nightShadow++;
    }
    /* penumbra budget + self-shadow curve */
    const tapSum = 0.2 + 0.11 + 0.05;
    const penAt = (relief: number, rough: number) => {
      const pt = clamp((-0.18 - relief) / (0.24 * (0.5 + rough)), 0, 1);
      return pt * pt * (3 - 2 * pt);
    };
    const curveOk = penAt(-0.1, 0.88) === 0
      && penAt(-0.3, 0.88) > 0 && penAt(-0.3, 0.88) < 1
      && penAt(-0.6, 0.88) === 1
      && penAt(-0.3, 0.1) > penAt(-0.3, 0.88);
    if (!(pins && Math.abs(ratio - 1.38) < 0.02
      && Math.abs(Math.hypot(sun.x, sun.y) - 1) < 1e-9
      && dayLit > 100 && nightShadow === 0
      && tapSum <= 0.36 && curveOk))
      violation(
        `soft shadows drifted (pins=${pins}, ratio=${ratio.toFixed(3)}, dayLit=${dayLit}, nightShadow=${nightShadow}, tapSum=${tapSum}, curveOk=${curveOk})`,
        "keep SUN_SHADOW = normalize(-LIGHT_DIR.x, LIGHT_DIR.y), SHADOW_ALPHA 0.5, incident = clamp(cp.z*1.4)*clamp(0.25+cp·L), plaza offset 0.42pr*SUN_SHADOW, tower taps 1.25/1.55/1.9 alphas 0.20/0.11/0.05 spread 1+0.6*(1-incident), dot self-shadow relief<-0.18 roughness-widened penumbra floored 0.45, no shadowBlur in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("subsurface scattering, computed terminator", () => {
  /* Reel 24 #6 (2026-12-23): the screen-glued terminator
     gradient is demoted (.16->.09, .46->.32) and the
     transition is computed — per-dot thickness sssW
     (coast/shallow ocean scatter, interiors opaque,
     jittered edge) times a rational wrap band peaking at
     ndl=-0.15, just past the terminator. Human packet
     translucent .80, model opaque .92. */
  it("thickness weights, wrap band past terminator, gradient demoted at #10", () => {
    const map = read("app/experimental/MapPage.tsx");
    const pins =
      map.includes("const SSS_ALPHA = 0.16, SSS_PEAK = -0.15, SSS_WIDTH = 0.3;") &&
      map.includes("sssW: number") &&
      map.includes("0.85 * coast") &&
      map.includes("0.45 * oceanFi * (0.4 + 0.6 * micro)") &&
      map.includes("0.3 * (1 - land) * swell, 0, 1) * (0.8 + 0.4 * jitter)") &&
      map.includes("const st = (ndl - SSS_PEAK) / SSS_WIDTH;") &&
      map.includes("a += SSS_ALPHA * band * d.sssW * limbGate;") &&
      map.includes("rad *= 1 + 0.35 * band * d.sssW;") &&
      map.includes('term.addColorStop(0.62, "rgba(4,9,24,.06)");') &&
      map.includes('term.addColorStop(1, "rgba(4,9,24,.20)");') &&
      !map.includes('"rgba(4,9,24,.46)"') &&
      map.includes('loud ? "rgba(29,64,124,.92)" : "rgba(24,40,76,.8)"');
    const clamp = (v: number, lo: number, hi: number) =>
      Math.min(hi, Math.max(lo, v));
    /* band shape: peak past the terminator, dead by day centre */
    const bandAt = (ndl: number) => {
      const t = (ndl + 0.15) / 0.3;
      return 1 / (1 + t * t);
    };
    const curveOk = bandAt(-0.15) === 1
      && bandAt(-0.15) > bandAt(0) && bandAt(0) > bandAt(0.6)
      && Math.abs(bandAt(-0.45) - 0.5) < 1e-9
      && bandAt(-0.75) < 0.25;
    /* recompute sssW + band over all dots at home rotation */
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
    const fbm = (x: number, y: number, z: number) => {
      let amp = 0.5, freq = 1.9, sum = 0, norm = 0;
      for (let o = 0; o < 4; o++) {
        sum += amp * vnoise(x * freq, y * freq, z * freq, 24 + o * 101);
        norm += amp; amp *= 0.5; freq *= 2.03;
      }
      return sum / norm;
    };
    const L = { x: -0.451, y: 0.621, z: 0.641 };
    const yaw = 0.74, pitch = 0.26;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    let glow = 0, dayAdd = 0, maxAdd = 0;
    let coastSum = 0, coastN = 0, intSum = 0, intN = 0;
    const N = 5400, ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y)), t = ga * i;
      const x = Math.cos(t) * r, z = Math.sin(t) * r;
      const land = clamp((fbm(x, y, z) - 0.5) * 3.4 + 0.33, 0, 1);
      const jitter = ((Math.sin(i * 127.1) * 43758.5453) % 1 + 1) % 1;
      const lon = Math.atan2(z, x), lat = Math.asin(clamp(y, -1, 1));
      const swell = Math.pow(
        0.5 + 0.5 * Math.sin(lat * 9.5 + 2.1 * Math.sin(lon * 2.5 + lat * 3.5)), 4);
      const coast = Math.exp(-Math.pow((land - 0.52) / 0.085, 2));
      const micro = vnoise(x * 13.7, y * 13.7, z * 13.7, 24 + 777);
      const oceanFi = clamp((0.55 - land) / 0.35, 0, 1);
      const sssW = clamp(0.85 * coast
        + 0.45 * oceanFi * (0.4 + 0.6 * micro)
        + 0.3 * (1 - land) * swell, 0, 1) * (0.8 + 0.4 * jitter);
      if (coast > 0.7) { coastSum += sssW; coastN++; }
      if (land > 0.85) { intSum += sssW; intN++; }
      let ex = z, ez = -x;
      const el = Math.hypot(ex, ez) || 1;
      ex /= el; ez /= el;
      const nnx = y * ez, nny = z * ex - x * ez, nnz = -y * ex;
      const hAt = (dx: number, dy: number, dz: number) => {
        const vx = x + dx, vy = y + dy, vz = z + dz;
        const vl = Math.hypot(vx, vy, vz) || 1;
        return fbm(vx / vl, vy / vl, vz / vl);
      };
      const ge = (hAt(0.035 * ex, 0, 0.035 * ez)
        - hAt(-0.035 * ex, 0, -0.035 * ez)) / (2 * 0.035);
      const gn = (hAt(0.035 * nnx, 0.035 * nny, 0.035 * nnz)
        - hAt(-0.035 * nnx, -0.035 * nny, -0.035 * nnz)) / (2 * 0.035);
      let nx = x - 0.65 * (ge * ex + gn * nnx);
      let ny = y - 0.65 * (gn * nny);
      let nz = z - 0.65 * (ge * ez + gn * nnz);
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const px = x * cy + z * sy, pz1 = -x * sy + z * cy;
      const py = y * cp - pz1 * sp, pz = y * sp + pz1 * cp;
      if (pz <= 0.012) continue;
      const limb = Math.sqrt(Math.max(0, 1 - px * px - py * py));
      const nx1 = nx * cy + nz * sy, nz1 = -nx * sy + nz * cy;
      const ny2 = ny * cp - nz1 * sp, nz2 = ny * sp + nz1 * cp;
      const ndl = nx1 * L.x + ny2 * L.y + nz2 * L.z;
      let add = 0;
      if (sssW > 0.02) {
        const st = (ndl + 0.15) / 0.3;
        if (st > -2.5 && st < 2.5)
          add = 0.16 * bandAt(ndl) * sssW * (0.35 + 0.65 * limb);
      }
      if (add > 0.05) glow++;
      if (add > maxAdd) maxAdd = add;
      if (ndl > 0.6 && add > dayAdd) dayAdd = add;
    }
    const coastMean = coastSum / coastN, intMean = intSum / intN;
    if (!(pins && curveOk && glow > 50 && dayAdd === 0
      && maxAdd > 0.08 && maxAdd <= 0.2
      && coastMean > 0.5 && intMean < 0.1))
      violation(
        `subsurface scattering drifted (pins=${pins}, curveOk=${curveOk}, glow=${glow}, dayAdd=${dayAdd}, maxAdd=${maxAdd.toFixed(3)}, coastMean=${coastMean.toFixed(3)}, intMean=${intMean.toFixed(3)})`,
        "keep SSS_ALPHA 0.16 / SSS_PEAK -0.15 / SSS_WIDTH 0.3, sssW = clamp(0.85*coast + 0.45*oceanF*(0.4+0.6*micro) + 0.3*(1-land)*swell)*(0.8+0.4*jitter) precomputed per dot, wrap band 1/(1+t*t) on rotated-normal ndl, alpha + 0.35 cell swell, terminator demoted .06/.20 at #10 fog, human packet .80 / model .92 in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("fresnel rim light, computed grazing reflection", () => {
  /* Reel 24 #9 (2026-12-23): the bright limb was painted — a
     screen-fixed arc stroke + radial spec pool, same whatever
     material rotated under them. Schlick per dot now:
     (1-N·V)^pow on the rotated normal, roughness sets pow
     3.2..6.5 and strength, incident gate keeps the night limb
     near-dark. Painted arc deleted, spec pool .3->.16. */
  it("schlick rim, material/light gated, painted arc gone", () => {
    const map = read("app/experimental/MapPage.tsx");
    const pins =
      map.includes("const FRESNEL_ALPHA = 0.5;") &&
      map.includes("const grazing = 1 - clamp(nz2, 0, 1);") &&
      map.includes("const fPow = 3.2 + 3.3 * smooth * smooth;") &&
      map.includes("const fres = Math.pow(grazing, fPow);") &&
      map.includes("const fGate = 0.15 + 0.85 * clamp((ndlF + 0.35) / 0.9, 0, 1);") &&
      map.includes("const fMat = 0.45 + 0.55 * smooth;") &&
      map.includes("a += FRESNEL_ALPHA * fres * fGate * fMat;") &&
      map.includes("rad *= 1 + 0.6 * fres * fGate * fMat;") &&
      !map.includes('spec.addColorStop') /* pool deleted at #7, supersedes .16 pin */ &&
      !map.includes("Math.PI * 0.95, Math.PI * 1.65") &&
      !map.includes('"rgba(203,234,251,.85)"');
    const clamp = (v: number, lo: number, hi: number) =>
      Math.min(hi, Math.max(lo, v));
    /* curve: zero head-on, monotonic to grazing, smooth tighter */
    const F = (g: number, smooth: number) =>
      Math.pow(g, 3.2 + 3.3 * smooth * smooth);
    const curveOk = F(0, 0.9) === 0 && F(1, 0.9) === 1
      && F(0.8, 0.9) < F(0.8, 0.12) && F(0.5, 0.9) < 0.05;
    /* recompute over all dots at home rotation */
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
    const fbm = (x: number, y: number, z: number) => {
      let amp = 0.5, freq = 1.9, sum = 0, norm = 0;
      for (let o = 0; o < 4; o++) {
        sum += amp * vnoise(x * freq, y * freq, z * freq, 24 + o * 101);
        norm += amp; amp *= 0.5; freq *= 2.03;
      }
      return sum / norm;
    };
    const L = { x: -0.451, y: 0.621, z: 0.641 };
    const yaw = 0.74, pitch = 0.26;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    let rim = 0, centreAdd = 0, maxAdd = 0;
    let litSum = 0, litN = 0, nightSum = 0, nightN = 0;
    let oceanSum = 0, oceanN = 0, landSum = 0, landN = 0;
    const N = 5400, ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y)), t = ga * i;
      const x = Math.cos(t) * r, z = Math.sin(t) * r;
      const land = clamp((fbm(x, y, z) - 0.5) * 3.4 + 0.33, 0, 1);
      const micro = vnoise(x * 13.7, y * 13.7, z * 13.7, 24 + 777);
      const coastT = clamp((land - 0.38) / 0.16, 0, 1);
      const coastS = coastT * coastT * (3 - 2 * coastT);
      const rough = clamp(0.1 + 0.78 * coastS
        + 0.08 * clamp((land - 0.6) / 0.4, 0, 1) * coastS
        + (micro - 0.5) * 0.07, 0.05, 0.98);
      const smooth = 1 - rough;
      let ex = z, ez = -x;
      const el = Math.hypot(ex, ez) || 1;
      ex /= el; ez /= el;
      const nnx = y * ez, nny = z * ex - x * ez, nnz = -y * ex;
      const hAt = (dx: number, dy: number, dz: number) => {
        const vx = x + dx, vy = y + dy, vz = z + dz;
        const vl = Math.hypot(vx, vy, vz) || 1;
        return fbm(vx / vl, vy / vl, vz / vl);
      };
      const ge = (hAt(0.035 * ex, 0, 0.035 * ez)
        - hAt(-0.035 * ex, 0, -0.035 * ez)) / (2 * 0.035);
      const gn = (hAt(0.035 * nnx, 0.035 * nny, 0.035 * nnz)
        - hAt(-0.035 * nnx, -0.035 * nny, -0.035 * nnz)) / (2 * 0.035);
      let nx = x - 0.65 * (ge * ex + gn * nnx);
      let ny = y - 0.65 * (gn * nny);
      let nz = z - 0.65 * (ge * ez + gn * nnz);
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const pz1 = -x * sy + z * cy;
      const pz = y * sp + pz1 * cp;
      if (pz <= 0.012) continue;
      const nx1 = nx * cy + nz * sy, nz1 = -nx * sy + nz * cy;
      const ny2 = ny * cp - nz1 * sp, nz2 = ny * sp + nz1 * cp;
      const grazing = 1 - clamp(nz2, 0, 1);
      let add = 0;
      if (grazing > 0.55) {
        const fres = F(grazing, smooth);
        const ndlF = nx1 * L.x + ny2 * L.y + nz2 * L.z;
        const fGate = 0.15 + 0.85 * clamp((ndlF + 0.35) / 0.9, 0, 1);
        add = 0.5 * fres * fGate * (0.45 + 0.55 * smooth);
        if (grazing > 0.75) {
          if (ndlF > 0.2) { litSum += add; litN++; }
          if (ndlF < -0.3) { nightSum += add; nightN++; }
          if (land < 0.35) { oceanSum += add; oceanN++; }
          if (land > 0.7) { landSum += add; landN++; }
        }
      }
      if (add > 0.05) rim++;
      if (add > maxAdd) maxAdd = add;
      if (pz > 0.85 && add > centreAdd) centreAdd = add;
    }
    const litMean = litN ? litSum / litN : 0;
    const nightMean = nightN ? nightSum / nightN : 0;
    const oceanMean = oceanN ? oceanSum / oceanN : 0;
    const landMean = landN ? landSum / landN : 0;
    if (!(pins && curveOk && rim > 30 && centreAdd < 0.08
      && maxAdd > 0.1 && maxAdd <= 0.5
      && litMean > nightMean * 2 && oceanMean > landMean))
      violation(
        `fresnel rim drifted (pins=${pins}, curveOk=${curveOk}, rim=${rim}, centreAdd=${centreAdd.toFixed(3)}, maxAdd=${maxAdd.toFixed(3)}, lit=${litMean.toFixed(3)}/${litN}, night=${nightMean.toFixed(3)}/${nightN}, ocean=${oceanMean.toFixed(3)}/${oceanN}, land=${landMean.toFixed(3)}/${landN})`,
        "keep FRESNEL_ALPHA 0.5, Schlick (1-clamp(nz2))^pow with pow 3.2+3.3*smooth^2, incident gate 0.15+0.85*clamp((ndlF+0.35)/0.9), material 0.45+0.55*smooth, alpha + 0.6 cell swell, no spec pool (deleted #7), no painted rim arc in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("planar reflection, water mirrors the backdrop", () => {
  /* Reel 24 #7 (2026-12-23): last painted light was the radial
     spec pool glued upper-left. Smooth water reflects now:
     R = 2(N.V)N - V about the rotated normal, backdrop sampled
     by R.y (midnight ground / azure sky / ice name band at
     0.66), roughness-gated, grazing-strengthened, colour
     blended toward the environment. Pool deleted. */
  it("reflect-vector env sample, rough land reflects nothing, pool gone", () => {
    const map = read("app/experimental/MapPage.tsx");
    const pins =
      map.includes("const REFL_ALPHA = 0.62;") &&
      map.includes("if (smooth > 0.45) {") &&
      map.includes("const ry = 2 * ndv * ny2;") &&
      map.includes("const nameBand = Math.exp(-Math.pow((ry - 0.66) / 0.13, 2));") &&
      map.includes("reflK = REFL_ALPHA * smooth * smooth") &&
      map.includes("* (0.18 + 0.82 * grazing * grazing) * (0.35 + 0.65 * sky);") &&
      map.includes("a += 0.3 * reflK * sky + 0.18 * reflK * nameBand;") &&
      !map.includes("spec.addColorStop") &&
      !map.includes("createRadialGradient(\n      cx - R * 0.42");
    const clamp = (v: number, lo: number, hi: number) =>
      Math.min(hi, Math.max(lo, v));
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
    const fbm = (x: number, y: number, z: number) => {
      let amp = 0.5, freq = 1.9, sum = 0, norm = 0;
      for (let o = 0; o < 4; o++) {
        sum += amp * vnoise(x * freq, y * freq, z * freq, 24 + o * 101);
        norm += amp; amp *= 0.5; freq *= 2.03;
      }
      return sum / norm;
    };
    const yaw = 0.74, pitch = 0.26;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    let refl = 0, maxK = 0, landK = 0;
    let upSum = 0, upN = 0, lowSum = 0, lowN = 0, nameHits = 0;
    const N = 5400, ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y)), t = ga * i;
      const x = Math.cos(t) * r, z = Math.sin(t) * r;
      const land = clamp((fbm(x, y, z) - 0.5) * 3.4 + 0.33, 0, 1);
      const micro = vnoise(x * 13.7, y * 13.7, z * 13.7, 24 + 777);
      const coastT = clamp((land - 0.38) / 0.16, 0, 1);
      const coastS = coastT * coastT * (3 - 2 * coastT);
      const rough = clamp(0.1 + 0.78 * coastS
        + 0.08 * clamp((land - 0.6) / 0.4, 0, 1) * coastS
        + (micro - 0.5) * 0.07, 0.05, 0.98);
      const smooth = 1 - rough;
      let ex = z, ez = -x;
      const el = Math.hypot(ex, ez) || 1;
      ex /= el; ez /= el;
      const nnx = y * ez, nny = z * ex - x * ez, nnz = -y * ex;
      const hAt = (dx: number, dy: number, dz: number) => {
        const vx = x + dx, vy = y + dy, vz = z + dz;
        const vl = Math.hypot(vx, vy, vz) || 1;
        return fbm(vx / vl, vy / vl, vz / vl);
      };
      const ge = (hAt(0.035 * ex, 0, 0.035 * ez)
        - hAt(-0.035 * ex, 0, -0.035 * ez)) / (2 * 0.035);
      const gn = (hAt(0.035 * nnx, 0.035 * nny, 0.035 * nnz)
        - hAt(-0.035 * nnx, -0.035 * nny, -0.035 * nnz)) / (2 * 0.035);
      let nx = x - 0.65 * (ge * ex + gn * nnx);
      let ny = y - 0.65 * (gn * nny);
      let nz = z - 0.65 * (ge * ez + gn * nnz);
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const px1 = x * cy + z * sy, pz1 = -x * sy + z * cy;
      const py = y * cp - pz1 * sp, pz = y * sp + pz1 * cp;
      if (pz <= 0.012) continue;
      const nx1 = nx * cy + nz * sy, nz1 = -nx * sy + nz * cy;
      const ny2 = ny * cp - nz1 * sp, nz2 = ny * sp + nz1 * cp;
      const grazing = 1 - clamp(nz2, 0, 1);
      let k = 0;
      if (smooth > 0.45) {
        const ndv = clamp(nz2, 0, 1);
        const ry = 2 * ndv * ny2;
        const skyT = clamp((ry + 0.25) / 1.1, 0, 1);
        const sky = skyT * skyT * (3 - 2 * skyT);
        const nameBand = Math.exp(-Math.pow((ry - 0.66) / 0.13, 2));
        k = 0.62 * smooth * smooth
          * (0.18 + 0.82 * grazing * grazing) * (0.35 + 0.65 * sky);
        if (nameBand > 0.5 && k > 0.05) nameHits++;
        if (land < 0.35 && py > 0.45) { upSum += k; upN++; }
        if (land < 0.35 && py < -0.45) { lowSum += k; lowN++; }
      }
      if (k > 0.05) refl++;
      if (k > maxK) maxK = k;
      if (land > 0.7 && k > landK) landK = k;
    }
    const upMean = upN ? upSum / upN : 0;
    const lowMean = lowN ? lowSum / lowN : 0;
    if (!(pins && refl > 50 && maxK > 0.15 && maxK <= 0.62
      && landK === 0 && upMean > lowMean * 1.5 && nameHits > 5))
      violation(
        `planar reflection drifted (pins=${pins}, refl=${refl}, maxK=${maxK.toFixed(3)}, landK=${landK.toFixed(3)}, up=${upMean.toFixed(3)}/${upN}, low=${lowMean.toFixed(3)}/${lowN}, nameHits=${nameHits})`,
        "keep REFL_ALPHA 0.62, reflect R.y env sample with name band 0.66/0.13, smooth>0.45 gate, grazing+sky factors, spec pool deleted in MapPage.tsx",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("water caustics, evidence shallows filament web", () => {
  /* Reel 24 #8 (2026-12-23) computed caustics on a land-shelf
     weight; swarm wave 77 (2026-12-25) moved the bed: the
     shallows follow the 8 evidence arcs (corridor gaussian
     sigma 0.05 segment-clamped, shared/8), floor 0.30, peak
     clamped to the old shelf ceiling 0.60, zero on land,
     degree-0 islands in dimmer water. #129 shelf pins
     superseded by #180. Constants are extracted from source
     so mutating one moves the recompute, not just the pins. */
  it("corridor concentration, land/night exactly dark, shimmer gone", async () => {
    const { EVIDENCE_ARCS, NODES } =
      await import("../../app/experimental/data");
    const map = read("app/experimental/MapPage.tsx");
    const num = (name: string) =>
      Number(map.match(new RegExp(`const ${name} = ([0-9.]+);`))?.[1]);
    const alpha = num("CAUSTIC_ALPHA"), sigma = num("CAUSTIC_SIGMA");
    const floor = num("CAUSTIC_FLOOR");
    /* clamp removal mutation: no Math.min wrapper = no ceiling */
    const wMax = map.includes("Math.min(CAUSTIC_W_MAX,")
      ? num("CAUSTIC_W_MAX") : Infinity;
    const pins =
      alpha === 0.12 && sigma === 0.05 && floor === 0.3 &&
      num("CAUSTIC_W_MAX") === 0.6 &&
      map.includes("Math.pow(0.5 + 0.5 * Math.sin((2 * Math.PI * i) / 256), 6)") &&
      !map.includes("const shelf = Math.exp(-Math.pow((land - 0.38) / 0.16, 2));") &&
      map.includes("oceanFi * (CAUSTIC_FLOOR + (1 - CAUSTIC_FLOOR) * corridor)") &&
      map.includes("Math.exp(-Math.pow(d / CAUSTIC_SIGMA, 2)) * c.w") &&
      map.includes("valueNoise(x * 9, y * 9, z * 9, NOISE_SEED + 1441)") &&
      map.includes("valueNoise(x * 13, y * 13, z * 13, NOISE_SEED + 2718)") &&
      map.includes("const caust = CAUSTIC_ALPHA * d.caustW * c * incident;") &&
      map.includes("const caustNow = reduced.current ? 4200 : now;") &&
      map.includes("a = acesTone(a);") &&
      !map.includes("a *= 1 + oceanF * (d.micro - 0.5) * 0.55;") &&
      map.indexOf("water caustics (reel 24 #8)") >
        map.indexOf("planar reflection (reel 24 #7)") &&
      map.indexOf("water caustics (reel 24 #8)") <
        map.indexOf("roughness glint (reel 24 #3), last in the stack");
    const clamp = (v: number, lo: number, hi: number) =>
      Math.min(hi, Math.max(lo, v));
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
    const fbm = (x: number, y: number, z: number) => {
      let amp = 0.5, freq = 1.9, sum = 0, norm = 0;
      for (let o = 0; o < 4; o++) {
        sum += amp * vnoise(x * freq, y * freq, z * freq, 24 + o * 101);
        norm += amp; amp *= 0.5; freq *= 2.03;
      }
      return sum / norm;
    };
    const D2R = Math.PI / 180;
    const vec = (lat: number, lon: number) => ({
      x: Math.cos(lat * D2R) * Math.sin(lon * D2R),
      y: Math.sin(lat * D2R),
      z: Math.cos(lat * D2R) * Math.cos(lon * D2R),
    });
    const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));
    const degree = new Map(NODES.map((n) => [n.id, 0]));
    for (const arc of EVIDENCE_ARCS) {
      degree.set(arc.a, degree.get(arc.a)! + 1);
      degree.set(arc.b, degree.get(arc.b)! + 1);
    }
    const degree0 = NODES.filter((n) => n.id !== "skills" &&
      n.id !== "contact" && degree.get(n.id) === 0).map((n) => n.id).sort();
    const frames = EVIDENCE_ARCS.map(({ a, b, shared }) => {
      const A = vec(byId[a].lat, byId[a].lon);
      const B = vec(byId[b].lat, byId[b].lon);
      const cosAB = clamp(A.x * B.x + A.y * B.y + A.z * B.z, -1, 1);
      let vx = B.x - cosAB * A.x, vy = B.y - cosAB * A.y, vz = B.z - cosAB * A.z;
      const vl = Math.hypot(vx, vy, vz) || 1;
      vx /= vl; vy /= vl; vz /= vl;
      return { A, B, vx, vy, vz,
        nx: A.y * vz - A.z * vy, ny: A.z * vx - A.x * vz,
        nz: A.x * vy - A.y * vx,
        ang: Math.acos(cosAB), w: shared / 8 };
    });
    const corridorOf = (x: number, y: number, z: number) => {
      let best = 0;
      for (const c of frames) {
        const theta = Math.atan2(x * c.vx + y * c.vy + z * c.vz,
          x * c.A.x + y * c.A.y + z * c.A.z);
        const d = theta >= 0 && theta <= c.ang
          ? Math.asin(clamp(Math.abs(x * c.nx + y * c.ny + z * c.nz), 0, 1))
          : Math.min(
              Math.acos(clamp(x * c.A.x + y * c.A.y + z * c.A.z, -1, 1)),
              Math.acos(clamp(x * c.B.x + y * c.B.y + z * c.B.z, -1, 1)));
        const w = Math.exp(-Math.pow(d / sigma, 2)) * c.w;
        if (w > best) best = w;
      }
      return best;
    };
    const LUT = Array.from({ length: 256 }, (_, i) =>
      Math.pow(0.5 + 0.5 * Math.sin((2 * Math.PI * i) / 256), 6));
    const L = { x: -0.451, y: 0.621, z: 0.641 };
    const yaw = 0.74, pitch = 0.26;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const off1 = 4200 * 0.0009 * 40.7437, off2 = -4200 * 0.00063 * 40.7437;
    let corrSum = 0, corrN = 0, isleSum = 0, isleN = 0;
    let landMax = 0, nightMax = 0, maxCaust = 0, bright = 0;
    let wSum = 0, wMaxSeen = 0, corrDots = 0;
    const N = 5400, ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y)), t = ga * i;
      const x = Math.cos(t) * r, z = Math.sin(t) * r;
      const land = clamp((fbm(x, y, z) - 0.5) * 3.4 + 0.33, 0, 1);
      const lon = Math.atan2(z, x), lat = Math.asin(clamp(y, -1, 1));
      const swell = Math.pow(0.5 + 0.5 * Math.sin(lat * 9.5 + 2.1 * Math.sin(lon * 2.5 + lat * 3.5)), 4);
      const oceanFi = clamp((0.55 - land) / 0.35, 0, 1);
      const corridor = corridorOf(x, y, z);
      const caustW = Math.min(wMax,
        oceanFi * (floor + (1 - floor) * corridor) * (0.5 + 0.5 * swell));
      wSum += caustW;
      if (caustW > wMaxSeen) wMaxSeen = caustW;
      if (corridor > 0.25) { corrDots++; corrSum += caustW; corrN++; }
      let owner = "", top = -2;
      for (const n of NODES) {
        const c = vec(n.lat, n.lon);
        const cos = x * c.x + y * c.y + z * c.z;
        if (cos > top) { top = cos; owner = n.id; }
      }
      if (degree0.includes(owner)) { isleSum += caustW; isleN++; }
      if (land >= 0.6 && caustW > landMax) landMax = caustW;
      const p1 = vnoise(x * 9, y * 9, z * 9, 24 + 1441) * 2 * Math.PI;
      const p2 = vnoise(x * 13, y * 13, z * 13, 24 + 2718) * 2 * Math.PI;
      const px1 = x * cy + z * sy, pz1 = -x * sy + z * cy;
      const py = y * cp - pz1 * sp, pz = y * sp + pz1 * cp;
      if (pz <= 0.012) continue;
      const pdl = px1 * L.x + py * L.y + pz * L.z;
      const incident = clamp(0.15 + pdl, 0, 1);
      let caust = 0;
      if (caustW > 0.02 && incident > 0) {
        const c = LUT[(off1 + p1 * 40.7437) & 255]
          * LUT[(off2 + p2 * 40.7437) & 255];
        caust = alpha * caustW * c * incident;
      }
      if (pdl < -0.2 && caust > nightMax) nightMax = caust;
      if (caust > maxCaust) maxCaust = caust;
      if (caust > 0.02) bright++;
    }
    const corrMean = corrN ? corrSum / corrN : 0;
    const isleMean = isleN ? isleSum / isleN : 0;
    const frac = corrDots / N, meanW = wSum / N;
    if (!(pins && EVIDENCE_ARCS.length === 8 &&
      degree0.join(",") === "discord,retention,trustd" &&
      frac >= 0.07 && frac <= 0.14 &&
      wMaxSeen <= 0.603 && meanW >= 0.09 && meanW <= 0.14 &&
      corrMean >= isleMean * 1.8 && landMax === 0 &&
      nightMax === 0 && maxCaust > 0.02 && maxCaust <= 0.12 &&
      bright > 5))
      violation(
        `caustics shallows drifted (pins=${pins}, arcs=${EVIDENCE_ARCS.length}, degree0=${degree0}, frac=${frac.toFixed(3)}, meanW=${meanW.toFixed(3)}, wMax=${wMaxSeen.toFixed(3)}, corr=${corrMean.toFixed(3)}/${corrN}, isle=${isleMean.toFixed(3)}/${isleN}, landMax=${landMax}, nightMax=${nightMax}, max=${maxCaust.toFixed(4)}, bright=${bright})`,
        "keep CAUSTIC_ALPHA 0.12 / SIGMA 0.05 / FLOOR 0.30 / W_MAX 0.60 clamp, corridor max over 8 EVIDENCE_ARCS exp(-(dPlane/SIGMA)^2)*(shared/8) segment-clamped, shelf formula deleted, phase seeds +1441/+2718, LUT ^6, incident clamp(0.15+pdl), reduced fixed phase 4200, ACES shoulder, micro alpha shimmer absent in MapPage.tsx (#180)",
        "app/experimental/MapPage.tsx",
      );
  });
});

describe("volumetric fog, airmass extinction", () => {
  /* Reel 24 #10 (2026-12-23): terminator demoted .09/.32->.06/.20,
     limbShade demoted (.12/.34/.55 -> .10/.28/.46); fog is
     per-dot airmass 1/p.z with micro density, illum-gated
     in-scatter midnight->azure->ice, last in surface stack. */
  it("centre clear, lit limb hazes, night limb only extinguishes", () => {
    const map = read("app/experimental/MapPage.tsx");
    const pins =
      map.includes("const FOG_TAU = 0.055;") &&
      map.includes("const airmass = Math.min(1 / Math.max(p.z, 0.14), 6);") &&
      map.includes("const density = 0.72 + 0.56 * d.micro;") &&
      map.includes("const tau = FOG_TAU * (airmass - 1) * density;") &&
      map.includes("fogF = tau / (1 + tau);") &&
      map.includes("clamp((pdlF + 0.28) / 1.1, 0, 1)") &&
      map.includes("fogA = a * (1 - fogF) + fogF * (0.06 + 0.62 * illum);") &&
      map.includes('term.addColorStop(1, "rgba(4,9,24,.20)");') &&
      !map.includes('term.addColorStop(1, "rgba(4,9,24,.32)");') &&
      map.includes('limbShade.addColorStop(0.78, "rgba(4,9,24,.10)");') &&
      map.includes('limbShade.addColorStop(0.94, "rgba(4,9,24,.28)");') &&
      map.includes('limbShade.addColorStop(1, "rgba(3,7,18,.46)");') &&
      map.indexOf("volumetric fog (reel 24 #10)") >
        map.indexOf("a = acesTone(a);");
    const clamp = (v: number, lo: number, hi: number) =>
      Math.min(hi, Math.max(lo, v));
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
    const L = { x: -0.451, y: 0.621, z: 0.641 };
    const yaw = 0.74, pitch = 0.26;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    let bright = 0, maxF = 0, centreMax = 0;
    let litSum = 0, litN = 0, nightSum = 0, nightN = 0;
    const N = 5400, ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y)), t = ga * i;
      const x = Math.cos(t) * r, z = Math.sin(t) * r;
      const micro = vnoise(x * 13.7, y * 13.7, z * 13.7, 24 + 777);
      const px = x * cy + z * sy, pz1 = -x * sy + z * cy;
      const py = y * cp - pz1 * sp, pz = y * sp + pz1 * cp;
      if (pz <= 0.012) continue;
      let f = 0, illum = 0;
      if (pz < 0.9) {
        const airmass = Math.min(1 / Math.max(pz, 0.14), 6);
        const tau = 0.055 * (airmass - 1) * (0.72 + 0.56 * micro);
        f = tau / (1 + tau);
        const pdl = px * L.x + py * L.y + pz * L.z;
        const it = clamp((pdl + 0.28) / 1.1, 0, 1);
        illum = it * it * (3 - 2 * it);
      }
      if (f > 0.05) bright++;
      if (f > maxF) maxF = f;
      const rr = Math.hypot(px, py);
      if (rr < 0.4 && f > centreMax) centreMax = f;
      if (rr > 0.85 && illum > 0.6) { litSum += f * illum; litN++; }
      if (rr > 0.85 && illum < 0.2) { nightSum += f * illum; nightN++; }
    }
    const litMean = litN ? litSum / litN : 0;
    const nightMean = nightN ? nightSum / nightN : 0;
    if (!(pins && bright > 500 && maxF > 0.15 && maxF <= 0.27
      && centreMax === 0 && litMean > nightMean * 10 && litMean > 0.05))
      violation(
        `fog drifted (pins=${pins}, bright=${bright}, maxF=${maxF.toFixed(4)}, centreMax=${centreMax}, lit=${litMean.toFixed(4)}/${litN}, night=${nightMean.toFixed(4)}/${nightN})`,
        "keep FOG_TAU 0.055, airmass min(1/max(p.z,0.14),6), density 0.72+0.56*micro, rational tau/(1+tau), illum smoothstep((pdl+0.28)/1.1), fogA extinction+in-scatter, terminator demoted .06/.20 (not .09/.32), limbShade stops .10/.28/.46 in MapPage.tsx",
        "app/experimental/MapPage.tsx",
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
      map.includes("if (front) emit(sx, sy - 13.4 * sc") &&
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

describe("ACES tone mapping, fitted shoulder on accumulated light", () => {
  /* Reel 24 #12 (2026-12-23): hard a<=0.95 cap clipped every
     stacked peak to one flat value. Narkowicz fitted ACES on
     the light term (linear decode, one exposure, LUT) rolls
     highlights off; authored colour untouched (per-channel
     ACES greys ice / drags azure hue, measured). */
  it("toe deepens, mids hold, shoulder never clips flat", () => {
    const map = read("app/experimental/MapPage.tsx");
    const pins =
      map.includes("const ACES_EXPOSURE = 0.9;") &&
      map.includes("x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14)") &&
      map.includes("a = acesTone(a);") &&
      !map.includes("a = Math.min(a, 0.95);") &&
      map.indexOf("a = acesTone(a);") >
        map.indexOf("roughness glint (reel 24 #3), last in the stack") &&
      map.indexOf("a = acesTone(a);") <
        map.indexOf("volumetric fog (reel 24 #10)");
    const clamp = (v: number, lo: number, hi: number) =>
      Math.min(hi, Math.max(lo, v));
    const LUT = Array.from({ length: 256 }, (_, i) => {
      const x = Math.pow((i / 255) * 2, 2.2) * 0.9;
      const y = clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0, 1);
      return Math.pow(y, 1 / 2.2);
    });
    const tone = (a: number) =>
      a <= 0 ? 0 : LUT[Math.min(255, Math.round((a / 2) * 255))];
    let mono = true;
    for (let i = 1; i < 256; i++) if (LUT[i] < LUT[i - 1]) mono = false;
    const toe = tone(0.1), mid = tone(0.35), hi = tone(0.95),
      peak = tone(1.4), asym = LUT[255];
    if (!(pins && mono && toe > 0.03 && toe < 0.08
      && Math.abs(mid - 0.35) < 0.03 && hi > 0.82 && hi < 0.92
      && peak > hi + 0.05 && asym < 1 && asym > 0.95))
      violation(
        `ACES drifted (pins=${pins}, mono=${mono}, toe=${toe.toFixed(3)}, mid=${mid.toFixed(3)}, hi=${hi.toFixed(3)}, peak=${peak.toFixed(3)}, asym=${asym.toFixed(3)})`,
        "keep ACES_EXPOSURE 0.9, Narkowicz fitted curve LUT over a in [0,2], a = acesTone(a) after glint before fog, hard 0.95 cap absent in MapPage.tsx",
        "app/experimental/MapPage.tsx",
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
      map.includes("(n.tier === 1 ? 3 : 1) + 0.5 * n.tags.length + 0.5 * n.body.length +") &&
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
          src.includes("r.count > 1 && <sup>×{r.count}</sup>") &&
          !src.includes("<span key={t}>{t}</span>");
      });
    const css = stripComments(read("app/experimental/experimental.css"));
    const chipBox = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter((m) => /\.tagreg|\.ptags|\.idx-tags/.test(m[1]))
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
       grows with count, hapax at base, x4 more than 1.5x base */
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
      sizes[3] / sizes[0] > 1.5;
    if (!(pins && surfaces && !chipBox && steps && corpus && agree && scale))
      violation(
        `hapax register drifted (pins=${pins}, surfaces=${surfaces}, chipBox=${chipBox}, steps=${steps}, corpus=${corpus}, agree=${agree}, scale=${scale} sizes=${sizes.join("/")})`,
        "keep HAPAX_BASE 11.5 / HAPAX_STEP 0.18 with case-insensitive frequency derived from NODES in data.ts (no hardcoded tag names), tagRegister/tagClass + superscript count on panel ptags and Index idx-tags, middot register with x2 body / x3 ice / x4 loud-hi steps and .96 plate floor in experimental.css, and no border/background/radius/padding on any tagreg/ptags/idx-tags rule",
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
      src.includes("desat * 0.1") &&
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
        "keep MARGIN_SCALE 0.18 / MARGIN_DESAT 0.85 / slate [96,112,140] (g>r) / press window 250-700ms past BACKCHANNEL (QUERY-armed release wins) with panel/pin/compare/menu fences, owner+margin precomputed per dot, hovered territory desat*0.1 in MapPage.tsx",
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
      src.includes("if (id !== ELIDE_NEVER && !revisit)") &&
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
      src.includes("const POP_T0 = 2024.58, POP_T1 = 2026.99;") &&
      src.includes("const POP_FOUND = 0.35, POP_RUIN = 0.62;") &&
      src.includes("const life = popLife(n.span, crank.current.year);") &&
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
      src.includes("d.owner === eraseOwner") &&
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
        "keep ERASE_HOLD_MS 1400 / SINK 0.15 / DEP_SINK 0.45 / TERRITORY 0.82, ERASE_DEP as inverse of relationCandidates capped ERASE_DEP_CAP 3, ArrowDown keyboard erase, target=0 restore in MapPage.tsx",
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
      src.includes("const advanceRepair = (id: string) => {") &&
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
      src.includes("a *= 1 - ISO_DEPTH * d.iso;") &&
      src.includes("rad *= 1 - 0.34 * d.iso;") &&
      src.includes("a *= 1 + ISO_RIM * d.isoRim * p.z;") &&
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
        "keep ISO_DEPTH 0.42 / ISO_RIM 0.3 / ISO_RADIUS 0.17, sqrt(mass) basin from CITY_MASS, rim ring at basin edge, no polar wander in MapPage.tsx",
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
      src.includes("LANES.length} LANES") &&
      src.includes("AT ONCE") &&
      !src.includes("PermutationPlate") && !src.includes("idx-perm") &&
      !css.includes(".idx-perm") &&
      css.includes(".idx-lanes .lane-now{") &&
      css.includes("@media print{.idx-lanes a{opacity:1!important}");
    if (!pins || !anchorsOk || !coloursOk)
      violation(
        `eight-lanes plate drifted (pins=${pins} anchors=${anchorsOk} colours=${coloursOk})`,
        "keep LanesPlate in the FIG. 01 slot replacing PermutationPlate, generated :has concurrency dimming + now-line, #idx- anchors, azure/ice g>r only, print reset",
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
    const m = src.match(/const LAG_K[\s\S]*?\n\};\nconst lagStep[\s\S]*?\n\};/);
    let heavy = -1, light = -1, mid = -1, cap390 = -1,
      settle = -1, overshoot = false, restExact = false;
    if (m) {
      const js = m[0]
        .replace(/: number/g, "")
        .replace(/s: \{[^}]*\}/, "s")
        .replace(/t: \{[^}]*\}/, "t");
      const fns = new Function(
        js + "; return { lagTarget, lagStep };")() as {
          lagTarget: (vy: number, vp: number, R: number, mass: number) =>
            { x: number; y: number };
          lagStep: (s: { x: number; y: number; vx: number; vy: number },
            t: { x: number; y: number }, mass: number) =>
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
      for (let f = 0; f < 20; f++) s = fns.lagStep(s, t, 1);
      for (let f = 0; f < 54; f++) {
        s = fns.lagStep(s, { x: 0, y: 0 }, 1);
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
        "keep lagTarget ∝ vel x CITY_MASS^2 capped min(9, R*LAG_CAP_R), lagStep spring settling to exact 0, towers/streets lagging with LAG_LEAN while plaza/pill stay rigid, reduced-motion zeroing (MapPage.tsx)",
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
      css.includes("counter(clause,decimal-leading-zero)") &&
      css.includes(".idx-entry.genre-education .idx-main p{border-bottom:1px dotted") &&
      css.includes(".idx-entry.genre-contact .idx-main{border-left:3px solid var(--loud-hi);") &&
      css.includes(".idx-entry.genre-research .idx-main p{text-align:left;hyphens:none}");
    if (!pins)
      violation(
        "five-genres register drifted",
        "keep genre-${n.zone} derived in Experimental.tsx (never hardcoded per entry) and the five CSS registers in experimental.css: journal small-caps/justified, timesheet ruled rows, spec numbered clauses, transcript dotted rows, address loud rule, phone justification off",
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
      src.includes("clamp(from + dy * CRANK_RATE, POP_T0, POP_T1)") &&
      src.includes("performance.now() - crank.current.at > CRANK_IDLE_MS") &&
      src.includes("crankToneRef.current(n.id, 24, ratio)") /* wave 84 supersede: contour third arg (#195) */ &&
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
        "keep CRANK_RATE 0.0012 / CRANK_IDLE_MS 4000, cursor resting at POP_T1, plain wheel cranking (never zooming), crossing plucks, ease-home, no popYear auto loop in MapPage.tsx",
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
      src.includes("a *= ISLE_OCEAN + (1 - ISLE_OCEAN) * isleK;") &&
      src.includes("a += ISLE_COAST * isleBand * p.z;");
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
        "keep ISLE_R 0.36 / ISLE_T 0.42 / ISLE_OCEAN 0.34, strongest-city gaussian ∝ sqrt(CITY_MASS), noise-wobbled coast, ocean sink + coast ink in MapPage.tsx",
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
      src.includes("const ANNEAL_SCROLL_MS = 5000;") &&
      src.includes("return 1 - (1 - t) * (1 - t);") &&
      src.includes("annealDwell.current.get(selected)") &&
      src.includes("if (document.hidden) return;") &&
      src.includes("if (!reduced.current) setAnneal(annealOf(dwell));") &&
      src.includes("(el.scrollTop / range) * ANNEAL_SCROLL_MS") &&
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
        "keep ANNEAL_FULL_MS 10000 / ANNEAL_ALPHA 0.18 / ANNEAL_SCROLL_MS 5000, ease-out annealOf, per-city annealDwell memory, hidden-pause, reduced-motion static, fringe pointer-events:none + screen blend + z-index 0 behind panel-scroll text in MapPage.tsx/experimental.css",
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
      data.includes("export const REPLY_DECAY = 1 - 0.375;") &&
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
        "keep REPLY_DECAY = 1 - 0.375 (his finding, never tune), REPLY_MIN_SHARED 2 + LINKS, skills/contact excluded, 12 cities / 17 edges / one component, hops capped at 3, panel-open trigger + reduced-motion static rings in data.ts/MapPage.tsx",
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
      src.includes("!/^[qbp]$/i.test(e.key)") &&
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
        "keep form/modifier/panel/menu/pin/compare/QUERY/insertion fences, q/b/p literal while prefix non-empty, far-side limb bead at PREFIX_BEAD_Z with dataset readout deleted at rest, 2px refused shake, gn-fill/prefix-hit CSS, and no <input> in MapPage.tsx",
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
  it("zone sections deleted; thread list + depth dots wired", () => {
    const exp = read("app/experimental/Experimental.tsx");
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      exp.includes('[...JOIN_ORDER, "skills", "contact"]') &&
      exp.includes('className="idx-thread-list"') &&
      exp.includes('className="idx-depth"') &&
      !exp.includes("idx-zone") && !exp.includes("idx-shead") &&
      !css.includes(".idx-zone") && !css.includes(".idx-shead") &&
      css.includes(".idx-depth i{");
    if (!ok)
      violation(
        "Index zone sections back or join thread unwired",
        "print [...JOIN_ORDER, skills, contact] in .idx-thread-list with .idx-depth dots in Experimental.tsx; no .idx-zone/.idx-shead in Experimental.tsx or experimental.css",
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
  it("ghost dots deleted; inclusions use real towers, drawn pre-surface", () => {
    const src = read("app/experimental/MapPage.tsx");
    const incl = src.indexOf("far-side inclusions (wave 67)");
    const grat = src.indexOf("/* graticule */");
    const ok =
      incl > 0 && grat > incl &&
      src.includes("for (const t of CITIES[n.id])") &&
      src.includes(".filter((c) => c.p.z < 0)") &&
      !src.includes("backside ghost markers");
    if (!ok)
      violation(
        "far-side inclusions unwired or ghost dots back",
        "draw far cities (p.z<0) from CITIES towers before the graticule in MapPage.tsx; no backside ghost markers",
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
  it("route covers all 14, no trap, dwell scales with mass, deterministic", async () => {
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
      if (seen.size === 14 && legsToAll === Infinity) legsToAll = i + 1;
    });
    const maxShare = Math.max(...visits.values()) / route.length;
    const dwell = (id: string) =>
      route.find((l) => l.to === id)!.dur -
      route.find((l) => l.to === id)!.travelFrac *
        route.find((l) => l.to === id)!.dur;
    const ok =
      COURIER_TEMP === 0.5 && COURIER_TABU === 0.85 &&
      route.length === 64 && visits.size === 14 &&
      legsToAll <= 32 && maxShare <= 0.25 &&
      route.every((l, i) => l.from !== l.to &&
        (i === 0 || route[i - 1].to === l.from) &&
        l.cands.length === 3 &&
        l.cands[0].p >= l.cands[1].p && l.cands[1].p >= l.cands[2].p) &&
      dwell("grokset") > dwell("contact") + 1 &&
      JSON.stringify(route) === JSON.stringify(again);
    if (!ok)
      violation(
        `courier sampler drifted (legsToAll=${legsToAll} maxShare=${maxShare.toFixed(2)} visits=${visits.size})`,
        "keep COURIER_TEMP 0.5 / COURIER_TABU 0.85 tabu-fatigue sampler in data.ts courierRoute (seeded, precomputed 64-leg cycle, dwell 0.8+2.2*mass): all 14 visited within 32 legs, max share <=25%, top-3 candidates per leg, deterministic across calls",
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
  it("evidence intervals are real: 8 arcs, shared 3-8, degree <=3, >=5 distinct, fold caps worst case", async () => {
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
    const folded = raw > 990 ? raw / 2 : raw;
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
      src.includes("return f > ECHO_FOLD_HZ ? f / 2 : f;") &&
      src.includes("pluckTone(pk.id, pk.stretch, true, true);") &&
      src.split("pluckTone(pk.id, pk.stretch, true, true);").length === 2 &&
      src.includes("crankToneRef.current(n.id, 24, ratio);") /* wave 84 supersede (#195) */ &&
      src.includes("dataset.pluckEcho") &&
      !!alpha && parseFloat(alpha[1]) <= 0.45;
    if (!ok)
      violation(
        "second-pluck wiring drifted (interval formula, echo call site, or alpha cap)",
        "keep echoHz = f1 * 2^(shared/12) folded above ECHO_FOLD_HZ, echo passed only by firePluck (crank contour is the third arg, echo still only from firePluck), ECHO_ALPHA <= 0.45 under prediction rank-1",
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
    const data = read("app/experimental/data.ts");
    const page = read("app/experimental/Experimental.tsx");
    const css = read("app/experimental/experimental.css");
    const ok =
      data.includes("export const DEPARTURES") &&
      data.includes("m.span[0] >= n.span[1]") &&
      data.includes("n.span[1] < 2026.99") &&
      page.includes('className="idx-departure"') &&
      page.includes("next to join →") &&
      page.includes('"last departure"') &&
      page.includes("href={`#idx-${next.id}`}") &&
      !page.toLowerCase().includes("successor") &&
      css.includes(".idx-departure{font-family:var(--mono);font-size:11px");
    if (!ok)
      violation(
        "departures wiring drifted (derivation, quiet line, anchor, or successor copy)",
        "keep DEPARTURES beside JOIN_ORDER in data.ts (>= end, present 2026.99), one .idx-departure mono line under the kicker in Experimental.tsx linking #idx-<next>, label 'next to join' / 'last departure', never 'successor'",
        "app/experimental/Experimental.tsx",
      );
  });
});

describe("COLOPHON + STATS DELETED, duplicates only (wave 73)", () => {
  /* Wave 73 deletive slice: the colophon plate's 5-row dl
     duplicated print elsewhere 5/5 (Entries 14, Zones 5,
     Papers 2, Span 2024-2026, Base Santa Cruz) and the
     idx-stats band duplicated hero STATS 4/4 exactly
     (1.09M, 100+, +40%, 4.0). Both deleted; Fig. 03 globe +
     caption and hero STATS stay (renumbered wave 79, #185). Failures: either duplicate
     creeps back, dead CSS returns, or the deletion takes the
     surviving original with it. */
  it("colophon keeps Fig. 03 globe + caption, no dl counts", () => {
    const page = read("app/experimental/Experimental.tsx");
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      page.includes('className="idx-colophon"') &&
      page.includes("Fig. 03 — The globe, at rest.") &&
      page.includes("<ColophonGlobe />") &&
      !page.includes("<dl>") &&
      !css.includes(".idx-colophon dl") &&
      !css.includes(".idx-colophon dt") &&
      !css.includes(".idx-colophon dd");
    if (!ok)
      violation(
        "colophon counts dl back, or Fig. 03 globe/caption deleted with it",
        "keep the colophon as fig-head + ColophonGlobe + Fig. 03 caption only — the 5 counts rows duplicated print elsewhere 5/5 (wave 73); Fig. 06 renumbered Fig. 03 by wave 79 figure sequence (#185)",
        "app/experimental/Experimental.tsx",
      );
  });
  it("idx-stats band absent, hero STATS survives once", () => {
    const page = read("app/experimental/Experimental.tsx");
    const map = read("app/experimental/MapPage.tsx");
    const css = stripComments(read("app/experimental/experimental.css"));
    const ok =
      !page.includes("idx-stats") &&
      !page.includes("idx-stat") &&
      !css.includes(".idx-stat") &&
      map.includes("STATS.map");
    if (!ok)
      violation(
        "idx-stats band back, or hero STATS deleted with its duplicate",
        "keep the numbers once: hero STATS in MapPage.tsx only, no idx-stats band or CSS in the Index (wave 73)",
        "app/experimental/Experimental.tsx",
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
  it("draw pass beside inclusions, alpha under inclusion cap", () => {
    const map = read("app/experimental/MapPage.tsx");
    const num = (name: string) =>
      Number(map.match(new RegExp(`const ${name} = ([0-9.]+)`))?.[1]);
    const ok =
      num("ROOT_ALPHA") <= num("INCL_ALPHA") &&
      num("ROOT_BEADS") === 14 &&
      map.includes("const jd = JOIN_DEPTH.get(n.id);") &&
      map.includes("if (!jd) continue;") &&
      map.includes("const rEnd = 1 - (jd / 7) * ROOT_MAX_DEPTH_FRAC;") &&
      map.includes("ROOT_ALPHA * (0.55 + 0.45 * Math.abs(p.z))") &&
      map.includes("n.plate ? LOUD : INK") &&
      map.indexOf("roots of the thread (wave 74)") <
        map.indexOf("far-side inclusions (wave 67)") &&
      map.indexOf("far-side inclusions (wave 67)") <
        map.indexOf("/* graticule */");
    if (!ok)
      violation(
        "roots draw pass drifted (alpha cap, beads, colour rule, or pass order)",
        "keep ROOT_ALPHA<=INCL_ALPHA, ROOT_BEADS 14, depth>0 gate, rEnd formula, inclusion alpha ramp, INK/LOUD-plate colour, pass before inclusions and graticule/dots",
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
      map.includes("drawArc({ ...arc, dir: 0, copres: 1 }, LOUD, ECHO_ALPHA");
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
      writers.length === 2 &&
      src.includes("const crankTo = useCallback((toIn: number) => {") &&
      src.includes("crankTo(clamp(from + dy * CRANK_RATE, POP_T0, POP_T1))") &&
      src.includes("crankTo(crank.current.year + (cx - pm.lastCx) * CRANK_TOUCH_RATE)") &&
      src.includes('e.key === "]" ? CRANK_KEY_STEP : -CRANK_KEY_STEP') &&
      src.includes("const CRANK_TOUCH_RATE = 0.0036;") &&
      src.includes("const CRANK_KEY_STEP = 0.12;");
    if (!ok)
      violation(
        `two-finger crank writers drifted (writers=${writers.length})`,
        "keep crankTo the sole crank-year writer besides idle ease-home; wheel, centroid-x slide (0.0036yr/px) and [ ] (-/+0.12yr) all route through crankTo (MapPage.tsx)",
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
      !two.includes("(a.y + b.y)") && !/cy0|lastCy/.test(two) &&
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

describe("EVIDENCE SHALLOWS wiring (#180)", () => {
  /* Wave 77: the caustic bed moved from noise shelf to the
     evidence corridors. Failures: shelf formula creeping
     back beside the corridor (double bed), constants
     retuned past the audited alpha budget, clamp dropped
     (peak 0.981 vs ceiling 0.603), draw pass edited so the
     material change smuggles an alpha change, corridor
     computed per-frame instead of init-only. */
  it("constants pinned, shelf absent, clamp present, draw untouched", () => {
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
      map.includes("if (d.caustW > 0.02) {") &&
      map.includes("const caust = CAUSTIC_ALPHA * d.caustW * c * incident;") &&
      map.includes("rad *= 1 + 0.35 * caust;");
    if (!ok)
      violation(
        "evidence shallows wiring drifted (constants/shelf/clamp/draw)",
        "keep CAUSTIC_ALPHA 0.12 SIGMA 0.05 FLOOR 0.30 W_MAX 0.60, shelf deleted, caustW clamped at init only, draw pass byte-identical in MapPage.tsx",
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
      css.includes(".idx-entry.seam-strong{border-bottom:3px double var(--line2)}") &&
      css.includes(".idx-entry.plate.seam-strong{border-bottom-color:rgba(238,248,255,.55)}");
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
      map.includes("gain.connect(gen ?? ac.destination);") &&
      map.includes("pluckTone(pk.id, pk.stretch, true, true);") &&
      map.includes("crankToneRef.current(n.id, 24, ratio);") /* wave 84 supersede (#195) */ &&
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
  it("ring window exact: 1200 + 160*(partners-1), degree <= 3", async () => {
    const { EVIDENCE_ARCS } = await import("../../app/experimental/data");
    const map = read("app/experimental/MapPage.tsx");
    const degree = new Map<string, number>();
    for (const arc of EVIDENCE_ARCS) {
      degree.set(arc.a, (degree.get(arc.a) ?? 0) + 1);
      degree.set(arc.b, (degree.get(arc.b) ?? 0) + 1);
    }
    const maxDegree = Math.max(...degree.values());
    const ok =
      maxDegree <= 3 &&
      1200 + 160 * Math.max(0, maxDegree - 1) <= 1520 &&
      map.includes("until: performance.now() + 1200 +") &&
      map.includes("ECHO_STEP_MS * Math.max(0, partners.length - 1),");
    if (!ok)
      violation(
        `palm mute ring window drifted (maxDegree=${maxDegree})`,
        "ringingRef.until = now + 1200 + ECHO_STEP_MS*max(0,partners-1) in firePluck, echo degree <= 3",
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
  it("wiring: bracket in numeral column, figures 00/01/02/03 once", () => {
    const exp = read("app/experimental/Experimental.tsx");
    const css = stripComments(read("app/experimental/experimental.css"));
    const figs = [...stripComments(exp).matchAll(/Fig\. (\d\d)|FIG\. (\d\d)/g)]
      .map((m) => m[1] ?? m[2]);
    const ok =
      exp.includes("SPAN_BRACKET.has(n.id)") &&
      exp.includes('className="idx-bracket" aria-hidden="true"') &&
      css.includes(".idx-bracket{position:absolute;right:0;top:0;bottom:0;width:5px") &&
      css.includes("repeating-linear-gradient(180deg,var(--loud-hi) 0 2px,transparent 2px 4px)") &&
      css.includes(".idx-entry.plate .idx-bracket i{background:repeating-linear-gradient(180deg,rgba(238,248,255,.95)") &&
      figs.join(",") === "02,03,01,00" &&
      !exp.includes("Fig. 01.2") && !exp.includes("Fig. 06") &&
      !exp.includes("PLATE 1 / 1") &&
      exp.includes("<figcaption>Self-portrait, in profile.");
    if (!ok)
      violation(
        `bracket/figure wiring drifted (figs=${figs.join(",")})`,
        "keep .idx-bracket track+segment in .idx-num (5px, dithered loud-hi, ice on plate), figure sequence FIG. 00 portrait / FIG. 01 lanes / Fig. 02 engagement / Fig. 03 colophon each printed once, no PLATE 1/1 in Experimental.tsx",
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
      map.includes("const BARGE_DUCK = 0.625;") &&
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
      map.includes("gain.connect(gen ?? ac.destination);") &&
      map.includes("crankToneRef.current(n.id, 24, ratio);") /* wave 84 supersede (#195) */ &&
      map.includes("pluckTone(pk.id, pk.stretch, true, true);");
    if (!ok)
      violation(
        "barge-in ducking wiring drifted (generations/duck/mute-all/crank)",
        "keep per-generation pluckBuses: fresh gain per bus fire, previous live generations ramp to BARGE_DUCK 0.625 over 60ms, no reset-to-1, cap 4, mutePluck ramps ALL generations, echo on the new bus only, crank destination-routed (contour third arg, echo/bus false) never ducked, dataset.pluckDuck readout in MapPage.tsx",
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
      map.includes("popLife(n.span, POP_T1) - popLife(n.span, crank.current.year)") &&
      map.includes("if (pot > isle) { isle = pot; isleOwner = ni; }") &&
      map.includes("const isleK = clamp((d.isle - seaT[d.isleOwner]) / 0.3 + 0.5, 0, 1);") &&
      map.includes("const isleBand = Math.exp(-Math.pow((d.isle - seaT[d.isleOwner]) / 0.07, 2));") &&
      !map.includes("(d.isle - ISLE_T)") &&
      map.includes("canvas.dataset.seaLand = String(landDots);");
    if (!wiringOk)
      violation(
        "sea-level wiring drifted (rise/fence/isleOwner substitutions)",
        "keep SEA_RISE 0.28, skills/contact fenced to ISLE_T, seaT from popLife(span,POP_T1)-popLife(span,crank year), isleOwner = potential winner at init, seaT[d.isleOwner] in exactly isleK + isleBand, dataset.seaLand readout in MapPage.tsx",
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
      exp.includes("const heights = printedSkyline(node);") &&
      exp.includes("const slot = Math.min(34, 236 / heights.length);") &&
      exp.includes("const hs = node ? 1 : capH / tallest.h;") &&
      exp.includes("node={n} />") &&
      map.includes("contentHOf, contentItemsOf,") &&
      !map.includes("const CONTENT_H_MIN") &&
      !map.includes("const CONTENT_LEN_CAP") &&
      data.includes("14 + 26 * (contentHOf(len) - CONTENT_H_MIN)");
    if (!(ok && wiring))
      violation(
        `printed city drifted (counts=${JSON.stringify(counts)} maxH=${Math.max(...allH).toFixed(1)} wiring=${wiring})`,
        "keep one tower per content item via printedSkyline in data.ts (papers 14, retention 4, contact 3, skills 8), absolute heights 14-40 never renormalised (node hs=1), slot min(34,236/count), node prop on entry Skyline, CONTENT_* single-defined in data.ts with MapPage importing contentHOf/contentItemsOf",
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
      map.includes("transferBonus(learn?.prev ?? null, id, cand)") &&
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
      map.includes("if (edge >= POP_T1) return;") &&
      map.includes("dataset.crankContour") &&
      map.includes("voice(f1, t, 0.16, contour);") &&
      map.includes("pluckTone(id, stretch, false, false, contour)") &&
      map.includes("pluckTone(pk.id, pk.stretch, true, true);") &&
      !map.includes("voice(echoHz(f1, partner.shared),\n          t + (k * ECHO_STEP_MS) / 1000,\n          0.16 * (partner.shared / 8) * Math.pow(0.7, k), contour)");
    if (!ok)
      violation(
        `crank prosody drifted (founding=${founding} ending=${ending})`,
        "keep crankContour sqrt((1+to)/(1+from)) over POP_FOUND/1/POP_RUIN (founding x1.217 rise, ending x0.900 fall), skills/contact + edge>=POP_T1 fences, contour only on main voice via pluckTone(id, stretch, false, false, contour), dataset.crankContour readout in MapPage.tsx",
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
      map.includes("const inkW = (id: string) => Math.round(400 + 400 * CITY_MASS[id]);") &&
      map.includes('style={{ "--ink-w": inkW(n.id) } as React.CSSProperties}') &&
      map.includes("inkW: inkW(id)") &&
      map.includes('"--ink-w": ghost.inkW') &&
      css.includes(".globe-node .gn-title{font-size:15.5px;font-weight:var(--ink-w,700);") &&
      css.includes(".pill-ghost .pg-title{font-size:15.5px;font-weight:var(--ink-w,700);") &&
      css.includes(".globe-node.tier1 .gn-title{font-size:17.5px}");
    if (!ok)
      violation(
        `mass ink drifted (table=${JSON.stringify(table)} monotonic=${monotonic})`,
        "keep inkW = 400 + 400*CITY_MASS in MapPage.tsx (grokset 800, skillopt 788, orchestrade 700, skills 650, contact 525, monotonic in mass, within loaded 400-800), pill + ghost --ink-w var, gn-title/pg-title font-weight var(--ink-w,700), tier sizes unchanged",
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
    /* longest printed line + phone idx-only line, in ch */
    const line = (id: string, titles: boolean) => "see also " +
      SEE_ALSO.get(id)!.map((m) => {
        const node = NODES.find((x) => x.id === m)!;
        return titles ? `${node.idx} ${node.title}` : node.idx;
      }).join(" · ");
    const longest = Math.max(...[...SEE_ALSO.keys()].map(
      (id) => line(id, true).length));
    const longestPhone = Math.max(...[...SEE_ALSO.keys()].map(
      (id) => line(id, false).length));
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
      longestPhone <= 28 && longestPhone * 7.48 <= 296 &&
      tsx.includes("{SEE_ALSO.has(n.id) && (") &&
      tsx.includes('className="idx-seealso"') &&
      tsx.includes("href={`#idx-${m.id}`}") &&
      !/see also[^<]*\{[^}]*shared/.test(tsx) &&
      css.includes(".idx-seealso{font-family:var(--mono);font-size:11px;letter-spacing:.08em;") &&
      css.includes("@media (max-width:560px){.idx-seealso-title{display:none}}") &&
      css.includes("@media print{.idx-seealso-title{display:inline}}");
    if (!ok)
      violation(
        `see also drifted (arcs=${arcCount} degrees=${JSON.stringify(degrees)} longest=${longest}ch phone=${longestPhone}ch)`,
        "keep SEE_ALSO derived from EVIDENCE_ARCS in data.ts (ARC_MIN_SHARED 3, 8 arcs, algoverse 3 / five 2 / three 1, trustd+retention+discord islands absent, shared-desc then idx, no count numerals), departure-grammar .idx-seealso line with #idx- anchors in Experimental.tsx, titles hidden <=560 and full in print in experimental.css",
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
