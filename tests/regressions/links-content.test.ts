/* Mistakes #3/#8/#9 (Dec 5 lesson): every conversion link was dead and
   mobile had no nav while visuals were polished; fabricated profiles
   (no Google Scholar exists), the CV PDF must never be served, the
   resume phone placeholder stays exactly, and CV facts (stats, roles,
   full author lists) must not silently corrupt in a copy edit. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import {
  EMAIL_HREF,
  GITHUB_HREF,
  LINKEDIN_HREF,
  NODES,
  RESUME_HREF,
  ZONES,
} from "@/app/experimental/data";
import {
  EXPERIMENTAL_FILES,
  ROOT,
  read,
  stripComments,
  violation,
  walk,
} from "./helpers";

const LINK_FIX =
  "point it at the real destination from app/experimental/data.ts " +
  "(Resume /assets/documents/resume.pdf, github.com/bercev, " +
  "linkedin.com/in/berat-ercevik, mailto:beratercevik24@gmail.com) " +
  "or remove the link — never ship a placeholder or invented profile";

describe("links are real", () => {
  it("canonical hrefs unchanged", () => {
    expect(RESUME_HREF).toBe("/assets/documents/resume.pdf");
    expect(GITHUB_HREF).toBe("https://github.com/bercev");
    expect(LINKEDIN_HREF).toBe("https://linkedin.com/in/berat-ercevik");
    expect(EMAIL_HREF).toBe("mailto:beratercevik24@gmail.com");
  });

  it("every node link is a real https/mailto destination", () => {
    for (const n of NODES) {
      if (!n.link) continue;
      if (!/^(https:\/\/|mailto:)/.test(n.link.href))
        violation(`node "${n.id}" link "${n.link.href}" is not real`, LINK_FIX, "app/experimental/data.ts");
    }
  });

  it("no placeholder hrefs or fabricated Scholar profile in source", () => {
    for (const file of EXPERIMENTAL_FILES) {
      const src = stripComments(read(file));
      if (/href\s*=\s*["']#["']|href\s*=\s*["']["']|example\.com/.test(src))
        violation("placeholder href", LINK_FIX, file);
      if (/scholar\.google/i.test(src))
        violation(
          "Google Scholar link — no such profile exists",
          "remove it; link papers to OpenReview/arXiv only",
          file,
        );
    }
  });

  it("CV PDF is not served from the site; resume phone placeholder intact", () => {
    for (const f of walk("public")) {
      if (/cv/i.test(f) && f.endsWith(".pdf"))
        violation(
          `CV-like PDF served at ${f}`,
          "remove it — the CV file never goes on the site; Resume buttons " +
            "use the existing /assets/documents/resume.pdf",
          f,
        );
    }
    const buf = readFileSync(join(ROOT, "public/assets/documents/resume.pdf"));
    let text = "";
    for (const m of buf.toString("binary").matchAll(/stream\r?\n([\s\S]*?)endstream/g)) {
      try {
        text += inflateSync(Buffer.from(m[1], "binary")).toString("binary");
      } catch { /* uncompressed stream */ }
    }
    if (!text.includes("XXX-XXX-XXXX"))
      violation(
        "resume.pdf phone placeholder changed",
        'restore "XXX-XXX-XXXX" exactly — owner decision 2026-10-22, do not fix it',
        "public/assets/documents/resume.pdf",
      );
  });
});

describe("content truth (CV 2026-12-05)", () => {
  const byId = (id: string) => NODES.find((n) => n.id === id)!;

  it("14 entries in 5 zones", () => {
    expect(NODES).toHaveLength(14);
    expect(ZONES).toHaveLength(5);
  });

  it("full author lists, correct positions", () => {
    const skill = byId("skillopt").authors!.replace(/<\/?b>/g, "").split(", ");
    expect(skill).toHaveLength(9);
    expect(skill[4]).toBe("Berat Ercevik");
    const grok = byId("grokset").authors!.replace(/<\/?b>/g, "").split(", ");
    expect(grok).toHaveLength(8);
    expect(grok[1]).toBe("Berat Ercevik");
    for (const id of ["skillopt", "grokset"]) {
      const bibAuthors = byId(id).bib!.match(/author=\{([^}]+)\}/)![1].split(" and ");
      expect(bibAuthors).toHaveLength(id === "skillopt" ? 9 : 8);
    }
  });

  it("CV stats and current role", () => {
    const all = JSON.stringify(NODES); /* wave 93: STATS export deleted (no app reader); facts live in NODES */
    for (const fact of ["1.09M", "182K", "8.3%", "37.5%"])
      if (!all.includes(fact))
        violation(`CV fact ${fact} missing`, "restore it from the CV (2026-12-05) — do not edit stats from memory", "app/experimental/data.ts");
    const orch = byId("orchestrade");
    expect(orch.now).toBe(true);
    expect(orch.when).toContain("2026");
  });
});

describe("functional completeness ships with visuals", () => {
  it("conversion links, mobile nav, static Index, reduced motion all present", () => {
    const map = read("app/experimental/MapPage.tsx");
    for (const token of ["RESUME_HREF", "GITHUB_HREF", "LINKEDIN_HREF", "EMAIL_HREF"])
      if (!map.includes(token))
        violation(`${token} not rendered on /experimental`, LINK_FIX, "app/experimental/MapPage.tsx");
    if (!/menu-btn/.test(map) || !/aria-expanded/.test(map))
      violation(
        "mobile nav control missing",
        "restore the hamburger (menu-btn + aria-expanded) — mobile must navigate without the globe",
        "app/experimental/MapPage.tsx",
      );
    const exp = read("app/experimental/Experimental.tsx");
    if (!/id="index"/.test(exp) || !/NODES/.test(exp))
      violation(
        "static Index section missing",
        "restore the server-rendered Index (accessible/no-JS/print path) rendering all NODES",
        "app/experimental/Experimental.tsx",
      );
    const css = read("app/experimental/experimental.css");
    if (!/prefers-reduced-motion/.test(css) || !/prefers-reduced-motion/.test(map))
      violation(
        "reduced-motion handling missing",
        "restore @media (prefers-reduced-motion) in CSS and the matchMedia check in MapPage",
        "app/experimental/",
      );
  });
});
