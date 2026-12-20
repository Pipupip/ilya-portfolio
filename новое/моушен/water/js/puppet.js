'use strict';
// ============================================================
//  puppet.js — clay puppet lying on the board (local coords,
//  origin = centre of the head; +y towards the board)
// ============================================================
const HEAD = { x: 760, y: 1010 };
const PUPPET_ROT = -0.2;
const LAND = { x: 0, y: -72 };          // where the drop lands, in puppet-local coords
function toWorld(px, py) {
  const cs = Math.cos(PUPPET_ROT), sn = Math.sin(PUPPET_ROT);
  return [HEAD.x + px * cs - py * sn, HEAD.y + px * sn + py * cs];
}
const _lw = toWorld(LAND.x, LAND.y);
const LAND_W = { x: _lw[0], y: _lw[1] }; // world position of the landing point
const SPOUT = { x: LAND_W.x, y: 742 };

function glowPatch(c, x, y, rx, ry, rgb, a, rot = 0) {
  if (a <= 0) return;
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.6, `rgba(${rgb},${a * 0.45})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, Math.PI * 2); c.fill(); c.restore();
}
function ringPts(cx, cy, rx, ry, n = 30) {
  const out = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
  return out;
}

// ---------- board under the puppet ----------
function drawBoard(c, b) {
  // main slab
  clay(c, boilPts(rrectPts(-270, 306, 930, 112, 26), 201, 1.6), {
    c0: '#9a6438', c1: '#6a4124', c2: '#3c2414', stroke: 'rgba(24,12,6,0.8)', lw: 6, gr: 0.62, gy: 0.15,
  });
  // top light edge
  clayLine(c, [[-700, 258], [-560, 253], [-380, 257], [-200, 252], [-20, 256], [150, 254]], { color: 'rgba(255,216,160,0.30)', lw: 6, alpha: 1 });
  // grain
  c.save(); c.strokeStyle = 'rgba(40,22,10,0.38)'; c.lineWidth = 4; c.lineCap = 'round';
  [[-690, 292, -420, 300, -140, 288], [-330, 330, -60, 322, 120, 334], [-620, 338, -480, 330, -360, 336]].forEach(([a, b2, c2, d, e, f]) => {
    c.beginPath(); c.moveTo(a, b2); c.quadraticCurveTo(c2, d, e, f); c.stroke();
  });
  c.restore();
  // nail heads
  [[-716, 306], [166, 306]].forEach(([x, y]) => {
    clayEllipse(c, x, y, 10, 10, { c0: '#c9a26a', c1: '#7a5a34', c2: '#3a2612', lw: 3 });
  });
}

// ---------- face parts ----------
function drawEye(c, ex, ey, open, lookX, lookY, irisK, tension) {
  clayEllipse(c, ex, ey, 36, 27, { c0: '#fdf6e8', c1: '#eddfc8', c2: '#c8b393', stroke: 'rgba(45,22,12,0.65)', lw: 4 });
  c.save(); ellipsePath(c, ex, ey, 35, 26); c.clip();
  const ix = ex + lookX * 12, iy = ey + lookY * 9;
  c.fillStyle = '#4a2a12'; ellipsePath(c, ix, iy, 16 * irisK, 16 * irisK); c.fill();
  c.fillStyle = '#7c4a20'; ellipsePath(c, ix, iy, 12 * irisK, 12 * irisK); c.fill();
  c.fillStyle = '#150b06'; ellipsePath(c, ix, iy, 7 * irisK, 7 * irisK); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.92)'; ellipsePath(c, ix - 5, iy - 5, 3.6, 3.6); c.fill();
  // upper eyelid (clay skin) slides down when closing
  const lidY = ey - 28 + 56 * (1 - open);
  const g = c.createLinearGradient(0, ey - 30, 0, lidY + 8);
  g.addColorStop(0, '#c98c60'); g.addColorStop(1, '#e9b98f');
  c.fillStyle = g; c.fillRect(ex - 44, ey - 40, 88, Math.max(0, lidY - (ey - 40)));
  if (lidY > ey - 26) {
    c.strokeStyle = 'rgba(38,20,10,0.85)'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(ex - 34, lidY + 2); c.quadraticCurveTo(ex, lidY + 7, ex + 34, lidY + 2); c.stroke();
  }
  c.restore();
  // lower lid + bags
  c.save(); c.strokeStyle = 'rgba(80,40,22,0.45)'; c.lineWidth = 3.2; c.lineCap = 'round';
  c.beginPath(); c.moveTo(ex - 32, ey + 20); c.quadraticCurveTo(ex, ey + 32, ex + 32, ey + 20); c.stroke();
  if (tension > 0.3) {
    c.strokeStyle = `rgba(80,40,22,${0.4 * tension})`; c.lineWidth = 3;
    c.beginPath(); c.moveTo(ex - 36, ey + 35); c.quadraticCurveTo(ex, ey + 49 + tension * 4, ex + 36, ey + 35); c.stroke();
  }
  c.restore();
}
function drawBrow(c, side, tension) {
  const ox = side * 100, oy = -34 + 6 * tension, ix = side * 30, iy = -44 - 9 * tension;
  c.save(); c.lineCap = 'round';
  c.strokeStyle = '#2f1c10'; c.lineWidth = 15;
  c.beginPath(); c.moveTo(ox, oy); c.quadraticCurveTo(side * 66, -54 - 4 * tension, ix, iy); c.stroke();
  c.strokeStyle = 'rgba(255,214,170,0.16)'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(ox - side * 4, oy - 7); c.quadraticCurveTo(side * 66, -61 - 4 * tension, ix - side * 3, iy - 6); c.stroke();
  if (tension > 0.2) {
    c.strokeStyle = `rgba(90,45,25,${0.42 * tension})`; c.lineWidth = 3;
    c.beginPath(); c.moveTo(side * 13, -58); c.lineTo(side * 9, -44); c.stroke();
  }
  c.restore();
}
function drawMouthRelaxed(c, alpha, tension) {
  const dy = 4 * tension;
  clay(c, [[-44, 130 + dy], [-30, 120 + dy], [-14, 124], [0, 118 + dy], [14, 124], [30, 120 + dy], [44, 130 + dy], [22, 133 + dy], [0, 131], [-22, 133 + dy]], {
    c0: '#b0624a', c1: '#8e4a37', c2: '#692f24', lw: 3.2, alpha, gr: 0.7,
  });
  clay(c, [[-36, 133 + dy], [0, 136 + dy], [36, 133 + dy], [27, 143 + dy], [0, 148 + dy], [-27, 143 + dy]], {
    c0: '#c97a5e', c1: '#a05640', c2: '#74362a', lw: 3.2, alpha, gr: 0.7,
  });
  c.save(); c.globalAlpha *= alpha; c.strokeStyle = 'rgba(45,18,12,0.7)'; c.lineWidth = 3.4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-38, 131 + dy); c.quadraticCurveTo(0, 134 + dy, 38, 131 + dy); c.stroke();
  c.strokeStyle = 'rgba(255,220,190,0.28)'; c.lineWidth = 3.5;
  c.beginPath(); c.moveTo(-14, 140 + dy); c.quadraticCurveTo(0, 143 + dy, 14, 140 + dy); c.stroke();
  c.restore();
}
function drawMouthGritted(c, alpha, tension) {
  c.save(); c.globalAlpha *= alpha;
  // corners pulled down by strain
  const sag = 3 + 3 * tension;
  // lip ring
  clay(c, boilPts(rrectPts(0, 132 + sag, 96, 36, 15), 311, 1.2), { c0: '#b5674e', c1: '#8c4734', c2: '#632b21', lw: 3.6, gr: 0.8 });
  // dark mouth cavity
  c.save(); c.beginPath(); c.roundRect(-38, 119 + sag, 76, 26, 9); c.fillStyle = '#28120c'; c.fill(); c.clip();
  // teeth
  const tg = c.createLinearGradient(0, 120 + sag, 0, 140 + sag); tg.addColorStop(0, '#f3e9d2'); tg.addColorStop(1, '#cbb995');
  c.fillStyle = tg; c.beginPath(); c.roundRect(-35, 121 + sag, 70, 16, 4); c.fill();
  c.strokeStyle = 'rgba(70,45,25,0.6)'; c.lineWidth = 2.4;
  for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 17, 121 + sag); c.lineTo(i * 17 + 1, 138 + sag); c.stroke(); }
  c.restore();
  // drawn lips outline
  c.strokeStyle = 'rgba(50,20,12,0.7)'; c.lineWidth = 3.6; c.beginPath(); c.roundRect(-40, 117 + sag, 80, 30, 11); c.stroke();
  // strain wrinkles at the corners
  c.strokeStyle = 'rgba(80,40,22,0.55)'; c.lineWidth = 3.4; c.lineCap = 'round';
  [[-1, 50], [1, 50]].forEach(([s]) => {
    c.beginPath(); c.moveTo(s * 52, 127 + sag); c.quadraticCurveTo(s * 62, 130 + sag, s * 68, 136 + sag); c.stroke();
    c.beginPath(); c.moveTo(s * 56, 108 + sag); c.quadraticCurveTo(s * 62, 112 + sag, s * 64, 118 + sag); c.stroke();
  });
  // chin crease
  c.strokeStyle = 'rgba(90,45,25,0.45)'; c.lineWidth = 3.5;
  c.beginPath(); c.moveTo(-30, 160 + sag); c.quadraticCurveTo(0, 170 + sag, 30, 160 + sag); c.stroke();
  c.restore();
}

// ---------- the hand (v3): clay fingers that curl and tremble ----------
// st = {tension, flinch, t}
function drawHand(c, st) {
  const { tension = 0, flinch = 0, t = 0 } = st;
  // cuff of the tunic sleeve
  clayLine(c, [[-306, 232], [-314, 290]], { color: '#4c523d', lw: 12 });
  clayLine(c, [[-309, 238], [-316, 286]], { color: 'rgba(205,210,165,0.28)', lw: 4 });
  // back of the hand (palm down on the board)
  clay(c, boilPts([[-326, 238], [-352, 228], [-380, 230], [-396, 244], [-398, 264], [-388, 282], [-364, 292], [-342, 290], [-324, 278]], 63, 1.1), {
    c0: '#f6cda4', c1: '#d99b6c', c2: '#a2633f', lw: 4.2, gr: 0.84,
  });
  // tendon shading on the back of the hand
  c.save(); c.strokeStyle = 'rgba(110,55,28,0.42)'; c.lineWidth = 3.2; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-344, 246); c.quadraticCurveTo(-364, 248, -382, 246); c.stroke();
  c.beginPath(); c.moveTo(-344, 268); c.quadraticCurveTo(-364, 270, -384, 272); c.stroke();
  c.restore();

  // four clay fingers lying on the board; they curl and tremble as tension/flinch rise
  const curl = clamp(0.34 * tension + 0.62 * flinch + 0.10 * tension * Math.sin(t * 3.1));
  const fingers = [
    { by: 239, ang: -0.30, len: 42, w: 17, ph: 0.0 },
    { by: 252, ang: -0.10, len: 50, w: 18.5, ph: 1.4 },
    { by: 266, ang: 0.08, len: 51, w: 18, ph: 2.7 },
    { by: 280, ang: 0.26, len: 40, w: 15.5, ph: 4.1 },
  ];
  fingers.forEach((f, i) => {
    const bx = -388, byy = f.by + boil(70 + i, 0.7)[1];
    const tremor = Math.sin(t * 36 + f.ph) * (0.7 + 2.4 * tension + 5.5 * flinch);
    const a1 = f.ang * (1 - 0.45 * curl) + 0.045 * tremor;
    const l1 = f.len * 0.56, l2 = f.len * 0.46;
    const kx = bx - Math.cos(a1) * l1, ky = byy + Math.sin(a1) * l1 + 0.55 * tremor;
    // second phalanx bends towards the board (+y) as the hand grips
    const a2 = a1 + curl * (0.55 + 0.22 * i) + 0.02 * tremor;
    const tx = kx - Math.cos(a2) * l2 * (1 - 0.18 * curl), ty = ky + Math.sin(a2) * l2 + 1.3 * curl + 0.6 * tremor * (1 - curl);
    const mid = [(bx + kx) / 2, (byy + ky) / 2];
    const tip = [(kx + tx) / 2, (ky + ty) / 2];
    // soft shadow under the finger
    c.save(); c.globalAlpha = 0.26; c.strokeStyle = '#1a0d06'; c.lineWidth = f.w + 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(bx, byy + 5); c.quadraticCurveTo(mid[0], mid[1] + 6, kx, ky + 6); c.quadraticCurveTo(tip[0], tip[1] + 5, tx, ty + 5); c.stroke(); c.restore();
    // finger clay tube: dark outline, skin, top highlight
    const path = [[bx, byy], mid, [kx, ky], tip, [tx, ty]];
    clayLine(c, path, { color: 'rgba(40,20,10,0.78)', lw: f.w + 6.5 });
    clayLine(c, path, { color: '#dca074', lw: f.w });
    clayLine(c, path.map(([px, py]) => [px, py - f.w * 0.24]), { color: 'rgba(255,226,190,0.42)', lw: f.w * 0.34 });
    // knuckle
    clayEllipse(c, kx, ky, f.w * 0.58, f.w * 0.52, { c0: '#f0bd92', c1: '#cf8d60', c2: '#9c5c38', lw: 2.6, outline: false });
    // nail
    clayEllipse(c, tx, ty - f.w * 0.12, f.w * 0.36, f.w * 0.26, { c0: '#f8dcc0', c1: '#e2b48f', c2: '#b47e58', lw: 1.6, stroke: 'rgba(90,45,24,0.55)', rot: a2 });
    // knuckle strain creases
    if (curl > 0.22) {
      c.save(); c.globalAlpha = clamp((curl - 0.2) * 1.6); c.strokeStyle = 'rgba(105,52,26,0.6)'; c.lineWidth = 2.4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(kx - 3, ky - f.w * 0.42); c.lineTo(kx + 3, ky - f.w * 0.46); c.stroke();
      c.beginPath(); c.moveTo(kx - 3, ky + f.w * 0.42); c.lineTo(kx + 3, ky + f.w * 0.46); c.stroke();
      c.restore();
    }
  });
  // thumb tucked along the board edge
  clayLine(c, [[-338, 284], [-356, 298], [-372, 300]], { color: 'rgba(40,20,10,0.72)', lw: 24 });
  clayLine(c, [[-338, 284], [-356, 296], [-372, 298]], { color: '#e2a77b', lw: 18 });
  clayLine(c, [[-342, 280], [-358, 291], [-370, 292]], { color: 'rgba(255,226,190,0.34)', lw: 6 });
  // wet sheen on the skin + red flush on a flinch
  glowPatch(c, -362, 252, 30, 22, '255,238,214', 0.20 + 0.14 * tension);
  if (flinch > 0.05) glowPatch(c, -362, 260, 44, 34, '255,120,80', 0.18 * flinch);
}

// ---------- the whole puppet ----------
// st = {tension, eyeOpen, lookX, lookY, hits:[age,...], wet, trickle, flinch, t}
function drawPuppet(c, st) {
  const { tension, eyeOpen, lookX, lookY, hits, wet, trickle, flinch = 0, t = 0 } = st;

  // shadow of the head on the board
  c.save(); c.globalAlpha = 0.32; c.fillStyle = '#140a05';
  ellipsePath(c, 12, 186, 158, 30); c.fill(); c.restore();

  // ---- legs (trousers) + boots ----
  const leg = (pts, seed) => {
    const p = boilPts(pts, seed, 1.2);
    clayLine(c, p, { color: '#2a160c', lw: 88 });
    clayLine(c, p, { color: '#6a5038', lw: 76 });
    clayLine(c, p.map(([x, y]) => [x - 2, y - 14]), { color: 'rgba(190,150,105,0.30)', lw: 24 });
  };
  leg([[-326, 200], [-470, 196], [-620, 196]], 41);
  leg([[-326, 286], [-480, 294], [-636, 300]], 42);
  // patches & seams on legs
  c.save(); c.strokeStyle = 'rgba(35,18,8,0.5)'; c.lineWidth = 3.5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-470, 166); c.quadraticCurveTo(-474, 196, -468, 226); c.stroke();
  c.beginPath(); c.moveTo(-500, 262); c.quadraticCurveTo(-504, 294, -498, 322); c.stroke();
  clay(c, rrectPts(-540, 188, 44, 36, 6), { c0: '#8a6a4a', c1: '#6a4f36', c2: '#4d3826', lw: 3, stroke: 'rgba(35,18,8,0.55)' });
  c.restore();
  // boots
  clayEllipse(c, -676, 190, 64, 42, { c0: '#7c5330', c1: '#4d3019', c2: '#2c1a0c', rot: -0.08, lw: 5 });
  clayEllipse(c, -692, 300, 64, 42, { c0: '#7c5330', c1: '#4d3019', c2: '#2c1a0c', rot: 0.06, lw: 5 });
  c.save(); c.strokeStyle = 'rgba(20,10,5,0.6)'; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-708, 170); c.quadraticCurveTo(-680, 160, -652, 174); c.stroke();
  c.beginPath(); c.moveTo(-724, 280); c.quadraticCurveTo(-696, 270, -668, 284); c.stroke();
  c.restore();

  // ---- torso (clay tunic) ----
  clay(c, boilPts([[-22, 128], [-92, 138], [-235, 144], [-338, 156], [-382, 214], [-374, 296], [-300, 330], [-168, 330], [-68, 288], [-22, 214]], 51, 1.4), {
    c0: '#a3a882', c1: '#70765a', c2: '#454a37', lw: 5.5, gr: 0.86,
  });
  // folds + patch
  c.save(); c.strokeStyle = 'rgba(28,30,18,0.42)'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-96, 240); c.quadraticCurveTo(-150, 270, -226, 262); c.stroke();
  c.beginPath(); c.moveTo(-110, 204); c.quadraticCurveTo(-190, 216, -250, 190); c.stroke();
  c.beginPath(); c.moveTo(-250, 300); c.quadraticCurveTo(-300, 312, -344, 282); c.stroke();
  c.strokeStyle = 'rgba(255,240,205,0.16)'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(-100, 158); c.quadraticCurveTo(-200, 162, -300, 166); c.stroke();
  c.restore();
  clay(c, boilPts(rrectPts(-296, 232, 52, 46, 7), 57, 1), { c0: '#9c7a52', c1: '#77593a', c2: '#543c27', lw: 3, stroke: 'rgba(35,18,8,0.55)' });
  c.save(); c.strokeStyle = 'rgba(35,18,8,0.5)'; c.lineWidth = 2.4; c.setLineDash([6, 6]);
  c.strokeRect(-318, 213, 44, 38); c.restore();

  // ---- neck + collar ----
  clayLine(c, [[-6, 146], [-42, 190]], { color: 'rgba(35,18,8,0.55)', lw: 84 });
  clayLine(c, [[-6, 146], [-42, 190]], { color: '#cf9267', lw: 70 });
  clayLine(c, [[-12, 150], [-44, 186]], { color: 'rgba(255,220,180,0.22)', lw: 22 });
  // collar fold
  clay(c, [[-22, 148], [-70, 156], [-104, 190], [-70, 206], [-32, 184]], { c0: '#b3b890', c1: '#7d8366', c2: '#4d5340', lw: 4.5, gr: 0.8 });

  // ---- near arm ----
  const arm = boilPts([[-88, 190], [-190, 258], [-318, 262]], 61, 1.2);
  clayLine(c, arm, { color: 'rgba(30,16,8,0.6)', lw: 68 });
  clayLine(c, arm, { color: '#7c8263', lw: 56 });
  clayLine(c, arm.map(([x, y]) => [x, y - 13]), { color: 'rgba(205,210,165,0.28)', lw: 18 });
  // cuff + articulated clay hand (v3)
  drawHand(c, { tension, flinch, t });

  // ---- rope straps across the torso ----
  rope(c, -172, 112, -132, 366, 34, { twist: 16 });
  rope(c, -322, 104, -280, 362, 34, { twist: 16 });
  // knots
  clayEllipse(c, -152, 118, 26, 20, { c0: '#d2ab74', c1: '#a98557', c2: '#6e5029', lw: 4, rot: 0.3 });
  clayEllipse(c, -302, 110, 26, 20, { c0: '#d2ab74', c1: '#a98557', c2: '#6e5029', lw: 4, rot: -0.3 });

  // ---- ears ----
  const [ex1, ey1] = boil(71, 0.9);
  clayEllipse(c, -152 + ex1, 24 + ey1, 26, 42, { c0: '#e0a97c', c1: '#bd7f55', c2: '#8c5535', lw: 4, rot: -0.1 });
  clayEllipse(c, 154 - ex1, 26 - ey1, 26, 42, { c0: '#e0a97c', c1: '#bd7f55', c2: '#8c5535', lw: 4, rot: 0.1 });
  c.save(); c.strokeStyle = 'rgba(84,42,24,0.5)'; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-156, 12); c.quadraticCurveTo(-142, 26, -154, 42); c.stroke();
  c.beginPath(); c.moveTo(158, 14); c.quadraticCurveTo(144, 28, 156, 44); c.stroke();
  c.restore();

  // ---- head ----
  clay(c, boilPts(ringPts(0, 0, 150, 176, 30), 3, 1.3), {
    c0: '#f8d3ab', c1: '#dda276', c2: '#a86b45', lw: 5.5, stroke: 'rgba(42,20,10,0.68)', gr: 0.9,
  });
  // forehead light patch, cheeks, bruise
  glowPatch(c, -30, -44, 96, 72, '255,226,190', 0.30);
  glowPatch(c, -92, 76, 58, 50, '212,96,66', 0.34);
  glowPatch(c, 92, 78, 58, 50, '212,96,66', 0.34);
  glowPatch(c, -100, 34, 42, 30, '110,62,96', 0.22, -0.3);
  // jaw shading
  c.save(); c.strokeStyle = 'rgba(120,66,36,0.28)'; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-118, 112); c.quadraticCurveTo(-76, 168, 0, 178); c.stroke();
  c.beginPath(); c.moveTo(118, 114); c.quadraticCurveTo(76, 168, 0, 178); c.stroke();
  c.restore();

  // ---- hair ----
  clay(c, boilPts([[-150, -22], [-154, -96], [-128, -146], [-80, -180], [-16, -192], [46, -186], [106, -160], [142, -112], [152, -52], [146, -20], [134, -26],
    [112, -108], [86, -88], [60, -112], [34, -86], [6, -112], [-22, -88], [-50, -114], [-78, -92], [-106, -112], [-132, -84], [-148, -46]], 11, 1.6), {
    c0: '#5c3c28', c1: '#34210f', c2: '#1b1009', lw: 5.5, stroke: 'rgba(16,9,5,0.85)', gr: 0.9,
  });
  // hair sheen
  c.save(); c.strokeStyle = 'rgba(255,214,170,0.22)'; c.lineWidth = 8; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-108, -124); c.quadraticCurveTo(-70, -162, -14, -170); c.stroke();
  c.beginPath(); c.moveTo(-152, -60); c.quadraticCurveTo(-150, -96, -132, -124); c.stroke();
  c.strokeStyle = 'rgba(255,214,170,0.12)'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(64, -152); c.quadraticCurveTo(104, -132, 122, -96); c.stroke();
  c.restore();

  // ---- wet forehead + ripples + splash droplets (landing zone) ----
  const wetK = clamp(wet);
  if (wetK > 0) {
    c.save(); c.globalAlpha = 0.20 + 0.40 * wetK;
    const wg = c.createRadialGradient(LAND.x - 6, LAND.y - 4, 2, LAND.x, LAND.y, 40);
    wg.addColorStop(0, 'rgba(210,240,255,0.75)'); wg.addColorStop(0.6, 'rgba(190,225,250,0.35)'); wg.addColorStop(1, 'rgba(190,225,250,0)');
    c.fillStyle = wg; ellipsePath(c, LAND.x, LAND.y + 2, 44, 22); c.fill(); c.restore();
  }
  for (const age of hits) {
    if (age < 0 || age > 1.1) continue;
    // ripple rings
    for (let r = 0; r < 2; r++) {
      const a = age - r * 0.13; if (a <= 0) continue;
      const k = a / 1.0; if (k > 1) continue;
      const rx = 10 + 52 * k, al = Math.pow(1 - k, 1.5) * 0.8;
      c.save(); c.strokeStyle = `rgba(226,246,255,${al})`; c.lineWidth = 5 * (1 - k * 0.45);
      ellipsePath(c, LAND.x, LAND.y + 4, rx, rx * 0.40); c.stroke(); c.restore();
    }
    // crown droplets
    if (age < 0.5) {
      const k = age / 0.5;
      for (let i = 0; i < 7; i++) {
        const h1 = hash1(i * 3.1 + 5), h2 = hash1(i * 7.7 + 1);
        const ang = -Math.PI / 2 + (h1 - 0.5) * 2.3, v = 95 + h2 * 150;
        const px = LAND.x + Math.cos(ang) * v * age * 0.9;
        const py = LAND.y + Math.sin(ang) * v * age + 560 * age * age;
        const rr = 4.8 * (1 - k) + 1;
        c.save(); c.globalAlpha = (1 - k) * 0.92; c.fillStyle = '#cfeaf8';
        ellipsePath(c, px, py, rr, rr * 1.25); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.85)'; ellipsePath(c, px - rr * 0.3, py - rr * 0.3, rr * 0.34, rr * 0.34); c.fill();
        c.restore();
      }
    }
  }

  // ---- eyebrows ----
  drawBrow(c, -1, tension); drawBrow(c, 1, tension);

  // ---- eyes ----
  drawEye(c, -60, 8, eyeOpen, lookX, lookY, 1 - 0.14 * tension, tension);
  drawEye(c, 60, 8, eyeOpen, lookX, lookY, 1 - 0.14 * tension, tension);

  // ---- nose ----
  clay(c, boilPts([[-13, 22], [-22, 52], [-32, 82], [-22, 100], [0, 106], [22, 100], [32, 82], [22, 52], [13, 22]], 21, 1), {
    c0: '#f6cda4', c1: '#d89b6e', c2: '#ad7048', lw: 4.2, gr: 0.85,
  });
  c.save(); c.fillStyle = 'rgba(52,24,12,0.72)';
  ellipsePath(c, -15, 96, 7.5, 4.6, 0.25); c.fill(); ellipsePath(c, 15, 96, 7.5, 4.6, -0.25); c.fill();
  c.strokeStyle = 'rgba(255,228,196,0.5)'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-8, 58); c.quadraticCurveTo(-14, 78, -6, 90); c.stroke();
  c.restore();

  // ---- mouth ----
  const g = smooth(0.2, 0.42, tension);
  if (g < 1) drawMouthRelaxed(c, 1 - g, tension);
  if (g > 0) drawMouthGritted(c, g, tension);

  // ---- red trickle from the corner of the mouth (late in the film, no gore) ----
  if (trickle > 0.5) {
    const L = trickle;
    c.save(); c.lineCap = 'round';
    c.strokeStyle = 'rgba(40,8,6,0.55)'; c.lineWidth = 12;
    c.beginPath(); c.moveTo(46, 134); c.quadraticCurveTo(62, 150, 62, 136 + L); c.stroke();
    c.strokeStyle = '#7e1a12'; c.lineWidth = 8;
    c.beginPath(); c.moveTo(46, 134); c.quadraticCurveTo(62, 150, 62, 136 + L); c.stroke();
    c.strokeStyle = 'rgba(176,44,32,0.85)'; c.lineWidth = 3.4;
    c.beginPath(); c.moveTo(44, 134); c.quadraticCurveTo(59, 150, 59, 136 + L); c.stroke();
    c.restore();
    clayEllipse(c, 62, 138 + L, 9.5, 11.5, { c0: '#cc4532', c1: '#9a2218', c2: '#5e110c', stroke: 'rgba(40,8,6,0.7)', lw: 3 });
    glowPatch(c, 48, 136, 16, 12, '150,30,22', 0.45);
  }
}
