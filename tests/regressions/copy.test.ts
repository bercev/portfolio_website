/* Mistake #2: pitch copy (NO PITCH RULE 2026-12-05 — "I'm not trying
   to argue for anything… just show what I have"), slop narration copy
   (2026-12-06 "scroll to begin journey"), and helper/hint text
   ("don't give hints just keep it simple"). Plain, personal, factual. */
import { describe, it } from "vitest";
import { EXPERIMENTAL_FILES, read, stripComments, violation } from "./helpers";

const BANNED: [RegExp, string][] = [
  [/\bopen to (roles|work|opportunities)\b/i, "availability pitch"],
  [/\bnow looking for\b/i, "availability pitch"],
  [/\bavailable for (hire|work|roles)\b/i, "availability pitch"],
  [/\bhiring me\b|\bhire me\b/i, "hiring pitch"],
  [/\bproof of work\b|\bproven track record\b/i, "proof framing"],
  [/\bresults[- ]driven\b|\bpassionate about\b|\bworld[- ]class\b/i, "pitch adjective"],
  [/\bscroll (to|down)\b/i, "slop narration copy"],
  [/\bbegin (the|your) journey\b/i, "slop narration copy"],
  [/\bclick anywhere\b|\bhover to (explore|discover)\b/i, "helper/hint text"],
];

describe("copy rules on /experimental", () => {
  it("no pitch, slop-narration, or hint copy", () => {
    for (const file of EXPERIMENTAL_FILES) {
      const src = stripComments(read(file));
      for (const [re, kind] of BANNED) {
        const m = src.match(re);
        if (m)
          violation(
            `${kind}: "${m[0]}"`,
            "delete it — copy stays personal, plain, factual; show the work, " +
              "argue nothing, narrate nothing, hint nothing",
            file,
          );
      }
    }
  });
});
