#!/usr/bin/env node
/* Regenerate tests/regressions/manifest.json — the deliberate-update
   path for frozen code (vendored Liquid Glass, frozen terminal).
   Usage: node tests/regressions/update-manifest.mjs [extra-git-ref]
   Hashes are a union across the working tree and the optional ref
   (the two long-lived branches carry different terminal variants;
   either approved variant passes, any new edit fails).
   Only run this when the owner has explicitly approved changing
   frozen code — that approval is the point of the gate. */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const GROUPS = {
  "vendored-liquid-glass": "components/liquid-glass",
  "frozen-terminal": "components/terminal",
};
const sha = (buf) => createHash("sha256").update(buf).digest("hex");

function walk(dir) {
  const out = [];
  for (const name of readdirSync(join(ROOT, dir))) {
    const p = join(dir, name);
    if (statSync(join(ROOT, p)).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out.sort();
}

const manifest = {};
for (const [group, dir] of Object.entries(GROUPS)) {
  manifest[group] = {};
  for (const file of walk(dir)) {
    const hashes = new Set([sha(readFileSync(join(ROOT, file)))]);
    const ref = process.argv[2];
    if (ref) {
      try {
        const blob = execFileSync("git", ["show", `${ref}:${file}`], {
          cwd: ROOT,
          maxBuffer: 1 << 24,
        });
        hashes.add(sha(blob));
      } catch { /* file absent on that ref */ }
    }
    manifest[group][relative(ROOT, join(ROOT, file))] = [...hashes].sort();
  }
}
writeFileSync(
  join(ROOT, "tests/regressions/manifest.json"),
  JSON.stringify(manifest, null, 2) + "\n",
);
console.log("manifest written:", Object.keys(manifest).join(", "));
