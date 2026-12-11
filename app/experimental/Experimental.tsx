"use client";

/* scroll27 as native React components: same markup, classes and text as the
   approved mockup. All canvas/engine behaviour lives in ./engines and is
   started by <Engines/> after mount. */
import { useEffect, useState } from "react";
import Engines from "./Engines";
import { GlassButton, GlassButtonGroup, GlassButtonGroupItem, GlassCard } from "@/components/liquid-glass";

const RESUME_HREF = "/assets/documents/resume.pdf";
const GITHUB_HREF = "https://github.com/bercev";
const LINKEDIN_HREF = "https://linkedin.com/in/berat-ercevik";
const EMAIL_HREF = "mailto:beratercevik24@gmail.com";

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

function BibButton({ bib }: { bib: string }) {
  const [label, setLabel] = useState("BibTeX");
  return (
    <GlassButton
      size="sm"
      onClick={async () => {
        // Clipboard API needs a secure context; fall back to a temporary
        // textarea so the button never silently does nothing.
        let ok = false;
        try {
          await navigator.clipboard.writeText(bib);
          ok = true;
        } catch {
          const ta = document.createElement("textarea");
          ta.value = bib;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          try { ok = document.execCommand("copy"); } catch { ok = false; }
          ta.remove();
        }
        setLabel(ok ? "Copied" : "Copy failed");
        setTimeout(() => setLabel("BibTeX"), 1600);
      }}
    >
      {label}
    </GlassButton>
  );
}

function FixedLayersTop() {
  return (
    <>
<canvas id="gpuStrand" aria-hidden="true"></canvas>
    </>
  );
}

function Header() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      (document.querySelector(".menu-btn") as HTMLElement | null)?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <>
<a className="skip" href="#about">Skip to content</a>
<div id="scrollProg" aria-hidden="true"></div>
<header>
  <GlassCard live className="navshell">
  <nav>
    <a className="brand" href="#s-hero">Berat Ercevik</a>
    <div className="links">
      <a href="#about">About</a>
      <a href="#pubs">Publications</a>
      <a href="#exp">Experience</a>
      <a href="#proj">Projects</a>
      <a href="#skills">Skills</a>
      <a href="#edu">Education</a>
      <GlassButton asChild size="sm" className="nav-resume"><a href={RESUME_HREF} target="_blank" rel="noreferrer">Resume</a></GlassButton>
    </div>
    <GlassButton size="sm" material="tinted" className="menu-btn bg-[#141d2e] text-white" aria-expanded={open} aria-controls="m-menu" aria-label="Toggle navigation menu" onClick={() => setOpen(!open)}>{open ? "✕" : "☰"}</GlassButton>
  </nav>
  </GlassCard>
  {open && (
    <GlassCard live tint={0.97} blur={5} className="m-menu" id="m-menu">
      <a href="#about" onClick={close}>About</a>
      <a href="#pubs" onClick={close}>Publications</a>
      <a href="#exp" onClick={close}>Experience</a>
      <a href="#proj" onClick={close}>Projects</a>
      <a href="#skills" onClick={close}>Skills</a>
      <a href="#edu" onClick={close}>Education</a>
      <a href={RESUME_HREF} target="_blank" rel="noreferrer" onClick={close}>Resume</a>
    </GlassCard>
  )}
</header>
    </>
  );
}

function Hero() {
  return (
    <>
{/* ===== 1 — HERO — you dive IN through the name ===== */}
<section className="scene" id="s-hero" style={{ height: "130vh" }}>
  <div className="stage" id="heroStage">
    
    <canvas id="ditherField" aria-hidden="true"></canvas>
    <div id="heroZoom">
      <h1 className="sr">Berat Ercevik</h1>
      <canvas id="stage" role="img" aria-label="BERAT spelled out in interactive particles"></canvas>
      <div id="heroSub">
        <div className="role">Software Engineer &amp; LLM Researcher</div>
        <p className="thesis">I study how people really talk to AI in the wild — and how AI gets better at the skills they ask for.</p>
        <div className="cta">
          <GlassButton asChild size="lg" material="tinted" className="bg-[#00c8ff] font-semibold text-[#03222f]"><a href={RESUME_HREF} target="_blank" rel="noreferrer">Resume</a></GlassButton>
          <GlassButton asChild size="lg"><a href="#close">Get in touch</a></GlassButton>
          <GlassButton asChild size="lg"><a href="#pubs">View publications</a></GlassButton>
        </div>
      </div>
    </div>
    <div id="heroLand" aria-hidden="true"><p>Two voices — a person, and a model —<br /><em>talking.</em></p></div>
  </div>
</section>
    </>
  );
}

function About() {
  return (
    <>
{/* ===== 2 — ABOUT — lines pass through a focus zone ===== */}
<section className="scene" id="about" style={{ height: "190vh" }}>
  <div className="stage">
    <h2 className="sr">About</h2>
    <div id="focusWrap">
            <div id="focusCol">
        <p className="fline">I write software first.</p>
        <p className="fline">And I study how large language models behave <em>in the wild</em> — not in a lab, not in a benchmark.</p>
        <p className="fline">Across <em>millions</em> of real conversations, where people say what they actually mean.</p>
        <p className="fline small">Currently a Software Developer Intern at Orchestrade. Before that: AI systems at GenPlay AI, agent-evaluation research at UC Santa Cruz, and two papers (ICML 2026 AIWILD, arXiv) — alongside a 4.0 CS degree finishing December 2026.</p>
      </div>
    </div>
  </div>
</section>
    </>
  );
}

function Publications() {
  return (
    <>
{/* ===== 3 — PUBLICATIONS — cards arrive diagonally ===== */}
<section className="scene" id="pubs" style={{ height: "175vh" }}>
  <div className="stage">
    <div id="pubHead"><div className="inner">
      <h2>Two papers, one question</h2>
    </div></div>
    <GlassCard live tint={0.97} blur={5} className="pub-card c1" id="card1">
      <span className="venue">ICML 2026 — AIWILD Workshop</span>
      <h3>SkillOptimizer: Agent Skill Optimization Through Subskills Without Task Supervision</h3>
      <div className="authors">Nicholas Crispino, Shubham Gaur, Xuefang Yang, Angela Yu, <b>Berat Ercevik</b>, Clara Sapugay, Yujin Potter, Dawn Song, Chenguang Wang</div>
      <p>How AI agents can improve at the skills people ask for, without heavy task supervision — by breaking skills down into subskills and optimizing those.</p>
      <div className="plinks"><GlassButton asChild size="sm"><a href="https://openreview.net/forum?id=nZYF0aPAMP" target="_blank" rel="noreferrer">Paper</a></GlassButton><BibButton bib={BIB_SKILL} /></div>
      <div className="dissolve" id="dissolve1"></div>
    </GlassCard>
    <GlassCard live tint={0.97} blur={5} className="pub-card c2" id="card2">
      <span className="venue">arXiv — February 2026</span>
      <h3>@GrokSet: Multi-party Human–LLM Interactions in Social Media</h3>
      <div className="authors">Matteo Migliarini, <b>Berat Ercevik</b>, Oluwagbemike Olowe, Saira Fatima, Sarah Zhao, Minh Anh Le, Vasu Sharma, Ashwinee Panda</div>
      <p>One of the first large public datasets of real conversations with Grok — what people actually say to AI when nobody's watching.</p>
      <div className="bigstat">1.09M tweets</div>
      <div className="plinks"><GlassButton asChild size="sm"><a href="https://arxiv.org/abs/2602.21236" target="_blank" rel="noreferrer">Paper</a></GlassButton><BibButton bib={BIB_GROK} /></div>
    </GlassCard>
  </div>
</section>
    </>
  );
}

function Experience() {
  return (
    <>
{/* ===== 4 — EXPERIENCE — camera pulls OUT ===== */}
<section id="exp">
  <div className="wrap">
    <div id="expZoom">
      <h2>Where I've worked</h2>
      <div className="tl" id="tl">
        <div className="tl-line"><div className="tl-fill" id="tlFill"></div></div>
        <div className="tl-item">
          <span className="tl-dot"></span>
          <div className="when">AUG – DEC 2026</div>
          <h3>Software Developer Intern <span className="org">· Orchestrade</span></h3>
          <p>Building a .NET desktop tool that resolves merge conflicts across tickets and SVN changes — manual patching time down 30% so far. Improved a LightGBM root-cause model for failed test suites, lifting recall@3 by 40%, with inference wired into automated build reports.</p>
          <div className="tags"><GlassCard className="tagchip">C#</GlassCard><GlassCard className="tagchip">.NET</GlassCard><GlassCard className="tagchip">LightGBM</GlassCard><GlassCard className="tagchip">Python</GlassCard></div>
        </div>
        <div className="tl-item">
          <span className="tl-dot"></span>
          <div className="when">APR – AUG 2026</div>
          <h3>AI Systems Engineer Intern <span className="org">· GenPlay AI</span></h3>
          <p>Built a multi-agent system with Google ADK that generates software from multimodal inputs, with a Ralph loop refining outputs through execution and feedback. Agents build and test in isolated Docker sandboxes via Claude Code and MCP; automated QA reached 95% visual and semantic similarity in unsupervised 2D game generation.</p>
          <div className="tags"><GlassCard className="tagchip">Python</GlassCard><GlassCard className="tagchip">Google ADK</GlassCard><GlassCard className="tagchip">MCP</GlassCard><GlassCard className="tagchip">Docker</GlassCard></div>
        </div>
        <div className="tl-item">
          <span className="tl-dot"></span>
          <div className="when">OCT 2025 – JUN 2026</div>
          <h3>Undergraduate Researcher <span className="org">· UC Santa Cruz</span></h3>
          <p>Built an LLM agent evaluation framework for SWE-bench on mini-swe-agent, and a four-stage skill generation pipeline over SciCode and OfficeQA. Integrated SciCode into Harbor to evaluate the generated skill packs — a 6.85% relative improvement in average task scores.</p>
          <div className="tags"><GlassCard className="tagchip">Python</GlassCard><GlassCard className="tagchip">LLM Evaluation</GlassCard><GlassCard className="tagchip">SWE-bench</GlassCard><GlassCard className="tagchip">Benchmarking</GlassCard></div>
        </div>
        <div className="tl-item">
          <span className="tl-dot"></span>
          <div className="when">JUN 2025 – JAN 2026</div>
          <h3>LLM Researcher <span className="org">· Algoverse</span></h3>
          <p>Built the collection pipeline behind @GrokSet: 1.09M tweets across 182K conversations. Mixed-effects analysis found Grok received 8.3% fewer likes and 37.5% fewer replies than human participants in the same conversations; also ran BERTopic modeling and a Botometer study over 28K+ accounts.</p>
          <div className="tags"><GlassCard className="tagchip">Python</GlassCard><GlassCard className="tagchip">SQLite</GlassCard><GlassCard className="tagchip">BERTopic</GlassCard><GlassCard className="tagchip">Data Analysis</GlassCard></div>
        </div>
        <div className="tl-item">
          <span className="tl-dot"></span>
          <div className="when">APR 2025 – DEC 2026</div>
          <h3>Course Assistant / Tutor &amp; Grader <span className="org">· UC Santa Cruz</span></h3>
          <p>Support CSE 101 (Data Structures &amp; Algorithms), CSE 140 (AI), CSE 120 (Computer Architecture), and CSE 114A (Functional Programming) — group tutoring, grading, and rubrics for courses serving 100+ students per quarter.</p>
          <div className="tags"><GlassCard className="tagchip">Teaching</GlassCard><GlassCard className="tagchip">Algorithms</GlassCard><GlassCard className="tagchip">Grading</GlassCard></div>
        </div>
        <div className="tl-item">
          <span className="tl-dot"></span>
          <div className="when">OCT 2024 – FEB 2025</div>
          <h3>Software Engineering Intern <span className="org">· Trustd</span></h3>
          <p>Built a full-stack Next.js admin dashboard managing thousands of user records over REST APIs and MongoDB, with Playwright end-to-end and Jest tests integrated into an AWS Amplify CI/CD pipeline.</p>
          <div className="tags"><GlassCard className="tagchip">TypeScript</GlassCard><GlassCard className="tagchip">Next.js</GlassCard><GlassCard className="tagchip">MongoDB</GlassCard><GlassCard className="tagchip">AWS</GlassCard></div>
        </div>
      </div>
    </div>
  </div>
</section>
    </>
  );
}

function Projects() {
  return (
    <>
{/* ===== 5 — PROJECTS — sideways ===== */}
<section className="scene" id="proj" style={{ height: "215vh" }}>
  <div className="stage">
    
    <div className="wrap" style={{ width: "100%", marginBottom: "4vh" }}>
      <h2>Built because the old way annoyed me</h2>
      <div className="h-prog"><div id="hProgFill"></div></div>
    </div>
    <div className="h-wrap">
      <div className="h-track" id="hTrack">
        <GlassCard live className="h-panel">
          <span className="ghost">Vitae</span>
          <h3>Vitae</h3>
          <div className="framing">Version control for resumes</div>
          <p>Git-style version control for resumes, built with a team of five: branch a version for each application, diff changes, and merge the best parts back. Gemini-powered tailoring and bullet refinement, PostgreSQL on Neon, Clerk auth.</p>
          <div className="metrics">~70% fewer merge conflicts</div>
          <div className="when">JAN – JUN 2026</div>
        </GlassCard>
        <GlassCard live className="h-panel">
          <span className="ghost">Retention</span>
          <h3>Retention</h3>
          <div className="framing">An iOS app that gives your attention back</div>
          <p>A productivity app with study tools, configurable screen-time limits, and app blocking — custom Swift native modules bridging Apple&apos;s FamilyControls, DeviceActivity, and ManagedSettings frameworks, plus Gemini-powered study features.</p>
          <div className="metrics">Native Swift bridges</div>
          <div className="when">JUN 2025 – JAN 2026</div>
        </GlassCard>
        <GlassCard live className="h-panel">
          <span className="ghost">Bot</span>
          <h3>AI Discord Chatbot</h3>
          <div className="framing">A Llama 3 chatbot for Discord communities</div>
          <p>A Llama 3 assistant for a Discord community of 50+ members: a multi-agent RAG system with self-correction, retrieving over the server&apos;s indexed message history.</p>
          <div className="metrics">10K+ messages indexed</div>
          <div className="when">AUG – SEP 2024</div>
          <GlassButton asChild size="sm"><a href="https://github.com/bercev/Discord-Chatbot-AI" target="_blank" rel="noreferrer">View code</a></GlassButton>
        </GlassCard>
        <GlassCard live className="h-panel end">
          <GlassButton asChild size="lg"><a href={GITHUB_HREF} target="_blank" rel="noreferrer">More on GitHub</a></GlassButton>
        </GlassCard>
      </div>
    </div>
  </div>
</section>
    </>
  );
}

function Stats() {
  return (
    <>
{/* ===== 6 — STATS — grow out from center ===== */}
<div className="seam" aria-hidden="true"></div>
<section id="stats">
  
  <div className="wrap">
    <div className="stats-grid" id="statsGrid">
      <GlassCard className="stat"><div className="num"><span data-count="1.09" data-decimals="2" data-suffix="M">1.09<i>M</i></span></div><div className="lbl">tweets in @GrokSet, across 182K conversations</div></GlassCard>
      <GlassCard className="stat"><div className="num"><span data-count="100" data-suffix="+">100<i>+</i></span></div><div className="lbl">students per quarter in courses I support at UCSC</div></GlassCard>
      <GlassCard className="stat"><div className="num"><span data-count="40" data-prefix="+" data-suffix="%">+40<i>%</i></span></div><div className="lbl">recall@3 gain on Orchestrade&apos;s root-cause model</div></GlassCard>
      <GlassCard className="stat"><div className="num"><span data-count="4.0" data-decimals="1">4.0</span></div><div className="lbl">GPA, B.S. Computer Science</div></GlassCard>
    </div>
  </div>
</section>
    </>
  );
}

function Skills() {
  return (
    <>
{/* ===== 7 — SKILLS — diagonal cascade, tilted marquee ===== */}
<section id="skills">
  <div className="wrap">
    <h2>The toolkit</h2>
    <div className="skills-grid" id="skillsGrid">
      <GlassCard className="sk-col">
        <h3>Languages</h3>
        <ul><li>Python</li><li>C#</li><li>TypeScript</li><li>C / C++</li><li>Java</li><li>SQL</li></ul>
      </GlassCard>
      <GlassCard className="sk-col">
        <h3>AI / Research</h3>
        <ul><li>LLM evaluation &amp; benchmarking</li><li>Multi-agent systems</li><li>Data collection &amp; analysis</li><li>BERTopic · NLP</li><li>LangChain</li></ul>
      </GlassCard>
      <GlassCard className="sk-col">
        <h3>Tools</h3>
        <ul><li>React / Next.js</li><li>.NET</li><li>React Native</li><li>PostgreSQL / MongoDB</li><li>Docker</li><li>AWS</li></ul>
      </GlassCard>
    </div>
  </div>
</section>
    </>
  );
}

function Education() {
  return (
    <>
{/* ===== 8 — EDUCATION ===== */}
<section id="edu">
  <div className="wrap">
    <h2 style={{ marginBottom: "34px" }}>Education</h2>
    <GlassCard className="edu-row">
      <div>
        <h3>University of California, Santa Cruz</h3>
        <p>B.S. Computer Science — GPA 4.0 / 4.0</p>
        <p className="edu-sub">Coursework: Data Structures &amp; Algorithms · Algorithm Analysis · Artificial Intelligence · Machine Learning · Compiler Design · Cryptography</p>
      </div>
      <div className="when">SEP 2024 – DEC 2026</div>
    </GlassCard>
    <GlassCard className="edu-row">
      <div>
        <h3>Honors</h3>
        <p>Dean&apos;s Honors — six quarters · Campus Merit Scholarship</p>
      </div>
      <div className="when">2024 – 2026</div>
    </GlassCard>
  </div>
</section>
    </>
  );
}

function Closing() {
  return (
    <>
{/* ===== 9 — CLOSING — starts huge, settles OUT ===== */}
<section className="scene" id="close" style={{ height: "150vh" }}>
  <div className="stage">
    
    <div className="wrap" style={{ width: "100%" }}>
      <div id="closeInner">
        <div id="closeName">BERAT<span className="dot"></span></div>
        <p style={{ marginTop: "20px", maxWidth: "560px", fontSize: "17.5px" }}>The fastest way to reach me is email — I read everything that comes through it.</p>
        <div className="close-links">
          <GlassButtonGroup size="lg" material="clear">
            <GlassButtonGroupItem asChild><a href={EMAIL_HREF}>Send a message</a></GlassButtonGroupItem>
            <GlassButtonGroupItem asChild><a href={RESUME_HREF} target="_blank" rel="noreferrer">Resume</a></GlassButtonGroupItem>
            <GlassButtonGroupItem asChild><a href={GITHUB_HREF} target="_blank" rel="noreferrer">GitHub</a></GlassButtonGroupItem>
            <GlassButtonGroupItem asChild><a href={LINKEDIN_HREF} target="_blank" rel="noreferrer">LinkedIn</a></GlassButtonGroupItem>
          </GlassButtonGroup>
        </div>
        <div className="sig">— berat ercevik, santa cruz</div>
      </div>
    </div>
  </div>
</section>

<div className="seam" aria-hidden="true"></div>
<footer>
  <span>© 2026 Berat Ercevik</span>
  <span>Santa Cruz, California</span>
  <GlassButton asChild size="sm"><a href="#s-hero">Back to top</a></GlassButton>
</footer>
    </>
  );
}

/* Keyboard focus inside the pinned scenes: the browser can't scroll a
   transformed card/panel into view, so tabbing landed on invisible links.
   When focus arrives by keyboard and the target isn't fully on screen,
   scroll the scene to the progress where that card/panel is settled. */
function useSceneFocus() {
  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      const t = e.target as HTMLElement;
      if (!t.matches?.(":focus-visible") || window.innerWidth <= 640) return;
      const vh = window.innerHeight;
      const r = t.getBoundingClientRect();
      // Already comfortably on screen (e.g. tabbing within a settled card):
      // leave the scroll alone. A sliver at the viewport edge still counts
      // as not settled — the card is mid-arrival there.
      if (r.top >= 70 && r.bottom <= vh - 120 && r.left >= 0 && r.right <= window.innerWidth) return;
      const sceneY = (el: HTMLElement, p: number) =>
        el.offsetTop + p * Math.max(1, el.offsetHeight - vh);
      let y: number | null = null;
      const pubs = document.getElementById("pubs");
      const proj = document.getElementById("proj");
      const close = document.getElementById("close");
      if (pubs && t.closest("#card1")) y = sceneY(pubs, 0.12);
      else if (pubs && t.closest("#card2")) y = sceneY(pubs, 0.62);
      else if (close && t.closest("#closeInner")) y = sceneY(close, 0.75);
      else if (proj) {
        const panel = t.closest(".h-panel") as HTMLElement | null;
        const track = document.getElementById("hTrack");
        if (panel && track) {
          const max = Math.max(1, track.scrollWidth - window.innerWidth * 0.94);
          const p = (panel.offsetLeft + panel.offsetWidth / 2 - window.innerWidth / 2) / max;
          y = sceneY(proj, Math.min(1, Math.max(0, p)));
        }
      }
      // Next frame, so the browser's own instant focus-reveal can't cancel it.
      if (y !== null) requestAnimationFrame(() => window.scrollTo({ top: y, behavior: "smooth" }));
    };
    document.addEventListener("focusin", onFocusIn);
    return () => document.removeEventListener("focusin", onFocusIn);
  }, []);
}

export default function Experimental() {
  useSceneFocus();
  return (
    <>
      <FixedLayersTop />
      <Header />
      <main id="main">
        <Hero />
        <About />
        <Publications />
        <Experience />
        <Projects />
        <Stats />
        <Skills />
        <Education />
        <Closing />
      </main>
      <Engines />
    </>
  );
}
