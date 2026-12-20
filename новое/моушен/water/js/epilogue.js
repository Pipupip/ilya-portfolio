'use strict';
// ============================================================
//  epilogue.js — 40.0–52.0 s
//  The dungeon clock runs down and stops; an ECG trace flattens;
//  captions say what actually killed the prisoner (no gore).
// ============================================================
const EPI_T0 = 40.0, EPI_STOP = 45.0, EPI_END = 52.0;
const EPI_CX = W / 2, EPI_CY = 742, EPI_R = 372;

// heartbeat times that the ECG trace echoes (matches CUES in main.js)
const EPI_BEATS = [37.55, 38.65, 39.6, 40.8, 42.35, 43.95];

// tapered clay hand as a soft polygon
function epiHandShape(c, cx, cy, ang, len, wb, wt, filled) {
  const ca = Math.cos(ang), sa = Math.sin(ang), nx = -sa, ny = ca;
  const pts = [
    [cx + nx * wb, cy + ny * wb],
    [cx + ca * len + nx * wt, cy + sa * len + ny * wt],
    [cx + ca * (len + wt * 1.7), cy + sa * (len + wt * 1.7)],
    [cx + ca * len - nx * wt, cy + sa * len - ny * wt],
    [cx - nx * wb, cy - ny * wb],
  ];
  if (!filled) { c.beginPath(); smoothClosed(c, pts); c.fill(); return; }
  clay(c, pts, { c0: '#4a2b17', c1: '#2e1a0d', c2: '#170c05', lw: 3.5, stroke: 'rgba(18,9,4,0.7)', gr: 1.05, gx: 0.46, gy: 0.3 });
}

function epiClockFace(c, t) {
  const cx = EPI_CX, cy = EPI_CY, r = EPI_R;
  const q = Math.round(TQ(t) * 10);

  // wooden rim
  const rim = c.createRadialGradient(cx - r * 0.34, cy - r * 0.38, r * 0.2, cx, cy, r * 1.15);
  rim.addColorStop(0, '#8a5a34'); rim.addColorStop(0.62, '#5a381f'); rim.addColorStop(1, '#2c1a0d');
  c.save();
  c.beginPath(); c.ellipse(cx, cy + 10, r + 32, r + 32, 0, 0, Math.PI * 2);
  c.fillStyle = rim; c.fill();
  c.strokeStyle = 'rgba(20,10,4,0.85)'; c.lineWidth = 10; c.stroke();

  // clay face
  const fg = c.createRadialGradient(cx - r * 0.30, cy - r * 0.34, r * 0.06, cx, cy, r * 1.04);
  fg.addColorStop(0, '#f8edd4'); fg.addColorStop(0.45, '#ecd7ab'); fg.addColorStop(0.82, '#d3b782'); fg.addColorStop(1, '#a98c5d');
  c.beginPath(); c.ellipse(cx, cy, r, r, 0, 0, Math.PI * 2);
  c.fillStyle = fg; c.fill();
  c.strokeStyle = 'rgba(35,18,8,0.7)'; c.lineWidth = 9; c.stroke();

  // fingerprints / smudges in the clay
  c.save(); c.beginPath(); c.ellipse(cx, cy, r - 8, r - 8, 0, 0, Math.PI * 2); c.clip();
  for (let i = 0; i < 54; i++) {
    const a = hash1(i * 3.17 + 1.7) * Math.PI * 2;
    const rad = Math.sqrt(hash1(i * 7.71 + 0.3)) * r * 0.95;
    const x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
    const rr = 7 + hash1(i * 9.31 + 4.2) * 30;
    c.globalAlpha = 0.028 + 0.04 * hash1(i * 5.53 + 2.1);
    c.fillStyle = hash1(i * 2.29 + 6.4) > 0.52 ? '#fff6dd' : '#6b4a2a';
    c.beginPath(); c.ellipse(x, y, rr, rr * (0.55 + 0.5 * hash1(i * 1.9)), hash1(i * 4.4) * 3, 0, Math.PI * 2); c.fill();
  }
  c.restore();

  // inner shadow at the rim
  const sh = c.createRadialGradient(cx, cy, r * 0.72, cx, cy, r);
  sh.addColorStop(0, 'rgba(70,44,20,0)'); sh.addColorStop(0.82, 'rgba(70,44,20,0.10)'); sh.addColorStop(1, 'rgba(58,34,14,0.42)');
  c.beginPath(); c.ellipse(cx, cy, r, r, 0, 0, Math.PI * 2); c.fillStyle = sh; c.fill();

  // 12 hour markers
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2, big = i % 3 === 0;
    const r0 = r - (big ? 66 : 46), r1 = r - 20;
    const x0 = cx + Math.cos(a) * r0, y0 = cy + Math.sin(a) * r0;
    const x1 = cx + Math.cos(a) * r1, y1 = cy + Math.sin(a) * r1;
    c.strokeStyle = 'rgba(48,28,13,0.84)'; c.lineWidth = big ? 17 : 10; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.strokeStyle = 'rgba(255,246,218,0.30)'; c.lineWidth = big ? 5 : 3;
    c.beginPath(); c.moveTo(x0 - 4, y0 - 4); c.lineTo(x1 - 4, y1 - 4); c.stroke();
  }

  // hands — same angles as the wall clock, with a touch of clay boil
  const hands = clockHands(t);
  const wob = (hash1(3.7 + q * 1.31) - 0.5) * 0.006;
  const aMin = -Math.PI / 2 + 1.1 + hands.min + wob;
  const aHr = -Math.PI / 2 + 0.6 + hands.hr - wob * 0.5;

  c.save(); c.globalAlpha = 0.30; c.fillStyle = '#3a2210';
  epiHandShape(c, cx + 10, cy + 14, aHr, r * 0.50, 26, 12);
  epiHandShape(c, cx + 10, cy + 14, aMin, r * 0.76, 19, 8);
  c.restore();

  epiHandShape(c, cx, cy, aHr, r * 0.50, 24, 11, true);
  epiHandShape(c, cx, cy, aMin, r * 0.76, 17, 7, true);

  // centre pin
  clayEllipse(c, cx, cy, 34, 34, { c0: '#e0b077', c1: '#8a5a30', c2: '#4a2c14', lw: 6 });
  clayEllipse(c, cx - 3, cy - 4, 14, 14, { c0: '#f6d9a6', c1: '#c08a50', c2: '#6b4423', lw: 3 });

  // when the escapement locks: two thin red rings run out from the rim
  const su = t - EPI_STOP;
  if (su > -0.02 && su < 1.8) {
    const k = clamp((su + 0.02) / 1.82);
    c.save();
    c.strokeStyle = `rgba(255,59,46,${0.50 * Math.pow(1 - k, 1.6)})`;
    c.lineWidth = 2 + 8 * (1 - k);
    c.beginPath(); c.ellipse(cx, cy, r + 44 + 170 * easeOut(k), r + 44 + 170 * easeOut(k), 0, 0, Math.PI * 2); c.stroke();
    c.restore();
    if (k > 0.14) {
      const k2 = (k - 0.14) / 0.86;
      c.save();
      c.strokeStyle = `rgba(255,59,46,${0.32 * Math.pow(1 - k2, 1.7)})`;
      c.lineWidth = 1.5 + 5 * (1 - k2);
      c.beginPath(); c.ellipse(cx, cy, r + 44 + 150 * easeOut(k2), r + 44 + 150 * easeOut(k2), 0, 0, Math.PI * 2); c.stroke();
      c.restore();
    }
  }
  c.restore();
}

// ---------- ECG trace: beats with the heart, then flatlines ----------
function ecgPulse(u) {
  const g = (c, s) => Math.exp(-((u - c) * (u - c)) / (2 * s * s));
  return 0.62 * g(0.000, 0.016) - 1.00 * g(0.045, 0.014) + 0.34 * g(0.095, 0.026) + 0.16 * g(0.300, 0.075);
}
function drawEcg(c, t) {
  const y0 = 1258, x0 = 96, x1 = 984, span = 4.2;
  const a = (1 - smooth(45.9, 47.6, t)) * smooth(40.2, 40.9, t);
  if (a <= 0.002) return;
  c.save(); c.globalAlpha *= a;
  c.strokeStyle = 'rgba(255,59,46,0.88)';
  c.shadowColor = 'rgba(255,59,46,0.9)'; c.shadowBlur = 14;
  c.lineWidth = 3; c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath();
  let vEnd = 0;
  for (let x = x0; x <= x1; x += 3) {
    const tt = t - (x1 - x) / (x1 - x0) * span;
    let v = 0;
    for (const T of EPI_BEATS) { const u = tt - T; if (u > -0.4 && u < 0.5) v += ecgPulse(u); }
    const y = y0 - v * 30;
    if (x === x0) c.moveTo(x, y); else c.lineTo(x, y);
    if (x + 3 > x1) vEnd = v;
  }
  c.stroke();
  // leading dot
  c.fillStyle = '#ff7264'; c.shadowBlur = 18;
  c.beginPath(); c.arc(x1, y0 - vEnd * 30, 4.5, 0, Math.PI * 2); c.fill();
  c.restore();
}

// ---------- full epilogue frame ----------
function drawEpilogue(t, frame) {
  const cx = EPI_CX, cy = EPI_CY, r = EPI_R;
  const u = t - EPI_T0;
  const inA = smooth(0.02, 0.55, u);

  oc.clearRect(0, 0, W, H);
  oc.fillStyle = '#070403'; oc.fillRect(0, 0, W, H);

  // warm halo behind the clock + red pulse when it stops
  let g = oc.createRadialGradient(cx, cy, r * 0.25, cx, cy, r * 1.95);
  g.addColorStop(0, `rgba(62,32,13,${0.55 * inA})`);
  g.addColorStop(0.55, `rgba(26,12,5,${0.45 * inA})`);
  g.addColorStop(1, 'rgba(4,2,1,0)');
  oc.fillStyle = g; oc.fillRect(0, 0, W, H);
  const su = t - EPI_STOP;
  if (su > 0 && su < 2.4) {
    const k = su / 2.4;
    g = oc.createRadialGradient(cx, cy, r * 0.55, cx, cy, r * 1.6);
    g.addColorStop(0, `rgba(255,59,46,${0.16 * (1 - k)})`);
    g.addColorStop(0.6, `rgba(255,59,46,${0.08 * (1 - k)})`);
    g.addColorStop(1, 'rgba(255,59,46,0)');
    oc.fillStyle = g; oc.fillRect(0, 0, W, H);
  }

  // slow push-in on the clock, dimmed for the final plate
  const sc = 1.055 - 0.055 * easeOut(smooth(0.0, 1.6, u)) + 0.02 * smooth(40.0, EPI_END, t);
  const dim = 1 - 0.88 * smooth(50.9, 51.6, t);
  oc.save();
  oc.globalAlpha = inA * dim;
  oc.translate(cx, cy); oc.scale(sc, sc); oc.translate(-cx, -cy);
  epiClockFace(oc, t);
  drawEcg(oc, t);
  oc.restore();

  // captions
  caption([{ t: 'Капля', c: WHITE }, { t: 'не', c: WHITE }, { t: 'убивает.', c: RED }], t, 40.8, 2.6, { y: 1620 });
  caption([{ t: 'Убивает', c: RED }, { t: 'истощение,', c: WHITE }, { t: 'холод', c: WHITE }, { t: 'и', c: WHITE },
           { t: 'остановившееся', c: WHITE }, { t: 'сердце.', c: RED }], t, 43.5, 3.2, { y: 1600, size: 62, lineH: 80, maxW: 900 });
  caption([{ t: 'Gota', c: RED }, { t: 'china', c: RED }, { t: '—', c: CREAM }, { t: 'tortura', c: WHITE }, { t: 'de', c: WHITE },
           { t: 'la', c: WHITE }, { t: 'gota', c: WHITE }, { t: 'de', c: WHITE }, { t: 'agua.', c: WHITE }], t, 46.8, 2.2, { y: 1610, size: 58, lineH: 74 });
  caption([{ t: 'Впервые', c: WHITE }, { t: 'описана', c: WHITE }, { t: 'в', c: WHITE }, { t: 'Болонье', c: WHITE },
           { t: 'около', c: CREAM }, { t: '1500', c: WHITE }, { t: 'года.', c: WHITE }], t, 48.9, 2.15, { y: 1610, size: 42, lineH: 58 });

  // final plate over the dimmed clock
  const pa = smooth(51.05, 51.55, t);
  if (pa > 0) {
    text(oc, 'ИСТОРИЧЕСКАЯ РЕКОНСТРУКЦИЯ', W / 2, 900, { size: 30, color: CREAM, weight: 700, alpha: pa, spacing: 7 });
    text(oc, '2D · без графических сцен насилия', W / 2, 948, { size: 22, color: 'rgba(246,239,226,0.42)', weight: 600, alpha: pa, spacing: 2 });
  }

  // vignette + grain
  g = oc.createRadialGradient(W / 2, H * 0.42, H * 0.12, W / 2, H * 0.5, H * 0.74);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.62, 'rgba(8,3,1,0.34)'); g.addColorStop(1, 'rgba(4,1,0,0.9)');
  oc.fillStyle = g; oc.fillRect(0, 0, W, H);
  const rnd = mulberry32(frame * 131 + 7);
  oc.save(); oc.globalAlpha = 0.055;
  for (let i = 0; i < 1500; i++) { oc.fillStyle = rnd() > 0.5 ? '#fff' : '#000'; oc.fillRect(rnd() * W, rnd() * H, 2, 2); }
  oc.restore();

  // progress line
  const pw = W - 180;
  oc.save();
  oc.fillStyle = 'rgba(255,255,255,0.18)'; oc.fillRect(90, 1812, pw, 3);
  oc.fillStyle = RED; oc.shadowColor = RED; oc.shadowBlur = 12;
  oc.fillRect(90, 1812, pw * clamp(t / EPI_END), 3);
  oc.restore();

  // fade in from the cut
  if (u < 0.55) {
    oc.save(); oc.globalAlpha = 1 - inA; oc.fillStyle = '#000'; oc.fillRect(0, 0, W, H); oc.restore();
  }
}
