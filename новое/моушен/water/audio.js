'use strict';
// ============================================================
//  audio.js — v3 synth (40 s): water drops, wood/rope, breath,
//  torch crackle, dungeon bed, trickle, splashes, heartbeats
// ============================================================
const fs = require('fs');
const path = require('path');

const SR = 44100;
const cues = JSON.parse(fs.readFileSync(path.join(__dirname, 'cues.json'), 'utf8'));
const DUR = 52.0;
const N = Math.ceil(DUR * SR);
const L = new Float32Array(N), R = new Float32Array(N);
const ONLY = process.env.ONLY || '', SOLO = process.env.SOLO || '';   // debug: ONLY=bed|cues, SOLO=<cue type>

function rand(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function biquad(type, f0, Q) {
  const w0 = (2 * Math.PI * f0) / SR, cs = Math.cos(w0), sn = Math.sin(w0), al = sn / (2 * Q);
  let b0, b1, b2, a0, a1, a2;
  if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
  else if (type === 'lp') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = (1 - cs) / 2; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
  else { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = (1 + cs) / 2; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
  return {
    b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0, x1: 0, x2: 0, y1: 0, y2: 0,
    run(x) { const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2; this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; },
  };
}
// state-variable filter with time-varying cutoff (Chamberlin)
function svf() {
  let low = 0, band = 0;
  return (x, f, q) => {
    low += f * band;
    const high = x - low - q * band;
    band += f * high;
    return band;
  };
}
const clampPan = (p) => Math.max(-1, Math.min(1, p));
const sstep = (a, b, v) => { const x = Math.max(0, Math.min(1, (v - a) / (b - a))); return x * x * (3 - 2 * x); };

function addAt(start, fn, gain = 1, pan = 0) {
  pan = clampPan(pan);
  const s0 = Math.max(0, Math.floor(start * SR));
  const gl = gain * (pan <= 0 ? 1 : 1 - pan * 0.55), gr = gain * (pan >= 0 ? 1 : 1 + pan * 0.55);
  for (let i = s0; i < N; i++) {
    const tt = (i - s0) / SR;
    const v = fn(tt);
    if (v === 0) { if (tt < 0.001) continue; break; }
    L[i] += v * gl; R[i] += v * gr;
  }
}

// ---------- air swish at cuts ----------
function whoosh(t, dur = 0.74, gain = 0.44, pan = 0, up = true) {
  const rnd = rand(Math.floor(t * 1000) + 7);
  const bpA = svf(), bpB = svf();
  const f0 = up ? 190 : 1500, f1 = up ? 2700 : 150;
  addAt(t, (tt) => {
    if (tt > dur) return 0;
    const k = tt / dur;
    const sw = Math.pow(Math.sin(Math.PI * Math.pow(k, 0.75)), 2);
    const env = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(k, 0.7))), 1.5);
    const fc = f0 + (f1 - f0) * sw;
    const f = 2 * Math.sin(Math.PI * Math.min(6200, fc) / SR);
    const n = rnd() * 2 - 1;
    const hi = bpA(n, f, 0.55) * 1.5;
    const lo = bpB(n, f * 0.42, 0.7) * 2.2;
    const air = n * 0.10 * sw;
    return (hi + lo + air) * (env + 0.0008 * (1 - k));
  }, gain, pan);
}

// ---------- rope / wood creak ----------
function creak(t, dur = 0.85, gain = 0.4, pan = 0, low = 1) {
  const rnd = rand(Math.floor(t * 1000) + 19);
  let ph = 0;
  const bp = biquad('bp', 520 * low, 3.2), bp2 = biquad('bp', 1250 * low, 4.0);
  addAt(t, (tt) => {
    if (tt > dur) return 0;
    const k = tt / dur;
    const env = Math.pow(Math.sin(Math.PI * Math.pow(k, 0.85)), 1.25);
    const f = (72 + 44 * Math.sin(k * Math.PI * 1.4) + 12 * Math.sin(tt * 31)) * low;
    ph += (2 * Math.PI * f) / SR;
    const saw = 2 * ((ph / (2 * Math.PI)) % 1) - 1;
    const wob = 1 + 0.25 * Math.sin(tt * 70) * Math.sin(k * Math.PI);
    const body = bp.run(saw * wob) * 2.6 + bp2.run(saw * wob) * 1.1;
    const grit = (rnd() * 2 - 1) * 0.035;
    return (body + grit) * env;
  }, gain, pan);
}

// ---------- single drop "plink" (upward-sweeping bubble resonance) ----------
function dropHit(t0, g, pan, o) {
  pan = clampPan(pan);
  const rnd = rand(Math.floor(t0 * 1000) + 11);
  const bp = biquad('bp', 2600 * o.bright, 1.3);
  addAt(t0, (tt) => {
    if (tt > 0.9) return 0;
    const rise = Math.min(1, tt * 13);
    const f = (600 + 980 * rise) * o.pitch;
    const env = Math.exp(-tt * o.decay);
    const plink = Math.sin(2 * Math.PI * f * tt + 0.55 * Math.sin(Math.PI * f * tt)) * env * 0.8;
    const f2 = (290 + 250 * Math.min(1, tt * 15)) * o.pitch;
    const body = Math.sin(2 * Math.PI * f2 * tt) * Math.exp(-tt * 24) * 0.55;
    const att = Math.min(1, tt * 1400);
    const spl = (rnd() * 2 - 1) * Math.exp(-tt * 130) * o.noise + bp.run(rnd() * 2 - 1) * Math.exp(-tt * 46) * 0.3 * o.noise;
    return (plink + body) * att + spl;
  }, g, pan);
}

// forehead / skin drop: bright plink + two room echoes
function drip(t, gain, pan, far, idx) {
  const rnd = rand(Math.floor(t * 1000) + 5);
  const p = (0.86 + 0.28 * rnd()) * (far ? 0.82 : 1);
  if (!far) {
    dropHit(t, gain, pan, { pitch: p, decay: 15, bright: 0.9 + 0.25 * rnd(), noise: 0.55 });
    dropHit(t + 0.112 + 0.03 * rnd(), gain * 0.34, pan * -0.6 + 0.12, { pitch: p * 0.84, decay: 19, bright: 0.72, noise: 0.4 });
    dropHit(t + 0.248, gain * 0.14, pan * 0.5, { pitch: p * 0.72, decay: 23, bright: 0.6, noise: 0.3 });
  } else {
    // clock shot: off-screen drops, darker and with long dungeon echoes
    dropHit(t, gain * 0.74, pan * 0.7, { pitch: p * 0.9, decay: 19, bright: 0.62, noise: 0.36 });
    dropHit(t + 0.15, gain * 0.46, pan * -0.7, { pitch: p * 0.78, decay: 20, bright: 0.5, noise: 0.26 });
    dropHit(t + 0.33, gain * 0.28, pan * 0.85, { pitch: p * 0.68, decay: 22, bright: 0.42, noise: 0.2 });
    dropHit(t + 0.54, gain * 0.14, pan * -0.4, { pitch: p * 0.6, decay: 24, bright: 0.36, noise: 0.15 });
  }
}

// drop landing on the wet board (hand shot): sharp plink + wooden "tok"
function dripWood(t, gain, pan) {
  const rnd = rand(Math.floor(t * 1000) + 23);
  const p = 0.92 + 0.2 * rnd();
  dropHit(t, gain * 0.62, pan, { pitch: 1.75 * p, decay: 34, bright: 1.35, noise: 0.7 });
  addAt(t, (tt) => {
    if (tt > 0.3) return 0;
    const att = Math.min(1, tt * 1800);
    const tok = Math.sin(2 * Math.PI * 410 * p * tt) * Math.exp(-tt * 42) * 0.5 + Math.sin(2 * Math.PI * 835 * p * tt) * Math.exp(-tt * 60) * 0.28;
    return tok * att;
  }, gain, pan);
  dropHit(t + 0.11, gain * 0.22, pan * 0.5, { pitch: 1.3 * p, decay: 26, bright: 0.8, noise: 0.3 });
}

// short airy "falling drop" swish ending at the moment of impact
function fallSwish(tEnd, g, pan, hi = 1500, lo = 560) {
  const dur = 0.26, rnd = rand(Math.floor(tEnd * 1000) + 43);
  const bp = svf();
  addAt(tEnd - dur, (u) => {
    if (u > dur) return 0;
    const k = u / dur;
    const env = Math.pow(Math.max(0, Math.sin(Math.PI * k)), 1.4);
    const fc = hi + (lo - hi) * k;
    const f = 2 * Math.sin(Math.PI * fc / SR);
    const n = rnd() * 2 - 1;
    return (bp(n, f, 0.5) * 2.2 + Math.sin(2 * Math.PI * fc * 0.5 * u) * 0.05) * (env + 0.001);
  }, g, pan);
}

// drop into the clay pail: hollow pail resonance + splash + splash-back echoes
function dripPail(t, gain, pan) {
  const rnd = rand(Math.floor(t * 1000) + 29);
  const p = 0.9 + 0.2 * rnd();
  fallSwish(t, 0.15 * gain, pan * 0.5, 1500, 600);
  addAt(t, (tt) => {
    if (tt > 1.1) return 0;
    const att = Math.min(1, tt * 250);
    const ring = Math.sin(2 * Math.PI * 178 * p * tt) * Math.exp(-tt * 11) * 0.34 +
      Math.sin(2 * Math.PI * 263 * p * tt + 0.3) * Math.exp(-tt * 14) * 0.22 +
      Math.sin(2 * Math.PI * 418 * p * tt + 0.9) * Math.exp(-tt * 19) * 0.12;
    const sn = (rnd() * 2 - 1) * Math.exp(-tt * 24) * 0.24;
    return (ring + sn) * att;
  }, gain, pan);
  dropHit(t, gain * 0.75, pan, { pitch: 1.1 * p, decay: 10, bright: 1.0, noise: 0.8 });
  dropHit(t + 0.135, gain * 0.3, pan * -0.6, { pitch: 0.92 * p, decay: 16, bright: 0.8, noise: 0.35 });
  dropHit(t + 0.30, gain * 0.12, pan * 0.4, { pitch: 0.8 * p, decay: 20, bright: 0.65, noise: 0.25 });
}

// drop into the shallow floor puddle: low "blup" + slap + soft echoes
function dripPuddle(t, gain, pan) {
  const rnd = rand(Math.floor(t * 1000) + 31);
  const p = 0.9 + 0.22 * rnd();
  fallSwish(t, 0.11 * gain, pan * 0.5, 1150, 470);
  addAt(t, (tt) => {
    if (tt > 0.9) return 0;
    const env = Math.exp(-tt * 16);
    const f = (175 - 55 * Math.min(1, tt * 9)) * p;
    const blup = Math.sin(2 * Math.PI * f * tt) * env * 0.62;
    const slap = (rnd() * 2 - 1) * Math.exp(-tt * 55) * 0.36;
    return (blup + slap) * Math.min(1, tt * 900);
  }, gain, pan);
  dropHit(t, gain * 0.55, pan, { pitch: 0.62 * p, decay: 11, bright: 0.7, noise: 0.8 });
  dropHit(t + 0.14, gain * 0.26, pan * 0.6, { pitch: 0.55 * p, decay: 15, bright: 0.55, noise: 0.4 });
  dropHit(t + 0.31, gain * 0.1, pan * -0.4, { pitch: 0.48 * p, decay: 19, bright: 0.45, noise: 0.25 });
}

// ---------- continuous trickle (water running off the board) ----------
function trickle(t, dur, gain, pan) {
  const rnd = rand(Math.floor(t * 1000) + 37);
  // stream hiss with gurgling AM
  const bp1 = biquad('bp', 1900, 0.8), bp2 = biquad('bp', 3400, 1.2);
  addAt(t, (tt) => {
    if (tt > dur) return 0;
    const k = tt / dur;
    const fadeIn = Math.min(1, tt / 1.4), fadeOut = Math.min(1, (dur - tt) / 1.2);
    const lvl = 0.55 + 0.45 * Math.pow(Math.sin(Math.PI * Math.min(1, k * 1.05)), 0.6);
    const n = rnd() * 2 - 1;
    const gurgle = 0.6 + 0.4 * Math.sin(2 * Math.PI * 3.1 * tt + 0.8 * Math.sin(tt * 1.7));
    const hiss = (bp1.run(n) * 1.8 + bp2.run(n) * 1.0) * 0.35 * gurgle;
    return hiss * fadeIn * fadeOut * lvl;
  }, gain * 0.55, pan);
  // individual bubbles
  let tt = 0.05;
  while (tt < dur) {
    const r = rnd();
    tt += 0.028 + r * 0.075;
    if (tt > dur - 0.1) break;
    const f = 520 + 1450 * Math.pow(rnd(), 1.6);
    const d = 0.035 + 0.07 * rnd();
    const a = 0.25 + 0.75 * rnd();
    const p = clampPan(pan + (rnd() - 0.5) * 0.7);
    const k = tt / dur, lvl = 0.6 + 0.4 * Math.sin(Math.PI * Math.min(1, k * 1.05));
    addAt(t + tt, (u) => {
      if (u > d * 3) return 0;
      const e = Math.exp(-u * (4.2 / d));
      const fq = f * (1 + 0.5 * Math.min(1, u / d));
      return Math.sin(2 * Math.PI * fq * u) * e * Math.min(1, u * 2000);
    }, gain * 0.34 * a * lvl, p);
  }
}

// ---------- heartbeat ----------
function heartbeat(t, gain = 0.62) {
  addAt(t, (tt) => {
    if (tt > 0.75) return 0;
    const th = (t0, f0, d, a) => {
      const u = tt - t0; if (u < 0) return 0;
      return Math.sin(2 * Math.PI * (f0 - 14 * Math.min(1, u * 6)) * u) * Math.exp(-u * d) * a * Math.min(1, u * 160);
    };
    return th(0, 60, 14, 1) + th(0.14, 48, 18, 0.72);
  }, gain);
}

// ---------- clock tick / the clock winding down and stopping ----------
function clockTick(t, gain = 0.5, pan = 0) {
  const rnd = rand(Math.floor(t * 1000) + 67);
  addAt(t, (u) => {
    if (u > 0.14) return 0;
    const att = Math.min(1, u * 9000);
    const click = (rnd() * 2 - 1) * Math.exp(-u * 300) * 0.55;
    const ring = Math.sin(2 * Math.PI * 2260 * u) * Math.exp(-u * 80) * 0.32
               + Math.sin(2 * Math.PI * 3170 * u) * Math.exp(-u * 110) * 0.16;
    return (click + ring) * att;
  }, gain, pan);
}
function clockStop(t0, dur, gain = 0.5) {
  const rnd = rand(Math.floor(t0 * 1000) + 53);
  const N = 15, ds = [];
  for (let k = 1; k <= N; k++) ds.push(0.16 + 0.62 * Math.pow(k / N, 2.1));
  const total = ds.reduce((a, b) => a + b, 0);
  let acc = 0;
  for (let k = 1; k <= N; k++) {
    acc += ds[k - 1];
    clockTick(t0 + acc * dur / total, gain * (0.5 + 0.5 * (1 - k / N)), (k % 2 ? -0.18 : 0.18));
  }
  // the escapement locks: low thud + metallic knock
  const ts = t0 + dur;
  addAt(ts, (u) => {
    if (u > 1.5) return 0;
    const thud = Math.sin(2 * Math.PI * (54 - 10 * Math.min(1, u * 5)) * u) * Math.exp(-u * 5.5) * 0.9;
    const knock = Math.sin(2 * Math.PI * 148 * u) * Math.exp(-u * 24) * 0.32;
    const grit = (rnd() * 2 - 1) * Math.exp(-u * 90) * 0.22;
    return (thud + knock + grit) * Math.min(1, u * 500);
  }, 0.9, 0);
}

// ---------- torch crackle (sparse pops over the whole piece) ----------
function torches() {
  const rnd = rand(4242);
  for (const [pan, seedOff] of [[-0.55, 0], [0.5, 0.37]]) {
    let tt = 0.3 + seedOff + rnd() * 2;
    while (tt < Math.min(DUR - 0.5, 41.0)) {
      const g = 0.25 + 0.75 * rnd();
      const d = 0.008 + 0.035 * rnd() * rnd();
      const f = 900 + 2600 * rnd();
      const a = 0.5 + 0.5 * rnd();
      const start = tt, pan2 = pan + (rnd() - 0.5) * 0.25;
      const bp = biquad('bp', f, 1.6);
      const r2 = rand(Math.floor(start * 1000) + 77);
      addAt(start, (u) => {
        if (u > d * 3.2) return 0;
        const e = Math.exp(-u * (3.4 / d));
        return (bp.run(r2() * 2 - 1) * 3.0 + (r2() * 2 - 1) * 0.35) * e * (0.03 + Math.min(1, u * 900));
      }, 0.16 * g * a, pan2);
      // occasional ember pop (lower, louder tick)
      if (rnd() < 0.16) {
        const s2 = tt + 0.01 + rnd() * 0.05;
        const r3 = rand(Math.floor(s2 * 1000) + 78);
        addAt(s2, (u) => {
          if (u > 0.09) return 0;
          return ((r3() * 2 - 1) * Math.exp(-u * 190) * 1.3 + Math.sin(2 * Math.PI * 240 * u) * Math.exp(-u * 70) * 0.8) * (0.05 + Math.min(1, u * 3000));
        }, 0.15 * g, pan2);
      }
      tt += 0.05 + Math.pow(rnd(), 2.2) * 0.5;
    }
  }
}

// ---------- continuous bed: dungeon hum, dark pad, air, torch sizzle, breathing ----------
if (ONLY !== 'cues' && ONLY !== 'torch') (function bed() {
  const rndL = rand(9001), rndR = rand(9002);
  let lpL = 0, lpR = 0, aL = 0, aR = 0, sL = 0, sR = 0;
  const bpAirL = biquad('bp', 400, 0.55), bpAirR = biquad('bp', 420, 0.55);
  const bpInL = biquad('bp', 820, 1.1), bpInR = biquad('bp', 860, 1.1);
  const bpExL = biquad('bp', 500, 1.1), bpExR = biquad('bp', 530, 1.1);
  const bpSizL = biquad('bp', 3100, 0.9), bpSizR = biquad('bp', 3500, 0.9);
  const DBG = process.env.BEDDBG === '1', g0 = 0.105;
  let eH = 0, eP = 0, eA = 0, eS = 0, eB = 0;
  let bPh = 0.0; // breathing cycle phase
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const fade = Math.min(1, t / 1.4) * Math.min(1, (DUR - t) / 1.4);
    const epi = sstep(41.0, 45.5, t);
    // tension curve: rises through the piece, peaks at the strain + final shots
    const ten = (0.45 + 0.35 * Math.min(1, t / 16) + 0.25 * Math.exp(-Math.pow((t - 31.5) / 4.5, 2)) + 0.15 * Math.exp(-Math.pow((t - 38.5) / 4.0, 2))) * (1 - epi);
    const hum = Math.sin(2 * Math.PI * 41 * t) * 0.5 + Math.sin(2 * Math.PI * 61.5 * t + 0.7) * 0.25 + Math.sin(2 * Math.PI * 82 * t + 1.9 + 0.5 * Math.sin(2 * Math.PI * 0.09 * t)) * 0.14;
    // slow dark pad (detuned saws through a moving low-pass)
    const f1 = 55 * (1 + 0.003 * Math.sin(t * 0.4)), f2 = 82.4, f3 = 110.3;
    const s = (2 * ((t * f1) % 1) - 1) * 0.5 + (2 * ((t * f2) % 1) - 1) * 0.3 + (2 * ((t * f3) % 1) - 1) * 0.12;
    const cut = 0.05 + 0.05 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 0.05 * t + 0.4)) + 0.07 * Math.exp(-Math.pow((t - 31.0) / 2.4, 2)) + 0.05 * Math.exp(-Math.pow((t - 38.0) / 2.0, 2));
    lpL += (s - lpL) * cut; lpR += (s - lpR) * cut;
    // air
    const nl = rndL() * 2 - 1, nr = rndR() * 2 - 1;
    aL += (nl - aL) * 0.06; aR += (nr - aR) * 0.06;
    const airL = bpAirL.run(aL), airR = bpAirR.run(aR);
    // torch sizzle: high band noise with slow random swell
    sL += (Math.abs(nl) - sL) * 0.0035; sR += (Math.abs(nr) - sR) * 0.0035;
    const sizL = bpSizL.run(nl) * (0.25 + 3.2 * sL), sizR = bpSizR.run(nr) * (0.25 + 3.2 * sR);
    // breathing: inhale (0..0.40) / exhale (0.48..0.96), rate quickens with tension
    bPh += (1 / (3.35 - 1.2 * Math.min(1, t / 38))) / SR;
    if (bPh >= 1) bPh -= 1;
    let bEnv = 0, biL = 0, biR = 0;
    if (bPh < 0.40) {
      bEnv = Math.pow(Math.sin(Math.PI * bPh / 0.40), 1.2);
      biL = bpInL.run(nl); biR = bpInR.run(nr);
    } else if (bPh > 0.48 && bPh < 0.96) {
      bEnv = Math.pow(Math.sin(Math.PI * (bPh - 0.48) / 0.48), 1.5);
      biL = bpExL.run(nl); biR = bpExR.run(nr);
    } else {
      bpInL.run(0); bpInR.run(0); bpExL.run(0); bpExR.run(0);
    }
    const brG = 2.6 * (0.65 + 0.55 * ten) * (1 - sstep(40.0, 42.2, t));
    const g = 0.105 * fade;
    const drv = 0.78 + 0.30 * ten;
    const epiMix = 1 - epi;
    const cH = hum * (0.40 * drv + 0.14 * epi), cP = lpL * 0.52 * drv * epiMix, cA = airL * 1.7 * (1 - 0.70 * epi), cS = sizL * 0.26 * epiMix, cB = biL * bEnv * brG;
    if (DBG) { eH += cH * cH; eP += cP * cP; eA += cA * cA; eS += cS * cS; eB += cB * cB; }
    L[i] += (cH + cP + cA + cS + cB) * g;
    R[i] += (hum * (0.40 * drv + 0.14 * epi) + lpR * 0.52 * drv * epiMix + airR * 1.7 * (1 - 0.70 * epi) + sizR * 0.26 * epiMix + biR * bEnv * brG) * g;
  }
  if (DBG) console.log('bed parts raw rms dB: hum', (10 * Math.log10(eH / N * g0 * g0)).toFixed(1), 'pad', (10 * Math.log10(eP / N * g0 * g0)).toFixed(1), 'air', (10 * Math.log10(eA / N * g0 * g0)).toFixed(1), 'siz', (10 * Math.log10(eS / N * g0 * g0)).toFixed(1), 'breath', (10 * Math.log10(eB / N * g0 * g0)).toFixed(1));
})();
if (ONLY !== 'cues' && ONLY !== 'bed') torches();

// ---------- cue events ----------
let skinI = 0, woodI = 0, pailI = 0, puddleI = 0, hbI = 0;
const HB_GAIN = [0.5, 0.54, 0.62, 0.66, 0.52, 0.56, 0.6, 0.46, 0.4, 0.34];
if (ONLY !== 'bed' && ONLY !== 'torch') for (const c of cues) {
  if (SOLO && c.type !== SOLO) continue;
  const r = rand(Math.floor(c.t * 1000) + 3)();
  const pan = (r * 2 - 1) * 0.38;
  switch (c.type) {
    case 'whoosh': whoosh(c.t, 0.74, 0.21, pan * 0.5, true); break;
    case 'creak': creak(c.t, 0.85, 0.30, pan * 0.6, c.t > 28 ? 0.9 : 1); break;
    case 'drip': {
      // later forehead drops sound slightly heavier / closer
      const g = 0.38 + 0.16 * Math.min(1, skinI / 30) + r * 0.08;
      drip(c.t, g, pan, !!c.far, skinI); skinI++; break;
    }
    case 'dripWood': dripWood(c.t, 0.42, pan * 0.8); woodI++; break;
    case 'dripPail': dripPail(c.t, 0.62, pan * 0.7); pailI++; break;
    case 'dripPuddle': dripPuddle(c.t, 0.66, pan * 0.9); puddleI++; break;
    case 'trickle': trickle(c.t, c.dur || 10, 1.2, 0.18); break;
    case 'heartbeat': heartbeat(c.t, HB_GAIN[Math.min(hbI, HB_GAIN.length - 1)]); hbI++; break;
    case 'clockStop': clockStop(c.t, c.dur || 5.0, 0.5); break;
  }
}

// ---------- master ----------
let peak = 0;
for (let i = 0; i < N; i++) {
  L[i] = Math.tanh(L[i] * 1.3); R[i] = Math.tanh(R[i] * 1.3);
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
const norm = 0.94 / (peak || 1);
const edge = Math.floor(0.03 * SR);
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVE', 8);
buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  const f = Math.min(1, i / edge, (N - 1 - i) / edge);
  buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L[i] * norm * f * 32767))), 44 + i * 4);
  buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(R[i] * norm * f * 32767))), 46 + i * 4);
}
fs.writeFileSync(path.join(__dirname, 'audio.wav'), buf);
console.log('audio.wav ok — cues:', cues.length, 'skin:', skinI, 'wood:', woodI, 'pail:', pailI, 'puddle:', puddleI, 'hb:', hbI, 'peak:', peak.toFixed(3));
