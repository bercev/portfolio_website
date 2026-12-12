import type { Metadata, Viewport } from "next";
import "./experimental.css";
import Experimental from "./Experimental";

// The new portfolio design lives at /experimental as native Next.js
// components (ported from the approved scroll27 mockup). The root
// portfolio is untouched.
// The page is always dark; without this the mobile browser chrome
// follows the visitor's OS theme and can flash white around it.
export const viewport: Viewport = {
  themeColor: "#080a10",
};

export const metadata: Metadata = {
  title: "Berat Ercevik — Software Engineer & LLM Researcher",
  description:
    "I study how people really talk to AI in the wild — and how AI gets better at the skills they ask for.",
  // Without these the page inherits the root layout's canonical "/"
  // and og:url "/", telling search engines and share cards that
  // /experimental is just the homepage.
  alternates: {
    canonical: "/experimental",
  },
  openGraph: {
    url: "/experimental",
    title: "Berat Ercevik — Software Engineer & LLM Researcher",
    description:
      "I study how people really talk to AI in the wild — and how AI gets better at the skills they ask for.",
    type: "website",
    images: [
      {
        url: "/assets/og-experimental.png",
        width: 1200,
        height: 630,
        alt: "Berat Ercevik — BERAT spelled out in particles",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Berat Ercevik — Software Engineer & LLM Researcher",
    description:
      "I study how people really talk to AI in the wild — and how AI gets better at the skills they ask for.",
    images: ["/assets/og-experimental.png"],
  },
};

// Without JS the scroll director never runs, so the pinned scenes would
// leave the publication cards stacked off-centre and the project panels
// clipped off-screen. Fall back to the same static layout mobile uses.
const NOSCRIPT_CSS = `
#pubs{height:auto !important}
#pubs .stage{position:relative;height:auto;overflow:visible;display:block;padding:108px 0 60px}
#pubHead{position:relative;top:auto;opacity:1 !important;transform:none !important;margin-bottom:26px}
#pubs .pub-card{position:relative;left:auto;top:auto;transform:none !important;filter:none !important;margin:0 auto 22px}
#pubs .dissolve{display:none}
#proj{height:auto !important}
#proj .stage{position:relative;height:auto;overflow:visible;display:block;padding:100px 0 36px}
.h-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;scroll-snap-type:x proximity;padding-bottom:8px}
.h-track{transform:none !important;padding:0 20px}
.h-panel{transform:none !important;scroll-snap-align:start;min-height:0}
.h-panel:nth-child(2){margin-top:0}
.h-panel.end{margin-top:0}
.h-prog{display:none}
.stat{transform:none}
.sk-col{transform:none}
`;

export default function ExperimentalPage() {
  return (
    <>
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: NOSCRIPT_CSS }} />
      </noscript>
      <Experimental />
    </>
  );
}
