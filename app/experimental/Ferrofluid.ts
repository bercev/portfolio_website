/* Ferrofluid world body (2026-12-26, his order: "make the entire
   world ferrofluid… one-to-one to ferrofluid and how it looks").
   Hand-rolled WebGL2 fragment shader, zero dependencies. The fluid
   is a heightfield over the disc domain: a dome plus Rosensweig
   cone spikes (jittered lattice, smooth-summed), normals from the
   height gradient, glossy near-black material with ice/azure env
   reflections and sharp specular glints. The pointer is the
   magnet: spikes grow, sharpen and lean toward it. Drag velocity
   stretches the body; yaw/pitch travel the spike pattern so the
   fluid turns with the world. Silhouette is organic — angular
   wobble plus rim spikes poking past the nominal radius, never a
   clean circle. Rendered on its own canvas under the 2D canvas;
   cities/arcs/pills keep the same spherical projection above it.
   No WebGL -> createFerrofluid returns null and MapPage paints a
   static glossy blob fallback. */

export interface FerroFrame {
  /** view CSS px */
  w: number; h: number; cx: number; cy: number; R: number;
  /** seconds, viscous clock */
  time: number;
  /** magnet in disc coords (x right, y up, radius 1 = limb) */
  magX: number; magY: number; magStr: number;
  /** magnet Gaussian width k (wave 106): 2.6 at rest, query
      entropy narrows/widens it energy-conservingly */
  magK: number;
  /** drag stretch vector, disc units */
  stretchX: number; stretchY: number;
  /** spike-pattern travel from yaw/pitch */
  shiftX: number; shiftY: number;
  /** 0..1 dive/descent dimming */
  dim: number;
  /** 0..1 calendar viscosity: 0 at POP_T0, 1 at authored present */
  visc: number;
  /** 0..1 dwell order: sustained magnet stillness (wave 102) */
  order: number;
  /** exchange splash (wave 104): [x, y disc coords y-up, strength,
      age ms]; strength exact 0 at rest / between payments */
  pay: [number, number, number, number];
  /** city poles: 14 x vec4 (x, y disc coords y-up, amp, invR2) */
  poles: Float32Array;
}

export interface Ferrofluid {
  render: (f: FerroFrame) => void;
  dispose: () => void;
}

const VS = `#version 300 es
layout(location=0) in vec2 a;
void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;

const FS = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uCen;    // disc centre, device px (y down)
uniform float uR;     // disc radius, device px
uniform float uTime;
uniform vec2 uMag;    // disc coords, y up
uniform float uMagStr;
uniform float uMagK;  // magnet Gaussian width, 2.6 at rest (wave 106)
uniform vec2 uStretch;
uniform vec2 uShift;
uniform float uDim;
uniform vec4 uPoles[14];
uniform float uVisc;  // calendar viscosity 0..1 (wave 97)
uniform float uOrder; // dwell order 0..1 (wave 102)
uniform vec4 uPay;    // exchange splash xy, z strength, w age ms (waves 104/117)

/* THE MAGNET IS WHERE THE HAND IS (wave 107): main() warps the
   sample point (drag stretch + angular wobble) before height(),
   but height() measured the magnet/pay anchors unwarped — so the
   field peak sat where warp(screen) = uMag, displaced from the
   hand by the wobble/stretch offset (tens of px near the rim),
   contradicting the centred-city magnet, the entropy swell, the
   pay splash point and dwell locality. The anchors now ride the
   same warp as the surface: gMag/gPay are warp(uMag)/warp(uPay.xy)
   set once in main() before the height taps. Poles deliberately
   stay unwarped (declared breathing cradle, wave 92). At rest
   uMagStr = 0 and uPay.z = 0 make every anchor term +0.0, so the
   frame is identical; the sentinel magnet (-9999) warps finite
   (stretch is clamped, wobble saturates) and its Gaussian
   underflows to 0. */
vec2 gMag;
vec4 gPay;

/* drag stretch (anisotropic, along velocity) + organic silhouette
   wobble: the outline breathes instead of sitting on a circle */
vec2 warp(vec2 p, float t){
  float sl = length(uStretch);
  if (sl > 0.001){
    vec2 sd = uStretch / sl;
    float along = dot(p, sd);
    vec2 perp = p - sd * along;
    /* incompressible (wave 111): the authored factors alone have
       det J = (1-0.35sl)(1+0.18sl) < 1, so every drag created fluid
       (+2.6% brisk, +6.2% max yaw flick, +8.9% diagonal) and the
       world deflated as inertia decayed — a balloon, not a liquid.
       Scaling both factors by 1/sqrt(det J) makes area and volume
       exactly conserved while the authored coefficients and the
       anisotropy ratio a/b are untouched; rest (sl<=0.001) and the
       wobble below are unchanged. */
    float aw = 1.0 - sl * 0.35;
    float pw = 1.0 + sl * 0.18;
    float n = inversesqrt(aw * pw);
    p = sd * along * aw * n + perp * pw * n;
  }
  /* atan(0, 0) is undefined; the pay anchor rests at the origin */
  float ang = (p.x == 0.0 && p.y == 0.0) ? 0.0 : atan(p.y, p.x);
  float wob = 0.045 * sin(ang * 3.0 + t * 0.35)
            + 0.035 * sin(ang * 5.0 - t * 0.27)
            + 0.02 * sin(ang * 8.0 + t * 0.5);
  p *= 1.0 - wob * smoothstep(0.4, 1.0, length(p));
  return p;
}

vec2 hash2(vec2 p){
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}
float hash1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

/* Rosensweig cones on a jittered lattice, smooth-summed so valleys
   stay liquid instead of faceting along cell borders. */
/* CONE SHARPENS (swarm wave 112): the cone profile exponent was
   field-independent, so half-max radius stayed 0.1873 cell at every
   field — max dwell made fat cones, not Taylor needles. Exponent
   rides the lean coupling 0.22 (one field->pattern constant):
   expo = 2.3(1+0.22*fld), d1/2 0.1873 -> 0.1576 at mag 1 ->
   0.1449 press+dwell (1.5525) -> 0.1413 query certain (1.725).
   Sharpening alone would silently destroy cone volume (-22% at
   mag 1, -34% query — the w110/w111 creation/destruction class in
   reverse), so renorm conserves int cone^2, the conserved quantity
   of the sqrt(sum cone^2) architecture: ren = sqrt((5.6+1.012fld)
   (6.6+1.012fld)/36.96) written as 1+a*fld+b*fld^2 so fld=0 gives
   exactly 1.0 and rest is byte-identical. Declared residual: L1
   falls 9.5-15% — film drawn up into the needle. fld = mag at both
   octaves, never pay (a splash is not a hand, wave 104). */
/* ORDER CONSERVES ENERGY (swarm wave 114): dwell ordering
   (wave 102) narrows amp spread 0.45 -> 0.18, and E[amp^2] =
   0.75^2 + A^2/2 falls 0.66375 -> 0.57870 — a silent sink
   destroying 12.8% of local cone mean-square at full dwell,
   masked only because dwell also raises fStr +35%. Jitter
   narrowing leaks nothing (per-cone plane integrals are
   translation-invariant; the 3x3 truncation is exact, seeds
   two cells out sit >1.21 cells away > 0.72 cone radius).
   renOrd restores E[amp^2] exactly: E(ord)/E(0) =
   1 - 0.18305ord + 0.054915ord^2 (0.1215/0.66375,
   0.03645/0.66375), written so ord=0 gives exactly 1.0 and
   rest is byte-identical; both octaves, each conserved
   independently. Declared residuals: L1 mean height +9%
   (variance collapse fills valleys), p99 peak still -10% vs
   disordered (order is uniformity, not height), tip-glint
   area 0.15% vs 0.67% (a calm lattice glints less). */
float cones(vec2 p, float s, float t, float ord, float fld, out float tip){
  float expo = 2.3 * (1.0 + 0.22 * fld);
  float ren = sqrt(1.0 + 0.33409 * fld + 0.027709 * fld * fld);
  float renOrd = inversesqrt(1.0 - 0.18305 * ord + 0.054915 * ord * ord);
  vec2 g = p * s;
  vec2 id = floor(g);
  float h = 0.0;
  tip = 0.0;
  for (int j = -1; j <= 1; j++)
  for (int i = -1; i <= 1; i++){
    vec2 c = id + vec2(float(i), float(j));
    vec2 seed = c + 0.5 + 0.58 * (1.0 - 0.75 * ord) * (hash2(c) - 0.5);
    float d = length(g - seed);
    float ph = hash1(c) * 6.2831;
    float amp = 0.75 + 0.45 * (1.0 - 0.6 * ord) * sin(t * 0.7 + ph);
    float cone = pow(max(0.0, 1.0 - d / 0.72), expo) * amp * ren * renOrd;
    h += cone * cone;
    tip = max(tip, smoothstep(0.5, 0.95, cone));
  }
  return sqrt(h);
}

float height(vec2 p, float t, out float tip){
  float r = length(p);
  /* BREATHING PAYS ITS FILM (wave 134): baseAmp breathes
     +-0.05*sin(t*0.5) (+-11.9% spike volume, 12.57s period)
     from nowhere — every other deposit conserves. Disc spike
     volume V=0.273, breathing amplitude dV=0.0324 (MC, visc-
     invariant); the dome film repays it anti-phase: dome volume
     0.6*pi=1.8850, K=0.0172, K*0.6*pi=0.0324. r<1 branch only —
     skirt/cov/silhouette exact, sin=0 frames byte-identical.
     Declared residuals: crown (1<r<=1.3) breathing unpaid
     (cov-gated, not body volume), pole tax (plaza already
     damped, compensation global). RM frozen t: static factor. */
  float dome = r < 1.0 ? sqrt(max(0.0, 1.0 - r * r)) * 0.9
                       * (1.0 - 0.0172 * sin(t * 0.5))
                       : -(r - 1.0) * 1.7;
  float md = length(p - gMag);
  float mag = uMagStr * exp(-md * md * uMagK);
  /* lean: sample the pattern shifted toward the magnet so spikes
     tilt into the field */
  vec2 q = p + uShift - (gMag - p) * mag * 0.22;
  /* LEAN WITHOUT THICKENING (wave 113): the lean warp's Jacobian
     det J = (1+a)(1+a-0.44*k*mag*md^2), a = 0.22*mag, densifies
     the pattern at the magnet centre ((1.22)^2 = +49% mean-square
     spike energy at mag 1, +90% query-certain) on top of
     spikeAmp's declared linear deposit — w112 conserved cone L2
     in pattern space, the warp re-inflated it in screen space.
     Dividing the cone sum by sqrt(det J) conserves local
     mean-square height; the u~2 rarefaction annulus (det<1) is
     repaid, not flattened. mag=0 => det=1 exactly, rest identical.
     Pay has no lean, so no renorm — its deposit stays w110-linear. */
  float la = 0.22 * mag;
  float leanRen = inversesqrt((1.0 + la) *
    (1.0 + la - 0.44 * uMagK * mag * md * md));
  q = mat2(0.921, 0.39, -0.39, 0.921) * q;
  q += 0.09 * vec2(sin(q.y * 3.4 + t * 0.4) + 0.5 * sin(q.y * 7.1 - t * 0.6),
                   cos(q.x * 3.1 - t * 0.33) + 0.5 * cos(q.x * 6.3 + t * 0.5));
  float tip1, tip2;
  /* VISCOSITY IS THE CALENDAR (wave 97): cone density and base
     spike height are the record's thickness — coarse, low fluid
     at POP_T0 thickening to today's dense spikes at the authored
     present. mix endpoints are exact at uVisc=1 (5.2 / 0.42), so
     the rest frame is pixel-identical; the magnet strength is
     the visitor's present-tense hand and stays untaxed — its
     borrow deposit reads the calendar since wave 126. */
  /* DWELL ORDERS THE LATTICE (wave 102): holding the magnet
     still only raised gain (+35% dwellF) while the spike pattern
     stayed permanently disordered — seeds jittered 0.58 of a
     cell, amplitudes 0.75+-0.45 forever. Real ferrofluid under a
     sustained field settles into a regular Rosensweig lattice;
     sustained attention converging is also the SkillOptimizer
     result as material. ord rides the magnet's own Gaussian
     (exp(-md^2*2.6), the lean/skyline constant): jitter
     0.58 -> 0.145 and amp spread 0.45 -> 0.18 at full dwell,
     never a perfect lattice (residual keeps it liquid), far
     side stays wild. Moving the hand resets dwell and the
     lattice melts through the same ramp — no new state.
     uOrder=0 at rest reproduces today's shader exactly. */
  float ord = uOrder * exp(-md * md * 2.6);
  float c1 = cones(q, mix(4.3, 5.2, uVisc), t, ord, mag, tip1);
  float c2 = cones(q * 1.9 + 3.1, mix(4.3, 5.2, uVisc), t * 1.3, ord, mag, tip2);
  /* CITY POLES (wave 92): each front city holds a smooth cradle
     in the fluid — spikes part under the plaza, width/height
     from CITY_MASS. max, not sum: cradles never stack into a
     trench where cities cluster. The cradle lives in warped
     space (drag stretch + angular wobble above), so it breathes
     with the silhouette under its fixed city — declared, not
     compensated. Suppression taxes the base term only: the
     magnet term is added after, untaxed, so the pointer field
     stays honestly stronger than the pole field.
     MENISCUS (wave 108): the cradle's contact line had no
     surface tension — lift fell off as a plain Gaussian, so
     fluid met plaza with no raised rim. men = u*exp(1-u),
     u = k*d^2, is a ring peaking at d = sigma (the cradle's
     own width, u = 1): total lift there is 0.09/e + 0.045
     = 0.078 of amp, still below the centre's 0.090, so the
     rim rises without cratering the plaza (0.09 would).
     max, not sum, like pole: rings never stack. No new
     uniform; pole tax below unchanged. */
  float pole = 0.0;
  float men = 0.0;
  for (int i = 0; i < 14; i++){
    if (uPoles[i].z < 0.001) continue;
    vec2 pd = p - uPoles[i].xy;
    float u = dot(pd, pd) * uPoles[i].w;
    pole = max(pole, uPoles[i].z * exp(-u));
    men  = max(men,  uPoles[i].z * u * exp(1.0 - u));
  }
  float baseAmp = (mix(0.30, 0.42, uVisc) + 0.05 * sin(t * 0.5)) * (1.0 - 0.62 * pole);
  float zone0 = 0.5 + 0.95 * smoothstep(0.15, 1.05, r)
              + 0.85 * smoothstep(0.85, 1.12, r);
  /* rim spikes stay attached to the body, crown not confetti */
  float attach = exp(-max(0.0, r - 1.03) * 6.0);
  /* EXCHANGE PAYS THE FLUID (wave 104): the kinetic energy a
     human/model exchange loses to restitution (e = 0.55) is paid
     into the body where the packets met — spikes rise and the
     zone swells, tighter than the magnet (4.2 vs 2.6, sigma
     ~0.35 R). A splash is not a hand: pay touches neither q
     (lean) nor ord (lattice order) — only a hand tilts and
     orders the spikes. Added after the pole tax, untaxed like
     the magnet term. uPay.z = 0 at rest and between payments,
     so both terms are +0.0 and the frame is identical. */
  float pd = length(p - gPay.xy);
  /* SPLASH SPREADS (wave 117): sigma was 0.345R at every age, the
     integral evaporating in place. Diffusion: width grows
     sqrt(1+pa), peak falls 1/(1+pa), plane integral pi*str/4.2
     exact at every age; pa capped at 2 (sigma 0.598R) so the tail
     never becomes a whole-disc swell. Body integral (r<1.12) falls
     14-23% vs fixed shape — spill over the limb into attach-taxed
     crown, declared. str=0 at rest => +0.0, byte-identical. */
  float pa = min(gPay.w / 850.0, 2.0);
  float pay = gPay.z / (1.0 + pa) * exp(-pd * pd * 4.2 / (1.0 + pa));
  /* THE SPLASH PAYS THE SAME EVERYWHERE (wave 120): w117
     conserved the pay field's plane integral, but the deposit
     is weighted by (0.55*baseAmp + 0.42*zone0)*attach — 0.441
     centre, 1.045 at the rim, 0.237 in the crown — so one
     exchange deposited +18% more at r0=0.6 than at centre,
     created +7.5% spreading from centre and destroyed -26%
     spreading from the rim. Dividing the field by its deposit
     weight makes delta-h = cones*leanRen*0.5555*pay: integral
     0.5555*pi/4.2 = 0.4155 at every landing radius and age
     (0.5555 preserves today's centre age-0 total), breathing/
     pole/calendar taxes cancelled. Peak rescale 1.26 centre
     -> 0.53 rim: the crown stops amplifying paid energy.
     pay=0 at rest => 0 * finite = 0, byte-identical.
     SPLASH PAYS UNDER THE HAND (wave 124): w120 divided out
     everything except cones*leanRen, assuming both = 1 — but
     a coincident hand taxes the deposit three ways: leanRen<1
     (w113), cone L1 sharpening Lc=1-.088mag+.006mag^2 (w112),
     partly repaid by dwell order (1+.093ord) (w114). Paid
     integral shrank 6-13.7% under hover/press/query (worst
     query-certain coincident, mobile ring rs=.30), exactly
     when a hand is on the fluid. Dividing by the three local
     factors restores delta-h = cones*0.5555*pay_raw/(Lc*ordF)
     in mean, integral 0.4155 under any hand; peak multiplier
     vs w120 up to 1.59 at splash centre (integral restored,
     peak concentrates — the needle), cross-factor bounded
     [0.628, 1.047], never singular. mag=ord=0 => each factor
     exactly 1.0, handless splash bit-identical; sentinel
     gMag underflows mag/ord to 0, no clamp needed. Borrow
     (w123) untouched: deposits linearly separable (w110),
     its (1+.04uOrder) is this local ord factor averaged
     over the magnet footprint. Residuals: Lc fit <=0.7%,
     ord linear under-corrects <=1.4% at ord=.35. */
  pay *= 0.5555 / ((0.55 * baseAmp + 0.42 * zone0) * attach
    * leanRen * (1.0 - 0.088 * mag + 0.006 * mag * mag)
    * (1.0 + 0.093 * ord));
  /* ONE FIELD, ONE COUNT (wave 110): mag/pay used to enter both
     spikeAmp and zone, so height ~ spikeAmp*zone counted each
     field twice (quadratic/cross excess). Folding the field
     term by zone0/zone makes spikeAmp*zone = baseAmp*zone +
     spikeField*zone0 exactly — each field counted once, linear
     in mag and pay. At rest spikeField = 0 and zone = zone0,
     so spikeAmp = baseAmp and the frame is identical. */
  float spikeField = 0.5 * mag + 0.42 * pay;
  float zone = zone0 + mag * 1.1 + pay * 0.55;
  float spikeAmp = baseAmp + spikeField * zone0 / zone;
  float h = dome + pole * 0.09 + men * 0.045 + (c1 * 0.9 + c2 * 0.22) * leanRen * spikeAmp * zone * attach - 0.10;
  /* MAGNET BORROWS ITS FILM (wave 119): every other deposit
     conserves (stretch area w111, cone L2 w112, lean w113,
     order w114, splash w117, one-count w110) — the magnet was
     the last creation term: by the w110 identity its deposit
     (1.1*baseAmp + 0.5*zone0)*mag integrates to 0.205 at hover
     (k=2.6, E[cone]=0.163), +76% of all rest spike volume
     (0.271), +117% press+dwell, sourced from nowhere; spikes
     rose out of film never drawn down. Real ferrofluid spikes
     are fed by the film around them. Borrow profile
     0.25*exp(-md^2*uMagK/4) has plane integral pi/k exactly —
     the deposit's own 1/k law, so one coefficient (0.169 =
     dV*k/pi at k=2.6, +-12% over k 1.3-5.2) serves every
     entropy width. Depth 0.042*S at centre, sigma 0.88R: the
     whole film thins under the spikes that borrowed it.
     Keyed to uMagStr, not mag (depression must not inherit
     the narrow Gaussian); pay exempt — its volume is paid
     exchange energy (w104), the magnet's is borrowed.
     uMagStr=0 at rest/reduced-motion => -0.0, byte-identical.
     One exp per height() call, no new taps/uniform.
     BORROW OVER-BORROWS (wave 123): the flat coefficient ignored
     three taxes on the actual deposit — Gaussian spill past the
     limb into attach-taxed crown, leanRen<1 near centre, cone
     L1 sharpening Lc=1-.088f+.006f^2 — so deposit/borrow was
     .899 centre hover, .722 rim press, .823 query-certain,
     .653 at r0=1.1: the film was drawn down 11-53% more than
     the spikes received (w119's "+-12% over k 1.3-5.2" was
     wrong on range too; reachable k is 1.733-3.9). bF fits the
     taxed deposit over 132 reachable (S,r0,k,ord) points, max
     err 2.68% rms 1.13%; length(gMag) clamped (sentinel -9999),
     (1+0.04*uOrder) repays the dwell L1 uplift. Rest -0.0.
     BORROW READS THE CALENDAR (wave 126): bF calibrated at the
     present (baseAmp 0.42) but the deposit coefficient is
     1.1*baseAmp + 0.5*zone0 and baseAmp runs the calendar
     B=mix(0.30,0.42,uVisc)+0.05sin(t/2) in [0.25,0.47] — cranked
     to POP_T0 the film was drawn down 11-18% more than spikes
     received (15-27% at B=0.25), and breathing alone oscillated
     the error .938-1.062 at the present. bCal is the exact
     deposit ratio (deposit linear in B; bZ fits the taxed
     zone0 mean over 90 reachable points, err <=0.56% vs bF's
     own 2.68%; zbar=1 sketch errs 5.7% at rim/crown, not
     shipped). bCal=1 exactly at present mid-breath, finite
     everywhere (denom >=0.884), rest -0.0. Pole tax declared:
     plaza-centred deposit .967-.992 of ocean, inside fit err. */
  float bq = min(length(gMag), 1.1); bq *= bq;
  float bL = log(uMagK / 2.6);
  float bZ = 0.9636 + 0.7034 * bq - 0.1813 * bq * bq
    + bL * (-0.2949 + 0.4381 * bq);
  float bCal = (1.1 * (mix(0.30, 0.42, uVisc) + 0.05 * sin(t * 0.5))
    + 0.5 * bZ) / (0.462 + 0.5 * bZ);
  float bF = (0.986 - 0.108 * uMagStr + 0.023 * uMagStr * uMagStr)
    * (1.0 + 0.006 * bq - 0.219 * bq * bq
       + bL * (0.707 * bq - 0.463 * bq * bq))
    * (1.0 - 0.044 * bL - 0.070 * bL * bL)
    * (1.0 + 0.04 * uOrder) * bCal;
  h -= 0.169 * bF * uMagStr * 0.25 * exp(-md * md * uMagK * 0.25);
  /* TIP PAYS THE SAME TAXES (wave 115): tip read raw cone value
     x clamp(zone) — plaza spikes taxed to 0.38 height glinted at
     1.000 (2.63x glint-per-height), detached crown (attach 0.198
     at r1.3) kept max 1.6, past fluid (baseAmp 0.30) glinted like
     present, and w112 ren raised tipMean +16..29% while leanRen
     taxed height back. Factor = attach * leanRen * spikeAmp /
     (0.42+0.05sin(t/2)): exactly 1 on present-day ocean r<=1.03
     (spikeAmp = 0.42+0.05sin there, attach=leanRen=1), so rest
     ocean is byte-identical; plazas/crown/past taxed exactly as
     their height is. spikeAmp (not baseAmp) so magnet/pay credit
     follows the w110 one-field-one-count scalar. Outer min(1.6)
     keeps today's glint ceiling — only taxes, never brightens.
     Declared rest exception, scoped: plaza glint x0.38 (@GrokSet)
     / x0.61 (lightest), crown x attach, visc=0 x0.68-0.75. */
  tip = max(tip1, tip2 * 0.7) * min(1.6, clamp(zone, 0.0, 1.6)
    * attach * leanRen * spikeAmp / (0.42 + 0.05 * sin(t * 0.5)));
  return h;
}

void main(){
  vec2 px = (gl_FragCoord.xy - uCen) / uR;
  px.y = -px.y;
  float t = uTime;
  /* anchors warp with the surface (wave 107, see gMag above) */
  gMag = warp(uMag, t);
  gPay = vec4(warp(uPay.xy, t), uPay.z, uPay.w);
  px = warp(px, t);

  float tip, tx, ty;
  float h = height(px, t, tip);
  float e = 0.010;
  float hx = height(px + vec2(e, 0.0), t, tx);
  float hy = height(px + vec2(0.0, e), t, ty);
  vec2 grad = vec2((hx - h) / e, (hy - h) / e);
  /* STRETCH BENDS THE NORMAL (wave 116): taps difference in warped
     space, but screen height is H(warp(p)), so the screen gradient
     is J^T grad with J eigenvalues aw*n / pw*n (wave 111 warp).
     Raw warped grad made drag tilt wrong anisotropically — x0.870
     along / x1.149 across at sl 0.5 — aligned glints overbright
     ~1.5x, azimuth skewed against the pull; a stretched liquid's
     slopes flatten along it. Transform the vector, no new taps.
     sl<=0.001 untouched: rest/reduced-motion byte-identical.
     Wobble Jacobian still ignored (pre-existing, rest-frame). */
  float sl = length(uStretch);
  if (sl > 0.001){
    vec2 sd = uStretch / sl;
    float aw = 1.0 - sl * 0.35;
    float pw = 1.0 + sl * 0.18;
    float nrm = inversesqrt(aw * pw);
    float ga = dot(grad, sd);
    grad = sd * ga * aw * nrm + (grad - sd * ga) * pw * nrm;
  }
  vec3 n = normalize(vec3(-grad * 0.16, 1.0));

  float cov = smoothstep(-0.02, 0.03, h);
  if (cov <= 0.001){ o = vec4(0.0); return; }

  vec3 V = vec3(0.0, 0.0, 1.0);
  /* ONE SUN IN THE FLUID (wave 134): the body lit itself from
     five directions — diffuse 3.75deg, sheen 3.28deg and env
     azure 8.17deg off LIGHT_DIR, plus a SE sun 97.4deg away
     glinting facets the canonical sun leaves dark. Every cast
     shadow, city face and solar already obeys LIGHT_DIR
     (-0.451, 0.621, 0.641, MapPage); now diffuse/spec/env/sheen
     share it exactly and the SE sun is deleted, no bounce
     replacement (env+fres fill the SE). Sky streak and fres
     rim stay — declared sky/directionless. */
  vec3 L = normalize(vec3(-0.451, 0.621, 0.641));
  float dif = max(dot(n, L), 0.0);
  float spec = pow(max(dot(n, normalize(L + V)), 0.0), 340.0) * 2.2;
  float fres = pow(1.0 - max(dot(n, V), 0.0), 3.0);

  /* fake environment: midnight below, azure band, ice sky streak —
     the only colour a black fluid shows is what it reflects */
  vec3 Rr = reflect(-V, n);
  float envBand = smoothstep(-0.6, 0.9, Rr.y);
  vec3 env = mix(vec3(0.004, 0.005, 0.012), vec3(0.035, 0.065, 0.13), envBand);
  env += vec3(0.45, 0.65, 0.85) * pow(max(Rr.y, 0.0), 10.0) * 0.55;
  env += vec3(0.11, 0.42, 0.78)
       * pow(max(dot(Rr, normalize(vec3(-0.451, 0.621, 0.641))), 0.0), 14.0) * 0.8;

  vec3 base = vec3(0.003, 0.004, 0.010);
  vec3 col = base + env * (0.55 + 1.15 * fres)
           + vec3(0.03, 0.07, 0.16) * dif * 0.6;
  /* VALLEY AO READS THE SPIKES (wave 138): AO took h, dome
     included, so it saturated at 1.000 over 54.9% of the disc
     (mean 0.928) and encoded radius, not occlusion — centre
     valleys fully open, limb double-darkened with env/fres.
     Argument is height above the dome film at every radius,
     breathing factor included (wave 134; omitting it wobbles
     AO up to 0.058 anti-phase). LO is h's own -0.10 offset, so
     a zero-spike valley sits exactly at the 0.38 floor at any
     radius; HI fitted to the h-domeM distribution (p90
     +0.099, disc mean 0.525, floor fraction 0.002). Pole/men
     lift and borrow depression stay in the argument by
     declaration: plazas read open, drawn-down film occludes
     more. Crown spikes are taller, so the skirt opens
     (cov-weighted 0.533 -> ~0.93) — honest, judged in A/B.
     Sheen/spec/fres/tip add after, glint contrast rises. */
  float rr = length(px);
  float domeM = rr < 1.0 ? sqrt(max(0.0, 1.0 - rr * rr)) * 0.9
                           * (1.0 - 0.0172 * sin(t * 0.5))
                         : -(rr - 1.0) * 1.7;
  col *= 0.38 + 0.62 * smoothstep(-0.10, 0.20, h - domeM);
  col += vec3(0.06, 0.13, 0.28)
       * pow(max(dot(n, normalize(vec3(-0.451, 0.621, 0.641))), 0.0), 3.0) * 0.35;
  col += vec3(0.80, 0.90, 1.0) * spec;           /* ice glints */
  col += vec3(0.20, 0.38, 0.80) * fres * 0.5;    /* azure rim */
  col += vec3(0.55, 0.75, 1.0) * tip * (spec * 0.9 + 0.10 * dif / 0.641); /* tip floor gated by the sun: flat top dif=0.641 byte-identical, back-facing 0 */
  col *= 1.0 - uDim * 0.45;
  /* ACES fit, same rolloff family as the old dot material */
  col = col * (2.51 * col + 0.03) / (col * (2.43 * col + 0.59) + 0.14);
  /* premultiplied output: blend is ONE/ONE_MINUS_SRC_ALPHA and
     the compositor expects premultiplied too — raw col
     double-added a bright halo in the cov band. Grain is
     +-0.5 LSB RPDF dither post-ACES, scaled by cov so rgb
     never exceeds alpha and nothing speckles outside the body. */
  float grain = (hash1(gl_FragCoord.xy) - 0.5) * (1.0 / 255.0);
  o = vec4(col * cov + grain * cov, cov);
}`;

export function createFerrofluid(
  canvas: HTMLCanvasElement,
  onState?: (ok: boolean) => void,
): Ferrofluid | null {
  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext("webgl2", {
      alpha: true, antialias: false, depth: false, stencil: false,
      powerPreference: "high-performance",
    });
  } catch { gl = null; }
  if (!gl) return null;

  /* THE WORLD NEVER VANISHES (wave 90): GL setup is re-runnable.
     Context loss after creation (GPU reset, driver hiccup, mobile
     tab pressure) used to leave a transparent canvas forever —
     fluidOk stayed true, the fallback blob never painted, and a
     restored context held dead program/buffer objects. init()
     re-creates every GL object on restore; onState tells MapPage
     to paint the blob while lost and resume the fluid after. */
  let uCen: WebGLUniformLocation | null = null,
    uR: WebGLUniformLocation | null = null,
    uTime: WebGLUniformLocation | null = null,
    uMag: WebGLUniformLocation | null = null,
    uMagStr: WebGLUniformLocation | null = null,
    uMagK: WebGLUniformLocation | null = null,
    uStretch: WebGLUniformLocation | null = null,
    uShift: WebGLUniformLocation | null = null,
    uDim: WebGLUniformLocation | null = null,
    uPoles: WebGLUniformLocation | null = null,
    uVisc: WebGLUniformLocation | null = null,
    uOrder: WebGLUniformLocation | null = null,
    uPay: WebGLUniformLocation | null = null;

  const init = (): boolean => {
    const compile = (type: number, src: string) => {
      const s = gl!.createShader(type)!;
      gl!.shaderSource(s, src);
      gl!.compileShader(s);
      if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS)) return null;
      return s;
    };
    const vs = compile(gl!.VERTEX_SHADER, VS);
    const fs = compile(gl!.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return false;
    const prog = gl!.createProgram()!;
    gl!.attachShader(prog, vs);
    gl!.attachShader(prog, fs);
    gl!.linkProgram(prog);
    if (!gl!.getProgramParameter(prog, gl!.LINK_STATUS)) return false;
    gl!.useProgram(prog);

    const buf = gl!.createBuffer();
    gl!.bindBuffer(gl!.ARRAY_BUFFER, buf);
    gl!.bufferData(gl!.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl!.STATIC_DRAW);
    gl!.enableVertexAttribArray(0);
    gl!.vertexAttribPointer(0, 2, gl!.FLOAT, false, 0, 0);
    gl!.enable(gl!.BLEND);
    gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);

    const U = (n: string) => gl!.getUniformLocation(prog, n);
    uCen = U("uCen"); uR = U("uR"); uTime = U("uTime"); uMag = U("uMag");
    uMagStr = U("uMagStr"); uMagK = U("uMagK");
    uStretch = U("uStretch"); uShift = U("uShift");
    uDim = U("uDim"); uPoles = U("uPoles[0]"); uVisc = U("uVisc");
    uOrder = U("uOrder"); uPay = U("uPay");
    return true;
  };
  if (!init()) return null;

  let lost = false;
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault(); lost = true; onState?.(false);
  });
  canvas.addEventListener("webglcontextrestored", () => {
    lost = !init(); onState?.(!lost);
  });

  return {
    render(f: FerroFrame) {
      if (lost) return;
      /* cap DPR at 1.5: the fluid is soft-glossy, retina pixels buy
         nothing and cost fragment time on phones */
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const W = Math.round(f.w * dpr), H = Math.round(f.h * dpr);
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W; canvas.height = H;
      }
      gl!.viewport(0, 0, W, H);
      /* scissor to the body + crown margin: full-screen fragment
         work on empty sky is waste */
      const m = f.R * 1.45 * dpr;
      const sx = Math.max(0, Math.floor(f.cx * dpr - m));
      const sy = Math.max(0, Math.floor(H - (f.cy * dpr + m)));
      gl!.enable(gl!.SCISSOR_TEST);
      gl!.scissor(sx, sy,
        Math.min(W - sx, Math.ceil(m * 2)), Math.min(H - sy, Math.ceil(m * 2)));
      gl!.clearColor(0, 0, 0, 0);
      gl!.clear(gl!.COLOR_BUFFER_BIT);
      gl!.uniform2f(uCen, f.cx * dpr, H - f.cy * dpr);
      gl!.uniform1f(uR, f.R * dpr);
      gl!.uniform1f(uTime, f.time);
      gl!.uniform2f(uMag, f.magX, f.magY);
      gl!.uniform1f(uMagStr, f.magStr);
      gl!.uniform1f(uMagK, f.magK);
      gl!.uniform2f(uStretch, f.stretchX, f.stretchY);
      gl!.uniform2f(uShift, f.shiftX, f.shiftY);
      gl!.uniform1f(uDim, f.dim);
      gl!.uniform1f(uVisc, f.visc);
      gl!.uniform1f(uOrder, f.order);
      gl!.uniform4f(uPay, f.pay[0], f.pay[1], f.pay[2], f.pay[3]);
      gl!.uniform4fv(uPoles, f.poles);
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);
      gl!.disable(gl!.SCISSOR_TEST);
    },
    dispose() {
      gl!.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
