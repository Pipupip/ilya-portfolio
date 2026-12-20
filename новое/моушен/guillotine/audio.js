const fs = require('fs');
const path = require('path');

const SR = 44100;
const cues = JSON.parse(fs.readFileSync(path.join(__dirname, 'cues.json'), 'utf8'));
const DUR = 40.0;
const N = Math.ceil(DUR * SR);
const L = new Float32Array(N);
const R = new Float32Array(N);
const cl01 = (v) => Math.max(0, Math.min(1, v));
const sm = (a, b, v) => { const k = cl01((v - a) / (b - a)); return k * k * (3 - 2 * k); };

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
    run(x) {
      const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
      this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y;
    },
  };
}
function addAt(start, fn, gain = 1, pan = 0) {
  const s0 = Math.max(0, Math.floor(start * SR));
  const gl = gain * (pan <= 0 ? 1 : 1 - pan * 0.55);
  const gr = gain * (pan >= 0 ? 1 : 1 + pan * 0.55);
  for (let i = s0; i < N; i++) {
    const tt = (i - s0) / SR;
    const v = fn(tt);
    if (v === 0) { if (tt < 0.001) continue; break; }
    L[i] += v * gl; R[i] += v * gr;
  }
}

// airy band-passed noise sweep
function whoosh(t, dur = 0.75, gain = 0.5, pan = 0, fLo = 240, fHi = 2800) {
  const rnd = rand(Math.floor(t * 1000) + 7);
  addAt(t, (tt) => {
    if (tt > dur) return 0;
    const k = tt / dur;
    const env = Math.pow(Math.sin(Math.PI * Math.pow(k, 0.72)), 1.7);
    const b = biquad('bp', fLo + (fHi - fLo) * Math.pow(Math.sin(Math.PI * k), 2), 1.0);
    return b.run(rnd() * 2 - 1) * 2.6 * env;
  }, gain, pan);
}
// blade sliding down the guides: metallic scrape
function scrape(t, dur = 0.42, gain = 0.42, pan = 0) {
  const rnd = rand(Math.floor(t * 1000) + 53);
  let lp = 0;
  addAt(t, (tt) => {
    if (tt > dur) return 0;
    const k = tt / dur;
    const env = Math.min(1, tt * 60) * Math.min(1, (dur - tt) * 22);
    const n = rnd() * 2 - 1;
    lp += (n - lp) * 0.25;
    const ring = Math.sin(2 * Math.PI * (1350 - 520 * k) * tt) * 0.35 + Math.sin(2 * Math.PI * (2310 - 800 * k) * tt + 1) * 0.2;
    const grit = biquad('bp', 1900 - 900 * k, 2.4).run(n) * 1.4;
    return (ring + grit + lp * 0.3) * env;
  }, gain, pan);
}
function tick(t, gain = 0.3, pan = 0) {
  const rnd = rand(Math.floor(t * 1000) + 3);
  addAt(t, (tt) => {
    if (tt > 0.07) return 0;
    const env = Math.exp(-tt * 110);
    return (Math.sin(2 * Math.PI * 2600 * tt) * 0.7 + Math.sin(2 * Math.PI * 1300 * tt) * 0.3 + (rnd() * 2 - 1) * 0.25) * env;
  }, gain, pan);
}
function impact(t, gain = 0.8) {
  const rnd = rand(Math.floor(t * 1000) + 31);
  let lp = 0;
  addAt(t, (tt) => {
    if (tt > 1.2) return 0;
    const env = Math.exp(-tt * 5.2);
    const n = rnd() * 2 - 1; lp += (n - lp) * 0.08;
    return Math.sin(2 * Math.PI * (58 - 18 * Math.min(1, tt * 2.5)) * tt) * env * 0.95 + lp * Math.exp(-tt * 16) * 3.2;
  }, gain);
}
function boom(t, gain = 0.9) {
  const rnd = rand(Math.floor(t * 1000) + 71);
  let lp = 0, lp2 = 0;
  addAt(t, (tt) => {
    if (tt > 2.2) return 0;
    const env = Math.exp(-tt * 2.1);
    const f = 34 + 26 * Math.exp(-tt * 5);
    const n = rnd() * 2 - 1; lp += (n - lp) * 0.02; lp2 += (lp - lp2) * 0.06;
    const sub = Math.tanh(Math.sin(2 * Math.PI * f * tt) * 1.8) * env;
    return sub * 0.9 + lp2 * Math.exp(-tt * 3.2) * 7;
  }, gain);
}
function riser(t, dur = 1.25, gain = 0.42, pan = 0) {
  const rnd = rand(Math.floor(t * 1000) + 77);
  let ph = 0;
  addAt(t, (tt) => {
    if (tt > dur) return 0;
    const k = tt / dur;
    const env = Math.pow(k, 2.4);
    const f = 180 + 1450 * Math.pow(k, 2.2);
    ph += (2 * Math.PI * f) / SR;
    const trem = 0.6 + 0.4 * Math.sin(2 * Math.PI * (7 + 22 * k) * tt);
    const n = rnd() * 2 - 1;
    const air = biquad('bp', 500 + 4200 * k * k, 1.1).run(n) * 1.6;
    return (Math.sin(ph) * 0.35 + air) * env * trem;
  }, gain, pan);
}
function chime(t, f = 880, gain = 0.4, pan = 0) {
  const parts = [[1, 1, 2.4], [2.005, 0.55, 3.4], [3.0, 0.3, 5.2], [4.08, 0.2, 7.5], [5.42, 0.12, 9.5]];
  addAt(t, (tt) => {
    if (tt > 2.6) return 0;
    let v = 0;
    for (const [m, a, d] of parts) v += Math.sin(2 * Math.PI * f * m * tt) * a * Math.exp(-tt * d);
    return v * Math.min(1, tt * 400);
  }, gain, pan);
}
// double thump
function heartbeat(t, gain = 0.95) {
  addAt(t, (tt) => {
    if (tt > 0.7) return 0;
    const th = (t0, f0, d, a) => {
      const u = tt - t0; if (u < 0) return 0;
      return Math.sin(2 * Math.PI * (f0 - 14 * Math.min(1, u * 6)) * u) * Math.exp(-u * d) * a * Math.min(1, u * 180);
    };
    return th(0, 62, 15, 1) + th(0.135, 50, 19, 0.72);
  }, gain);
}

// military snare roll hit
function drum(t, gain = 0.4, pan = 0) {
  const rnd = rand(Math.floor(t * 1000) + 19);
  const n1 = biquad('bp', 1750, 0.9), n2 = biquad('bp', 430, 1.3);
  addAt(t, (tt) => {
    if (tt > 0.3) return 0;
    const n = rnd() * 2 - 1;
    const atk = 0.002 + Math.min(1, tt * 1200);
    const skin = Math.sin(2 * Math.PI * (168 + 55 * Math.exp(-tt * 45)) * tt) * Math.exp(-tt * 26) * 0.85;
    const rattle = Math.sin(2 * Math.PI * 72 * tt) * Math.exp(-tt * 20) * 0.4;
    const snap = n1.run(n) * Math.exp(-tt * 38) * 0.95 + n2.run(n) * Math.exp(-tt * 22) * 0.7;
    return (skin + rattle + snap) * atk * 0.8;
  }, gain, pan);
}
// far crowd murmur / swell
function crowd(t, dur = 3, gain = 0.3, pan = 0) {
  const rnd = rand(Math.floor(t * 1000) + 41);
  const b1 = biquad('bp', 360, 0.7), b2 = biquad('bp', 820, 1.0), b3 = biquad('bp', 1600, 1.3);
  let a1 = 0, a2 = 0, a3 = 0;
  addAt(t, (tt) => {
    if (tt > dur) return 0;
    const env = 0.001 + sm(0, Math.min(0.7, dur * 0.3), tt) * (1 - sm(dur * 0.55, dur, tt));
    const n = rnd() * 2 - 1;
    a1 += (n - a1) * 0.10; a2 += (n - a2) * 0.28; a3 += (n - a3) * 0.5;
    const wob = 0.6 + 0.22 * Math.sin(2 * Math.PI * 0.7 * tt + 1.1) + 0.18 * Math.sin(2 * Math.PI * 2.1 * tt + 0.3) + 0.12 * Math.sin(2 * Math.PI * 3.7 * tt);
    const v = Math.sin(2 * Math.PI * (112 + 7 * Math.sin(2 * Math.PI * 0.6 * tt)) * tt) * 0.5 +
      Math.sin(2 * Math.PI * (171 + 10 * Math.sin(2 * Math.PI * 0.85 * tt + 2)) * tt) * 0.32 +
      Math.sin(2 * Math.PI * (247 + 14 * Math.sin(2 * Math.PI * 1.1 * tt + 1)) * tt) * 0.18;
    return (b1.run(a1) * 2.2 + b2.run(a2) * 1.0 + b3.run(a3) * 0.45 + v * 0.2) * env * wob;
  }, gain, pan);
}
// wooden / rope creak (stick-slip squeal)
function creak(t, dur = 0.8, gain = 0.36, pan = 0) {
  const rnd = rand(Math.floor(t * 1000) + 83);
  const bp = biquad('bp', 760, 3.2), bp2 = biquad('bp', 190, 2.0);
  let ph = 0;
  addAt(t, (tt) => {
    if (tt > dur) return 0;
    const k = tt / dur;
    const f = 150 + 120 * k + 24 * Math.sin(2 * Math.PI * 5.3 * tt);
    ph += 2 * Math.PI * f / SR;
    const pulse = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * (9 + 6 * k) * tt - 0.6), 2);
    const env = 0.001 + Math.pow(Math.sin(Math.PI * k), 0.7) * Math.min(1, tt * 40);
    const saw = ((ph / (2 * Math.PI)) % 1) * 2 - 1;
    const raw = saw * 0.55 + Math.sin(2 * ph + 0.7) * 0.3 + Math.sin(3.02 * ph) * 0.12;
    const grain = bp.run(raw) * 1.5 + bp2.run(raw + saw * 0.6) * 0.7 + (rnd() * 2 - 1) * 0.05;
    return grain * env * pulse * 0.7;
  }, gain, pan);
}

// ---------- continuous bed: dark cinematic drone ----------
(function drone() {
  const T0 = 0.2;
  const rnd = rand(4242);
  let lpL = 0, lpR = 0, lpL2 = 0, lpR2 = 0, airL = 0, airR = 0;
  const nL = biquad('lp', 320, 0.7), nR = biquad('lp', 320, 0.7);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    if (t < T0) continue;
    const tt = t - T0;
    const fade = Math.min(1, tt / 1.4) * Math.min(1, (DUR - t) / 1.6);
    // slow swell: quiet during explanation, swells before the hit, drops after
    const swell = 0.45 + 0.55 * Math.exp(-Math.pow((t - 24.3) / 2.7, 2)) + 0.32 * Math.exp(-Math.pow((t - 31.0) / 1.5, 2));
    const lfoF = 55 * (1 + 0.004 * Math.sin(2 * Math.PI * 0.07 * t));
    let core =
      Math.sin(2 * Math.PI * 36.7 * t) * 0.55 +
      Math.sin(2 * Math.PI * 73.4 * t + 0.4) * 0.28 +
      Math.sin(2 * Math.PI * 110.2 * t + 0.9 + 0.6 * Math.sin(2 * Math.PI * 0.11 * t)) * 0.13;
    // bowed-metal fifth, gently detuned, filtered
    const saw = (ph) => 2 * (((t * ph) % 1)) - 1;
    const sL = saw(73.5) * 0.5 + saw(110.3) * 0.3 + saw(147.2) * 0.16;
    const sR = saw(73.7) * 0.5 + saw(110.1) * 0.3 + saw(146.8) * 0.16;
    const cut = 180 + 260 * Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * 0.05 * t), 2) + 380 * Math.exp(-Math.pow((t - 24.3) / 1.5, 2)) + 240 * Math.exp(-Math.pow((t - 31.0) / 1.0, 2));
    const c = Math.min(0.9, (2 * Math.PI * cut) / SR);
    lpL += (sL - lpL) * c; lpL2 += (lpL - lpL2) * c;
    lpR += (sR - lpR) * c; lpR2 += (lpR - lpR2) * c;
    // airy noise
    airL += ((rnd() * 2 - 1) - airL) * 0.04; airR += ((rnd() * 2 - 1) - airR) * 0.04;
    const aL = nL.run(airL) * 1.4, aR = nR.run(airR) * 1.4;
    const g = 0.24 * fade * swell;
    L[i] += (core * 0.5 + lpL2 * 0.5 + aL * 0.5) * g;
    R[i] += (core * 0.5 + lpR2 * 0.5 + aR * 0.5) * g;
  }
})();

// ---------- cue events ----------
let hbCount = 0, drumCount = 0;
for (const c of cues) {
  const pan = (rand(Math.floor(c.t * 1000) + 9)() * 2 - 1) * 0.35;
  switch (c.type) {
    case 'whoosh': whoosh(c.t, 0.78, 0.5, pan); break;
    case 'scrape': scrape(c.t, 0.44, 0.46, pan * 0.5); break;
    case 'tick': tick(c.t, 0.3, pan); break;
    case 'impact': impact(c.t, 0.85); break;
    case 'boom': boom(c.t, 0.95); break;
    case 'riser': riser(c.t, c.dur || 1.25, 0.4, pan * 0.4); break;
    case 'chime': chime(c.t, 880, 0.36, 0.15); chime(c.t + 0.09, 1318.5, 0.2, -0.15); break;
    case 'heartbeat': heartbeat(c.t, 0.9); hbCount++; break;
    case 'drum': { const dg = 0.26 + 0.024 * drumCount; drum(c.t, dg * (drumCount % 4 === 0 ? 1.22 : 0.85), (drumCount % 2 ? 0.16 : -0.16)); drumCount++; break; }
    case 'crowd': crowd(c.t, c.dur || 3.0, 0.82, pan * 0.6); break;
    case 'creak': creak(c.t, 0.85, 0.34, pan); break;
  }
}

// ---------- master ----------
let peak = 0;
for (let i = 0; i < N; i++) {
  L[i] = Math.tanh(L[i] * 1.25); R[i] = Math.tanh(R[i] * 1.25);
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
const norm = 0.93 / (peak || 1);
// tiny fade at both ends of file
const edge = Math.floor(0.02 * SR);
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
console.log('audio.wav written, cues', cues.length, 'peak', peak.toFixed(3));
