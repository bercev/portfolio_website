/* Mistake #1 (Dec 12-13): banned palette colors kept creeping back into
   /experimental — purple, pink, blueish bg, tangerine/lime, dark bg,
   red, cyan identity, gold were each rejected in turn. Current palette:
   textured warm off-white + ink + deep green as the one loud color.
   Deterministic form: any strongly saturated color on /experimental
   must sit in the green hue band; the page ground must stay light. */
import { describe, expect, it } from "vitest";
import { EXPERIMENTAL_FILES, read, stripComments, violation } from "./helpers";

const FIX =
  "use the approved palette — warm off-white #f6f2e7 ground, ink #1a1712, " +
  "deep green #0b7a43 as the only loud color (purple/pink/red/cyan/" +
  "tangerine/lime/gold/dark backgrounds are banned by the owner)";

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
  it("every saturated color is in the green band (no purple/pink/red/cyan/tangerine/lime/gold)", () => {
    for (const file of EXPERIMENTAL_FILES) {
      const src = stripComments(read(file));
      for (const c of colorsIn(src)) {
        // Warm neutrals, inks, and light paper tints have low chroma;
        // every banned loud color the owner rejected has high chroma.
        if (c.s > 0.38 && c.chroma > 0.25 && c.l > 0.05 && c.l < 0.95 && (c.h < 110 || c.h > 175)) {
          violation(
            `banned saturated color ${c.raw} (hue ${Math.round(c.h)}°) on /experimental`,
            FIX,
            file,
          );
        }
      }
      const named = src.match(
        /-(purple|violet|fuchsia|pink|rose|red|orange|amber|yellow|lime|cyan|sky|blue|indigo)-\d|:\s*(purple|violet|fuchsia|pink|magenta|crimson|scarlet|tangerine|gold|cyan)\b/,
      );
      if (named) violation(`banned named color "${named[0]}"`, FIX, file);
    }
  });

  it("page ground stays light (dark background rejected 2026-12-13)", () => {
    const css = read("app/experimental/experimental.css");
    const bg = css.match(/--bg:\s*(#[0-9a-fA-F]{6})/);
    expect(bg, "--bg token missing from experimental.css").toBeTruthy();
    const [c] = colorsIn(bg![1]);
    if (c.l < 0.85)
      violation(`--bg ${bg![1]} is a dark ground`, FIX, "experimental.css");
  });
});
