/* Content model for the Globe + Index /experimental page. One source of
   truth: the globe points, the detail panel, and the static Index
   section below the globe all render from this. Copy is CV-accurate (2026-12-05)
   and plain — show the work, no pitch. */

export const RESUME_HREF = "/assets/documents/resume.pdf";
export const GITHUB_HREF = "https://github.com/bercev";
export const LINKEDIN_HREF = "https://linkedin.com/in/berat-ercevik";
export const EMAIL_HREF = "mailto:beratercevik24@gmail.com";
export const EMAIL = "beratercevik24@gmail.com";

export type ZoneId = "research" | "work" | "projects" | "education" | "contact";

export interface Zone {
  id: ZoneId;
  num: string;
  label: string;
  count: string;
  /* hairline frame around the cluster, world coords */
  frame: { x: number; y: number; w: number; h: number };
  /* camera target when the rail entry is picked */
  cam: { x: number; y: number; s: number; sm?: number };
}

export interface MapNode {
  id: string;
  zone: ZoneId;
  idx: string; /* Index numbering, e.g. 01.2 */
  kind: string; /* Paper / Work / Project ... */
  when: string;
  title: string;
  x: number;
  y: number;
  w: number;
  lat: number; /* globe position, degrees */
  lon: number;
  tier: 1 | 2; /* 1 = papers + current role, drawn larger */
  now?: boolean;
  open?: boolean; /* THE PRESENT EXPIRES (wave 94): span end is the authored present, not an ending — never ruins, never sounds an ending */
  span: [number, number]; /* POPULATION (wave 38): real start/end as fractional years from `when` (papers run to present — published work stays inhabited; contact/skills never ruin) */
  plate?: boolean; /* full-loud Index plate treatment */
  meta: string[]; /* node card sub-lines (HTML) */
  authors?: string; /* papers: full author list (HTML, Berat bold) */
  body: string[]; /* panel bullets (HTML) */
  tags: string[];
  link?: { label: string; href: string };
  bib?: string;
  /* THE EDIT (swarm wave 24): one honest alternate phrasing of a
     body phrase, plain and dense — both true, neither a pitch.
     `from` is an exact substring of body[bullet]; the panel
     proposes one direction, the visitor's keep/use judgement is
     the reward signal, session-only. Index never edits. */
  edit?: { bullet: number; from: string; plain: string; dense: string };
}

export const WORLD = { w: 2600, h: 1800 };
export const CENTRE = { x: 1300, y: 900 };

export const ZONES: Zone[] = [
  {
    id: "research", num: "01", label: "Research", count: "2",
    /* Grid (2026-12-13 organize pass): left card edges and frame left
       edges share x=330/282 with Projects below; top row centres at
       y=330 with Education; 48-unit frame padding around the cards. */
    frame: { x: 282, y: 110, w: 1056, h: 440 },
    cam: { x: 810, y: 330, s: 0.92 },
  },
  {
    id: "work", num: "02", label: "Work", count: "6",
    frame: { x: 1920, y: 110, w: 580, h: 1630 },
    cam: { x: 2190, y: 925, s: 0.5, sm: 0.5 },
  },
  {
    id: "projects", num: "03", label: "Projects", count: "3",
    frame: { x: 282, y: 760, w: 516, h: 930 },
    cam: { x: 540, y: 1225, s: 0.72 },
  },
  {
    id: "education", num: "04", label: "Education", count: "2",
    /* w 590, not 490: the narrower frame's right ticks sat at x1880
       while Toolbox (1615–1955, pushed east to clear the surname)
       straddled them — the one card on the map outside its own plate,
       in the minimap too. 590 puts the ticks at 1980, 25 clear of the
       card and 10 clear of the Work column; the top tick then shares
       its line with Work's top-left tick, reading as one registration
       bridge between the plates. */
    frame: { x: 1382, y: 110, w: 598, h: 700 },
    cam: { x: 1681, y: 460, s: 0.8, sm: 0.62 },
  },
  {
    id: "contact", num: "05", label: "Contact", count: "1",
    /* Centred on the hero's axis (x=1300) instead of drifting right —
       the strand drops straight from the name to the card. */
    frame: { x: 1022, y: 1380, w: 556, h: 360 },
    cam: { x: 1300, y: 1560, s: 0.8 },
  },
];

const BIB_SKILL = `@inproceedings{ercevik2026skilloptimizer,
  title={SkillOptimizer: Agent Skill Optimization Through Subskills Without Task Supervision},
  author={Nicholas Crispino and Shubham Gaur and Xuefang Yang and Angela Yu and Berat Ercevik and Clara Sapugay and Yujin Potter and Dawn Song and Chenguang Wang},
  booktitle={ICML 2026 AIWILD Workshop},
  year={2026},
  url={https://openreview.net/forum?id=nZYF0aPAMP}
}`;
const BIB_GROK = `@article{ercevik2026grokset,
  title={{@GrokSet}: Multi-party Human-LLM Interactions in Social Media},
  author={Matteo Migliarini and Berat Ercevik and Oluwagbemike Olowe and Saira Fatima and Sarah Zhao and Minh Anh Le and Vasu Sharma and Ashwinee Panda},
  journal={arXiv preprint arXiv:2602.21236},
  year={2026},
  url={https://arxiv.org/abs/2602.21236}
}`;

/* ONE SCALE FOR THE FIGURE (swarm wave 136): the @GrokSet plate
   bars had no common axis — REPLIES filled its whole track
   (reads 100% beside its own -37.5%), wide rows disagreed on
   scale by 5.1%. One declared axis: track = 40%, cells =
   round(track * pct / 40); both LIKES rows byte-identical
   anchors (8/38, 4/18), REPLIES gains its missing empty track
   (36/38, 17/18). Same datum, one definition: REPLY_DECAY
   derives from replies below. */
export const ENGAGEMENT_FIG = { full: 40, likes: 8.3, replies: 37.5 } as const;
export const figCells = (pct: number, track: number) =>
  Math.round(track * pct / ENGAGEMENT_FIG.full);
export const figRow = (label: string, pct: number, track: number) =>
  `${label.padEnd(9)}${"\u2593".repeat(figCells(pct, track))}` +
  `${"\u00b7".repeat(track - figCells(pct, track))}  \u2212${pct}%`;

export const NODES: MapNode[] = [
  {
    id: "skillopt", zone: "research", idx: "01.1", kind: "Paper",
    span: [2025.75, 2026.99],
    when: "ICML 2026 · AIWILD Workshop", title: "SkillOptimizer", open: true,
    x: 560, y: 330, w: 460, tier: 1,
    lat: 44, lon: -118,
    meta: ["9 authors — Berat 5th", "<b>+6.85% on SciCode</b>"],
    authors: "Nicholas Crispino, Shubham Gaur, Xuefang Yang, Angela Yu, <b>Berat Ercevik</b>, Clara Sapugay, Yujin Potter, Dawn Song, Chenguang Wang",
    body: [
      "How AI agents can improve at the skills people ask for, without heavy task supervision — by breaking skills down into subskills and optimizing those.",
      "A <b>four-stage pipeline</b> that generates skills for LLM agents, evaluated on <b>SciCode</b> in <b>Harbor</b> — a <b>6.85% relative improvement</b> in average task scores.",
    ],
    tags: ["LLM agents", "SciCode", "Harbor"],
    edit: { bullet: 0, from: "without heavy task supervision", plain: "without being shown the answers", dense: "without task-level supervision signal" },
    link: { label: "Paper", href: "https://openreview.net/forum?id=nZYF0aPAMP" },
    bib: BIB_SKILL,
  },
  {
    id: "grokset", zone: "research", idx: "01.2", kind: "Paper",
    span: [2025.42, 2026.99],
    when: "arXiv · February 2026", title: "@GrokSet", open: true,
    x: 1060, y: 330, w: 460, tier: 1, plate: true,
    lat: 16, lon: -38,
    meta: ["8 authors — Berat 2nd", "<b>1.09M tweets · 182K conversations</b>"],
    authors: "Matteo Migliarini, <b>Berat Ercevik</b>, Oluwagbemike Olowe, Saira Fatima, Sarah Zhao, Minh Anh Le, Vasu Sharma, Ashwinee Panda",
    body: [
      "One of the first large public datasets of real conversations with Grok — what people actually say to AI when nobody's watching.",
      "Posts from Grok received <b>8.3% fewer likes</b> and <b>37.5% fewer replies</b> than comparable human posts in the same conversations.",
      "Built the collection and analysis pipeline during the Algoverse research role.",
    ],
    tags: ["LLM evaluation", "BERTopic / NLP", "Dataset"],
    edit: { bullet: 0, from: "what people actually say to AI when nobody's watching", plain: "what people really say to AI", dense: "unprompted human–model interaction in the wild" },
    link: { label: "Paper", href: "https://arxiv.org/abs/2602.21236" },
    bib: BIB_GROK,
  },
  {
    id: "education", zone: "education", idx: "04.1", kind: "Education",
    span: [2024.67, 2026.99],
    when: "Sep 2024 – Dec 2026", title: "UC Santa Cruz",
    x: 1630, y: 330, w: 400, tier: 2,
    lat: 62, lon: 28,
    meta: ["B.S. Computer Science", "<b>4.0 GPA · Dean's Honors</b>"],
    body: [
      "<b>B.S. in Computer Science</b> — GPA 4.0 / 4.0. Dean's Honors, six quarters; Campus Merit Scholarship.",
      "Coursework: Data Structures &amp; Algorithms&nbsp;· Algorithm Analysis&nbsp;· Artificial Intelligence&nbsp;· Machine Learning&nbsp;· Compiler Design&nbsp;· Cryptography.",
      "Also on this map as a researcher and as a course assistant — same campus, three hats.",
    ],
    tags: ["B.S. CS", "4.0 GPA", "Dean's Honors"],
    edit: { bullet: 0, from: "GPA 4.0 / 4.0", plain: "a perfect 4.0 GPA", dense: "GPA 4.0/4.0" },
  },
  {
    id: "orchestrade", zone: "work", idx: "02.1", kind: "Work",
    span: [2026.58, 2026.99],
    when: "Aug – Dec 2026", title: "Orchestrade",
    x: 2190, y: 302, w: 420, tier: 1, now: true,
    lat: 34, lon: 78,
    meta: ["Software Developer Intern", "<b>−30% manual patching · recall@3 +40%</b>"],
    body: [
      "Building a .NET desktop tool that resolves merge conflicts across tickets and SVN changes — manual patching time down <b>30%</b> so far.",
      "Improved a <b>LightGBM root-cause model</b> for failed test suites, lifting recall@3 by <b>40%</b>, with inference wired into automated build reports.",
    ],
    tags: ["C#", ".NET", "LightGBM", "Python"],
    edit: { bullet: 0, from: "resolves merge conflicts across tickets and SVN changes", plain: "untangles merge conflicts between tickets and SVN", dense: "reconciles ticket-level and SVN merge conflicts" },
  },
  {
    id: "genplay", zone: "work", idx: "02.2", kind: "Work",
    span: [2026.25, 2026.67],
    when: "Apr – Aug 2026", title: "GenPlay AI",
    x: 2190, y: 564, w: 420, tier: 2,
    lat: -4, lon: 152,
    meta: ["AI Systems Engineer Intern", "Multi-agent 2D game generation"],
    body: [
      "Built a multi-agent system with <b>Google ADK</b> that generates software from multimodal inputs, with a Ralph loop refining outputs through execution and feedback.",
      "Agents build and test in isolated Docker sandboxes via Claude Code and MCP; automated QA reached <b>95% visual and semantic similarity</b> in unsupervised 2D game generation.",
    ],
    tags: ["Python", "Google ADK", "MCP", "Docker"],
    edit: { bullet: 0, from: "generates software from multimodal inputs", plain: "turns text and images into software", dense: "synthesizes software from multimodal prompts" },
  },
  {
    id: "ucsc-research", zone: "work", idx: "02.3", kind: "Work",
    span: [2025.75, 2026.50],
    when: "Oct 2025 – Jun 2026", title: "UCSC Researcher",
    x: 2190, y: 826, w: 420, tier: 2,
    lat: -38, lon: 34,
    meta: ["Undergraduate Researcher", "SWE-bench agent evaluation"],
    body: [
      "Built an LLM agent evaluation framework for <b>SWE-bench</b> on mini-swe-agent, and a four-stage skill generation pipeline over SciCode and OfficeQA.",
      "Integrated SciCode into Harbor to evaluate the generated skill packs — the work behind the SkillOptimizer paper.",
    ],
    tags: ["Python", "LLM evaluation", "SWE-bench", "Benchmarking"],
    edit: { bullet: 0, from: "a four-stage skill generation pipeline", plain: "a four-step pipeline that writes agent skills", dense: "a four-stage skill-synthesis pipeline" },
  },
  {
    id: "algoverse", zone: "work", idx: "02.4", kind: "Work",
    span: [2025.42, 2026.08],
    when: "Jun 2025 – Jan 2026", title: "Algoverse",
    x: 2190, y: 1088, w: 420, tier: 2,
    lat: 6, lon: -172,
    meta: ["LLM Researcher", "The @GrokSet pipeline"],
    body: [
      "Built the collection pipeline behind <b>@GrokSet</b>: 1.09M tweets across 182K conversations.",
      "Mixed-effects analysis, BERTopic modeling, and a Botometer study over 28K+ accounts.",
    ],
    tags: ["Python", "SQLite", "BERTopic", "Data Analysis"],
    edit: { bullet: 1, from: "Mixed-effects analysis, BERTopic modeling, and a Botometer study", plain: "Statistical modeling, topic clustering, and a bot study", dense: "Mixed-effects models, BERTopic clusters, and Botometer scores" },
  },
  {
    id: "tutor", zone: "work", idx: "02.5", kind: "Work",
    span: [2025.25, 2026.99],
    when: "Apr 2025 – Dec 2026", title: "Course Assistant",
    x: 2190, y: 1350, w: 420, tier: 2,
    lat: -20, lon: -70,
    meta: ["UC Santa Cruz", "<b>100+ students / quarter</b>"],
    body: [
      "Support CSE 101 (Data Structures &amp; Algorithms), CSE 140 (AI), CSE 120 (Computer Architecture), and CSE 114A (Functional Programming) — group tutoring, grading, and rubrics for courses serving <b>100+ students per quarter</b>.",
    ],
    tags: ["Teaching", "Algorithms", "Grading"],
    edit: { bullet: 0, from: "100+ students per quarter", plain: "over a hundred students each term", dense: "100+ students/quarter" },
  },
  {
    id: "trustd", zone: "work", idx: "02.6", kind: "Work",
    span: [2024.75, 2025.17],
    when: "Oct 2024 – Feb 2025", title: "Trustd",
    x: 2190, y: 1612, w: 420, tier: 2,
    lat: -52, lon: 118,
    meta: ["Software Engineering Intern", "Next.js admin dashboard"],
    body: [
      "Built a full-stack <b>Next.js</b> admin dashboard managing thousands of user records over REST APIs and MongoDB, with Playwright end-to-end and Jest tests integrated into an AWS Amplify CI/CD pipeline.",
    ],
    tags: ["TypeScript", "Next.js", "MongoDB", "AWS"],
    edit: { bullet: 0, from: "with Playwright end-to-end and Jest tests integrated into an AWS Amplify CI/CD pipeline", plain: "tested with Playwright and Jest, shipped through AWS Amplify", dense: "Playwright/Jest-tested, deployed via AWS Amplify CI/CD" },
  },
  {
    id: "vitae", zone: "projects", idx: "03.1", kind: "Project",
    span: [2026.00, 2026.50],
    when: "Jan – Jun 2026 · team of 5", title: "Vitae",
    x: 540, y: 925, w: 420, tier: 2,
    lat: 24, lon: 168,
    meta: ["Version control for resumes", "<b>~70% fewer merge conflicts</b>"],
    body: [
      "Git-style version control for resumes, built with a team of five: branch a version for each application, diff changes, and merge the best parts back.",
      "Gemini-powered tailoring and bullet refinement, PostgreSQL on Neon, Clerk auth.",
    ],
    tags: ["Gemini API", "PostgreSQL", "Clerk"],
    edit: { bullet: 0, from: "branch a version for each application, diff changes, and merge the best parts back", plain: "fork it for each application, compare versions, merge the best lines", dense: "branch per application, diff, and merge back" },
  },
  {
    id: "retention", zone: "projects", idx: "03.2", kind: "Project",
    span: [2025.42, 2026.08],
    when: "Jun 2025 – Jan 2026 · iOS", title: "Retention",
    x: 540, y: 1215, w: 420, tier: 2,
    lat: -14, lon: -138,
    meta: ["An iOS app that gives your attention back", "Expo + custom Swift modules"],
    body: [
      "A productivity app with study tools, configurable screen-time limits, and app blocking — custom Swift native modules bridging Apple's FamilyControls, DeviceActivity, and ManagedSettings frameworks, plus Gemini-powered study features.",
    ],
    tags: ["React Native", "Expo", "Swift"],
    edit: { bullet: 0, from: "custom Swift native modules bridging Apple's FamilyControls, DeviceActivity, and ManagedSettings frameworks", plain: "custom Swift modules over Apple's screen-time frameworks", dense: "Swift modules bridging FamilyControls, DeviceActivity, and ManagedSettings" },
  },
  {
    id: "discord", zone: "projects", idx: "03.3", kind: "Project",
    span: [2024.58, 2024.75],
    when: "Aug – Sep 2024 · LLM", title: "AI Discord Chatbot",
    x: 540, y: 1505, w: 420, tier: 2,
    lat: 52, lon: -62,
    meta: ["A Llama 3 chatbot for Discord communities", "<b>10K+ messages indexed</b>"],
    body: [
      "A Llama 3 assistant for a Discord community of 50+ members: a multi-agent RAG system with self-correction, retrieving over the server's indexed message history.",
    ],
    tags: ["Llama 3", "RAG", "LangChain"],
    edit: { bullet: 0, from: "retrieving over the server's indexed message history", plain: "searching the server's past messages", dense: "retrieving over the indexed message corpus" },
    link: { label: "View code", href: "https://github.com/bercev/Discord-Chatbot-AI" },
  },
  {
    id: "skills", zone: "education", idx: "04.2", kind: "Skills",
    span: [2024.67, 2026.99],
    when: "The toolkit", title: "Toolbox", open: true,
    /* x 1785, not 1760: at 1760 the card's left edge sat 3 world units
       from ERCEVIK's right edge (1587) — ~1px on screen at fit zoom,
       the surname nearly touching the card while every other hero
       neighbour keeps 80+. 1785 leaves a 28-unit gap and still clears
       the Work column (left edge 1990) by 35. */
    x: 1785, y: 655, w: 340, tier: 2,
    lat: -34, lon: -6,
    meta: ["Python · C# · TypeScript · C/C++", "Java · SQL"],
    body: [
      "<b>Languages</b> — Python, C#, TypeScript, C/C++, Java, SQL.",
      "<b>AI / research</b> — LLM evaluation &amp; benchmarking, multi-agent systems, data collection &amp; analysis, BERTopic&nbsp;· NLP, LangChain.",
      "<b>Tools</b> — React / Next.js, .NET, React Native, PostgreSQL / MongoDB, Docker, AWS.",
    ],
    tags: ["LLM evaluation", "Multi-agent", "React / Next.js", ".NET", "Docker / AWS"],
    edit: { bullet: 1, from: "multi-agent systems", plain: "systems of cooperating agents", dense: "multi-agent architectures" },
  },
  {
    id: "contact", zone: "contact", idx: "05.1", kind: "Contact",
    span: [2024.58, 2026.99],
    when: "Santa Cruz, California", title: "Say hello", open: true,
    x: 1300, y: 1560, w: 460, tier: 2,
    lat: 68, lon: -168,
    meta: [EMAIL],
    body: [
      "Code on GitHub, the rest on LinkedIn, and the one-page version in the resume.",
    ],
    tags: ["GitHub · bercev", "LinkedIn · berat-ercevik"],
    edit: { bullet: 0, from: "the one-page version in the resume", plain: "the one-page resume", dense: "the single-page resume summary" },
    link: { label: "Send a message", href: EMAIL_HREF },
  },
];

/* MASS IS INK, PRINTED (swarm waves 87 + 110): one mass
   definition for the whole page. CITY_MASS bends flicks, tunes
   pluck pitch, dwells the courier and lags skylines; ink weight
   = 400 + 400*mass: 400/800 are the loaded Bricolage endpoints
   (layout.tsx), mass normalised to max 1, so @GrokSet lands
   exactly on the blackest loaded weight, Say hello lightest at
   525, Orchestrade anchored at 700. Pill, ghost, panel h2,
   compare h2s, Index h3 and footer chips (wave 115) all print
   the same --ink-w, so the
   pill->ghost->panel morph never re-inks mid-flight or on
   landing (wave 87 gave pill/ghost the var; panel/Index stayed
   flat 800, a mean +181 jump on arrival). */
export const CITY_MASS: Record<string, number> = (() => {
  const raw = NODES.map((n) =>
    (n.tier === 1 ? 3 : 1) + 0.5 * n.tags.length + 0.5 * n.body.length +
    0.25 * (n.authors ? n.authors.split(",").length : 0));
  const max = Math.max(...raw);
  return Object.fromEntries(NODES.map((n, i) => [n.id, raw[i] / max]));
})();
export const inkW = (id: string) => Math.round(400 + 400 * CITY_MASS[id]);

/* MASS PRINTS ON THE COVER AND COLOPHON (swarm wave 132): inkW
   printed on pill/ghost/panel/compare/Index h3/footer chips, but
   the colophon dots were binary (plate 4.6/10, rest 3.7/7, back
   2.4 flat) — 19/26 front mass pairs tied, SkillOptimizer
   (0.9688) the identical dot as Say hello (0.3125), NOW
   Orchestrade indistinguishable from Retention on the back.
   Dot AREA now proportional to mass (sqrt-mass is the hero disc
   law), anchored at today's plate radius so @GrokSet is
   byte-identical and nothing grows past it; skillopt 4.53 is
   the one declared grower. Lanes/finale titles take --ink-w
   in Experimental (cover contents were the last flat titles,
   mean |delta| 176, contact the only over-inked). */
export const COLOPHON_R_MAX = 4.6;
export const colophonR = (id: string) =>
  COLOPHON_R_MAX * Math.sqrt(CITY_MASS[id]);
export const colophonHaloR = (id: string) =>
  colophonR(id) * (10 / COLOPHON_R_MAX);

/* THE PRESENT EXPIRES (swarm wave 94, 2026-12-26): the authored
   present 2026.99 was the whole calendar — from 2027-01-01 the NOW
   badge would claim a role that ended Dec 2026, and naively bumping
   the ceiling would ruin papers/Toolbox/mailbox identically (life
   0.799 by Apr 2027, 0.62 by Jul) because sentinel ends conflated
   "ended Dec 2026" (education/orchestrade/tutor) with "never ends"
   (open: skillopt/grokset/skills/contact). Pure helpers, no clock
   read here: callers pass the visitor's date inside effects only,
   so SSR/first paint stay the authored present byte-identical and
   tests never mock Date. Wrong/backwards clocks floor at the
   authored present — the world never rewinds below the record.
   nowLive gates on the end of the ending year (span granularity is
   months): present <= span[1] would kill NOW ~Dec 29 while the
   role still runs. */
export const AUTHORED_PRESENT = 2026.99;
export const clockYearOf = (d: Date) => {
  const y = d.getFullYear();
  const start = new Date(y, 0, 1).getTime();
  const next = new Date(y + 1, 0, 1).getTime();
  return y + (d.getTime() - start) / (next - start);
};
export const presentOf = (clockYear: number) =>
  Math.max(AUTHORED_PRESENT, clockYear);
export const spanOf = (n: MapNode, present: number): [number, number] =>
  n.open ? [n.span[0], Math.max(n.span[1], present)] : n.span;
export const nowLive = (n: MapNode, present: number) =>
  !!n.now && present < Math.floor(n.span[1]) + 1;

/* HAPAX (swarm wave 35, 2026-12-23): 48 tags across the 14
   entries, and almost every term occurs once — identical pill
   chips implied a shared taxonomy/filter system that does not
   exist. The register now encodes the corpus truth in type:
   frequency derived from NODES at module level (never hardcoded
   names/counts), hapax terms small and muted, the few repeated
   terms stepping up in size/weight/brightness. Normalisation is
   case-insensitive as a guard, but one term prints one
   spelling (wave 130: the lone capital-E variant unified to
   the majority spelling; exact types === ci types, check
   #289) — counting apart would invent a distinction the
   content does not make. Contact/skills tags count toward the corpus
   even where a surface suppresses them — frequency is a property
   of the whole record, not of one rendering. One definition,
   shared by the panel (.ptags) and the Index (.idx-tags). */
export const HAPAX_BASE = 11.5; /* hapax size, px */
export const HAPAX_STEP = 0.18; /* ink-area growth per extra occurrence */

const TAG_FREQ = new Map<string, number>();
for (const n of NODES)
  for (const t of n.tags) {
    const k = t.trim().toLowerCase();
    TAG_FREQ.set(k, (TAG_FREQ.get(k) ?? 0) + 1);
  }

export function tagRegister(tag: string): { count: number; fontSize: number } {
  const count = TAG_FREQ.get(tag.trim().toLowerCase()) ?? 1;
  /* HAPAX AREA IS LINEAR (wave 125): size is the quantitative
     channel and readers judge type magnitude by area, so area —
     not point size — steps by HAPAX_STEP. Linear point size
     printed Python (x4) at 9.49x a hapax term's ink (+137%
     excess) and 17.71px, larger than the 16.5px Index prose it
     annotates; sqrt keeps excess exactly 0.18*(count-1) and
     Python at 14.27px. Weight/colour stay categorical rank. */
  return { count, fontSize: HAPAX_BASE * Math.sqrt(1 + HAPAX_STEP * (count - 1)) };
}

/* Colour/weight steps live in CSS (.tag-x2/x3/x4); size is the
   derived value above so the scale has exactly one source. */
export function tagClass(count: number): string {
  return `tag tag-x${Math.min(count, 4)}${count > 1 ? " tag-rep" : ""}`;
}

/* Meaningful cross-links, drawn over the centre spokes. */
export const LINKS: [string, string][] = [
  ["algoverse", "grokset"],
  ["ucsc-research", "skillopt"],
  ["education", "tutor"],
];

export const SKILLS: { head: string; items: string[] }[] = [
  { head: "Languages", items: ["Python", "C#", "TypeScript", "C / C++", "Java", "SQL"] },
  {
    head: "AI / Research",
    items: ["LLM evaluation & benchmarking", "Multi-agent systems", "Data collection & analysis", "BERTopic · NLP", "LangChain"],
  },
  { head: "Tools", items: ["React / Next.js", ".NET", "React Native", "PostgreSQL / MongoDB", "Docker", "AWS"] },
];


/* ONE token matcher (waves 50-52): quote rings and the
   answering turn share this content-token definition.
   (Wave 76 deleted the coverage-order contents that also
   read it — the lanes plate is the cover's one table now;
   ENTRY_TOKENS stays for quoteMatches.) */
export const stripHtml = (h: string) => h
  .replace(/<[^>]+>/g, "")
  .replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").trim();

/* CASE IS CONTENT (wave 130): kicker uppercase is a register,
   but arXiv/iOS carry their casing as the name and printed
   ARXIV/IOS in Index+panel while compare/cover/BibTeX printed
   them correctly. Tokens with a lowercase start and a later
   capital keep their case inside the uppercase kicker; audit
   of the 37 kicker fields: exactly arXiv + iOS, both in when;
   titlecase (Sep, Paper) still uppercases. */
export const caseKeepParts = (s: string) =>
  s.split(/([A-Za-z]+)/).filter(Boolean).map((text) => ({
    text, keep: /^[a-z]+[A-Z]/.test(text),
  }));

/* PRINTED CITY (swarm wave 81): the globe's wave-49 content
   heights lived only in MapPage while the Index skyline was
   coordinate-seed noise — the same city printed two ways, one
   honest, one fiction. The content scale now has ONE definition
   here: each item of an entry (body bullets, then tags, then
   authors) has a stripped length, a height factor on the sqrt
   curve, and a printed tower height 14-40 absolute — never
   renormalised per entry, so a sparse entry really is a low
   town and a paper really is a skyline. MapPage's CITIES and
   the Index Skyline both read this; seed survives only for
   windows/trees (tone is genre since wave 137). */
export const CONTENT_H_MIN = 0.64;
export const CONTENT_H_MAX = 1.14;
export const CONTENT_LEN_CAP = 240;
export const contentItemsOf = (n: MapNode): number[] =>
  [...n.body, ...n.tags, ...(n.authors ? n.authors.split(",") : [])]
    .map((t) => stripHtml(t).length);
export const contentHOf = (len: number): number =>
  CONTENT_H_MIN + (CONTENT_H_MAX - CONTENT_H_MIN) *
    Math.sqrt(Math.min(len, CONTENT_LEN_CAP) / CONTENT_LEN_CAP);
export const printedSkyline = (n: MapNode): number[] =>
  contentItemsOf(n).map((len) =>
    14 + 26 * (contentHOf(len) - CONTENT_H_MIN) /
      (CONTENT_H_MAX - CONTENT_H_MIN));
/* PRINTED TOWERS KEEP THEIR RING (wave 137): hero cities zone
   items by genre in rings (body/tags/authors); the printed
   flattening kept that order but diced the tone — the last
   seeded fiction in the printed city (body/tag/author each
   wore all three shades, 38/61 same-genre adjacencies differed).
   Tone is genre now: body mid, tags darkest (labels recede),
   authors lightest (people catch the light — the ordering every
   palette already agrees on). Districts are one genre: t0. */
export const printedToneOf = (n: MapNode, i: number): number =>
  i < n.body.length ? 0
  : i < n.body.length + n.tags.length ? 1 : 2;
/* PRINTED WINDOWS KEEP THE CALENDAR (swarm wave 135): heights
   went honest in wave 81 but the printed windows obeyed
   neither hero law — voice was (r+c+i)%4 (7 of 56 lit azure,
   12.5%, against the hero's 50/50 human/model; 8 of 14
   entries had no azure window at all) and lit fraction was
   calendar-blind (departed 22/45 lit vs live 34/65; GenPlay,
   ended 2026.67, burned 83% lit while live Tutor sat at
   20%). Voice is parity now (27/56 azure, 48.2%, a superset
   — 20 recolor, none reverse; districts keep %4, no
   conversation claim there) and brightness carries popLife's
   ruin branch at the authored present: human factor is life
   itself (occH proportional to life), model factor is
   0.35+0.65*life (occM's exact form) — full ruin 0.62 /
   0.753, GenPlay 0.732/0.826, seven live/open/finale
   entries exactly 1. Zero new constants: 0.62 is POP_RUIN,
   asserted equal in the regression check. Print is the
   record, so the factors are authored-present static while
   the hero ages. */
export const PRINTED_RUIN = 0.62;
export const printedWinOf = (n: MapNode, year = AUTHORED_PRESENT) => {
  const u = n.open || LANE_EXCLUDED.has(n.id) ? 0
    : Math.min(1, Math.max(0, (year - n.span[1]) / 0.5));
  const t = u * u * (3 - 2 * u);
  const life = 1 - (1 - PRINTED_RUIN) * t;
  return { h: life, m: 0.35 + 0.65 * life };
};
/* SAME SCALE EVERY CITY (swarm wave 114): heights went absolute
   in wave 81 but the Index slot still renormalised width —
   min(34, 236/n) made a sparse entry's tower 31 wide against a
   paper's 13.86 (2.24x fatter), so education (6 items) inked
   more than @GrokSet (14) and every 6-item entry inked within
   +-7% of the papers: height told the truth, width renormalised
   it away. One slot for every city, derived from the largest
   entry so a future longer entry rescales all cities together
   and the scale stays common by construction. Papers evaluate
   to today's slot exactly (236/14) — byte-identical; sparse
   entries become the small towns their content says they are. */
export const PRINTED_MAX_ITEMS =
  Math.max(...NODES.map((n) => contentItemsOf(n).length));
export const PRINTED_SLOT = 236 / PRINTED_MAX_ITEMS;

/* THE STEP-BACK TAXES THE TALLEST TOWERS (swarm wave 131):
   height/slot/shadow/districts went honest (waves 81/114/122/
   126) but the silhouette still renormalised: towers h>=32
   step back (tier 0.4h at 0.66w in Experimental.tsx), inking
   0.864*w*h, while shorter towers ink the full w*h — crossing
   the step deleted 13.6% of a tower's ink as its content grew
   (62 taller-but-less-ink pairs; Algoverse sum-h 134.0 inked
   more than GenPlay 143.2). Short towers now pay the same
   tax: width scales by the derived tier area factor, centred
   in the slot, so ink is 0.864*w*h for every tower and entry
   ink is proportional to sum-h. Tiered towers (16 entry +
   Python district) are byte-identical (full width, 1.5
   offset); nothing grows — total skyline ink falls. Roof
   slabs excluded from the area claim (declared, <=~12u2). */
export const PRINTED_TIER_MIN = 32;
export const PRINTED_TIER_AREA_K = 1 - 0.4 * (1 - 0.66);
export const printedTowerW = (h: number) =>
  (PRINTED_SLOT - 3) * (h >= PRINTED_TIER_MIN ? 1 : PRINTED_TIER_AREA_K);

/* READING IS A REPLY (swarm wave 131): ANNEAL (wave 60) read
   every entry as the same 10s while panel bodies span 14
   (contact) to 52 (grokset/education) words, 3.7x — contact
   fully relaxed at 2.6x its reading time, grokset crystal
   at 69% read, and the reply wave fired on arrival, never
   on reading. Full-read time now derives from body word
   count anchored at the derived median (36 words = today's
   10000ms; vitae/ucsc-research +-2.8%, no entry sits exactly
   on the median, declared). Meta/tags/authors are labels, not
   reading matter — body only. */
export const READ_WORDS: Record<string, number> = Object.fromEntries(
  NODES.map((n) => [n.id,
    n.body.map(stripHtml).join(" ").split(/\s+/).filter(Boolean).length]));
export const READ_REF_WORDS = (() => {
  const s = Object.values(READ_WORDS).sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
})();
export const readMsOf = (id: string) =>
  10000 * (READ_WORDS[id] ?? READ_REF_WORDS) / READ_REF_WORDS;

/* RESULT ROW (swarm wave 85; ungated wave 86): meta[1]
   sometimes carries a measured result ("~70% fewer merge
   conflicts", "10K+ messages indexed", @GrokSet's "1.09M
   tweets · 182K conversations") that rendered only in the
   compare view — the static Index never printed the outcome,
   and the panel never said the job. Derived, not listed:
   nodes whose meta[1] numeric core (sign/%/~/+ stripped) is
   absent from body+tags+when, i.e. the number exists nowhere
   else in the entry. No zone gate: the derivation itself
   excludes SkillOptimizer (6.85 in body), education (4.0),
   work results repeated in body, and retention (no numeric
   core; "" is present in any haystack). Exactly
   {grokset, vitae, discord} today; a future result joins by
   writing one into meta[1]. */
export const RESULT_META: Set<string> = new Set(
  NODES
    .filter((n) => {
      const core = (stripHtml(n.meta[1] ?? "")
        .match(/[~+\-]?\d[\d.,]*[KMB]?%?/)?.[0] ?? "")
        .replace(/[~%+\-]/g, "");
      const hay = stripHtml(
        [...n.body, ...n.tags, n.when].join(" "));
      return !hay.includes(core);
    })
    .map((n) => n.id),
);
export interface QuoteHit { token: string; n: number }
export const QUOTE_MIN_LEN = 4;
export const QUOTE_STOP = new Set(
  ("the and for with from that this into over under across through " +
   "without within between using used uses are was were has have " +
   "had not but all each per via its their they them then than " +
   "more most other also when where which while about after " +
   "before during built").split(" "));
export const contentTokens = (text: string) => new Set(
  (text.toLowerCase().match(/[a-z][a-z0-9+#.-]*/g) ?? [])
    .map((t) => t.replace(/[.-]+$/, ""))
    .filter((t) => t.length >= QUOTE_MIN_LEN && !QUOTE_STOP.has(t)));
export const ENTRY_TOKENS = new Map(NODES.map((n) => [n.id,
  contentTokens([n.title, ...n.meta, ...n.body, ...n.tags]
    .map(stripHtml).join(" "))]));
export function quoteMatches(text: string, sourceId: string): Map<string, QuoteHit> {
  const q = contentTokens(text);
  const out = new Map<string, QuoteHit>();
  if (!q.size) return out;
  for (const n of NODES) {
    if (n.id === sourceId) continue;
    const et = ENTRY_TOKENS.get(n.id)!;
    let token = "", shared = 0;
    for (const t of q) if (et.has(t)) { shared += 1; if (!token) token = t; }
    if (shared) out.set(n.id, { token, n: shared });
  }
  return out;
}

/* CONDITION ON A PREFIX (swarm wave 63, 2026-12-25): typing
   letters on the hero conditions the planet on a prefix, as a
   model conditions on a prompt — matched prefix letters fill
   inside the existing pills, non-matches dim, Enter completes
   to the front-most match, Backspace repairs by deletion, a
   keystroke that would empty the set is refused. The matcher
   is a true prefix, never substring ("rok" conditions on
   nothing), case-insensitive, leading @ optional on both
   sides. Audit over the real 14 titles: every title unique
   within <= 3 chars (max "uc " vs "ucs"); five first-letter
   pairs (a/g/s/t/u) — the g-pair @GrokSet/GenPlay AI is
   near-antipodal (coherence 0.135), so far-side matches render
   as limb beads or the candidate set would lie. Empty prefix
   matches all 14: the calm hero is the unconditioned state. */
export const prefixNorm = (s: string) =>
  s.toLowerCase().replace(/^@/, "");
export function prefixMatches(prefix: string): string[] {
  const p = prefixNorm(prefix);
  if (!p) return NODES.map((n) => n.id);
  return NODES
    .filter((n) => prefixNorm(n.title).startsWith(p))
    .map((n) => n.id);
}
/* chars of the printed title the prefix has filled — the @
   fills with the first letter whether it was typed or not */
export function prefixFillLen(title: string, prefix: string): number {
  const p = prefixNorm(prefix);
  if (!p || !prefixNorm(title).startsWith(p)) return 0;
  return p.length + (title.startsWith("@") ? 1 : 0);
}
/* THE REPLIES DIE OUT (swarm wave 61, 2026-12-24): @GrokSet's own
   finding — posts from Grok received 37.5% fewer replies than
   comparable human posts — as propagation physics. Opening a city
   sends a reply wave over the derived similarity graph (entries
   sharing >= REPLY_MIN_SHARED content tokens, plus the LINKS
   cross-links; Toolbox/Contact excluded — a skills list sharing
   vocabulary with everything would be a hub that flattens the
   decay, and Say hello is not a thread). Amplitude falls by
   REPLY_DECAY per hop: 0.625 / 0.391 / 0.244 at hops 1-3, capped
   there (hop 4 = 0.153 risks invisibility at 390px — cap, never
   inflate the coefficient; the number is his finding, not a
   tuning knob). Audit: 12 cities, 17 edges, one component;
   threshold 3 fragments it 6+3+1+1+1. */
export const REPLY_DECAY = 1 - ENGAGEMENT_FIG.replies / 100; /* wave 136: one datum, one definition; 0.625 exact */
export const REPLY_MIN_SHARED = 2;
export const REPLY_MAX_HOP = 3;
export const REPLY_EXCLUDED = new Set(["skills", "contact"]);
/* TRANSFER (swarm wave 82, 2026-12-25): prediction was Markov
   order-1 — where you go next depended only on where you are.
   Tokens grounded in the A->B transition (present in both)
   carry into B's prediction, decayed once by REPLY_DECAY:
   bonus = TRANSFER_STEP * REPLY_DECAY * |A n B n C| per
   grounded token. TRANSFER_STEP 0.22 = 2x the 0.11 prior step
   (two-witness evidence). Keep-A form: A stays in B's pool
   with bonus 0 (no back-boost — "go back" is not a prediction);
   excl-A collapsed sparse cities to 1 chip. Audit: 12/132
   rank-1 flips, 24/132 top-3 changes, min chips unchanged.
   Skills/contact fenced (hub/finale); prev null = rest frame. */
export const TRANSFER_STEP = 0.22;
export function transferBonus(
  prev: string | null, curr: string, cand: string,
): number {
  if (!prev || cand === prev) return 0;
  if (REPLY_EXCLUDED.has(prev) || REPLY_EXCLUDED.has(curr) ||
      REPLY_EXCLUDED.has(cand)) return 0;
  const a = ENTRY_TOKENS.get(prev), b = ENTRY_TOKENS.get(curr),
    c = ENTRY_TOKENS.get(cand);
  if (!a || !b || !c) return 0;
  let grounded = 0;
  for (const t of a) if (b.has(t) && c.has(t)) grounded += 1;
  return TRANSFER_STEP * REPLY_DECAY * grounded;
}
export const REPLY_GRAPH = new Map<string, string[]>();
{
  const ids = NODES.map((n) => n.id).filter((id) => !REPLY_EXCLUDED.has(id));
  for (const id of ids) REPLY_GRAPH.set(id, []);
  for (let i = 0; i < ids.length; i++)
    for (let j = i + 1; j < ids.length; j++) {
      const a = ENTRY_TOKENS.get(ids[i])!, b = ENTRY_TOKENS.get(ids[j])!;
      let shared = 0;
      for (const t of a) if (b.has(t)) shared += 1;
      const linked = LINKS.some(([x, y]) =>
        (x === ids[i] && y === ids[j]) || (x === ids[j] && y === ids[i]));
      if (shared >= REPLY_MIN_SHARED || linked) {
        REPLY_GRAPH.get(ids[i])!.push(ids[j]);
        REPLY_GRAPH.get(ids[j])!.push(ids[i]);
      }
    }
}
export interface ReplyHit { hop: number; amp: number }
export function replyWave(sourceId: string): Map<string, ReplyHit> {
  const out = new Map<string, ReplyHit>();
  if (!REPLY_GRAPH.has(sourceId)) return out;
  const seen = new Set([sourceId]);
  let frontier = [sourceId];
  for (let hop = 1; hop <= REPLY_MAX_HOP && frontier.length; hop++) {
    const next: string[] = [];
    for (const id of frontier)
      for (const nb of REPLY_GRAPH.get(id)!)
        if (!seen.has(nb)) {
          seen.add(nb);
          next.push(nb);
          out.set(nb, { hop, amp: REPLY_DECAY ** hop });
        }
    frontier = next;
  }
  return out;
}

/* ARCS ARE EVIDENCE, NOT ADJACENCY (swarm wave 64, 2026-12-25):
   the planet's permanent arc geography used to be zone-sequential
   hairlines — invented adjacency. Two of the nine joined entries
   sharing zero content tokens (tutor-trustd, retention-discord),
   three more shared only 2, while real evidence routes went
   undrawn. The arcs are now the derived similarity graph at
   >= ARC_MIN_SHARED shared ENTRY_TOKENS among the 12 real entries
   (skills/contact excluded as in REPLY_GRAPH — Toolbox shares
   vocabulary with everything and would hub). Audit with the exact
   matcher: >=1: 31/66 pairs, >=2: 17 (the reply graph), >=3:
   exactly 8 — grokset-algoverse 8, education-tutor 8,
   orchestrade-genplay 6, skillopt-ucsc-research 5,
   skillopt-grokset 4, ucsc-research-algoverse 4,
   education-algoverse 3, orchestrade-vitae 3. All three LINKS
   cross-links independently pass the gate (8/5/8), so the paired
   conversation strands are evidence too, not editorial picks.
   Degree max 3 (algoverse); trustd/retention/discord get no arc —
   honest islands, a bridge to nothing-shared would be the fiction.
   Arc weight = shared vocabulary: attention made geographic. */
export const ARC_MIN_SHARED = 3;
export const EVIDENCE_ARCS: { a: string; b: string; shared: number }[] = [];
{
  const ids = NODES.map((n) => n.id).filter((id) => !REPLY_EXCLUDED.has(id));
  for (let i = 0; i < ids.length; i++)
    for (let j = i + 1; j < ids.length; j++) {
      const a = ENTRY_TOKENS.get(ids[i])!, b = ENTRY_TOKENS.get(ids[j])!;
      let shared = 0;
      for (const t of a) if (b.has(t)) shared += 1;
      if (shared >= ARC_MIN_SHARED)
        EVIDENCE_ARCS.push({ a: ids[i], b: ids[j], shared });
    }
  EVIDENCE_ARCS.sort((x, y) => y.shared - x.shared ||
    x.a.localeCompare(y.a) || x.b.localeCompare(y.b));
}

/* SEE ALSO (swarm wave 88): the globe draws 8 evidence arcs;
   the Index — the print/no-JS record — named none of them.
   Departures print the temporal next turn; nothing printed
   the topical neighbours, and the strand braid's double-ring
   (the LINKS subset, all three pairs passing the arc gate)
   had no printed referent. SEE_ALSO is the full arc set
   printed: neighbours ordered shared-desc then idx, no
   shared-count numerals (order carries it; an unexplained
   number is noise). Degrees: algoverse 3; skillopt/grokset/
   education/orchestrade/ucsc-research 2; tutor/genplay/
   vitae 1; trustd/retention/discord 0 — honest islands,
   absent from the map, no line rendered. */
export const SEE_ALSO: Map<string, string[]> = (() => {
  const idxOf = new Map(NODES.map((n) => [n.id, n.idx]));
  const acc = new Map<string, { id: string; shared: number }[]>();
  for (const arc of EVIDENCE_ARCS) {
    for (const [from, to] of [[arc.a, arc.b], [arc.b, arc.a]] as const) {
      const list = acc.get(from) ?? [];
      list.push({ id: to, shared: arc.shared });
      acc.set(from, list);
    }
  }
  return new Map([...acc].map(([id, list]) => [id, list
    .sort((x, y) => y.shared - x.shared ||
      idxOf.get(x.id)!.localeCompare(idxOf.get(y.id)!))
    .map((x) => x.id)]));
})();

/* EVIDENCE IS INK (wave 108): SEE_ALSO keeps only neighbour
   order — the shared counts that ordered it were discarded, so
   a shared-8 neighbour printed in the same ink as a shared-3.
   SHARED_OF restores the count per directed pair (16 entries
   from the 8 arcs); evidenceT normalises it onto [0,1] across
   the arc gate (ARC_MIN_SHARED..max) for the Index see-also
   ink/weight ramp. No numerals printed — the ink carries it. */
export const EVIDENCE_MAX_SHARED =
  Math.max(...EVIDENCE_ARCS.map((a) => a.shared));
export const SHARED_OF = new Map(EVIDENCE_ARCS.flatMap(
  ({ a, b, shared }) =>
    [[`${a}|${b}`, shared], [`${b}|${a}`, shared]] as const));
export const evidenceT = (shared: number) =>
  (shared - ARC_MIN_SHARED) / (EVIDENCE_MAX_SHARED - ARC_MIN_SHARED);

/* LATENCY IS COPRESENCE (wave 91): in @GrokSet's mediated
   multi-party conversations a turn between parties never in
   the room together arrives later. Co-presence already dims
   and beads the strand (wave 80); pulse speed was still a die
   roll. Endpoints are the old random range verbatim — the
   only change is the die becomes the data. The predict pulse
   is fenced: a prediction is not a reply. */
export const PULSE_V_MIN = 0.006;
export const PULSE_V_SPAN = 0.004;
export const pulseSpeedOf = (copres: number) =>
  PULSE_V_MIN + PULSE_V_SPAN * copres;

/* TRAFFIC FOLLOWS THE EVIDENCE (swarm wave 141): every other
   arc channel is data — stroke, dir skew, copresence dim,
   pulse speed above — but which arc carried an ambient pulse
   was a uniform die: shared-3 arcs overweighted 1.708x vs
   their evidence share, shared-8 underweighted to 0.641x
   (census {8,8,6,5,4,4,3,3}, sum 41). Ambient route choice
   now samples proportional to shared; speed is untouched
   (the wave-121 kill was shared-in-speed, conflating the
   copresence latency channel — frequency is traffic volume,
   a channel nothing else occupies). Total derived, never
   spelled. */
export const AMBIENT_TOTAL =
  EVIDENCE_ARCS.reduce((sum, a) => sum + a.shared, 0);
export const ambientArcIndex = (r: number) => {
  let x = r * AMBIENT_TOTAL;
  for (let i = 0; i < EVIDENCE_ARCS.length; i++) {
    x -= EVIDENCE_ARCS[i].shared;
    if (x < 0) return i;
  }
  return EVIDENCE_ARCS.length - 1;
};

/* THIRD VOICE (swarm wave 77, 2026-12-25): multi-party
   conversation is @GrokSet's thesis; PIN-THEN-COMPARE was
   still strictly dyadic. While a compare is live the panel
   footer shows one mediator instead of compare candidates:
   the real entry sharing tokens with BOTH sides, scored
   min(sharedA, sharedB) desc, tie sum-desc — min, never max,
   so a one-sided hub cannot enter a conversation it only
   half belongs to. Gate min >= 2: audit over the 66 real
   pairs gives 58 mediated at >=1, 32 at >=2, 6 at >=3;
   below-gate pairs keep the candidate footer untouched
   (orchestrade x vitae, the merge pair, is a closed dyad —
   best min 0, not rescued). Pool is the real 12 only:
   skills/contact in the pool wins 32/66 and flattens
   everything (REPLY_EXCLUDED precedent). Both sides must
   be real too — a mediator for a non-event is a claim the
   data doesn't make. Retention is mediated in 1/11 pairs:
   honest island, gate does not lower for it. */
export const MEDIATOR_MIN_SHARED = 2;
export function mediatorOf(a: string, b: string): string | null {
  if (REPLY_EXCLUDED.has(a) || REPLY_EXCLUDED.has(b)) return null;
  const ta = ENTRY_TOKENS.get(a), tb = ENTRY_TOKENS.get(b);
  if (!ta || !tb) return null;
  let best: string | null = null, bestMin = -1, bestSum = -1;
  for (const n of NODES) {
    if (n.id === a || n.id === b || REPLY_EXCLUDED.has(n.id)) continue;
    const t = ENTRY_TOKENS.get(n.id)!;
    let sharedA = 0, sharedB = 0;
    for (const tok of t) {
      if (ta.has(tok)) sharedA += 1;
      if (tb.has(tok)) sharedB += 1;
    }
    const min = Math.min(sharedA, sharedB);
    const sum = sharedA + sharedB;
    if (min > bestMin || (min === bestMin && sum > bestSum)) {
      best = n.id; bestMin = min; bestSum = sum;
    }
  }
  return bestMin >= MEDIATOR_MIN_SHARED ? best : null;
}

/* EIGHT LANES (swarm wave 62): the Index grouped by zone never
   showed that the record runs eight-deep. Greedy interval
   colouring of the 12 real spans (Toolbox + Say hello excluded —
   non-events with invented full spans; education laned, it is a
   degree, not wallpaper) yields exactly 8 lanes, and max
   concurrency is also 8 (Jan 2026), as interval-graph theory
   requires. Touching is not overlapping (discord ends 2024.75 =
   trustd starts), so lane-mates only ever claim "never
   overlapped" — no succession arrows, no merge glyphs. */
export const LANE_EXCLUDED = new Set(["skills", "contact"]);
/* THE KICKER KEEPS THE SPAN (swarm wave 149): the Index kicker
   (kind/when/role) printed flat 400 for every entry — a 2.32yr
   degree and a 0.17yr Discord bot claimed equal duration.
   Kicker weight now 400+300*span/max-closed-span (education
   700, tutor 625, discord 422); open/fenced entries keep the
   400 anchor (their spans run to the authored present, not an
   ending — contact's 2.41 would otherwise become the max).
   Mono advance is weight-invariant, so the phone kicker fit
   model cannot break. Two named inversions: education kicker
   700 > title inkW 600, tutor 625 > 550 — long quiet entries. */
export const KICKER_MAX_SPAN = Math.max(...NODES
  .filter((n) => !n.open && !LANE_EXCLUDED.has(n.id))
  .map((n) => n.span[1] - n.span[0]));
export const kickerW = (n: MapNode) =>
  n.open || LANE_EXCLUDED.has(n.id) ? 400
    : Math.round(400 + 300 * (n.span[1] - n.span[0]) / KICKER_MAX_SPAN);
export const LANE_DOMAIN: [number, number] = [2024.5, 2027.0];
export const LANES: string[][] = [];
export const LANE_OF = new Map<string, number>();
export const CONCURRENT = new Map<string, Set<string>>();
export let LANE_MAX_CONCURRENT = 0;
export let LANE_MAX_AT = LANE_DOMAIN[0];
{
  const laned = NODES.filter((n) => !LANE_EXCLUDED.has(n.id)).sort(
    (a, b) => a.span[0] - b.span[0] || a.idx.localeCompare(b.idx),
  );
  const byId = new Map(NODES.map((n) => [n.id, n]));
  for (const n of laned) {
    let lane = LANES.findIndex((ids) =>
      ids.every((id) => byId.get(id)!.span[1] <= n.span[0]),
    );
    if (lane < 0) { LANES.push([]); lane = LANES.length - 1; }
    LANES[lane].push(n.id);
    LANE_OF.set(n.id, lane);
  }
  for (const a of laned) {
    const set = new Set<string>([a.id]);
    for (const b of laned)
      if (a.id !== b.id && a.span[0] < b.span[1] && b.span[0] < a.span[1])
        set.add(b.id);
    CONCURRENT.set(a.id, set);
  }
  for (const n of laned) {
    const t = n.span[0];
    const c = laned.filter((m) => m.span[0] <= t && t < m.span[1]).length;
    if (c > LANE_MAX_CONCURRENT) { LANE_MAX_CONCURRENT = c; LANE_MAX_AT = t; }
  }
}

/* THE LINE DROPS WHERE THE RECORD IS DEEPEST (swarm wave 144,
   check #320): the lanes hover line dropped through each
   bracket's midpoint — nobody's fact. Across the 12 hovers it
   crossed 68 simultaneous entries of the 94 concurrent-lit;
   wave 127 graded the ink and left the line as its documented
   residual. Each entry's line now drops at the midpoint of its
   own deepest plateau (longest max-count stretch inside its
   span, half-open like CONCURRENT; tie: closest to span
   midpoint — today every max plateau is unique, so merge/tie
   is future-proofing, not load-bearing). Eight entries share
   the eight-deep Jan 2026 plateau, so the hand keeps returning
   to the same instant; trustd's whole span is its plateau and
   its line is unchanged. Derived, never tabled. */
export const LANE_DEEP_AT = new Map<string, number>();
{
  const laned = NODES.filter((n) => !LANE_EXCLUDED.has(n.id));
  const alive = (t: number) =>
    laned.filter((m) => m.span[0] <= t && t < m.span[1]).length;
  for (const n of laned) {
    const pts = [...new Set([n.span[0], n.span[1],
      ...laned.flatMap((m) => m.span)
        .filter((t) => n.span[0] < t && t < n.span[1])])]
      .sort((a, b) => a - b);
    const segs = pts.slice(0, -1).map((a, i) =>
      ({ a, b: pts[i + 1], c: alive((a + pts[i + 1]) / 2) }));
    const maxC = Math.max(...segs.map((sg) => sg.c));
    const plats: [number, number][] = [];
    for (const sg of segs) {
      if (sg.c !== maxC) continue;
      const last = plats[plats.length - 1];
      if (last && last[1] === sg.a) last[1] = sg.b;
      else plats.push([sg.a, sg.b]);
    }
    const spanMid = (n.span[0] + n.span[1]) / 2;
    const best = plats.sort((a, b) =>
      (b[1] - b[0]) - (a[1] - a[0]) ||
      Math.abs((a[0] + a[1]) / 2 - spanMid) -
        Math.abs((b[0] + b[1]) / 2 - spanMid))[0];
    LANE_DEEP_AT.set(n.id, (best[0] + best[1]) / 2);
  }
}

/* A MONTH IS NOT A DEGREE (swarm wave 127, check #283): lanes
   concurrency (wave 62) was binary — any overlap lit at full
   ink — over overlaps spanning 0.08-1.74yr (41 undirected
   pairs, 12 distinct lengths): hovering UC Santa Cruz lit
   Tutor (1.74yr shared) and AI Discord Chatbot (0.08yr, one
   month) identically, beside a midpoint now-line 5 of whose
   12 lit entries were not simultaneous at the line. AVENUES
   (wave 88) already grades overlap on the globe; the plate
   was the last binary overlap surface. Absolute shared years
   (symmetric, the relation), sqrt perceptual step, floor
   0.34 keeps a categorical gap above the .16 non-concurrent
   dim: 0.08yr prints .482, 1.74yr prints 1.000. Max derived,
   never hardcoded. */
export const OVERLAP_OF = new Map<string, number>();
export let OVERLAP_MAX_YEARS = 0;
{
  const laned = NODES.filter((n) => !LANE_EXCLUDED.has(n.id));
  for (const a of laned) for (const b of laned) {
    if (a.id === b.id) continue;
    const ov = Math.min(a.span[1], b.span[1]) -
      Math.max(a.span[0], b.span[0]);
    if (ov > 0) {
      OVERLAP_OF.set(`${a.id}|${b.id}`, ov);
      OVERLAP_MAX_YEARS = Math.max(OVERLAP_MAX_YEARS, ov);
    }
  }
}
export const LANE_LIT_FLOOR = 0.34;
export const laneOpacityOf = (ov: number) =>
  LANE_LIT_FLOOR + (1 - LANE_LIT_FLOOR) *
    Math.sqrt(ov / OVERLAP_MAX_YEARS);

/* JOIN ORDER (swarm wave 66): the Index printed five zone blocks,
   so wave 56's five document genres changed register only 4 times
   in 13 steps and each block read uniform — organization hiding
   the typography. The 12 real entries now print in the order they
   joined the thread (span start, idx tie-break): genre switches
   9 of 11 steps, Orchestrade (NOW) is the latest turn, and each
   entry carries its join depth — how many entries were already
   speaking when it arrived (strictly earlier start, still open;
   same-month joiners do not count each other). Depth runs 0
   (Discord, first voice) to 7 (Vitae). Toolbox + Say hello pin
   as finale: non-events with invented spans, the LANE_EXCLUDED
   precedent — no join claim. Zone survives as genre, globe nav,
   and idx citation; only the Index's zone sections die. */
export const JOIN_ORDER: string[] = NODES
  .filter((n) => !LANE_EXCLUDED.has(n.id))
  .sort((a, b) => a.span[0] - b.span[0] || a.idx.localeCompare(b.idx))
  .map((n) => n.id);
/* ARROWS READ THE THREAD (swarm wave 121): three orders coexisted
   for one record — the Index/lanes read JOIN_ORDER + finale, the
   panel arrow-walk + chip slide read idx order (11/14 displaced,
   9/13 steps backward in span-start, chip sign a coin flip), and
   hero pill Tab read raw array order. THREAD_ORDER is the one
   reading order: Index print, panel walk, chip slide, pill Tab.
   Finale derived from LANE_EXCLUDED, idx-sorted, never listed —
   non-events pin last, no join claim. */
export const THREAD_ORDER: string[] = [...JOIN_ORDER,
  ...NODES.filter((n) => LANE_EXCLUDED.has(n.id))
    .sort((a, b) => a.idx.localeCompare(b.idx)).map((n) => n.id)];
export const JOIN_DEPTH = new Map<string, number>(JOIN_ORDER.map((id) => {
  const n = NODES.find((m) => m.id === id)!;
  const real = NODES.filter((m) => !LANE_EXCLUDED.has(m.id));
  return [id, real.filter((m) =>
    m.id !== id && m.span[0] < n.span[0] && n.span[0] < m.span[1]).length];
}));

/* BRAID WIDTH IS JOIN DEPTH (swarm wave 112): the Index braid was
   one constant path (control amp 7, drawn width 10.5px) on all 14
   entries, so discord — first voice, depth 0, nobody else speaking
   — braided exactly as wide as vitae joining seven concurrent
   threads, and the finale (no join claim at all) wore the loudest
   width on the page. Depth printed nowhere in the Index since the
   deslop deleted its dots. amp(d) = 1.6 + 5.4*d/maxDepth (maxDepth
   derived = 7): drawn widths 2.40/3.56/4.71/8.19/9.34/10.50px for
   depths 0/1/2/5/6/7 — max is today's width, so the slice only
   narrows (calm fence); min keeps strands distinct (2.40px
   separation vs 2.7px combined stroke). Bimodal strata read as
   narrow early thread, wide crowded 2026, no numeral. Finale
   returns null: no depth claim, no braid claim — parallel strands
   in Experimental.tsx. Strong seams join equal/adjacent depths;
   big depth jumps sit on seam-0 dissolves (wave 104). */
export const BRAID_AMP_MIN = 1.6;
export const BRAID_AMP_MAX = 7;
export const JOIN_DEPTH_MAX = Math.max(...JOIN_DEPTH.values());
export const braidAmpOf = (id: string): number | null => {
  const d = JOIN_DEPTH.get(id);
  return d === undefined ? null
    : BRAID_AMP_MIN + (BRAID_AMP_MAX - BRAID_AMP_MIN) * d / JOIN_DEPTH_MAX;
};

/* TOOLBOX REVERSE INDEX (swarm wave 90): 17 skills cited nowhere
   they were used — the Toolbox listed tools, no surface said
   where each one actually worked. SKILL_REFS derives it: exact
   component match of skill vs entry TAGS only (both split on
   / & ·, trim, case-insensitive, whole-component equality),
   finale (skills/contact) excluded, refs in JOIN_ORDER so Python
   reads as a history. Exact-tag under-claims (multi-agent really
   is GenPlay's body) but never false-claims; empty rows are
   absence of a tag citation, not a claim of absence — no line,
   no placeholder, never hand-add a ref. Audit: 12/17 cite —
   Python Algoverse/UCSC Researcher/GenPlay AI/Orchestrade,
   C# Orchestrade, TypeScript Trustd, LLM evaluation &
   benchmarking @GrokSet/UCSC Researcher, BERTopic · NLP
   @GrokSet/Algoverse, LangChain AI Discord Chatbot,
   React / Next.js Trustd (React Native is not React), .NET
   Orchestrade, React Native Retention, PostgreSQL / MongoDB
   Trustd/Vitae, Docker GenPlay AI, AWS Trustd; 5 cite nothing —
   C / C++, Java, SQL, Multi-agent systems, Data collection &
   analysis. Refs print as entry titles (deslop: no numbering),
   the SEE ALSO precedent. */
export const SKILL_REFS: Map<string, string[]> = (() => {
  const comps = (s: string) => s.split(/[/&·]/).map((c) => c.trim().toLowerCase());
  const byId = new Map(NODES.map((n) => [n.id, n]));
  const out = new Map<string, string[]>();
  for (const group of SKILLS) for (const skill of group.items) {
    const want = new Set(comps(skill));
    const refs = JOIN_ORDER.filter((id) =>
      byId.get(id)!.tags.some((t) => comps(t).some((c) => want.has(c))));
    if (refs.length) out.set(skill, refs);
  }
  return out;
})();

/* DISTRICTS PRINT THEIR CITATIONS (wave 126): entry skylines
   went honest in waves 81/114/122 but the three Toolbox
   districts still ran the seeded fiction generator — 29 towers
   for 17 skills, AI/Research (5 skills, citation sum 5) tallest
   38.0/mean 28.7 over Tools (every skill cited, sum 7) mean
   26.5, directly above the honest citation rows. One tower per
   skill in list order on the printed-city 14-40 scale: floor
   14 = listed (existence), each citation +26/SKILL_MAX_REFS
   (max derived, Python 4 — never hardcoded), linear because
   counts are small integers and steps should read equal.
   Languages 40/20.5/20.5/14/14/14, AI 27/14/14/27/20.5,
   Tools 20.5x5+27; uncited stand at the floor — present, not
   inflated (wave 90 absence stance in elevation). */
export const SKILL_MAX_REFS = Math.max(
  ...SKILLS.flatMap((s) => s.items.map(
    (i) => SKILL_REFS.get(i)?.length ?? 0)));
export const skillSkyline = (items: string[]): number[] =>
  items.map((i) => 14 + 26 * (SKILL_REFS.get(i)?.length ?? 0)
    / SKILL_MAX_REFS);

/* SKILL ROWS PRINT THEIR CITATIONS (swarm wave 132): towers
   (wave 126) and ref anchors encode citation count, but the
   scanned row type was flat 600 — Java (cited nowhere) inked
   like Python (4 entries). Row weight 400 + 200*refs/max:
   Python anchor 600 byte-identical, refs 2/1/0 -> 500/450/400,
   nothing heavier, uncited present not inflated. */
export const skillRowW = (skill: string) =>
  400 + 200 * (SKILL_REFS.get(skill)?.length ?? 0) / SKILL_MAX_REFS;

/* DEPARTURES (swarm wave 73): join order printed arrivals but
   never departures — 7 of the 12 real entries have ended
   (span end before the 2026.99 present the papers/degree run
   to, MapPage's POP_T1) and the Index said nothing about what
   the thread did next. Each departed entry now names the next
   entry to join at or after its end (smallest span start >=
   end, idx tie-break as JOIN_ORDER): Discord -> Trustd the
   same month (2024.75), Trustd -> Course Assistant, Algoverse
   and Retention -> GenPlay AI, UCSC Researcher and Vitae ->
   Orchestrade (fan-in max 2), gaps 0-2 months. GenPlay ends
   last (2026.67, after Orchestrade already joined) — terminal,
   the last departure, mapped to null. "Next to join", never
   "successor": nothing here claims one role replaced another,
   only that the conversation kept going. No dates printed —
   span ends are exclusive fractional years and deriving a
   month would lie; the kicker already carries the dates.
   Skills/contact excluded, LANE_EXCLUDED precedent: not
   events, no departure claim. Still-running entries absent.
   LAST DEPARTURE (swarm wave 98): the hardcoded authored
   present was the last consumer still reading 2026.99 as the
   calendar (wave 94 fixed NOW/popLife) — from 2027-01-01
   education/orchestrade/tutor (span end 2026.99, none open)
   become terminals too, GenPlay's superlative turns false,
   and the three real Dec-2026 endings print nothing because
   the old filter never admits them. departuresOf(present)
   is pure (no clock read; the island passes the visitor's
   present inside an effect, NowChip pattern) and fences
   open entries explicitly — the papers survived before only
   because their sentinel end equalled the authored present.
   DEPARTURES stays the authored snapshot, so SSR/no-JS/print
   are byte-identical today. The superlative prints only
   while exactly one terminal exists; suppression, no new
   copy — with >=2 terminals the terminal lines go quiet. */
export const departuresOf = (present: number) =>
  new Map<string, string | null>(
    NODES
      .filter((n) => !LANE_EXCLUDED.has(n.id) && !n.open &&
        n.span[1] < present)
      .map((n) => {
        const next = NODES
          .filter((m) => !LANE_EXCLUDED.has(m.id) && m.id !== n.id &&
            m.span[0] >= n.span[1])
          .sort((a, b) => a.span[0] - b.span[0] ||
            a.idx.localeCompare(b.idx))[0];
        return [n.id, next ? next.id : null];
      }),
  );
export const DEPARTURES = departuresOf(AUTHORED_PRESENT);

/* THE HANDOVER WAITS ITS GAP (wave 150): departure arrow printed
   flat 400 whether the next role joined the same month or after
   a two-month silence. Arrow ink ramps 700 (no wait) to the 400
   anchor at the longest authored gap; denominator derived. */
export const HANDOVER_MAX_GAP = Math.max(
  ...[...DEPARTURES].filter(([, next]) => next !== null).map(([id, next]) =>
    NODES.find((n) => n.id === next)!.span[0] -
    NODES.find((n) => n.id === id)!.span[1]),
);
export const handoverW = (gapYears: number) =>
  Math.round(400 + 300 * (1 - gapYears / HANDOVER_MAX_GAP));

/* NON-SEQUITUR SEAMS (swarm wave 78): the Index braid claims one
   continuous conversation, but consecutive join-order turns often
   share no vocabulary at all. Audit with the one matcher over the
   11 consecutive JOIN_ORDER pairs: 6 share 0 content tokens
   (education->trustd, trustd->tutor, tutor->grokset,
   retention->skillopt, ucsc-research->vitae, vitae->genplay), 2
   share exactly 1 (discord->education "assistant",
   algoverse->retention "study"), 3 are strong at >= ARC_MIN_SHARED
   (grokset->algoverse 8, skillopt->ucsc-research 5,
   genplay->orchestrade 6) — cleanly trimodal, nothing in 2-4.
   SEAM_SHARED keys each seam by the earlier entry; the Index typesets
   it in the border/gap (dashed + topic-break air at 0, faded thread
   at 1, double rule butt-joined when strong) instead of claiming a
   continuity the data doesn't have. Finale fence: orchestrade->
   skills and skills->contact get no seam — non-events with invented
   spans, the LANE_EXCLUDED precedent. */
export const SEAM_STRONG_MIN = ARC_MIN_SHARED;
export const SEAM_SHARED = new Map<string, number>(
  JOIN_ORDER.slice(0, -1).map((id, i) => {
    const a = ENTRY_TOKENS.get(id)!;
    const b = ENTRY_TOKENS.get(JOIN_ORDER[i + 1])!;
    let shared = 0;
    for (const t of a) if (b.has(t)) shared += 1;
    return [id, shared];
  }),
);

/* OVERLAP BRACKETS (swarm wave 79): the Index is a transcript
   (join order, departures, seams) but never printed the
   transcript's own notation for overlap. Conversation analysis
   marks overlapping speech with brackets; this record overlaps
   constantly (eight-deep Jan 2026) yet each entry, read in
   situ, showed no sign of where its span sits in the whole
   2024-2026 thread — the lanes plate shows all spans at once
   on the cover, nothing carried that scale down the page.
   Each entry now wears a margin bracket in its numeral
   column: hairline track the full entry height, dithered
   segment positioned by the entry's real span on the shared
   LANE_DOMAIN axis (top/height as percents of the track).
   Discord a tick at the top, Education nearly the full track,
   Orchestrade low. Finale fence: skills/contact get no
   bracket — invented spans, the LANE_EXCLUDED precedent —
   12 brackets, not 14. No copy, numbers or control; the
   kicker already carries the dates. */
export const SPAN_BRACKET = new Map<string, { top: number; height: number }>(
  NODES
    .filter((n) => !LANE_EXCLUDED.has(n.id))
    .map((n) => {
      const [t0, t1] = LANE_DOMAIN;
      return [n.id, {
        top: ((n.span[0] - t0) / (t1 - t0)) * 100,
        height: ((n.span[1] - n.span[0]) / (t1 - t0)) * 100,
      }];
    }),
);

/* THE LONG CITIES ARE WIDE (swarm wave 65): mass drives gravity/
   pluck/isostasy/islands/lag and height is content (wave 49), but
   the city PLAN was invented uniform — tier-only plaza radius and
   one tower-spread formula, so a 0.17yr chatbot and the 2.32yr
   degree occupied identical ground and 0.41yr Orchestrade (tier 1)
   got the largest plaza on the planet. Duration is the one real
   quantity geography never used, near-orthogonal to mass (r=0.09),
   so footprint now derives from it: planScale = clamp(sqrt(years /
   PLAN_REF_YEARS), PLAN_MIN, PLAN_MAX), one year = a standard city.
   Long commitments sprawl wide and low (education 1.52, tutor
   1.32); intense short ones stand dense (orchestrade 0.64, discord
   clamped 0.55) — ratio 2.76, only the pinned pair near 1.
   Skills/contact pin to exactly 1: invented full spans, the
   LANE_EXCLUDED precedent — no duration claim, no wide city.
   Plaza angular radius stays inside the mass island coast for
   all 14 (education 11.4deg < 13.6deg coast), so no plaza spills
   into ocean and no two plazas touch (nearest pair 26.3deg). */
export const PLAN_REF_YEARS = 1;
export const PLAN_MIN = 0.55;
export const PLAN_MAX = 1.6;
export const planScaleOf = (n: MapNode): number =>
  LANE_EXCLUDED.has(n.id)
    ? 1
    : Math.min(PLAN_MAX, Math.max(PLAN_MIN,
        Math.sqrt((n.span[1] - n.span[0]) / PLAN_REF_YEARS)));

/* FOUNDING BEARING (swarm wave 68): footprint is duration
   (wave 65) and height is content (wave 49), but every city plan
   still faced the same way — avenue cross aligned to local
   east/north everywhere, so the planet's street grids carried no
   information. Now the whole plan (towers, streets, lamps,
   trees) rotates by founding date: theta = (span[0] -
   BEARING_REF_YEAR) * BEARING_DEG_PER_YEAR, so same-era cities
   share an orientation like strata — the 2025.42 trio
   (@GrokSet/Algoverse/Retention) identical at -12deg, Discord
   -42, UCSC -39, Trustd -36, Tutor -18, SkillOpt/UCSC-Research
   0, Vitae +9, GenPlay +18, Orchestrade +30; 72deg spread.
   36deg/yr, not 48: the avenue cross has 90deg symmetry, so a
   faster rate aliases — at 48 the 2yr founding range wraps past
   90 and old cities read as new ones rotated the other way.
   Skills/contact pin to exactly 0: invented spans, the
   LANE_EXCLUDED precedent — no founding claim, no bearing.
   Returns radians for the ground-plane rotation. */
export const BEARING_REF_YEAR = 2025.75;
export const BEARING_DEG_PER_YEAR = 36;
export const bearingOf = (n: MapNode): number =>
  LANE_EXCLUDED.has(n.id)
    ? 0
    : ((n.span[0] - BEARING_REF_YEAR) * BEARING_DEG_PER_YEAR *
        Math.PI) / 180;

/* CONCURRENT AVENUES (swarm wave 88): every city's street plan
   was the same compass cross — a city lived alone (Discord,
   Aug-Sep 2024) and one lived eight-deep (UC Santa Cruz) had
   byte-identical streets. Concurrency, proven in the Index as
   EIGHT LANES (wave 62), had no geography; evidence arcs
   (wave 64) encode shared vocabulary, nothing shared time.
   Each real city now paves one avenue per city he was
   simultaneously living in, pointing across the planet at it
   (MapPage AVENUE_GEOM), length = overlap. A term-plus lived
   simultaneously paves a street; brief crossings
   (GenPlay x Orchestrade 0.09yr, Vitae x Algoverse 0.08) do
   not. Spans are month-quantised, so the effective floor
   today is 0.41yr and the next pair down is 0.33 — the 1/3
   gate sits in a real gap, not on a knife edge. 62 directed
   avenues: education 10, grokset/tutor 9, skillopt 7,
   ucsc-research/vitae 5, orchestrade/genplay/algoverse/
   retention 4, trustd 1, discord 0 — the first project
   stands alone, honestly. Skills/contact fenced out
   (LANE_EXCLUDED, invented spans): they keep the generic
   cross/lamps/dashed plan, bearing pinned 0, no claim. */
export const AVENUE_MIN_YEARS = 1 / 3;
export interface Avenue { to: string; overlap: number }
export const AVENUES: Record<string, Avenue[]> = (() => {
  const out: Record<string, Avenue[]> = {};
  const real = NODES.filter((n) => !LANE_EXCLUDED.has(n.id));
  for (const n of NODES) {
    out[n.id] = LANE_EXCLUDED.has(n.id) ? [] : real
      .filter((m) => m.id !== n.id)
      .map((m) => ({
        to: m.id,
        overlap: Math.min(n.span[1], m.span[1]) -
          Math.max(n.span[0], m.span[0]),
      }))
      .filter((a) => a.overlap >= AVENUE_MIN_YEARS)
      .sort((a, b) => b.overlap - a.overlap || a.to.localeCompare(b.to));
  }
  return out;
})();
export const AVENUE_MAX_OVERLAP = Math.max(
  ...Object.values(AVENUES).flat().map((a) => a.overlap));
/* Plaza units: 0.687 at the 0.41 floor, 0.884 at 1.24,
   0.97 = rim at the 1.74 max (education x tutor). */
export const avenueLen = (ov: number) =>
  0.42 + 0.55 * Math.sqrt(Math.min(ov, AVENUE_MAX_OVERLAP) /
    AVENUE_MAX_OVERLAP);

/* THE COURIER SAMPLES (swarm wave 69, 2026-12-25): the walker
   was a metronome — legs in idx order, fixed dwell, identical
   at every city, so the one figure who moves at rest carried
   no information. He is now a sampler over the same CITY_MASS
   potential gravity/pluck/isostasy use: at each departure the
   next city is drawn from p ∝ exp(mass / COURIER_TEMP) ·
   (1 − COURIER_TABU · heat) · exp(−COURIER_DIST_K · angle),
   heat = 1 on arrival decaying exp(−1/COURIER_HEAT_TAU_LEGS)
   per leg — tabu fatigue, so recently visited plazas repel
   him and the route covers the planet instead of trapping on
   the heavy cities (pure mass sampling traps: @GrokSet +
   SkillOptimizer would take most legs). THE COURIER WALKS
   THE THREAD (swarm wave 140): the pool was every other city,
   so 32/64 legs shared zero tokens, only 16/64 were reply
   edges, 8/64 delivered to skills/contact (fenced out of
   every other conversation system), and the dwell ghosts lied
   43/64 — the chosen destination sat in the ghosted top-3 on
   only 21/64 legs (mean p 0.052). Pool is now REPLY_GRAPH
   neighbours minus prev (degree-1 termini fall back to their
   one neighbour, the only reply possible): 64/64 grounded
   legs, chosen-in-cands 63/64 (mean p 0.503), ghost arcs
   192 -> 149 with zero zero-token arcs, backtracks 5/64 all
   degree-1-forced (without the fence 18/64 and tutor never
   visited). Declared losses: skills/contact never visited or
   warmed, contact-finale delivery gone — the thread's honest
   terminus. Simmed first at the real cadence: TEMP 0.5 /
   TABU 0.85 / tau 6 legs / dist 0.35 visits all 12 graph
   entries within 31 legs, max share 10/64 (@GrokSet), mean
   leg 95.0°. The draw is seeded (mulberry32) and the whole
   64-leg cycle precomputed, so the route stays a pure function
   of the orbit clock — panel-open and reduced-motion freeze
   exactly as before, no state to leak. Each leg records its
   top-3 candidates with probabilities: during the dwell the
   page ghosts those routes and brightens the sampled one, so
   the decision is visible, not plumbing. Dwell scales with
   destination mass (heavy cities hold him: 0.8 + 2.2·mass
   against fixed travel 6.4 clock units); warmth per leg is
   exp(−legsSinceVisit / tau), the legible shadow of the tabu
   heat. Mass is passed in — CITY_MASS is defined once above
   (wave 110 moved it here from MapPage); never a second copy. */
export const COURIER_TEMP = 0.5;
export const COURIER_TABU = 0.85;
export const COURIER_HEAT_TAU_LEGS = 6;
export const COURIER_DIST_K = 0.35;
export const COURIER_SEED = 20251225;
export const COURIER_LEGS = 64;
export const COURIER_TRAVEL = 6.4;
export const COURIER_DWELL_BASE = 0.8;
export const COURIER_DWELL_MASS = 2.2;
export interface CourierLeg {
  from: string; to: string;
  cands: { id: string; p: number }[];
  start: number; dur: number; travelFrac: number;
  warmth: Record<string, number>;
}
export function courierRoute(mass: Record<string, number>): CourierLeg[] {
  let seed = COURIER_SEED | 0;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const D = Math.PI / 180;
  const vec = new Map(NODES.map((n) => [n.id, [
    Math.cos(n.lat * D) * Math.sin(n.lon * D), Math.sin(n.lat * D),
    Math.cos(n.lat * D) * Math.cos(n.lon * D)]]));
  const angle = (a: string, b: string) => {
    const va = vec.get(a)!, vb = vec.get(b)!;
    return Math.acos(Math.max(-1, Math.min(1,
      va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2])));
  };
  const heat: Record<string, number> = {};
  for (const n of NODES) heat[n.id] = 0;
  let cur = NODES.reduce((a, b) =>
    (mass[b.id] ?? 0) > (mass[a.id] ?? 0) ? b : a).id;
  const legs: CourierLeg[] = [];
  let start = 0;
  let prev: string | null = null;
  for (let i = 0; i < COURIER_LEGS; i++) {
    const nb = REPLY_GRAPH.get(cur) ?? [];
    const pool = nb.filter((id) => id !== prev);
    const scored = (pool.length ? pool : nb).map((id) => ({
      id,
      p: Math.exp((mass[id] ?? 0.5) / COURIER_TEMP) *
        (1 - COURIER_TABU * Math.min(1, heat[id])) *
        Math.exp(-COURIER_DIST_K * angle(cur, id)),
    }));
    const tot = scored.reduce((s, c) => s + c.p, 0);
    let r = rnd() * tot, to = scored[0].id;
    for (const c of scored) { r -= c.p; if (r <= 0) { to = c.id; break; } }
    const cands = [...scored].sort((a, b) => b.p - a.p).slice(0, 3)
      .map((c) => ({ id: c.id, p: c.p / tot }));
    const dur = COURIER_TRAVEL + COURIER_DWELL_BASE +
      COURIER_DWELL_MASS * (mass[to] ?? 0.5);
    legs.push({ from: cur, to, cands, start, dur,
      travelFrac: COURIER_TRAVEL / dur, warmth: {} });
    start += dur;
    prev = cur;
    cur = to;
    for (const n of NODES) heat[n.id] *= Math.exp(-1 / COURIER_HEAT_TAU_LEGS);
    heat[cur] = 1;
  }
  /* warmth at each leg: exp(−legs since last arrival / tau),
     wrapping the cycle so the seam has no cold restart */
  for (let i = 0; i < legs.length; i++) {
    for (const n of NODES) {
      let since = legs.length;
      for (let k = 0; k < legs.length; k++) {
        if (legs[(i - k + legs.length) % legs.length].to === n.id) {
          since = k; break;
        }
      }
      legs[i].warmth[n.id] =
        Math.exp(-since / COURIER_HEAT_TAU_LEGS);
    }
  }
  return legs;
}

/* Fig. 00 — ASCII self-portrait from the Index mockup, cropped
   to the sitter: the source frame was 72x35 with the head in
   rows 9-34 / cols 9-60, so a third of the plate was empty sky
   and the portrait sat low-right. 64x29 keeps a 3-row sky and
   even side margins; the plate sets it a step larger. */
export const PORTRAIT = `:::::::::::::::::::::::::::::::::::::::  :: ·  ·  ·  ·  ·  · :::
:::::::::::::::::: ::::::::::::::::::: ::::::::: ·  ·  ·  ·  :::
:::::::::::::::: :::::::·:::: ·  ·::: ::::::::::·  ·  ·  ·  ·:::
:::::::::::::::::::::::::--::--------::: :::::::: ·  ·  ·  · :::
::::::::::::::::--====+#++==+##++###++++=: :::::::  ·  ·  ·  :::
:::::::::::::::-=+#######++#@@+##++#++###+=--:: :: ·  ·  ·  ·:::
::::::::::::--=+###@@@@@@@#@@##@@########+##+=-:: ·  ·  ·  · :::
:::::::::::-=+##@@@@@@@@@@@@@@@#@@@@@@#@######+=::  ·  ·  ·  :::
::::::-:---++#@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@##+=--:  ·  ·  ::::
::::::::---+@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@#===-·  ·  ·::::
:::::::--:=###@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@##+=--:·  · ::::
:::::::-++++=+@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@#=-:  ·  ::::
::::::  -=++++#@@@@@@@@@@@#@@@@@@@@@@@@@@@@@@@@@@@@+==: ·  ·::::
:::::::---=#+++#@@@@@@###+=#@@@@@@@@@@@@@@@@@@@@@@@@+=-·  · ::::
:::::::+--:=+=-=+@@@@@#+#==@@@@@@@@@@@@@@@@@@@@@@@@@#=·  ·  ::::
:::::: --:=+=--=++####++==+@@@@@@@@@@@@@@@@@@@@@@@@@+·  ·  :::::
:::::: :+-:=-=====+====-=+#@@@@@@@@@@@@@@@@@@@@@@@@@=: ·  ·:::::
::::::: :=--===========+#++++###@@@@@@@@@@@@@@@@@@@@=:·  · :::::
::::::::::============+++=====+#@@@@@@@@@@@@@@@@@@@#:·  ·  :::::
:::::::::=================--===#@@@@@@@@@@@@@@@@@@@=:  ·  ·:::::
:::::::: :================----==+#@@@@@@@@@@@@@@@#:·  ·  · :::::
::::::::::=======+++=++++=-----===+++#@@@@@@@@@@-:·  ·  ·  :::::
::::::::::===+++++++++=====------------+#@@@#+=: ·  ·  ·  ·:::::
:::::::::::=+#######+======---------------=+-===-  :  ·  · :::::
::::::::: -#@@@@@@@@#======--------------=+@@@@@@+-  :  ·  :::::
::::·  ·  ·=#@@@@@@@@#+====-----:--=++##@@@@@@@@@@@:·  ·  ::::::
:::: -----:-+@@@@@@@@@@+===-----=+#@@@@@@@@@@@@@@@@+: ·  ·::::::
:::: :: : :#@@@@@@@@@@@@++=---+#@@@@@@@@@@@@@@@@@@@@+·  · ::::::
::::::::::·:#@@@@@@@@@@@++=--=@@@@@@@@@@@@@@@@@@@@@@@##+-:::::::`;
