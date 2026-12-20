import * as THREE from './three.module.js';

// ============================================================
//  NOIR COLA — concept site. Three.js: procedural can, label,
//  environment and live condensation droplets.
// ============================================================
export function bootNoir() {
const canvas = document.getElementById('gl');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (!renderer.getContext()) throw new Error('WebGL context unavailable');
} catch (e) {
  console.warn('WebGL unavailable', e);
  return null;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(innerWidth, innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
const FOV = 30, CAM_Z = 9.4;
const camera = new THREE.PerspectiveCamera(FOV, innerWidth / innerHeight, 0.1, 80);
camera.position.set(0, 0, CAM_Z);

// ---------- environment map (procedural equirect -> PMREM) ----------
function makeEnvTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  let gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#3c3f47'); gr.addColorStop(0.4, '#17181c'); gr.addColorStop(0.62, '#0b0b0d'); gr.addColorStop(1, '#060607');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  const blob = (x, y, rx, ry, col, a) => {
    g.save(); g.translate(x, y); g.scale(1, ry / rx);
    const rg = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    rg.addColorStop(0, `rgba(${col},${a})`); rg.addColorStop(0.45, `rgba(${col},${a * 0.45})`); rg.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = rg; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill(); g.restore();
  };
  // soft studio lights
  blob(190, 118, 190, 82, '255,255,255', 1.0);
  blob(620, 86, 130, 46, '255,244,235', 0.9);
  blob(905, 190, 80, 170, '255,255,255', 0.6);
  blob(430, 300, 280, 38, '255,255,255', 0.45);
  // tall softbox strips in front of the can -> long, crisp aluminium streaks
  blob(905, 250, 24, 150, '255,255,255', 0.85);
  blob(905, 250, 9, 112, '255,255,255', 0.95);
  blob(630, 255, 18, 122, '255,250,244', 0.72);
  blob(630, 255, 7, 90, '255,255,255', 0.8);
  blob(760, 70, 70, 26, '255,255,255', 0.75);
  // red bounce from below (makes the red ribbon glow)
  blob(512, 478, 460, 130, '255,44,34', 0.85);
  blob(110, 430, 210, 90, '255,64,40', 0.55);
  blob(900, 450, 190, 80, '255,40,30', 0.5);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const pmrem = new THREE.PMREMGenerator(renderer);
const envSrc = makeEnvTexture();
scene.environment = pmrem.fromEquirectangular(envSrc).texture;
envSrc.dispose(); pmrem.dispose();

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// ---------- can label (canvas texture 2048 x 1024, wraps once) ----------
function drawSpaced(g, txt, cx, y, sp) {
  const chars = [...txt], ws = chars.map(ch => g.measureText(ch).width);
  const total = ws.reduce((a, b) => a + b, 0) + sp * (chars.length - 1);
  let x = cx - total / 2; g.textAlign = 'left';
  chars.forEach((ch, i) => { g.fillText(ch, x, y); x += ws[i] + sp; });
}
function makeLabel() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024;
  const g = c.getContext('2d');
  const rnd = mulberry32(1986);
  // base
  let gr = g.createLinearGradient(0, 0, 0, 1024);
  gr.addColorStop(0, '#28282d'); gr.addColorStop(0.16, '#161619'); gr.addColorStop(0.8, '#0e0e11'); gr.addColorStop(1, '#1c1c20');
  g.fillStyle = gr; g.fillRect(0, 0, 2048, 1024);
  // pinstripes
  g.strokeStyle = 'rgba(255,255,255,0.030)'; g.lineWidth = 2;
  for (let x = 0; x < 2048; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1024); g.stroke(); }
  // diagonal sheen bands
  g.save(); g.globalAlpha = 0.05; g.fillStyle = '#ffffff';
  [[-200, 300], [900, 520], [1500, 180]].forEach(([x, w]) => { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w - 420, 1024); g.lineTo(x - 420, 1024); g.closePath(); g.fill(); });
  g.restore();
  // red ribbon
  const band = (yBase, amp, ph, hw, colTop, colMid, colBot, alpha) => {
    const top = [], bot = [];
    for (let x = 0; x <= 2048; x += 8) {
      const t = x / 2048 * Math.PI * 2;
      const y = yBase + amp * Math.sin(t + ph) + amp * 0.28 * Math.sin(2 * t + ph * 1.9 + 0.7);
      top.push([x, y - hw]); bot.push([x, y + hw]);
    }
    g.save(); g.globalAlpha = alpha;
    g.beginPath(); g.moveTo(top[0][0], top[0][1]); for (const p of top) g.lineTo(p[0], p[1]);
    for (let i = bot.length - 1; i >= 0; i--) g.lineTo(bot[i][0], bot[i][1]); g.closePath();
    const rg = g.createLinearGradient(0, yBase - amp - hw, 0, yBase + amp + hw);
    rg.addColorStop(0, colTop); rg.addColorStop(0.5, colMid); rg.addColorStop(1, colBot);
    g.fillStyle = rg; g.fill();
    g.strokeStyle = 'rgba(255,205,195,0.42)'; g.lineWidth = 4; g.beginPath();
    top.forEach((p, i) => { i ? g.lineTo(p[0], p[1] + hw * 0.30) : g.moveTo(p[0], p[1] + hw * 0.30); }); g.stroke();
    g.restore();
  };
  band(800, 62, 0.5, 46, '#ff3d32', '#dd1a1f', '#8f0b14', 1);
  band(896, 70, 0.5, 6, '#ffffff', '#f2f2f2', '#cfcfcf', 0.92);

  // brand logos, twice around
  for (const cx of [512, 1536]) {
    // top line
    g.save(); g.fillStyle = 'rgba(255,255,255,0.92)'; g.textBaseline = 'middle';
    g.font = '400 62px Impact, "Arial Narrow", sans-serif'; drawSpaced(g, 'ZERO SUGAR', cx, 118, 16);
    g.restore();
    // script logo
    g.save(); g.translate(cx, 452); g.rotate(-0.10); g.transform(1, 0, -0.20, 1, 0, 0);
    g.font = 'italic 700 218px "Segoe Script","Brush Script MT","Lucida Handwriting",cursive';
    g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    const w1 = g.measureText('Noir ').width, w2 = g.measureText('Cola').width, tot = w1 + w2;
    const x0 = -tot / 2 + 14;
    g.lineWidth = 22; g.strokeStyle = 'rgba(0,0,0,0.6)'; g.strokeText('Noir ', x0, 0); g.strokeText('Cola', x0 + w1, 0);
    g.fillStyle = '#ffffff'; g.fillText('Noir ', x0, 0);
    g.fillStyle = '#ff2e29'; g.fillText('Cola', x0 + w1, 0);
    g.restore();
    // underline swash
    g.save(); g.strokeStyle = '#ff2e29'; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx - 190, 520); g.bezierCurveTo(cx - 60, 544, cx + 110, 512, cx + 215, 532); g.stroke();
    g.restore();
    // small red accent under the top line
    g.save(); g.fillStyle = 'rgba(255,46,41,0.92)'; g.fillRect(cx - 38, 161, 76, 5); g.restore();
    // tagline + flanking micro-copy
    g.save(); g.fillStyle = 'rgba(255,255,255,0.88)'; g.textBaseline = 'middle';
    g.font = '600 30px "Segoe UI", Arial, sans-serif'; drawSpaced(g, 'ORIGINAL TASTE', cx, 582, 11);
    g.fillStyle = 'rgba(255,255,255,0.58)'; g.font = '700 20px "Segoe UI", Arial, sans-serif';
    drawSpaced(g, '330 ML', cx - 305, 582, 4);
    drawSpaced(g, 'EST. 1986', cx + 305, 582, 4);
    g.restore();
    // small print
    g.save(); g.fillStyle = 'rgba(255,255,255,0.55)'; g.textBaseline = 'middle';
    g.font = '700 24px "Segoe UI", Arial, sans-serif'; drawSpaced(g, '330 ML · BEST SERVED ICE COLD · EST. 1986', cx, 990, 5);
    g.restore();
  }
  // back panel between the two logo blocks: micro-print, barcode, batch code
  g.save();
  g.textBaseline = 'middle';
  g.fillStyle = 'rgba(255,255,255,0.74)'; g.font = '700 22px "Segoe UI", Arial, sans-serif';
  drawSpaced(g, 'TRIESTE · EST. 1986 · ORIGINAL RECIPE', 1024, 116, 6);
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '700 21px "Segoe UI", Arial, sans-serif';
  drawSpaced(g, 'NUTRITION · 0 kcal · 0 g SUGAR', 1024, 612, 5);
  const bars = [2, 1, 1, 2, 1, 3, 1, 1, 2, 2, 1, 1, 3, 1, 2, 1, 1, 2, 1, 3, 2, 1, 1, 2, 1, 2, 2, 1, 3, 1, 1, 2, 1, 1, 2, 3, 1, 2];
  let bx = 1024 - 80;
  g.fillStyle = 'rgba(255,255,255,0.88)';
  bars.forEach((w, i) => { if (i % 2 === 0) g.fillRect(bx, 636, w * 2.6, 60); bx += w * 2.6; });
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.font = '600 17px "Segoe UI", Arial, sans-serif';
  drawSpaced(g, '0 0001986 330012', 1024, 716, 5);
  g.restore();
  // floating red / white dots
  for (let i = 0; i < 54; i++) {
    const x = rnd() * 2048, y = 60 + rnd() * 700, r = 3 + rnd() * rnd() * 16;
    if (y > 640 && y < 720) continue;
    g.fillStyle = rnd() > 0.4 ? `rgba(255,60,48,${0.25 + rnd() * 0.45})` : `rgba(255,255,255,${0.10 + rnd() * 0.25})`;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

// ---------- can ----------
const can = new THREE.Group();
scene.add(can);
const R = 1, HH = 2.52, TOP = HH / 2, BOT = -HH / 2;
const silver = new THREE.MeshStandardMaterial({ color: 0xd9dce1, metalness: 1, roughness: 0.2, envMapIntensity: 1.35 });
const silverDark = new THREE.MeshStandardMaterial({ color: 0xaeb3ba, metalness: 1, roughness: 0.34, envMapIntensity: 1.2 });
const silverMatte = new THREE.MeshStandardMaterial({ color: 0x8e939b, metalness: 0.9, roughness: 0.5, envMapIntensity: 0.9 });

const bodyMat = new THREE.MeshPhysicalMaterial({
  map: makeLabel(), roughness: 0.34, metalness: 0.22, clearcoat: 1.0, clearcoatRoughness: 0.14, envMapIntensity: 1.45,
});
// studio lights on top of the env map — keep the label readable while the can rotates
const keyL = new THREE.DirectionalLight(0xfff4e6, 2.7); keyL.position.set(4, 5, 6); scene.add(keyL);
const fillL = new THREE.DirectionalLight(0xa9cfff, 1.25); fillL.position.set(-5, 1.5, 4); scene.add(fillL);
const rimL = new THREE.DirectionalLight(0xff2f28, 2.3); rimL.position.set(-1, -3.5, -5); scene.add(rimL);
const rimL2 = new THREE.DirectionalLight(0xffffff, 1.2); rimL2.position.set(5, 2, -5); scene.add(rimL2);
const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, HH, 96, 1, true), bodyMat);
can.add(body);

// rounded shoulder / neck (lathe, profile runs bottom -> top so normals face outwards)
const lathePts = (arr) => arr.map(([x, y]) => new THREE.Vector2(x, y));
const neckTop = new THREE.Mesh(new THREE.LatheGeometry(lathePts([
  [R + 0.010, TOP - 0.062], [R + 0.006, TOP - 0.030], [0.996, TOP + 0.002], [0.975, TOP + 0.036], [0.940, TOP + 0.070],
  [0.895, TOP + 0.104], [0.852, TOP + 0.140], [0.812, TOP + 0.178], [0.786, TOP + 0.214], [0.772, TOP + 0.246],
  [0.776, TOP + 0.270], [0.800, TOP + 0.288], [0.836, TOP + 0.296], [0.848, TOP + 0.286], [0.848, TOP + 0.262],
]), 128), silver);
can.add(neckTop);
// crisp seam where the printed label ends and the bare aluminium shoulder begins
const topSeam = new THREE.Mesh(new THREE.TorusGeometry(R + 0.004, 0.012, 10, 128), silver);
topSeam.rotation.x = Math.PI / 2; topSeam.position.y = TOP - 0.060; can.add(topSeam);

// lid: recessed panel, double-seam rim, opening score line, stay-on tab (rivet + tongue + finger loop)
const lid = new THREE.Mesh(new THREE.CircleGeometry(0.85, 96), silverDark);
lid.rotation.x = -Math.PI / 2; lid.position.y = TOP + 0.256; can.add(lid);
const lidRing = new THREE.Mesh(new THREE.TorusGeometry(0.828, 0.026, 16, 128), silver);
lidRing.rotation.x = Math.PI / 2; lidRing.position.y = TOP + 0.286; can.add(lidRing);
const lidLip = new THREE.Mesh(new THREE.TorusGeometry(0.864, 0.014, 10, 128), silverDark);
lidLip.rotation.x = Math.PI / 2; lidLip.position.y = TOP + 0.268; can.add(lidLip);
const well = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.016, 10, 96), silverMatte);
well.rotation.x = Math.PI / 2; well.position.y = TOP + 0.262; can.add(well);
const score = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.007, 8, 64), silverMatte);
score.rotation.x = Math.PI / 2; score.scale.set(0.86, 1.22, 1); score.position.set(0.04, TOP + 0.263, -0.17); can.add(score);
const tabGroup = new THREE.Group(); tabGroup.position.set(0.045, TOP + 0.270, 0); tabGroup.rotation.x = -0.035; can.add(tabGroup);
const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.034, 20), silverDark);
rivet.position.set(0, 0.014, 0.02); tabGroup.add(rivet);
const tongue = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.024, 28), silver);
tongue.scale.set(0.82, 1, 1.25); tongue.position.set(0, 0.016, -0.075); tabGroup.add(tongue);
const loop = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.031, 14, 48), silver);
loop.rotation.x = Math.PI / 2; loop.scale.set(0.86, 1.25, 1); loop.position.set(0, 0.022, 0.152); tabGroup.add(loop);

// bottom taper + double seam (profile bottom -> top; the old top->bottom order gave inside-out faces)
const base = new THREE.Mesh(new THREE.LatheGeometry(lathePts([
  [0.700, BOT - 0.168], [0.745, BOT - 0.170], [0.800, BOT - 0.150], [0.880, BOT - 0.105], [0.950, BOT - 0.050],
  [0.992, BOT + 0.010], [1.006, BOT + 0.055], [R + 0.012, BOT + 0.108],
]), 128), silverDark);
can.add(base);
const botRim = new THREE.Mesh(new THREE.TorusGeometry(R + 0.008, 0.034, 16, 128), silver);
botRim.rotation.x = Math.PI / 2; botRim.position.y = BOT + 0.092; can.add(botRim);
const baseCap = new THREE.Mesh(new THREE.CircleGeometry(0.705, 64), silverMatte);
baseCap.rotation.x = Math.PI / 2; baseCap.position.y = BOT - 0.166; can.add(baseCap);

// ---------- condensation droplets (instanced) ----------
const DROP_N = 360;
const dropGeo = new THREE.SphereGeometry(1, 14, 10);
const dropMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff, roughness: 0.03, metalness: 0.0, transparent: true, opacity: 0.64, envMapIntensity: 3.4,
  clearcoat: 1, clearcoatRoughness: 0.02, ior: 1.33, specularIntensity: 1.0, depthWrite: false,
});
const dropMesh = new THREE.InstancedMesh(dropGeo, dropMat, DROP_N);
dropMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
dropMesh.frustumCulled = false;
can.add(dropMesh);
// soft contact shadows under the drops so they read as glass beads sitting on the label
const shadeMat = new THREE.MeshBasicMaterial({ color: 0x04060a, transparent: true, opacity: 0.46, depthWrite: false });
const shadeMesh = new THREE.InstancedMesh(dropGeo, shadeMat, DROP_N);
shadeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
shadeMesh.frustumCulled = false;
can.add(shadeMesh);
const zeroM = new THREE.Matrix4().makeScale(0, 0, 0);
for (let i = 0; i < DROP_N; i++) shadeMesh.setMatrixAt(i, zeroM);
// tiny additive catch-lights on the beads so they sparkle like cold glass
const glintMat = new THREE.MeshBasicMaterial({ color: 0xf2fbff, transparent: true, opacity: 0.72, depthWrite: false, blending: THREE.AdditiveBlending });
const glintMesh = new THREE.InstancedMesh(dropGeo, glintMat, DROP_N);
glintMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
glintMesh.frustumCulled = false;
can.add(glintMesh);
for (let i = 0; i < DROP_N; i++) glintMesh.setMatrixAt(i, zeroM);
const rndD = mulberry32(424242);
const drops = [];
// glassy tints: clear water, cool blue, deep blue (older), faint red-picked-up glints
const dropTints = [[1, 1, 1], [0.88, 0.96, 1.0], [0.74, 0.87, 1.0], [0.62, 0.76, 0.92], [1.0, 0.86, 0.84]];
const dc = new THREE.Color();
for (let i = 0; i < DROP_N; i++) {
  const run = rndD() < 0.34;
  const r = 0.010 + Math.pow(rndD(), 2.2) * 0.036 + (run ? 0.006 : 0);
  drops.push({
    a: rndD() * Math.PI * 2,
    y: -1.22 + rndD() * 2.46,
    r,
    th: Math.pow(rndD(), 0.85),
    run, sp: 0.10 + rndD() * 0.34, wob: rndD() * 6.28, wobA: 0.02 + rndD() * 0.06,
    grow: 0, delay: rndD() * 1.2,
  });
  const tc = dropTints[Math.floor(rndD() * dropTints.length)];
  dropMesh.setColorAt(i, dc.setRGB(tc[0], tc[1], tc[2]));
}
dropMesh.instanceColor.needsUpdate = true;
// droplets on the metal shoulder / rim
const topDrops = [];
for (let i = 0; i < 34; i++) {
  const a = rndD() * Math.PI * 2, rr = 0.80 + rndD() * 0.12, y = TOP + 0.03 + rndD() * 0.2;
  topDrops.push({ a, y, r: 0.008 + rndD() * 0.014, th: 0.25 + rndD() * 0.65, grow: 0, x: Math.cos(a) * rr, z: Math.sin(a) * rr });
}

// ---------- cold mist (points) ----------
const MIST_N = 240;
const mistPos = new Float32Array(MIST_N * 3), mistSeed = [];
const rndM = mulberry32(777);
for (let i = 0; i < MIST_N; i++) {
  mistSeed.push({ a: rndM() * Math.PI * 2, rr: 1.06 + rndM() * 0.62, y: -1.7 + rndM() * 3.4, sp: 0.05 + rndM() * 0.16, ph: rndM() * 6.28 });
}
const mistGeo = new THREE.BufferGeometry();
mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
const mistSprite = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.35, 'rgba(255,255,255,.45)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
  const tx = new THREE.CanvasTexture(c); return tx;
})();
const mistMat = new THREE.PointsMaterial({ color: 0xd6ecff, map: mistSprite, size: 0.06, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
const mist = new THREE.Points(mistGeo, mistMat);
mist.frustumCulled = false;
can.add(mist);

// ============================================================
//  scroll anchors / layout
// ============================================================
const isMobile = () => innerWidth < 900;

// anchors in NDC: x = 0 is centre, +x moves the can right; s = scale, yaw = ry, tilt = tz
const anchorsDesktop = [
  { x: 0.36, y: 0.00, s: 0.78, tz: 0.04, ry: 0.0 },     // hero — can lives in the right column
  { x: 0.37, y: 0.00, s: 0.80, tz: 0.10, ry: 0.42 },    // taste (red)
  { x: 0.37, y: 0.00, s: 0.94, tz: 0.03, ry: 0.0 },     // zero sugar
  { x: 0.37, y: 0.00, s: 0.98, tz: -0.03, ry: 0.0 },    // cold
  { x: 0.00, y: -2.60, s: 0.85, tz: 0.0, ry: 0.0 },     // flavours (can slides away)
];
const anchorsMobile = [
  { x: 0.00, y: -0.04, s: 0.56, tz: 0.04, ry: 0.0 },
  { x: 0.00, y: 0.42, s: 0.55, tz: 0.10, ry: 0.42 },
  { x: 0.00, y: 0.40, s: 0.58, tz: 0.03, ry: 0.0 },
  { x: 0.00, y: 0.40, s: 0.60, tz: -0.03, ry: 0.0 },
  { x: 0.00, y: -2.60, s: 0.80, tz: 0.0, ry: 0.0 },
];
let halfH = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAM_Z, halfW = halfH * (innerWidth / innerHeight);

const state = {
  scroll: 0, scrollTarget: 0,
  mx: 0, my: 0, mxT: 0, myT: 0,
  temp: 0.55, tempT: 0.55,
  time: 0,
};
let yaw = 0.35;

// привязка к реальным границам секций: на верхней кромке секции i банка стоит в якоре i
const secs = [...document.querySelectorAll('main section')];
let tops = [];
function measureTops() { tops = secs.map(s => s.getBoundingClientRect().top + window.scrollY); }
function readScroll() {
  if (!tops.length) { state.scrollTarget = 0; return; }
  const y = window.scrollY, last = tops.length - 1;
  if (y <= tops[0]) { state.scrollTarget = 0; return; }
  if (y >= tops[last]) { state.scrollTarget = last; return; }
  for (let i = 0; i < last; i++) {
    if (y >= tops[i] && y < tops[i + 1]) {
      state.scrollTarget = i + (y - tops[i]) / Math.max(1, tops[i + 1] - tops[i]);
      return;
    }
  }
  state.scrollTarget = last;
}
measureTops();
addEventListener('scroll', readScroll, { passive: true });
addEventListener('load', () => { measureTops(); readScroll(); });
readScroll();
state.scroll = state.scrollTarget;

// ---------- pointer parallax + frost input (UI chrome lives in app.js) ----------
addEventListener('pointermove', (e) => {
  state.mxT = (e.clientX / innerWidth) * 2 - 1;
  state.myT = (e.clientY / innerHeight) * 2 - 1;
});
const frost = document.getElementById('frost');
const dropOut = document.getElementById('dropOut');
function onFrost() {
  const v = frost ? +frost.value : 30;
  state.tempT = v / 100;
}
if (frost) {
  frost.addEventListener('input', onFrost);
  addEventListener('noir:frost', onFrost);
}
onFrost();

function onResize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  halfH = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAM_Z; halfW = halfH * (innerWidth / innerHeight);
  measureTops(); readScroll();
}
addEventListener('resize', onResize);
setTimeout(() => { measureTops(); readScroll(); }, 500);

// ============================================================
//  render loop
// ============================================================
const dummy = new THREE.Object3D();
const smoothstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
let last = performance.now(), uiTick = 0;
let glLost = false;
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault(); glLost = true;
  document.documentElement.classList.add('gl-off');
});
canvas.addEventListener('webglcontextrestored', () => {
  glLost = false; last = performance.now();
  document.documentElement.classList.remove('gl-off');
});

function frame(now) {
  if (glLost) { requestAnimationFrame(frame); return; }
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  state.time += dt;
  const t = state.time;

  // smooth inputs
  state.scroll += (state.scrollTarget - state.scroll) * Math.min(1, dt * 5.0);
  state.mx += (state.mxT - state.mx) * Math.min(1, dt * 3.5);
  state.my += (state.myT - state.my) * Math.min(1, dt * 3.5);
  state.temp += (state.tempT - state.temp) * Math.min(1, dt * 2.4);
  const temp = state.temp;

  // anchor interpolation along scroll
  const A = isMobile() ? anchorsMobile : anchorsDesktop;
  const p = Math.max(0, Math.min(A.length - 1.0001, state.scroll));
  const i0 = Math.floor(p), k = smoothstep(0, 1, p - i0);
  const a = A[i0], b = A[i0 + 1];
  const ax = a.x + (b.x - a.x) * k, ay = a.y + (b.y - a.y) * k, as = a.s + (b.s - a.s) * k;
  const atz = a.tz + (b.tz - a.tz) * k, ary = a.ry + (b.ry - a.ry) * k;

  // can placement
  can.position.x = ax * halfW + state.mx * 0.08;
  can.position.y = ay * halfH - state.my * 0.05 + Math.sin(t * 1.25) * 0.035;
  can.scale.setScalar(as);
  // spin: slow idle rotation + scroll-linked turn + mouse
  yaw = t * (0.30 + 0.18 * temp) + state.scroll * 1.15 + ary + state.mx * 0.35;
  can.rotation.y = yaw;
  can.rotation.z += (atz - can.rotation.z) * Math.min(1, dt * 3.2);
  can.rotation.x += ((0.05 + state.my * 0.16) - can.rotation.x) * Math.min(1, dt * 3.2);

  // droplets
  let visible = 0;
  for (let i = 0; i < DROP_N; i++) {
    const d = drops[i];
    const active = temp * 1.02 > d.th;
    if (active) {
      if (d.grow < 1) d.grow = Math.min(1, d.grow + dt * (0.9 + 1.4 * temp));
      if (d.run) {
        d.y -= d.sp * dt * (0.25 + 1.25 * temp);
        if (d.y < -1.2) d.y = 1.26;      // respawn at the top, slides down again
      }
    } else if (d.grow > 0) d.grow = Math.max(0, d.grow - dt * 0.75);
    if (d.grow <= 0.001) { dummy.scale.setScalar(0); dummy.position.set(0, 0, 0); dummy.updateMatrix(); dropMesh.setMatrixAt(i, dummy.matrix); shadeMesh.setMatrixAt(i, zeroM); glintMesh.setMatrixAt(i, zeroM); continue; }
    const e = smoothstep(0, 1, d.grow);
    const rr = d.r * e * (0.85 + 0.3 * temp);
    let ang = d.a;
    if (d.run) ang += Math.sin(t * 1.7 + d.wob + d.y * 3.0) * 0.012 * d.wobA / 0.02;
    // contact shadow: flat dark oval on the label, nudged sideways + down so it peeks out below the bead
    const sa = ang + (d.run ? 0 : 0.20 * rr / R);
    dummy.position.set(Math.cos(sa) * (R + rr * 0.05), d.y - rr * 0.30, Math.sin(sa) * (R + rr * 0.05));
    dummy.rotation.set(0, -sa + Math.PI / 2, 0);
    dummy.scale.set(rr * 1.10, rr * 0.86, rr * 0.14);
    dummy.updateMatrix();
    shadeMesh.setMatrixAt(i, dummy.matrix);
    const rad = R + rr * 0.28;
    dummy.position.set(Math.cos(ang) * rad, d.y, Math.sin(ang) * rad);
    dummy.rotation.set(0, -ang + Math.PI / 2, 0);
    if (d.run) dummy.scale.set(rr * 0.82, rr * 1.5, rr * 0.62);
    else dummy.scale.set(rr, rr * 0.72, rr * 0.5);      // flattened against the surface
    dummy.updateMatrix();
    dropMesh.setMatrixAt(i, dummy.matrix);
    // catch-light: small bright oval on the upper-left of the bead
    const ga = ang - 0.36 * rr / R;
    const gr2 = R + rr * (d.run ? 0.80 : 0.70);
    dummy.position.set(Math.cos(ga) * gr2, d.y + rr * (d.run ? 0.42 : 0.20), Math.sin(ga) * gr2);
    dummy.rotation.set(0, -ga + Math.PI / 2, 0);
    if (d.run) dummy.scale.set(rr * 0.20, rr * 0.40, rr * 0.10);
    else dummy.scale.set(rr * 0.30, rr * 0.17, rr * 0.10);
    dummy.updateMatrix();
    glintMesh.setMatrixAt(i, dummy.matrix);
    if (e > 0.5) visible++;
  }
  dropMesh.instanceMatrix.needsUpdate = true;
  shadeMesh.instanceMatrix.needsUpdate = true;
  glintMesh.instanceMatrix.needsUpdate = true;
  // shoulder droplets (reuse the tail of the instance buffer; no contact shadows there)
  for (let i = 0; i < topDrops.length; i++) {
    const d = topDrops[i];
    const active = temp * 1.02 > d.th;
    d.grow = Math.max(0, Math.min(1, d.grow + (active ? dt * 1.2 : -dt * 0.8)));
    const e = smoothstep(0, 1, d.grow);
    dummy.position.set(d.x, d.y, d.z);
    dummy.rotation.set(Math.PI / 2, 0, 0);
    dummy.scale.set(d.r * e, d.r * e * 0.6, d.r * e);
    dummy.updateMatrix();
    dropMesh.setMatrixAt(DROP_N - topDrops.length + i, dummy.matrix);
    shadeMesh.setMatrixAt(DROP_N - topDrops.length + i, zeroM);
    glintMesh.setMatrixAt(DROP_N - topDrops.length + i, zeroM);
  }
  dropMesh.instanceMatrix.needsUpdate = true;
  shadeMesh.instanceMatrix.needsUpdate = true;
  glintMesh.instanceMatrix.needsUpdate = true;

  // mist
  const mistK = smoothstep(0.35, 1.0, temp);
  mistMat.opacity = Math.min(1, mistK * 0.55);
  for (let i = 0; i < MIST_N; i++) {
    const s = mistSeed[i];
    const a2 = s.a + t * s.sp;
    const yy = ((s.y + t * s.sp * 0.8 + 1.8) % 3.6) - 1.8;
    const rr = s.rr + 0.05 * Math.sin(t * 1.3 + s.ph);
    mistPos[i * 3] = Math.cos(a2) * rr; mistPos[i * 3 + 1] = yy; mistPos[i * 3 + 2] = Math.sin(a2) * rr;
  }
  mistGeo.attributes.position.needsUpdate = true;

  // camera parallax
  camera.position.x += (state.mx * 0.32 - camera.position.x) * Math.min(1, dt * 3);
  camera.position.y += (-state.my * 0.22 - camera.position.y) * Math.min(1, dt * 3);
  camera.lookAt(0, 0, 0);

  // header + HUD (throttled)
  uiTick += dt;
  if (uiTick > 0.15) {
    uiTick = 0;
    if (dropOut) dropOut.textContent = String(visible);
  }

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// expose a tiny debug hook for automated screenshots
window.__noir = { state, setTemp: (v) => { if (frost) { frost.value = String(Math.round(v * 100)); frost.dispatchEvent(new Event('input', { bubbles: true })); } state.temp = v; state.tempT = v; }, renderer, scene, camera };
return window.__noir;
}
