/* Mistake #1 (Dec 12-13): banned palette colors kept creeping back into
   /experimental. The rule changed by the owner's explicit orders:
   2026-12-16 (reel 22, "Use the last lne") ethereal ice/midnight with
   violet loud, then 2026-12-17 "Less purple more blue" — azure blue
   #1D6BC6 is the loud color now, violet demoted out.
   Deterministic form: any strongly saturated color on /experimental
   must sit in the blue band (ice ~199deg through azure ~213deg to
   midnight ~229deg, cap 248deg); violet/purple above the cap and
   red/pink/tangerine/lime/yellow/gold/green/cyan stay banned. The
   page ground must stay midnight-dark. */
import { describe, expect, it } from "vitest";
import { EXPERIMENTAL_FILES, read, stripComments, violation } from "./helpers";

const FIX =
  "use the blue-dominant ethereal palette (owner 2026-12-17: 'Less " +
  "purple more blue') — midnight #10152b anchors, azure #1d6bc6 loud, " +
  "ice #cbeafb fades out, grain on top (violet/purple and red/pink/" +
  "tangerine/lime/yellow/gold/green/cyan are banned)";

function hsl(r: number, g: number, b: number) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l, chroma: 0 };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const chroma = d;
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return { h, s, l, chroma };
}

function colorsIn(src: string): { raw: string; h: number; s: number; l: number; chroma: number }[] {
  const out: { raw: string; h: number; s: number; l: number; chroma: number }[] = [];
  for (const m of src.matchAll(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)) {
    let hex = m[1];
    if (hex.length === 3) hex = [...hex].map((c) => c + c).join("");
    const n = parseInt(hex, 16);
    out.push({ raw: m[0], ...hsl(n >> 16, (n >> 8) & 255, n & 255) });
  }
  for (const m of src.matchAll(
    /rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/g,
  )) {
    out.push({ raw: m[0], ...hsl(+m[1], +m[2], +m[3]) });
  }
  for (const m of src.matchAll(
    /hsla?\(\s*([\d.]+)(?:deg)?[ ,]+([\d.]+)%[ ,]+([\d.]+)%/g,
  )) {
    out.push({ raw: m[0], h: +m[1], s: +m[2] / 100, l: +m[3] / 100, chroma: (+m[2] / 100) * (1 - Math.abs(2 * (+m[3] / 100) - 1)) });
  }
  return out;
}

describe("palette bans on /experimental", () => {
  it("every saturated color is in the blue band (no violet/purple/red/pink/tangerine/lime/yellow/gold/green/cyan)", () => {
    for (const file of EXPERIMENTAL_FILES) {
      const src = stripComments(read(file));
      for (const c of colorsIn(src)) {
        // Lavender-grey structure and ice tints sit inside the band
        // or near-neutral; banned leftovers hide at low chroma too
        // (2026-12-16: dark-green portrait band chroma .14, cream
        // city windows .23, mint .14 all slipped a .25 floor).
        if (c.s > 0.38 && c.chroma > 0.1 && c.l > 0.05 && c.l < 0.95 && (c.h < 185 || c.h > 248)) {
          violation(
            `banned saturated color ${c.raw} (hue ${Math.round(c.h)}°) on /experimental`,
            FIX,
            file,
          );
        }
      }
      const named = src.match(
        /-(fuchsia|pink|rose|red|orange|amber|yellow|lime|green|emerald|teal|cyan|violet|purple)-\d|:\s*(fuchsia|pink|magenta|crimson|scarlet|tangerine|gold|cyan|green|violet|purple)\b/,
      );
      if (named) violation(`banned named color "${named[0]}"`, FIX, file);
    }
  });

  it("page ground stays midnight-anchored (ethereal, blue rebalance 2026-12-17)", () => {
    const css = read("app/experimental/experimental.css");
    const bg = css.match(/--bg:\s*(#[0-9a-fA-F]{6})/);
    expect(bg, "--bg token missing from experimental.css").toBeTruthy();
    const [c] = colorsIn(bg![1]);
    if (c.l > 0.2 || c.h < 185 || c.h > 248)
      violation(`--bg ${bg![1]} is not a midnight anchor`, FIX, "experimental.css");
  });
});
