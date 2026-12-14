/* Shared helpers for regression checks (docs/regression-checks.md).
   Each check encodes a real correction from this project as a
   deterministic test whose failure message names the fix, so an agent
   reading CI output can self-heal without prose. */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

export const ROOT = process.cwd();

export function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

export function exists(rel: string): boolean {
  try {
    statSync(join(ROOT, rel));
    return true;
  } catch {
    return false;
  }
}

/** All files under dir (repo-relative paths), optionally filtered by extension. */
export function walk(dir: string, exts?: string[]): string[] {
  const out: string[] = [];
  const visit = (abs: string) => {
    for (const name of readdirSync(abs)) {
      const p = join(abs, name);
      if (statSync(p).isDirectory()) visit(p);
      else if (!exts || exts.some((e) => name.endsWith(e)))
        out.push(relative(ROOT, p));
    }
  };
  visit(join(ROOT, dir));
  return out.sort();
}

/** Remove block comments and full-line // comments (keeps https:// in strings). */
export function stripComments(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");
}

export const EXPERIMENTAL_FILES = walk("app/experimental", [
  ".ts",
  ".tsx",
  ".css",
]);

/** Fail with a fix-naming message (Tan rule: the error is the instruction). */
export function violation(mistake: string, fix: string, where: string): never {
  throw new Error(
    `REGRESSION: ${mistake}\n  Where: ${where}\n  Fix: ${fix}\n  Ledger: docs/regression-checks.md`,
  );
}
