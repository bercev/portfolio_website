import { MOCKUP_HTML } from "./mockup-html";

// The new portfolio design lives at /experimental as a fully self-contained
// document (its own canvas engines and styles). The root portfolio is untouched.
export function GET() {
  return new Response(MOCKUP_HTML, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
