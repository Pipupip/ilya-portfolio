'use strict';
// ============================================================
//  scene.js — static dungeon wall, torches, clock, trestles,
//  hanging funnel, drops, dust
// ============================================================
const WALL_H = H + 640;
const WALL = document.createElement('canvas'); WALL.width = W; WALL.height = WALL_H;
const BX = 745;                 // funnel axis
const BEAM_Y = 262;
const TORCH_L = { x: 150, y: 640 };
const TORCH_R = { x: 968, y: 438 };
const CLOCK = { x: 222, y: 356, r: 86 };

function buildWall() {
  const c = WALL.getContext('2d');
  const rnd = mulberry32(7777);
  c.fillStyle = '#24140b'; c.fillRect(0, 0, W, WALL_H);
  // ---------- bricks ----------
  const pal = ['#7a4a2a', '#84512f', '#6e4126', '#8b5836', '#74462a', '#63381f', '#8f5d38', '#5d3620'];
  const bh = 86, bw = 196;
  for (let row = 0; row < 22; row++) {
    const y = row * bh - 10;
    const off = (row % 2) * (bw / 2) - 60 + (rnd() - 0.5) * 14;
    for (let x = off - bw; x < W + bw; x += bw) {
      const jx = (rnd() - 0.5) * 8, jy = (rnd() - 0.5) * 6;
      const bx = x + jx + 4, by = y + jy + 4, w = bw - 9, h = bh - 9;
      const col = pal[Math.floor(rnd() * pal.length)];
      c.save();
      c.beginPath(); c.roundRect(bx, by, w, h, 9);
      c.fillStyle = col; c.fill();
      c.clip();
      // light from above
      const g = c.createLinearGradient(0, by, 0, by + h);
      g.addColorStop(0, 'rgba(255,208,150,0.20)'); g.addColorStop(0.25, 'rgba(255,200,140,0.04)');
      g.addColorStop(0.7, 'rgba(0,0,0,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.36)');
      c.fillStyle = g; c.fillRect(bx, by, w, h);
      // clay dents
      for (let k = 0; k < 4; k++) {
        const dx = bx + rnd() * w, dy = by + rnd() * h, r = 8 + rnd() * 26;
        const dg = c.createRadialGradient(dx, dy, 0, dx, dy, r);
        const dark = rnd() > 0.45;
        dg.addColorStop(0, dark ? 'rgba(30,14,6,0.22)' : 'rgba(255,220,170,0.13)'); dg.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = dg; c.beginPath(); c.arc(dx, dy, r, 0, Math.PI * 2); c.fill();
      }
      // occasional crack / moss
      if (rnd() < 0.22) {
        c.strokeStyle = 'rgba(24,12,6,0.5)'; c.lineWidth = 2.2; c.beginPath();
        let px = bx + rnd() * w, py = by; c.moveTo(px, py);
        for (let k = 0; k < 5; k++) { px += (rnd() - 0.5) * 26; py += h / 5; c.lineTo(px, py); }
        c.stroke();
      }
      if (rnd() < 0.16) { c.fillStyle = 'rgba(96,104,52,0.20)'; c.beginPath(); c.ellipse(bx + rnd() * w, by + h, 40, 16, 0, 0, Math.PI * 2); c.fill(); }
      c.restore();
      // crisp mortar edge
      c.strokeStyle = 'rgba(18,9,4,0.55)'; c.lineWidth = 3; c.beginPath(); c.roundRect(bx, by, w, h, 9); c.stroke();
    }
  }
  // ---------- arched alcove (depth) ----------
  {
    const ax = 445, ay = 610, aw = 150, ah = 260;
    c.save();
    c.beginPath(); c.moveTo(ax - aw / 2, ay); c.lineTo(ax - aw / 2, ay - ah + aw / 2); c.arc(ax, ay - ah + aw / 2, aw / 2, Math.PI, 0); c.lineTo(ax + aw / 2, ay); c.closePath();
    // stone frame
    c.strokeStyle = '#4c2e1c'; c.lineWidth = 40; c.stroke();
    c.strokeStyle = 'rgba(255,206,150,0.14)'; c.lineWidth = 8; c.stroke();
    c.fillStyle = '#150c07'; c.fill();
    c.clip();
    const g = c.createLinearGradient(0, ay - ah, 0, ay); g.addColorStop(0, 'rgba(70,44,26,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0.2)');
    c.fillStyle = g; c.fillRect(ax - aw, ay - ah, aw * 2, ah + 10);
    // faint bars
    c.strokeStyle = 'rgba(10,6,4,0.85)'; c.lineWidth = 9;
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(ax + i * 30, ay - ah); c.lineTo(ax + i * 30, ay); c.stroke(); }
    c.restore();
  }

  // ---------- floor ----------
  {
    const fy = 1690;
    c.fillStyle = '#1b100a'; c.fillRect(0, fy, W, WALL_H - fy);
    const r2 = mulberry32(99);
    for (let row = 0; row < 11; row++) {
      const y = fy + row * 82;
      for (let x = -80 + (row % 2) * 70; x < W + 80; x += 190) {
        const w = 178 + (r2() - 0.5) * 16, h = 74;
        c.beginPath(); c.roundRect(x + 5, y + 5, w, h, 12);
        c.fillStyle = ['#3a281b', '#33221a', '#402c1d', '#2e1f16'][Math.floor(r2() * 4)]; c.fill();
        const g = c.createLinearGradient(0, y, 0, y + h);
        g.addColorStop(0, 'rgba(255,200,140,0.12)'); g.addColorStop(0.3, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.4)');
        c.fillStyle = g; c.fill();
        c.strokeStyle = 'rgba(10,5,3,0.6)'; c.lineWidth = 3; c.stroke();
      }
    }
    // horizon shadow where wall meets floor
    const g = c.createLinearGradient(0, fy - 60, 0, fy + 40);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.6, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0.2)');
    c.fillStyle = g; c.fillRect(0, fy - 60, W, 100);
  }

  // ---------- ceiling shadow + top beam ----------
  {
    let g = c.createLinearGradient(0, 0, 0, 360); g.addColorStop(0, 'rgba(0,0,0,0.75)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, 360);
    // beam
    const by = 226, bh2 = 78;
    g = c.createLinearGradient(0, by, 0, by + bh2); g.addColorStop(0, '#7a5230'); g.addColorStop(0.35, '#5a3a20'); g.addColorStop(1, '#2c1a0d');
    c.fillStyle = g; c.fillRect(0, by, W, bh2);
    c.fillStyle = 'rgba(255,210,150,0.20)'; c.fillRect(0, by, W, 5);
    c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(0, by + bh2, W, 12);
    c.save(); c.strokeStyle = 'rgba(25,13,6,0.5)'; c.lineWidth = 3;
    const r3 = mulberry32(321);
    for (let i = 0; i < 16; i++) {
      const y0 = by + 10 + r3() * (bh2 - 20), x0 = r3() * W * 0.8, l = 120 + r3() * 300;
      c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + l / 2, y0 + (r3() - 0.5) * 14, x0 + l, y0 + (r3() - 0.5) * 8); c.stroke();
    }
    for (let i = 0; i < 5; i++) { const x = 60 + i * 240 + r3() * 60; c.beginPath(); c.moveTo(x, by); c.lineTo(x + 4, by + bh2); c.stroke(); }
    c.restore();
    // iron brackets
    [[60, 1], [1020, -1]].forEach(([x, s]) => {
      clay(c, [[x, 300], [x + s * 26, 300], [x + s * 26, 420], [x + s * 8, 440], [x, 440]], { c0: '#5d4a3a', c1: '#33251b', c2: '#150d08', lw: 4, gr: 0.8 });
    });
  }
  // global darkening at the edges of the static plate
  {
    const g = c.createRadialGradient(540, 980, 240, 540, 980, 1180);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.7, 'rgba(10,5,2,0.34)'); g.addColorStop(1, 'rgba(8,4,2,0.82)');
    c.fillStyle = g; c.fillRect(0, 0, W, WALL_H);
  }
}

// ---------- flame (drawn in world coords) ----------
function flame(c, x, y, t, size, seed) {
  const q = Math.floor(t * 15 + seed) / 1440;
  const sway = Math.sin(t * 7.3 + seed) * 10 + Math.sin(t * 15.1 + seed * 2.1) * 6 + (hash1(q * 17.3 + seed) - 0.5) * 14;
  const hs = 1 + 0.12 * Math.sin(t * 17.7 + seed) + 0.07 * Math.sin(t * 31.3 + seed * 3) + (hash1(q * 23.1 + seed) - 0.5) * 0.16;
  const layer = (w, h, col, alpha) => {
    c.save(); c.globalAlpha = alpha; c.fillStyle = col;
    c.beginPath();
    c.moveTo(x - w, y);
    c.bezierCurveTo(x - w * 1.15, y - h * 0.42, x + sway * 0.5 - w * 0.55, y - h * 0.72, x + sway, y - h);
    c.bezierCurveTo(x + sway * 0.5 + w * 0.55, y - h * 0.72, x + w * 1.15, y - h * 0.42, x + w, y);
    c.bezierCurveTo(x + w * 0.6, y + w * 0.55, x - w * 0.6, y + w * 0.55, x - w, y);
    c.closePath(); c.fill(); c.restore();
  };
  layer(42 * size, 150 * size * hs, '#ff5a12', 0.95);
  layer(31 * size, 112 * size * hs, '#ff9a24', 0.97);
  layer(19 * size, 72 * size * hs, '#ffd35a', 0.98);
  layer(9 * size, 38 * size * hs, '#fff6cf', 0.95);
  // embers
  for (let i = 0; i < 6; i++) {
    const k = ((t * (0.5 + i * 0.07) + i * 0.37) % 1);
    const ex = x + Math.sin(t * 3 + i * 2.1) * 36 * k + sway * 0.5;
    const ey = y - 60 * size - k * 210 * size;
    c.save(); c.globalAlpha = (1 - k) * 0.85; c.fillStyle = i % 2 ? '#ffd35a' : '#ff8a2a';
    c.beginPath(); c.arc(ex, ey, 3.2 * (1 - k * 0.5), 0, Math.PI * 2); c.fill(); c.restore();
  }
}
function torch(c, x, y, t, size, seed) {
  // warm halo
  c.save(); c.globalCompositeOperation = 'lighter';
  const fl = 0.86 + 0.10 * Math.sin(t * 11 + seed) + 0.06 * Math.sin(t * 23.7 + seed * 2);
  let g = c.createRadialGradient(x, y - 50 * size, 10, x, y - 50 * size, 460 * size);
  g.addColorStop(0, `rgba(255,150,60,${0.34 * fl})`); g.addColorStop(0.4, `rgba(255,110,40,${0.16 * fl})`); g.addColorStop(1, 'rgba(255,90,30,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y - 50 * size, 460 * size, 0, Math.PI * 2); c.fill();
  c.restore();
  // iron cup
  clay(c, [[x - 36 * size, y - 8], [x + 36 * size, y - 8], [x + 24 * size, y + 44 * size], [x - 24 * size, y + 44 * size], [x - 30 * size, y + 18 * size]], {
    c0: '#6a5140', c1: '#3c2a1e', c2: '#180e08', lw: 4, gr: 0.8,
  });
  clay(c, [[x - 16 * size, y + 42 * size], [x + 16 * size, y + 42 * size], [x + 8 * size, y + 96 * size], [x - 8 * size, y + 96 * size]], {
    c0: '#5a4334', c1: '#33241a', c2: '#150c07', lw: 3.5, gr: 0.8,
  });
  // glowing coals in the cup
  clay(c, [[x - 28 * size, y - 8], [x, y - 18 * size], [x + 28 * size, y - 8], [x + 18 * size, y + 6], [x - 18 * size, y + 6]], { c0: '#ffcf6a', c1: '#ff7a1c', c2: '#a8340c', lw: 2, stroke: 'rgba(80,30,8,0.5)', gr: 0.8 });
  flame(c, x, y - 10 * size, t, size, seed);
}

// ---------- clock hands: spin through the piece, then run down and stop ----------
// minute-hand sweep (radians) and hour-hand offset, used by both the wall clock
// and the epilogue close-up so the two always agree
function clockHands(t) {
  if (t <= 13.6) return { min: 0.25 * t, hr: 0.03 * t };
  const T = 5.0, t0 = 40.0;
  const base = 4.2 + (t0 - 13.6) * 5.2;          // sweep at the moment the clock shot ends
  let spin;
  if (t <= t0) spin = 4.2 + (t - 13.6) * 5.2;
  else {
    const u = t - t0;
    // speed falls quadratically to zero at t0 + T (the escapement gives out)
    if (u < T) spin = base + 5.2 * (u - u * u / T + u * u * u / (3 * T * T));
    else {
      spin = base + 5.2 * T / 3;
      // tiny damped settle of the hands as the mechanism locks
      spin += 0.05 * Math.sin((u - T) * 8.5) * Math.exp(-(u - T) * 2.4);
    }
  }
  return { min: spin, hr: 4.6 + (spin - 4.2) / 12 };
}

// ---------- wall clock (in shot 4 the hands spin: hours go by) ----------
function wallClock(c, t) {
  const { x, y, r } = CLOCK;
  clayEllipse(c, x, y + 6, r + 16, r + 16, { c0: '#8a5a34', c1: '#5a381f', c2: '#2c1a0d', lw: 5 });
  clayEllipse(c, x, y, r, r, { c0: '#f2e2bd', c1: '#d3b98a', c2: '#9f8258', lw: 5, stroke: 'rgba(35,18,8,0.7)' });
  c.save(); c.translate(x, y);
  c.strokeStyle = 'rgba(50,30,15,0.8)';
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2, big = i % 3 === 0;
    c.lineWidth = big ? 7 : 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(Math.cos(a) * (r - (big ? 22 : 16)), Math.sin(a) * (r - (big ? 22 : 16))); c.lineTo(Math.cos(a) * (r - 6), Math.sin(a) * (r - 6)); c.stroke();
  }
  // minute hand spins fast in the clock shot (hours become days), then runs down
  const hands = clockHands(t);
  const aMin = -Math.PI / 2 + 1.1 + hands.min;
  const aHr = -Math.PI / 2 + 0.6 + hands.hr;
  c.lineCap = 'round';
  c.strokeStyle = '#2b1a10'; c.lineWidth = 10; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(aHr) * r * 0.5, Math.sin(aHr) * r * 0.5); c.stroke();
  c.strokeStyle = '#3a2114'; c.lineWidth = 7; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(aMin) * r * 0.78, Math.sin(aMin) * r * 0.78); c.stroke();
  clayEllipse(c, 0, 0, 11, 11, { c0: '#d2a266', c1: '#8a5a30', c2: '#4a2c14', lw: 3 });
  c.restore();
}

// ---------- trestles under the board ----------
function trestle(c, bx, by, floorY, seed) {
  const [jx, jy] = boil(seed, 1.4);
  const legL = [bx + 8 + jx, by + jy + 8, bx - 86, floorY], legR = [bx - 6 + jx, by + jy + 8, bx + 78, floorY];
  const drawLeg = (x1, y1, x2, y2) => {
    clayLine(c, [[x1, y1], [x2, y2]], { color: 'rgba(18,10,5,0.8)', lw: 48, cap: 'butt' });
    clayLine(c, [[x1, y1], [x2, y2]], { color: '#6b4628', lw: 38, cap: 'butt' });
    clayLine(c, [[x1 - 8, y1], [x2 - 8, y2]], { color: 'rgba(235,180,120,0.22)', lw: 11, cap: 'butt' });
    clayLine(c, [[x1 + 10, y1], [x2 + 10, y2]], { color: 'rgba(20,10,5,0.30)', lw: 12, cap: 'butt' });
  };
  drawLeg(legL[0], legL[1], legL[2], legL[3]);
  drawLeg(legR[0], legR[1], legR[2], legR[3]);
  // crossbar
  const f = 0.56;
  const x1 = lerp(legL[0], legL[2], f), y1 = lerp(legL[1], legL[3], f);
  const x2 = lerp(legR[0], legR[2], f), y2 = lerp(legR[1], legR[3], f);
  clayLine(c, [[x1 - 20, y1 + 4], [x2 + 20, y2 + 4]], { color: 'rgba(18,10,5,0.8)', lw: 36, cap: 'butt' });
  clayLine(c, [[x1 - 20, y1 + 4], [x2 + 20, y2 + 4]], { color: '#5e3d22', lw: 27, cap: 'butt' });
  clayLine(c, [[x1 - 20, y1 - 4], [x2 + 20, y2 - 4]], { color: 'rgba(235,180,120,0.20)', lw: 8, cap: 'butt' });
}
function drawTrestles(c) {
  trestle(c, 322, 1466, 1700, 81);
  trestle(c, 861, 1357, 1700, 82);
}

// ---------- hanging funnel / bucket ----------
function drawFunnel(c, t) {
  // shadow on the wall behind (soft, static)
  // ropes from the beam
  rope(c, BX - 104, 602, BX - 6, 302, 9, { twist: 9, col: '#b79159' });
  rope(c, BX + 104, 602, BX + 6, 302, 9, { twist: 9, col: '#b79159' });
  rope(c, BX, 596, BX, 302, 9, { twist: 9, col: '#a37e4a' });
  // coils around the beam
  for (let i = -2; i <= 2; i++) clayEllipse(c, BX + i * 3, BEAM_Y + 40 + i * 12, 22, 9, { c0: '#cfa870', c1: '#a37e4a', c2: '#6e5029', lw: 3, rot: -0.12 });
  // cone body
  clay(c, boilPts([[BX - 122, 600], [BX - 102, 644], [BX - 40, 712], [BX - 17, 738], [BX + 17, 738], [BX + 40, 712], [BX + 102, 644], [BX + 122, 600], [BX + 104, 580], [BX - 104, 580]], 91, 1.2), {
    c0: '#bb8350', c1: '#7e522e', c2: '#432916', lw: 5.5, stroke: 'rgba(22,11,5,0.8)', gr: 0.8,
  });
  // clay patches / hoops
  c.save(); c.strokeStyle = 'rgba(30,15,7,0.5)'; c.lineWidth = 8; c.lineCap = 'round';
  c.beginPath(); c.moveTo(BX - 86, 648); c.quadraticCurveTo(BX, 668, BX + 86, 648); c.stroke();
  c.beginPath(); c.moveTo(BX - 46, 706); c.quadraticCurveTo(BX, 718, BX + 46, 706); c.stroke();
  c.strokeStyle = 'rgba(255,220,170,0.22)'; c.lineWidth = 9;
  c.beginPath(); c.moveTo(BX - 94, 618); c.quadraticCurveTo(BX - 70, 664, BX - 36, 702); c.stroke();
  c.restore();
  // rim bowl (outer)
  clayEllipse(c, BX, 598, 122, 34, { c0: '#c28b56', c1: '#84572f', c2: '#472b17', lw: 5.5, stroke: 'rgba(22,11,5,0.8)' });
  // water surface
  {
    const g = c.createRadialGradient(BX - 30, 590, 4, BX, 598, 112);
    g.addColorStop(0, '#b9d7e4'); g.addColorStop(0.55, '#7ba3b8'); g.addColorStop(1, '#3c5b6e');
    c.save(); c.beginPath(); c.ellipse(BX, 598, 102, 25, 0, 0, Math.PI * 2); c.fillStyle = g; c.fill(); c.clip();
    // moving shimmer
    for (let i = 0; i < 3; i++) {
      const ph = t * (0.9 + i * 0.23) + i * 2.1;
      c.strokeStyle = `rgba(240,252,255,${0.35 - i * 0.08})`; c.lineWidth = 4 - i; c.lineCap = 'round';
      c.beginPath(); c.ellipse(BX + Math.sin(ph) * 26, 598 + Math.sin(ph * 0.7) * 7, 46 - i * 9, 10 - i * 2, 0, 0.2 + Math.sin(ph) * 0.4, 0.2 + Math.sin(ph) * 0.4 + 1.5); c.stroke();
    }
    c.restore();
    c.save(); c.strokeStyle = 'rgba(255,236,205,0.42)'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.ellipse(BX, 598, 112, 29, 0, Math.PI * 1.08, Math.PI * 1.72); c.stroke(); c.restore();
  }
  // spout lip
  clayEllipse(c, BX, 742, 20, 8.5, { c0: '#a8733f', c1: '#6a4426', c2: '#3a2212', lw: 4 });
}

// ---------- falling drops ----------
function drawDrops(c, t, drops) {
  for (const T of drops) {
    const tForm = T - 0.86, tFall = T - 0.42;
    if (t >= tForm && t < tFall) {
      // bead swelling at the spout
      const k = smooth(0.12, 1, (t - tForm) / (tFall - tForm));
      const r = 3 + 10 * k, y = SPOUT.y + 8 + r * 1.05 + Math.sin(t * 22) * 1.2 * k;
      const g = c.createRadialGradient(SPOUT.x - r * 0.3, y - r * 0.35, r * 0.1, SPOUT.x, y, r * 1.05);
      g.addColorStop(0, '#f4fcff'); g.addColorStop(0.5, '#bfe0ee'); g.addColorStop(1, '#6f9cb4');
      c.save(); c.fillStyle = g; c.strokeStyle = 'rgba(40,72,94,0.55)'; c.lineWidth = 2.6;
      c.beginPath(); c.ellipse(SPOUT.x, y, r, r * (1.12 + 0.3 * k), 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.ellipse(SPOUT.x - r * 0.32, y - r * 0.36, r * 0.22, r * 0.3, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    } else if (t >= tFall && t < T) {
      const k = (t - tFall) / (T - tFall);
      const y = lerp(SPOUT.y + 14, LAND_W.y - 4, Math.pow(k, 1.8));
      const r = 12 + 2.5 * k, st = 1 + 0.5 * k;
      // motion trail
      c.save(); c.globalAlpha = 0.22; c.fillStyle = '#cfe9f5';
      c.beginPath(); c.ellipse(SPOUT.x, y - r * 2.4 * k - 8, r * 0.55, r * 2.2 * k + 8, 0, 0, Math.PI * 2); c.fill(); c.restore();
      const g = c.createRadialGradient(SPOUT.x - r * 0.3, y - r * 0.4, r * 0.1, SPOUT.x, y, r * 1.1);
      g.addColorStop(0, '#f6fdff'); g.addColorStop(0.5, '#b9dcec'); g.addColorStop(1, '#5f8fa9');
      c.save(); c.fillStyle = g; c.strokeStyle = 'rgba(36,66,88,0.6)'; c.lineWidth = 2.8;
      c.beginPath(); c.ellipse(SPOUT.x, y, r * (1 - 0.12 * k), r * st, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.92)'; c.beginPath(); c.ellipse(SPOUT.x - r * 0.3, y - r * 0.5, r * 0.2, r * 0.42, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }
  }
}

// ---------- dust motes in the torch light ----------
function drawDust(c, t) {
  for (let i = 0; i < 26; i++) {
    const bx = hash1(i * 7.3) * W, sp = 10 + hash1(i * 3.1) * 16;
    const y = ((hash1(i * 11.7) * 1900 - t * sp) % 1900 + 1900) % 1900;
    const x = bx + Math.sin(t * 0.5 + i * 1.7) * 46;
    const a = 0.10 + 0.18 * (0.5 + 0.5 * Math.sin(t * 1.3 + i));
    c.save(); c.globalAlpha = a; c.fillStyle = '#ffd9a0'; c.beginPath(); c.arc(x, y, 2 + hash1(i * 2.2) * 2.4, 0, Math.PI * 2); c.fill(); c.restore();
  }
}

// ============================================================
//  v3 props: clay pail + floor puddle + drips from the board
// ============================================================
const PAIL = { x: 590, y: 1704, rx: 94, h: 170 };
const PAIL_WATER_Y = PAIL.y - PAIL.h + 13;      // water surface inside the pail
const PUDDLE = { x: 704, y: 1730, rx: 98, ry: 25 };
const PAIL_SRC_Y = 1414;                          // underside of the board above the pail
const PUDDLE_SRC_Y = 1391;                        // underside of the board above the puddle
const B_HIT = { x: 443, y: 1434 };                // where finger drips land on the board (shot 5)
const B_SRC = { x: 398, y: 1382 };                // fingertips where the bead forms
const BOARD_DRIPS = [18.75, 19.55, 20.30, 21.05, 21.80, 22.30];
const PAIL_DROPS = [23.70, 24.50, 25.30, 26.05, 26.75, 27.35, 27.85];
const PUDDLE_DROPS = [24.10, 25.75, 27.00, 27.60];

function waterBead(c, x, y, r, stretch) {
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, Math.min(1, r * 0.1), x, y, r * 1.12);
  g.addColorStop(0, '#f6fdff'); g.addColorStop(0.5, '#bfe0ee'); g.addColorStop(1, '#6f9cb4');
  c.save(); c.fillStyle = g; c.strokeStyle = 'rgba(40,72,94,0.55)'; c.lineWidth = 2.2;
  c.beginPath(); c.ellipse(x, y, r, r * stretch, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.ellipse(x - r * 0.3, y - r * 0.36 * stretch, r * 0.22, r * 0.3 * stretch, 0, 0, Math.PI * 2); c.fill();
  c.restore();
}

function pailPoly() {
  const { x, y, rx, h } = PAIL, top = y - h;
  return [[x - rx, top + 2], [x - rx * 0.92, top + h * 0.4], [x - rx * 0.86, top + h * 0.78], [x - rx * 0.72, y - 6],
    [x - rx * 0.38, y + 10], [x, y + 13], [x + rx * 0.38, y + 10], [x + rx * 0.72, y - 6],
    [x + rx * 0.86, top + h * 0.78], [x + rx * 0.92, top + h * 0.4], [x + rx, top + 2]];
}

function drawPail(c, t) {
  const { x, y, rx, h } = PAIL, top = y - h, wy = PAIL_WATER_Y, wrx = rx - 15, wry = 16;
  // cast shadow on the floor
  c.save(); c.globalAlpha = 0.55; c.fillStyle = '#070302';
  ellipsePath(c, x + 14, y + 14, rx * 1.12, 30); c.fill(); c.restore();

  // handle arcing up behind the rim
  c.save(); c.lineCap = 'round';
  c.strokeStyle = 'rgba(28,15,8,0.88)'; c.lineWidth = 15;
  c.beginPath(); c.ellipse(x, top - 2, rx * 0.94, 122, 0, Math.PI * 1.04, Math.PI * 1.96); c.stroke();
  c.strokeStyle = '#a98557'; c.lineWidth = 9;
  c.beginPath(); c.ellipse(x, top - 2, rx * 0.94, 122, 0, Math.PI * 1.04, Math.PI * 1.96); c.stroke();
  c.strokeStyle = 'rgba(255,225,180,0.32)'; c.lineWidth = 3;
  c.beginPath(); c.ellipse(x - 2, top - 6, rx * 0.94, 118, 0, Math.PI * 1.16, Math.PI * 1.68); c.stroke();
  // twist marks on handle
  c.strokeStyle = 'rgba(86,58,30,0.6)'; c.lineWidth = 2.6;
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (1.1 + i * 0.095);
    const hx = x + Math.cos(a) * rx * 0.94, hy = top - 2 + Math.sin(a) * 122;
    c.beginPath(); c.moveTo(hx - 4, hy - 4); c.lineTo(hx + 4, hy + 4); c.stroke();
  }
  c.restore();

  // staved wooden body
  clay(c, boilPts(pailPoly(), 151, 1.6), {
    c0: '#c6905a', c1: '#8d5c36', c2: '#4d2f1a', lw: 5.5, stroke: 'rgba(24,12,6,0.84)', gr: 0.84,
  });
  c.save(); c.lineCap = 'round';
  // stave seams + vertical highlights
  [-0.66, -0.3, 0.08, 0.46, 0.8].forEach((k, i) => {
    const jx = (hash1(160 + i) - 0.5) * 5;
    c.strokeStyle = 'rgba(36,19,9,0.46)'; c.lineWidth = 3.6;
    c.beginPath(); c.moveTo(x + k * rx + jx, top + 25);
    c.quadraticCurveTo(x + k * rx * 1.05 + jx, top + h * 0.55, x + k * rx * 0.84 + jx, y - 8); c.stroke();
    c.strokeStyle = 'rgba(255,220,170,0.13)'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(x + k * rx + 5 + jx, top + 34);
    c.quadraticCurveTo(x + k * rx * 1.02 + 5, top + h * 0.5, x + k * rx * 0.84 + 5, y - 20); c.stroke();
  });
  c.strokeStyle = 'rgba(255,228,186,0.32)'; c.lineWidth = 9;
  c.beginPath(); c.moveTo(x - rx * 0.85, top + 28);
  c.quadraticCurveTo(x - rx * 0.8, top + h * 0.5, x - rx * 0.69, y - 22); c.stroke();
  // two iron/rope hoops
  [0.3, 0.72].forEach((f, i) => {
    const yy = top + h * f, ww = rx * (1 - 0.11 * f);
    c.strokeStyle = 'rgba(26,14,8,0.75)'; c.lineWidth = 13;
    c.beginPath(); c.ellipse(x, yy, ww, 25, 0, 0.06, Math.PI - 0.06); c.stroke();
    c.strokeStyle = i ? '#5a4634' : '#6e543c'; c.lineWidth = 8;
    c.beginPath(); c.ellipse(x, yy - 1, ww, 24, 0, 0.1, Math.PI - 0.1); c.stroke();
    c.strokeStyle = 'rgba(255,220,170,0.26)'; c.lineWidth = 2.6;
    c.beginPath(); c.ellipse(x - 5, yy - 4, ww, 24, 0, 0.2, Math.PI - 0.34); c.stroke();
  });
  c.restore();

  // rim ring
  clayEllipse(c, x, top, rx, 31, { c0: '#d39c64', c1: '#98663b', c2: '#553219', lw: 5.5, stroke: 'rgba(24,12,6,0.86)' });
  // inner cavity + water surface
  c.save(); c.beginPath(); c.ellipse(x, top + 1, rx - 14, 22, 0, 0, Math.PI * 2); c.fillStyle = '#1d1109'; c.fill(); c.clip();
  const wg = c.createRadialGradient(x - 26, wy - 5, 3, x, wy, wrx * 1.15);
  wg.addColorStop(0, '#b2ced9'); wg.addColorStop(0.5, '#648696'); wg.addColorStop(1, '#2b3e4b');
  c.fillStyle = wg; c.beginPath(); c.ellipse(x, wy, wrx + 6, wry + 6, 0, 0, Math.PI * 2); c.fill();
  // ripples on the water from PAIL_DROPS
  for (const T of PAIL_DROPS) {
    if (t < T || t > T + 1.2) continue;
    for (let r = 0; r < 3; r++) {
      const a = t - T - r * 0.11; if (a <= 0) continue;
      const k = a / 1.1; if (k >= 1) continue;
      const rw = 7 + wrx * 0.9 * k, al = Math.pow(1 - k, 1.5) * 0.9;
      c.strokeStyle = `rgba(228,247,255,${al})`; c.lineWidth = 5.5 * (1 - k * 0.5);
      ellipsePath(c, x, wy, rw, rw * (wry / wrx)); c.stroke();
    }
  }
  // moving shimmer
  for (let i = 0; i < 3; i++) {
    const ph = t * (0.9 + i * 0.27) + i * 2.1;
    c.strokeStyle = `rgba(240,252,255,${0.3 - i * 0.08})`; c.lineWidth = 4 - i; c.lineCap = 'round';
    c.beginPath(); c.ellipse(x + Math.sin(ph) * 20, wy + Math.sin(ph * 0.7) * 3.5, 36 - i * 8, 7 - i * 1.4, 0, 0.2 + Math.sin(ph) * 0.4, 0.2 + Math.sin(ph) * 0.4 + 1.5); c.stroke();
  }
  c.restore();
  // front rim highlight
  c.save(); c.strokeStyle = 'rgba(255,236,205,0.48)'; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath(); c.ellipse(x, top, rx - 6, 28, 0, Math.PI * 0.1, Math.PI * 0.9); c.stroke(); c.restore();
}

function puddlePts(scale = 1) {
  const { x, y, rx, ry } = PUDDLE, pts = [];
  for (let i = 0; i < 22; i++) {
    const a = i / 22 * Math.PI * 2;
    const w = (1 + 0.13 * Math.sin(a * 3 + 1.1) + 0.08 * Math.sin(a * 5 + 0.4) + (hash1(i * 9.1) - 0.5) * 0.10) * scale;
    pts.push([x + Math.cos(a) * rx * w, y + Math.sin(a) * ry * w]);
  }
  return pts;
}

function drawPuddle(c, t) {
  const { x, y, rx, ry } = PUDDLE;
  const bp = boilPts(puddlePts(1), 211, 1.2);
  // wet halo on the flagstones
  c.save(); c.globalAlpha = 0.46; c.fillStyle = '#0f0a07';
  c.beginPath(); smoothClosed(c, puddlePts(1.13).map(([px, py]) => [px, py + 3])); c.fill(); c.restore();
  const g = c.createLinearGradient(0, y - ry, 0, y + ry);
  g.addColorStop(0, '#98b8c7'); g.addColorStop(0.45, '#5a7686'); g.addColorStop(1, '#2a3a45');
  c.save(); c.beginPath(); smoothClosed(c, bp); c.fillStyle = g; c.fill();
  c.strokeStyle = 'rgba(28,16,10,0.72)'; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke();
  c.clip();
  // warm torch reflection
  const rg = c.createRadialGradient(x + 34, y - 6, 2, x + 34, y - 2, rx * 0.8);
  rg.addColorStop(0, 'rgba(255,190,110,0.5)'); rg.addColorStop(0.5, 'rgba(255,150,70,0.16)'); rg.addColorStop(1, 'rgba(255,150,70,0)');
  c.fillStyle = rg; c.fillRect(x - rx * 1.2, y - ry * 1.4, rx * 2.4, ry * 2.8);
  // sheen
  c.strokeStyle = 'rgba(235,250,255,0.30)'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.ellipse(x, y, rx * 0.72, ry * 0.66, 0, Math.PI * 1.08, Math.PI * 1.55); c.stroke();
  // ripples from PUDDLE_DROPS
  for (const T of PUDDLE_DROPS) {
    if (t < T || t > T + 1.3) continue;
    for (let r = 0; r < 3; r++) {
      const a = t - T - r * 0.12; if (a <= 0) continue;
      const k = a / 1.2; if (k >= 1) continue;
      const rw = 6 + rx * 0.86 * k, al = Math.pow(1 - k, 1.5) * 0.9;
      c.strokeStyle = `rgba(226,246,255,${al})`; c.lineWidth = 5.5 * (1 - k * 0.5);
      ellipsePath(c, x, y, rw, rw * (ry / rx)); c.stroke();
    }
  }
  c.restore();
  // glint
  c.save(); c.globalAlpha = 0.5 + 0.2 * Math.sin(t * 2.1); c.fillStyle = '#e8f8ff';
  c.beginPath(); c.ellipse(x - rx * 0.3, y - ry * 0.26, 11, 3.2, -0.1, 0, Math.PI * 2); c.fill(); c.restore();
}

function drawPailDrips(c, t) {
  const sets = [
    { list: PAIL_DROPS, srcX: PAIL.x, srcY: PAIL_SRC_Y + 6, dstY: PAIL_WATER_Y, big: 1.0 },
    { list: PUDDLE_DROPS, srcX: PUDDLE.x - 8, srcY: PUDDLE_SRC_Y + 6, dstY: PUDDLE.y - 2, big: 0.86 },
  ];
  for (const s of sets) {
    for (const T of s.list) {
      const tForm = T - 0.62, tFall = T - 0.30;
      if (t >= tForm && t < tFall) {
        const k = smooth(0.1, 1, (t - tForm) / (tFall - tForm));
        const r = (2.5 + 8 * k) * s.big, y = s.srcY + 2 + r * 0.7 + Math.sin(t * 20) * 0.8;
        waterBead(c, s.srcX, y, r, 1.08 + 0.35 * k);
      } else if (t >= tFall && t < T) {
        const k = (t - tFall) / (T - tFall);
        const y = lerp(s.srcY + 8, s.dstY - 4, Math.pow(k, 1.75));
        const r = (8.5 + 2.2 * k) * s.big, st = 1 + 0.62 * k;
        c.save(); c.globalAlpha = 0.20; c.fillStyle = '#cfe9f5';
        c.beginPath(); c.ellipse(s.srcX, y - r * 2.1 * k - 6, r * 0.5, r * 2 * k + 7, 0, 0, Math.PI * 2); c.fill(); c.restore();
        waterBead(c, s.srcX, y, r * (1 - 0.14 * k), st);
      } else if (t >= T && t < T + 0.42) {
        // splash crown droplets jumping out of the water
        const k = (t - T) / 0.42;
        for (let i = 0; i < 7; i++) {
          const ang = -Math.PI / 2 + (hash1(i * 4.1 + 3) - 0.5) * 2.4;
          const v = 44 + hash1(i * 7.3 + 1) * 76;
          const px = s.srcX + Math.cos(ang) * v * k * 0.85;
          const py = s.dstY + Math.sin(ang) * v * k + 140 * k * k;
          const rr = (3.4 * (1 - k) + 1.1) * s.big;
          c.save(); c.globalAlpha = (1 - k) * 0.9; c.fillStyle = '#d6eef9';
          c.beginPath(); c.ellipse(px, py, rr, rr * 1.25, 0, 0, Math.PI * 2); c.fill(); c.restore();
        }
      }
    }
  }
}

// shot 5: wet patch on the board + drips from the puppet's fingertips
function drawBoardDrips(c, t) {
  const { x: bx, y: by } = B_HIT;
  c.save(); c.globalAlpha = 0.6;
  const g = c.createRadialGradient(bx - 4, by - 2, 2, bx, by, 32);
  g.addColorStop(0, 'rgba(206,236,248,0.75)'); g.addColorStop(0.6, 'rgba(160,200,220,0.32)'); g.addColorStop(1, 'rgba(160,200,220,0)');
  c.fillStyle = g; ellipsePath(c, bx, by, 31, 11.5); c.fill(); c.restore();
  for (const T of BOARD_DRIPS) {
    if (t < T || t > T + 1.05) continue;
    for (let r = 0; r < 3; r++) {
      const a = t - T - r * 0.085; if (a <= 0) continue;
      const k = a / 0.95; if (k >= 1) continue;
      const rw = 4.5 + 30 * k, al = Math.pow(1 - k, 1.5) * 0.88;
      c.save(); c.strokeStyle = `rgba(228,247,255,${al})`; c.lineWidth = 6 * (1 - k * 0.5);
      ellipsePath(c, bx, by + 1, rw, rw * 0.33); c.stroke(); c.restore();
    }
  }
  for (const T of BOARD_DRIPS) {
    const tForm = T - 0.55, tFall = T - 0.30;
    if (t >= tForm && t < tFall) {
      const k = smooth(0.1, 1, (t - tForm) / (tFall - tForm));
      const r = 2.5 + 7.5 * k, y = B_SRC.y + r * 0.5 + Math.sin(t * 21) * 0.8;
      waterBead(c, B_SRC.x, y, r, 1.12 + 0.4 * k);
    } else if (t >= tFall && t < T) {
      const k = (t - tFall) / (T - tFall);
      const px = lerp(B_SRC.x, bx, k), y = lerp(B_SRC.y + 4, by - 4, Math.pow(k, 1.7));
      const r = 8.5 + 2 * k, st = 1 + 0.6 * k;
      c.save(); c.globalAlpha = 0.22; c.fillStyle = '#cfe9f5';
      c.beginPath(); c.ellipse(px, y - r * 2 * k - 6, r * 0.5, r * 2 * k + 6, 0, 0, Math.PI * 2); c.fill(); c.restore();
      waterBead(c, px, y, r, st);
    } else if (t >= T && t < T + 0.38) {
      const k = (t - T) / 0.38;
      for (let i = 0; i < 6; i++) {
        const ang = -Math.PI / 2 + (hash1(i * 3.7 + 9) - 0.5) * 2.5;
        const v = 34 + hash1(i * 5.1 + 2) * 46;
        const px = bx + Math.cos(ang) * v * k, py = by + Math.sin(ang) * v * k + 105 * k * k;
        const rr = 3.2 * (1 - k) + 1;
        c.save(); c.globalAlpha = (1 - k) * 0.9; c.fillStyle = '#d6eef9';
        c.beginPath(); c.ellipse(px, py, rr, rr * 1.25, 0, 0, Math.PI * 2); c.fill(); c.restore();
      }
    }
  }
}

function drawScene(c, t, drops) {
  // floor shadow under the table
  c.save(); c.globalAlpha = 0.45; c.fillStyle = '#080402';
  c.beginPath(); c.ellipse(540, 1700, 450, 40, 0, 0, Math.PI * 2); c.fill(); c.restore();

  wallClock(c, t);
  torch(c, TORCH_L.x, TORCH_L.y, t, 1.0, 1.3);
  torch(c, TORCH_R.x, TORCH_R.y, t, 0.82, 4.1);

  drawDust(c, t);

  drawTrestles(c);
  // board + puppet
  c.save(); c.translate(HEAD.x, HEAD.y); c.rotate(PUPPET_ROT);
  drawBoard(c, t);
  c.restore();
  c.save(); c.translate(HEAD.x, HEAD.y); c.rotate(PUPPET_ROT);
  drawPuppet(c, puppetState(t));
  c.restore();

  drawBoardDrips(c, t);

  // hanging funnel is in front, above the head
  drawFunnel(c, t);
  drawDrops(c, t, drops);

  // v3: puddle on the flagstones, clay pail on the floor, drips from the board
  drawPuddle(c, t);
  drawPail(c, t);
  drawPailDrips(c, t);
}
