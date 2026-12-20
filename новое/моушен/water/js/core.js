'use strict';
// ============================================================
//  core.js — utils, clay-shape helpers, text
// ============================================================
const W = 1080, H = 1920, FPS = 30, DURATION = 52;
const RED = '#ff3b2e', WHITE = '#f6efe2', CREAM = 'rgba(246,239,226,0.62)';
const FONT = '"Segoe UI", Arial, sans-serif';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = t => Math.pow(clamp(t), 2.2);
const easeInOut = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

function hash1(n) { const s = Math.sin(n) * 43758.5453; return s - Math.floor(s); }
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// ---------- clay "boil": jitter quantised to 10 fps so the scene feels stop-motion ----------
let curT = 0;
const TQ = t => Math.floor(t * 10 + 1e-6) / 10;
function boil(seed, amp) {
  const q = Math.round(TQ(curT) * 10);
  return [
    (hash1(seed * 12.9898 + q * 78.233) * 2 - 1) * amp,
    (hash1(seed * 39.346 + q * 11.135) * 2 - 1) * amp,
  ];
}
function boilPts(pts, seed, amp) {
  const [dx, dy] = boil(seed, amp);
  return pts.map((p, i) => [p[0] + dx + (hash1(seed * 7.1 + i * 3.7 + Math.round(TQ(curT) * 10)) - 0.5) * amp * 0.7,
                            p[1] + dy + (hash1(seed * 5.3 + i * 9.1 + Math.round(TQ(curT) * 10)) - 0.5) * amp * 0.7]);
}

// ---------- path builders ----------
function smoothClosed(c, pts) {
  const n = pts.length;
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
                    p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  c.closePath();
}
function polyClosed(c, pts) {
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
}
function rrectPts(cx, cy, w, h, r) {
  const pts = [], hw = w / 2, hh = h / 2;
  const corners = [
    [cx + hw - r, cy - hh + r, -Math.PI / 2, 0],
    [cx + hw - r, cy + hh - r, 0, Math.PI / 2],
    [cx - hw + r, cy + hh - r, Math.PI / 2, Math.PI],
    [cx - hw + r, cy - hh + r, Math.PI, Math.PI * 1.5],
  ];
  for (const [x, y, a0, a1] of corners)
    for (let i = 0; i <= 3; i++) { const a = a0 + (a1 - a0) * i / 3; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
  return pts;
}
function ellipsePath(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, Math.PI * 2); }

// ---------- clay rendering ----------
// filled organic shape with soft radial light (top-left), dark outline, optional specular
function clay(c, pts, o = {}) {
  const { c0 = '#f0c69e', c1 = '#cf9065', c2 = '#9c603c', stroke = 'rgba(42,20,10,0.62)', lw = 4,
          alpha = 1, gx = 0.36, gy = 0.28, gr = 0.82, outline = true } = o;
  if (alpha <= 0) return;
  let a = 1e9, b = 1e9, d = -1e9, e = -1e9;
  for (const p of pts) { a = Math.min(a, p[0]); d = Math.max(d, p[0]); b = Math.min(b, p[1]); e = Math.max(e, p[1]); }
  const cx = a + (d - a) * gx, cy = b + (e - b) * gy;
  const R = Math.max(d - a, e - b) * gr;
  const g = c.createRadialGradient(cx, cy, Math.min(6, R * 0.08), cx, cy, Math.max(R, 12));
  g.addColorStop(0, c0); g.addColorStop(0.55, c1); g.addColorStop(1, c2);
  c.save(); c.globalAlpha *= alpha;
  c.beginPath(); smoothClosed(c, pts); c.fillStyle = g; c.fill();
  if (outline && stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
  c.restore();
}
// organic ellipse (clay ball)
function clayEllipse(c, x, y, rx, ry, o = {}) {
  const { c0 = '#f3cba4', c1 = '#d09165', c2 = '#9a5d3a', stroke = 'rgba(42,20,10,0.6)', lw = 4, alpha = 1, rot = 0, outline = true } = o;
  if (alpha <= 0) return;
  const g = c.createRadialGradient(x - rx * 0.32, y - ry * 0.36, Math.min(rx, ry) * 0.06, x, y, Math.max(rx, ry) * 1.06);
  g.addColorStop(0, c0); g.addColorStop(0.55, c1); g.addColorStop(1, c2);
  c.save(); c.globalAlpha *= alpha; c.translate(x, y); c.rotate(rot);
  c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = g; c.fill();
  if (outline && stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  c.restore();
}
// stroke with round caps (smooth 3-point quadratic or straight)
function clayLine(c, pts, o = {}) {
  const { color = '#a98557', lw = 10, alpha = 1, shadow = null, cap = 'round' } = o;
  if (alpha <= 0) return;
  c.save(); c.globalAlpha *= alpha; c.lineCap = cap; c.lineJoin = 'round';
  if (shadow) { c.strokeStyle = shadow; c.lineWidth = lw + 7; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke(); }
  c.strokeStyle = color; c.lineWidth = lw; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.stroke(); c.restore();
}
// rope: thick tan line with darker diagonal twists
function rope(c, x1, y1, x2, y2, w, o = {}) {
  const { col = '#b08a56', dark = '#6e5029', twist = 15, alpha = 1, outline = 'rgba(35,18,8,0.6)' } = o;
  if (alpha <= 0) return;
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
  c.save(); c.globalAlpha *= alpha; c.translate(x1, y1); c.rotate(ang);
  c.fillStyle = col; c.strokeStyle = outline; c.lineWidth = 3.5; c.lineJoin = 'round';
  c.beginPath(); c.roundRect(0, -w / 2, len, w, w / 2); c.fill(); c.stroke();
  c.save(); c.beginPath(); c.roundRect(0, -w / 2, len, w, w / 2); c.clip();
  // highlight strip
  c.fillStyle = 'rgba(255,230,180,0.20)'; c.fillRect(0, -w / 2 + 2, len, w * 0.26);
  c.fillStyle = 'rgba(30,14,6,0.22)'; c.fillRect(0, w * 0.18, len, w * 0.34);
  // twists
  c.strokeStyle = dark; c.lineWidth = Math.max(2, w * 0.13); c.lineCap = 'round';
  for (let x = twist * 0.5; x < len; x += twist) {
    c.beginPath(); c.moveTo(x - w * 0.28, -w * 0.44); c.quadraticCurveTo(x + w * 0.22, 0, x - w * 0.28, w * 0.44); c.stroke();
  }
  c.restore(); c.restore();
}

// ---------- overlay text ----------
function text(c, str, x, y, o = {}) {
  const { size = 48, color = WHITE, weight = 700, alpha = 1, align = 'center', spacing = 0, glow = 0, baseline = 'middle' } = o;
  if (alpha <= 0) return;
  c.save(); c.globalAlpha = alpha; c.fillStyle = color; c.font = `${weight} ${size}px ${FONT}`;
  c.textAlign = align; c.textBaseline = baseline;
  if (glow) { c.shadowColor = color; c.shadowBlur = glow; }
  if (spacing) {
    const chars = [...str], ws = chars.map(ch => c.measureText(ch).width);
    const total = ws.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
    let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
    c.textAlign = 'left';
    chars.forEach((ch, i) => { c.fillText(ch, cx, y); cx += ws[i] + spacing; });
  } else c.fillText(str, x, y);
  c.restore();
}
