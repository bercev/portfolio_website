import type { Metadata } from "next";
import "./experimental.css";
import Experimental from "./Experimental";

// The new portfolio design lives at /experimental as native Next.js
// components (ported from the approved scroll27 mockup). The root
// portfolio is untouched.
export const metadata: Metadata = {
  title: "Berat Ercevik — Software Engineer & LLM Researcher",
  description:
    "I study how people really talk to AI in the wild — and how AI gets better at the skills they ask for.",
  openGraph: {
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

export default function ExperimentalPage() {
  return <Experimental />;
}
