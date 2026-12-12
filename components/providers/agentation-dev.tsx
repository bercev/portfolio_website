"use client";

import dynamic from "next/dynamic";

/* Dev-only annotation overlay. Loaded lazily and rendered only in
   development so the agentation package (~414KB raw) never ships in
   the production bundle — a static import in the root layout pulled
   it into every page's initial JS despite the NODE_ENV render gate. */
const Agentation = dynamic(
  () => import("agentation").then((m) => m.Agentation),
  { ssr: false },
);

export default function AgentationDev() {
  if (process.env.NODE_ENV !== "development") return null;
  return <Agentation endpoint="http://localhost:4747" />;
}
