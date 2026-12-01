// Generated from the approved scroll27 mockup (direction-scroll27.html).
// The experimental design is a fully self-contained document; it is served
// verbatim at /experimental so the root portfolio stays untouched.
export const MOCKUP_HTML = `<!DOCTYPE html>
<html lang=\"en\">
<head>
<meta charset=\"UTF-8\">
<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">
<title>Berat Ercevik — Software Engineer &amp; LLM Researcher</title>
<style>
:root{
  --ink:#f2f7ff; --body:#a9b8cc; --muted:#7186a0;
  --line:#1e2a3d; --accent:#00c8ff; --bg:#080a10;
  --max:1080px;
  --sans:Inter,-apple-system,BlinkMacSystemFont,\"Segoe UI\",Roboto,Helvetica,Arial,sans-serif;
  --serif:Georgia,\"Times New Roman\",serif;
  --mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
}
*{margin:0;padding:0;box-sizing:border-box}
html{scroll-behavior:smooth}
body{font-family:var(--sans);background:var(--bg);color:var(--body);font-size:16.5px;line-height:1.65;-webkit-font-smoothing:antialiased;overflow-x:hidden}
a{color:var(--accent);text-decoration:none}
.wrap{max-width:var(--max);margin:0 auto;padding:0 24px}
header{position:fixed;top:0;left:0;right:0;z-index:50;background:rgba(8,10,16,.82);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
nav{display:flex;align-items:center;justify-content:space-between;height:62px;max-width:var(--max);margin:0 auto;padding:0 24px}
nav .brand{font-weight:800;color:var(--ink);font-size:16.5px}
nav .links{display:flex;gap:28px;align-items:center}
nav .links a{color:var(--body);font-size:15px}
nav .links a:hover{color:var(--ink)}
nav .resume{border:1px solid #31435c;color:var(--ink);padding:7px 14px;border-radius:8px;font-weight:600}
.btn{display:inline-block;padding:11px 22px;border-radius:9px;font-size:15.5px;font-weight:600;border:1px solid transparent}
.btn-primary{background:var(--accent);color:#03222f}
.btn-secondary{background:transparent;color:var(--ink);border-color:#31435c}
h2{font-size:clamp(30px,4.4vw,44px);color:var(--ink);font-weight:850;letter-spacing:-.025em;line-height:1.1}
.kicker{font-family:var(--mono);font-size:13px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--accent);margin-bottom:16px}
.scene{position:relative}
.stage{position:sticky;top:0;height:100vh;height:100dvh;overflow:hidden;display:flex;flex-direction:column;justify-content:center}
/* ===== DITHER (identity texture — seams, dissolve, halftone) ===== */
#ditherField{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1}
#gpuHero{position:fixed;left:50%;top:42%;pointer-events:none;width:min(600px,94vw);aspect-ratio:1;height:auto;z-index:0;display:block;transform:translate(-50%,-50%);transform-origin:50% 50%;will-change:transform,opacity;filter:hue-rotate(185deg) saturate(1.18) brightness(1.06);-webkit-mask-image:radial-gradient(circle,#000 52%,transparent 71%);mask-image:radial-gradient(circle,#000 52%,transparent 71%)}
#gpuLava{position:absolute;inset:0;width:100%;height:100%;z-index:0;display:block}
#gpuTunnel{position:absolute;inset:0;width:100%;height:100%;z-index:0;display:block}
#tunnelText{position:relative;z-index:1;text-align:center;padding:0 24px;will-change:transform,opacity}
#tunnelText .tnum{font-weight:900;font-size:clamp(96px,17vw,200px);letter-spacing:-0.04em;line-height:.95}
#tunnelText p{margin:14px auto 0;max-width:520px;font-size:18px;color:#c7d5e8}
#gpuFlow{position:fixed;inset:0;width:100%;height:100%;z-index:0;display:block;pointer-events:none;opacity:0;filter:saturate(1.15) brightness(1.06)}
#gpuStrand{position:fixed;inset:0;width:100%;height:100%;z-index:0;display:block;pointer-events:none}
body.strand-grabbing{user-select:none;-webkit-user-select:none}
#proj .wrap,#proj .h-wrap{position:relative;z-index:1}
#close .wrap{position:relative;z-index:1}
#gpuHolo{position:absolute;inset:0;width:100%;height:100%;z-index:0;display:block;border-radius:inherit}
#card2>*:not(#gpuHolo){position:relative;z-index:1}
#card2::before{z-index:2}
#heroZoom{position:relative;z-index:2}
.pub-card{overflow:hidden}
.dissolve{position:absolute;inset:0;pointer-events:none;opacity:0;z-index:3}
.seam{height:26px;background-repeat:repeat-x;background-position:top left}
#closeName.dithered{color:transparent;-webkit-background-clip:text;background-clip:text}
/* ===== HERO — dive IN, lands on the thesis ===== */
#heroStage{padding-top:62px}
#heroLand{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:0 24px;opacity:0;pointer-events:none;z-index:2}
#heroLand p{font-size:clamp(30px,4.6vw,54px);font-weight:820;color:var(--ink);letter-spacing:-.025em;line-height:1.25;max-width:880px;text-align:center}
#heroLand em{font-style:normal;font-weight:850;color:var(--accent)}
#stage{width:100%;height:290px;display:block;cursor:crosshair}
#heroZoom{will-change:transform,filter;transform-origin:50% 38%}
#heroSub{max-width:var(--max);margin:0 auto;padding:0 24px;width:100%}
#heroSub .role{font-size:21px;color:var(--accent);font-weight:700}
#heroSub .thesis{font-size:20px;color:var(--ink);margin-top:12px;max-width:660px}
#heroSub .cta{display:flex;gap:12px;margin-top:24px;flex-wrap:wrap}
.scrollcue{position:absolute;bottom:26px;left:50%;transform:translateX(-50%);font-family:var(--mono);font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:var(--muted);text-align:center;z-index:3}
.scrollcue::after{content:\"\";display:block;width:2px;height:40px;background:var(--muted);margin:8px auto 0;opacity:.55}
/* ===== ABOUT — focus scroll (no shapes, depth only) ===== */
#about{}
#focusWrap{width:min(940px,94vw);margin:0 auto;position:relative}
#focusCol{will-change:transform}
.fline{font-size:clamp(26px,3.9vw,44px);font-weight:780;color:var(--ink);letter-spacing:-.02em;line-height:1.32;max-width:820px;margin:0 0 10vh;will-change:transform,filter,opacity;transform-origin:0% 50%}
.fline:last-child{margin-bottom:0}
.fline em{font-style:normal;font-weight:800;color:var(--accent)}
.fline.small{font-size:17.5px;line-height:1.6;color:var(--body);max-width:640px;font-weight:500;letter-spacing:0}
#aboutHead{margin-bottom:7vh}
/* ===== PUBLICATIONS — diagonal stack ===== */
#pubs{}
.pub-card{position:absolute;left:50%;top:50%;width:min(880px,92vw);border-radius:20px;padding:38px 42px;will-change:transform,filter}
.pub-card.c1{background:#12233a;border:1px solid #1f3a5c;z-index:1}
.pub-card.c2{background:#07090d;border:1px solid #175373;z-index:2}
.pub-card .venue{font-family:var(--mono);font-size:12.5px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:var(--accent)}
.pub-card h3{font-size:clamp(23px,3.2vw,33px);color:var(--ink);font-weight:800;letter-spacing:-.02em;line-height:1.25;margin-top:12px}
.pub-card .authors{font-size:14.5px;color:var(--muted);margin-top:10px}
.pub-card .authors b{color:var(--ink)}
.pub-card p{margin-top:12px;font-size:16px;max-width:700px}
.pub-card .bigstat{font-size:clamp(40px,5.6vw,62px);font-weight:850;letter-spacing:-.03em;color:var(--ink);line-height:1;margin-top:16px}
.pub-card .plinks{margin-top:16px;font-size:14.5px;font-weight:600}
.pub-card .plinks span{margin-right:18px;color:var(--accent)}
#pubHead{position:absolute;top:11vh;left:0;width:100%;will-change:transform,opacity}
#pubHead .inner{width:min(880px,92vw);margin:0 auto}
/* ===== EXPERIENCE — zoom OUT over a timeline ===== */
#exp{padding:110px 0 90px;overflow:hidden}
#expZoom{will-change:transform;transform-origin:50% 0%}
.tl{position:relative;max-width:860px;margin-top:54px}
.tl-line{position:absolute;left:11px;top:6px;bottom:6px;width:3px;background:#1c2a40;border-radius:2px;overflow:hidden}
.tl-fill{width:100%;height:100%;background:var(--accent);transform-origin:top;transform:scaleY(0)}
.tl-item{position:relative;padding:0 0 44px 52px}
.tl-item:last-child{padding-bottom:6px}
.tl-dot{position:absolute;left:3px;top:7px;width:19px;height:19px;border-radius:50%;border:3px solid #2a3c58;background:#0b0f18;transition:background .3s,border-color .3s,box-shadow .3s}
.tl-item.lit .tl-dot{background:var(--accent);border-color:var(--accent)}
.tl-item h3{font-size:20px;color:var(--ink);font-weight:750}
.tl-item .org{font-weight:500;color:var(--body)}
.tl-item .when{font-family:var(--mono);font-size:13px;color:var(--accent);letter-spacing:.04em}
.tl-item p{margin-top:6px;font-size:15.5px;max-width:680px}
.tags{margin-top:9px;display:flex;gap:6px;flex-wrap:wrap}
.tag{font-size:12px;color:#9fd9f2;background:#101825;padding:2px 9px;border-radius:6px;font-family:var(--mono)}
/* ===== PROJECTS — sideways ===== */
#proj{}
.h-wrap{overflow:hidden;width:100%;perspective:1150px}
.h-track{display:flex;gap:28px;width:max-content;padding:0 6vw;will-change:transform;align-items:flex-start;transform-style:preserve-3d}
.h-panel{width:min(620px,82vw);flex:0 0 auto;padding:10px 38px 40px 0;position:relative;overflow:visible;min-height:380px}
.h-panel:nth-child(2){margin-top:64px}
.h-panel.end{margin-top:120px}
.h-panel::after{content:\"\";position:absolute;left:0;right:38px;bottom:0;height:1px;background:#22314a}
.h-panel::before{content:\"\";position:absolute;top:-14px;left:0;right:0;height:3px;background:linear-gradient(90deg,var(--accent),transparent 65%)}
.h-panel .ghost{position:absolute;bottom:-14px;right:0;font-size:96px;font-weight:900;letter-spacing:-.02em;color:rgba(160,210,255,.045);line-height:1;pointer-events:none;text-transform:uppercase}
.h-prog{height:3px;background:#16233a;border-radius:2px;margin-top:22px;max-width:var(--max)}
.h-prog div{height:100%;width:0;background:var(--accent);border-radius:2px}
.h-panel .idx{font-size:15px;font-weight:800;color:#2b4a6b;font-family:var(--mono)}
.h-panel h3{font-size:clamp(26px,3.6vw,38px);color:var(--ink);font-weight:850;letter-spacing:-.02em;margin-top:10px}
.h-panel .framing{color:var(--accent);font-weight:600;font-size:17.5px;margin-top:2px}
.h-panel p{margin-top:12px;font-size:16px;max-width:480px}
.h-panel .metrics{margin-top:18px;font-size:clamp(28px,3.8vw,42px);font-weight:850;letter-spacing:-.02em;color:var(--ink)}
.h-panel .when{font-family:var(--mono);font-size:13px;color:var(--muted);margin-top:6px}
.h-panel.end{display:flex;align-items:center;justify-content:flex-start}
.h-panel.end a{font-size:20px;font-weight:700}
/* ===== STATS — grow from center + count ===== */
#stats{position:relative;border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:64px 0;overflow:hidden}
#gpuFractal{position:absolute;inset:0;width:100%;height:100%;z-index:0;opacity:.5;pointer-events:none;transform:scale(1.5);filter:brightness(.9) sepia(.55) hue-rotate(165deg) saturate(2.2)}
#stats .wrap{position:relative;z-index:1}
.stats-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:28px}
.stat{transform:scale(.55);transition:transform .8s cubic-bezier(.2,.8,.25,1)}
.stats-grid.in .stat{transform:scale(1)}
.stats-grid.in .stat:nth-child(2){transition-delay:.1s}
.stats-grid.in .stat:nth-child(3){transition-delay:.2s}
.stats-grid.in .stat:nth-child(4){transition-delay:.3s}
.stat .num{font-size:clamp(38px,5.4vw,62px);font-weight:850;color:var(--ink);letter-spacing:-.03em;line-height:1;font-variant-numeric:tabular-nums}
.stat .num i{font-style:normal;color:var(--accent)}
.stat .lbl{margin-top:8px;font-size:14.5px;color:var(--muted)}
/* ===== SKILLS — diagonal cascade + tilted marquee ===== */
#skills{padding:110px 0 0;overflow:hidden}
.skills-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:28px;margin-top:44px}
.sk-col{transform:translate(38px,52px);transition:transform .7s cubic-bezier(.2,.7,.2,1)}
.skills-grid.in .sk-col{transform:none}
.skills-grid.in .sk-col:nth-child(2){transition-delay:.14s}
.skills-grid.in .sk-col:nth-child(3){transition-delay:.28s}
.sk-col h3{font-size:13px;text-transform:uppercase;letter-spacing:.09em;color:var(--accent);margin-bottom:12px;font-family:var(--mono)}
.sk-col ul{list-style:none}
.sk-col li{font-size:19px;font-weight:650;color:var(--ink);padding:4px 0;letter-spacing:-.01em}
.marquee{border-top:1px solid var(--line);border-bottom:1px solid var(--line);margin:76px -30px 0;overflow:hidden;white-space:nowrap;padding:13px 0;transform:rotate(-3.2deg);background:#0a0e16}
.marquee .track{display:inline-block;animation:mscroll 24s linear infinite;font-weight:800;font-size:16px;letter-spacing:.09em;text-transform:uppercase;color:var(--muted)}
.marquee .track em{font-style:normal;color:var(--accent);margin:0 16px}
@keyframes mscroll{from{transform:translateX(0)}to{transform:translateX(-50%)}}
/* ===== EDUCATION ===== */
#edu{padding:56px 0 100px}
.edu-row{display:flex;justify-content:space-between;gap:16px;align-items:baseline;border-top:1px solid var(--line);padding-top:26px}
.edu-row h3{font-size:20px;color:var(--ink);font-weight:750}
.edu-row .when{font-family:var(--mono);font-size:13px;color:var(--muted);white-space:nowrap}
.edu-row p{font-size:15.5px;margin-top:4px}
/* ===== CLOSING — starts huge, settles OUT ===== */
#close{}
#closeInner{will-change:transform,opacity;transform-origin:0% 50%}
#closeName{font-size:clamp(56px,11.5vw,164px);font-weight:900;letter-spacing:-.04em;line-height:.98;color:var(--ink);white-space:nowrap}
#closeName .dot{display:inline-block;width:.13em;height:.13em;border-radius:50%;background:var(--accent);margin-left:.06em}
.close-links{margin-top:36px;display:flex;gap:12px;flex-wrap:wrap}
.close-links a{font-weight:650;font-size:16px;border:1.5px solid #31435c;color:var(--ink);border-radius:999px;padding:11px 24px}
.close-links a:first-child{background:var(--accent);border-color:var(--accent);color:#03222f}
.sig{font-size:19px;font-weight:650;color:var(--ink);margin-top:40px;letter-spacing:-.01em}
footer{border-top:1px solid var(--line);padding:24px;color:var(--muted);font-size:14px;display:flex;justify-content:space-between;max-width:var(--max);margin:0 auto}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
@media (max-width:640px){
  nav .links a{display:none}
  nav .links a.resume{display:inline-block}
  #stage{height:180px}
  .pub-card{padding:28px 24px}
  .fline{margin-bottom:8vh}
  .stats-grid{grid-template-columns:repeat(2,1fr)}
  .skills-grid{grid-template-columns:1fr}
  .edu-row{flex-direction:column;gap:2px}
  #closeName{white-space:normal}
  footer{flex-direction:column;gap:4px}
}
body > section, body > footer { position: relative; z-index: 1; }
</style>
<style id=\"glassgl-css\">
/* ===== Reel 20 v3: WebGL liquid glass active — DOM surface painting off ===== */
html.gl-on .glass-real{
  background: transparent !important;
  border-color: transparent !important;
  box-shadow: none !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}
html.gl-on header{
  background: transparent; border-color: transparent; box-shadow: none;
  backdrop-filter: none; -webkit-backdrop-filter: none;
}
html.gl-on .h-panel, html.gl-on .stat, html.gl-on .sk-col,
html.gl-on .btn, html.gl-on .close-links a{ position: relative; z-index: 2; }
#glassGL{ position: fixed; inset: 0; width: 100%; height: 100%; z-index: 0; pointer-events: none; display: block; }

#s-hero{ position: relative; }
#glassLens{ position: absolute; left: 0; top: 0; width: 360px; height: 110px;
  border-radius: 999px; z-index: 3; cursor: grab; touch-action: none; }
#glassLens:active{ cursor: grabbing; }
html.gl-on #glassLens{ z-index: 3; }
@media (max-width: 640px){ #glassLens{ width: 220px; height: 72px; } }
</style>
<style id=\"glassgl-css\">
/* ===== Reel 20 v3: WebGL liquid glass active — DOM surface painting off ===== */
html.gl-on .glass-real{
  background: transparent !important;
  border-color: transparent !important;
  box-shadow: none !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}
html.gl-on header{
  background: transparent; border-color: transparent; box-shadow: none;
  backdrop-filter: none; -webkit-backdrop-filter: none;
}
html.gl-on .h-panel, html.gl-on .stat, html.gl-on .sk-col,
html.gl-on .btn, html.gl-on .close-links a{ position: relative; z-index: 2; }
#glassGL{ position: fixed; inset: 0; width: 100%; height: 100%; z-index: 0; pointer-events: none; display: block; }
</style>
<style id=\"glass-css\">
/* ===== Reel 20: real liquid glass (displacement refraction) ===== */
header{top:12px;left:50%;right:auto;transform:translateX(-50%);width:min(1180px,calc(100% - 28px));border-radius:18px;border:1px solid rgba(170,225,255,.16);background:rgba(10,15,24,.32);box-shadow:0 18px 40px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.14)}
header nav{max-width:none;height:56px}
.glass-real{
  border:1px solid transparent !important;
  background:
    radial-gradient(260px circle at var(--mx,50%) var(--my,-30%), rgba(255,255,255,.15), rgba(255,255,255,0) 62%),
    linear-gradient(rgba(15,23,37,.30), rgba(9,14,24,.32)) padding-box,
    linear-gradient(135deg, rgba(0,229,255,.42), rgba(255,255,255,.06) 30%, rgba(255,255,255,.02) 68%, rgba(150,110,255,.34)) border-box !important;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.18), inset 0 -14px 26px -14px rgba(255,255,255,.06), 0 24px 50px rgba(0,0,0,.35);
  backdrop-filter: blur(7px) saturate(1.35);
  -webkit-backdrop-filter: blur(7px) saturate(1.35);
}
.btn{border-radius:14px}
.btn-primary{color:#eaf9ff !important;box-shadow: inset 0 1px 0 rgba(255,255,255,.35), 0 10px 30px rgba(0,180,255,.28)}
.btn-primary.glass-real{background:
    radial-gradient(260px circle at var(--mx,50%) var(--my,-30%), rgba(255,255,255,.22), rgba(255,255,255,0) 62%),
    linear-gradient(rgba(0,150,215,.34), rgba(0,110,180,.30)) padding-box,
    linear-gradient(135deg, rgba(140,240,255,.55), rgba(255,255,255,.10) 30%, rgba(255,255,255,.04) 68%, rgba(170,130,255,.40)) border-box !important}
.pub-card{border-radius:20px}
.h-panel{border-radius:20px;padding:30px 30px 34px;margin-right:26px}
.stat{border-radius:16px;padding:20px 18px}
.sk-col{border-radius:20px;padding:26px 26px 20px}
.close-links a{display:inline-block;padding:10px 20px;border-radius:999px;color:var(--ink);font-weight:600;font-size:14.5px}
.tag{background:
    radial-gradient(120px circle at var(--mx,50%) var(--my,-30%), rgba(255,255,255,.16), rgba(255,255,255,0) 62%),
    linear-gradient(rgba(20,34,54,.42), rgba(12,20,34,.42)) padding-box,
    linear-gradient(135deg, rgba(0,229,255,.35), rgba(255,255,255,.05) 40%, rgba(150,110,255,.28)) border-box;
  border:1px solid transparent;border-radius:999px;padding:3px 11px;
  backdrop-filter: blur(5px) saturate(1.4); -webkit-backdrop-filter: blur(5px) saturate(1.4)}
</style>
</head>
<body>
<svg aria-hidden=\"true\" style=\"position:absolute;width:0;height:0;overflow:hidden\"><defs id=\"glassDefs\"></defs></svg>


<canvas id=\"gpuFlow\" aria-hidden=\"true\"></canvas>
<canvas id=\"gpuStrand\" aria-hidden=\"true\"></canvas>

<header>
  <nav>
    <span class=\"brand\">Berat Ercevik</span>
    <div class=\"links\">
      <a href=\"#about\">About</a>
      <a href=\"#pubs\">Publications</a>
      <a href=\"#exp\">Experience</a>
      <a href=\"#proj\">Projects</a>
      <a href=\"#skills\">Skills</a>
      <a class=\"resume\" href=\"#\">Resume</a>
    </div>
  </nav>
</header>

<!-- ===== 1 — HERO — you dive IN through the name ===== -->
<section class=\"scene\" id=\"s-hero\" style=\"height:175vh\">
  <div class=\"stage\" id=\"heroStage\">
    
    <canvas id=\"ditherField\" aria-hidden=\"true\"></canvas>
    <div id=\"heroZoom\">
      <h1 class=\"sr\">Berat Ercevik</h1>
      <canvas id=\"stage\" aria-label=\"BERAT spelled out in interactive particles\"></canvas>
<div id=\"glassLens\" aria-hidden=\"true\"></div>
      <div id=\"heroSub\">
        <div class=\"role\">Software Engineer &amp; LLM Researcher</div>
        <p class=\"thesis\">I study how people really talk to AI in the wild — and how AI gets better at the skills they ask for.</p>
        <div class=\"cta\">
          <a class=\"btn btn-primary\" href=\"#pubs\">View publications</a>
          <a class=\"btn btn-secondary\" href=\"#close\">Get in touch</a>
        </div>
      </div>
    </div>
    <div class=\"scrollcue\">scroll — dive in</div>
    <div id=\"heroLand\"><p>How people really talk to AI —<br>and how AI gets better at <em>the skills they ask for</em>.</p></div>
  </div>
</section>

<!-- ===== 2 — ABOUT — lines pass through a focus zone ===== -->
<section class=\"scene\" id=\"about\" style=\"height:285vh\">
  <div class=\"stage\">
    <div id=\"focusWrap\">
            <div id=\"focusCol\">
        <p class=\"fline\">I write software first.</p>
        <p class=\"fline\">And I study how large language models behave <em>in the wild</em> — not in a lab, not in a benchmark.</p>
        <p class=\"fline\">Across <em>millions</em> of real conversations, where people say what they actually mean.</p>
        <p class=\"fline small\">Recently: an AI Systems Engineer internship building multi-agent pipelines, two papers (ICML 2026 AIWILD and arXiv), and a CS degree at UC Santa Cruz with a 4.0 — finishing December 2026.</p>
      </div>
    </div>
  </div>
</section>

<!-- ===== 3 — PUBLICATIONS — cards arrive diagonally ===== -->
<section class=\"scene\" id=\"pubs\" style=\"height:240vh\">
  <div class=\"stage\">
    <div id=\"pubHead\"><div class=\"inner\">
      <h2>Two papers, one question</h2>
    </div></div>
    <article class=\"pub-card c1\" id=\"card1\">
      <span class=\"venue\">ICML 2026 — AIWILD Workshop</span>
      <h3>SkillOptimizer: Agent Skill Optimization Through Subskills Without Task Supervision</h3>
      <div class=\"authors\">Nicholas Crispino, Shubham Gaur, Xuefang Yang, Angela Yu, <b>Berat Ercevik</b>, Clara Sapugay, Yujin Potter, Dawn Song, Chenguang Wang</div>
      <p>How AI agents can improve at the skills people ask for, without heavy task supervision — by breaking skills down into subskills and optimizing those.</p>
      <div class=\"plinks\"><span>Paper</span><span>BibTeX</span></div>
      <div class=\"dissolve\" id=\"dissolve1\"></div>
    </article>
    <article class=\"pub-card c2\" id=\"card2\">
      <canvas id=\"gpuHolo\" aria-hidden=\"true\"></canvas>
      <span class=\"venue\">arXiv — February 2026</span>
      <h3>@GrokSet: A Dataset of Public Grok Conversations</h3>
      <div class=\"authors\">Matteo Migliarini, <b>Berat Ercevik</b>, Oluwagbemike Olowe, Saira Fatima, Sarah Zhao, Minh Anh Le, Vasu Sharma, Ashwinee Panda</div>
      <p>One of the first large public datasets of real conversations with Grok — what people actually say to AI when nobody's watching.</p>
      <div class=\"bigstat\">1M+ public posts</div>
      <div class=\"plinks\"><span>Paper</span><span>BibTeX</span></div>
    </article>
  </div>
</section>

<!-- ===== 4 — EXPERIENCE — camera pulls OUT ===== -->
<section id=\"exp\">
  <div class=\"wrap\">
    <div id=\"expZoom\">
      <h2>Where I've worked</h2>
      <div class=\"tl\" id=\"tl\">
        <div class=\"tl-line\"><div class=\"tl-fill\" id=\"tlFill\"></div></div>
        <div class=\"tl-item\">
          <span class=\"tl-dot\"></span>
          <div class=\"when\">APR – AUG 2026</div>
          <h3>AI Systems Engineer Intern <span class=\"org\">· Stealth Startup</span></h3>
          <p>Designed and shipped multi-agent pipelines end to end, including an agent skill-optimization system in the line of my SkillOptimizer research.</p>
          <div class=\"tags\"><span class=\"tag\">Python</span><span class=\"tag\">LLM Agents</span><span class=\"tag\">Multi-agent Systems</span></div>
        </div>
        <div class=\"tl-item\">
          <span class=\"tl-dot\"></span>
          <div class=\"when\">JUN 2025 – JAN 2026</div>
          <h3>LLM Researcher <span class=\"org\">· Algoverse</span></h3>
          <p>Built data pipelines over 1M+ public posts for @GrokSet and studied how people talk to AI in the wild. Cut inference costs by roughly 50% through batching and prompt optimization.</p>
          <div class=\"tags\"><span class=\"tag\">Python</span><span class=\"tag\">Data Pipelines</span><span class=\"tag\">NLP</span></div>
        </div>
        <div class=\"tl-item\">
          <span class=\"tl-dot\"></span>
          <div class=\"when\">APR 2025 – JUN 2026</div>
          <h3>Data Structures &amp; Algorithms Tutor <span class=\"org\">· UC Santa Cruz</span></h3>
          <p>Tutored 100+ students per quarter in data structures and algorithms, in sections and one-on-one.</p>
          <div class=\"tags\"><span class=\"tag\">Teaching</span><span class=\"tag\">Algorithms</span></div>
        </div>
        <div class=\"tl-item\">
          <span class=\"tl-dot\"></span>
          <div class=\"when\">OCT 2024 – FEB 2025</div>
          <h3>Software Engineering Intern <span class=\"org\">· Trustd.ai</span></h3>
          <p>Built and tested product features; raised test coverage by roughly 60% on the services I owned.</p>
          <div class=\"tags\"><span class=\"tag\">TypeScript</span><span class=\"tag\">Testing</span></div>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- ===== 5 — PROJECTS — sideways ===== -->
<section class=\"scene\" id=\"proj\" style=\"height:320vh\">
  <div class=\"stage\">
    
    <div class=\"wrap\" style=\"width:100%;margin-bottom:4vh\">
      <h2>Built because the old way annoyed me</h2>
      <div class=\"h-prog\"><div id=\"hProgFill\"></div></div>
    </div>
    <div class=\"h-wrap\">
      <div class=\"h-track\" id=\"hTrack\">
        <article class=\"h-panel\">
          <span class=\"ghost\">Vitae</span>
          <h3>Vitae</h3>
          <div class=\"framing\">Version control for resumes</div>
          <p>Git-style version control for resumes: branch a version for each application, diff changes, and merge the best parts back — instead of a folder of resume_final_v7.docx files.</p>
          <div class=\"metrics\">~70% fewer merge conflicts</div>
          <div class=\"when\">JAN – JUN 2026</div>
        </article>
        <article class=\"h-panel\">
          <span class=\"ghost\">Bot</span>
          <h3>AI Discord Chatbot</h3>
          <div class=\"framing\">A Llama 3 chatbot for Discord communities</div>
          <p>A Discord chatbot powered by Llama 3 with per-server configuration, moderation hooks, and conversation memory.</p>
          <div class=\"metrics\">10K+ messages handled</div>
          <div class=\"when\">AUG – SEP 2024</div>
        </article>
        <article class=\"h-panel end\">
          <a href=\"#\">More on GitHub</a>
        </article>
      </div>
    </div>
  </div>
</section>

<!-- ===== 6 — STATS — grow out from center ===== -->
<div class=\"seam\" aria-hidden=\"true\"></div>
<section id=\"stats\">
  
  <div class=\"wrap\">
    <div class=\"stats-grid\" id=\"statsGrid\">
      <div class=\"stat\"><div class=\"num\"><span data-count=\"1\" data-suffix=\"M+\">0</span></div><div class=\"lbl\">public posts in the @GrokSet dataset</div></div>
      <div class=\"stat\"><div class=\"num\"><span data-count=\"100\" data-suffix=\"+\">0</span></div><div class=\"lbl\">students tutored per quarter at UCSC</div></div>
      <div class=\"stat\"><div class=\"num\"><span data-count=\"50\" data-prefix=\"~\" data-suffix=\"%\">0</span></div><div class=\"lbl\">inference cost cut at Algoverse</div></div>
      <div class=\"stat\"><div class=\"num\"><span data-count=\"4.0\" data-decimals=\"1\">0</span></div><div class=\"lbl\">GPA, B.S. Computer Science</div></div>
    </div>
  </div>
</section>

<!-- ===== 7 — SKILLS — diagonal cascade, tilted marquee ===== -->
<section id=\"skills\">
  <div class=\"wrap\">
    <h2>The toolkit</h2>
    <div class=\"skills-grid\" id=\"skillsGrid\">
      <div class=\"sk-col\">
        <h3>Languages</h3>
        <ul><li>Python</li><li>TypeScript / JavaScript</li><li>Java</li><li>C / C++</li><li>SQL</li></ul>
      </div>
      <div class=\"sk-col\">
        <h3>AI / ML</h3>
        <ul><li>LLM agents &amp; evaluation</li><li>Prompt engineering</li><li>Data pipelines</li><li>PyTorch</li><li>NLP</li></ul>
      </div>
      <div class=\"sk-col\">
        <h3>Tools</h3>
        <ul><li>Git</li><li>React / Next.js</li><li>Node.js</li><li>Docker</li><li>Linux</li></ul>
      </div>
    </div>
  </div>
  <div class=\"marquee\" aria-hidden=\"true\"><div class=\"track\" id=\"mtrack\"></div></div>
</section>

<!-- ===== 8 — EDUCATION ===== -->
<section id=\"edu\">
  <div class=\"wrap\">
    <h2 style=\"margin-bottom:34px\">Education</h2>
    <div class=\"edu-row\">
      <div>
        <h3>University of California, Santa Cruz</h3>
        <p>B.S. Computer Science — GPA 4.0 / 4.0</p>
      </div>
      <div class=\"when\">SEP 2024 – DEC 2026</div>
    </div>
  </div>
</section>

<!-- ===== 9 — CLOSING — starts huge, settles OUT ===== -->
<section class=\"scene\" id=\"close\" style=\"height:205vh\">
  <div class=\"stage\">
    
    <div class=\"wrap\" style=\"width:100%\">
      <div id=\"closeInner\">
        <div id=\"closeName\">BERAT<span class=\"dot\"></span></div>
        <p style=\"margin-top:20px;max-width:560px;font-size:17.5px\">The fastest way to reach me is the form — I read everything that comes through it. For research questions, start with the papers; for roles, the resume has the full picture.</p>
        <div class=\"close-links\">
          <a href=\"#\">Send a message</a>
          <a href=\"#\">Resume</a>
          <a href=\"#\">GitHub</a>
          <a href=\"#\">LinkedIn</a>
          <a href=\"#\">Google Scholar</a>
        </div>
        <div class=\"sig\">— berat ercevik, santa cruz</div>
      </div>
    </div>
  </div>
</section>

<div class=\"seam\" aria-hidden=\"true\"></div>
<footer>
  <span>© 2026 Berat Ercevik</span>
  <span>Santa Cruz, California</span>
</footer>

<script>
(function(){
  var $ = function(s, c){ return (c||document).querySelector(s); };
  var $$ = function(s, c){ return Array.prototype.slice.call((c||document).querySelectorAll(s)); };
  var clamp = function(v,a,b){ return Math.max(a, Math.min(b, v)); };
  /* ---------- dither (ordered Bayer) ---------- */
  var BAYER = [[0,32,8,40,2,34,10,42],[48,16,56,24,50,18,58,26],[12,44,4,36,14,46,6,38],[60,28,52,20,62,30,54,22],[3,35,11,43,1,33,9,41],[51,19,59,27,49,17,57,25],[15,47,7,39,13,45,5,37],[63,31,55,23,61,29,53,21]];
  function bayer(x, y){ return BAYER[y % 8][x % 8] / 64; }
  /* seam: dot density fades top -> bottom */
  (function(){
    var c = document.createElement('canvas'); c.width = 160; c.height = 26;
    var g = c.getContext('2d'); g.fillStyle = '#41618a';
    for (var y = 0; y < 26; y += 4) for (var x = 0; x < 160; x += 4){
      var density = 1 - (y / 26);
      if (bayer(x/4, y/4) < density * 0.9){ g.beginPath(); g.arc(x + 2, y + 2, 1.6, 0, 7); g.fill(); }
    }
    var url = 'url(' + c.toDataURL() + ')';
    $$('.seam').forEach(function(s){ s.style.backgroundImage = url; });
  })();
  /* dissolve tile: uniform dot field in the section's bg color */
  (function(){
    var c = document.createElement('canvas'); c.width = 120; c.height = 120;
    var g = c.getContext('2d'); g.fillStyle = '#0a0d14';
    for (var y = 0; y < 120; y += 5) for (var x = 0; x < 120; x += 5){
      if (bayer(x/5, y/5) < 0.62){ g.beginPath(); g.arc(x + 2.5, y + 2.5, 2.1, 0, 7); g.fill(); }
    }
    var d = $('#dissolve1'); if (d) d.style.backgroundImage = 'url(' + c.toDataURL() + ')';
  })();
  /* closing wordmark: dither-dot fill via background-clip:text */
  (function(){
    var c = document.createElement('canvas'); c.width = 7; c.height = 7;
    var g = c.getContext('2d'); g.fillStyle = '#eef4fa';
    g.beginPath(); g.arc(3.5, 3.5, 2.3, 0, 7); g.fill();
    var n = $('#closeName');
    n.style.backgroundImage = 'url(' + c.toDataURL() + ')';
    n.classList.add('dithered');
  })();
  /* hero halftone field: dot size falls off from the name */
  var dField = $('#ditherField'), dCtx = dField.getContext('2d');
  function drawDitherField(){
    var stage = $('#heroStage');
    var w = stage.clientWidth, h = stage.clientHeight;
    dField.width = w; dField.height = h;
    dCtx.clearRect(0, 0, w, h);
    var cx = Math.max(24, (w - 1080) / 2 + 24) + Math.min(w * 0.30, 300), cy = h * 0.40;
    var maxD = Math.max(w, h) * 0.40, step = 7;
    for (var y = 0; y < h; y += step) for (var x = 0; x < w; x += step){
      var dx = x - cx, dy = y - cy, dist = Math.sqrt(dx*dx + dy*dy);
      var base = clamp(1 - dist / maxD, 0, 1);
      base *= clamp(1 - Math.abs(y - cy) / (h * 0.32), 0, 1);
      var r = base * 2.4 * (0.55 + bayer(x/step, y/step) * 0.7);
      if (r > 0.4){
        dCtx.fillStyle = 'rgba(110,195,255,' + (base * 0.5) + ')';
        dCtx.beginPath(); dCtx.arc(x, y, r, 0, 7); dCtx.fill();
      }
    }
  }
  drawDitherField();
  function sceneProgress(el){
    var vh = window.innerHeight;
    return clamp((window.scrollY - el.offsetTop) / Math.max(1, el.offsetHeight - vh), 0, 1);
  }

  /* ---------- particles (hero name) ---------- */
  var canvas = $('#stage'), ctx = canvas.getContext('2d');
  var W, H, parts = [], mouse = {x:-9999, y:-9999};
  function buildParticles(){
    var w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = w; canvas.height = h; W = w; H = h;
    var off = document.createElement('canvas'); off.width = w; off.height = h;
    var o = off.getContext('2d');
    var fs = Math.min(w * 0.235, 245);
    o.fillStyle = '#fff'; o.font = '900 ' + fs + 'px Arial, sans-serif';
    o.textAlign = 'left'; o.textBaseline = 'middle';
    var leftPad = Math.max(24, (w - 1080) / 2 + 24);
    o.fillText('BERAT', leftPad, h/2 + fs*0.04);
    var data = o.getImageData(0, 0, w, h).data;
    var gap = w < 640 ? 4 : 3, targets = [];
    for (var y = 0; y < h; y += gap) for (var x = 0; x < w; x += gap)
      if (data[(y*w + x)*4 + 3] > 128) targets.push([x, y]);
    parts = targets.map(function(t, i){
      return { hx:t[0], hy:t[1], x:Math.random()*w, y:Math.random()*h, vx:0, vy:0,
        c:(i % 5 === 0) ? '#00c8ff' : '#e9f4ff', s:(i % 7 === 0) ? 2.1 : 1.5, k:0.02 + Math.random() * 0.012, ph:Math.random() * 6.283 };
    });
  }
  var pmx = -9999, pmy = -9999;
  var blasts = [];
  var charge = null;
  function tickParticles(){
    ctx.clearRect(0, 0, W, H);
    if (mouse.v) mouse.v *= 0.93;
    if (pmx < -1000 && mouse.x > -1000){ pmx = mouse.x; pmy = mouse.y; }
    var mvx = mouse.x - pmx, mvy = mouse.y - pmy;
    if (mouse.x < -1000){ mvx = 0; mvy = 0; }
    var spd = Math.min(40, Math.hypot(mvx, mvy));
    var T = performance.now() / 1000;
    var hp = (window.__gpuU && window.__gpuU.hero) || 0;
    var vtx = clamp((hp - 0.2) / 0.8, 0, 1);
    var hcx = W * 0.5, hcy = H * 0.42;
    var nowMs = performance.now();
    var subN = Math.min(8, Math.max(1, Math.round((nowMs - (tickParticles.last || nowMs)) / 16.7)));
    tickParticles.last = nowMs;
    for (var sub = 0; sub < subN; sub++){
    for (var i = 0; i < parts.length; i++){
      var p = parts[i];
      if (mouse.x > -1000){
        var abx = mouse.x - pmx, aby = mouse.y - pmy;
        var tt = ((p.x - pmx) * abx + (p.y - pmy) * aby) / (abx * abx + aby * aby || 1);
        tt = Math.max(0, Math.min(1, tt));
        var cx = pmx + abx * tt, cy = pmy + aby * tt;
        var dx = p.x - cx, dy = p.y - cy, d2 = dx * dx + dy * dy, R = 170;
        if (d2 < R * R){
          var d = Math.sqrt(d2) || 1, wgt = 1 - d / R;
          var push = wgt * wgt * (2.6 + spd * 0.12);
          p.vx += dx / d * push; p.vy += dy / d * push;
          p.vx += mvx * wgt * 0.16; p.vy += mvy * wgt * 0.16;
          p.vx += (-dy / d) * wgt * spd * 0.045; p.vy += (dx / d) * wgt * spd * 0.045;
        }
      }
      if (charge){
        var cdx = charge.x - p.x, cdy = charge.y - p.y, cd2 = cdx * cdx + cdy * cdy;
        if (cd2 < 90000){ var cd = Math.sqrt(cd2) || 1, cl = Math.min(1, (performance.now() - charge.t0) / 900);
          p.vx += cdx / cd * cl * 0.35 + (Math.random() - 0.5) * cl * 1.4;
          p.vy += cdy / cd * cl * 0.35 + (Math.random() - 0.5) * cl * 1.4; }
      }
      for (var b = 0; b < blasts.length; b++){
        var bl = blasts[b], brad = bl.age * 13, bdx = p.x - bl.x, bdy = p.y - bl.y, bd = Math.sqrt(bdx * bdx + bdy * bdy) || 1;
        var bw = 1 - Math.abs(bd - brad) / 52;
        if (bw > 0){ var bf = bw * bw * 1.5 * (1 - bl.age / 30) * (bl.power || 1); p.vx += bdx / bd * bf; p.vy += bdy / bd * bf; }
      }
      if (vtx > 0){
        var gx = p.x - hcx, gy = p.y - hcy, gd = Math.sqrt(gx * gx + gy * gy) || 1;
        var gf = vtx * Math.max(0, 1 - gd / (W * 0.62)) * 1.5;
        p.vx += (-gy / gd) * gf + (gx / gd) * gf * 0.35;
        p.vy += (gx / gd) * gf + (gy / gd) * gf * 0.35;
      }
      p.vx += Math.sin(T * 1.3 + p.ph) * 0.006;
      p.vy += Math.cos(T * 1.1 + p.ph * 1.7) * 0.006;
      var hdx = p.hx - p.x, hdy = p.hy - p.y, hd = Math.sqrt(hdx * hdx + hdy * hdy);
      var kk = p.k * (1 + Math.min(2.0, hd / 120));
      p.vx += hdx * kk; p.vy += hdy * kk;
      var damp = hd > 120 ? 0.84 : 0.87;
      p.vx *= damp; p.vy *= damp;
      var pv = Math.hypot(p.vx, p.vy);
      if (pv > 26){ p.vx *= 26 / pv; p.vy *= 26 / pv; }
      p.x += p.vx; p.y += p.vy;
      ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.s, p.s);
    }
    }
    if (charge){ var cl2 = Math.min(1, (performance.now() - charge.t0) / 900);
      ctx.beginPath(); ctx.arc(charge.x, charge.y, 24 + cl2 * 85, 0, 6.283);
      ctx.strokeStyle = 'rgba(0,200,255,' + (0.25 + cl2 * 0.55) + ')'; ctx.lineWidth = 1.5; ctx.stroke(); }
    for (var b2 = blasts.length - 1; b2 >= 0; b2--){ blasts[b2].age++; if (blasts[b2].age > 30) blasts.splice(b2, 1); }
    pmx = mouse.x; pmy = mouse.y;
    requestAnimationFrame(tickParticles);
  }
  Object.defineProperty(window, '__parts', { get: function(){ return parts; } });
  canvas.addEventListener('mousemove', function(e){ var r = canvas.getBoundingClientRect(); var nx = e.clientX - r.left, ny = e.clientY - r.top; if (mouse.x > -1000){ var md = Math.hypot(nx - mouse.x, ny - mouse.y); mouse.v = Math.min(30, (mouse.v || 0) * 0.5 + md * 0.5); } mouse.x = nx; mouse.y = ny; });
  canvas.addEventListener('mouseleave', function(){ mouse.x = -9999; mouse.y = -9999; });
  canvas.addEventListener('touchmove', function(e){ var r = canvas.getBoundingClientRect(), t = e.touches[0]; mouse.x = t.clientX - r.left; mouse.y = t.clientY - r.top; }, {passive:true});
  function fireBlast(bx, by, power){
    var R = 260 * (0.7 + power * 0.5);
    for (var i = 0; i < parts.length; i++){ var p = parts[i]; var dx = p.x - bx, dy = p.y - by, d2 = dx * dx + dy * dy;
      if (d2 < R * R){ var d = Math.sqrt(d2) || 1, f = (R - d) / R * 13 * power; p.vx += dx / d * f; p.vy += dy / d * f; } }
    blasts.push({ x: bx, y: by, age: 0, power: power });
    if (window.__pop) window.__pop(power);
  }
  canvas.addEventListener('pointerdown', function(e){ var r = canvas.getBoundingClientRect(); charge = { x: e.clientX - r.left, y: e.clientY - r.top, t0: performance.now() }; });
  canvas.addEventListener('pointerup', function(){ if (!charge) return; var held = performance.now() - charge.t0;
    fireBlast(charge.x, charge.y, Math.min(1.6, 0.55 + held / 900)); charge = null; });
  canvas.addEventListener('pointerleave', function(){ charge = null; });
  buildParticles(); tickParticles();
  var prt; window.addEventListener('resize', function(){ clearTimeout(prt); prt = setTimeout(function(){ buildParticles(); drawDitherField(); }, 200); });

  var heroZoomEl = $('#heroZoom'), heroSub = $('#heroSub'), heroScene = $('#s-hero'), cue = $('.scrollcue'), heroLand = $('#heroLand');
  var zoomStart = null, arrivalZoom = 1;
  function zoomTick(ts){
    if (!zoomStart) zoomStart = ts;
    var t = clamp((ts - zoomStart) / 9000, 0, 1);
    arrivalZoom = 1 + 0.04 * (1 - Math.pow(1 - t, 3));
    if (t < 1) requestAnimationFrame(zoomTick);
  }
  requestAnimationFrame(zoomTick);

  var aboutEl = $('#about'), focusCol = $('#focusCol');
  var flines = $$('.fline'), lineCenters = [], focusTy = 0;
  function measureLines(){
    var colTop = focusCol.offsetTop;
    lineCenters = flines.map(function(l){ return (l.offsetTop - colTop) + l.offsetHeight / 2; });
  }
  measureLines();
  var pubsEl = $('#pubs'), card1 = $('#card1'), card2 = $('#card2'), pubHead = $('#pubHead');
  var projEl = $('#proj'), hTrack = $('#hTrack');
  var closeEl = $('#close'), closeInner = $('#closeInner');
  var expEl = $('#exp'), expZoom = $('#expZoom');

  function onScroll(){
    var vh = window.innerHeight;
    /* 1 — HERO — dive IN: scale grows hard, sub fades early, blur at the end */
    var hp = sceneProgress(heroScene);
    var dive = arrivalZoom + hp * 2.3;
    heroZoomEl.style.transform = 'scale(' + dive + ')';
    heroZoomEl.style.filter = hp > 0.55 ? 'blur(' + ((hp - 0.55) * 20) + 'px)' : 'none';
    heroZoomEl.style.opacity = 1 - clamp((hp - 0.8) / 0.2, 0, 1) * 0.85;
    heroSub.style.opacity = 1 - clamp(hp / 0.28, 0, 1);
    var landT = clamp((hp - 0.76) / 0.2, 0, 1);
    heroLand.style.opacity = landT;
    if (window.__gpuU) window.__gpuU.hero = hp;
    heroLand.style.transform = 'scale(' + (1.14 - landT * 0.14) + ')';
    if (cue) cue.style.opacity = 1 - clamp(hp * 3, 0, 1);
    /* 2 — ABOUT — focus scroll: lines travel through center, off-center lines blur+dim */
    var ap = sceneProgress(aboutEl);
    if (lineCenters.length){
      var travel = lineCenters[lineCenters.length - 1] - lineCenters[0];
      var colTopZero = focusCol.getBoundingClientRect().top - focusTy;
      var want = vh / 2 - colTopZero - lineCenters[0] - ap * travel;
      focusTy = want;
      focusCol.style.transform = 'translateY(' + want + 'px)';
      flines.forEach(function(l){
        var lr = l.getBoundingClientRect();
        var d = clamp(Math.abs((lr.top + lr.height / 2) - vh / 2) / (vh * 0.52), 0, 1);
        l.style.opacity = 1 - d * 0.82;
        l.style.filter = 'blur(' + (d * 3.2) + 'px)';
        l.style.transform = 'scale(' + (1 - d * 0.05) + ')';
      });
    }
    /* 3 — PUBLICATIONS — diagonal arrival + stack */
    var pp = sceneProgress(pubsEl);
    var t = clamp((pp - 0.27) / 0.36, 0, 1);
    var e = 1 - Math.pow(1 - t, 2);
    card1.style.transform = 'translate(calc(-50% - ' + (e * 4) + 'vw), calc(-50% - ' + (e * 3.5) + 'vh)) scale(' + (1 - e * 0.07) + ')';
    card1.style.filter = 'brightness(' + (1 - e * 0.45) + ')';
    card2.style.transform = 'translate(calc(-50% + ' + ((1 - e) * 30) + 'vw), calc(-50% + ' + ((1 - e) * 34) + 'vh)) rotate(' + ((1 - e) * -5) + 'deg)';
    var dv = $('#dissolve1'); if (dv) dv.style.opacity = e * 0.95;
    if (window.__gpuU) window.__gpuU.holo = e;
    pubHead.style.transform = 'translateX(' + (-(1 - clamp(pp / 0.3, 0, 1)) * 12) + 'vw)';
    pubHead.style.opacity = clamp(pp / 0.22, 0, 1) * (1 - clamp((pp - 0.3) / 0.2, 0, 1));
    /* 4 — EXPERIENCE — zoom OUT as the section passes */
    var er = expEl.getBoundingClientRect();
    var ep = clamp((vh * 0.92 - er.top) / Math.max(1, er.height * 0.95), 0, 1);
    expZoom.style.transform = 'scale(' + (1.32 - ep * 0.32) + ')';
    expZoom.style.filter = ep < 0.45 ? 'blur(' + ((0.45 - ep) * 4) + 'px)' : 'none';
    var tl = $('#tl');
    if (tl){
      var tr = tl.getBoundingClientRect();
      var fp = clamp((vh * 0.78 - tr.top) / Math.max(1, tr.height), 0, 1);
      $('#tlFill').style.transform = 'scaleY(' + fp + ')';
    }
    /* 5 — PROJECTS — sideways */
    var jp = sceneProgress(projEl);
    var max = Math.max(0, hTrack.scrollWidth - window.innerWidth * 0.94);
    hTrack.style.transform = 'translateX(' + (-jp * max) + 'px)';
    var pf = $('#hProgFill'); if (pf) pf.style.width = (jp * 100) + '%';
    /* 9 — CLOSING — starts huge/cropped, settles OUT to fit */
    var cp = sceneProgress(closeEl);
    var cs = clamp(cp / 0.62, 0, 1);
    closeInner.style.transform = 'scale(' + (1.6 - cs * 0.6) + ')';
    closeInner.style.opacity = clamp(0.3 + cp * 1.15, 0, 1);
    if (window.__gpuU) window.__gpuU.close = cp;
  }
  var ticking = false;
  window.addEventListener('scroll', function(){
    if (!ticking){ ticking = true; requestAnimationFrame(function(){ onScroll(); ticking = false; }); }
  }, {passive:true});
  window.addEventListener('resize', function(){ measureLines(); onScroll(); });
  onScroll();

  /* timeline items: alternating slide-in */
  var items = $$('.tl-item');
  items.forEach(function(it, i){
    it.style.transform = 'translateX(' + (i % 2 ? 30 : -30) + 'px)';
    it.style.transition = 'transform .65s cubic-bezier(.2,.7,.2,1)';
  });
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){
      if (e.isIntersecting){
        e.target.style.transform = 'translateX(0)';
        e.target.classList.add('lit'); io.unobserve(e.target);
      }
    });
  }, {threshold: 0.35});
  items.forEach(function(it){ io.observe(it); });

  /* counters */
  function countUp(el){
    var target = parseFloat(el.getAttribute('data-count'));
    var dec = parseInt(el.getAttribute('data-decimals') || '0', 10);
    var pre = el.getAttribute('data-prefix') || '', suf = el.getAttribute('data-suffix') || '';
    var t0 = null;
    function step(ts){
      if (!t0) t0 = ts;
      var t = clamp((ts - t0) / 1500, 0, 1);
      var v = target * (1 - Math.pow(1 - t, 3));
      el.innerHTML = pre + v.toFixed(dec) + '<i>' + suf + '</i>';
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var io2 = new IntersectionObserver(function(es){
    es.forEach(function(e){ if (e.isIntersecting){ countUp(e.target); io2.unobserve(e.target); } });
  }, {threshold: 0.6});
  $$('[data-count]').forEach(function(el){ io2.observe(el); });

  /* stats grow + skills cascade */
  var io3 = new IntersectionObserver(function(es){
    es.forEach(function(e){ if (e.isIntersecting){ e.target.classList.add('in'); io3.unobserve(e.target); } });
  }, {threshold: 0.3});
  io3.observe($('#skillsGrid'));
  io3.observe($('#statsGrid'));

  var mItems = 'LLM Research <em>—</em> Software Engineering <em>—</em> ICML 2026 <em>—</em> Agent Systems <em>—</em> UC Santa Cruz <em>—</em> ';
  $('#mtrack').innerHTML = mItems + mItems + mItems + mItems;
})();
</script>
<script>
/* ============ vgpu-style shader layer (WebGPU-first, WebGL fallback) ============
   Effects modeled on the vgpu examples gallery: Black Hole (hero), Lava (close),
   Holographic Card (publications). Same WGSL runs through raw WebGPU here;
   the production build uses the vgpu package (vercel-labs, MIT). */
(function(){
  var U = { hero: 0, close: 0, tunnel: 0, proj: 0 };
  window.__gpuU = U;
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var NOISE_WGSL = [
    'fn hash(p: vec2f) -> f32 { return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453); }',
    'fn noise(p: vec2f) -> f32 { let i = floor(p); let f = fract(p); let s = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash(i), hash(i + vec2f(1, 0)), s.x), mix(hash(i + vec2f(0, 1)), hash(i + vec2f(1, 1)), s.x), s.y); }',
    'fn fbm(p: vec2f) -> f32 { var v = 0.0; var a = 0.5; var q = p;',
    '  for (var i = 0; i < 5; i++) { v += a * noise(q); q *= 2.03; a *= 0.55; } return v; }'
  ].join('\\n');
  var HEAD_WGSL = 'struct U { time: f32, prog: f32, res: vec2f, center: vec2f };\\n@group(0) @binding(0) var<uniform> u: U;\\n' + NOISE_WGSL + '\\n@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { var p = array<vec2f, 3>(vec2f(-1, -1), vec2f(3, -1), vec2f(-1, 3)); return vec4f(p[i], 0, 1); }\\n';

  var WGSL_HOLE = HEAD_WGSL + [
    '@fragment fn fs(@builtin(position) fc: vec4f) -> @location(0) vec4f {',
    '  var uv = (fc.xy * 2.0 - u.res) / u.res.y;',
    '  let c = (u.center * 2.0 - u.res) / u.res.y;',
    '  uv -= c; uv *= 2.05 * (1.0 - 0.45 * u.prog);',
    '  let r = length(uv); let ang = atan2(uv.y, uv.x);',
    '  let swirl = 0.5 / (r + 0.22) + u.prog * 1.6;',
    '  let a = ang + swirl + u.time * 0.05;',
    '  let sp = vec2f(cos(a), sin(a)) * r;',
    '  let streak = fbm(vec2f(cos(a), sin(a)) * 2.5 + vec2f(r * 6.0 - u.time * 0.3));',
    '  let turb = fbm(sp * 3.0 + vec2f(u.time * 0.06, -u.time * 0.04));',
    '  let band = exp(-abs(r - 0.46) * 5.5);',
    '  var disk = band * (0.25 + 0.75 * streak) * (0.5 + 0.6 * turb);',
    '  disk *= smoothstep(0.10, 0.30, r);',
    '  let dop = 1.0 + 0.55 * cos(a - 1.1) * smoothstep(0.15, 0.45, r) * (1.0 - smoothstep(0.5, 0.85, r));',
    '  disk *= dop;',
    '  let ring = exp(-abs(r - 0.185) * 42.0) * 0.8;',
    '  let glow = 0.05 / (r + 0.06);',
    '  var col = vec3f(0.0);',
    '  col += vec3f(0.05, 0.35, 0.65) * disk * 0.45;',
    '  col += vec3f(0.22, 0.72, 0.98) * disk * disk * 0.8;',
    '  col += vec3f(0.95, 0.99, 1.0) * ring * (0.5 + 0.5 * streak);',
    '  col += vec3f(0.10, 0.45, 0.80) * glow * band * 0.5;',
    '  col *= smoothstep(0.115, 0.165, r);',
    '  let cell = vec2f(a * 6.366, r * 30.0 - u.prog * 26.0 - u.time * 0.25);',
    '  let star = step(0.992, hash(floor(cell))) * (0.35 + 0.65 * u.prog) * smoothstep(0.95, 0.35, r) * smoothstep(0.06, 0.2, r);',
    '  col += vec3f(0.8, 0.9, 1.0) * star * 0.85;',
    '  col += vec3f(0.031, 0.039, 0.063);',
    '  return vec4f(col, 1.0); }'
  ].join('\\n');

  var WGSL_LAVA = HEAD_WGSL + [
    '@fragment fn fs(@builtin(position) fc: vec4f) -> @location(0) vec4f {',
    '  let uv = fc.xy / u.res;',
    '  var p = uv * vec2f(3.0, 2.0);',
    '  let t = u.time * 0.05;',
    '  p.y -= t * (0.6 + u.prog * 0.8);',
    '  let q = fbm(p + vec2f(0.0, t * 0.7));',
    '  let r2 = fbm(p + q * 1.7 + vec2f(1.7, 9.2) + vec2f(0.0, t));',
    '  var col = mix(vec3f(0.016, 0.023, 0.043), vec3f(0.03, 0.16, 0.30), clamp(r2 * 1.2, 0.0, 1.0));',
    '  col = mix(col, vec3f(0.10, 0.45, 0.75), smoothstep(0.45, 0.75, r2));',
    '  col = mix(col, vec3f(0.55, 0.85, 1.0), smoothstep(0.72, 0.95, r2));',
    '  let vein = smoothstep(0.48, 0.50, r2) * (1.0 - smoothstep(0.50, 0.54, r2));',
    '  col += vec3f(0.6, 0.9, 1.0) * vein * 0.35;',
    '  let vig = 1.0 - 0.35 * length(uv - vec2f(0.5));',
    '  return vec4f(col * vig * 0.34, 1.0); }'
  ].join('\\n');

  var NOISE_GLSL = [
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float noise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); vec2 s = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash(i), hash(i + vec2(1, 0)), s.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), s.x), s.y); }',
    'float fbm(vec2 p){ float v = 0.0; float a = 0.5; for(int i = 0; i < 5; i++){ v += a * noise(p); p *= 2.03; a *= 0.55; } return v; }'
  ].join('\\n');
  var HEAD_GLSL = 'precision highp float;\\nuniform float u_time; uniform float u_prog; uniform vec2 u_res; uniform vec2 u_center;\\n' + NOISE_GLSL + '\\n';

  var GLSL_HOLE = HEAD_GLSL + [
    'void main(){',
    '  vec2 fc = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);',
    '  vec2 uv = (fc * 2.0 - u_res) / u_res.y;',
    '  vec2 c = (u_center * 2.0 - u_res) / u_res.y;',
    '  uv -= c; uv *= 2.05 * (1.0 - 0.45 * u_prog);',
    '  float r = length(uv); float ang = atan(uv.y, uv.x);',
    '  float swirl = 0.5 / (r + 0.22) + u_prog * 1.6;',
    '  float a = ang + swirl + u_time * 0.05;',
    '  vec2 sp = vec2(cos(a), sin(a)) * r;',
    '  float streak = fbm(vec2(cos(a), sin(a)) * 2.5 + vec2(r * 6.0 - u_time * 0.3));',
    '  float turb = fbm(sp * 3.0 + vec2(u_time * 0.06, -u_time * 0.04));',
    '  float band = exp(-abs(r - 0.46) * 5.5);',
    '  float disk = band * (0.25 + 0.75 * streak) * (0.5 + 0.6 * turb);',
    '  disk *= smoothstep(0.10, 0.30, r);',
    '  float dop = 1.0 + 0.55 * cos(a - 1.1) * smoothstep(0.15, 0.45, r) * (1.0 - smoothstep(0.5, 0.85, r));',
    '  disk *= dop;',
    '  float ring = exp(-abs(r - 0.185) * 42.0) * 0.8;',
    '  float glow = 0.05 / (r + 0.06);',
    '  vec3 col = vec3(0.0);',
    '  col += vec3(0.05, 0.35, 0.65) * disk * 0.45;',
    '  col += vec3(0.22, 0.72, 0.98) * disk * disk * 0.8;',
    '  col += vec3(0.95, 0.99, 1.0) * ring * (0.5 + 0.5 * streak);',
    '  col += vec3(0.10, 0.45, 0.80) * glow * band * 0.5;',
    '  col *= smoothstep(0.115, 0.165, r);',
    '  vec2 cell = vec2(a * 6.366, r * 30.0 - u_prog * 26.0 - u_time * 0.25);',
    '  float star = step(0.992, hash(floor(cell))) * (0.35 + 0.65 * u_prog) * smoothstep(0.95, 0.35, r) * smoothstep(0.06, 0.2, r);',
    '  col += vec3(0.8, 0.9, 1.0) * star * 0.85;',
    '  col += vec3(0.031, 0.039, 0.063);',
    '  gl_FragColor = vec4(col, 1.0); }'
  ].join('\\n');

  var GLSL_LAVA = HEAD_GLSL + [
    'void main(){',
    '  vec2 fc = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);',
    '  vec2 uv = fc / u_res;',
    '  vec2 p = uv * vec2(3.0, 2.0);',
    '  float t = u_time * 0.05;',
    '  p.y -= t * (0.6 + u_prog * 0.8);',
    '  float q = fbm(p + vec2(0.0, t * 0.7));',
    '  float r2 = fbm(p + q * 1.7 + vec2(1.7, 9.2) + vec2(0.0, t));',
    '  vec3 col = mix(vec3(0.016, 0.023, 0.043), vec3(0.03, 0.16, 0.30), clamp(r2 * 1.2, 0.0, 1.0));',
    '  col = mix(col, vec3(0.10, 0.45, 0.75), smoothstep(0.45, 0.75, r2));',
    '  col = mix(col, vec3(0.55, 0.85, 1.0), smoothstep(0.72, 0.95, r2));',
    '  float vein = smoothstep(0.48, 0.50, r2) * (1.0 - smoothstep(0.50, 0.54, r2));',
    '  col += vec3(0.6, 0.9, 1.0) * vein * 0.35;',
    '  float vig = 1.0 - 0.35 * length(uv - vec2(0.5));',
    '  gl_FragColor = vec4(col * vig * 0.34, 1.0); }'
  ].join('\\n');

  function watchVis(canvas, setRunning){
    new IntersectionObserver(function(en){ setRunning(en[0].isIntersecting); }).observe(canvas);
  }

  async function webgpu(canvas, wgsl, getProg, centerFn){
    if (!navigator.gpu) return false;
    try {
      var adapter = await navigator.gpu.requestAdapter();
      if (!adapter) return false;
      var device = await adapter.requestDevice();
      var ctx = canvas.getContext('webgpu');
      if (!ctx) return false;
      var fmt = navigator.gpu.getPreferredCanvasFormat();
      function size(){
        var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.max(2, Math.round(canvas.clientWidth * dpr * 0.55));
        canvas.height = Math.max(2, Math.round(canvas.clientHeight * dpr * 0.55));
        ctx.configure({ device: device, format: fmt, alphaMode: 'opaque' });
      }
      size();
      var module = device.createShaderModule({ code: wgsl });
      var info = await module.getCompilationInfo();
      if (info.messages.some(function(m){ return m.type === 'error'; })) return false;
      var pipe = device.createRenderPipeline({ layout: 'auto',
        vertex: { module: module, entryPoint: 'vs' },
        fragment: { module: module, entryPoint: 'fs', targets: [{ format: fmt }] },
        primitive: { topology: 'triangle-list' } });
      var ubuf = device.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
      var bind = device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: ubuf } }] });
      var data = new Float32Array(8);
      var t0 = performance.now(), running = true;
      function frame(){
        if (!running) return;
        var t = RM ? 0 : (performance.now() - t0) / 1000;
        var ctr = centerFn(canvas), k = canvas.width / Math.max(1, canvas.clientWidth);
        data[0] = t; data[1] = getProg(); data[2] = canvas.width; data[3] = canvas.height; data[4] = ctr.x * k; data[5] = ctr.y * k;
        device.queue.writeBuffer(ubuf, 0, data);
        var enc = device.createCommandEncoder();
        var pass = enc.beginRenderPass({ colorAttachments: [{ view: ctx.getCurrentTexture().createView(), loadOp: 'clear', clearValue: { r: 0, g: 0, b: 0, a: 1 }, storeOp: 'store' }] });
        pass.setPipeline(pipe); pass.setBindGroup(0, bind); pass.draw(3); pass.end();
        device.queue.submit([enc.finish()]);
        if (!RM) requestAnimationFrame(frame);
      }
      watchVis(canvas, function(v){ if (v && !running){ running = true; requestAnimationFrame(frame); } else if (!v) running = false; });
      window.addEventListener('resize', size);
      requestAnimationFrame(frame);
      canvas.dataset.engine = 'webgpu';
      return true;
    } catch (e) { return false; }
  }

  function webgl(canvas, glsl, getProg, centerFn){
    var gl = canvas.getContext('webgl', { antialias: false });
    if (!gl) return false;
    function sh(type, src){ var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var vs = sh(gl.VERTEX_SHADER, 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }');
    var fs = sh(gl.FRAGMENT_SHADER, glsl);
    if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) return false;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var uT = gl.getUniformLocation(prog, 'u_time'), uP = gl.getUniformLocation(prog, 'u_prog'),
        uR = gl.getUniformLocation(prog, 'u_res'), uC = gl.getUniformLocation(prog, 'u_center');
    function size(){
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(2, Math.round(canvas.clientWidth * dpr * 0.55));
      canvas.height = Math.max(2, Math.round(canvas.clientHeight * dpr * 0.55));
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    size(); window.addEventListener('resize', size);
    var t0 = performance.now(), running = true;
    function frame(){
      if (!running) return;
      var t = RM ? 0 : (performance.now() - t0) / 1000;
      var ctr = centerFn(canvas), k = canvas.width / Math.max(1, canvas.clientWidth);
      gl.uniform1f(uT, t); gl.uniform1f(uP, getProg());
      gl.uniform2f(uR, canvas.width, canvas.height); gl.uniform2f(uC, ctr.x * k, ctr.y * k);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!RM) requestAnimationFrame(frame);
    }
    watchVis(canvas, function(v){ if (v && !running){ running = true; requestAnimationFrame(frame); } else if (!v) running = false; });
    requestAnimationFrame(frame);
    canvas.dataset.engine = 'webgl';
    return true;
  }

  var WGSL_TUNNEL = HEAD_WGSL + [
    '@fragment fn fs(@builtin(position) fc: vec4f) -> @location(0) vec4f {',
    '  var uv = (fc.xy * 2.0 - u.res) / u.res.y;',
    '  let r = length(uv); let a = atan2(uv.y, uv.x);',
    '  let depth = 1.0 / (r + 0.14);',
    '  let z = depth * 0.8 + u.prog * 9.0 + u.time * 0.4;',
    '  let wall = fbm(vec2f(a * 2.2, z * 1.4));',
    '  let wall2 = fbm(vec2f(a * 4.5 + 7.0, z * 3.0 - u.time * 0.2));',
    '  let rings = 0.5 + 0.5 * sin(z * 14.0);',
    '  var col = vec3f(0.02, 0.05, 0.10);',
    '  let seam = 1.0 - 0.75 * smoothstep(2.6, 3.13, abs(a));',
    '  col += vec3f(0.05, 0.35, 0.65) * wall * 0.95 * seam;',
    '  col += vec3f(0.22, 0.72, 0.98) * wall2 * wall * 0.75 * seam;',
    '  col += vec3f(0.55, 0.85, 1.0) * pow(rings, 6.0) * wall * 0.8 * seam;',
    '  col += vec3f(0.35, 0.75, 1.0) * exp(-r * 2.6) * (0.5 + 0.5 * wall2);',
    '  col *= smoothstep(1.6, 0.55, r);',
    '  col += vec3f(0.012, 0.016, 0.027);',
    '  return vec4f(col, 1.0); }'
  ].join('\\n');

  var GLSL_TUNNEL = HEAD_GLSL + [
    'void main(){',
    '  vec2 fc = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);',
    '  vec2 uv = (fc * 2.0 - u_res) / u_res.y;',
    '  float r = length(uv); float a = atan(uv.y, uv.x);',
    '  float depth = 1.0 / (r + 0.14);',
    '  float z = depth * 0.8 + u_prog * 9.0 + u_time * 0.4;',
    '  float wall = fbm(vec2(a * 2.2, z * 1.4));',
    '  float wall2 = fbm(vec2(a * 4.5 + 7.0, z * 3.0 - u_time * 0.2));',
    '  float rings = 0.5 + 0.5 * sin(z * 14.0);',
    '  vec3 col = vec3(0.02, 0.05, 0.10);',
    '  float seam = 1.0 - 0.75 * smoothstep(2.6, 3.13, abs(a));',
    '  col += vec3(0.05, 0.35, 0.65) * wall * 0.95 * seam;',
    '  col += vec3(0.22, 0.72, 0.98) * wall2 * wall * 0.75 * seam;',
    '  col += vec3(0.55, 0.85, 1.0) * pow(rings, 6.0) * wall * 0.8 * seam;',
    '  col += vec3(0.35, 0.75, 1.0) * exp(-r * 2.6) * (0.5 + 0.5 * wall2);',
    '  col *= smoothstep(1.6, 0.55, r);',
    '  col += vec3(0.012, 0.016, 0.027);',
    '  gl_FragColor = vec4(col, 1.0); }'
  ].join('\\n');

  var WGSL_FLOW = HEAD_WGSL + [
    '@fragment fn fs(@builtin(position) fc: vec4f) -> @location(0) vec4f {',
    '  let uv = fc.xy / u.res;',
    '  var p = uv * vec2f(5.5, 3.2);',
    '  let f = fbm(p + vec2f(-u.time * 0.07 - u.prog * 2.4, u.time * 0.03));',
    '  let f2 = fbm(p * 2.1 + vec2f(-u.time * 0.12 - u.prog * 4.0, 3.7));',
    '  var col = vec3f(0.043, 0.055, 0.078);',
    '  col += vec3f(0.05, 0.30, 0.55) * smoothstep(0.42, 0.78, f) * 0.32;',
    '  col += vec3f(0.30, 0.75, 1.0) * smoothstep(0.62, 0.92, f2) * 0.18;',
    '  return vec4f(col, 1.0); }'
  ].join('\\n');

  var GLSL_FLOW = HEAD_GLSL + [
    'void main(){',
    '  vec2 fc = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);',
    '  vec2 uv = fc / u_res;',
    '  vec2 p = uv * vec2(5.5, 3.2);',
    '  float f = fbm(p + vec2(-u_time * 0.07 - u_prog * 2.4, u_time * 0.03));',
    '  float f2 = fbm(p * 2.1 + vec2(-u_time * 0.12 - u_prog * 4.0, 3.7));',
    '  vec3 col = vec3(0.043, 0.055, 0.078);',
    '  col += vec3(0.05, 0.30, 0.55) * smoothstep(0.42, 0.78, f) * 0.32;',
    '  col += vec3(0.30, 0.75, 1.0) * smoothstep(0.62, 0.92, f2) * 0.18;',
    '  gl_FragColor = vec4(col, 1.0); }'
  ].join('\\n');

  var heroCenter = function(cv){
    var w = cv.clientWidth, h = cv.clientHeight;
    return { x: Math.max(24, (w - 1080) / 2 + 24) + Math.min(w * 0.30, 300), y: h * 0.37 };
  };
  var origin = function(){ return { x: 0, y: 0 }; };

  (async function(){
    var tunC = document.getElementById('gpuTunnel');
    if (tunC) {
      var okT = await webgpu(tunC, WGSL_TUNNEL, function(){ return U.tunnel; }, origin);
      if (!okT) webgl(tunC, GLSL_TUNNEL, function(){ return U.tunnel; }, origin);
    }
    /* scroll12: #gpuFlow is owned by the vgpu fluid engine (engine12) */
  })();

  var tunEl = document.getElementById('tunnel'), tunText = document.getElementById('tunnelText'), projElG = document.getElementById('proj');
  function spOf(el){ var r = el.getBoundingClientRect(); return Math.max(0, Math.min(1, (window.innerHeight - r.top) / el.offsetHeight)); }
  function gpuScroll(){
    if (tunEl) {
      var tp = spOf(tunEl);
      U.tunnel = tp;
      if (tunText) {
        var fadeIn = Math.max(0, Math.min(1, (tp - 0.05) / 0.18));
        var fadeOut = 1 - Math.max(0, Math.min(1, (tp - 0.80) / 0.16));
        tunText.style.opacity = fadeIn * fadeOut;
        tunText.style.transform = 'scale(' + (0.92 + tp * 0.14) + ')';
      }
    }
    if (projElG) U.proj = spOf(projElG);
  }
  window.addEventListener('scroll', gpuScroll, { passive: true });
  gpuScroll();
})();
</script>

<script>
/* ===== Real vgpu gallery assets — vercel-labs/vgpu (MIT) =====
   Black Hole: the gallery's raymarched geodesic shader + its HDR bloom chain
   (bright-pass, 4 blur passes, ACES composite), verbatim WGSL on WebGPU,
   GLSL ES 3.00 port (same math) on WebGL2.
   Closing lava: the three-tsl lava material's live core (blackbody ramp +
   lavaGlow over the repo's 3D noise stack), evaluated fullscreen.
   Card sheen: the holographic-card's diffraction-grating core
   (wavelengthColor / diffraction / pearlColor / etchedPhase), verbatim. */
(function(){
'use strict';
var S = {\"hole_scene_wgsl\": \"struct Params {\\n  resolution: vec2f,\\n  pointer: vec2f,\\n  time: f32,\\n}\\n\\n@group(0) @binding(0) var<uniform> params: Params;\\n\\nconst PI: f32 = 3.14159265359;\\nconst HORIZON: f32 = 1.0;\\nconst ISCO: f32 = 3.0;\\nconst DISK_OUTER: f32 = 9.5;\\n\\nfn hash21(p: vec2f) -> f32 {\\n  var q = fract(p * vec2f(123.34, 456.21));\\n  q += vec2f(dot(q, q + vec2f(45.32)));\\n  return fract(q.x * q.y);\\n}\\n\\nfn noise(p: vec2f) -> f32 {\\n  let i = floor(p);\\n  let f = fract(p);\\n  let u = f * f * (3.0 - 2.0 * f);\\n  return mix(mix(hash21(i), hash21(i + vec2f(1.0, 0.0)), u.x),\\n             mix(hash21(i + vec2f(0.0, 1.0)), hash21(i + vec2f(1.0, 1.0)), u.x), u.y);\\n}\\n\\nfn fbm(p0: vec2f) -> f32 {\\n  var p = p0;\\n  var value = 0.0;\\n  var amplitude = 0.5;\\n  for (var i = 0; i < 4; i++) {\\n    value += amplitude * noise(p);\\n    p = mat2x2f(1.6, 1.2, -1.2, 1.6) * p;\\n    amplitude *= 0.5;\\n  }\\n  return value;\\n}\\n\\nfn geodesicAcceleration(position: vec3f, velocity: vec3f) -> vec3f {\\n  let r2 = dot(position, position);\\n  let angularMomentum = cross(position, velocity);\\n  let h2 = dot(angularMomentum, angularMomentum);\\n  return -1.5 * h2 * position / (r2 * r2 * sqrt(r2));\\n}\\n\\nfn starField(direction: vec3f) -> vec3f {\\n  let d = normalize(direction);\\n  let spherical = vec2f(atan2(d.z, d.x) / (2.0 * PI), asin(clamp(d.y, -1.0, 1.0)) / PI);\\n  let grid = spherical * vec2f(720.0, 360.0);\\n  let cell = floor(grid);\\n  let local = fract(grid) - 0.5;\\n  let seed = hash21(cell);\\n  let radius = mix(0.02, 0.07, seed * seed);\\n  let point = smoothstep(radius, 0.0, length(local)) * step(0.986, seed);\\n  let glow = smoothstep(radius * 4.0, 0.0, length(local)) * step(0.997, seed) * 0.35;\\n  let temperature = hash21(cell + vec2f(17.0, 29.0));\\n  let tint = mix(vec3f(0.48, 0.65, 1.0), vec3f(1.0, 0.72, 0.42), temperature);\\n  return tint * (point * (1.5 + seed * 3.0) + glow);\\n}\\n\\nfn volumeSample(point: vec3f, rayVelocity: vec3f) -> vec4f {\\n  let radius = length(point.xz);\\n  let height = abs(point.y);\\n  if (radius <= ISCO || radius >= DISK_OUTER || height > 0.42) { return vec4f(0.0); }\\n\\n  // Rotated Cartesian turbulence avoids a polar branch-cut seam.\\n  let omega = 0.42 / pow(radius, 1.5);\\n  let swirl = 2.2 * log(radius);\\n  let ang = params.time * omega + swirl;\\n  let c = cos(ang);\\n  let s = sin(ang);\\n  let rc = vec2f(c * point.x - s * point.z, s * point.x + c * point.z);\\n  let broad = fbm(rc * 0.9 + vec2f(0.0, params.time * 0.02));\\n  let detail = fbm(rc * 2.6 + broad * 1.5);\\n  let rings = 0.5 + 0.5 * sin(radius * 8.5 + broad * 6.0);\\n  let clumps = smoothstep(0.26, 0.84, broad * 0.72 + detail * 0.46 + rings * 0.22);\\n\\n  let thickness = mix(0.05, 0.24, smoothstep(ISCO, DISK_OUTER, radius));\\n  let vertical = exp(-pow(height / thickness, 2.0) * 3.4);\\n  let innerFade = smoothstep(ISCO, ISCO + 0.45, radius);\\n  let outerFade = 1.0 - smoothstep(DISK_OUTER - 2.4, DISK_OUTER, radius);\\n  let radial = (DISK_OUTER - radius) / (DISK_OUTER - ISCO);\\n  let radialFalloff = pow(radial, 0.36);\\n  let density = vertical * innerFade * outerFade * radialFalloff * clumps;\\n\\n  let heat = pow(radial, 1.35);\\n  var thermal = mix(vec3f(0.55, 0.14, 0.03), vec3f(1.0, 0.55, 0.16), smoothstep(0.05, 0.55, heat));\\n  thermal = mix(thermal, vec3f(1.0, 0.94, 0.82), pow(heat, 2.4));\\n\\n  let tangent = normalize(vec3f(-point.z, 0.0, point.x));\\n  let orbitalSpeed = min(0.64, 0.94 / sqrt(max(radius - HORIZON, 0.25)));\\n  let towardObserver = dot(tangent, -normalize(rayVelocity));\\n  // Gentle Doppler beaming keeps the threshold bloom nearly symmetric.\\n  let doppler = pow(clamp(1.0 / (1.0 - orbitalSpeed * towardObserver), 0.72, 1.55), 1.5);\\n  let gravitationalRedshift = sqrt(1.0 - HORIZON / radius);\\n  let emission = thermal * density * doppler * gravitationalRedshift * 9.5;\\n  return vec4f(emission, density * 2.1);\\n}\\n\\n@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {\\n  let aspect = params.resolution.x / params.resolution.y;\\n  let screen = (uv * 2.0 - 1.0) * vec2f(aspect, 1.0);\\n\\n  let yaw = params.pointer.x;\\n  let pitch = clamp(params.pointer.y, -1.319, 1.319);\\n  let orbitRadius = 21.0;\\n  let cameraPosition = vec3f(\\n    sin(yaw) * cos(pitch) * orbitRadius,\\n    sin(pitch) * orbitRadius,\\n    cos(yaw) * cos(pitch) * orbitRadius,\\n  );\\n  let forward = normalize(-cameraPosition);\\n  let right = normalize(cross(forward, vec3f(0.0, 1.0, 0.0)));\\n  let up = cross(right, forward);\\n\\n  var position = cameraPosition;\\n  var velocity = normalize(forward * 1.72 + right * screen.x + up * screen.y);\\n  var accumulated = vec3f(0.0);\\n  var transmittance = 1.0;\\n  var escaped = false;\\n\\n  for (var stepIndex = 0; stepIndex < 256; stepIndex++) {\\n    let radius = length(position);\\n    if (radius < HORIZON * 1.015) { break; }\\n    if (radius > 24.0 && stepIndex > 24 && dot(position, velocity) > 0.0) {\\n      escaped = true; break;\\n    }\\n\\n    // Step finer near the horizon where the geodesic curves hardest.\\n    var stepSize = clamp((radius - HORIZON) * 0.07, 0.016, 0.24);\\n\\n    // Cap steps near the thin disk so rays cannot skip its slab.\\n    let rxz = length(position.xz);\\n    if (rxz > ISCO - 0.6 && rxz < DISK_OUTER + 0.6) {\\n      let slab = mix(0.05, 0.24, smoothstep(ISCO, DISK_OUTER, rxz));\\n      let vy = max(abs(velocity.y), 0.001);\\n      let band = slab * 3.0;\\n      let ay = abs(position.y);\\n      if (ay < band) {\\n        stepSize = min(stepSize, (slab * 0.4) / vy);\\n      } else if (position.y * velocity.y < 0.0) {\\n        stepSize = min(stepSize, (ay - band) / vy);\\n      }\\n      stepSize = max(stepSize, 0.004);\\n    }\\n\\n    let previousPosition = position;\\n\\n    let acceleration0 = geodesicAcceleration(position, velocity);\\n    velocity += acceleration0 * (0.5 * stepSize);\\n    position += velocity * stepSize;\\n    let acceleration1 = geodesicAcceleration(position, velocity);\\n    velocity += acceleration1 * (0.5 * stepSize);\\n    velocity = normalize(velocity);\\n\\n    let samplePoint = mix(previousPosition, position, 0.5);\\n    let volume = volumeSample(samplePoint, velocity);\\n    if (volume.a > 0.0001 && transmittance > 0.008) {\\n      let opticalDepth = volume.a * stepSize;\\n      let absorbed = 1.0 - exp(-opticalDepth);\\n      accumulated += volume.rgb * transmittance * absorbed / max(volume.a, 0.001);\\n      transmittance *= exp(-opticalDepth);\\n    }\\n  }\\n\\n  if (escaped) { accumulated += starField(velocity) * transmittance; }\\n\\n  // Linear HDR output; tone mapping and bloom happen in the post pipeline.\\n  return vec4f(accumulated, 1.0);\\n}\\n\", \"hole_scene_glsl\": \"#version 300 es\\nprecision highp float;\\nprecision highp int;\\nstruct Params { vec2 resolution; vec2 pointer; float time; };\\nuniform Params params;\\nconst float PI = 3.14159265359;\\nconst float HORIZON = 1.0;\\nconst float ISCO = 3.0;\\nconst float DISK_OUTER = 9.5;\\nfloat hash21(vec2 p);\\nfloat noise(vec2 p);\\nfloat fbm(vec2 p0);\\nvec3 geodesicAcceleration(vec3 position, vec3 velocity);\\nvec3 starField(vec3 direction);\\nvec4 volumeSample(vec3 point, vec3 rayVelocity);\\nvec4 fs_main_impl(vec2 uv);\\nfloat hash21(vec2 p) {\\n  vec2 q = fract(p * vec2(123.34, 456.21));\\n  q += vec2(dot(q, q + vec2(45.32)));\\n  return fract(q.x * q.y);\\n}\\nfloat noise(vec2 p) {\\n  vec2 i = floor(p);\\n  vec2 f = fract(p);\\n  vec2 u = f * f * (3.0 - 2.0 * f);\\n  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);\\n}\\nfloat fbm(vec2 p0) {\\n  vec2 p = p0;\\n  float value = 0.0;\\n  float amplitude = 0.5;\\n  for (int i = 0; i < 4; i++) {\\n    value += amplitude * noise(p);\\n    p = mat2(1.6, 1.2, -1.2, 1.6) * p;\\n    amplitude *= 0.5;\\n  }\\n  return value;\\n}\\nvec3 geodesicAcceleration(vec3 position, vec3 velocity) {\\n  float r2 = dot(position, position);\\n  vec3 angularMomentum = cross(position, velocity);\\n  float h2 = dot(angularMomentum, angularMomentum);\\n  return -1.5 * h2 * position / (r2 * r2 * sqrt(r2));\\n}\\nvec3 starField(vec3 direction) {\\n  vec3 d = normalize(direction);\\n  vec2 spherical = vec2(atan(d.z, d.x) / (2.0 * PI), asin(clamp(d.y, -1.0, 1.0)) / PI);\\n  vec2 grid = spherical * vec2(720.0, 360.0);\\n  vec2 cell = floor(grid);\\n  vec2 local = fract(grid) - 0.5;\\n  float seed = hash21(cell);\\n  float radius = mix(0.02, 0.07, seed * seed);\\n  float point = smoothstep(radius, 0.0, length(local)) * step(0.986, seed);\\n  float glow = smoothstep(radius * 4.0, 0.0, length(local)) * step(0.997, seed) * 0.35;\\n  float temperature = hash21(cell + vec2(17.0, 29.0));\\n  vec3 tint = mix(vec3(0.48, 0.65, 1.0), vec3(1.0, 0.72, 0.42), temperature);\\n  return tint * (point * (1.5 + seed * 3.0) + glow);\\n}\\nvec4 volumeSample(vec3 point, vec3 rayVelocity) {\\n  float radius = length(point.xz);\\n  float height = abs(point.y);\\n  if (radius <= ISCO || radius >= DISK_OUTER || height > 0.42) { return vec4(0.0); }\\n  float omega = 0.42 / pow(radius, 1.5);\\n  float swirl = 2.2 * log(radius);\\n  float ang = params.time * omega + swirl;\\n  float c = cos(ang);\\n  float s = sin(ang);\\n  vec2 rc = vec2(c * point.x - s * point.z, s * point.x + c * point.z);\\n  float broad = fbm(rc * 0.9 + vec2(0.0, params.time * 0.02));\\n  float detail = fbm(rc * 2.6 + broad * 1.5);\\n  float rings = 0.5 + 0.5 * sin(radius * 8.5 + broad * 6.0);\\n  float clumps = smoothstep(0.26, 0.84, broad * 0.72 + detail * 0.46 + rings * 0.22);\\n  float thickness = mix(0.05, 0.24, smoothstep(ISCO, DISK_OUTER, radius));\\n  float vertical = exp(-pow(height / thickness, 2.0) * 3.4);\\n  float innerFade = smoothstep(ISCO, ISCO + 0.45, radius);\\n  float outerFade = 1.0 - smoothstep(DISK_OUTER - 2.4, DISK_OUTER, radius);\\n  float radial = (DISK_OUTER - radius) / (DISK_OUTER - ISCO);\\n  float radialFalloff = pow(radial, 0.36);\\n  float density = vertical * innerFade * outerFade * radialFalloff * clumps;\\n  float heat = pow(radial, 1.35);\\n  vec3 thermal = mix(vec3(0.55, 0.14, 0.03), vec3(1.0, 0.55, 0.16), smoothstep(0.05, 0.55, heat));\\n  thermal = mix(thermal, vec3(1.0, 0.94, 0.82), pow(heat, 2.4));\\n  vec3 tangent = normalize(vec3(-point.z, 0.0, point.x));\\n  float orbitalSpeed = min(0.64, 0.94 / sqrt(max(radius - HORIZON, 0.25)));\\n  float towardObserver = dot(tangent, -normalize(rayVelocity));\\n  float doppler = pow(clamp(1.0 / (1.0 - orbitalSpeed * towardObserver), 0.72, 1.55), 1.5);\\n  float gravitationalRedshift = sqrt(1.0 - HORIZON / radius);\\n  vec3 emission = thermal * density * doppler * gravitationalRedshift * 9.5;\\n  return vec4(emission, density * 2.1);\\n}\\nvec4 fs_main_impl(vec2 uv) {\\n  float aspect = params.resolution.x / params.resolution.y;\\n  vec2 screen = (uv * 2.0 - 1.0) * vec2(aspect, 1.0);\\n  float yaw = params.pointer.x;\\n  float pitch = clamp(params.pointer.y, -1.319, 1.319);\\n  float orbitRadius = 21.0;\\n  vec3 cameraPosition = vec3( sin(yaw) * cos(pitch) * orbitRadius, sin(pitch) * orbitRadius, cos(yaw) * cos(pitch) * orbitRadius);\\n  vec3 forward = normalize(-cameraPosition);\\n  vec3 right = normalize(cross(forward, vec3(0.0, 1.0, 0.0)));\\n  vec3 up = cross(right, forward);\\n  vec3 position = cameraPosition;\\n  vec3 velocity = normalize(forward * 1.72 + right * screen.x + up * screen.y);\\n  vec3 accumulated = vec3(0.0);\\n  float transmittance = 1.0;\\n  bool escaped = false;\\n  for (int stepIndex = 0; stepIndex < 256; stepIndex++) {\\n    float radius = length(position);\\n    if (radius < HORIZON * 1.015) { break; }\\n    if (radius > 24.0 && stepIndex > 24 && dot(position, velocity) > 0.0) {\\n      escaped = true; break;\\n    }\\n    float stepSize = clamp((radius - HORIZON) * 0.07, 0.016, 0.24);\\n    float rxz = length(position.xz);\\n    if (rxz > ISCO - 0.6 && rxz < DISK_OUTER + 0.6) {\\n      float slab = mix(0.05, 0.24, smoothstep(ISCO, DISK_OUTER, rxz));\\n      float vy = max(abs(velocity.y), 0.001);\\n      float band = slab * 3.0;\\n      float ay = abs(position.y);\\n      if (ay < band) {\\n        stepSize = min(stepSize, (slab * 0.4) / vy);\\n      } else if (position.y * velocity.y < 0.0) {\\n        stepSize = min(stepSize, (ay - band) / vy);\\n      }\\n      stepSize = max(stepSize, 0.004);\\n    }\\n    vec3 previousPosition = position;\\n    vec3 acceleration0 = geodesicAcceleration(position, velocity);\\n    velocity += acceleration0 * (0.5 * stepSize);\\n    position += velocity * stepSize;\\n    vec3 acceleration1 = geodesicAcceleration(position, velocity);\\n    velocity += acceleration1 * (0.5 * stepSize);\\n    velocity = normalize(velocity);\\n    vec3 samplePoint = mix(previousPosition, position, 0.5);\\n    vec4 volume = volumeSample(samplePoint, velocity);\\n    if (volume.a > 0.0001 && transmittance > 0.008) {\\n      float opticalDepth = volume.a * stepSize;\\n      float absorbed = 1.0 - exp(-opticalDepth);\\n      accumulated += volume.rgb * transmittance * absorbed / max(volume.a, 0.001);\\n      transmittance *= exp(-opticalDepth);\\n    }\\n  }\\n  if (escaped) { accumulated += starField(velocity) * transmittance; }\\n  return vec4(accumulated, 1.0);\\n}\\nin vec2 vUv;\\nout vec4 fragOut;\\nvoid main() { fragOut = fs_main_impl(vUv); }\", \"hole_bright_wgsl\": \"@group(0) @binding(0) var src: texture_2d<f32>;\\n@group(0) @binding(1) var samp: sampler;\\n\\n@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {\\n  let color = textureSampleLevel(src, samp, uv, 0.0).rgb;\\n  let luminance = dot(color, vec3f(0.2126, 0.7152, 0.0722));\\n  // Quadratic soft knee around the threshold for smooth highlight roll-in.\\n  let knee = 0.6;\\n  let soft = clamp((luminance - 1.0 + knee) / (2.0 * knee), 0.0, 1.0);\\n  let contribution = max(soft * soft * knee, luminance - 1.0);\\n  let weight = contribution / max(luminance, 0.0001);\\n  return vec4f(color * weight, 1.0);\\n}\\n\", \"hole_bright_glsl\": \"#version 300 es\\nprecision highp float;\\nprecision highp int;\\nuniform sampler2D src;\\nvec4 fs_main_impl(vec2 uv);\\nvec4 fs_main_impl(vec2 uv) {\\n  vec3 color = textureLod(src, uv, 0.0).rgb;\\n  float luminance = dot(color, vec3(0.2126, 0.7152, 0.0722));\\n  float knee = 0.6;\\n  float soft = clamp((luminance - 1.0 + knee) / (2.0 * knee), 0.0, 1.0);\\n  float contribution = max(soft * soft * knee, luminance - 1.0);\\n  float weight = contribution / max(luminance, 0.0001);\\n  return vec4(color * weight, 1.0);\\n}\\nin vec2 vUv;\\nout vec4 fragOut;\\nvoid main() { fragOut = fs_main_impl(vUv); }\", \"hole_blur_wgsl\": \"struct Blur {\\n  texelSize: vec2f,\\n  direction: vec2f,\\n  radius: f32,\\n}\\n\\n@group(0) @binding(0) var src: texture_2d<f32>;\\n@group(0) @binding(1) var samp: sampler;\\n@group(0) @binding(2) var<uniform> blur: Blur;\\n\\n@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {\\n  // 9-tap Gaussian weights.\\n  let weights = array<f32, 5>(0.227027, 0.1945946, 0.1216216, 0.054054, 0.016216);\\n  let step = blur.texelSize * blur.direction * blur.radius;\\n  var result = textureSampleLevel(src, samp, uv, 0.0).rgb * weights[0];\\n  for (var i = 1; i < 5; i++) {\\n    let offset = step * f32(i);\\n    result += textureSampleLevel(src, samp, uv + offset, 0.0).rgb * weights[i];\\n    result += textureSampleLevel(src, samp, uv - offset, 0.0).rgb * weights[i];\\n  }\\n  return vec4f(result, 1.0);\\n}\\n\", \"hole_blur_glsl\": \"#version 300 es\\nprecision highp float;\\nprecision highp int;\\nstruct Blur { vec2 texelSize; vec2 direction; float radius; };\\nuniform sampler2D src;\\nuniform Blur blur;\\nvec4 fs_main_impl(vec2 uv);\\nvec4 fs_main_impl(vec2 uv) {\\n  const float weights[5] = float[5](0.227027, 0.1945946, 0.1216216, 0.054054, 0.016216);\\n  vec2 stp = blur.texelSize * blur.direction * blur.radius;\\n  vec3 result = textureLod(src, uv, 0.0).rgb * weights[0];\\n  for (int i = 1; i < 5; i++) {\\n    vec2 offset = stp * float(i);\\n    result += textureLod(src, uv + offset, 0.0).rgb * weights[i];\\n    result += textureLod(src, uv - offset, 0.0).rgb * weights[i];\\n  }\\n  return vec4(result, 1.0);\\n}\\nin vec2 vUv;\\nout vec4 fragOut;\\nvoid main() { fragOut = fs_main_impl(vUv); }\", \"hole_composite_wgsl\": \"@group(0) @binding(0) var scene: texture_2d<f32>;\\n@group(0) @binding(1) var bloom: texture_2d<f32>;\\n@group(0) @binding(2) var samp: sampler;\\n\\nfn aces(x: vec3f) -> vec3f {\\n  let a = 2.51;\\n  let b = 0.03;\\n  let c = 2.43;\\n  let d = 0.59;\\n  let e = 0.14;\\n  return clamp((x * (a * x + vec3f(b))) / (x * (c * x + vec3f(d)) + vec3f(e)), vec3f(0.0), vec3f(1.0));\\n}\\n\\n@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {\\n  let hdrScene = textureSampleLevel(scene, samp, uv, 0.0).rgb;\\n  let hdrBloom = textureSampleLevel(bloom, samp, uv, 0.0).rgb;\\n  var color = hdrScene + hdrBloom * 0.9;\\n\\n  color *= 1.15;\\n  color = aces(color);\\n\\n  // Subtle cinematic vignette.\\n  let centered = uv - vec2f(0.5);\\n  let vignette = 1.0 - smoothstep(0.55, 1.15, length(centered) * 1.6);\\n  color *= mix(0.72, 1.0, vignette);\\n\\n  color = pow(color, vec3f(1.0 / 2.2));\\n  return vec4f(color, 1.0);\\n}\\n\", \"hole_composite_glsl\": \"#version 300 es\\nprecision highp float;\\nprecision highp int;\\nuniform sampler2D scene;\\nuniform sampler2D bloom;\\nvec3 aces(vec3 x);\\nvec4 fs_main_impl(vec2 uv);\\nvec3 aces(vec3 x) {\\n  float a = 2.51;\\n  float b = 0.03;\\n  float c = 2.43;\\n  float d = 0.59;\\n  float e = 0.14;\\n  return clamp((x * (a * x + vec3(b))) / (x * (c * x + vec3(d)) + vec3(e)), vec3(0.0), vec3(1.0));\\n}\\nvec4 fs_main_impl(vec2 uv) {\\n  vec3 hdrScene = textureLod(scene, uv, 0.0).rgb;\\n  vec3 hdrBloom = textureLod(bloom, uv, 0.0).rgb;\\n  vec3 color = hdrScene + hdrBloom * 0.9;\\n  color *= 1.15;\\n  color = aces(color);\\n  vec2 centered = uv - vec2(0.5);\\n  float vignette = 1.0 - smoothstep(0.55, 1.15, length(centered) * 1.6);\\n  color *= mix(0.72, 1.0, vignette);\\n  color = pow(color, vec3(1.0 / 2.2));\\n  return vec4(color, 1.0);\\n}\\nin vec2 vUv;\\nout vec4 fragOut;\\nvoid main() { fragOut = fs_main_impl(vUv); }\", \"lava_wgsl\": \"struct U { time: f32, prog: f32, res: vec2f, center: vec2f }\\n@group(0) @binding(0) var<uniform> u: U;\\n\\nexport fn hashU32(value: u32) -> u32 {\\n  var hashed = value;\\n  hashed = (hashed ^ (hashed >> 16u)) * 0x7feb352du;\\n  hashed = (hashed ^ (hashed >> 15u)) * 0x846ca68bu;\\n  hashed = hashed ^ (hashed >> 16u);\\n  return hashed;\\n}\\n\\nexport fn pcg2d(value: vec2u) -> vec2u {\\n  // 2D multi-output variant cross-mixes with the LCG multiplier instead of pcg3d's y*z pattern.\\n  var hashed = value * 1664525u + 1013904223u;\\n  hashed.x = hashed.x + hashed.y * 1664525u;\\n  hashed.y = hashed.y + hashed.x * 1664525u;\\n  hashed = hashed ^ (hashed >> vec2u(16u));\\n  hashed.x = hashed.x + hashed.y * 1664525u;\\n  hashed.y = hashed.y + hashed.x * 1664525u;\\n  hashed = hashed ^ (hashed >> vec2u(16u));\\n  return hashed;\\n}\\n\\nexport fn pcg3d(value: vec3u) -> vec3u {\\n  var hashed = value * 1664525u + 1013904223u;\\n  hashed.x = hashed.x + hashed.y * hashed.z;\\n  hashed.y = hashed.y + hashed.z * hashed.x;\\n  hashed.z = hashed.z + hashed.x * hashed.y;\\n  hashed = hashed ^ (hashed >> vec3u(16u));\\n  hashed.x = hashed.x + hashed.y * hashed.z;\\n  hashed.y = hashed.y + hashed.z * hashed.x;\\n  hashed.z = hashed.z + hashed.x * hashed.y;\\n  hashed = hashed ^ (hashed >> vec3u(16u));\\n  return hashed;\\n}\\n\\nexport fn unitFloat(hash: u32) -> f32 {\\n  return f32(hash >> 8u) * (1.0 / 16777216.0);\\n}\\n\\nexport fn hash3(seed: vec3f) -> vec3f {\\n  let hashed = pcg3d(bitcast<vec3u>(seed));\\n  return vec3f(unitFloat(hashed.x), unitFloat(hashed.y), unitFloat(hashed.z));\\n}\\n\\nexport struct VoronoiSample3 {\\n  f1: f32,\\n  f2: f32,\\n  cell: vec3i,\\n}\\n\\nexport fn voronoi3d(position: vec3f) -> VoronoiSample3 {\\n  let baseCell = vec3i(floor(position));\\n  var nearestDistance = 1.0e20;\\n  var secondDistance = 1.0e20;\\n  var nearestCell = baseCell;\\n\\n  for (var z = -1; z <= 1; z = z + 1) {\\n    for (var y = -1; y <= 1; y = y + 1) {\\n      for (var x = -1; x <= 1; x = x + 1) {\\n        let cell = baseCell + vec3i(x, y, z);\\n        let hashed = pcg3d(bitcast<vec3u>(cell));\\n        let feature = vec3f(f32(cell.x), f32(cell.y), f32(cell.z)) + vec3f(unitFloat(hashed.x), unitFloat(hashed.y), unitFloat(hashed.z));\\n        let distance = length(feature - position);\\n\\n        if (distance < nearestDistance) {\\n          secondDistance = nearestDistance;\\n          nearestDistance = distance;\\n          nearestCell = cell;\\n        } else if (distance < secondDistance) {\\n          secondDistance = distance;\\n        }\\n      }\\n    }\\n  }\\n\\n  return VoronoiSample3(nearestDistance, secondDistance, nearestCell);\\n}\\n\\nexport fn valueNoise3(position: vec3f) -> f32 {\\n  let cell = floor(position);\\n  let local = fract(position);\\n  let fade = local * local * (3.0 - 2.0 * local);\\n  let c000 = hash3(cell + vec3f(0.0, 0.0, 0.0)).x;\\n  let c100 = hash3(cell + vec3f(1.0, 0.0, 0.0)).x;\\n  let c010 = hash3(cell + vec3f(0.0, 1.0, 0.0)).x;\\n  let c110 = hash3(cell + vec3f(1.0, 1.0, 0.0)).x;\\n  let c001 = hash3(cell + vec3f(0.0, 0.0, 1.0)).x;\\n  let c101 = hash3(cell + vec3f(1.0, 0.0, 1.0)).x;\\n  let c011 = hash3(cell + vec3f(0.0, 1.0, 1.0)).x;\\n  let c111 = hash3(cell + vec3f(1.0, 1.0, 1.0)).x;\\n  let bottom = mix(mix(c000, c100, fade.x), mix(c010, c110, fade.x), fade.y);\\n  let top = mix(mix(c001, c101, fade.x), mix(c011, c111, fade.x), fade.y);\\n  return mix(bottom, top, fade.z);\\n}\\n\\nfn gradientAt(cell: vec3f) -> vec3f {\\n  return hash3(cell) * 2.0 - 1.0;\\n}\\n\\nexport fn perlin3(position: vec3f) -> f32 {\\n  let cell = floor(position);\\n  let local = fract(position);\\n  let fade = local * local * local * (local * (local * 6.0 - 15.0) + 10.0);\\n  let d000 = dot(gradientAt(cell + vec3f(0.0, 0.0, 0.0)), local - vec3f(0.0, 0.0, 0.0));\\n  let d100 = dot(gradientAt(cell + vec3f(1.0, 0.0, 0.0)), local - vec3f(1.0, 0.0, 0.0));\\n  let d010 = dot(gradientAt(cell + vec3f(0.0, 1.0, 0.0)), local - vec3f(0.0, 1.0, 0.0));\\n  let d110 = dot(gradientAt(cell + vec3f(1.0, 1.0, 0.0)), local - vec3f(1.0, 1.0, 0.0));\\n  let d001 = dot(gradientAt(cell + vec3f(0.0, 0.0, 1.0)), local - vec3f(0.0, 0.0, 1.0));\\n  let d101 = dot(gradientAt(cell + vec3f(1.0, 0.0, 1.0)), local - vec3f(1.0, 0.0, 1.0));\\n  let d011 = dot(gradientAt(cell + vec3f(0.0, 1.0, 1.0)), local - vec3f(0.0, 1.0, 1.0));\\n  let d111 = dot(gradientAt(cell + vec3f(1.0, 1.0, 1.0)), local - vec3f(1.0, 1.0, 1.0));\\n  let bottom = mix(mix(d000, d100, fade.x), mix(d010, d110, fade.x), fade.y);\\n  let top = mix(mix(d001, d101, fade.x), mix(d011, d111, fade.x), fade.y);\\n  return clamp(mix(bottom, top, fade.z) * 0.72 + 0.5, 0.0, 1.0);\\n}\\n\\nconst octaveRotation: mat3x3f = mat3x3f(\\n  vec3f(0.0, 0.8, 0.6),\\n  vec3f(-0.8, 0.36, -0.48),\\n  vec3f(0.6, -0.48, 0.64),\\n);\\n\\nexport fn fbm3(position: vec3f, octaves: u32) -> f32 {\\n  var total = 0.0;\\n  var amplitude = 0.5;\\n  var sample = position;\\n  var normalization = 0.0;\\n  for (var i = 0u; i < octaves; i++) {\\n    total += perlin3(sample) * amplitude;\\n    normalization += amplitude;\\n    amplitude *= 0.5;\\n    sample = octaveRotation * sample * 2.03 + vec3f(11.5, 5.2, 7.8);\\n  }\\n  return total / max(normalization, 1e-5);\\n}\\n\\nexport fn turbulence3(position: vec3f, octaves: u32) -> f32 {\\n  var total = 0.0;\\n  var amplitude = 0.5;\\n  var sample = position;\\n  var normalization = 0.0;\\n  for (var i = 0u; i < octaves; i++) {\\n    total += abs(perlin3(sample) * 2.0 - 1.0) * amplitude;\\n    normalization += amplitude;\\n    amplitude *= 0.55;\\n    sample = octaveRotation * sample * 2.13 + vec3f(11.5, 5.2, 7.8);\\n  }\\n  return total / max(normalization, 1e-5);\\n}\\n\\nexport fn blackbody(t: f32) -> vec3f {\\n  let x = clamp(t, 0.0, 1.0);\\n  let ember = mix(vec3f(0.0, 0.0, 0.0), vec3f(0.45, 0.015, 0.0), smoothstep(0.0, 0.30, x));\\n  let red = mix(ember, vec3f(1.0, 0.16, 0.01), smoothstep(0.28, 0.55, x));\\n  let orange = mix(red, vec3f(1.0, 0.42, 0.03), smoothstep(0.52, 0.78, x));\\n  return mix(orange, vec3f(1.0, 0.85, 0.45), smoothstep(0.75, 1.0, x));\\n}\\n\\nfn lavaDomain(position: vec3f, t: f32) -> vec3f {\\n  let drift = vec3f(0.05, 0.012, 0.028) * t;\\n  let q = vec3f(\\n    fbm3(position * 1.1 + drift, 3u),\\n    fbm3(position * 1.1 + vec3f(5.2, 1.3, 2.8) + drift * 0.6, 3u),\\n    fbm3(position * 1.1 + vec3f(1.7, 9.2, 3.1), 3u),\\n  );\\n  return position + (q - 0.5) * 0.9;\\n}\\n\\nfn plateEdge(position: vec3f) -> f32 {\\n  let sample = voronoi3d(position);\\n  return sample.f2 - sample.f1;\\n}\\n\\nexport fn meltSkin(position: vec3f, t: f32) -> f32 {\\n  let domain = lavaDomain(position, t);\\n  // Directional warp driven by perlin fbm (the tutorial's warp stage).\\n  let warpA = fbm3(domain * 0.8 + vec3f(4.7, 9.2, 1.3), 3u);\\n  let warpB = fbm3(domain * 0.8 + vec3f(11.0, 3.5, 7.7), 3u);\\n  let warped = domain + vec3f(warpA - 0.5, (warpB - warpA) * 0.5, warpB - 0.5) * 1.1;\\n  // Anisotropic streaks: long along the flow axis, fine across it.\\n  let streaksCoarse = fbm3(warped * vec3f(7.0, 1.8, 7.0), 4u);\\n  let streaksFine = fbm3(warped * vec3f(16.0, 3.5, 16.0) + vec3f(3.0, 21.0, 9.0), 3u);\\n  let skin = streaksCoarse * 0.72 + streaksFine * 0.28;\\n  // Soft remap: the viscous, merged look of slowly cooling rock.\\n  return smoothstep(0.38, 0.72, skin);\\n}\\n\\nexport fn lavaGlow(position: vec3f, t: f32) -> vec2f {\\n  let parts = glowParts(position, t);\\n  // Recombine exactly as the original single-function form did: the seeped\\n  // fringe joins the seep-independent heat, then the pulse, then the clamp.\\n  let grain = turbulence3(position * 19.0, 5u);\\n  let seep = smoothstep(0.62, 0.25, grain);\\n  let pulse = 0.9 + 0.1 * sin(t * 0.7 + parts.z * 6.2831853);\\n  return vec2f(clamp((parts.x + parts.w * seep) * pulse, 0.0, 1.0), parts.y);\\n}\\n\\nfn glowParts(position: vec3f, t: f32) -> vec4f {\\n  let domain = lavaDomain(position, t);\\n  // Fine wiggle so voronoi boundaries stop looking ruler-straight.\\n  let wiggle = domain + (vec3f(\\n    valueNoise3(domain * 6.0),\\n    valueNoise3(domain * 6.0 + 11.7),\\n    valueNoise3(domain * 6.0 + 23.3),\\n  ) - 0.5) * 0.22;\\n\\n  let primary = plateEdge(wiggle * 0.75);\\n  let secondary = plateEdge(wiggle * 1.9 + vec3f(7.1, 3.7, 1.9));\\n\\n  // Not every crack is active: many have cooled shut.\\n  let activity = 0.12 + 0.88 * smoothstep(0.35, 0.8, fbm3(domain * 0.7 + vec3f(0.0, 0.0, 0.02) * t, 3u));\\n\\n  // --- continuous melt: crack cores plus washes, laminar ---\\n  let coreWidth = 0.028 + 0.05 * fbm3(domain * 1.3 + vec3f(42.0, 13.0, 27.0), 3u);\\n  let core = smoothstep(coreWidth, 0.0, primary);\\n  let window = smoothstep(0.6, 0.78, fbm3(domain * 0.5, 4u));\\n  let flank = smoothstep(0.28, 0.04, primary) * smoothstep(0.53, 0.76, fbm3(domain * 1.1 + vec3f(17.0, 2.0, 12.0), 3u));\\n  let wash = clamp(window + flank * 0.9, 0.0, 1.0);\\n  let islands = smoothstep(0.42, 0.68, fbm3(domain * 2.1 + vec3f(6.0, 21.0, 9.0), 4u));\\n  let meltMask = clamp(core * (0.4 + 0.6 * activity) + wash * (1.0 - islands * 0.92), 0.0, 1.0);\\n\\n  // Contact rims burn white where fresh interior is exposed: at the outer\\n  // edges of washes and around the crust islands floating on them.\\n  let washRim = smoothstep(0.02, 0.2, wash) * smoothstep(0.75, 0.28, wash);\\n  let islandRim = islands * (1.0 - islands) * 4.0 * wash;\\n  let rim = clamp(washRim + islandRim * 0.6, 0.0, 1.0) * (0.4 + 0.6 * activity);\\n\\n  // The melt cools as a soft streaky skin: where the skin field fills in,\\n  // heat drops and the surface merges back toward rock; fresh rivulets stay\\n  // hot between the cooled bands. Crack cores are freshly torn and barely\\n  // skin over.\\n  let skin = meltSkin(position, t);\\n  let coreHeat = core * (0.4 + 0.6 * activity) * (1.0 - skin * 0.25);\\n  let washHeat = wash * (1.0 - islands * 0.92) * (1.0 - skin * 0.95);\\n  let meltHeat = clamp(coreHeat + washHeat, 0.0, 1.0) * (0.72 + 0.28 * activity) + rim * 0.55;\\n  // The fuller the cooled skin, the more the surface is rock again: carve\\n  // it out of the liquid mask so shading follows.\\n  let skinned = smoothstep(0.55, 0.9, skin) * wash * 0.9;\\n\\n  // --- fringe over solid crust ---\\n  // A wide thermal gradient eases the rock-to-melt transition: crust near\\n  // any melt sits on a broad dim-red base instead of jumping to black.\\n  let warmWide = clamp(smoothstep(0.32, 0.0, primary) * 0.8 + smoothstep(0.1, 0.6, wash), 0.0, 1.0);\\n  let warmFalloff = warmWide * warmWide;\\n  let fine = smoothstep(0.035, 0.0, secondary) * 0.4 * activity * activity;\\n  let halo = smoothstep(0.38, 0.0, primary) * 0.22 * (0.3 + 0.7 * activity);\\n  let creviceFine = smoothstep(0.52, 0.24, fbm3(position * 13.0, 4u));\\n  let creviceCoarse = smoothstep(0.48, 0.28, fbm3(position * 5.5 + vec3f(3.0, 9.0, 1.0), 3u)) * 0.6;\\n  let crevice = max(creviceFine, creviceCoarse);\\n  let embers = crevice * warmWide * (0.25 + 0.75 * activity) * 0.7;\\n  // Same grain register as microDetail, so the seep sits in the crevices of\\n  // the micro normals you actually see.\\n  let glowBase = warmFalloff * 0.15;\\n  let heatSansSeep = meltHeat + glowBase * (1.0 - meltMask);\\n  let fringeSeepable = (fine + halo + embers) * (1.0 - meltMask);\\n\\n  let phase = fbm3(domain, 2u);\\n  return vec4f(heatSansSeep, clamp(meltMask - skinned + rim * 0.5, 0.0, 1.0), phase, fringeSeepable);\\n}\\n\\n@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {\\n  let p = vec3f(uv * vec2f(4.2, 2.4) + vec2f(u.prog * 0.8, 0.0), 0.35);\\n  let glow = lavaGlow(p, u.time * 0.5 + u.prog * 2.0);\\n  let heat: f32 = glow.x;\\n  let melt: f32 = glow.y;\\n  var col = vec3f(0.008, 0.010, 0.018) + vec3f(0.014, 0.015, 0.022) * melt;\\n  let burn: f32 = pow(clamp(heat, 0.0, 1.2), 1.7);\\n  col += blackbody(clamp(heat, 0.0, 1.0)) * burn * 0.85;\\n  let vig = smoothstep(1.25, 0.45, length((uv - vec2f(0.5, 0.42)) * vec2f(1.15, 1.0)));\\n  col *= 0.35 + 0.65 * vig;\\n  return vec4f(col, 1.0);\\n}\\n\", \"lava_glsl\": \"#version 300 es\\nprecision highp float;\\nprecision highp int;\\nstruct U { float time; float prog; vec2 res; vec2 center; };\\nstruct VoronoiSample3 { float f1; float f2; ivec3 cell; };\\nuniform U u;\\nuint hashU32(uint value);\\nuvec2 pcg2d(uvec2 value);\\nuvec3 pcg3d(uvec3 value);\\nfloat unitFloat(uint hash);\\nvec3 hash3(vec3 seed);\\nVoronoiSample3 voronoi3d(vec3 position);\\nfloat valueNoise3(vec3 position);\\nvec3 gradientAt(vec3 cell);\\nfloat perlin3(vec3 position);\\nfloat fbm3(vec3 position, uint octaves);\\nfloat turbulence3(vec3 position, uint octaves);\\nvec3 blackbody(float t);\\nvec3 lavaDomain(vec3 position, float t);\\nfloat plateEdge(vec3 position);\\nfloat meltSkin(vec3 position, float t);\\nvec2 lavaGlow(vec3 position, float t);\\nvec4 glowParts(vec3 position, float t);\\nvec4 fs_main_impl(vec2 uv);\\nuint hashU32(uint value) {\\n  uint hashed = value;\\n  hashed = (hashed ^ (hashed >> 16u)) * 0x7feb352du;\\n  hashed = (hashed ^ (hashed >> 15u)) * 0x846ca68bu;\\n  hashed = hashed ^ (hashed >> 16u);\\n  return hashed;\\n}\\nuvec2 pcg2d(uvec2 value) {\\n  uvec2 hashed = value * 1664525u + 1013904223u;\\n  hashed.x = hashed.x + hashed.y * 1664525u;\\n  hashed.y = hashed.y + hashed.x * 1664525u;\\n  hashed = hashed ^ (hashed >> uvec2(16u));\\n  hashed.x = hashed.x + hashed.y * 1664525u;\\n  hashed.y = hashed.y + hashed.x * 1664525u;\\n  hashed = hashed ^ (hashed >> uvec2(16u));\\n  return hashed;\\n}\\nuvec3 pcg3d(uvec3 value) {\\n  uvec3 hashed = value * 1664525u + 1013904223u;\\n  hashed.x = hashed.x + hashed.y * hashed.z;\\n  hashed.y = hashed.y + hashed.z * hashed.x;\\n  hashed.z = hashed.z + hashed.x * hashed.y;\\n  hashed = hashed ^ (hashed >> uvec3(16u));\\n  hashed.x = hashed.x + hashed.y * hashed.z;\\n  hashed.y = hashed.y + hashed.z * hashed.x;\\n  hashed.z = hashed.z + hashed.x * hashed.y;\\n  hashed = hashed ^ (hashed >> uvec3(16u));\\n  return hashed;\\n}\\nfloat unitFloat(uint hash) {\\n  return float(hash >> 8u) * (1.0 / 16777216.0);\\n}\\nvec3 hash3(vec3 seed) {\\n  uvec3 hashed = pcg3d(uvec3(floatBitsToUint(seed.x), floatBitsToUint(seed.y), floatBitsToUint(seed.z)));\\n  return vec3(unitFloat(hashed.x), unitFloat(hashed.y), unitFloat(hashed.z));\\n}\\nVoronoiSample3 voronoi3d(vec3 position) {\\n  ivec3 baseCell = ivec3(floor(position));\\n  float nearestDistance = 1.0e20;\\n  float secondDistance = 1.0e20;\\n  ivec3 nearestCell = baseCell;\\n  for (int z = -1; z <= 1; z = z + 1) {\\n    for (int y = -1; y <= 1; y = y + 1) {\\n      for (int x = -1; x <= 1; x = x + 1) {\\n        ivec3 cell = baseCell + ivec3(x, y, z);\\n        uvec3 hashed = pcg3d(uvec3(cell));\\n        vec3 feature = vec3(float(cell.x), float(cell.y), float(cell.z)) + vec3(unitFloat(hashed.x), unitFloat(hashed.y), unitFloat(hashed.z));\\n        float distance = length(feature - position);\\n        if (distance < nearestDistance) {\\n          secondDistance = nearestDistance;\\n          nearestDistance = distance;\\n          nearestCell = cell;\\n        } else if (distance < secondDistance) {\\n          secondDistance = distance;\\n        }\\n      }\\n    }\\n  }\\n  return VoronoiSample3(nearestDistance, secondDistance, nearestCell);\\n}\\nfloat valueNoise3(vec3 position) {\\n  vec3 cell = floor(position);\\n  vec3 local = fract(position);\\n  vec3 fade = local * local * (3.0 - 2.0 * local);\\n  float c000 = hash3(cell + vec3(0.0, 0.0, 0.0)).x;\\n  float c100 = hash3(cell + vec3(1.0, 0.0, 0.0)).x;\\n  float c010 = hash3(cell + vec3(0.0, 1.0, 0.0)).x;\\n  float c110 = hash3(cell + vec3(1.0, 1.0, 0.0)).x;\\n  float c001 = hash3(cell + vec3(0.0, 0.0, 1.0)).x;\\n  float c101 = hash3(cell + vec3(1.0, 0.0, 1.0)).x;\\n  float c011 = hash3(cell + vec3(0.0, 1.0, 1.0)).x;\\n  float c111 = hash3(cell + vec3(1.0, 1.0, 1.0)).x;\\n  float bottom = mix(mix(c000, c100, fade.x), mix(c010, c110, fade.x), fade.y);\\n  float top = mix(mix(c001, c101, fade.x), mix(c011, c111, fade.x), fade.y);\\n  return mix(bottom, top, fade.z);\\n}\\nvec3 gradientAt(vec3 cell) {\\n  return hash3(cell) * 2.0 - 1.0;\\n}\\nfloat perlin3(vec3 position) {\\n  vec3 cell = floor(position);\\n  vec3 local = fract(position);\\n  vec3 fade = local * local * local * (local * (local * 6.0 - 15.0) + 10.0);\\n  float d000 = dot(gradientAt(cell + vec3(0.0, 0.0, 0.0)), local - vec3(0.0, 0.0, 0.0));\\n  float d100 = dot(gradientAt(cell + vec3(1.0, 0.0, 0.0)), local - vec3(1.0, 0.0, 0.0));\\n  float d010 = dot(gradientAt(cell + vec3(0.0, 1.0, 0.0)), local - vec3(0.0, 1.0, 0.0));\\n  float d110 = dot(gradientAt(cell + vec3(1.0, 1.0, 0.0)), local - vec3(1.0, 1.0, 0.0));\\n  float d001 = dot(gradientAt(cell + vec3(0.0, 0.0, 1.0)), local - vec3(0.0, 0.0, 1.0));\\n  float d101 = dot(gradientAt(cell + vec3(1.0, 0.0, 1.0)), local - vec3(1.0, 0.0, 1.0));\\n  float d011 = dot(gradientAt(cell + vec3(0.0, 1.0, 1.0)), local - vec3(0.0, 1.0, 1.0));\\n  float d111 = dot(gradientAt(cell + vec3(1.0, 1.0, 1.0)), local - vec3(1.0, 1.0, 1.0));\\n  float bottom = mix(mix(d000, d100, fade.x), mix(d010, d110, fade.x), fade.y);\\n  float top = mix(mix(d001, d101, fade.x), mix(d011, d111, fade.x), fade.y);\\n  return clamp(mix(bottom, top, fade.z) * 0.72 + 0.5, 0.0, 1.0);\\n}\\nconst mat3 octaveRotation = mat3( vec3(0.0, 0.8, 0.6), vec3(-0.8, 0.36, -0.48), vec3(0.6, -0.48, 0.64));\\nfloat fbm3(vec3 position, uint octaves) {\\n  float total = 0.0;\\n  float amplitude = 0.5;\\n  vec3 smp = position;\\n  float normalization = 0.0;\\n  for (uint i = 0u; i < octaves; i++) {\\n    total += perlin3(smp) * amplitude;\\n    normalization += amplitude;\\n    amplitude *= 0.5;\\n    smp = octaveRotation * smp * 2.03 + vec3(11.5, 5.2, 7.8);\\n  }\\n  return total / max(normalization, 1e-5);\\n}\\nfloat turbulence3(vec3 position, uint octaves) {\\n  float total = 0.0;\\n  float amplitude = 0.5;\\n  vec3 smp = position;\\n  float normalization = 0.0;\\n  for (uint i = 0u; i < octaves; i++) {\\n    total += abs(perlin3(smp) * 2.0 - 1.0) * amplitude;\\n    normalization += amplitude;\\n    amplitude *= 0.55;\\n    smp = octaveRotation * smp * 2.13 + vec3(11.5, 5.2, 7.8);\\n  }\\n  return total / max(normalization, 1e-5);\\n}\\nvec3 blackbody(float t) {\\n  float x = clamp(t, 0.0, 1.0);\\n  vec3 ember = mix(vec3(0.0, 0.0, 0.0), vec3(0.45, 0.015, 0.0), smoothstep(0.0, 0.30, x));\\n  vec3 red = mix(ember, vec3(1.0, 0.16, 0.01), smoothstep(0.28, 0.55, x));\\n  vec3 orange = mix(red, vec3(1.0, 0.42, 0.03), smoothstep(0.52, 0.78, x));\\n  return mix(orange, vec3(1.0, 0.85, 0.45), smoothstep(0.75, 1.0, x));\\n}\\nvec3 lavaDomain(vec3 position, float t) {\\n  vec3 drift = vec3(0.05, 0.012, 0.028) * t;\\n  vec3 q = vec3( fbm3(position * 1.1 + drift, 3u), fbm3(position * 1.1 + vec3(5.2, 1.3, 2.8) + drift * 0.6, 3u), fbm3(position * 1.1 + vec3(1.7, 9.2, 3.1), 3u));\\n  return position + (q - 0.5) * 0.9;\\n}\\nfloat plateEdge(vec3 position) {\\n  VoronoiSample3 smp = voronoi3d(position);\\n  return smp.f2 - smp.f1;\\n}\\nfloat meltSkin(vec3 position, float t) {\\n  vec3 domain = lavaDomain(position, t);\\n  float warpA = fbm3(domain * 0.8 + vec3(4.7, 9.2, 1.3), 3u);\\n  float warpB = fbm3(domain * 0.8 + vec3(11.0, 3.5, 7.7), 3u);\\n  vec3 warped = domain + vec3(warpA - 0.5, (warpB - warpA) * 0.5, warpB - 0.5) * 1.1;\\n  float streaksCoarse = fbm3(warped * vec3(7.0, 1.8, 7.0), 4u);\\n  float streaksFine = fbm3(warped * vec3(16.0, 3.5, 16.0) + vec3(3.0, 21.0, 9.0), 3u);\\n  float skin = streaksCoarse * 0.72 + streaksFine * 0.28;\\n  return smoothstep(0.38, 0.72, skin);\\n}\\nvec2 lavaGlow(vec3 position, float t) {\\n  vec4 parts = glowParts(position, t);\\n  float grain = turbulence3(position * 19.0, 5u);\\n  float seep = smoothstep(0.62, 0.25, grain);\\n  float pulse = 0.9 + 0.1 * sin(t * 0.7 + parts.z * 6.2831853);\\n  return vec2(clamp((parts.x + parts.w * seep) * pulse, 0.0, 1.0), parts.y);\\n}\\nvec4 glowParts(vec3 position, float t) {\\n  vec3 domain = lavaDomain(position, t);\\n  vec3 wiggle = domain + (vec3( valueNoise3(domain * 6.0), valueNoise3(domain * 6.0 + 11.7), valueNoise3(domain * 6.0 + 23.3)) - 0.5) * 0.22;\\n  float primary = plateEdge(wiggle * 0.75);\\n  float secondary = plateEdge(wiggle * 1.9 + vec3(7.1, 3.7, 1.9));\\n  float activity = 0.12 + 0.88 * smoothstep(0.35, 0.8, fbm3(domain * 0.7 + vec3(0.0, 0.0, 0.02) * t, 3u));\\n  float coreWidth = 0.028 + 0.05 * fbm3(domain * 1.3 + vec3(42.0, 13.0, 27.0), 3u);\\n  float core = smoothstep(coreWidth, 0.0, primary);\\n  float window = smoothstep(0.6, 0.78, fbm3(domain * 0.5, 4u));\\n  float flank = smoothstep(0.28, 0.04, primary) * smoothstep(0.53, 0.76, fbm3(domain * 1.1 + vec3(17.0, 2.0, 12.0), 3u));\\n  float wash = clamp(window + flank * 0.9, 0.0, 1.0);\\n  float islands = smoothstep(0.42, 0.68, fbm3(domain * 2.1 + vec3(6.0, 21.0, 9.0), 4u));\\n  float meltMask = clamp(core * (0.4 + 0.6 * activity) + wash * (1.0 - islands * 0.92), 0.0, 1.0);\\n  float washRim = smoothstep(0.02, 0.2, wash) * smoothstep(0.75, 0.28, wash);\\n  float islandRim = islands * (1.0 - islands) * 4.0 * wash;\\n  float rim = clamp(washRim + islandRim * 0.6, 0.0, 1.0) * (0.4 + 0.6 * activity);\\n  float skin = meltSkin(position, t);\\n  float coreHeat = core * (0.4 + 0.6 * activity) * (1.0 - skin * 0.25);\\n  float washHeat = wash * (1.0 - islands * 0.92) * (1.0 - skin * 0.95);\\n  float meltHeat = clamp(coreHeat + washHeat, 0.0, 1.0) * (0.72 + 0.28 * activity) + rim * 0.55;\\n  float skinned = smoothstep(0.55, 0.9, skin) * wash * 0.9;\\n  float warmWide = clamp(smoothstep(0.32, 0.0, primary) * 0.8 + smoothstep(0.1, 0.6, wash), 0.0, 1.0);\\n  float warmFalloff = warmWide * warmWide;\\n  float fine = smoothstep(0.035, 0.0, secondary) * 0.4 * activity * activity;\\n  float halo = smoothstep(0.38, 0.0, primary) * 0.22 * (0.3 + 0.7 * activity);\\n  float creviceFine = smoothstep(0.52, 0.24, fbm3(position * 13.0, 4u));\\n  float creviceCoarse = smoothstep(0.48, 0.28, fbm3(position * 5.5 + vec3(3.0, 9.0, 1.0), 3u)) * 0.6;\\n  float crevice = max(creviceFine, creviceCoarse);\\n  float embers = crevice * warmWide * (0.25 + 0.75 * activity) * 0.7;\\n  float glowBase = warmFalloff * 0.15;\\n  float heatSansSeep = meltHeat + glowBase * (1.0 - meltMask);\\n  float fringeSeepable = (fine + halo + embers) * (1.0 - meltMask);\\n  float phase = fbm3(domain, 2u);\\n  return vec4(heatSansSeep, clamp(meltMask - skinned + rim * 0.5, 0.0, 1.0), phase, fringeSeepable);\\n}\\nvec4 fs_main_impl(vec2 uv) {\\n  vec3 p = vec3(uv * vec2(4.2, 2.4) + vec2(u.prog * 0.8, 0.0), 0.35);\\n  vec2 glow = lavaGlow(p, u.time * 0.5 + u.prog * 2.0);\\n  float heat = glow.x;\\n  float melt = glow.y;\\n  vec3 col = vec3(0.008, 0.010, 0.018) + vec3(0.014, 0.015, 0.022) * melt;\\n  float burn = pow(clamp(heat, 0.0, 1.2), 1.7);\\n  col += blackbody(clamp(heat, 0.0, 1.0)) * burn * 0.85;\\n  float vig = smoothstep(1.25, 0.45, length((uv - vec2(0.5, 0.42)) * vec2(1.15, 1.0)));\\n  col *= 0.35 + 0.65 * vig;\\n  return vec4(col, 1.0);\\n}\\nin vec2 vUv;\\nout vec4 fragOut;\\nvoid main() { fragOut = fs_main_impl(vUv); }\", \"grating_wgsl\": \"struct U { time: f32, prog: f32, res: vec2f, center: vec2f }\\n@group(0) @binding(0) var<uniform> u: U;\\n\\nfn wavelengthColor(wavelength: f32) -> vec3f {\\n  let response = (vec3f(wavelength) - vec3f(0.610, 0.545, 0.460)) / vec3f(0.045, 0.038, 0.032);\\n  let visible = smoothstep(0.380, 0.410, wavelength) * (1.0 - smoothstep(0.700, 0.780, wavelength));\\n  return exp(-0.5 * response * response) * visible;\\n}\\n\\nfn diffraction(across: vec2f, lightAndView: vec2f, spacing: f32) -> vec3f {\\n  let pathDifference = spacing * abs(dot(lightAndView, across));\\n  let along = dot(lightAndView, vec2f(-across.y, across.x));\\n  // Finite, imperfect groove patches broaden the directional reflection.\\n  let envelope = exp(-along * along / 0.36);\\n  var reflected = vec3f(0);\\n  for (var order = 1; order <= 3; order++) {\\n    let m = f32(order);\\n    reflected += wavelengthColor(pathDifference / m) / (m * m);\\n  }\\n  return reflected * envelope;\\n}\\n\\nfn pearlColor(phase: f32) -> vec3f {\\n  return vec3f(0.55, 0.52, 0.64) + vec3f(0.43, 0.40, 0.34)\\n    * cos(6.2831853 * (phase + vec3f(0.05, 0.38, 0.63)));\\n}\\n\\nfn etchedPhase(p: vec2f) -> f32 {\\n  // Warp the surface before tracing contours, so their spacing flows in soft waves.\\n  let warp = vec2f(\\n    sin(p.y * 7.0 + sin(p.x * 4.0)) * 0.085,\\n    sin(p.x * 6.0 - p.y * 3.0) * 0.07\\n  );\\n  let q = p + warp - vec2f(0.13, 0.08);\\n  let radius = length(q * vec2f(1.0, 0.76));\\n  return radius * 142.0 + sin(atan2(q.y, q.x) * 3.0 + radius * 8.0) * 1.7;\\n}\\n\\n@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {\\n  let p = (uv - vec2f(0.5)) * vec2f(u.res.x / max(u.res.y, 1.0), 1.0) * 2.2;\\n  let phase: f32 = etchedPhase(p * 1.4);\\n  let across = normalize(vec2f(sin(p.y * 7.0 + sin(p.x * 4.0)), cos(p.x * 6.0 - p.y * 3.0)) + vec2f(0.001, 0.0));\\n  let lightPos = vec2f(mix(-0.9, 0.9, u.prog), 0.35);\\n  let delta = p - lightPos;\\n  let spotlight: f32 = exp(-dot(delta * vec2f(1.05, 0.72), delta * vec2f(1.05, 0.72)) * 2.6);\\n  let lightAndView = vec2f(0.6, 0.8) - delta * 0.7;\\n  let dif = diffraction(across, lightAndView, 1.65);\\n  let pearl = pearlColor(dot(lightAndView, vec2f(0.48, -0.32)) + p.y * 0.32 + phase * 0.003);\\n  var col = vec3f(0.045, 0.050, 0.062);\\n  col += pearl * spotlight * 0.30 * (0.25 + u.prog);\\n  col += dif * spotlight * 0.55 * (0.30 + u.prog * 0.90);\\n  col += vec3f(0.10, 0.11, 0.13) * pow(1.0 - abs(sin(phase)), 8.0) * 0.40;\\n  return vec4f(col, 1.0);\\n}\\n\", \"grating_glsl\": \"#version 300 es\\nprecision highp float;\\nprecision highp int;\\nstruct U { float time; float prog; vec2 res; vec2 center; };\\nuniform U u;\\nvec3 wavelengthColor(float wavelength);\\nvec3 diffraction(vec2 across, vec2 lightAndView, float spacing);\\nvec3 pearlColor(float phase);\\nfloat etchedPhase(vec2 p);\\nvec4 fs_main_impl(vec2 uv);\\nvec3 wavelengthColor(float wavelength) {\\n  vec3 response = (vec3(wavelength) - vec3(0.610, 0.545, 0.460)) / vec3(0.045, 0.038, 0.032);\\n  float visible = smoothstep(0.380, 0.410, wavelength) * (1.0 - smoothstep(0.700, 0.780, wavelength));\\n  return exp(-0.5 * response * response) * visible;\\n}\\nvec3 diffraction(vec2 across, vec2 lightAndView, float spacing) {\\n  float pathDifference = spacing * abs(dot(lightAndView, across));\\n  float along = dot(lightAndView, vec2(-across.y, across.x));\\n  float envelope = exp(-along * along / 0.36);\\n  vec3 reflected = vec3(0);\\n  for (int order = 1; order <= 3; order++) {\\n    float m = float(order);\\n    reflected += wavelengthColor(pathDifference / m) / (m * m);\\n  }\\n  return reflected * envelope;\\n}\\nvec3 pearlColor(float phase) {\\n  return vec3(0.55, 0.52, 0.64) + vec3(0.43, 0.40, 0.34)\\n    * cos(6.2831853 * (phase + vec3(0.05, 0.38, 0.63)));\\n}\\nfloat etchedPhase(vec2 p) {\\n  vec2 warp = vec2( sin(p.y * 7.0 + sin(p.x * 4.0)) * 0.085, sin(p.x * 6.0 - p.y * 3.0) * 0.07 );\\n  vec2 q = p + warp - vec2(0.13, 0.08);\\n  float radius = length(q * vec2(1.0, 0.76));\\n  return radius * 142.0 + sin(atan(q.y, q.x) * 3.0 + radius * 8.0) * 1.7;\\n}\\nvec4 fs_main_impl(vec2 uv) {\\n  vec2 p = (uv - vec2(0.5)) * vec2(u.res.x / max(u.res.y, 1.0), 1.0) * 2.2;\\n  float phase = etchedPhase(p * 1.4);\\n  vec2 across = normalize(vec2(sin(p.y * 7.0 + sin(p.x * 4.0)), cos(p.x * 6.0 - p.y * 3.0)) + vec2(0.001, 0.0));\\n  vec2 lightPos = vec2(mix(-0.9, 0.9, u.prog), 0.35);\\n  vec2 delta = p - lightPos;\\n  float spotlight = exp(-dot(delta * vec2(1.05, 0.72), delta * vec2(1.05, 0.72)) * 2.6);\\n  vec2 lightAndView = vec2(0.6, 0.8) - delta * 0.7;\\n  vec3 dif = diffraction(across, lightAndView, 1.65);\\n  vec3 pearl = pearlColor(dot(lightAndView, vec2(0.48, -0.32)) + p.y * 0.32 + phase * 0.003);\\n  vec3 col = vec3(0.045, 0.050, 0.062);\\n  col += pearl * spotlight * 0.30 * (0.25 + u.prog);\\n  col += dif * spotlight * 0.55 * (0.30 + u.prog * 0.90);\\n  col += vec3(0.10, 0.11, 0.13) * pow(1.0 - abs(sin(phase)), 8.0) * 0.40;\\n  return vec4(col, 1.0);\\n}\\nin vec2 vUv;\\nout vec4 fragOut;\\nvoid main() { fragOut = fs_main_impl(vUv); }\"};
var U = window.__gpuU || { hero: 0, close: 0, holo: 0 };
var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var ERRS = window.__gpuErrors = [];
function clamp01(x){ return Math.max(0, Math.min(1, x)); }
function spOf(el){ var r = el.getBoundingClientRect(); return clamp01((window.innerHeight - r.top) / el.offsetHeight); }

var VS_WGSL = [
  '@vertex fn vs_main(@builtin(vertex_index) i: u32) -> @location(0) vec2f {',
  '  var p = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));',
  '  let q = p[i];',
  '  return vec2f(q.x * 0.5 + 0.5, 0.5 - q.y * 0.5); }'
].join('\\n');
var VS_GLSL = '#version 300 es\\nin vec2 aPos;\\nout vec2 vUv;\\nvoid main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }';

/* ---------------- BLACK HOLE — WebGPU chain ---------------- */
async function holeWebGPU(cv){
  if (!navigator.gpu) return false;
  try {
    var adapter = await navigator.gpu.requestAdapter();
    if (!adapter) return false;
    var device = await adapter.requestDevice();
    var ctx = cv.getContext('webgpu');
    if (!ctx) return false;
    var fmt = navigator.gpu.getPreferredCanvasFormat();
    ctx.configure({ device: device, format: fmt, alphaMode: 'opaque' });
    function pipe(wgsl, targetFmt){
      var mod = device.createShaderModule({ code: VS_WGSL + '\\n' + wgsl });
      return device.createRenderPipeline({ layout: 'auto',
        vertex: { module: mod, entryPoint: 'vs_main' },
        fragment: { module: mod, entryPoint: 'fs_main', targets: [{ format: targetFmt }] },
        primitive: { topology: 'triangle-list' } });
    }
    var pScene = pipe(S.hole_scene_wgsl, 'rgba16float');
    var pBright = pipe(S.hole_bright_wgsl, 'rgba16float');
    var pBlur = pipe(S.hole_blur_wgsl, 'rgba16float');
    var pComp = pipe(S.hole_composite_wgsl, fmt);
    var samp = device.createSampler({ magFilter: 'linear', minFilter: 'linear' });
    var uScene = device.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    var uBlur = [];
    for (var b = 0; b < 4; b++) uBlur.push(device.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }));
    var BLURS = [ [1,0,1], [0,1,1], [1,0,2.4], [0,1,2.4] ];
    var sceneTex = null, bloomA = null, bloomB = null, bgScene, bgBright, bgComp, bgBlur = [];
    function makeTargets(w, h){
      if (sceneTex) { sceneTex.destroy(); bloomA.destroy(); bloomB.destroy(); }
      var usage = GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING;
      sceneTex = device.createTexture({ size: [w, h], format: 'rgba16float', usage: usage });
      var bh = Math.min(360, h), bw = Math.max(1, Math.round(bh * w / h));
      bloomA = device.createTexture({ size: [bw, bh], format: 'rgba16float', usage: usage });
      bloomB = device.createTexture({ size: [bw, bh], format: 'rgba16float', usage: usage });
      bgScene = device.createBindGroup({ layout: pScene.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: uScene } }] });
      bgBright = device.createBindGroup({ layout: pBright.getBindGroupLayout(0), entries: [{ binding: 0, resource: sceneTex.createView() }, { binding: 1, resource: samp }] });
      bgComp = device.createBindGroup({ layout: pComp.getBindGroupLayout(0), entries: [{ binding: 0, resource: sceneTex.createView() }, { binding: 1, resource: bloomA.createView() }, { binding: 2, resource: samp }] });
      bgBlur = [];
      var srcs = [bloomA, bloomB, bloomA, bloomB];
      for (var i = 0; i < 4; i++) {
        device.queue.writeBuffer(uBlur[i], 0, new Float32Array([1 / bw, 1 / bh, BLURS[i][0], BLURS[i][1], BLURS[i][2], 0, 0, 0]));
        bgBlur.push(device.createBindGroup({ layout: pBlur.getBindGroupLayout(0), entries: [{ binding: 0, resource: srcs[i].createView() }, { binding: 1, resource: samp }, { binding: 2, resource: { buffer: uBlur[i] } }] }));
      }
    }
    var running = false, t0 = performance.now();
    function frame(now){
      if (!running) return;
      var w = Math.max(2, Math.round(cv.clientWidth * 0.55)), h = Math.max(2, Math.round(cv.clientHeight * 0.55));
      if (cv.width !== w || cv.height !== h || !sceneTex) { cv.width = w; cv.height = h; ctx.configure({ device: device, format: fmt, alphaMode: 'opaque' }); makeTargets(w, h); }
      var t = RM ? 8.5 : (now - t0) / 1000;
      var prog = U.hero || 0;
      device.queue.writeBuffer(uScene, 0, new Float32Array([w, h, -0.25 + prog * 1.05, 0.50 - prog * 0.22, t, 0, 0, 0]));
      var enc = device.createCommandEncoder();
      function pass(texView, p, bg){
        var pp = enc.beginRenderPass({ colorAttachments: [{ view: texView, clearValue: { r: 0, g: 0, b: 0, a: 1 }, loadOp: 'clear', storeOp: 'store' }] });
        pp.setPipeline(p); pp.setBindGroup(0, bg); pp.draw(3); pp.end();
      }
      pass(sceneTex.createView(), pScene, bgScene);
      pass(bloomA.createView(), pBright, bgBright);
      var tgts = [bloomB, bloomA, bloomB, bloomA];
      for (var i = 0; i < 4; i++) pass(tgts[i].createView(), pBlur, bgBlur[i]);
      pass(ctx.getCurrentTexture().createView(), pComp, bgComp);
      device.queue.submit([enc.finish()]);
      if (RM) { running = false; return; }
      requestAnimationFrame(frame);
    }
    new IntersectionObserver(function(en){
      var vis = en[0].isIntersecting;
      if (vis && !running) { running = true; requestAnimationFrame(frame); }
      else if (!vis) running = false;
    }, { rootMargin: '80px' }).observe(cv);
    cv.dataset.engine = 'webgpu-chain';
    return true;
  } catch (e) { ERRS.push('hole webgpu: ' + e.message); return false; }
}

/* ---------------- BLACK HOLE — WebGL2 chain ---------------- */
function holeWebGL2(cv){
  try {
    var gl = cv.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
    if (!gl) return false;
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return false;
    function sh(type, src){ var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { ERRS.push('glsl: ' + gl.getShaderInfoLog(o)); throw new Error('compile'); } return o; }
    function prog(fsrc){ var p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, VS_GLSL)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fsrc));
      gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { ERRS.push('link: ' + gl.getProgramInfoLog(p)); throw new Error('link'); } return p; }
    var P = { scene: prog(S.hole_scene_glsl), bright: prog(S.hole_bright_glsl), blur: prog(S.hole_blur_glsl), comp: prog(S.hole_composite_glsl) };
    var vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    function makeTex(w, h){
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { t: t, f: f, w: w, h: h };
    }
    var sceneT = null, bloomA = null, bloomB = null;
    function makeTargets(w, h){
      [sceneT, bloomA, bloomB].forEach(function(x){ if (x) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); } });
      sceneT = makeTex(w, h);
      var bh = Math.min(360, h), bw = Math.max(1, Math.round(bh * w / h));
      bloomA = makeTex(bw, bh); bloomB = makeTex(bw, bh);
    }
    function loc(p, n){ return gl.getUniformLocation(p, n); }
    var BLURS = [ [1,0,1], [0,1,1], [1,0,2.4], [0,1,2.4] ];
    var running = false, t0 = performance.now();
    function drawPass(target, p, setup){
      gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null);
      gl.viewport(0, 0, target ? target.w : cv.width, target ? target.h : cv.height);
      gl.useProgram(p); setup();
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function frame(now){
      if (!running) return;
      var w = Math.max(2, Math.round(cv.clientWidth * 0.42)), h = Math.max(2, Math.round(cv.clientHeight * 0.42));
      if (cv.width !== w || cv.height !== h || !sceneT) { cv.width = w; cv.height = h; makeTargets(w, h); }
      var t = RM ? 8.5 : (now - t0) / 1000;
      var prog = U.hero || 0;
      drawPass(sceneT, P.scene, function(){
        gl.uniform2f(loc(P.scene, 'params.resolution'), w, h);
        gl.uniform2f(loc(P.scene, 'params.pointer'), -0.25 + prog * 1.05, 0.50 - prog * 0.22);
        gl.uniform1f(loc(P.scene, 'params.time'), t);
      });
      drawPass(bloomA, P.bright, function(){
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sceneT.t); gl.uniform1i(loc(P.bright, 'src'), 0);
      });
      var srcs = [bloomA, bloomB, bloomA, bloomB], tgts = [bloomB, bloomA, bloomB, bloomA];
      for (var i = 0; i < 4; i++) (function(i){
        drawPass(tgts[i], P.blur, function(){
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, srcs[i].t); gl.uniform1i(loc(P.blur, 'src'), 0);
          gl.uniform2f(loc(P.blur, 'blur.texelSize'), 1 / srcs[i].w, 1 / srcs[i].h);
          gl.uniform2f(loc(P.blur, 'blur.direction'), BLURS[i][0], BLURS[i][1]);
          gl.uniform1f(loc(P.blur, 'blur.radius'), BLURS[i][2]);
        });
      })(i);
      drawPass(null, P.comp, function(){
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sceneT.t); gl.uniform1i(loc(P.comp, 'scene'), 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, bloomA.t); gl.uniform1i(loc(P.comp, 'bloom'), 1);
      });
      gl.activeTexture(gl.TEXTURE0);
      if (RM) { running = false; return; }
      requestAnimationFrame(frame);
    }
    new IntersectionObserver(function(en){
      var vis = en[0].isIntersecting;
      if (vis && !running) { running = true; requestAnimationFrame(frame); }
      else if (!vis) running = false;
    }, { rootMargin: '80px' }).observe(cv);
    cv.dataset.engine = 'webgl2-chain';
    return true;
  } catch (e) { ERRS.push('hole webgl2: ' + e.message); return false; }
}

/* ---------------- single-pass FX (lava + grating) ---------------- */
async function fxWebGPU(cv, wgsl, getProg, fixedTime){
  if (!navigator.gpu) return false;
  try {
    var adapter = await navigator.gpu.requestAdapter();
    if (!adapter) return false;
    var device = await adapter.requestDevice();
    var ctx = cv.getContext('webgpu');
    if (!ctx) return false;
    var fmt = navigator.gpu.getPreferredCanvasFormat();
    ctx.configure({ device: device, format: fmt, alphaMode: 'opaque' });
    var mod = device.createShaderModule({ code: VS_WGSL + '\\n' + wgsl });
    var pipe = device.createRenderPipeline({ layout: 'auto',
      vertex: { module: mod, entryPoint: 'vs_main' },
      fragment: { module: mod, entryPoint: 'fs_main', targets: [{ format: fmt }] },
      primitive: { topology: 'triangle-list' } });
    var ubuf = device.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    var bg = device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: ubuf } }] });
    var running = false, t0 = performance.now();
    function frame(now){
      if (!running) return;
      var w = Math.max(2, Math.round(cv.clientWidth * 0.55)), h = Math.max(2, Math.round(cv.clientHeight * 0.55));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; ctx.configure({ device: device, format: fmt, alphaMode: 'opaque' }); }
      var t = RM ? fixedTime : (now - t0) / 1000;
      device.queue.writeBuffer(ubuf, 0, new Float32Array([t, getProg(), w, h, w * 0.5, h * 0.42]));
      var enc = device.createCommandEncoder();
      var pp = enc.beginRenderPass({ colorAttachments: [{ view: ctx.getCurrentTexture().createView(), clearValue: { r: 0, g: 0, b: 0, a: 1 }, loadOp: 'clear', storeOp: 'store' }] });
      pp.setPipeline(pipe); pp.setBindGroup(0, bg); pp.draw(3); pp.end();
      device.queue.submit([enc.finish()]);
      if (RM) { running = false; return; }
      requestAnimationFrame(frame);
    }
    new IntersectionObserver(function(en){
      var vis = en[0].isIntersecting;
      if (vis && !running) { running = true; requestAnimationFrame(frame); }
      else if (!vis) running = false;
    }, { rootMargin: '80px' }).observe(cv);
    cv.dataset.engine = 'webgpu-fx';
    return true;
  } catch (e) { ERRS.push('fx webgpu: ' + e.message); return false; }
}
function fxWebGL2(cv, fsrc, getProg, fixedTime){
  try {
    var gl = cv.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
    if (!gl) return false;
    function sh(type, src){ var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { ERRS.push('fx glsl: ' + gl.getShaderInfoLog(o)); throw new Error('compile'); } return o; }
    var p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS_GLSL)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fsrc));
    gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { ERRS.push('fx link: ' + gl.getProgramInfoLog(p)); throw new Error('link'); }
    var vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    var lTime = gl.getUniformLocation(p, 'u.time'), lProg = gl.getUniformLocation(p, 'u.prog'),
        lRes = gl.getUniformLocation(p, 'u.res'), lCen = gl.getUniformLocation(p, 'u.center');
    var running = false, t0 = performance.now();
    function frame(now){
      if (!running) return;
      var w = Math.max(2, Math.round(cv.clientWidth * 0.55)), h = Math.max(2, Math.round(cv.clientHeight * 0.55));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, w, h); gl.useProgram(p);
      gl.uniform1f(lTime, RM ? fixedTime : (now - t0) / 1000);
      gl.uniform1f(lProg, getProg());
      gl.uniform2f(lRes, w, h);
      gl.uniform2f(lCen, w * 0.5, h * 0.42);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (RM) { running = false; return; }
      requestAnimationFrame(frame);
    }
    new IntersectionObserver(function(en){
      var vis = en[0].isIntersecting;
      if (vis && !running) { running = true; requestAnimationFrame(frame); }
      else if (!vis) running = false;
    }, { rootMargin: '80px' }).observe(cv);
    cv.dataset.engine = 'webgl2-fx';
    return true;
  } catch (e) { ERRS.push('fx webgl2: ' + e.message); return false; }
}

/* ---------------- boot ---------------- */
(async function(){
  var heroC = document.getElementById('gpuHero');
  if (heroC) { var ok = await holeWebGPU(heroC); if (!ok) holeWebGL2(heroC); }
  var lavaC = document.getElementById('gpuLava');
  if (lavaC) { var okL = await fxWebGPU(lavaC, S.lava_wgsl, function(){ return U.close || 0; }, 3.0);
    if (!okL) fxWebGL2(lavaC, S.lava_glsl, function(){ return U.close || 0; }, 3.0); }
  var holoC = document.getElementById('gpuHolo');
  if (holoC) { var okH = await fxWebGPU(holoC, S.grating_wgsl, function(){ return U.holo || 0; }, 0.0);
    if (!okH) fxWebGL2(holoC, S.grating_glsl, function(){ return U.holo || 0; }, 0.0); }
})();

/* hero canvas follows the dive: scale up + fade as the thesis lands */
var heroSceneEl = document.getElementById('s-hero');
var heroCv = document.getElementById('gpuHero');
function heroFx(){
  if (!heroSceneEl || !heroCv) return;
  var hp = spOf(heroSceneEl);
  heroCv.style.transform = 'translate(-50%, -50%) scale(' + (1 + hp * 0.6) + ')';
  heroCv.style.opacity = String(1 - clamp01((hp - 0.78) / 0.2) * 0.92);
}
window.addEventListener('scroll', heroFx, { passive: true });
heroFx();
})();
</script>

<script>
/* vgpu REAL ASSET #4: raymarched fractal (vercel-labs/vgpu) — verbatim WGSL + GLSL ES 3.00 port, same HDR bloom chain as the black hole, behind the stats band */
(function () {
  const S = {\"fr_scene_wgsl\": \"struct Params {\\n  resolution: vec2f,\\n  yaw: f32,\\n  pitch: f32,\\n}\\n@group(0) @binding(0) var<uniform> params: Params;\\n\\nconst V0 = vec3f(0.0, 1.0, 0.0);\\nconst V1 = vec3f(0.94280904158, -0.33333333333, 0.0);\\nconst V2 = vec3f(-0.47140452079, -0.33333333333, 0.81649658093);\\nconst V3 = vec3f(-0.47140452079, -0.33333333333, -0.81649658093);\\n\\nfn closestVertex(p: vec3f) -> vec3f {\\n  var vertex = V0;\\n  var score = dot(p, V0);\\n  let score1 = dot(p, V1);\\n  if (score1 > score) {\\n    score = score1;\\n    vertex = V1;\\n  }\\n  let score2 = dot(p, V2);\\n  if (score2 > score) {\\n    score = score2;\\n    vertex = V2;\\n  }\\n  let score3 = dot(p, V3);\\n  if (score3 > score) {\\n    vertex = V3;\\n  }\\n  return vertex;\\n}\\n\\nfn fractalDistance(point: vec3f) -> f32 {\\n  var p = point;\\n  for (var level = 0; level < 6; level++) {\\n    p = 2.0 * p - closestVertex(p);\\n  }\\n  let d = max(\\n    max(dot(-V0, p), dot(-V1, p)),\\n    max(dot(-V2, p), dot(-V3, p)),\\n  ) - 0.33333333333;\\n  return d / 64.0;\\n}\\n\\nfn clipPlane(ro: vec3f, rd: vec3f, normal: vec3f, interval: vec2f) -> vec2f {\\n  let a = dot(normal, ro) - 0.33333333333;\\n  let b = dot(normal, rd);\\n  if (abs(b) < 0.000001) {\\n    if (a > 0.0) {\\n      return vec2f(1.0, -1.0);\\n    }\\n    return interval;\\n  }\\n  let t = -a / b;\\n  if (b < 0.0) {\\n    return vec2f(max(interval.x, t), interval.y);\\n  }\\n  return vec2f(interval.x, min(interval.y, t));\\n}\\n\\nfn outerInterval(ro: vec3f, rd: vec3f) -> vec2f {\\n  var bound = vec2f(-100000.0, 100000.0);\\n  bound = clipPlane(ro, rd, -V0, bound);\\n  bound = clipPlane(ro, rd, -V1, bound);\\n  bound = clipPlane(ro, rd, -V2, bound);\\n  bound = clipPlane(ro, rd, -V3, bound);\\n  return bound;\\n}\\n\\nfn normalAt(p: vec3f, e: f32) -> vec3f {\\n  let k0 = vec3f(1.0, -1.0, -1.0);\\n  let k1 = vec3f(-1.0, -1.0, 1.0);\\n  let k2 = vec3f(-1.0, 1.0, -1.0);\\n  let k3 = vec3f(1.0, 1.0, 1.0);\\n  return normalize(k0 * fractalDistance(p + k0 * e) + k1 * fractalDistance(p + k1 * e) +\\n    k2 * fractalDistance(p + k2 * e) + k3 * fractalDistance(p + k3 * e));\\n}\\n\\nfn ambientOcclusion(p: vec3f, n: vec3f) -> f32 {\\n  let d0 = fractalDistance(p + n * 0.012);\\n  let d1 = fractalDistance(p + n * 0.028);\\n  let d2 = fractalDistance(p + n * 0.060);\\n  let d3 = fractalDistance(p + n * 0.120);\\n  let occlusion = max(0.0, 0.012 - d0) * 8.0 + max(0.0, 0.028 - d1) * 3.0 +\\n    max(0.0, 0.060 - d2) * 1.2 + max(0.0, 0.120 - d3) * 0.35;\\n  return clamp(1.0 - occlusion, 0.55, 1.0);\\n}\\n\\n@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {\\n  let cp = cos(params.pitch);\\n  let sp = sin(params.pitch);\\n  let cy = cos(params.yaw);\\n  let sy = sin(params.yaw);\\n  let orbitTarget = vec3f(0.0, 0.18, 0.0);\\n  let orbitOffset = vec3f(3.15 * sy * cp, 3.15 * sp, 3.15 * cy * cp);\\n  let ro = orbitTarget + orbitOffset;\\n  let forward = normalize(orbitTarget - ro);\\n  let right = normalize(cross(forward, vec3f(0.0, 1.0, 0.0)));\\n  let up = cross(right, forward);\\n  var screen = uv * 2.0 - 1.0;\\n  screen.y = -screen.y;\\n  screen.x *= params.resolution.x / max(params.resolution.y, 1.0);\\n  let rd = normalize(forward + (right * screen.x + up * screen.y) * 0.32491969623);\\n  let bound = outerInterval(ro, rd);\\n  if (bound.x > bound.y || bound.y < 0.0) {\\n    return vec4f(0.0, 0.0, 0.0, 1.0);\\n  }\\n\\n  var t = max(bound.x, 0.0);\\n  var eps = 0.0;\\n  var hit = false;\\n  for (var step = 0; step < 96; step++) {\\n    let d = fractalDistance(ro + rd * t);\\n    eps = max(0.0008, 0.0003 * t);\\n    if (d < eps) {\\n      hit = true;\\n      break;\\n    }\\n    t += max(d * 0.8, eps * 0.5);\\n    if (t > bound.y || t > 6.0) {\\n      break;\\n    }\\n  }\\n  if (!hit || t > bound.y + eps || t > 6.0) {\\n    return vec4f(0.0, 0.0, 0.0, 1.0);\\n  }\\n  let p = ro + rd * t;\\n  let n = normalAt(p, max(0.0015, 2.0 * eps));\\n  let light = normalize(vec3f(-0.55, 0.78, 0.30));\\n  let diffuse = max(dot(n, light), 0.0);\\n  let ao = ambientOcclusion(p, n);\\n  let color = vec3f(ao * (0.11 + 1.55 * diffuse));\\n  return vec4f(color, 1.0);\\n}\\n\", \"fr_scene_glsl\": \"#version 300 es\\nprecision highp float;\\nprecision highp int;\\nstruct Params { vec2 resolution; float yaw; float pitch; };\\nuniform Params params;\\nconst vec3 V0 = vec3(0.0, 1.0, 0.0);\\nconst vec3 V1 = vec3(0.94280904158, -0.33333333333, 0.0);\\nconst vec3 V2 = vec3(-0.47140452079, -0.33333333333, 0.81649658093);\\nconst vec3 V3 = vec3(-0.47140452079, -0.33333333333, -0.81649658093);\\nvec3 closestVertex(vec3 p);\\nfloat fractalDistance(vec3 point);\\nvec2 clipPlane(vec3 ro, vec3 rd, vec3 normal, vec2 interval);\\nvec2 outerInterval(vec3 ro, vec3 rd);\\nvec3 normalAt(vec3 p, float e);\\nfloat ambientOcclusion(vec3 p, vec3 n);\\nvec4 fs_main_impl(vec2 uv);\\nvec3 closestVertex(vec3 p) {\\n  vec3 vertex = V0;\\n  float score = dot(p, V0);\\n  float score1 = dot(p, V1);\\n  if (score1 > score) {\\n    score = score1;\\n    vertex = V1;\\n  }\\n  float score2 = dot(p, V2);\\n  if (score2 > score) {\\n    score = score2;\\n    vertex = V2;\\n  }\\n  float score3 = dot(p, V3);\\n  if (score3 > score) {\\n    vertex = V3;\\n  }\\n  return vertex;\\n}\\nfloat fractalDistance(vec3 point) {\\n  vec3 p = point;\\n  for (int level = 0; level < 6; level++) {\\n    p = 2.0 * p - closestVertex(p);\\n  }\\n  float d = max( max(dot(-V0, p), dot(-V1, p)), max(dot(-V2, p), dot(-V3, p))) - 0.33333333333;\\n  return d / 64.0;\\n}\\nvec2 clipPlane(vec3 ro, vec3 rd, vec3 normal, vec2 interval) {\\n  float a = dot(normal, ro) - 0.33333333333;\\n  float b = dot(normal, rd);\\n  if (abs(b) < 0.000001) {\\n    if (a > 0.0) {\\n      return vec2(1.0, -1.0);\\n    }\\n    return interval;\\n  }\\n  float t = -a / b;\\n  if (b < 0.0) {\\n    return vec2(max(interval.x, t), interval.y);\\n  }\\n  return vec2(interval.x, min(interval.y, t));\\n}\\nvec2 outerInterval(vec3 ro, vec3 rd) {\\n  vec2 bound = vec2(-100000.0, 100000.0);\\n  bound = clipPlane(ro, rd, -V0, bound);\\n  bound = clipPlane(ro, rd, -V1, bound);\\n  bound = clipPlane(ro, rd, -V2, bound);\\n  bound = clipPlane(ro, rd, -V3, bound);\\n  return bound;\\n}\\nvec3 normalAt(vec3 p, float e) {\\n  vec3 k0 = vec3(1.0, -1.0, -1.0);\\n  vec3 k1 = vec3(-1.0, -1.0, 1.0);\\n  vec3 k2 = vec3(-1.0, 1.0, -1.0);\\n  vec3 k3 = vec3(1.0, 1.0, 1.0);\\n  return normalize(k0 * fractalDistance(p + k0 * e) + k1 * fractalDistance(p + k1 * e) + k2 * fractalDistance(p + k2 * e) + k3 * fractalDistance(p + k3 * e));\\n}\\nfloat ambientOcclusion(vec3 p, vec3 n) {\\n  float d0 = fractalDistance(p + n * 0.012);\\n  float d1 = fractalDistance(p + n * 0.028);\\n  float d2 = fractalDistance(p + n * 0.060);\\n  float d3 = fractalDistance(p + n * 0.120);\\n  float occlusion = max(0.0, 0.012 - d0) * 8.0 + max(0.0, 0.028 - d1) * 3.0 + max(0.0, 0.060 - d2) * 1.2 + max(0.0, 0.120 - d3) * 0.35;\\n  return clamp(1.0 - occlusion, 0.55, 1.0);\\n}\\nvec4 fs_main_impl(vec2 uv) {\\n  float cp = cos(params.pitch);\\n  float sp = sin(params.pitch);\\n  float cy = cos(params.yaw);\\n  float sy = sin(params.yaw);\\n  vec3 orbitTarget = vec3(0.0, 0.18, 0.0);\\n  vec3 orbitOffset = vec3(3.15 * sy * cp, 3.15 * sp, 3.15 * cy * cp);\\n  vec3 ro = orbitTarget + orbitOffset;\\n  vec3 forward = normalize(orbitTarget - ro);\\n  vec3 right = normalize(cross(forward, vec3(0.0, 1.0, 0.0)));\\n  vec3 up = cross(right, forward);\\n  vec2 screen = uv * 2.0 - 1.0;\\n  screen.y = -screen.y;\\n  screen.x *= params.resolution.x / max(params.resolution.y, 1.0);\\n  vec3 rd = normalize(forward + (right * screen.x + up * screen.y) * 0.32491969623);\\n  vec2 bound = outerInterval(ro, rd);\\n  if (bound.x > bound.y || bound.y < 0.0) {\\n    return vec4(0.0, 0.0, 0.0, 1.0);\\n  }\\n  float t = max(bound.x, 0.0);\\n  float eps = 0.0;\\n  bool hit = false;\\n  for (int stp = 0; stp < 96; stp++) {\\n    float d = fractalDistance(ro + rd * t);\\n    eps = max(0.0008, 0.0003 * t);\\n    if (d < eps) {\\n      hit = true;\\n      break;\\n    }\\n    t += max(d * 0.8, eps * 0.5);\\n    if (t > bound.y || t > 6.0) {\\n      break;\\n    }\\n  }\\n  if (!hit || t > bound.y + eps || t > 6.0) {\\n    return vec4(0.0, 0.0, 0.0, 1.0);\\n  }\\n  vec3 p = ro + rd * t;\\n  vec3 n = normalAt(p, max(0.0015, 2.0 * eps));\\n  vec3 light = normalize(vec3(-0.55, 0.78, 0.30));\\n  float diffuse = max(dot(n, light), 0.0);\\n  float ao = ambientOcclusion(p, n);\\n  vec3 color = vec3(ao * (0.11 + 1.55 * diffuse));\\n  return vec4(color, 1.0);\\n}\\nin vec2 vUv;\\nout vec4 fragOut;\\nvoid main() { fragOut = fs_main_impl(vUv); }\", \"fr_bright_wgsl\": \"@group(0) @binding(0) var src: texture_2d<f32>;\\n@group(0) @binding(1) var samp: sampler;\\n\\n@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {\\n  let color = textureSampleLevel(src, samp, uv, 0.0).rgb;\\n  let luminance = dot(color, vec3f(0.2126, 0.7152, 0.0722));\\n  // Quadratic soft knee around the threshold for smooth highlight roll-in.\\n  let knee = 0.25;\\n  let soft = clamp((luminance - 1.0 + knee) / (2.0 * knee), 0.0, 1.0);\\n  let softContribution = soft * soft * knee;\\n  let contribution = max(softContribution, luminance - 1.0);\\n  let weight = contribution / max(luminance, 0.0001);\\n  return vec4f(color * max(weight, 0.0), 1.0);\\n}\\n\", \"fr_bright_glsl\": \"#version 300 es\\nprecision highp float;\\nprecision highp int;\\nuniform sampler2D src;\\nvec4 fs_main_impl(vec2 uv);\\nvec4 fs_main_impl(vec2 uv) {\\n  vec3 color = textureLod(src, uv, 0.0).rgb;\\n  float luminance = dot(color, vec3(0.2126, 0.7152, 0.0722));\\n  float knee = 0.25;\\n  float soft = clamp((luminance - 1.0 + knee) / (2.0 * knee), 0.0, 1.0);\\n  float softContribution = soft * soft * knee;\\n  float contribution = max(softContribution, luminance - 1.0);\\n  float weight = contribution / max(luminance, 0.0001);\\n  return vec4(color * max(weight, 0.0), 1.0);\\n}\\nin vec2 vUv;\\nout vec4 fragOut;\\nvoid main() { fragOut = fs_main_impl(vUv); }\", \"fr_blur_wgsl\": \"struct Blur {\\n  texelSize: vec2f,\\n  direction: vec2f,\\n}\\n\\n@group(0) @binding(0) var src: texture_2d<f32>;\\n@group(0) @binding(1) var samp: sampler;\\n@group(0) @binding(2) var<uniform> blur: Blur;\\n\\n@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {\\n  // 9-tap Gaussian weights.\\n  let weights = array<f32, 5>(0.227027, 0.1945946, 0.1216216, 0.054054, 0.016216);\\n  let step = blur.texelSize * blur.direction * 1.6;\\n  var result = textureSampleLevel(src, samp, uv, 0.0).rgb * weights[0];\\n  for (var i = 1; i < 5; i++) {\\n    let offset = step * f32(i);\\n    result += textureSampleLevel(src, samp, uv + offset, 0.0).rgb * weights[i];\\n    result += textureSampleLevel(src, samp, uv - offset, 0.0).rgb * weights[i];\\n  }\\n  return vec4f(result, 1.0);\\n}\\n\", \"fr_blur_glsl\": \"#version 300 es\\nprecision highp float;\\nprecision highp int;\\nstruct Blur { vec2 texelSize; vec2 direction; };\\nuniform sampler2D src;\\nuniform Blur blur;\\nvec4 fs_main_impl(vec2 uv);\\nvec4 fs_main_impl(vec2 uv) {\\n  const float weights[5] = float[5](0.227027, 0.1945946, 0.1216216, 0.054054, 0.016216);\\n  vec2 stp = blur.texelSize * blur.direction * 1.6;\\n  vec3 result = textureLod(src, uv, 0.0).rgb * weights[0];\\n  for (int i = 1; i < 5; i++) {\\n    vec2 offset = stp * float(i);\\n    result += textureLod(src, uv + offset, 0.0).rgb * weights[i];\\n    result += textureLod(src, uv - offset, 0.0).rgb * weights[i];\\n  }\\n  return vec4(result, 1.0);\\n}\\nin vec2 vUv;\\nout vec4 fragOut;\\nvoid main() { fragOut = fs_main_impl(vUv); }\", \"fr_composite_wgsl\": \"struct Composite {\\n  bloomStrength: f32,\\n}\\n\\n@group(0) @binding(0) var scene: texture_2d<f32>;\\n@group(0) @binding(1) var bloom: texture_2d<f32>;\\n@group(0) @binding(2) var samp: sampler;\\n@group(0) @binding(3) var<uniform> composite: Composite;\\n\\nfn aces(x: vec3f) -> vec3f {\\n  let a = 2.51;\\n  let b = 0.03;\\n  let c = 2.43;\\n  let d = 0.59;\\n  let e = 0.14;\\n  return clamp(\\n    (x * (a * x + vec3f(b))) / (x * (c * x + vec3f(d)) + vec3f(e)),\\n    vec3f(0.0),\\n    vec3f(1.0),\\n  );\\n}\\n\\n@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {\\n  let hdrScene = textureSampleLevel(scene, samp, uv, 0.0).rgb;\\n  let hdrBloom = textureSampleLevel(bloom, samp, uv, 0.0).rgb;\\n  var color = hdrScene + hdrBloom * composite.bloomStrength;\\n\\n  color *= 1.05;\\n  color = aces(color);\\n\\n  color = pow(color, vec3f(1.0 / 2.2));\\n  return vec4f(color, 1.0);\\n}\\n\", \"fr_composite_glsl\": \"#version 300 es\\nprecision highp float;\\nprecision highp int;\\nstruct Composite { float bloomStrength; };\\nuniform sampler2D scene;\\nuniform sampler2D bloom;\\nuniform Composite composite;\\nvec3 aces(vec3 x);\\nvec4 fs_main_impl(vec2 uv);\\nvec3 aces(vec3 x) {\\n  float a = 2.51;\\n  float b = 0.03;\\n  float c = 2.43;\\n  float d = 0.59;\\n  float e = 0.14;\\n  return clamp( (x * (a * x + vec3(b))) / (x * (c * x + vec3(d)) + vec3(e)), vec3(0.0), vec3(1.0));\\n}\\nvec4 fs_main_impl(vec2 uv) {\\n  vec3 hdrScene = textureLod(scene, uv, 0.0).rgb;\\n  vec3 hdrBloom = textureLod(bloom, uv, 0.0).rgb;\\n  vec3 color = hdrScene + hdrBloom * composite.bloomStrength;\\n  color *= 1.05;\\n  color = aces(color);\\n  color = pow(color, vec3(1.0 / 2.2));\\n  return vec4(color, 1.0);\\n}\\nin vec2 vUv;\\nout vec4 fragOut;\\nvoid main() { fragOut = fs_main_impl(vUv); }\"};
  const cv = document.getElementById('gpuFractal');
  if (!cv || !S) return;
  const statsEl = document.getElementById('stats');
  window.__gpuErrors = window.__gpuErrors || [];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = false, prog = 0;
  function updProg() {
    const r = statsEl.getBoundingClientRect(), vh = innerHeight;
    prog = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
  }
  addEventListener('scroll', updProg, { passive: true }); updProg();
  new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; }), { rootMargin: '80px' }).observe(statsEl);
  const t0 = performance.now();
  const state = () => { const t = (performance.now() - t0) / 1000; return { yaw: t * 0.12 + prog * 1.4, pitch: 0.40 - prog * 0.15 }; };
  const VS_WGSL = \`@vertex fn vs_main(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  var p = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  return vec4f(p[i], 0.0, 1.0); }\`;
  const VS_WGSL_UV = \`@vertex fn vs_main(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  var p = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  return vec4f(p[i], 0.0, 1.0); }
struct VOut { @builtin(position) pos: vec4f, @location(0) uv: vec2f, }
@vertex fn vs_uv(@builtin(vertex_index) i: u32) -> VOut {
  var p = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  var o: VOut; o.pos = vec4f(p[i], 0.0, 1.0); o.uv = p[i] * 0.5 + 0.5; return o; }\`;
  const VS_GLSL = \`#version 300 es
out vec2 vUv;
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }\`;
  function sizeCanvas(scale) {
    const w = Math.max(2, Math.round(cv.clientWidth * scale)), h = Math.max(2, Math.round(cv.clientHeight * scale));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; return true; }
    return false;
  }
  async function bootGPU() {
    const gpu = await navigator.gpu.requestAdapter();
    if (!gpu) throw new Error('no adapter');
    const dev = await gpu.requestDevice();
    dev.lost.then(() => { window.__gpuErrors.push('fr device lost'); });
    const ctx = cv.getContext('webgpu');
    const FMT = navigator.gpu.getPreferredCanvasFormat();
    ctx.configure({ device: dev, format: FMT, alphaMode: 'opaque' });
    const pipe = (wgsl) => dev.createRenderPipeline({ layout: 'auto', vertex: { module: dev.createShaderModule({ code: VS_WGSL_UV }), entryPoint: 'vs_uv' }, fragment: { module: dev.createShaderModule({ code: wgsl }), entryPoint: 'fs_main', targets: [{ format: 'rgba16float' }] }, primitive: { topology: 'triangle-list' } });
    const pipeFinal = (wgsl) => dev.createRenderPipeline({ layout: 'auto', vertex: { module: dev.createShaderModule({ code: VS_WGSL_UV }), entryPoint: 'vs_uv' }, fragment: { module: dev.createShaderModule({ code: wgsl }), entryPoint: 'fs_main', targets: [{ format: FMT }] }, primitive: { topology: 'triangle-list' } });
    const pScene = pipe(S.fr_scene_wgsl), pBright = pipe(S.fr_bright_wgsl), pBlur = pipe(S.fr_blur_wgsl), pComp = pipeFinal(S.fr_composite_wgsl);
    const samp = dev.createSampler({ magFilter: 'linear', minFilter: 'linear' });
    const mkT = (w, h) => dev.createTexture({ size: [w, h], format: 'rgba16float', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING });
    const ub = (n) => dev.createBuffer({ size: n, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const uScene = ub(16), uBlur = ub(16), uComp = ub(16);
    dev.queue.writeBuffer(uComp, 0, new Float32Array([0.65, 0, 0, 0]));
    let W = 0, H = 0, scene, bA, bB, bgScene, bgBright, bgBlurH, bgBlurV, bgComp;
    function rebuild() {
      sizeCanvas(0.5); W = cv.width; H = cv.height;
      if (scene) { scene.destroy(); bA.destroy(); bB.destroy(); }
      scene = mkT(W, H);
      const bh = Math.max(1, Math.min(360, H)), bw = Math.max(1, Math.round(bh * W / H));
      bA = mkT(bw, bh); bB = mkT(bw, bh);
      bgComp = dev.createBindGroup({ layout: pComp.getBindGroupLayout(0), entries: [
        { binding: 0, resource: scene.createView() }, { binding: 1, resource: bA.createView() },
        { binding: 2, resource: samp }, { binding: 3, resource: { buffer: uComp } }] });
      bgBright = dev.createBindGroup({ layout: pBright.getBindGroupLayout(0), entries: [
        { binding: 0, resource: scene.createView() }, { binding: 1, resource: samp }] });
      bgBlurH = dev.createBindGroup({ layout: pBlur.getBindGroupLayout(0), entries: [
        { binding: 0, resource: { buffer: uBlur } }, { binding: 1, resource: bA.createView() }, { binding: 2, resource: samp }] });
      bgBlurV = dev.createBindGroup({ layout: pBlur.getBindGroupLayout(0), entries: [
        { binding: 0, resource: { buffer: uBlur } }, { binding: 1, resource: bB.createView() }, { binding: 2, resource: samp }] });
      bgScene = dev.createBindGroup({ layout: pScene.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: uScene } }] });
      cv._bloomSize = [bw, bh];
    }
    rebuild();
    cv.dataset.engine = 'webgpu-fractal';
    function frame() {
      if (sizeCanvas(0.5)) rebuild();
      const st = state();
      dev.queue.writeBuffer(uScene, 0, new Float32Array([W, H, st.yaw, st.pitch]));
      const [bw, bh] = cv._bloomSize;
      const enc = dev.createCommandEncoder();
      const pass = (target, pipe2, bg) => {
        const p = enc.beginRenderPass({ colorAttachments: [{ view: target, loadOp: 'clear', clearValue: { r: 0, g: 0, b: 0, a: 1 }, storeOp: 'store' }] });
        p.setPipeline(pipe2); p.setBindGroup(0, bg); p.draw(3); p.end();
      };
      pass(scene.createView(), pScene, bgScene);
      pass(bA.createView(), pBright, bgBright);
      dev.queue.writeBuffer(uBlur, 0, new Float32Array([1 / bw, 1 / bh, 1, 0]));
      pass(bB.createView(), pBlur, bgBlurH);
      dev.queue.writeBuffer(uBlur, 0, new Float32Array([1 / bw, 1 / bh, 0, 1]));
      pass(bA.createView(), pBlur, bgBlurV);
      pass(ctx.getCurrentTexture().createView(), pComp, bgComp);
      dev.queue.submit([enc.finish()]);
    }
    if (RM) { frame(); return; }
    (function loop() { requestAnimationFrame(loop); if (visible) frame(); })();
  }
  function bootGL() {
    const gl = cv.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error('no webgl2');
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no float RT');
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { window.__gpuErrors.push('fr glsl: ' + gl.getShaderInfoLog(s)); throw new Error('compile'); } return s; };
    const prog = (fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS_GLSL)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { window.__gpuErrors.push('fr link: ' + gl.getProgramInfoLog(p)); throw new Error('link'); } return p; };
    const P = { scene: prog(S.fr_scene_glsl), bright: prog(S.fr_bright_glsl), blur: prog(S.fr_blur_glsl), comp: prog(S.fr_composite_glsl) };
    const mkT = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return { t, f, w, h }; };
    let W = 0, H = 0, scene, bA, bB;
    function rebuild() {
      sizeCanvas(0.45); W = cv.width; H = cv.height;
      scene = mkT(W, H);
      const bh = Math.max(1, Math.min(360, H)), bw = Math.max(1, Math.round(bh * W / H));
      bA = mkT(bw, bh); bB = mkT(bw, bh);
    }
    rebuild();
    cv.dataset.engine = 'webgl2-fractal';
    const draw = (p, target, setup) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null);
      gl.viewport(0, 0, target ? target.w : W, target ? target.h : H);
      gl.useProgram(p); if (setup) setup(p); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const bind = (p, name, tex, unit) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(gl.getUniformLocation(p, name), unit); };
    function frame() {
      if (sizeCanvas(0.45)) rebuild();
      const st = state();
      draw(P.scene, scene, (p) => {
        gl.uniform2f(gl.getUniformLocation(p, 'params.resolution'), W, H);
        gl.uniform1f(gl.getUniformLocation(p, 'params.yaw'), st.yaw);
        gl.uniform1f(gl.getUniformLocation(p, 'params.pitch'), st.pitch);
      });
      draw(P.bright, bA, (p) => bind(p, 'src', scene.t, 0));
      draw(P.blur, bB, (p) => { bind(p, 'src', bA.t, 0);
        gl.uniform2f(gl.getUniformLocation(p, 'blur.texelSize'), 1 / bA.w, 1 / bA.h);
        gl.uniform2f(gl.getUniformLocation(p, 'blur.direction'), 1, 0); });
      draw(P.blur, bA, (p) => { bind(p, 'src', bB.t, 0);
        gl.uniform2f(gl.getUniformLocation(p, 'blur.texelSize'), 1 / bB.w, 1 / bB.h);
        gl.uniform2f(gl.getUniformLocation(p, 'blur.direction'), 0, 1); });
      draw(P.comp, null, (p) => { bind(p, 'scene', scene.t, 0); bind(p, 'bloom', bA.t, 1);
        gl.uniform1f(gl.getUniformLocation(p, 'composite.bloomStrength'), 0.65); });
    }
    if (RM) { frame(); return; }
    (function loop() { requestAnimationFrame(loop); if (visible) frame(); })();
  }
  (async () => {
    try { if (navigator.gpu) { await bootGPU(); return; } throw new Error('no webgpu'); }
    catch (e) { try { bootGL(); } catch (e2) { cv.dataset.engine = 'failed'; window.__gpuErrors.push('fractal: ' + e2.message); } }
  })();
})();

</script>
<script>
/* Reel 17 (Charles Liu, 10 effects that don't feel like AI slop):
   #5 genie scroll — publication cards pinch with scroll velocity, snap back at rest
   #9 cylinder carousel — project panels bend around a tilted cylinder while travelling */
(function () {
  var card1 = document.getElementById('card1'), card2 = document.getElementById('card2');
  var panels = Array.prototype.slice.call(document.querySelectorAll('.h-panel'));
  var projEl = document.getElementById('proj');
  [card1, card2].forEach(function (c) {
    if (c) c.style.transition = 'scale .5s cubic-bezier(.2,.9,.25,1.15)';
  });
  var lastY = window.scrollY, vel = 0, pinch = 1;
  function loop() {
    requestAnimationFrame(loop);
    var y = window.scrollY, v = y - lastY; lastY = y;
    vel += (Math.abs(v) - vel) * 0.35;
    var target = 1 - Math.min(0.085, vel * 0.0016);
    var next = pinch + (target - pinch) * (target < pinch ? 0.5 : 0.12);
    if (Math.abs(next - pinch) > 0.0004) {
      pinch = next;
      var s = '1 ' + pinch.toFixed(4);
      if (card1) card1.style.scale = s;
      if (card2) card2.style.scale = s;
    }
    /* cylinder bend: rotate each panel by its distance from viewport center */
    if (projEl) {
      var r = projEl.getBoundingClientRect();
      if (r.bottom > -200 && r.top < innerHeight + 200) {
        var vw = window.innerWidth;
        for (var i = 0; i < panels.length; i++) {
          var pr = panels[i].getBoundingClientRect();
          if (pr.width === 0) continue;
          var off = (pr.left + pr.width / 2 - vw / 2) / vw; /* -0.5..0.5 across screen */
          var ry = (-off * 30).toFixed(2);
          var tz = (-Math.abs(off) * 150).toFixed(0);
          var t = 'rotateY(' + ry + 'deg) translateZ(' + tz + 'px)';
          if (panels[i].style.transform !== t) panels[i].style.transform = t;
        }
      }
    }
  }
  requestAnimationFrame(loop);
})();

</script>
<script>
/* vgpu REAL ASSET #5: Interactive Fluid (vercel-labs/vgpu) — compute-storage sim on WebGPU (verbatim WGSL),
   texture-based port of the identical math on WebGL2. Reel 17 effect #1: liquid cursor reveal.
   Drives #gpuFlow behind the projects panels: real pointer stirs it, scrolling stirs it, idle emitters keep it alive. */
(function () {
  const S = {\"fl_advvel\": \"struct Grid {\\n  size: vec2u,\\n  dye_size: vec2u,\\n}\\n\\nstruct Input {\\n  step: u32,\\n  pointer_active: f32,\\n  pointer_from: vec2f,\\n  pointer_to: vec2f,\\n  pointer_velocity: vec2f,\\n  pointer_color: vec4f,\\n  idle_a: vec4f,\\n  idle_b: vec4f,\\n}\\n\\nfn index_of(p: vec2i, size: vec2u) -> u32 {\\n  let q = clamp(p, vec2i(0), vec2i(size) - 1);\\n  return u32(q.y) * size.x + u32(q.x);\\n}\\n\\nfn cell_uv(p: vec2i, size: vec2u) -> vec2f {\\n  return (vec2f(p) + 0.5) / vec2f(size);\\n}\\n\\nfn segment_weight(\\n  p: vec2f,\\n  a: vec2f,\\n  b: vec2f,\\n  radius_squared: f32,\\n  aspect: f32,\\n) -> f32 {\\n  let scale = vec2f(aspect, 1.0);\\n  let point = p * scale;\\n  let origin = a * scale;\\n  let delta = (b - a) * scale;\\n  let t = clamp(dot(point - origin, delta) / max(dot(delta, delta), 1e-7), 0.0, 1.0);\\n  let d = point - (origin + t * delta);\\n  return exp(-dot(d, d) / radius_squared);\\n}\\n\\nfn emitter_weight(p: vec2f, emitter: vec4f, aspect: f32) -> f32 {\\n  let d = (p - emitter.xy) * vec2f(aspect, 1.0);\\n  return exp(-dot(d, d) / emitter.w) * emitter.z;\\n}\\n\\n@group(0) @binding(0) var<uniform> grid: Grid;\\n@group(0) @binding(1) var<uniform> input: Input;\\n@group(0) @binding(2) var<storage, read> src: array<vec2f>;\\n@group(0) @binding(3) var<storage, read_write> dst: array<vec2f>;\\n\\nfn sample_velocity(p: vec2f) -> vec2f {\\n  let coord = clamp(p * vec2f(grid.size) - 0.5, vec2f(0), vec2f(grid.size) - 1.0);\\n  let cell = vec2i(floor(coord));\\n  let f = fract(coord);\\n  let bottom = mix(src[index_of(cell, grid.size)], src[index_of(cell + vec2i(1, 0), grid.size)], f.x);\\n  let top = mix(src[index_of(cell + vec2i(0, 1), grid.size)], src[index_of(cell + vec2i(1, 1), grid.size)], f.x);\\n  return mix(bottom, top, f.y);\\n}\\n\\n@compute @workgroup_size(8, 8)\\nfn main(@builtin(global_invocation_id) id: vec3u) {\\n  if (any(id.xy >= grid.size)) { return; }\\n  let cell = vec2i(id.xy);\\n  let p = cell_uv(cell, grid.size);\\n  let aspect = f32(grid.size.x) / f32(grid.size.y);\\n  let dt = 1.0 / 60.0;\\n  let source_velocity = src[index_of(cell, grid.size)];\\n  let backtrace = clamp(p - dt * source_velocity, 0.5 / vec2f(grid.size), 1.0 - 0.5 / vec2f(grid.size));\\n  var velocity = 0.98 * sample_velocity(backtrace);\\n\\n  let weight_a = emitter_weight(p, input.idle_a, aspect);\\n  let weight_b = emitter_weight(p, input.idle_b, aspect);\\n  let time = f32(input.step) / 60.0;\\n  let tangent_a = vec2f(0.28 * 0.73 * cos(0.73 * time), 0.22 * 1.09 * cos(1.09 * time + 0.4));\\n  let tangent_b = vec2f(0.26 * 0.61 * cos(0.61 * time + 3.14159265), 0.24 * 0.97 * cos(0.97 * time + 2.1));\\n  velocity += dt * (weight_a * (2.6 * tangent_a + 2.0 * vec2f(-tangent_a.y, tangent_a.x))\\n                  + weight_b * (2.6 * tangent_b - 2.0 * vec2f(-tangent_b.y, tangent_b.x)));\\n\\n  if (input.pointer_active > 0.0) {\\n    let weight = segment_weight(p, input.pointer_from, input.pointer_to, 0.002, aspect);\\n    velocity += weight * input.pointer_velocity * 0.8;\\n  }\\n\\n  let speed = length(velocity);\\n  if (speed > 2.5) { velocity *= 2.5 / speed; }\\n  dst[index_of(cell, grid.size)] = velocity;\\n}\\n\", \"fl_curl\": \"struct Grid {\\n  size: vec2u,\\n  dye_size: vec2u,\\n}\\n\\nstruct Input {\\n  step: u32,\\n  pointer_active: f32,\\n  pointer_from: vec2f,\\n  pointer_to: vec2f,\\n  pointer_velocity: vec2f,\\n  pointer_color: vec4f,\\n  idle_a: vec4f,\\n  idle_b: vec4f,\\n}\\n\\nfn index_of(p: vec2i, size: vec2u) -> u32 {\\n  let q = clamp(p, vec2i(0), vec2i(size) - 1);\\n  return u32(q.y) * size.x + u32(q.x);\\n}\\n\\nfn cell_uv(p: vec2i, size: vec2u) -> vec2f {\\n  return (vec2f(p) + 0.5) / vec2f(size);\\n}\\n\\nfn segment_weight(\\n  p: vec2f,\\n  a: vec2f,\\n  b: vec2f,\\n  radius_squared: f32,\\n  aspect: f32,\\n) -> f32 {\\n  let scale = vec2f(aspect, 1.0);\\n  let point = p * scale;\\n  let origin = a * scale;\\n  let delta = (b - a) * scale;\\n  let t = clamp(dot(point - origin, delta) / max(dot(delta, delta), 1e-7), 0.0, 1.0);\\n  let d = point - (origin + t * delta);\\n  return exp(-dot(d, d) / radius_squared);\\n}\\n\\nfn emitter_weight(p: vec2f, emitter: vec4f, aspect: f32) -> f32 {\\n  let d = (p - emitter.xy) * vec2f(aspect, 1.0);\\n  return exp(-dot(d, d) / emitter.w) * emitter.z;\\n}\\n\\n@group(0) @binding(0) var<uniform> grid: Grid;\\n@group(0) @binding(1) var<storage, read> velocity: array<vec2f>;\\n@group(0) @binding(2) var<storage, read_write> curl: array<f32>;\\n\\n@compute @workgroup_size(8, 8)\\nfn main(@builtin(global_invocation_id) id: vec3u) {\\n  if (any(id.xy >= grid.size)) { return; }\\n  let p = vec2i(id.xy);\\n  let left = velocity[index_of(p - vec2i(1, 0), grid.size)].y;\\n  let right = velocity[index_of(p + vec2i(1, 0), grid.size)].y;\\n  let top = velocity[index_of(p + vec2i(0, 1), grid.size)].x;\\n  let bottom = velocity[index_of(p - vec2i(0, 1), grid.size)].x;\\n  curl[index_of(p, grid.size)] = 0.5 * (right - left - top + bottom);\\n}\\n\", \"fl_vort\": \"struct Grid {\\n  size: vec2u,\\n  dye_size: vec2u,\\n}\\n\\nstruct Input {\\n  step: u32,\\n  pointer_active: f32,\\n  pointer_from: vec2f,\\n  pointer_to: vec2f,\\n  pointer_velocity: vec2f,\\n  pointer_color: vec4f,\\n  idle_a: vec4f,\\n  idle_b: vec4f,\\n}\\n\\nfn index_of(p: vec2i, size: vec2u) -> u32 {\\n  let q = clamp(p, vec2i(0), vec2i(size) - 1);\\n  return u32(q.y) * size.x + u32(q.x);\\n}\\n\\nfn cell_uv(p: vec2i, size: vec2u) -> vec2f {\\n  return (vec2f(p) + 0.5) / vec2f(size);\\n}\\n\\nfn segment_weight(\\n  p: vec2f,\\n  a: vec2f,\\n  b: vec2f,\\n  radius_squared: f32,\\n  aspect: f32,\\n) -> f32 {\\n  let scale = vec2f(aspect, 1.0);\\n  let point = p * scale;\\n  let origin = a * scale;\\n  let delta = (b - a) * scale;\\n  let t = clamp(dot(point - origin, delta) / max(dot(delta, delta), 1e-7), 0.0, 1.0);\\n  let d = point - (origin + t * delta);\\n  return exp(-dot(d, d) / radius_squared);\\n}\\n\\nfn emitter_weight(p: vec2f, emitter: vec4f, aspect: f32) -> f32 {\\n  let d = (p - emitter.xy) * vec2f(aspect, 1.0);\\n  return exp(-dot(d, d) / emitter.w) * emitter.z;\\n}\\n\\n@group(0) @binding(0) var<uniform> grid: Grid;\\n@group(0) @binding(1) var<storage, read> src: array<vec2f>;\\n@group(0) @binding(2) var<storage, read> curl: array<f32>;\\n@group(0) @binding(3) var<storage, read_write> dst: array<vec2f>;\\n\\n@compute @workgroup_size(8, 8)\\nfn main(@builtin(global_invocation_id) id: vec3u) {\\n  if (any(id.xy >= grid.size)) { return; }\\n  let p = vec2i(id.xy);\\n  let left = abs(curl[index_of(p - vec2i(1, 0), grid.size)]);\\n  let right = abs(curl[index_of(p + vec2i(1, 0), grid.size)]);\\n  let top = abs(curl[index_of(p + vec2i(0, 1), grid.size)]);\\n  let bottom = abs(curl[index_of(p - vec2i(0, 1), grid.size)]);\\n  let center = curl[index_of(p, grid.size)];\\n\\n  var force = 0.5 * vec2f(top - bottom, right - left);\\n  force /= length(force) + 0.0001;\\n  force *= 20.0 * center;\\n  force.y *= -1.0;\\n\\n  var velocity = src[index_of(p, grid.size)] + force / 60.0;\\n  let speed = length(velocity);\\n  if (speed > 2.5) { velocity *= 2.5 / speed; }\\n  dst[index_of(p, grid.size)] = velocity;\\n}\\n\", \"fl_div\": \"struct Grid {\\n  size: vec2u,\\n  dye_size: vec2u,\\n}\\n\\nstruct Input {\\n  step: u32,\\n  pointer_active: f32,\\n  pointer_from: vec2f,\\n  pointer_to: vec2f,\\n  pointer_velocity: vec2f,\\n  pointer_color: vec4f,\\n  idle_a: vec4f,\\n  idle_b: vec4f,\\n}\\n\\nfn index_of(p: vec2i, size: vec2u) -> u32 {\\n  let q = clamp(p, vec2i(0), vec2i(size) - 1);\\n  return u32(q.y) * size.x + u32(q.x);\\n}\\n\\nfn cell_uv(p: vec2i, size: vec2u) -> vec2f {\\n  return (vec2f(p) + 0.5) / vec2f(size);\\n}\\n\\nfn segment_weight(\\n  p: vec2f,\\n  a: vec2f,\\n  b: vec2f,\\n  radius_squared: f32,\\n  aspect: f32,\\n) -> f32 {\\n  let scale = vec2f(aspect, 1.0);\\n  let point = p * scale;\\n  let origin = a * scale;\\n  let delta = (b - a) * scale;\\n  let t = clamp(dot(point - origin, delta) / max(dot(delta, delta), 1e-7), 0.0, 1.0);\\n  let d = point - (origin + t * delta);\\n  return exp(-dot(d, d) / radius_squared);\\n}\\n\\nfn emitter_weight(p: vec2f, emitter: vec4f, aspect: f32) -> f32 {\\n  let d = (p - emitter.xy) * vec2f(aspect, 1.0);\\n  return exp(-dot(d, d) / emitter.w) * emitter.z;\\n}\\n\\n@group(0) @binding(0) var<uniform> grid: Grid;\\n@group(0) @binding(1) var<storage, read> velocity: array<vec2f>;\\n@group(0) @binding(2) var<storage, read_write> divergence: array<f32>;\\n\\n@compute @workgroup_size(8, 8)\\nfn main(@builtin(global_invocation_id) id: vec3u) {\\n  if (any(id.xy >= grid.size)) { return; }\\n  let p = vec2i(id.xy);\\n  let last = vec2i(grid.size) - 1;\\n  let l = select(velocity[index_of(p - vec2i(1, 0), grid.size)].x, 0.0, p.x == 0);\\n  let r = select(velocity[index_of(p + vec2i(1, 0), grid.size)].x, 0.0, p.x == last.x);\\n  let b = select(velocity[index_of(p - vec2i(0, 1), grid.size)].y, 0.0, p.y == 0);\\n  let t = select(velocity[index_of(p + vec2i(0, 1), grid.size)].y, 0.0, p.y == last.y);\\n  divergence[index_of(p, grid.size)] =\\n    (r - l)*.5*f32(grid.size.x) + (t - b)*.5*f32(grid.size.y);\\n}\\n\", \"fl_pres\": \"struct Grid {\\n  size: vec2u,\\n  dye_size: vec2u,\\n}\\n\\nstruct Input {\\n  step: u32,\\n  pointer_active: f32,\\n  pointer_from: vec2f,\\n  pointer_to: vec2f,\\n  pointer_velocity: vec2f,\\n  pointer_color: vec4f,\\n  idle_a: vec4f,\\n  idle_b: vec4f,\\n}\\n\\nfn index_of(p: vec2i, size: vec2u) -> u32 {\\n  let q = clamp(p, vec2i(0), vec2i(size) - 1);\\n  return u32(q.y) * size.x + u32(q.x);\\n}\\n\\nfn cell_uv(p: vec2i, size: vec2u) -> vec2f {\\n  return (vec2f(p) + 0.5) / vec2f(size);\\n}\\n\\nfn segment_weight(\\n  p: vec2f,\\n  a: vec2f,\\n  b: vec2f,\\n  radius_squared: f32,\\n  aspect: f32,\\n) -> f32 {\\n  let scale = vec2f(aspect, 1.0);\\n  let point = p * scale;\\n  let origin = a * scale;\\n  let delta = (b - a) * scale;\\n  let t = clamp(dot(point - origin, delta) / max(dot(delta, delta), 1e-7), 0.0, 1.0);\\n  let d = point - (origin + t * delta);\\n  return exp(-dot(d, d) / radius_squared);\\n}\\n\\nfn emitter_weight(p: vec2f, emitter: vec4f, aspect: f32) -> f32 {\\n  let d = (p - emitter.xy) * vec2f(aspect, 1.0);\\n  return exp(-dot(d, d) / emitter.w) * emitter.z;\\n}\\n\\nstruct PressureParams {\\n  decay: f32,\\n}\\n@group(0) @binding(0) var<uniform> grid: Grid;\\n@group(0) @binding(1) var<uniform> params: PressureParams;\\n@group(0) @binding(2) var<storage, read> src: array<f32>;\\n@group(0) @binding(3) var<storage, read> divergence: array<f32>;\\n@group(0) @binding(4) var<storage, read_write> dst: array<f32>;\\n\\n@compute @workgroup_size(8, 8)\\nfn main(@builtin(global_invocation_id) id: vec3u) {\\n  if (any(id.xy >= grid.size)) { return; }\\n  let p = vec2i(id.xy);\\n  let i = index_of(p, grid.size);\\n  let center = src[i];\\n  let last = vec2i(grid.size) - 1;\\n  let left = select(src[index_of(p - vec2i(1, 0), grid.size)], center, p.x == 0) * params.decay;\\n  let right = select(src[index_of(p + vec2i(1, 0), grid.size)], center, p.x == last.x) * params.decay;\\n  let bottom = select(src[index_of(p - vec2i(0, 1), grid.size)], center, p.y == 0) * params.decay;\\n  let top = select(src[index_of(p + vec2i(0, 1), grid.size)], center, p.y == last.y) * params.decay;\\n  let wx = f32(grid.size.x * grid.size.x);\\n  let wy = f32(grid.size.y * grid.size.y);\\n  dst[i] = ((left + right) * wx + (bottom + top) * wy - divergence[i]) / (2.0 * wx + 2.0 * wy);\\n}\\n\", \"fl_proj\": \"struct Grid {\\n  size: vec2u,\\n  dye_size: vec2u,\\n}\\n\\nstruct Input {\\n  step: u32,\\n  pointer_active: f32,\\n  pointer_from: vec2f,\\n  pointer_to: vec2f,\\n  pointer_velocity: vec2f,\\n  pointer_color: vec4f,\\n  idle_a: vec4f,\\n  idle_b: vec4f,\\n}\\n\\nfn index_of(p: vec2i, size: vec2u) -> u32 {\\n  let q = clamp(p, vec2i(0), vec2i(size) - 1);\\n  return u32(q.y) * size.x + u32(q.x);\\n}\\n\\nfn cell_uv(p: vec2i, size: vec2u) -> vec2f {\\n  return (vec2f(p) + 0.5) / vec2f(size);\\n}\\n\\nfn segment_weight(\\n  p: vec2f,\\n  a: vec2f,\\n  b: vec2f,\\n  radius_squared: f32,\\n  aspect: f32,\\n) -> f32 {\\n  let scale = vec2f(aspect, 1.0);\\n  let point = p * scale;\\n  let origin = a * scale;\\n  let delta = (b - a) * scale;\\n  let t = clamp(dot(point - origin, delta) / max(dot(delta, delta), 1e-7), 0.0, 1.0);\\n  let d = point - (origin + t * delta);\\n  return exp(-dot(d, d) / radius_squared);\\n}\\n\\nfn emitter_weight(p: vec2f, emitter: vec4f, aspect: f32) -> f32 {\\n  let d = (p - emitter.xy) * vec2f(aspect, 1.0);\\n  return exp(-dot(d, d) / emitter.w) * emitter.z;\\n}\\n\\n@group(0) @binding(0) var<uniform> grid: Grid;\\n@group(0) @binding(1) var<storage, read> src: array<vec2f>;\\n@group(0) @binding(2) var<storage, read> pressure: array<f32>;\\n@group(0) @binding(3) var<storage, read_write> dst: array<vec2f>;\\n\\n@compute @workgroup_size(8, 8)\\nfn main(@builtin(global_invocation_id) id: vec3u) {\\n  if (any(id.xy >= grid.size)) { return; }\\n  let p = vec2i(id.xy);\\n  let last = vec2i(grid.size) - 1;\\n  let c = pressure[index_of(p, grid.size)];\\n  let l = select(pressure[index_of(p - vec2i(1, 0), grid.size)], c, p.x == 0);\\n  let r = select(pressure[index_of(p + vec2i(1, 0), grid.size)], c, p.x == last.x);\\n  let b = select(pressure[index_of(p - vec2i(0, 1), grid.size)], c, p.y == 0);\\n  let t = select(pressure[index_of(p + vec2i(0, 1), grid.size)], c, p.y == last.y);\\n  var u = src[index_of(p, grid.size)] - vec2f(\\n    (r - l)*.5*f32(grid.size.x),\\n    (t - b)*.5*f32(grid.size.y),\\n  );\\n  if (p.x == 0 && u.x < 0.0) { u.x = 0.0; }\\n  if (p.x == last.x && u.x > 0.0) { u.x = 0.0; }\\n  if (p.y == 0 && u.y < 0.0) { u.y = 0.0; }\\n  if (p.y == last.y && u.y > 0.0) { u.y = 0.0; }\\n  let s = length(u);\\n  if (s > 2.5) { u *= 2.5 / s; }\\n  dst[index_of(p, grid.size)] = u;\\n}\\n\", \"fl_advdye\": \"struct Grid {\\n  size: vec2u,\\n  dye_size: vec2u,\\n}\\n\\nstruct Input {\\n  step: u32,\\n  pointer_active: f32,\\n  pointer_from: vec2f,\\n  pointer_to: vec2f,\\n  pointer_velocity: vec2f,\\n  pointer_color: vec4f,\\n  idle_a: vec4f,\\n  idle_b: vec4f,\\n}\\n\\nfn index_of(p: vec2i, size: vec2u) -> u32 {\\n  let q = clamp(p, vec2i(0), vec2i(size) - 1);\\n  return u32(q.y) * size.x + u32(q.x);\\n}\\n\\nfn cell_uv(p: vec2i, size: vec2u) -> vec2f {\\n  return (vec2f(p) + 0.5) / vec2f(size);\\n}\\n\\nfn segment_weight(\\n  p: vec2f,\\n  a: vec2f,\\n  b: vec2f,\\n  radius_squared: f32,\\n  aspect: f32,\\n) -> f32 {\\n  let scale = vec2f(aspect, 1.0);\\n  let point = p * scale;\\n  let origin = a * scale;\\n  let delta = (b - a) * scale;\\n  let t = clamp(dot(point - origin, delta) / max(dot(delta, delta), 1e-7), 0.0, 1.0);\\n  let d = point - (origin + t * delta);\\n  return exp(-dot(d, d) / radius_squared);\\n}\\n\\nfn emitter_weight(p: vec2f, emitter: vec4f, aspect: f32) -> f32 {\\n  let d = (p - emitter.xy) * vec2f(aspect, 1.0);\\n  return exp(-dot(d, d) / emitter.w) * emitter.z;\\n}\\n\\n@group(0) @binding(0) var<uniform> grid: Grid;\\n@group(0) @binding(1) var<uniform> input: Input;\\n@group(0) @binding(2) var<storage, read> src: array<vec4f>;\\n@group(0) @binding(3) var<storage, read> velocity: array<vec2f>;\\n@group(0) @binding(4) var<storage, read_write> dst: array<vec4f>;\\n\\nfn sample_dye(p: vec2f) -> vec4f {\\n  let coord = clamp(p * vec2f(grid.dye_size) - 0.5, vec2f(0), vec2f(grid.dye_size) - 1.0);\\n  let cell = vec2i(floor(coord));\\n  let f = fract(coord);\\n  let bottom = mix(src[index_of(cell, grid.dye_size)], src[index_of(cell + vec2i(1, 0), grid.dye_size)], f.x);\\n  let top = mix(\\n    src[index_of(cell + vec2i(0, 1), grid.dye_size)],\\n    src[index_of(cell + vec2i(1, 1), grid.dye_size)],\\n    f.x,\\n  );\\n  return mix(bottom, top, f.y);\\n}\\n\\nfn sample_velocity(p: vec2f) -> vec2f {\\n  let coord = clamp(p * vec2f(grid.size) - 0.5, vec2f(0), vec2f(grid.size) - 1.0);\\n  let cell = vec2i(floor(coord));\\n  let f = fract(coord);\\n  let bottom = mix(velocity[index_of(cell, grid.size)], velocity[index_of(cell + vec2i(1, 0), grid.size)], f.x);\\n  let top = mix(\\n    velocity[index_of(cell + vec2i(0, 1), grid.size)],\\n    velocity[index_of(cell + vec2i(1, 1), grid.size)],\\n    f.x,\\n  );\\n  return mix(bottom, top, f.y);\\n}\\n\\n@compute @workgroup_size(8, 8)\\nfn main(@builtin(global_invocation_id) id: vec3u) {\\n  if (any(id.xy >= grid.dye_size)) { return; }\\n  let cell = vec2i(id.xy);\\n  let p = cell_uv(cell, grid.dye_size);\\n  let aspect = f32(grid.size.x) / f32(grid.size.y);\\n  let backtrace = clamp(p - sample_velocity(p) / 60.0, 0.5 / vec2f(grid.dye_size), 1.0 - 0.5 / vec2f(grid.dye_size));\\n  var color = 0.97 * sample_dye(backtrace);\\n\\n  color += vec4f(0.05, 0.48, 1.0, 1.0) * emitter_weight(p, input.idle_a, aspect) * 0.10;\\n  color += vec4f(0.45, 0.2, 1.0, 1.0) * emitter_weight(p, input.idle_b, aspect) * 0.095;\\n  if (input.pointer_active > 0.0) {\\n    let weight = segment_weight(p, input.pointer_from, input.pointer_to, 0.002, aspect);\\n    color += input.pointer_color * weight * 0.30;\\n  }\\n\\n  dst[index_of(cell, grid.dye_size)] = clamp(color, vec4f(0), vec4f(4));\\n}\\n\", \"fl_disp\": \"struct Grid {\\n  size: vec2u,\\n  dye_size: vec2u,\\n}\\n\\nstruct Input {\\n  step: u32,\\n  pointer_active: f32,\\n  pointer_from: vec2f,\\n  pointer_to: vec2f,\\n  pointer_velocity: vec2f,\\n  pointer_color: vec4f,\\n  idle_a: vec4f,\\n  idle_b: vec4f,\\n}\\n\\nfn index_of(p: vec2i, size: vec2u) -> u32 {\\n  let q = clamp(p, vec2i(0), vec2i(size) - 1);\\n  return u32(q.y) * size.x + u32(q.x);\\n}\\n\\nfn cell_uv(p: vec2i, size: vec2u) -> vec2f {\\n  return (vec2f(p) + 0.5) / vec2f(size);\\n}\\n\\nfn segment_weight(\\n  p: vec2f,\\n  a: vec2f,\\n  b: vec2f,\\n  radius_squared: f32,\\n  aspect: f32,\\n) -> f32 {\\n  let scale = vec2f(aspect, 1.0);\\n  let point = p * scale;\\n  let origin = a * scale;\\n  let delta = (b - a) * scale;\\n  let t = clamp(dot(point - origin, delta) / max(dot(delta, delta), 1e-7), 0.0, 1.0);\\n  let d = point - (origin + t * delta);\\n  return exp(-dot(d, d) / radius_squared);\\n}\\n\\nfn emitter_weight(p: vec2f, emitter: vec4f, aspect: f32) -> f32 {\\n  let d = (p - emitter.xy) * vec2f(aspect, 1.0);\\n  return exp(-dot(d, d) / emitter.w) * emitter.z;\\n}\\n\\nstruct DisplayConfig {\\n  output_size: vec2f,\\n}\\nconst DYE_SIZE = vec2u(512, 288);\\n@group(0) @binding(0) var<uniform> config: DisplayConfig;\\n@group(0) @binding(1) var<storage, read> dye: array<vec4f>;\\n\\nfn sample_dye(p: vec2f) -> vec3f {\\n  let grid = clamp(p * vec2f(DYE_SIZE) - 0.5, vec2f(0), vec2f(DYE_SIZE) - 1.0);\\n  let cell = vec2i(floor(grid));\\n  let f = fract(grid);\\n  let bottom = mix(dye[index_of(cell, DYE_SIZE)].rgb, dye[index_of(cell + vec2i(1, 0), DYE_SIZE)].rgb, f.x);\\n  let top = mix(dye[index_of(cell + vec2i(0, 1), DYE_SIZE)].rgb, dye[index_of(cell + vec2i(1, 1), DYE_SIZE)].rgb, f.x);\\n  return mix(bottom, top, f.y);\\n}\\n\\n@fragment\\nfn fragment_main(@builtin(position) position: vec4f) -> @location(0) vec4f {\\n  var uv = position.xy / config.output_size;\\n  uv.y = 1.0 - uv.y; // WebGPU fragment coordinates start at the top; the solver's +Y points up.\\n  let density = sample_dye(uv);\\n  let color = 1.0 - exp(-density * 1.35);\\n  let vignette = 0.68 + 0.32 * pow(max(0.0, 1.0 - dot(uv - 0.5, uv - 0.5) * 1.9), 1.5);\\n  return vec4f((vec3f(0.003, 0.005, 0.014) + color) * vignette, 1.0);\\n}\\n\"};
  const cv = document.getElementById('gpuFlow');
  if (!cv || !S) return;
  const projEl = document.getElementById('proj');
  window.__gpuErrors = window.__gpuErrors || [];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = false;
  const __spanCheck = () => { visible = ['proj', 'stats', 'skills'].some((i) => { const e = document.getElementById(i); if (!e) return false; const r = e.getBoundingClientRect(); return r.bottom > -120 && r.top < innerHeight + 120; }); };
  addEventListener('scroll', __spanCheck, { passive: true }); __spanCheck();

  /* ---- shared input driver: replicates simulation.ts inputUniforms + pointer/scroll stirring ---- */
  let step = 0, lastInputStep = -1000;
  const ptr = { active: false, from: [0.5, 0.5], to: [0.5, 0.5], vel: [0, 0], lastMove: -10 };
  let lastJp = -1, vFrom = null, vTo = null, vVel = [0, 0], vActive = false;
  function uvFromEvent(e) {
    const r = cv.getBoundingClientRect();
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height))];
  }
  projEl.addEventListener('pointermove', (e) => {
    const uv = uvFromEvent(e);
    if (performance.now() - ptr.lastMove < 900) { ptr.vel = [(uv[0] - ptr.to[0]), (uv[1] - ptr.to[1])]; ptr.from = ptr.to; }
    else { ptr.from = uv; ptr.vel = [0, 0]; }
    ptr.to = uv; ptr.active = true; ptr.lastMove = performance.now();
  }, { passive: true });
  function idleEmitters(st) {
    const t = st / 60;
    return [
      [0.5 + 0.28 * Math.sin(0.73 * t), 0.5 + 0.22 * Math.sin(1.09 * t + 0.4)],
      [0.5 + 0.26 * Math.sin(0.61 * t + Math.PI), 0.5 + 0.24 * Math.sin(0.97 * t + 2.1)]];
  }
  function computeInput(jp) {
    /* scroll-stir: a virtual pointer sweeping with project progress */
    vActive = false;
    if (jp >= 0 && lastJp >= 0 && Math.abs(jp - lastJp) > 0.0004) {
      const pos = [0.12 + 0.76 * jp, 0.42 + 0.25 * Math.sin(jp * 5.0)];
      if (vTo) { vFrom = vTo; vVel = [pos[0] - vTo[0], pos[1] - vTo[1]]; }
      vTo = pos; vActive = true;
    }
    if (jp >= 0) lastJp = jp;
    const realRecent = performance.now() - ptr.lastMove < 600;
    const usePtr = realRecent ? ptr : (vActive ? { active: true, from: vFrom || vTo, to: vTo, vel: vVel } : null);
    if (usePtr && usePtr.active) lastInputStep = step;
    const time = step / 60;
    const [a, b] = idleEmitters(step);
    const sinceInput = step - lastInputStep;
    const idle = sinceInput < 90 ? 0.15 : 0.15 + 0.85 * Math.min(1, (sinceInput - 90) / 60);
    const ramp = Math.min(1, (step + 1) / 24);
    let pv = usePtr ? usePtr.vel : [0, 0];
    if (usePtr && Math.hypot(pv[0], pv[1]) < 0.02) pv = [0.16 * Math.cos(time * 5), 0.16 * Math.sin(time * 5)];
    const speed = Math.hypot(pv[0], pv[1]);
    const dir = speed > 1e-4 ? [pv[0] / speed, pv[1] / speed] : [0, 0];
    return {
      step, active: usePtr ? 1 : 0,
      from: usePtr ? usePtr.from : [0.5, 0.5], to: usePtr ? usePtr.to : [0.5, 0.5],
      vel: pv, color: [0.5 + 0.5 * dir[0], 0.5 + 0.5 * dir[1], 1, 1],
      idleA: [a[0], a[1], ramp * idle, 0.006], idleB: [b[0], b[1], ramp * idle, 0.0055]
    };
  }
  function sizeCanvas(scale) {
    const w = Math.max(2, Math.round(cv.clientWidth * scale)), h = Math.max(2, Math.round(cv.clientHeight * scale));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; return true; }
    return false;
  }

  /* ================= WebGPU: verbatim compute WGSL ================= */
  const VS_POS = \`@vertex fn vs_main(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  var p = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  return vec4f(p[i], 0.0, 1.0); }\`;
  async function bootGPU() {
    const gpu = await navigator.gpu.requestAdapter();
    if (!gpu) throw new Error('no adapter');
    const dev = await gpu.requestDevice();
    dev.lost.then(() => window.__gpuErrors.push('fluid device lost'));
    const ctx = cv.getContext('webgpu');
    const FMT = navigator.gpu.getPreferredCanvasFormat();
    ctx.configure({ device: dev, format: FMT, alphaMode: 'opaque' });
    const CELLS = 128 * 72, DCELLS = 512 * 288;
    const sbuf = (bytes, rw) => dev.createBuffer({ size: bytes, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC });
    const vel = [sbuf(CELLS * 8), sbuf(CELLS * 8)], dye = [sbuf(DCELLS * 16), sbuf(DCELLS * 16)], pres = [sbuf(CELLS * 4), sbuf(CELLS * 4)];
    const divB = sbuf(CELLS * 4), curlB = sbuf(CELLS * 4);
    let vi = 0, di = 0, pi = 0;
    const ubuf = (n) => dev.createBuffer({ size: n, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const gridUB = ubuf(16), inputUB = ubuf(80), decayUB = ubuf(16), dispUB = ubuf(16);
    dev.queue.writeBuffer(gridUB, 0, new Uint32Array([128, 72, 512, 288]));
    const cpipe = (wgsl) => dev.createComputePipeline({ layout: 'auto', compute: { module: dev.createShaderModule({ code: wgsl }), entryPoint: 'main' } });
    const P = { advvel: cpipe(S.fl_advvel), curl: cpipe(S.fl_curl), vort: cpipe(S.fl_vort), div: cpipe(S.fl_div),
                pres: cpipe(S.fl_pres), proj: cpipe(S.fl_proj), advdye: cpipe(S.fl_advdye) };
    const pDisp = dev.createRenderPipeline({ layout: 'auto',
      vertex: { module: dev.createShaderModule({ code: VS_POS }), entryPoint: 'vs_main' },
      fragment: { module: dev.createShaderModule({ code: S.fl_disp }), entryPoint: 'fragment_main', targets: [{ format: FMT }] },
      primitive: { topology: 'triangle-list' } });
    const bg = (pipe, entries) => dev.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries });
    const B = (i, buf) => ({ binding: i, resource: { buffer: buf } });
    function writeInput(inp) {
      const f = new Float32Array(20), u = new Uint32Array(f.buffer);
      u[0] = inp.step; f[1] = inp.active;
      f[2] = inp.from[0]; f[3] = inp.from[1]; f[4] = inp.to[0]; f[5] = inp.to[1];
      f[6] = inp.vel[0]; f[7] = inp.vel[1];
      f[8] = inp.color[0]; f[9] = inp.color[1]; f[10] = inp.color[2]; f[11] = inp.color[3];
      f[12] = inp.idleA[0]; f[13] = inp.idleA[1]; f[14] = inp.idleA[2]; f[15] = inp.idleA[3];
      f[16] = inp.idleB[0]; f[17] = inp.idleB[1]; f[18] = inp.idleB[2]; f[19] = inp.idleB[3];
      dev.queue.writeBuffer(inputUB, 0, f);
    }
    function stepSim(inp) {
      writeInput(inp);
      const enc = dev.createCommandEncoder();
      const run = (pipe, entries, dx, dy) => {
        const p = enc.beginComputePass();
        p.setPipeline(pipe); p.setBindGroup(0, bg(pipe, entries)); p.dispatchWorkgroups(dx, dy); p.end();
      };
      run(P.advvel, [B(0, gridUB), B(1, inputUB), B(2, vel[vi]), B(3, vel[1 - vi])], 16, 9); vi = 1 - vi;
      run(P.curl, [B(0, gridUB), B(1, vel[vi]), B(2, curlB)], 16, 9);
      run(P.vort, [B(0, gridUB), B(1, vel[vi]), B(2, curlB), B(3, vel[1 - vi])], 16, 9); vi = 1 - vi;
      run(P.div, [B(0, gridUB), B(1, vel[vi]), B(2, divB)], 16, 9);
      for (let i = 0; i < 3; i++) {
        dev.queue.writeBuffer(decayUB, 0, new Float32Array([i === 0 ? 0.8 : 1.0]));
        run(P.pres, [B(0, gridUB), B(1, decayUB), B(2, pres[pi]), B(3, divB), B(4, pres[1 - pi])], 16, 9); pi = 1 - pi;
      }
      run(P.proj, [B(0, gridUB), B(1, vel[vi]), B(2, pres[pi]), B(3, vel[1 - vi])], 16, 9); vi = 1 - vi;
      run(P.advdye, [B(0, gridUB), B(1, inputUB), B(2, dye[di]), B(3, vel[vi]), B(4, dye[1 - di])], 64, 36); di = 1 - di;
      dev.queue.writeBuffer(dispUB, 0, new Float32Array([cv.width, cv.height]));
      const rp = enc.beginRenderPass({ colorAttachments: [{ view: ctx.getCurrentTexture().createView(), loadOp: 'clear', clearValue: { r: 0, g: 0, b: 0, a: 1 }, storeOp: 'store' }] });
      rp.setPipeline(pDisp);
      rp.setBindGroup(0, bg(pDisp, [B(0, dispUB), B(1, dye[di])]));
      rp.draw(3); rp.end();
      dev.queue.submit([enc.finish()]);
      step++;
    }
    sizeCanvas(0.6);
    cv.dataset.engine = 'webgpu-fluid';
    return stepSim;
  }

  /* ================= WebGL2: texture port of the identical math ================= */
  const VS_GLSL = \`#version 300 es
out vec2 vUv;
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }\`;
  const HELP = \`
const vec2 GS = vec2(128.0, 72.0);
const vec2 DS = vec2(512.0, 288.0);
vec4 tx(sampler2D t, ivec2 p, ivec2 sz) { return texelFetch(t, clamp(p, ivec2(0), sz - 1), 0); }
vec2 sampleVel(sampler2D t, vec2 p) {
  vec2 coord = clamp(p * GS - 0.5, vec2(0.0), GS - 1.0);
  ivec2 cell = ivec2(floor(coord)); vec2 f = fract(coord);
  vec2 b = mix(tx(t, cell, ivec2(GS)).xy, tx(t, cell + ivec2(1, 0), ivec2(GS)).xy, f.x);
  vec2 tp = mix(tx(t, cell + ivec2(0, 1), ivec2(GS)).xy, tx(t, cell + ivec2(1, 1), ivec2(GS)).xy, f.x);
  return mix(b, tp, f.y);
}
float segW(vec2 p, vec2 a, vec2 b, float r2, float aspect) {
  vec2 sc = vec2(aspect, 1.0); vec2 pt = p * sc; vec2 o = a * sc; vec2 d = (b - a) * sc;
  float t = clamp(dot(pt - o, d) / max(dot(d, d), 1e-7), 0.0, 1.0);
  vec2 dd = pt - (o + t * d);
  return exp(-dot(dd, dd) / r2);
}
float emitW(vec2 p, vec4 e, float aspect) {
  vec2 d = (p - e.xy) * vec2(aspect, 1.0);
  return exp(-dot(d, d) / e.w) * e.z;
}\`;
  const IN_UNIFORMS = \`
uniform float uStep; uniform float uActive; uniform vec2 uFrom; uniform vec2 uTo;
uniform vec2 uVel; uniform vec4 uColor; uniform vec4 uIdleA; uniform vec4 uIdleB;\`;
  const FS_ADVVEL = \`#version 300 es
precision highp float; precision highp int;
uniform sampler2D uSrc; \${IN_UNIFORMS}
out vec4 O; \${HELP}
void main() {
  ivec2 cell = ivec2(gl_FragCoord.xy);
  vec2 p = (vec2(cell) + 0.5) / GS;
  float aspect = GS.x / GS.y; float dt = 1.0 / 60.0;
  vec2 sv = tx(uSrc, cell, ivec2(GS)).xy;
  vec2 bt = clamp(p - dt * sv, 0.5 / GS, 1.0 - 0.5 / GS);
  vec2 vel = 0.98 * sampleVel(uSrc, bt);
  float wa = emitW(p, uIdleA, aspect); float wb = emitW(p, uIdleB, aspect);
  float time = uStep / 60.0;
  vec2 ta = vec2(0.28 * 0.73 * cos(0.73 * time), 0.22 * 1.09 * cos(1.09 * time + 0.4));
  vec2 tb = vec2(0.26 * 0.61 * cos(0.61 * time + 3.14159265), 0.24 * 0.97 * cos(0.97 * time + 2.1));
  vel += dt * (wa * (2.6 * ta + 2.0 * vec2(-ta.y, ta.x)) + wb * (2.6 * tb - 2.0 * vec2(-tb.y, tb.x)));
  if (uActive > 0.0) { vel += segW(p, uFrom, uTo, 0.002, aspect) * uVel * 0.8; }
  float sp = length(vel); if (sp > 2.5) vel *= 2.5 / sp;
  O = vec4(vel, 0.0, 1.0);
}\`;
  const FS_CURL = \`#version 300 es
precision highp float; precision highp int;
uniform sampler2D uVel; out vec4 O; \${HELP}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); ivec2 sz = ivec2(GS);
  float l = tx(uVel, p - ivec2(1, 0), sz).y;
  float r = tx(uVel, p + ivec2(1, 0), sz).y;
  float t = tx(uVel, p + ivec2(0, 1), sz).x;
  float b = tx(uVel, p - ivec2(0, 1), sz).x;
  O = vec4(0.5 * (r - l - t + b), 0.0, 0.0, 1.0);
}\`;
  const FS_VORT = \`#version 300 es
precision highp float; precision highp int;
uniform sampler2D uSrc; uniform sampler2D uCurl; out vec4 O; \${HELP}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); ivec2 sz = ivec2(GS);
  float l = abs(tx(uCurl, p - ivec2(1, 0), sz).x);
  float r = abs(tx(uCurl, p + ivec2(1, 0), sz).x);
  float t = abs(tx(uCurl, p + ivec2(0, 1), sz).x);
  float b = abs(tx(uCurl, p - ivec2(0, 1), sz).x);
  float c = tx(uCurl, p, sz).x;
  vec2 force = 0.5 * vec2(t - b, r - l);
  force /= length(force) + 0.0001;
  force *= 20.0 * c; force.y *= -1.0;
  vec2 vel = tx(uSrc, p, sz).xy + force / 60.0;
  float sp = length(vel); if (sp > 2.5) vel *= 2.5 / sp;
  O = vec4(vel, 0.0, 1.0);
}\`;
  const FS_DIV = \`#version 300 es
precision highp float; precision highp int;
uniform sampler2D uVel; out vec4 O; \${HELP}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); ivec2 sz = ivec2(GS); ivec2 last = sz - 1;
  float l = p.x == 0 ? 0.0 : tx(uVel, p - ivec2(1, 0), sz).x;
  float r = p.x == last.x ? 0.0 : tx(uVel, p + ivec2(1, 0), sz).x;
  float b = p.y == 0 ? 0.0 : tx(uVel, p - ivec2(0, 1), sz).y;
  float t = p.y == last.y ? 0.0 : tx(uVel, p + ivec2(0, 1), sz).y;
  O = vec4((r - l) * 0.5 * GS.x + (t - b) * 0.5 * GS.y, 0.0, 0.0, 1.0);
}\`;
  const FS_PRES = \`#version 300 es
precision highp float; precision highp int;
uniform sampler2D uSrc; uniform sampler2D uDiv; uniform float uDecay; out vec4 O; \${HELP}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); ivec2 sz = ivec2(GS); ivec2 last = sz - 1;
  float c = tx(uSrc, p, sz).x;
  float l = (p.x == 0 ? c : tx(uSrc, p - ivec2(1, 0), sz).x) * uDecay;
  float r = (p.x == last.x ? c : tx(uSrc, p + ivec2(1, 0), sz).x) * uDecay;
  float b = (p.y == 0 ? c : tx(uSrc, p - ivec2(0, 1), sz).x) * uDecay;
  float t = (p.y == last.y ? c : tx(uSrc, p + ivec2(0, 1), sz).x) * uDecay;
  float wx = GS.x * GS.x; float wy = GS.y * GS.y;
  float v = ((l + r) * wx + (b + t) * wy - tx(uDiv, p, sz).x) / (2.0 * wx + 2.0 * wy);
  O = vec4(v, 0.0, 0.0, 1.0);
}\`;
  const FS_PROJ = \`#version 300 es
precision highp float; precision highp int;
uniform sampler2D uSrc; uniform sampler2D uPres; out vec4 O; \${HELP}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); ivec2 sz = ivec2(GS); ivec2 last = sz - 1;
  float c = tx(uPres, p, sz).x;
  float l = p.x == 0 ? c : tx(uPres, p - ivec2(1, 0), sz).x;
  float r = p.x == last.x ? c : tx(uPres, p + ivec2(1, 0), sz).x;
  float b = p.y == 0 ? c : tx(uPres, p - ivec2(0, 1), sz).x;
  float t = p.y == last.y ? c : tx(uPres, p + ivec2(0, 1), sz).x;
  vec2 u = tx(uSrc, p, sz).xy - vec2((r - l) * 0.5 * GS.x, (t - b) * 0.5 * GS.y);
  if (p.x == 0 && u.x < 0.0) u.x = 0.0;
  if (p.x == last.x && u.x > 0.0) u.x = 0.0;
  if (p.y == 0 && u.y < 0.0) u.y = 0.0;
  if (p.y == last.y && u.y > 0.0) u.y = 0.0;
  float s = length(u); if (s > 2.5) u *= 2.5 / s;
  O = vec4(u, 0.0, 1.0);
}\`;
  const FS_ADVDYE = \`#version 300 es
precision highp float; precision highp int;
uniform sampler2D uSrc; uniform sampler2D uVelT; \${IN_UNIFORMS}
out vec4 O; \${HELP}
vec4 sampleDye(sampler2D t, vec2 p) {
  vec2 coord = clamp(p * DS - 0.5, vec2(0.0), DS - 1.0);
  ivec2 cell = ivec2(floor(coord)); vec2 f = fract(coord);
  vec4 b = mix(tx(t, cell, ivec2(DS)), tx(t, cell + ivec2(1, 0), ivec2(DS)), f.x);
  vec4 tp = mix(tx(t, cell + ivec2(0, 1), ivec2(DS)), tx(t, cell + ivec2(1, 1), ivec2(DS)), f.x);
  return mix(b, tp, f.y);
}
void main() {
  ivec2 cell = ivec2(gl_FragCoord.xy);
  vec2 p = (vec2(cell) + 0.5) / DS;
  float aspect = GS.x / GS.y;
  vec2 bt = clamp(p - sampleVel(uVelT, p) / 60.0, 0.5 / DS, 1.0 - 0.5 / DS);
  vec4 col = 0.97 * sampleDye(uSrc, bt);
  col += vec4(0.05, 0.48, 1.0, 1.0) * emitW(p, uIdleA, aspect) * 0.10;
  col += vec4(0.45, 0.2, 1.0, 1.0) * emitW(p, uIdleB, aspect) * 0.095;
  if (uActive > 0.0) { col += uColor * segW(p, uFrom, uTo, 0.002, aspect) * 0.30; }
  O = clamp(col, vec4(0.0), vec4(4.0));
}\`;
  const FS_DISP = \`#version 300 es
precision highp float; precision highp int;
uniform sampler2D uDye; uniform vec2 uOut; out vec4 O; \${HELP}
vec3 sampleDyeD(sampler2D t, vec2 p) {
  vec2 coord = clamp(p * DS - 0.5, vec2(0.0), DS - 1.0);
  ivec2 cell = ivec2(floor(coord)); vec2 f = fract(coord);
  vec3 b = mix(tx(t, cell, ivec2(DS)).rgb, tx(t, cell + ivec2(1, 0), ivec2(DS)).rgb, f.x);
  vec3 tp = mix(tx(t, cell + ivec2(0, 1), ivec2(DS)).rgb, tx(t, cell + ivec2(1, 1), ivec2(DS)).rgb, f.x);
  return mix(b, tp, f.y);
}
void main() {
  vec2 uv = gl_FragCoord.xy / uOut;
  uv.y = 1.0 - uv.y;
  vec3 density = sampleDyeD(uDye, uv);
  vec3 color = 1.0 - exp(-density * 1.35);
  float vig = 0.68 + 0.32 * pow(max(0.0, 1.0 - dot(uv - 0.5, uv - 0.5) * 1.9), 1.5);
  O = vec4((vec3(0.003, 0.005, 0.014) + color) * vig, 1.0);
}\`;
  function bootGL() {
    const gl = cv.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error('no webgl2');
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no float RT');
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { window.__gpuErrors.push('fluid glsl: ' + gl.getShaderInfoLog(s)); throw new Error('compile'); } return s; };
    const prog = (fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS_GLSL)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { window.__gpuErrors.push('fluid link: ' + gl.getProgramInfoLog(p)); throw new Error('link'); } return p; };
    const P = { advvel: prog(FS_ADVVEL), curl: prog(FS_CURL), vort: prog(FS_VORT), div: prog(FS_DIV),
                pres: prog(FS_PRES), proj: prog(FS_PROJ), advdye: prog(FS_ADVDYE), disp: prog(FS_DISP) };
    const mkT = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      return { t, f, w, h }; };
    const dbl = (w, h) => { const a = mkT(w, h), b = mkT(w, h); return { read: a, write: b, swap() { const t = this.read; this.read = this.write; this.write = t; } }; };
    const vel = dbl(128, 72), dye = dbl(512, 288), pres = dbl(128, 72);
    const divT = mkT(128, 72), curlT = mkT(128, 72);
    sizeCanvas(0.6);
    cv.dataset.engine = 'webgl2-fluid';
    const bind = (p, name, tex, unit) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(gl.getUniformLocation(p, name), unit); };
    const setInput = (p, inp) => {
      gl.uniform1f(gl.getUniformLocation(p, 'uStep'), inp.step);
      gl.uniform1f(gl.getUniformLocation(p, 'uActive'), inp.active);
      gl.uniform2f(gl.getUniformLocation(p, 'uFrom'), inp.from[0], inp.from[1]);
      gl.uniform2f(gl.getUniformLocation(p, 'uTo'), inp.to[0], inp.to[1]);
      gl.uniform2f(gl.getUniformLocation(p, 'uVel'), inp.vel[0], inp.vel[1]);
      gl.uniform4f(gl.getUniformLocation(p, 'uColor'), inp.color[0], inp.color[1], inp.color[2], inp.color[3]);
      gl.uniform4f(gl.getUniformLocation(p, 'uIdleA'), inp.idleA[0], inp.idleA[1], inp.idleA[2], inp.idleA[3]);
      gl.uniform4f(gl.getUniformLocation(p, 'uIdleB'), inp.idleB[0], inp.idleB[1], inp.idleB[2], inp.idleB[3]);
    };
    const draw = (p, target, setup) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null);
      gl.viewport(0, 0, target ? target.w : cv.width, target ? target.h : cv.height);
      gl.useProgram(p); if (setup) setup(p); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    function stepSim(inp) {
      draw(P.advvel, vel.write, (p) => { bind(p, 'uSrc', vel.read.t, 0); setInput(p, inp); }); vel.swap();
      draw(P.curl, curlT, (p) => bind(p, 'uVel', vel.read.t, 0));
      draw(P.vort, vel.write, (p) => { bind(p, 'uSrc', vel.read.t, 0); bind(p, 'uCurl', curlT.t, 1); }); vel.swap();
      draw(P.div, divT, (p) => bind(p, 'uVel', vel.read.t, 0));
      for (let i = 0; i < 3; i++) {
        draw(P.pres, pres.write, (p) => { bind(p, 'uSrc', pres.read.t, 0); bind(p, 'uDiv', divT.t, 1);
          gl.uniform1f(gl.getUniformLocation(p, 'uDecay'), i === 0 ? 0.8 : 1.0); });
        pres.swap();
      }
      draw(P.proj, vel.write, (p) => { bind(p, 'uSrc', vel.read.t, 0); bind(p, 'uPres', pres.read.t, 1); }); vel.swap();
      draw(P.advdye, dye.write, (p) => { bind(p, 'uSrc', dye.read.t, 0); bind(p, 'uVelT', vel.read.t, 1); setInput(p, inp); }); dye.swap();
      draw(P.disp, null, (p) => { bind(p, 'uDye', dye.read.t, 0);
        gl.uniform2f(gl.getUniformLocation(p, 'uOut'), cv.width, cv.height); });
      step++;
    }
    return stepSim;
  }

  /* ================= boot + loop ================= */
  (async () => {
    let stepSim = null;
    try { if (navigator.gpu) { stepSim = await bootGPU(); } } catch (e) { stepSim = null; }
    if (!stepSim) { try { stepSim = bootGL(); } catch (e2) { cv.dataset.engine = 'failed'; window.__gpuErrors.push('fluid: ' + e2.message); return; } }
    const jpOf = () => (window.__gpuU && typeof window.__gpuU.proj === 'number') ? window.__gpuU.proj : -1;
    if (RM) { for (let i = 0; i < 55; i++) stepSim(computeInput(-1)); return; }
    (function loop() {
      requestAnimationFrame(loop);
      if (!visible) return;
      sizeCanvas(0.6);
      stepSim(computeInput(jpOf()));
    })();
  })();
})();

</script>
<script>
/* scroll16 — ONE signature object, carried through the page: THE CONVERSATION.
   A double strand of dialogue particles (white = human, cyan = AI) from Berat's research:
   coiled into an orb behind the hero name, uncoiling as you dive, flowing through About,
   threading the publication stack, gone for Experience/Projects, re-coiled at the close.
   The fluid span (Projects -> Stats -> Skills) is unchanged from scroll13. */
(function () {
  var flow = document.getElementById('gpuFlow');
  function el(id) { return document.getElementById(id); }
  function clamp01(v) { return Math.min(1, Math.max(0, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  var secs = {};
  function measure() {
    ['s-hero', 'about', 'pubs', 'exp', 'proj', 'stats', 'skills', 'close'].forEach(function (id) {
      var e = el(id); if (e) secs[id] = { top: e.offsetTop, h: e.offsetHeight };
    });
  }
  measure();
  addEventListener('resize', measure);
  /* keyframes: [scrollY, left%, top%, scale, opacity, morph(0 orb -> 1 strand), vert(0 horiz -> 1 vert)] */
  function strandKeys() {
    var vh = innerHeight;
    var hero = secs['s-hero'], about = secs['about'], pubs = secs['pubs'], exp = secs['exp'], close = secs['close'];
    if (!hero || !close) return null;
    return [
      [0, 50, 42, 1.0, 1, 0, 0],
      [hero.top + hero.h - vh, 50, 42, 1.3, 0.6, 0.35, 0],
      [about.top + about.h * 0.45, 74, 24, 0.55, 0.55, 1, 0],
      [pubs.top + pubs.h * 0.5, 83, 30, 1.05, 0.6, 1, 1],
      [exp.top - vh * 0.25, 88, 30, 1.05, 0, 1, 1],
      [close.top - vh * 0.95, 76, 40, 0.8, 0, 0, 0],
      [close.top + close.h * 0.35, 76, 40, 0.8, 0.5, 0, 0]
    ];
  }
  function sample(keys, y) {
    if (y <= keys[0][0]) return keys[0].slice(1);
    for (var i = 1; i < keys.length; i++) {
      if (y <= keys[i][0]) {
        var a = keys[i - 1], b = keys[i], t = (y - a[0]) / Math.max(1, b[0] - a[0]);
        return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t), lerp(a[4], b[4], t), lerp(a[5], b[5], t), lerp(a[6], b[6], t)];
      }
    }
    return keys[keys.length - 1].slice(1);
  }
  function fluidOpacity() {
    var vh = innerHeight, proj = secs['proj'], skills = secs['skills'], close = secs['close'];
    if (!proj || !close) return 0;
    var y = scrollY;
    var inAt = proj.top - vh * 0.9, inDone = proj.top - vh * 0.15;
    var outStart = (skills ? skills.top + skills.h : proj.top + proj.h) - vh * 0.55;
    var outDone = close.top - vh * 0.5;
    if (y < inAt || y > outDone) return 0;
    if (y < inDone) return 1.0 * (y - inAt) / Math.max(1, inDone - inAt);
    if (y > outStart) return 1.0 * (1 - (y - outStart) / Math.max(1, outDone - outStart));
    return 1.0;
  }
  function frame() {
    requestAnimationFrame(frame);
    var keys = strandKeys();
    if (keys) {
      var st = sample(keys, scrollY);
      window.__strand = { x: st[0] * innerWidth / 100, y: st[1] * innerHeight / 100, s: st[2], o: st[3], m: st[4], vert: st[5] };
    }
    if (flow) {
      var fo = fluidOpacity();
      flow.style.opacity = fo.toFixed(3);
      flow.style.display = fo <= 0.004 ? 'none' : 'block';
    }
  }
  requestAnimationFrame(frame);
})();

</script>
<script>
/* scroll17 — renders THE CONVERSATION (white = human voice, cyan = AI voice) and gives it
   Bencho-style gestures, mapped onto Berat's own surfaces: grab the strand and pull it —
   it stretches elastically and snaps back with a soft synthesized tick. The black hole is
   gone; every interaction here belongs to his content. Plus the fluid scroll-energy grade. */
(function () {
  var cv = document.getElementById('gpuStrand');
  var flow = document.getElementById('gpuFlow');
  var ctx = cv ? cv.getContext('2d') : null;
  var DPR = Math.min(1.5, window.devicePixelRatio || 1);
  function size() { if (cv) { cv.width = innerWidth * DPR; cv.height = innerHeight * DPR; } }
  size(); addEventListener('resize', size);
  var N = 1500, ps = [];
  for (var i = 0; i < N; i++) {
    var v = i % 2;
    ps.push({ t: Math.random(), v: v, j: (Math.random() - 0.5) * 7, ph: Math.random() * 6.283,
      c: v ? '#00c8ff' : '#e9f4ff', s: (i % 7 === 0) ? 2.6 : 1.9, tw: 0.6 + Math.random() * 0.4 });
  }
  /* --- synthesized UI sounds (WebAudio, no assets — the Bencho sounds idea) --- */
  var AC = null;
  function ensureAudio() {
    if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
    if (AC && AC.state === 'suspended') AC.resume();
  }
  window.__pop = function (power) {
    if (!AC) return; var t0 = AC.currentTime;
    var o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle';
    o.frequency.setValueAtTime(300 + power * 120, t0);
    o.frequency.exponentialRampToValueAtTime(65, t0 + 0.16);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.10 * Math.min(1.2, power), t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
    o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + 0.24);
  };
  window.__snap = function (k) {
    if (!AC) return; var t0 = AC.currentTime;
    var o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(210, t0);
    o.frequency.exponentialRampToValueAtTime(95, t0 + 0.1);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.05 * k + 0.01, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
    o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + 0.16);
  };
  /* --- elastic grab: pull the conversation, it snaps back --- */
  var pull = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, on: false };
  function clampV(v, m) { return Math.max(-m, Math.min(m, v)); }
  window.addEventListener('pointerdown', function (e) {
    ensureAudio();
    if (e.target.closest && e.target.closest('a,button')) return;
    var st = window.__strand; if (!st || st.o < 0.05) return;
    var dx = e.clientX - st.x, dyy = e.clientY - st.y;
    var RX = (st.m > 0.5 ? (st.vert ? 90 : 400) : 210) * st.s + 60;
    var RY = (st.m > 0.5 ? (st.vert ? 400 : 90) : 210) * st.s + 60;
    if (Math.abs(dx) < RX && Math.abs(dyy) < RY) { e.preventDefault(); document.body.classList.add('strand-grabbing'); pull.on = true; pull.tx = clampV(dx, 160); pull.ty = clampV(dyy, 160); }
  });
  window.addEventListener('pointermove', function (e) {
    if (!pull.on) return;
    var st = window.__strand; if (!st) return;
    pull.tx = clampV(e.clientX - st.x, 160); pull.ty = clampV(e.clientY - st.y, 160);
  });
  window.addEventListener('pointerup', function () {
    if (!pull.on) return;
    pull.on = false;
    document.body.classList.remove('strand-grabbing');
    var mag = Math.hypot(pull.x, pull.y);
    if (mag > 40 && window.__snap) window.__snap(Math.min(1, mag / 140));
  });
  var lastY = scrollY, vel = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    var dy = Math.abs(scrollY - lastY); lastY = scrollY;
    vel += (Math.min(1, dy / 60) - vel) * 0.08;
    if (flow) flow.style.filter = 'saturate(' + (1.15 + vel * 0.45).toFixed(3) + ') brightness(' + (1.06 + vel * 0.2).toFixed(3) + ')';
    if (pull.on) { pull.x += (pull.tx - pull.x) * 0.35; pull.y += (pull.ty - pull.y) * 0.35; pull.vx = 0; pull.vy = 0; }
    else {
      pull.vx = (pull.vx - pull.x * 0.025) * 0.86; pull.x += pull.vx;
      pull.vy = (pull.vy - pull.y * 0.025) * 0.86; pull.y += pull.vy;
    }
    if (!ctx) return;
    var st = window.__strand;
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!st || st.o < 0.01) return;
    var cx = st.x * DPR, cy = st.y * DPR, time = t / 1000;
    if (st.m < 0.55) {
      var gr = 190 * st.s * DPR, grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, gr);
      grd.addColorStop(0, 'rgba(0,160,255,' + (0.10 * (1 - st.m) * st.o).toFixed(3) + ')');
      grd.addColorStop(1, 'rgba(0,160,255,0)');
      ctx.fillStyle = grd; ctx.fillRect(cx - gr, cy - gr, gr * 2, gr * 2);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < N; i++) {
      var p = ps[i];
      var ang = p.t * 31.4 + time * 0.07 + p.v * 3.14159;
      var rad = st.s * (20 + 108 * p.t) * DPR;
      var ox = Math.cos(ang) * rad, oy = Math.sin(ang) * rad * 0.82;
      var along = (p.t - 0.5) * 760 * st.s * DPR;
      var perp = (Math.sin(p.t * 15.7 - time * 1.4) * 24 + (p.v ? 14 : -14)) * st.s * DPR + p.j * DPR;
      var hx = along, hy = perp;
      var vx = perp, vy = along;
      var sx = hx + (vx - hx) * st.vert, sy = hy + (vy - hy) * st.vert;
      var wgt = st.m > 0.5 ? Math.sin(3.14159 * p.t) : (0.35 + 0.65 * p.t);
      var x = cx + ox + (sx - ox) * st.m + pull.x * wgt * DPR;
      var y = cy + oy + (sy - oy) * st.m + pull.y * wgt * DPR;
      ctx.globalAlpha = Math.max(0, Math.min(1, st.o * p.tw * (0.6 + 0.4 * Math.sin(time * 2 + p.ph * 3))));
      ctx.fillStyle = p.c;
      ctx.fillRect(x, y, p.s * DPR, p.s * DPR);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  requestAnimationFrame(frame);
})();

</script>

<script>
/* ===== Reel 20: liquid-glass refraction engine =====
   For each glass surface, generate a displacement map from a rounded-rect
   SDF at the element's own aspect ratio, wire it into a dedicated SVG
   feDisplacementMap filter, and point the element's backdrop-filter at it.
   The backdrop (particle name, strand, fluid) is sampled live, so the rim
   bends whatever is behind the surface, every frame. Center displacement
   is zero: text stays perfectly sharp. */
(function(){
  var SURFACES = [
    ['header', 95], ['.btn', 60], ['.pub-card', 190], ['.h-panel', 170],
    ['.stat', 110], ['.sk-col', 130], ['.close-links a', 50]
  ];
  var defs = document.getElementById('glassDefs');
  if(!defs) return;
  var NS = 'http://www.w3.org/2000/svg';
  function makeMap(w, h){
    var s = Math.min(1, 512/Math.max(w,h));
    var W = Math.max(8, Math.round(w*s)), H = Math.max(8, Math.round(h*s));
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var cx = cv.getContext('2d'); var img = cx.createImageData(W,H); var d = img.data;
    var a = W/2, b = H/2, rad = Math.min(W,H)*0.18, band = Math.min(W,H)*0.60;
    for(var y=0;y<H;y++){ for(var x=0;x<W;x++){
      var px = x-a+0.5, py = y-b+0.5;
      var qx = Math.abs(px)-(a-rad), qy = Math.abs(py)-(b-rad);
      var ax = Math.max(qx,0), ay = Math.max(qy,0);
      var sdf = Math.sqrt(ax*ax+ay*ay) + Math.min(Math.max(qx,qy),0);
      var depth = Math.min(1, Math.max(0,-sdf)/band);
      var fall = 0.22 + 0.78*Math.pow(1-depth, 1.35);
      var gx = px/(a*a), gy = py/(b*b); var gl = Math.sqrt(gx*gx+gy*gy)||1;
      var i = (y*W+x)*4;
      d[i]   = 128 + (gx/gl)*fall*126;
      d[i+1] = 128 + (gy/gl)*fall*126;
      d[i+2] = 128; d[i+3] = 255;
    }}
    cx.putImageData(img,0,0);
    return { url: cv.toDataURL(), w: W, h: H };
  }
  var jobs = [];
  SURFACES.forEach(function(pair){
    document.querySelectorAll(pair[0]).forEach(function(el){ jobs.push({el: el, scale: pair[1]}); });
  });
  var uid = 0;
  function apply(job){
    var el = job.el, r = el.getBoundingClientRect();
    var w = Math.round(r.width), h = Math.round(r.height);
    if(w < 8 || h < 8) return;
    if(job.w === w && job.h === h && job.filter) return;
    job.w = w; job.h = h;
    var m = makeMap(w, h);
    if(!job.filter){
      var f = document.createElementNS(NS,'filter');
      f.setAttribute('color-interpolation-filters','sRGB');
      f.setAttribute('x','-5%'); f.setAttribute('y','-5%');
      f.setAttribute('width','110%'); f.setAttribute('height','110%');
      var fe = document.createElementNS(NS,'feImage');
      fe.setAttribute('preserveAspectRatio','none');
      fe.setAttribute('result','map');
      var dm = document.createElementNS(NS,'feDisplacementMap');
      dm.setAttribute('in','SourceGraphic'); dm.setAttribute('in2','map');
      dm.setAttribute('xChannelSelector','R'); dm.setAttribute('yChannelSelector','G');
      f.appendChild(fe); f.appendChild(dm);
      defs.appendChild(f);
      job.filter = f; job.fe = fe; job.dm = dm;
      f.id = 'gf' + (uid++);
      el.classList.add('glass-real');
    }
    job.fe.setAttribute('href', m.url);
    job.fe.setAttribute('width', w); job.fe.setAttribute('height', h);
    job.dm.setAttribute('scale', job.scale);
    el.style.backdropFilter = 'url(#' + job.filter.id + ') blur(0.7px) saturate(1.45) brightness(1.05)';
    el.style.webkitBackdropFilter = 'url(#' + job.filter.id + ') blur(0.7px) saturate(1.45) brightness(1.05)';
  }
  function applyAll(){ jobs.forEach(apply); }
  if(document.readyState === 'complete') applyAll();
  else window.addEventListener('load', applyAll);
  var rt; window.addEventListener('resize', function(){ clearTimeout(rt); rt = setTimeout(applyAll, 220); });
  /* pointer-tracked specular sheen */
  var SEL = 'header, .btn, .pub-card, .h-panel, .stat, .sk-col, .close-links a, .tag';
  document.addEventListener('pointermove', function(e){
    var g = e.target.closest ? e.target.closest(SEL) : null;
    if(!g) return;
    var r = g.getBoundingClientRect();
    g.style.setProperty('--mx', ((e.clientX-r.left)/r.width*100).toFixed(1)+'%');
    g.style.setProperty('--my', ((e.clientY-r.top)/r.height*100).toFixed(1)+'%');
  }, {passive:true});
  window.__glass = jobs;
})();
</script>

<canvas id=\"glassGL\" aria-hidden=\"true\"></canvas>
<script>
/* ===== Liquid glass, Apple-faithful core — WebGPU engine (scroll26) ===== */
window.__startWebGPUGlass = async function(){
  if(!navigator.gpu) return false;
  var adapter = await navigator.gpu.requestAdapter();
  if(!adapter) return false;
  var device = await adapter.requestDevice();
  var canvas = document.getElementById('glassGL');
  var ctx = canvas.getContext('webgpu');
  if(!ctx) return false;
  var format = navigator.gpu.getPreferredCanvasFormat();
  ctx.configure({ device: device, format: format, alphaMode: 'premultiplied' });
  
  var SURFACES = [
    ['#glassLens',    { height: 34, amount: 44, ca: 1.25, gain: 1.3, tint: [0.03,0.06,0.10], ta: 0.10 }],
    ['header',        { height: 24, amount: 18, ca: 0.70, tint: [0.05,0.09,0.14], ta: 0.07 }],
    ['.btn-primary',  { height: 14, amount: 12, ca: 0.70, tint: [0.00,0.36,0.55], ta: 0.16 }],
    ['.btn',          { height: 14, amount: 12, ca: 0.70, tint: [0.05,0.09,0.14], ta: 0.07 }],
    ['.pub-card',     { height: 30, amount: 30, ca: 0.90, tint: [0.04,0.07,0.12], ta: 0.05 }],
    ['.h-panel',      { height: 28, amount: 28, ca: 0.90, tint: [0.04,0.07,0.12], ta: 0.05 }],
    ['.stat',         { height: 18, amount: 18, ca: 0.80, tint: [0.04,0.07,0.12], ta: 0.05 }],
    ['.sk-col',       { height: 24, amount: 24, ca: 0.80, tint: [0.04,0.07,0.12], ta: 0.05 }],
    ['.close-links a',{ height: 10, amount: 9,  ca: 0.70, tint: [0.05,0.09,0.14], ta: 0.07 }]
  ];
  function collectJobs(){
    var jobs = [];
    SURFACES.forEach(function(pair){
      document.querySelectorAll(pair[0]).forEach(function(el){
        if(jobs.some(function(j){ return j.el === el; })) return;
        var cs = getComputedStyle(el);
        jobs.push({ el: el, cfg: pair[1], rad: parseFloat(cs.borderTopLeftRadius) || 16 });
      });
    });
    return jobs;
  }
  function composite(cx, BG, S, W, H){
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.globalAlpha = 1; cx.filter = 'none';
    cx.fillStyle = '#080a10'; cx.fillRect(0, 0, W, H);
    for(var i = 0; i < BG.length; i++){
      var c = BG[i], r = c.getBoundingClientRect();
      if(r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth || r.width < 2) continue;
      var cs = getComputedStyle(c);
      cx.globalAlpha = parseFloat(cs.opacity);
      cx.filter = (cs.filter && cs.filter !== 'none') ? cs.filter : 'none';
      try { cx.drawImage(c, r.left * S, r.top * S, r.width * S, r.height * S); } catch(err) {}
    }
    cx.globalAlpha = 1; cx.filter = 'none';
  }
  function makeMotion(light){
    var st = { m: 0, pt: 0, sy: window.scrollY, lx: light.x, ly: light.y };
    return function(){
      var now = performance.now();
      if(!st.pt){ st.pt = now; return 0; }
      var sv = Math.abs(window.scrollY - st.sy); st.sy = window.scrollY;
      var pv = Math.hypot(light.x - st.lx, light.y - st.ly); st.lx = light.x; st.ly = light.y;
      var target = Math.min(1.3, sv * 0.055 + pv * 0.010);
      st.m += (target - st.m) * 0.30;
      st.m *= 0.94;
      return st.m;
    };
  }

  var jobs = collectJobs();
  if(!jobs.length) return false;

  var WGSL = [
    'struct U {',
    '  rect: vec4f, shape: vec4f, res: vec2f, tint: vec3f, rad: f32,',
    '  height: f32, amount: f32, ca: f32, ta: f32, motion: f32, gain: f32,',
    '};',
    '@group(0) @binding(0) var<uniform> u: U;',
    '@group(0) @binding(1) var tex: texture_2d<f32>;',
    '@group(0) @binding(2) var samp: sampler;',
    '@vertex fn vs(@location(0) pos: vec2f) -> @builtin(position) vec4f {',
    '  let p = u.rect.xy + (pos * 0.5 + 0.5) * u.rect.zw;',
    '  return vec4f(p.x / u.res.x * 2.0 - 1.0, 1.0 - p.y / u.res.y * 2.0, 0.0, 1.0);',
    '}',
    'fn sdRB(p: vec2f, b: vec2f, r: f32) -> f32 {',
    '  let q = abs(p) - b + r;',
    '  return length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0) - r;',
    '}',
    'fn gradRB(p: vec2f, b: vec2f, r: f32) -> vec2f {',
    '  let q = abs(p) - (b - vec2f(r));',
    '  var g: vec2f;',
    '  if (q.x > 0.0 && q.y > 0.0) { g = normalize(q); }',
    '  else if (q.x > q.y) { g = vec2f(1.0, 0.0); }',
    '  else { g = vec2f(0.0, 1.0); }',
    '  return g * sign(p);',
    '}',
    'fn circleMap(x: f32) -> f32 { return 1.0 - sqrt(max(1.0 - x * x, 0.0)); }',
    '@fragment fn fs(@builtin(position) fc: vec4f) -> @location(0) vec4f {',
    '  let frag = fc.xy;',
    '  let c = u.shape.xy + u.shape.zw * 0.5;',
    '  let p = frag - c;',
    '  let b = u.shape.zw * 0.5;',
    '  let d = sdRB(p, b, u.rad);',
    '  let shR = 26.0;',
    '  let grad = gradRB(p, b, u.rad);',
    '  let t = clamp(-d / u.height, 0.0, 1.0);',
    '  let disp = circleMap(1.0 - t) * (-u.amount);',
    '  var base = frag + disp * grad;',
    '  base += -p * 0.015 * t;',
    '  let uv = base / u.res;',
    '  let r2 = clamp(length(p / max(b, vec2f(1.0))), 0.0, 1.0);',
    '  let caI = u.ca * (0.30 + 0.70 * r2 * r2) * (0.22 + u.motion);',
    '  let dcu = disp * grad * caI / u.res;',
    '  var col = vec3f(0.0);',
    '  col.r += textureSample(tex, samp, uv + dcu).r / 3.5;',
    '  var s = textureSample(tex, samp, uv + dcu * 0.6667); col.r += s.r / 3.5; col.g += s.g * 0.5 / 3.5;',
    '  s = textureSample(tex, samp, uv + dcu * 0.3333); col.r += s.r / 3.5; col.g += s.g / 3.5;',
    '  s = textureSample(tex, samp, uv); col.g += s.g / 3.5;',
    '  s = textureSample(tex, samp, uv - dcu * 0.3333); col.g += s.g / 3.5; col.b += s.b / 3.5;',
    '  s = textureSample(tex, samp, uv - dcu * 0.6667); col.b += s.b * 1.5 / 3.5;',
    '  s = textureSample(tex, samp, uv - dcu); col.r += s.r * 0.5 / 3.5; col.b += s.b / 3.5;',
    '  let lum = dot(col, vec3f(0.299, 0.587, 0.114));',
    '  col = mix(vec3f(lum), col, 1.5);',
    '  col = mix(col, u.tint, u.ta);',
    '  col *= u.gain;',
    '  let ish = pow(clamp(1.0 - (-d) / 9.0, 0.0, 1.0), 2.0) * (0.25 + 0.75 * max(-grad.y, 0.0));',
    '  col *= 1.0 - ish * 0.15;',
    '  let hl = 0.25 + 0.75 * max(dot(grad, normalize(vec2f(-0.7071, -0.7071))), 0.0);',
    '  let hw = exp(-pow((-d - 0.4) / 0.7, 2.0));',
    '  col += hw * hl * 0.30 * vec3f(0.95, 0.98, 1.0);',
    '  if (d > shR) { return vec4f(0.0); }',
    '  if (d > 0.0) { let sh = 1.0 - d / shR; return vec4f(0.0, 0.0, 0.0, 0.36 * sh * sh); }',
    '  return vec4f(col, 0.97);',
    '}'
  ].join('\\n');
  var module = device.createShaderModule({ code: WGSL });
  var info = await module.getCompilationInfo();
  var errs = info.messages.filter(function(m){ return m.type === 'error'; });
  if(errs.length){ window.__wgslErrors = errs.map(function(m){ return m.message; }); return false; }

  var STRIDE = 256;
  var ubuf = device.createBuffer({ size: STRIDE * jobs.length, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  var sampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' });
  var tex = null;
  function makeTex(w, h){
    return device.createTexture({ size: [w, h], format: 'rgba8unorm',
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT });
  }
  var bindGroups = [];
  function makeBindGroups(){
    bindGroups = jobs.map(function(job, j){
      return device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: ubuf, offset: j * STRIDE, size: 96 } },
          { binding: 1, resource: tex.createView() },
          { binding: 2, resource: sampler }
        ]
      });
    });
  }
  var vbuf = device.createBuffer({ size: 32, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(vbuf, 0, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]));
  var pipeline = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module: module, entryPoint: 'vs', buffers: [{ arrayStride: 8, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x2' }] }] },
    fragment: { module: module, entryPoint: 'fs', targets: [{ format: format, blend: {
      color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha', operation: 'add' },
      alpha: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha', operation: 'add' }
    } }] },
    primitive: { topology: 'triangle-strip' }
  });

  var comp = document.createElement('canvas');
  var cx = comp.getContext('2d');
  var BG = ['gpuFlow', 'gpuStrand', 'ditherField', 'stage'].map(function(id){ return document.getElementById(id); }).filter(Boolean);
  var S = 0.8, W = 0, H = 0;
  function resize(){
    W = Math.round(innerWidth * S); H = Math.round(innerHeight * S);
    canvas.width = W; canvas.height = H; comp.width = W; comp.height = H;
    if(tex) tex.destroy();
    tex = makeTex(W, H);
    makeBindGroups();
  }
  resize();
  addEventListener('resize', resize);
  var light = { x: innerWidth / 2, y: 120 };
  addEventListener('pointermove', function(e){ light.x = e.clientX; light.y = e.clientY; }, { passive: true });
  var motion = makeMotion(light);

  var SHADOW = 26;
  var udata = new Float32Array(24);
  function frame(){
    requestAnimationFrame(frame);
    var mv = motion();
    composite(cx, BG, S, W, H);
    device.queue.copyExternalImageToTexture({ source: comp }, { texture: tex }, [W, H]);
    var visible = [];
    for(var j = 0; j < jobs.length; j++){
      var job = jobs[j], el = job.el;
      var r = el.getBoundingClientRect();
      if(r.bottom < -30 || r.top > innerHeight + 30 || r.width < 8 || r.height < 8) continue;
      var ecs = getComputedStyle(el);
      if(parseFloat(ecs.opacity) < 0.05 || ecs.visibility === 'hidden') continue;
      visible.push({ idx: j, job: job, r: r });
    }
    for(var k = 0; k < visible.length; k++){
      var v = visible[k], cfg = v.job.cfg, rr = v.r;
      var sx = rr.left * S, sy = rr.top * S, sw = rr.width * S, shgt = rr.height * S;
      udata[0] = sx - SHADOW; udata[1] = sy - SHADOW; udata[2] = sw + SHADOW * 2; udata[3] = shgt + SHADOW * 2;
      udata[4] = sx; udata[5] = sy; udata[6] = sw; udata[7] = shgt;
      udata[8] = W; udata[9] = H;
      udata[10] = 0; udata[11] = 0;
      udata[12] = cfg.tint[0]; udata[13] = cfg.tint[1]; udata[14] = cfg.tint[2];
      udata[15] = Math.min(v.job.rad * S, shgt / 2);
      udata[16] = cfg.height * S; udata[17] = cfg.amount * S; udata[18] = cfg.ca; udata[19] = cfg.ta; udata[20] = mv; udata[21] = cfg.gain || 1.0;
      device.queue.writeBuffer(ubuf, v.idx * STRIDE, udata);
    }
    var encoder = device.createCommandEncoder();
    var pass = encoder.beginRenderPass({
      colorAttachments: [{ view: ctx.getCurrentTexture().createView(),
        clearValue: { r: 0, g: 0, b: 0, a: 0 }, loadOp: 'clear', storeOp: 'store' }]
    });
    pass.setPipeline(pipeline);
    pass.setVertexBuffer(0, vbuf);
    for(var m = 0; m < visible.length; m++){
      pass.setBindGroup(0, bindGroups[visible[m].idx]);
      pass.draw(4);
    }
    pass.end();
    device.queue.submit([encoder.finish()]);
  }
  requestAnimationFrame(frame);
  document.documentElement.classList.add('gl-on');
  window.__glassGPU = jobs;
  return true;
};


/* ===== Liquid glass, Apple-faithful core — WebGL2 fallback (scroll26) ===== */
window.__startWebGLGlass = function(){
  var canvas = document.getElementById('glassGL');
  var gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: false, antialias: false });
  if(!gl){ return; }
  
  var SURFACES = [
    ['#glassLens',    { height: 34, amount: 44, ca: 1.25, gain: 1.3, tint: [0.03,0.06,0.10], ta: 0.10 }],
    ['header',        { height: 24, amount: 18, ca: 0.70, tint: [0.05,0.09,0.14], ta: 0.07 }],
    ['.btn-primary',  { height: 14, amount: 12, ca: 0.70, tint: [0.00,0.36,0.55], ta: 0.16 }],
    ['.btn',          { height: 14, amount: 12, ca: 0.70, tint: [0.05,0.09,0.14], ta: 0.07 }],
    ['.pub-card',     { height: 30, amount: 30, ca: 0.90, tint: [0.04,0.07,0.12], ta: 0.05 }],
    ['.h-panel',      { height: 28, amount: 28, ca: 0.90, tint: [0.04,0.07,0.12], ta: 0.05 }],
    ['.stat',         { height: 18, amount: 18, ca: 0.80, tint: [0.04,0.07,0.12], ta: 0.05 }],
    ['.sk-col',       { height: 24, amount: 24, ca: 0.80, tint: [0.04,0.07,0.12], ta: 0.05 }],
    ['.close-links a',{ height: 10, amount: 9,  ca: 0.70, tint: [0.05,0.09,0.14], ta: 0.07 }]
  ];
  function collectJobs(){
    var jobs = [];
    SURFACES.forEach(function(pair){
      document.querySelectorAll(pair[0]).forEach(function(el){
        if(jobs.some(function(j){ return j.el === el; })) return;
        var cs = getComputedStyle(el);
        jobs.push({ el: el, cfg: pair[1], rad: parseFloat(cs.borderTopLeftRadius) || 16 });
      });
    });
    return jobs;
  }
  function composite(cx, BG, S, W, H){
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.globalAlpha = 1; cx.filter = 'none';
    cx.fillStyle = '#080a10'; cx.fillRect(0, 0, W, H);
    for(var i = 0; i < BG.length; i++){
      var c = BG[i], r = c.getBoundingClientRect();
      if(r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth || r.width < 2) continue;
      var cs = getComputedStyle(c);
      cx.globalAlpha = parseFloat(cs.opacity);
      cx.filter = (cs.filter && cs.filter !== 'none') ? cs.filter : 'none';
      try { cx.drawImage(c, r.left * S, r.top * S, r.width * S, r.height * S); } catch(err) {}
    }
    cx.globalAlpha = 1; cx.filter = 'none';
  }
  function makeMotion(light){
    var st = { m: 0, pt: 0, sy: window.scrollY, lx: light.x, ly: light.y };
    return function(){
      var now = performance.now();
      if(!st.pt){ st.pt = now; return 0; }
      var sv = Math.abs(window.scrollY - st.sy); st.sy = window.scrollY;
      var pv = Math.hypot(light.x - st.lx, light.y - st.ly); st.lx = light.x; st.ly = light.y;
      var target = Math.min(1.3, sv * 0.055 + pv * 0.010);
      st.m += (target - st.m) * 0.30;
      st.m *= 0.94;
      return st.m;
    };
  }

  var jobs = collectJobs();
  if(!jobs.length) return;

  var VS = '#version 300 es\\n' +
    'layout(location=0) in vec2 a_pos;\\n' +
    'uniform vec4 u_rect; uniform vec2 u_res;\\n' +
    'void main(){ vec2 p = u_rect.xy + (a_pos * 0.5 + 0.5) * u_rect.zw;\\n' +
    '  gl_Position = vec4(p / u_res * 2.0 - 1.0, 0.0, 1.0); }';
  var FS = '#version 300 es\\n' +
    'precision highp float;\\n' +
    'uniform sampler2D u_tex; uniform vec2 u_res;\\n' +
    'uniform vec4 u_rect; uniform vec4 u_shape; uniform float u_rad;\\n' +
    'uniform float u_height; uniform float u_amount; uniform float u_ca;\\n' +
    'uniform vec3 u_tint; uniform float u_ta; uniform float u_motion; uniform float u_gain;\\n' +
    'out vec4 o;\\n' +
    'float sdRB(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r;\\n' +
    '  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }\\n' +
    'vec2 gradRB(vec2 p, vec2 b, float r){\\n' +
    '  vec2 q = abs(p) - (b - vec2(r)); vec2 g;\\n' +
    '  if(q.x > 0.0 && q.y > 0.0) g = normalize(q);\\n' +
    '  else if(q.x > q.y) g = vec2(1.0, 0.0);\\n' +
    '  else g = vec2(0.0, 1.0);\\n' +
    '  return g * sign(p); }\\n' +
    'float circleMap(float x){ return 1.0 - sqrt(max(1.0 - x * x, 0.0)); }\\n' +
    'void main(){\\n' +
    '  vec2 frag = gl_FragCoord.xy;\\n' +
    '  vec2 c = u_shape.xy + u_shape.zw * 0.5;\\n' +
    '  vec2 p = frag - c; vec2 b = u_shape.zw * 0.5;\\n' +
    '  float d = sdRB(p, b, u_rad);\\n' +
    '  float shR = 26.0;\\n' +
    '  if(d > shR) discard;\\n' +
    '  if(d > 0.0){ float s = 1.0 - d / shR; o = vec4(0.0, 0.0, 0.0, 0.36 * s * s); return; }\\n' +
    '  vec2 grad = gradRB(p, b, u_rad);\\n' +
    '  float t = clamp(-d / u_height, 0.0, 1.0);\\n' +
    '  float disp = circleMap(1.0 - t) * (-u_amount);\\n' +
    '  vec2 base = frag + disp * grad;\\n' +
    '  base += -p * 0.015 * t;\\n' +
    '  vec2 uv = base / u_res;\\n' +
    '  float r2 = clamp(length(p / max(b, vec2(1.0))), 0.0, 1.0);\\n' +
    '  float caI = u_ca * (0.30 + 0.70 * r2 * r2) * (0.22 + u_motion);\\n' +
    '  vec2 dcu = disp * grad * caI / u_res;\\n' +
    '  vec3 col = vec3(0.0); vec3 s;\\n' +
    '  col.r += texture(u_tex, uv + dcu).r / 3.5;\\n' +
    '  s = texture(u_tex, uv + dcu * 0.6667).rgb; col.r += s.r / 3.5; col.g += s.g * 0.5 / 3.5;\\n' +
    '  s = texture(u_tex, uv + dcu * 0.3333).rgb; col.r += s.r / 3.5; col.g += s.g / 3.5;\\n' +
    '  s = texture(u_tex, uv).rgb; col.g += s.g / 3.5;\\n' +
    '  s = texture(u_tex, uv - dcu * 0.3333).rgb; col.g += s.g / 3.5; col.b += s.b / 3.5;\\n' +
    '  s = texture(u_tex, uv - dcu * 0.6667).rgb; col.b += s.b * 1.5 / 3.5;\\n' +
    '  s = texture(u_tex, uv - dcu).rgb; col.r += s.r * 0.5 / 3.5; col.b += s.b / 3.5;\\n' +
    '  float lum = dot(col, vec3(0.299, 0.587, 0.114));\\n' +
    '  col = mix(vec3(lum), col, 1.5);\\n' +
    '  col = mix(col, u_tint, u_ta);\\n' +
    '  col *= u_gain;\\n' +
    '  float ish = pow(clamp(1.0 - (-d) / 9.0, 0.0, 1.0), 2.0) * (0.25 + 0.75 * max(grad.y, 0.0));\\n' +
    '  col *= 1.0 - ish * 0.15;\\n' +
    '  float hl = 0.25 + 0.75 * max(dot(grad, normalize(vec2(-0.7071, 0.7071))), 0.0);\\n' +
    '  float hw = exp(-pow((-d - 0.4) / 0.7, 2.0));\\n' +
    '  col += hw * hl * 0.30 * vec3(0.95, 0.98, 1.0);\\n' +
    '  o = vec4(col, 0.97);\\n' +
    '}';
  function sh(type, src){ var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  var prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog, gl.LINK_STATUS)){ return; }
  gl.useProgram(prog);
  var quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  var U = {};
  ['u_tex','u_res','u_rect','u_shape','u_rad','u_height','u_amount','u_ca','u_tint','u_ta','u_motion','u_gain'].forEach(function(name){ U[name] = gl.getUniformLocation(prog, name); });

  var tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

  var comp = document.createElement('canvas');
  var cx = comp.getContext('2d');
  var BG = ['gpuFlow', 'gpuStrand', 'ditherField', 'stage'].map(function(id){ return document.getElementById(id); }).filter(Boolean);
  var S = 0.8, W = 0, H = 0;
  function resize(){
    W = Math.round(innerWidth * S); H = Math.round(innerHeight * S);
    canvas.width = W; canvas.height = H; comp.width = W; comp.height = H;
    gl.viewport(0, 0, W, H);
  }
  resize();
  addEventListener('resize', resize);
  var light = { x: innerWidth / 2, y: 120 };
  addEventListener('pointermove', function(e){ light.x = e.clientX; light.y = e.clientY; }, { passive: true });
  var motion = makeMotion(light);

  var SHADOW = 26;
  function frame(){
    requestAnimationFrame(frame);
    var mv = motion();
    composite(cx, BG, S, W, H);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, comp);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1i(U.u_tex, 0);
    gl.uniform2f(U.u_res, W, H);
    gl.uniform1f(U.u_motion, mv);
    for(var j = 0; j < jobs.length; j++){
      var job = jobs[j], el = job.el, cfg = job.cfg;
      var r = el.getBoundingClientRect();
      if(r.bottom < -30 || r.top > innerHeight + 30 || r.width < 8 || r.height < 8) continue;
      var ecs = getComputedStyle(el);
      if(parseFloat(ecs.opacity) < 0.05 || ecs.visibility === 'hidden') continue;
      var sx = r.left * S, syGL = H - (r.top * S + r.height * S);
      var sw = r.width * S, shgt = r.height * S;
      gl.uniform4f(U.u_shape, sx, syGL, sw, shgt);
      gl.uniform4f(U.u_rect, sx - SHADOW, syGL - SHADOW, sw + SHADOW * 2, shgt + SHADOW * 2);
      gl.uniform1f(U.u_rad, Math.min(job.rad * S, shgt / 2));
      gl.uniform1f(U.u_height, cfg.height * S);
      gl.uniform1f(U.u_amount, cfg.amount * S);
      gl.uniform1f(U.u_ca, cfg.ca);
      gl.uniform3f(U.u_tint, cfg.tint[0], cfg.tint[1], cfg.tint[2]);
      gl.uniform1f(U.u_ta, cfg.ta);
      gl.uniform1f(U.u_gain, cfg.gain || 1.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }
  requestAnimationFrame(frame);
  document.documentElement.classList.add('gl-on');
  window.__glassGL = jobs;
};

</script>

<script>
/* ===== The hero lens: spring-follow + drag (scroll26) ===== */
(function(){
  var el = document.getElementById('glassLens');
  var hero = document.getElementById('s-hero');
  if(!el || !hero) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pos = null, vel = { x: 0, y: 0 }, target = null, dragging = false, dragOff = { x: 0, y: 0 };
  var ptr = { x: -9999, y: -9999 }, lastAct = 0;
  var op = el.offsetParent || hero;
  function opBox(){ return op.getBoundingClientRect(); }
  function scaleF(){ var r = opBox(); return op.offsetWidth ? (r.width / op.offsetWidth) : 1; }
  function homePos(){
    var sr = document.getElementById('stage').getBoundingClientRect();
    var r = opBox(), sc = scaleF();
    return { x: (sr.left + sr.width * 0.52 - r.left) / sc, y: (sr.top + sr.height * 0.30 - r.top) / sc };
  }
  function clampPos(p){
    var r = opBox(), sc = scaleF(), w = el.offsetWidth, h = el.offsetHeight;
    p.x = Math.max(-30, Math.min(r.width / sc - w + 30, p.x));
    p.y = Math.max(-14, Math.min(r.height / sc - h + 14, p.y));
    return p;
  }
  function place(){ el.style.transform = 'translate(' + pos.x.toFixed(1) + 'px,' + pos.y.toFixed(1) + 'px)'; }
  function init(){ pos = homePos(); place(); }
  init();
  addEventListener('resize', function(){ if(pos) clampPos(pos); });
  addEventListener('pointermove', function(e){
    ptr.x = e.clientX; ptr.y = e.clientY;
    if(dragging) return;
    var hr = hero.getBoundingClientRect();
    if(e.clientX >= hr.left && e.clientX <= hr.right && e.clientY >= hr.top && e.clientY <= hr.bottom){
      var r = opBox(), sc = scaleF();
      target = clampPos({ x: (e.clientX - r.left) / sc - el.offsetWidth / 2, y: (e.clientY - r.top) / sc - el.offsetHeight / 2 });
      lastAct = performance.now();
    }
  }, { passive: true });
  el.addEventListener('pointerdown', function(e){
    dragging = true; lastAct = performance.now();
    var r = opBox(), sc = scaleF();
    dragOff.x = (e.clientX - r.left) / sc - pos.x; dragOff.y = (e.clientY - r.top) / sc - pos.y;
    try { el.setPointerCapture(e.pointerId); } catch(err) {}
    e.preventDefault();
  });
  el.addEventListener('pointermove', function(e){
    if(!dragging) return;
    var r = opBox(), sc = scaleF();
    target = clampPos({ x: (e.clientX - r.left) / sc - dragOff.x, y: (e.clientY - r.top) / sc - dragOff.y });
    lastAct = performance.now();
  });
  function endDrag(){ dragging = false; lastAct = performance.now(); }
  el.addEventListener('pointerup', endDrag);
  el.addEventListener('pointercancel', endDrag);
  if(!reduce){
    (function loop(){
      requestAnimationFrame(loop);
      if(!pos) return;
      if(!dragging && performance.now() - lastAct > 2600) target = homePos();
      if(!target) target = homePos();
      var k = dragging ? 0.075 : 0.016, damp = dragging ? 0.68 : 0.815;
      vel.x = (vel.x + (target.x - pos.x) * k) * damp;
      vel.y = (vel.y + (target.y - pos.y) * k) * damp;
      pos.x += vel.x; pos.y += vel.y;
      place();
    })();
  }
  window.__lens = el;
})();
</script>


<script>
(async function(){
  var ok = false;
  try { ok = await window.__startWebGPUGlass(); } catch(e) { ok = false; }
  if(!ok){ window.__startWebGLGlass(); }
})();
</script>

</body>
</html>
`;
