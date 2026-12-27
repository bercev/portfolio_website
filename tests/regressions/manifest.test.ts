/* Mistakes #5/#6: vendored Liquid Glass is copy-verbatim (never edit
   locally — optimize via imports/props) and the terminal is frozen
   since 2026-10-31. Hash manifest: any edit, addition, or deletion
   fails until the manifest is deliberately regenerated with owner
   approval (tests/regressions/update-manifest.mjs). */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "vitest";
import { ROOT, exists, violation, walk } from "./helpers";
import manifest from "./manifest.json";

const GROUPS: Record<string, { dir: string; fix: string }> = {
  "vendored-liquid-glass": {
    dir: "components/liquid-glass",
    fix: "revert the edit — vendored code is copy-verbatim; change behavior " +
      "via imports/props/className/--glass-tint only",
  },
  "frozen-terminal": {
    dir: "components/terminal",
    fix: "revert the edit — the terminal is frozen by owner order " +
      "(2026-10-31); unfreezing needs explicit owner direction, then " +
      "regenerate the manifest in the same commit",
  },
};

describe("frozen code manifest", () => {
  for (const [group, { dir, fix }] of Object.entries(GROUPS)) {
    it(`${group}: files unchanged, none added or removed`, () => {
      // The terminal tree only exists on the muse branch; a branch that
      // doesn't carry a frozen tree has nothing to freeze. If the tree
      // appears, it must match the manifest exactly.
      if (!exists(dir)) return;
      const expected = (manifest as Record<string, Record<string, string[]>>)[group];
      const actual = walk(dir);
      for (const file of actual)
        if (!(file in expected))
          violation(`new file in frozen tree: ${file}`, fix, file);
      for (const [file, hashes] of Object.entries(expected)) {
        if (!actual.includes(file))
          violation(`frozen file deleted: ${file}`, fix, file);
        const hash = createHash("sha256")
          .update(readFileSync(join(ROOT, file)))
          .digest("hex");
        if (!hashes.includes(hash))
          violation(`frozen file edited: ${file}`, fix, file);
      }
    });
  }
});
