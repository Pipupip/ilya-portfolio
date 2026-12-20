// ============================================================
//  HALO ONE — concept landing. Procedural Three.js ring speaker,
//  scroll-driven anchors, fabric / brushed metal / halo light.
// ============================================================
import * as THREE from '../three.module.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const isMobile = () => innerWidth <= 900;

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------
//  finishes (single source of truth for GL colours + CSS glows)
// ------------------------------------------------------------
const FIN = [
  {
    name: 'Graphite',
    metal: 0x7d8996, trim: 0x10151c, fabric: 0x3a4856, hub: 0x151b23, base: 0x1d2530, rear: 0x11161d,
    light: 0xffb057, aura: 0xff9d45, dust: 0xffb057,
    g1: 'rgba(255,176,87,.10)', g2: 'rgba(120,170,255,.05)',
  },
  {
    name: 'Ember',
    metal: 0xc97943, trim: 0x2c160c, fabric: 0x5e3a28, hub: 0x2c180d, base: 0x2b1c13, rear: 0x1a0f0a,
    light: 0xff7a3c, aura: 0xff6428, dust: 0xff8a4a,
    g1: 'rgba(255,122,60,.13)', g2: 'rgba(255,176,87,.04)',
  },
  {
    name: 'Glacier',
    metal: 0xc4cfda, trim: 0x1c2835, fabric: 0x405468, hub: 0x1b2530, base: 0x27333f, rear: 0x141c25,
    light: 0x9bd4ff, aura: 0x67b6ff, dust: 0xa6d8ff,
    g1: 'rgba(155,212,255,.11)', g2: 'rgba(255,255,255,.04)',
  },
];
const COLOR_KEYS = ['metal', 'trim', 'fabric', 'hub', 'base', 'rear', 'light', 'aura', 'dust'];
FIN.forEach(f => { f.col = {}; COLOR_KEYS.forEach(k => { f.col[k] = new THREE.Color(f[k]); }); });

// ------------------------------------------------------------
//  renderer / scene / camera
// ------------------------------------------------------------
const canvas = $('#gl');
let renderer = null;
try {
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) throw new Error('WebGL unavailable');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (!renderer.getContext()) throw new Error('WebGL context unavailable');
} catch (e) {
  // No WebGL: the interface (js/ui.js) stays fully usable and CSS shows a static speaker
  console.warn('Halo Audio: WebGL unavailable, using the static fallback.', e);
  document.documentElement.classList.add('gl-off');
  await new Promise(() => {}); // keep the module quietly suspended
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(innerWidth, innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
const FOV = 30, CAM_Z = 9.7, CAM_Y = 0.72;
const camera = new THREE.PerspectiveCamera(FOV, innerWidth / innerHeight, 0.1, 90);
camera.position.set(0, CAM_Y, CAM_Z);
camera.lookAt(0, -0.06, 0);
let halfH = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAM_Z;
let halfW = halfH * (innerWidth / innerHeight);

// ------------------------------------------------------------
//  procedural environment map (studio softboxes + amber floor bounce)
// ------------------------------------------------------------
function makeEnvTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#55657a'); gr.addColorStop(0.34, '#2d3a49'); gr.addColorStop(0.62, '#141b24'); gr.addColorStop(1, '#080b10');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  const blob = (x, y, rx, ry, col, a) => {
    g.save(); g.translate(x, y); g.scale(1, ry / rx);
    const rg = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    rg.addColorStop(0, `rgba(${col},${a})`); rg.addColorStop(0.45, `rgba(${col},${a * 0.45})`); rg.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = rg; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill(); g.restore();
  };
  // broad soft ambient wall
  blob(360, 190, 280, 150, '150,175,205', 0.30);
  blob(760, 180, 210, 140, '130,160,200', 0.22);
  // key softbox (upper left) + secondary cool window
  blob(170, 112, 190, 80, '255,244,228', 1.0);
  blob(170, 112, 92, 44, '255,250,240', 0.85);
  blob(560, 70, 130, 42, '225,238,255', 0.8);
  // tall strip lights -> crisp streaks on the ring
  blob(868, 235, 30, 150, '255,255,255', 0.85);
  blob(868, 235, 11, 108, '255,255,255', 0.98);
  blob(965, 200, 16, 120, '170,205,255', 0.55);
  blob(650, 250, 10, 90, '255,255,255', 0.5);
  blob(430, 300, 280, 34, '255,230,205', 0.28);
  // amber bounce from below + cool kicker
  blob(512, 470, 470, 120, '255,150,70', 0.82);
  blob(110, 420, 200, 80, '100,150,255', 0.38);
  blob(760, 40, 90, 26, '255,255,255', 0.7);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const pmrem = new THREE.PMREMGenerator(renderer);
const envSrc = makeEnvTexture();
scene.environment = pmrem.fromEquirectangular(envSrc).texture;
envSrc.dispose(); pmrem.dispose();

// ------------------------------------------------------------
//  procedural textures: brushed metal + woven acoustic fabric
// ------------------------------------------------------------
function makeBrushed() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const g = c.getContext('2d'); const r = mulberry32(77);
  g.fillStyle = '#8d8d8d'; g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 2800; i++) {
    const y = Math.floor(r() * 256), x = r() * 1024, len = 40 + r() * 300, a = r() * 0.24;
    g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    g.fillRect(x, y, len, 1);
    if (x + len > 1024) g.fillRect(x - 1024, y, len, 1);
  }
  for (let i = 0; i < 26; i++) {
    const y = Math.floor(r() * 256);
    g.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.08})`; g.fillRect(0, y, 1024, 1 + Math.floor(r() * 2));
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.5, 1);
  t.colorSpace = THREE.NoColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

function makeFabric() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d'); const r = mulberry32(909);
  g.fillStyle = '#7d7f84'; g.fillRect(0, 0, 512, 512);
  const N = 64, step = 512 / N;
  // warp (vertical) threads
  for (let i = 0; i < N; i++) {
    const x = i * step;
    const lg = g.createLinearGradient(x, 0, x + step, 0);
    lg.addColorStop(0, '#565a61'); lg.addColorStop(0.34, '#c9cbd0'); lg.addColorStop(0.64, '#b3b6bc'); lg.addColorStop(1, '#4b4f56');
    g.fillStyle = lg; g.fillRect(x, 0, step - 1, 512);
  }
  // weft (horizontal) threads over/under
  for (let j = 0; j < N; j++) {
    const y = j * step;
    for (let i = 0; i < N; i++) {
      const x = i * step;
      if (((i + j) & 1) === 0) {
        const lg = g.createLinearGradient(0, y, 0, y + step);
        lg.addColorStop(0, 'rgba(70,74,82,.55)'); lg.addColorStop(0.28, 'rgba(235,237,242,.82)');
        lg.addColorStop(0.62, 'rgba(196,200,208,.70)'); lg.addColorStop(1, 'rgba(52,56,64,.60)');
        g.fillStyle = lg; g.fillRect(x, y, step - 1, Math.ceil(step * 0.86));
      } else {
        g.fillStyle = 'rgba(38,42,50,.42)'; g.fillRect(x, y + step * 0.3, step - 1, step * 0.36);
      }
    }
  }
  // fibre speckle
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.06})`;
    g.fillRect(r() * 512, r() * 512, 1.4, 1.4);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3.5, 1.75);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

function makeRadialTex(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  stops.forEach(([p, col]) => gr.addColorStop(p, col));
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const brushed = makeBrushed();
const fabricTex = makeFabric();
const radialTex = makeRadialTex([[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,255,255,.55)'], [0.65, 'rgba(255,255,255,.12)'], [1, 'rgba(255,255,255,0)']]);
const shadowTex = makeRadialTex([[0, 'rgba(0,0,0,.94)'], [0.45, 'rgba(0,0,0,.58)'], [0.8, 'rgba(0,0,0,.15)'], [1, 'rgba(0,0,0,0)']]);

// ------------------------------------------------------------
//  materials (colours start on Graphite and lerp between finishes)
// ------------------------------------------------------------
const C = {};
COLOR_KEYS.forEach(k => { C[k] = FIN[0].col[k].clone(); });

const ringMat = new THREE.MeshPhysicalMaterial({
  color: C.metal, metalness: 1, roughness: 0.58, roughnessMap: brushed, bumpMap: brushed, bumpScale: 0.3,
  envMapIntensity: 2.1, clearcoat: 0.3, clearcoatRoughness: 0.3,
});
const trimMat = new THREE.MeshStandardMaterial({ color: C.trim, metalness: 1, roughness: 0.42, envMapIntensity: 0.9 });
const fabricMat = new THREE.MeshPhysicalMaterial({
  color: C.fabric, map: fabricTex, bumpMap: fabricTex, bumpScale: 1.4, roughness: 0.95, metalness: 0,
  envMapIntensity: 0.45, clearcoat: 0.04, clearcoatRoughness: 0.9,
  sheen: 0.8, sheenRoughness: 0.7, sheenColor: new THREE.Color(0x9aa7b8),
});
const hubMat = new THREE.MeshPhysicalMaterial({ color: C.hub, metalness: 1, roughness: 0.17, envMapIntensity: 1.7, clearcoat: 1, clearcoatRoughness: 0.08 });
const rearMat = new THREE.MeshStandardMaterial({ color: C.rear, metalness: 0.92, roughness: 0.46, envMapIntensity: 0.9 });
const baseMat = new THREE.MeshPhysicalMaterial({
  color: C.base, metalness: 1, roughness: 0.52, roughnessMap: brushed, clearcoat: 0.45, clearcoatRoughness: 0.3, envMapIntensity: 1.15,
});
const emissiveMat = new THREE.MeshBasicMaterial({ color: 0xffb057, toneMapped: false });
const hubLedMat = new THREE.MeshBasicMaterial({ color: 0xffb057, toneMapped: false });
const baseLedMat = new THREE.MeshBasicMaterial({ color: 0xffb057, toneMapped: false });
const haloMat = new THREE.MeshBasicMaterial({ color: 0xffb057, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });

// ------------------------------------------------------------
//  HALO ONE — geometry
// ------------------------------------------------------------
const speaker = new THREE.Group(); scene.add(speaker);
const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex, color: C.aura, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
aura.position.set(0, 0.0, -1.6); aura.scale.set(6.6, 6.6, 1); speaker.add(aura);

const floorGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex, color: C.aura, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }));
floorGlow.position.set(0, -2.36, -0.4); floorGlow.scale.set(4.9, 1.2, 1); speaker.add(floorGlow);

const shadow = new THREE.Sprite(new THREE.SpriteMaterial({ map: shadowTex, transparent: true, opacity: 0.6, depthWrite: false }));
shadow.position.set(0, -2.62, -0.55); shadow.scale.set(4.6, 0.95, 1); speaker.add(shadow);

// --- rotating assembly: ring, halo light, fabric core, hub, rear housing
const ringG = new THREE.Group(); speaker.add(ringG);
const RING_R = 1.52, TUBE = 0.36;
const ring = new THREE.Mesh(new THREE.TorusGeometry(RING_R, TUBE, 60, 260), ringMat); ringG.add(ring);
const trim = new THREE.Mesh(new THREE.TorusGeometry(RING_R, TUBE + 0.016, 40, 260), trimMat); ringG.add(trim);

// crossed inner light ring + soft additive bloom companion
const lightRing = new THREE.Mesh(new THREE.TorusGeometry(1.112, 0.043, 18, 200), emissiveMat); lightRing.position.z = 0.10; ringG.add(lightRing);
const haloRing = new THREE.Mesh(new THREE.TorusGeometry(1.112, 0.16, 18, 200), haloMat); haloRing.position.z = 0.06; ringG.add(haloRing);

// woven acoustic core
const core = new THREE.Mesh(new THREE.SphereGeometry(1.045, 96, 64), fabricMat);
core.scale.set(1, 1, 0.64); ringG.add(core);

// aluminium centre hub
const hubG = new THREE.Group(); hubG.position.z = 0.655; ringG.add(hubG);
const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.085, 72), hubMat);
hub.rotation.x = Math.PI / 2; hubG.add(hub);
const hubRing = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.019, 14, 84), hubLedMat); hubRing.position.z = 0.048; hubG.add(hubRing);
const hubDot = new THREE.Mesh(new THREE.CircleGeometry(0.05, 32), hubLedMat); hubDot.position.z = 0.047; hubG.add(hubDot);

// rear housing (reads when the ring turns)
const rear = new THREE.Mesh(new THREE.CylinderGeometry(0.985, 0.985, 0.40, 84), rearMat);
rear.rotation.x = Math.PI / 2; rear.position.z = -0.28; ringG.add(rear);

// dashed alignment guides, visible only in the exploded view
const guides = new THREE.Group(); guides.position.z = -0.12; ringG.add(guides);
const guideMats = [];
[2.02, 2.46, 2.92].forEach((rad) => {
  const pts = [];
  for (let i = 0; i <= 200; i++) { const a = (i / 200) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * rad, Math.sin(a) * rad, 0)); }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineDashedMaterial({ color: 0xffb057, dashSize: 0.085, gapSize: 0.075, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const loop = new THREE.Line(geo, mat); loop.computeLineDistances(); loop.renderOrder = 3;
  guides.add(loop); guideMats.push(mat);
});

// expanding sound-field rings (tied to volume)
const waves = [];
for (let i = 0; i < 3; i++) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xffb057, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(1.90, 0.009, 8, 200), mat);
  mesh.position.z = -0.06; mesh.renderOrder = 4; mesh.visible = false;
  ringG.add(mesh); waves.push(mesh);
}

// --- floating base plinth
const BASE_Y = -2.22;
const base = new THREE.Group(); base.position.y = BASE_Y; speaker.add(base);
const basePts = [
  [0.0, -0.27], [1.10, -0.27], [1.22, -0.255], [1.285, -0.21], [1.30, -0.14], [1.285, -0.065],
  [1.23, -0.005], [1.12, 0.022], [0.95, 0.03], [0.80, 0.018], [0.0, 0.018],
].map(([x, y]) => new THREE.Vector2(x, y));
const baseMesh = new THREE.Mesh(new THREE.LatheGeometry(basePts, 160), baseMat); base.add(baseMesh);
const baseLed = new THREE.Mesh(new THREE.TorusGeometry(1.205, 0.024, 12, 160), baseLedMat);
baseLed.rotation.x = Math.PI / 2; baseLed.position.y = -0.032; base.add(baseLed);
const baseTopRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.022, 14, 160), trimMat);
baseTopRing.rotation.x = Math.PI / 2; baseTopRing.position.y = 0.034; base.add(baseTopRing);

// --- drifting dust motes
const DUST_N = 90, dustPos = new Float32Array(DUST_N * 3), rndD = mulberry32(4242);
for (let i = 0; i < DUST_N; i++) {
  dustPos[i * 3] = (rndD() * 2 - 1) * 3.6;
  dustPos[i * 3 + 1] = (rndD() * 2 - 1) * 2.7 - 0.1;
  dustPos[i * 3 + 2] = (rndD() * 2 - 1) * 2.0 - 0.5;
}
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dustMat = new THREE.PointsMaterial({
  size: 0.055, map: radialTex, color: 0xffb057, transparent: true, opacity: 0.5, depthWrite: false,
  blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false,
});
const dust = new THREE.Points(dustGeo, dustMat); speaker.add(dust);

// ------------------------------------------------------------
//  studio lights
// ------------------------------------------------------------
const key = new THREE.DirectionalLight(0xfff2e0, 3.0); key.position.set(4, 5, 6); scene.add(key);
const fill = new THREE.DirectionalLight(0x9cc4ff, 1.35); fill.position.set(-5, 1.5, 4.5); scene.add(fill);
const rim = new THREE.DirectionalLight(0xffb057, 2.4); rim.position.set(-2, -3, -4); scene.add(rim);
const rim2 = new THREE.DirectionalLight(0xffffff, 1.4); rim2.position.set(5, 2, -5); scene.add(rim2);
const pLight = new THREE.PointLight(0xffb057, 8, 7, 2); pLight.position.set(0, 0.15, 1.5); scene.add(pLight);

// ------------------------------------------------------------
//  scroll anchors
// ------------------------------------------------------------
const entries = $$('.gl-space').map((el) => {
  const sec = el.closest('section');
  const num = (k) => (el.dataset[k] !== undefined && el.dataset[k] !== '' ? +el.dataset[k] : null);
  return {
    el, sec, mode: el.dataset.glAnchor || 'center',
    x: num('glX') ?? 0, y: num('glY') ?? 0, s: num('glS') ?? 0.85, face: num('glFace') ?? 0, expl: num('glExplode') ?? 0,
    mx: num('glMx'), my: num('glMy'), ms: num('glMs'), mface: num('glMface'), mexpl: num('glMexplode'),
  };
}).filter(e => e.sec);

function measure() {
  entries.forEach(e => {
    const r = e.sec.getBoundingClientRect();
    const top = r.top + window.scrollY;
    e.posM = top + innerHeight * 0.5;
    e.posD = e.mode === 'view' ? top + innerHeight * 0.45 : top + r.height * 0.5;
  });
}

const state = {
  time: 0, p: 0, pTarget: 0, mx: 0, my: 0, mxT: 0, myT: 0,
  level: 0.72, levelT: 0.72, explode: 0, finish: 0,
};

function computeTarget() {
  const n = entries.length; if (!n) return;
  const pos = window.scrollY + innerHeight * 0.5;
  const key = isMobile() ? 'posM' : 'posD';
  if (pos <= entries[0][key]) { state.pTarget = 0; return; }
  if (pos >= entries[n - 1][key]) { state.pTarget = n - 1; return; }
  for (let i = 0; i < n - 1; i++) {
    const a = entries[i][key], b = entries[i + 1][key];
    if (pos >= a && pos < b) {
      const u = (pos - a) / Math.max(1, b - a);
      state.pTarget = i + u * u * (3 - 2 * u);
      return;
    }
  }
  state.pTarget = n - 1;
}

// ------------------------------------------------------------
//  pointer parallax input (cursor visuals + all UI live in js/ui.js)
// ------------------------------------------------------------
addEventListener('pointermove', (e) => {
  state.mxT = (e.clientX / innerWidth) * 2 - 1;
  state.myT = (e.clientY / innerHeight) * 2 - 1;
});

// ------------------------------------------------------------
//  resize / observers
// ------------------------------------------------------------
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  halfH = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAM_Z;
  halfW = halfH * camera.aspect;
  measure(); computeTarget();
  state.p = state.pTarget;
}
addEventListener('resize', resize);
addEventListener('scroll', computeTarget, { passive: true });
measure(); computeTarget(); state.p = state.pTarget;
// adopt the interface state (finish / volume) that js/ui.js already wired
const uiState = window.__haloUI;
if (uiState) {
  if (typeof uiState.finish === 'number') state.finish = uiState.finish;
  if (typeof uiState.levelT === 'number') { state.levelT = uiState.levelT; state.level = uiState.levelT; }
}
if (typeof ResizeObserver !== 'undefined') {
  let rt = 0;
  new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { measure(); computeTarget(); }, 120); }).observe(document.body);
}
addEventListener('load', () => { measure(); computeTarget(); });
setTimeout(() => { measure(); computeTarget(); }, 400);

// ------------------------------------------------------------
//  render loop
// ------------------------------------------------------------
const TMP = new THREE.Color();
let last = performance.now(), glLost = false;

// WebGL context loss: show the static CSS speaker and keep the page usable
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
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
  state.time += dt; const t = state.time;

  // smoothed inputs
  state.p += (state.pTarget - state.p) * Math.min(1, dt * 7);
  const kIn = Math.min(1, dt * 3.6);
  state.mx += (state.mxT - state.mx) * kIn;
  state.my += (state.myT - state.my) * kIn;
  state.level += (state.levelT - state.level) * Math.min(1, dt * 5);

  // anchor interpolation
  const n = entries.length;
  const rob = isMobile();
  const pp = clamp(state.p, 0, n - 1);
  const i0 = Math.min(n - 2, Math.floor(pp));
  const kk = clamp(pp - i0, 0, 1);
  const a = entries[i0], b = entries[i0 + 1];
  const fld = (k, mk) => {
    const av = rob && a[mk] != null ? a[mk] : a[k];
    const bv = rob && b[mk] != null ? b[mk] : b[k];
    return lerp(av, bv, kk);
  };
  const ax = fld('x', 'mx'), ay = fld('y', 'my'), as = fld('s', 'ms');
  const aexpl = fld('expl', 'mexpl');
  // every section is one full turntable revolution: face angle at the anchor is preserved
  const SPIN = Math.PI * 2;
  const faceA = rob && a.mface != null ? a.mface : a.face;
  const faceB = rob && b.mface != null ? b.mface : b.face;
  const yaw = lerp(faceA + i0 * SPIN, faceB + (i0 + 1) * SPIN, kk) + Math.sin(t * 0.5) * 0.08 + state.mx * 0.24;

  state.explode += (aexpl - state.explode) * Math.min(1, dt * 5);
  const ex = state.explode, lvl = state.level;

  // finish colour lerp
  const kf = Math.min(1, dt * 5.5);
  const tf = FIN[state.finish].col;
  COLOR_KEYS.forEach(k => { C[k].lerp(tf[k], kf); });

  // place + rotate product. Between two chapters the speaker folds down to a
  // small pivot in the seam of the two sections, spins across to the next side
  // and opens up again — so it never drags over the copy while you scroll.
  const travel = Math.sin(Math.PI * kk);
  const asEff = as * (1 - (rob ? 0.46 : 0.68) * travel);
  const bob = Math.sin(t * 1.05) * 0.035;
  speaker.position.set(ax * halfW + state.mx * 0.10, ay * halfH + bob - state.my * 0.07, 0);
  speaker.scale.setScalar(asEff);
  ringG.rotation.y = yaw;
  ringG.rotation.x = 0.075 + Math.sin(t * 0.62) * 0.016 + state.my * 0.09;
  ringG.rotation.z = Math.sin(t * 0.37) * 0.018;

  // exploded-view motion
  const breathe = 1 + 0.007 * Math.sin(t * 2.5) * (0.4 + lvl);
  core.position.z = 0.92 * ex;
  core.scale.set(breathe, breathe, 0.64 * breathe);
  hubG.position.z = 0.655 + 1.36 * ex;
  rear.position.z = -0.28 - 0.86 * ex;
  const lrS = 1 + 0.10 * ex + 0.012 * Math.sin(t * 2.6);
  lightRing.position.z = 0.10 - 0.42 * ex; lightRing.scale.setScalar(lrS);
  haloRing.position.z = 0.06 - 0.42 * ex; haloRing.scale.setScalar(lrS * (1 + 0.022 * Math.sin(t * 1.9)));
  const rs = 1 + 0.065 * ex;
  ring.scale.setScalar(rs); trim.scale.setScalar(rs);
  base.position.y = BASE_Y - 0.22 * ex;
  floorGlow.position.y = -2.36 - 0.12 * ex;
  shadow.position.y = -2.62 - 0.07 * ex;
  guides.rotation.z = t * 0.10;
  guideMats.forEach((m, i) => { m.opacity = ex * (i === 1 ? 0.42 : 0.26); m.color.copy(C.light); });
  guides.visible = ex > 0.01;

  // materials
  ringMat.color.copy(C.metal); trimMat.color.copy(C.trim); fabricMat.color.copy(C.fabric);
  hubMat.color.copy(C.hub); rearMat.color.copy(C.rear); baseMat.color.copy(C.base);
  fabricMat.sheenColor.copy(TMP.copy(C.fabric).lerp(C.light, 0.35));

  const fl = 0.58 + lvl * 0.66 + 0.05 * Math.sin(t * 2.6);
  emissiveMat.color.copy(C.light).multiplyScalar(fl);
  hubLedMat.color.copy(C.light).multiplyScalar(0.85 + lvl * 0.45);
  baseLedMat.color.copy(C.light).multiplyScalar(0.42 + lvl * 0.52 + 0.04 * Math.sin(t * 1.8));
  haloMat.color.copy(C.light); haloMat.opacity = (0.08 + lvl * 0.22) * (0.85 + 0.15 * Math.sin(t * 2.0));
  haloRing.visible = haloMat.opacity > 0.005;
  pLight.color.copy(C.light); pLight.intensity = 2.2 + lvl * 5.5;

  aura.material.color.copy(C.aura);
  aura.material.opacity = (0.24 + lvl * 0.40) * (1 - 0.7 * ex);
  aura.scale.set(6.3 + lvl * 1.1 + 0.12 * Math.sin(t * 1.3) * lvl, 6.3 + lvl * 1.1, 1);
  floorGlow.material.color.copy(C.aura);
  floorGlow.material.opacity = (0.16 + lvl * 0.30) * (1 - 0.5 * ex);
  dustMat.color.copy(C.dust); dustMat.opacity = 0.30 + lvl * 0.34;
  dust.rotation.y = t * 0.055; dust.rotation.z = Math.sin(t * 0.2) * 0.04;

  // expanding sound-field rings
  const wSpeed = 0.16 + lvl * 0.24;
  waves.forEach((w, i) => {
    const ph = (t * wSpeed + i / 3) % 1;
    const sc = 0.96 + ph * 0.54;
    w.scale.set(sc, sc, 1);
    w.material.color.copy(C.light);
    w.material.opacity = Math.pow(1 - ph, 2.2) * 0.42 * (0.2 + lvl * 0.8) * (1 - 0.65 * ex);
    w.visible = w.material.opacity > 0.003;
  });

  // camera: gentle parallax drift
  const kC = Math.min(1, dt * 3);
  camera.position.x += (state.mx * 0.34 - camera.position.x) * kC;
  camera.position.y += (CAM_Y - state.my * 0.22 - camera.position.y) * kC;
  camera.lookAt(0, -0.06, 0);

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// debug hook for automated screenshots / QA
document.documentElement.classList.remove('gl-off');
window.__haloReady = true;
window.__halo = {
  entries, state,
  setFinish: (i) => { if (window.__haloUI) window.__haloUI.setFinish(i); },
  jump(i) {
    const e = entries[clamp(i | 0, 0, entries.length - 1)]; if (!e) return;
    window.scrollTo(0, (isMobile() ? e.posM : e.posD) - innerHeight / 2);
    computeTarget(); state.p = state.pTarget;
  },
  renderer, scene, camera, measure, computeTarget,
};
