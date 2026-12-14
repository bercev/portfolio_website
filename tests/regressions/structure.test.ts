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
