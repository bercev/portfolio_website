import type { Metadata, Viewport } from "next";
import "./experimental.css";
import Experimental from "./Experimental";

// The new portfolio design lives at /experimental as native Next.js
// components (ported from the approved scroll27 mockup). The root
// portfolio is untouched.
// The page is always on midnight/azure; without this the mobile browser
// chrome follows the visitor's OS theme and can flash light around it.
export const viewport: Viewport = {
  themeColor: "#10152b",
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
        url: "/assets/og-experimental.jpg",
        width: 1200,
        height: 630,
        alt: "Berat Ercevik — ferrofluid world of papers, roles, and projects on a midnight-azure gradient",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Berat Ercevik — Software Engineer & LLM Researcher",
    description:
      "I study how people really talk to AI in the wild — and how AI gets better at the skills they ask for.",
    images: ["/assets/og-experimental.jpg"],
  },
};

// Without JS the map camera never runs and the world stays unpositioned.
// The Index below the map is the complete static reading of the same
// content, so no-JS visitors get it directly.
const NOSCRIPT_CSS = `
.mapsec{display:none !important}
#index{border-top:0}
.idx-dest,.idx-bib{display:block !important}
.idx-bibbtn{display:none !important}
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
