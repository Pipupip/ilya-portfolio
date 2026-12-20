'use strict';
// ============================================================
//  main.js — timeline, camera, acting, overlay, renderFrame
//  v4: 52 s, 9 shots + epilogue (the clock stops)
// ============================================================
buildWall();

const wc = document.getElementById('world').getContext('2d');
const oc = document.getElementById('ov').getContext('2d');

// landing times of the water drops on the forehead (seconds)
const DROPS = [
  1.5, 2.75, 3.6, 4.35,                                   // shot 1: wide, establishing
  5.3, 6.2, 7.0, 7.85, 8.6,                               // shot 2: puppet + hand
  9.6, 10.35, 11.1, 11.85, 12.55, 13.2,                   // shot 3: eyes / forehead ECU
  14.1, 15.2, 16.4, 17.5,                                 // shot 4: clock CU (off-screen drips, far echo)
  18.4, 19.4, 20.5, 21.6, 22.6,                           // shot 5: hand / fingers CU
  23.45, 25.55, 27.45,                                    // shot 6: pail + puddle
  28.4, 29.1, 29.8, 30.5, 31.15, 31.8, 32.45,             // shot 7: face ECU, strain
  33.3, 34.05, 34.8, 35.5, 36.15,                         // shot 8: pull-back, clock spinning
  36.85, 37.5, 38.15, 38.8,                               // shot 9: final close-up, eyes closing
];

function puppetState(t) {
  const landed = DROPS.filter(T => T <= t).length;
  let flinch = 0;
  for (const T of DROPS) if (t >= T) flinch = Math.max(flinch, Math.exp(-(t - T) * 7.5));
  const tension = clamp(landed / 24 + 0.20 * flinch);
  let eyeOpen = 1 - 0.72 * Math.pow(flinch, 1.3) - 0.22 * smooth(0.4, 1, tension);
  eyeOpen -= 0.8 * smooth(37.85, 38.55, t);                // eyes close at the very end
  eyeOpen = clamp(eyeOpen, 0, 1);
  // look up when a drop is falling towards the forehead
  let lookY = 0.05, lookX = 0.22 * Math.sin(t * 0.6);
  for (const T of DROPS) {
    if (t >= T - 0.5 && t < T) { lookY = -0.75; lookX = 0.05; break; }
  }
  const hits = DROPS.filter(T => t >= T && t - T < 1.15).map(T => t - T);
  const wet = clamp(landed / 6, 0, 1);
  const trickle = clamp((t - 28.35) * 24, 0, 54);
  return { tension, eyeOpen, lookX, lookY, hits, wet, trickle, landed, flinch, t };
}

// ---------- camera: 9 shots over 40 s ----------
const SHOTS = [
  // 1 — wide establishing: dungeon, funnel, puppet on the board
  { t0: 0.0, t1: 4.6, a: { s: 1.0, fx: 545, fy: 965, sx: 540, sy: 960 }, b: { s: 1.09, fx: 562, fy: 978, sx: 540, sy: 955 } },
  // 2 — medium: the puppet and the straining hand
  { t0: 4.6, t1: 9.2, a: { s: 1.42, fx: 690, fy: 975, sx: 540, sy: 900 }, b: { s: 1.58, fx: 706, fy: 968, sx: 540, sy: 890 } },
  // 3 — extreme close-up: eyes and forehead drops
  { t0: 9.2, t1: 13.6, a: { s: 2.2, fx: 752, fy: 905, sx: 540, sy: 792 }, b: { s: 2.5, fx: 753, fy: 900, sx: 540, sy: 772 } },
  // 4 — the wall clock: hands spin as hours become days
  { t0: 13.6, t1: 18.2, a: { s: 2.15, fx: 246, fy: 430, sx: 540, sy: 820 }, b: { s: 2.6, fx: 238, fy: 420, sx: 540, sy: 800 } },
  // 5 — close-up: the clay hand / fingers curling on the board
  { t0: 18.2, t1: 23.0, a: { s: 2.75, fx: 436, fy: 1372, sx: 540, sy: 880 }, b: { s: 3.15, fx: 428, fy: 1366, sx: 540, sy: 850 } },
  // 6 — floor level: clay pail and puddle catching the drips
  { t0: 23.0, t1: 28.2, a: { s: 1.82, fx: 596, fy: 1742, sx: 540, sy: 830 }, b: { s: 2.05, fx: 600, fy: 1728, sx: 540, sy: 800 } },
  // 7 — back to the face: heavier breathing, first red trickle
  { t0: 28.2, t1: 33.0, a: { s: 2.32, fx: 756, fy: 920, sx: 540, sy: 800 }, b: { s: 2.72, fx: 750, fy: 912, sx: 540, sy: 790 } },
  // 8 — slow pull-out: the whole dungeon, clock still spinning
  { t0: 33.0, t1: 36.6, a: { s: 1.55, fx: 720, fy: 1000, sx: 540, sy: 900 }, b: { s: 1.02, fx: 540, fy: 962, sx: 540, sy: 958 } },
  // 9 — final close-up: eyes closing, fade to black
  { t0: 36.6, t1: 40.0, a: { s: 2.05, fx: 760, fy: 930, sx: 540, sy: 800 }, b: { s: 2.45, fx: 752, fy: 922, sx: 540, sy: 790 } },
];
function cameraAt(t) {
  let sh = SHOTS[SHOTS.length - 1];
  for (const s of SHOTS) if (t >= s.t0 && t < s.t1) { sh = s; break; }
  const k = easeInOut(clamp((t - sh.t0) / (sh.t1 - sh.t0)));
  // handheld wobble, stronger in close-up
  const wob = 1 + 1.6 * clamp((sh.a.s - 1.2) / 1.2);
  const dx = (Math.sin(t * 0.9 + 1.1) * 5 + Math.sin(t * 2.3) * 2.4) * wob;
  const dy = (Math.cos(t * 0.7 + 0.3) * 4 + Math.sin(t * 1.9 + 2) * 2.0) * wob;
  return {
    s: lerp(sh.a.s, sh.b.s, k),
    fx: lerp(sh.a.fx, sh.b.fx, k), fy: lerp(sh.a.fy, sh.b.fy, k),
    sx: lerp(sh.a.sx, sh.b.sx, k) + dx, sy: lerp(sh.a.sy, sh.b.sy, k) + dy,
  };
}

// ---------- overlay: captions, grade, grain, progress ----------
function caption(parts, t, t0, dur, opt = {}) {
  const { y = 1640, maxW = 880, size = 76, lineH = 92, rise = 26 } = opt;
  const local = t - t0; if (local < 0 || local > dur) return;
  const inA = smooth(0, 0.22, local), outA = 1 - smooth(dur - 0.28, dur, local), a = inA * outA; if (a <= 0) return;
  oc.save(); oc.font = `900 ${size}px ${FONT}`; oc.textBaseline = 'middle'; oc.textAlign = 'left';
  const spaceW = oc.measureText(' ').width;
  const lines = []; let line = [], wsum = 0;
  for (const p of parts) for (const word of p.t.split(' ')) {
    const ww = oc.measureText(word).width;
    if (wsum + ww > maxW && line.length) { lines.push(line); line = []; wsum = 0; }
    line.push({ word, w: ww, c: p.c || WHITE }); wsum += ww + spaceW;
  }
  if (line.length) lines.push(line);
  const totalH = lines.length * lineH, y0 = y - totalH / 2 + lineH / 2; let idx = 0;
  lines.forEach((ln, li) => {
    const lw = ln.reduce((s, w) => s + w.w, 0) + spaceW * (ln.length - 1);
    let x = W / 2 - lw / 2; const yy = y0 + li * lineH + (1 - inA) * rise;
    ln.forEach(item => {
      const wa = clamp((local - 0.08 - idx * 0.05) / 0.16);
      oc.globalAlpha = a * wa; oc.fillStyle = item.c;
      oc.shadowColor = item.c === RED ? 'rgba(255,50,36,0.8)' : 'rgba(0,0,0,0.95)';
      oc.shadowBlur = item.c === RED ? 18 : 12;
      oc.fillText(item.word, x, yy); x += item.w + spaceW; idx++;
    });
  });
  oc.restore();
}
function drawOverlay(t, frame) {
  oc.clearRect(0, 0, W, H);
  // warm grade
  oc.save(); oc.globalCompositeOperation = 'soft-light'; oc.fillStyle = 'rgba(255,140,60,0.22)'; oc.fillRect(0, 0, W, H); oc.restore();
  oc.save(); oc.globalCompositeOperation = 'multiply'; oc.fillStyle = 'rgba(255,214,170,0.10)'; oc.fillRect(0, 0, W, H); oc.restore();
  // vignette
  let g = oc.createRadialGradient(W / 2, H * 0.46, H * 0.14, W / 2, H * 0.5, H * 0.72);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.6, 'rgba(10,4,2,0.30)'); g.addColorStop(1, 'rgba(6,2,1,0.88)');
  oc.fillStyle = g; oc.fillRect(0, 0, W, H);
  // caption strip shadow for readability
  g = oc.createLinearGradient(0, 1420, 0, 1800);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.55, 'rgba(0,0,0,0.42)'); g.addColorStop(1, 'rgba(0,0,0,0.5)');
  oc.fillStyle = g; oc.fillRect(0, 1420, W, 400);

  // grain
  const rnd = mulberry32(frame * 131 + 7);
  oc.save(); oc.globalAlpha = 0.06;
  for (let i = 0; i < 1500; i++) { oc.fillStyle = rnd() > 0.5 ? '#fff' : '#000'; oc.fillRect(rnd() * W, rnd() * H, 2, 2); }
  oc.restore();

  // disclaimer
  if (t < 3.4) {
    const a = smooth(0.1, 0.6, t) * (1 - smooth(2.75, 3.4, t));
    text(oc, 'ИСТОРИЧЕСКАЯ РЕКОНСТРУКЦИЯ', W / 2, 186, { size: 28, color: CREAM, weight: 700, alpha: a, spacing: 6 });
    text(oc, '2D · без графических сцен насилия', W / 2, 230, { size: 22, color: 'rgba(246,239,226,0.42)', weight: 600, alpha: a, spacing: 2 });
  }

  // captions (9 shots)
  caption([{ t: 'Тебя', c: RED }, { t: 'приводят', c: WHITE }, { t: 'в', c: WHITE }, { t: 'подземелье.', c: WHITE }], t, 0.75, 3.6);
  caption([{ t: 'Допрос', c: WHITE }, { t: 'водой:', c: RED }, { t: 'капля', c: WHITE }, { t: 'за', c: WHITE }, { t: 'каплей.', c: WHITE }], t, 4.9, 4.0);
  caption([{ t: 'Счёт', c: WHITE }, { t: 'идёт', c: WHITE }, { t: 'на', c: WHITE }, { t: 'капли.', c: RED }], t, 9.5, 3.7);
  caption([{ t: 'Часы.', c: WHITE }, { t: 'Иногда', c: WHITE }, { t: '—', c: WHITE }, { t: 'сутки.', c: RED }], t, 13.9, 3.9);
  caption([{ t: 'Пальцы', c: WHITE }, { t: 'сжимаются', c: WHITE }, { t: 'сами.', c: RED }], t, 18.5, 4.1);
  caption([{ t: 'Вода', c: WHITE }, { t: 'камень', c: WHITE }, { t: 'точит.', c: WHITE }, { t: 'И', c: WHITE }, { t: 'человека.', c: RED }], t, 23.35, 4.5);
  caption([{ t: 'Это', c: WHITE }, { t: 'не', c: WHITE }, { t: 'выдумка.', c: RED }], t, 28.5, 3.9);
  caption([{ t: 'Это', c: WHITE }, { t: 'протокол.', c: RED }], t, 33.3, 3.0);
  caption([{ t: 'Сутки.', c: WHITE }, { t: 'Двое.', c: WHITE }, { t: 'Трое.', c: RED }], t, 37.05, 2.6);

  // progress line
  const pw = W - 180;
  oc.save();
  oc.fillStyle = 'rgba(255,255,255,0.18)'; oc.fillRect(90, 1812, pw, 3);
  oc.fillStyle = RED; oc.shadowColor = RED; oc.shadowBlur = 12;
  oc.fillRect(90, 1812, pw * clamp(t / DURATION), 3);
  oc.restore();

  // dip to black at cuts + end
  let fade = 1;
  for (const s of SHOTS) {
    if (s.t0 > 0 && t >= s.t0 && t < s.t0 + 0.14) fade = Math.min(fade, (t - s.t0) / 0.14);
    if (s.t1 < DURATION && t > s.t1 - 0.10 && t < s.t1) fade = Math.min(fade, (s.t1 - t) / 0.10);
  }
  if (t < 0.35) fade = Math.min(fade, t / 0.35);
  if (t > DURATION - 0.8) fade = Math.min(fade, (DURATION - t) / 0.8);
  if (fade < 1) { oc.save(); oc.globalAlpha = clamp(1 - fade); oc.fillStyle = '#000'; oc.fillRect(0, 0, W, H); oc.restore(); }
}

// ---------- frame renderer ----------
window.DURATION = DURATION;
window.CUES = (() => {
  const c = [
    { t: 0.08, type: 'whoosh' }, { t: 0.4, type: 'creak' },
    { t: 4.6, type: 'whoosh' },
    { t: 9.2, type: 'whoosh' },
    { t: 13.6, type: 'whoosh' },
    { t: 18.2, type: 'whoosh' }, { t: 18.28, type: 'creak' },
    { t: 23.0, type: 'whoosh' }, { t: 23.05, type: 'creak' },
    { t: 28.2, type: 'whoosh' }, { t: 28.35, type: 'trickle', dur: 11.3 },
    { t: 33.0, type: 'whoosh' }, { t: 33.05, type: 'creak' },
    { t: 36.6, type: 'whoosh' },
    // epilogue: one last transition, the clock winding down, the heart slowing
    { t: 40.0, type: 'whoosh' }, { t: 40.08, type: 'clockStop', dur: 5.0 },
    // heartbeats: quick while the hand strains, slow at the end
    { t: 20.9, type: 'heartbeat' }, { t: 21.45, type: 'heartbeat' },
    { t: 30.6, type: 'heartbeat' }, { t: 31.45, type: 'heartbeat' },
    { t: 37.55, type: 'heartbeat' }, { t: 38.65, type: 'heartbeat' }, { t: 39.6, type: 'heartbeat' },
    { t: 40.8, type: 'heartbeat' }, { t: 42.35, type: 'heartbeat' }, { t: 43.95, type: 'heartbeat' },
  ];
  for (const T of DROPS) c.push({ t: T, type: 'drip', far: (T > 13.6 && T < 18.2) || (T > 23.0 && T < 28.2) });
  for (const T of BOARD_DRIPS) c.push({ t: T, type: 'dripWood' });
  for (const T of PAIL_DROPS) c.push({ t: T, type: 'dripPail' });
  for (const T of PUDDLE_DROPS) c.push({ t: T, type: 'dripPuddle' });
  return c;
})();

window.renderFrame = function (t) {
  curT = t;
  const frame = Math.round(t * FPS);

  if (t >= EPI_T0) { drawEpilogue(t, frame); return; }

  const cam = cameraAt(t);

  // ---- world layer ----
  wc.save();
  wc.fillStyle = '#0a0604'; wc.fillRect(0, 0, W, H);
  wc.translate(cam.sx, cam.sy); wc.scale(cam.s, cam.s); wc.translate(-cam.fx, -cam.fy);
  wc.drawImage(WALL, 0, 0);
  drawScene(wc, t, DROPS);
  wc.restore();

  // ---- overlay layer ----
  drawOverlay(t, frame);
};
window.renderFrame(0);
