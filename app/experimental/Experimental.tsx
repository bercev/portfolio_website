"use client";

/* scroll27 as native React components: same markup, classes and text as the
   approved mockup. All canvas/engine behaviour lives in ./engines and is
   started by <Engines/> after mount. */
import Engines from "./Engines";

function FixedLayersTop() {
  return (
    <>
<svg aria-hidden="true" style={{ position: "absolute", width: "0", height: "0", overflow: "hidden" }}><defs id="glassDefs"></defs></svg>


<canvas id="gpuFlow" aria-hidden="true"></canvas>
<canvas id="gpuStrand" aria-hidden="true"></canvas>
    </>
  );
}

function Header() {
  return (
    <>
<header>
  <nav>
    <span className="brand">Berat Ercevik</span>
    <div className="links">
      <a href="#about">About</a>
      <a href="#pubs">Publications</a>
      <a href="#exp">Experience</a>
      <a href="#proj">Projects</a>
      <a href="#skills">Skills</a>
      <a className="resume" href="#">Resume</a>
    </div>
  </nav>
</header>
    </>
  );
}

function Hero() {
  return (
    <>
{/* ===== 1 — HERO — you dive IN through the name ===== */}
<section className="scene" id="s-hero" style={{ height: "175vh" }}>
  <div className="stage" id="heroStage">
    
    <canvas id="ditherField" aria-hidden="true"></canvas>
    <div id="heroZoom">
      <h1 className="sr">Berat Ercevik</h1>
      <canvas id="stage" aria-label="BERAT spelled out in interactive particles"></canvas>
<div id="glassLens" aria-hidden="true"></div>
      <div id="heroSub">
        <div className="role">Software Engineer &amp; LLM Researcher</div>
        <p className="thesis">I study how people really talk to AI in the wild — and how AI gets better at the skills they ask for.</p>
        <div className="cta">
          <a className="btn btn-primary" href="#pubs">View publications</a>
          <a className="btn btn-secondary" href="#close">Get in touch</a>
        </div>
      </div>
    </div>
    <div className="scrollcue">scroll — dive in</div>
    <div id="heroLand"><p>How people really talk to AI —<br />and how AI gets better at <em>the skills they ask for</em>.</p></div>
  </div>
</section>
    </>
  );
}

function About() {
  return (
    <>
{/* ===== 2 — ABOUT — lines pass through a focus zone ===== */}
<section className="scene" id="about" style={{ height: "285vh" }}>
  <div className="stage">
    <div id="focusWrap">
            <div id="focusCol">
        <p className="fline">I write software first.</p>
        <p className="fline">And I study how large language models behave <em>in the wild</em> — not in a lab, not in a benchmark.</p>
        <p className="fline">Across <em>millions</em> of real conversations, where people say what they actually mean.</p>
        <p className="fline small">Recently: an AI Systems Engineer internship building multi-agent pipelines, two papers (ICML 2026 AIWILD and arXiv), and a CS degree at UC Santa Cruz with a 4.0 — finishing December 2026.</p>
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
<section className="scene" id="pubs" style={{ height: "240vh" }}>
  <div className="stage">
    <div id="pubHead"><div className="inner">
      <h2>Two papers, one question</h2>
    </div></div>
    <article className="pub-card c1" id="card1">
      <span className="venue">ICML 2026 — AIWILD Workshop</span>
      <h3>SkillOptimizer: Agent Skill Optimization Through Subskills Without Task Supervision</h3>
      <div className="authors">Nicholas Crispino, Shubham Gaur, Xuefang Yang, Angela Yu, <b>Berat Ercevik</b>, Clara Sapugay, Yujin Potter, Dawn Song, Chenguang Wang</div>
      <p>How AI agents can improve at the skills people ask for, without heavy task supervision — by breaking skills down into subskills and optimizing those.</p>
      <div className="plinks"><span>Paper</span><span>BibTeX</span></div>
      <div className="dissolve" id="dissolve1"></div>
    </article>
    <article className="pub-card c2" id="card2">
      <canvas id="gpuHolo" aria-hidden="true"></canvas>
      <span className="venue">arXiv — February 2026</span>
      <h3>@GrokSet: A Dataset of Public Grok Conversations</h3>
      <div className="authors">Matteo Migliarini, <b>Berat Ercevik</b>, Oluwagbemike Olowe, Saira Fatima, Sarah Zhao, Minh Anh Le, Vasu Sharma, Ashwinee Panda</div>
      <p>One of the first large public datasets of real conversations with Grok — what people actually say to AI when nobody's watching.</p>
      <div className="bigstat">1M+ public posts</div>
      <div className="plinks"><span>Paper</span><span>BibTeX</span></div>
    </article>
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
          <div className="when">APR – AUG 2026</div>
          <h3>AI Systems Engineer Intern <span className="org">· Stealth Startup</span></h3>
          <p>Designed and shipped multi-agent pipelines end to end, including an agent skill-optimization system in the line of my SkillOptimizer research.</p>
          <div className="tags"><span className="tag">Python</span><span className="tag">LLM Agents</span><span className="tag">Multi-agent Systems</span></div>
        </div>
        <div className="tl-item">
          <span className="tl-dot"></span>
          <div className="when">JUN 2025 – JAN 2026</div>
          <h3>LLM Researcher <span className="org">· Algoverse</span></h3>
          <p>Built data pipelines over 1M+ public posts for @GrokSet and studied how people talk to AI in the wild. Cut inference costs by roughly 50% through batching and prompt optimization.</p>
          <div className="tags"><span className="tag">Python</span><span className="tag">Data Pipelines</span><span className="tag">NLP</span></div>
        </div>
        <div className="tl-item">
          <span className="tl-dot"></span>
          <div className="when">APR 2025 – JUN 2026</div>
          <h3>Data Structures &amp; Algorithms Tutor <span className="org">· UC Santa Cruz</span></h3>
          <p>Tutored 100+ students per quarter in data structures and algorithms, in sections and one-on-one.</p>
          <div className="tags"><span className="tag">Teaching</span><span className="tag">Algorithms</span></div>
        </div>
        <div className="tl-item">
          <span className="tl-dot"></span>
          <div className="when">OCT 2024 – FEB 2025</div>
          <h3>Software Engineering Intern <span className="org">· Trustd.ai</span></h3>
          <p>Built and tested product features; raised test coverage by roughly 60% on the services I owned.</p>
          <div className="tags"><span className="tag">TypeScript</span><span className="tag">Testing</span></div>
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
<section className="scene" id="proj" style={{ height: "320vh" }}>
  <div className="stage">
    
    <div className="wrap" style={{ width: "100%", marginBottom: "4vh" }}>
      <h2>Built because the old way annoyed me</h2>
      <div className="h-prog"><div id="hProgFill"></div></div>
    </div>
    <div className="h-wrap">
      <div className="h-track" id="hTrack">
        <article className="h-panel">
          <span className="ghost">Vitae</span>
          <h3>Vitae</h3>
          <div className="framing">Version control for resumes</div>
          <p>Git-style version control for resumes: branch a version for each application, diff changes, and merge the best parts back — instead of a folder of resume_final_v7.docx files.</p>
          <div className="metrics">~70% fewer merge conflicts</div>
          <div className="when">JAN – JUN 2026</div>
        </article>
        <article className="h-panel">
          <span className="ghost">Bot</span>
          <h3>AI Discord Chatbot</h3>
          <div className="framing">A Llama 3 chatbot for Discord communities</div>
          <p>A Discord chatbot powered by Llama 3 with per-server configuration, moderation hooks, and conversation memory.</p>
          <div className="metrics">10K+ messages handled</div>
          <div className="when">AUG – SEP 2024</div>
        </article>
        <article className="h-panel end">
          <a href="#">More on GitHub</a>
        </article>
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
      <div className="stat"><div className="num"><span data-count="1" data-suffix="M+">0</span></div><div className="lbl">public posts in the @GrokSet dataset</div></div>
      <div className="stat"><div className="num"><span data-count="100" data-suffix="+">0</span></div><div className="lbl">students tutored per quarter at UCSC</div></div>
      <div className="stat"><div className="num"><span data-count="50" data-prefix="~" data-suffix="%">0</span></div><div className="lbl">inference cost cut at Algoverse</div></div>
      <div className="stat"><div className="num"><span data-count="4.0" data-decimals="1">0</span></div><div className="lbl">GPA, B.S. Computer Science</div></div>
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
      <div className="sk-col">
        <h3>Languages</h3>
        <ul><li>Python</li><li>TypeScript / JavaScript</li><li>Java</li><li>C / C++</li><li>SQL</li></ul>
      </div>
      <div className="sk-col">
        <h3>AI / ML</h3>
        <ul><li>LLM agents &amp; evaluation</li><li>Prompt engineering</li><li>Data pipelines</li><li>PyTorch</li><li>NLP</li></ul>
      </div>
      <div className="sk-col">
        <h3>Tools</h3>
        <ul><li>Git</li><li>React / Next.js</li><li>Node.js</li><li>Docker</li><li>Linux</li></ul>
      </div>
    </div>
  </div>
  <div className="marquee" aria-hidden="true"><div className="track" id="mtrack"></div></div>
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
    <div className="edu-row">
      <div>
        <h3>University of California, Santa Cruz</h3>
        <p>B.S. Computer Science — GPA 4.0 / 4.0</p>
      </div>
      <div className="when">SEP 2024 – DEC 2026</div>
    </div>
  </div>
</section>
    </>
  );
}

function Closing() {
  return (
    <>
{/* ===== 9 — CLOSING — starts huge, settles OUT ===== */}
<section className="scene" id="close" style={{ height: "205vh" }}>
  <div className="stage">
    
    <div className="wrap" style={{ width: "100%" }}>
      <div id="closeInner">
        <div id="closeName">BERAT<span className="dot"></span></div>
        <p style={{ marginTop: "20px", maxWidth: "560px", fontSize: "17.5px" }}>The fastest way to reach me is the form — I read everything that comes through it. For research questions, start with the papers; for roles, the resume has the full picture.</p>
        <div className="close-links">
          <a href="#">Send a message</a>
          <a href="#">Resume</a>
          <a href="#">GitHub</a>
          <a href="#">LinkedIn</a>
          <a href="#">Google Scholar</a>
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
</footer>
    </>
  );
}

export default function Experimental() {
  return (
    <>
      <FixedLayersTop />
      <Header />
        <Hero />
        <About />
        <Publications />
        <Experience />
        <Projects />
        <Stats />
        <Skills />
        <Education />
        <Closing />
      <canvas id="glassGL" aria-hidden="true"></canvas>
      <Engines />
    </>
  );
}
