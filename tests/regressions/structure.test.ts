/* Mistakes #4/#7/#10/#11/#12: overflow-x:hidden breaking sticky,
   deploy config drift, classList state wipes, GlassBadge-as-tag, and
   /experimental leaking into root homepage code. */
import { describe, it } from "vitest";
import {
  EXPERIMENTAL_FILES,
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
  it("desktop band keeps the E stem clear of the limb", () => {
    const b = band("@media (min-width:1025px)");
    const base = css.match(/\.globe-name\{[^}]*font-size:clamp\(46px,([\d.]+)vw/);
    const font = base ? parseFloat(base[1]) : 99;
    const pad = num(b, /\.globe-name\{padding-left:([\d.]+)vw/, "padding-left");
    const gap = num(b, /\.globe-name \.cy\{margin-left:([\d.]+)em/, "surname margin-left");
    if (font > 8.9 || pad < 9 || gap < 1.9)
      violation(
        `backdrop name geometry font=${font}vw pad=${pad}vw gap=${gap}em buries ERCEVIK's E stem (reads FRCEVIK)`,
        "font-size <=8.9vw, padding-left >=9vw, surname margin-left >=1.9em in the min-width:1025px band",
        "app/experimental/experimental.css",
      );
  });
  it("921-1100 band keeps the E stem clear of the limb", () => {
    const b = band("@media (min-width:921px) and (max-width:1100px)");
    const font = num(b, /\.globe-name\{font-size:([\d.]+)vw/, "font-size");
    const pad = num(b, /padding-left:([\d.]+)vw/, "padding-left");
    const gap = num(b, /\.globe-name \.cy\{margin-left:([\d.]+)em/, "surname margin-left");
    if (font > 7.4 || pad < 12.5 || gap < 3.0)
      violation(
        `backdrop name geometry font=${font}vw pad=${pad}vw gap=${gap}em buries ERCEVIK's E stem (reads FRCEVIK)`,
        "font-size <=7.4vw, padding-left >=12.5vw, surname margin-left >=3.0em in the 921-1100px band",
        "app/experimental/experimental.css",
      );
  });
});
