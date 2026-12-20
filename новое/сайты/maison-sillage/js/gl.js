import * as THREE from '../three.module.js';

// ============================================================
//  MAISON SILLAGE — procedural flacon (Three.js)
//  Concept: "Le flacon reste, le sillage voyage."
//  Scroll no longer scrubs the bottle around the page. Each section
//  is an editorial chapter: scrolling triggers a film-style cut
//  (soft veil + gold light line), and the flacon is restaged in the
//  new frame. Inside a chapter it simply lives: it floats, leans,
//  is inspected, pushes in like a dolly shot, swirls on demand and
//  trails ribbons of scented light while changing liquid and label.
// ============================================================
const canvas = document.getElementById('gl');
// static CSS flacon shown when WebGL is unavailable or the context is lost
function showGlFallback() {
  document.documentElement.classList.add('gl-off');
  if (!document.querySelector('.gl-fallback')) {
    const d = document.createElement('div');
    d.className = 'gl-fallback'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<i></i><b></b>';
    document.body.appendChild(d);
  }
}
function hideGlFallback() { document.documentElement.classList.remove('gl-off'); }

let renderer;
try {
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) throw new Error('WebGL unavailable');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (!renderer.getContext()) throw new Error('WebGL context unavailable');
} catch (e) {
  console.warn('WebGL unavailable', e);
  showGlFallback();
  window.__sillage = null;
}
if (renderer) init();

function init() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const scene = new THREE.Scene();
  const FOV = 30, CAM_Z = 9.4;
  const camera = new THREE.PerspectiveCamera(FOV, innerWidth / innerHeight, 0.1, 80);
  camera.position.set(0, 0, CAM_Z);

  // ---------- procedural environment (champagne studio) ----------
  function makeEnvTexture() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    const g = c.getContext('2d');
    let gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#3d362d'); gr.addColorStop(0.36, '#1c1712'); gr.addColorStop(0.62, '#0d0a08'); gr.addColorStop(1, '#070605');
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
    const blob = (x, y, rx, ry, col, a) => {
      g.save(); g.translate(x, y); g.scale(1, ry / rx);
      const rg = g.createRadialGradient(0, 0, 0, 0, 0, rx);
      rg.addColorStop(0, `rgba(${col},${a})`); rg.addColorStop(0.45, `rgba(${col},${a * 0.42})`); rg.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = rg; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill(); g.restore();
    };
    // warm softboxes
    blob(170, 110, 180, 76, '255,236,206', 0.72);
    blob(520, 78, 120, 40, '255,222,184', 0.6);
    blob(430, 300, 290, 30, '255,228,196', 0.22);
    // tall strip lights -> crisp vertical streaks on glass & gold
    blob(886, 248, 24, 156, '255,246,232', 0.92);
    blob(886, 248, 8, 116, '255,255,255', 0.96);
    blob(642, 252, 17, 124, '255,238,212', 0.74);
    blob(642, 252, 6, 92, '255,255,255', 0.82);
    blob(760, 66, 70, 24, '255,255,255', 0.7);
    // cool kicker from the left
    blob(64, 262, 15, 128, '176,206,255', 0.5);
    // amber bounce from below
    blob(512, 474, 470, 128, '255,168,80', 0.62);
    blob(110, 432, 210, 88, '255,148,66', 0.42);
    blob(902, 448, 190, 78, '255,128,60', 0.4);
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

  // ============================================================
  //  label texture (cream paper, gold frame, guilloché rosette)
  // ============================================================
  const SERIF = '"Palatino Linotype","Book Antiqua",Palatino,Georgia,serif';
  const SANS = '"Segoe UI",Arial,sans-serif';
  const LABELS = {
    house: { num: 'N° 00', title: 'Sillage', note: 'EAU DE PARFUM' },
    fumee: { num: 'N° 01', title: 'Fumée Dorée', note: 'AMBRE · IRIS · VÉTIVER' },
    rose: { num: 'N° 02', title: 'Rose Cuir', note: 'ROSE · SAFRAN · CUIR' },
    iris: { num: 'N° 03', title: 'Iris de Minuit', note: 'IRIS · VIOLETTE · BOIS FROIDS' },
  };
  function drawSpaced(g, txt, cx, y, sp) {
    const chars = [...txt], ws = chars.map(ch => g.measureText(ch).width);
    const total = ws.reduce((a, b) => a + b, 0) + sp * (chars.length - 1);
    let x = cx - total / 2; g.textAlign = 'left';
    chars.forEach((ch, i) => { g.fillText(ch, x, y); x += ws[i] + sp; });
  }
  function roundRectPath(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function makeLabel(def) {
    const W = 720, H = 900;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.save();
    roundRectPath(g, 8, 8, W - 16, H - 16, 30); g.clip();
    // paper
    let pg = g.createLinearGradient(0, 0, 0, H);
    pg.addColorStop(0, '#f4eee2'); pg.addColorStop(0.5, '#ece2d1'); pg.addColorStop(1, '#e2d5bf');
    g.fillStyle = pg; g.fillRect(0, 0, W, H);
    // paper fibres
    const rnd = mulberry32(def.title.length * 97 + 13);
    for (let i = 0; i < 520; i++) {
      g.strokeStyle = rnd() > 0.5 ? `rgba(120,96,60,${0.03 + rnd() * 0.05})` : `rgba(255,255,255,${0.05 + rnd() * 0.08})`;
      g.lineWidth = 1;
      const x = rnd() * W, y = rnd() * H, a = rnd() * Math.PI, l = 4 + rnd() * 14;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    // warm vignette at edges
    const vg = g.createLinearGradient(0, 0, W, 0);
    vg.addColorStop(0, 'rgba(96,68,30,.20)'); vg.addColorStop(0.12, 'rgba(96,68,30,0)');
    vg.addColorStop(0.88, 'rgba(96,68,30,0)'); vg.addColorStop(1, 'rgba(96,68,30,.22)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    // double frame
    g.strokeStyle = 'rgba(160,124,66,.75)'; g.lineWidth = 3; roundRectPath(g, 26, 26, W - 52, H - 52, 20); g.stroke();
    g.strokeStyle = 'rgba(160,124,66,.38)'; g.lineWidth = 1.5; roundRectPath(g, 40, 40, W - 80, H - 80, 14); g.stroke();

    g.textBaseline = 'middle';
    // house
    g.fillStyle = '#3f2f1e'; g.font = `600 30px ${SANS}`;
    drawSpaced(g, 'MAISON SILLAGE', W / 2, 104, 8.5);
    // ornament
    g.strokeStyle = 'rgba(150,112,56,.9)'; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(W / 2 - 138, 146); g.lineTo(W / 2 - 18, 146); g.moveTo(W / 2 + 18, 146); g.lineTo(W / 2 + 138, 146); g.stroke();
    g.save(); g.translate(W / 2, 146); g.rotate(Math.PI / 4); g.fillStyle = '#9c7238'; g.fillRect(-8, -8, 16, 16); g.restore();
    // number
    g.fillStyle = '#8f6c3a'; g.font = `italic 400 42px ${SERIF}`; g.textAlign = 'center';
    g.fillText(def.num, W / 2, 216);
    // title (auto-fit)
    let size = 124;
    do { g.font = `italic 400 ${size}px ${SERIF}`; size -= 3; } while (g.measureText(def.title).width > 600 && size > 60);
    g.fillStyle = '#170f09';
    g.fillText(def.title, W / 2, 336);
    // rule
    g.strokeStyle = 'rgba(28,20,13,.55)'; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(W / 2 - 44, 420); g.lineTo(W / 2 + 44, 420); g.stroke();
    // descriptor
    g.fillStyle = '#231911'; g.font = `700 32px ${SANS}`;
    drawSpaced(g, 'EAU DE PARFUM', W / 2, 474, 10);
    g.fillStyle = '#6b5334'; g.font = `700 22px ${SANS}`;
    drawSpaced(g, def.note, W / 2, 522, 5);

    // guilloché rosette
    g.save(); g.translate(W / 2, 668);
    g.strokeStyle = 'rgba(150,112,56,.34)';
    for (let r = 0; r < 4; r++) { g.lineWidth = r === 0 ? 2 : 1.2; g.beginPath(); g.arc(0, 0, 40 + r * 26, 0, Math.PI * 2); g.stroke(); }
    for (let i = 0; i < 48; i++) {
      const a = i / 48 * Math.PI * 2;
      g.lineWidth = i % 4 === 0 ? 1.6 : 0.9;
      g.strokeStyle = `rgba(150,112,56,${i % 4 === 0 ? 0.42 : 0.24})`;
      g.beginPath(); g.moveTo(Math.cos(a) * 46, Math.sin(a) * 46); g.lineTo(Math.cos(a) * 142, Math.sin(a) * 142); g.stroke();
    }
    g.strokeStyle = 'rgba(150,112,56,.42)'; g.lineWidth = 1.4;
    for (let r = 0; r < 3; r++) { g.beginPath(); g.arc(0, 0, 62 + r * 28, 0, Math.PI * 2); g.stroke(); }
    // monogram
    g.fillStyle = 'rgba(28,20,13,.82)'; g.font = `italic 400 104px ${SERIF}`; g.fillText('S', 2, -8);
    g.restore();

    // footer
    g.fillStyle = '#3f2f1e'; g.font = `700 23px ${SANS}`;
    drawSpaced(g, 'GRASSE — PARIS · 50 ML', W / 2, 846, 5.5);
    g.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return tex;
  }
  const labelTex = {};
  for (const k in LABELS) labelTex[k] = makeLabel(LABELS[k]);

  // ============================================================
  //  flacon geometry (unchanged silhouette: glass, juice, gold, label)
  // ============================================================
  const rig = new THREE.Group();          // staging, float, entrance, swirl
  scene.add(rig);
  const bottle = new THREE.Group();       // pose: yaw / pitch / roll
  bottle.position.y = -0.45;              // centre the object around rig y=0
  rig.add(bottle);

  const pts = arr => arr.map(([x, y]) => new THREE.Vector2(x, y));

  // --- glass shell (outer profile, bottom -> top)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1a1510, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.30, depthWrite: false,
    envMapIntensity: 2.9, clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1.0,
  });
  // back (inside) wall — grazing reflections at the silhouette make the glass read thick
  const glassBackMat = new THREE.MeshPhysicalMaterial({
    color: 0x2e2418, metalness: 0, roughness: 0.10, transparent: true, opacity: 0.20, depthWrite: false,
    envMapIntensity: 2.4, clearcoat: 0.8, clearcoatRoughness: 0.08, side: THREE.BackSide,
  });
  const PROFILE = [
    [0.000, -1.740], [0.520, -1.740], [0.740, -1.734], [0.850, -1.700], [0.928, -1.620], [0.972, -1.500],
    [0.990, -1.360], [0.996, -1.000], [1.000, -0.400], [1.000, 0.250], [0.996, 0.660], [0.982, 0.800],
    [0.952, 0.930], [0.900, 1.040], [0.820, 1.130], [0.710, 1.200], [0.570, 1.252], [0.430, 1.296],
    [0.340, 1.340], [0.298, 1.410], [0.286, 1.520], [0.286, 1.660], [0.306, 1.700], [0.330, 1.740],
    [0.330, 1.800], [0.302, 1.836], [0.268, 1.836],
  ];
  const glass = new THREE.Mesh(new THREE.LatheGeometry(pts(PROFILE), 144), glassMat);
  glass.renderOrder = 2;
  bottle.add(glass);
  const glassBack = new THREE.Mesh(new THREE.LatheGeometry(pts(PROFILE), 144), glassBackMat);
  glassBack.renderOrder = 1;
  bottle.add(glassBack);

  // --- inner back wall (thin second glass layer so the silhouette reads thick)
  const glassInner = new THREE.Mesh(new THREE.LatheGeometry(pts([
    [0.000, -1.640], [0.480, -1.640], [0.690, -1.632], [0.790, -1.596], [0.862, -1.520], [0.902, -1.420],
    [0.925, -1.300], [0.932, -1.000], [0.936, -0.400], [0.936, 0.250], [0.932, 0.640],
  ]), 112), new THREE.MeshPhysicalMaterial({
    color: 0xfff6e8, metalness: 0, roughness: 0.06, transparent: true, opacity: 0.10, depthWrite: false,
    envMapIntensity: 0.9, side: THREE.BackSide,
  }));
  bottle.add(glassInner);

  // --- liquid
  const liquidMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9953a, roughness: 0.14, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.05,
    emissive: 0xd9953a, emissiveIntensity: 0.24, envMapIntensity: 0.95,
    sheen: 0.5, sheenColor: new THREE.Color(0xffe2b8), sheenRoughness: 0.4,
  });
  const liquid = new THREE.Mesh(new THREE.LatheGeometry(pts([
    [0.000, -1.648], [0.470, -1.648], [0.680, -1.640], [0.780, -1.604], [0.850, -1.530], [0.892, -1.430],
    [0.912, -1.310], [0.920, -1.000], [0.924, -0.400], [0.924, 0.200], [0.918, 0.500], [0.900, 0.565],
    [0.800, 0.575], [0.560, 0.578], [0.000, 0.580],
  ]), 128), liquidMat);
  bottle.add(liquid);
  // thin meniscus highlight where the liquid meets the air
  const meniscus = new THREE.Mesh(new THREE.TorusGeometry(0.905, 0.012, 8, 128),
    new THREE.MeshBasicMaterial({ color: 0xfff0d2, transparent: true, opacity: 0.55, depthWrite: false }));
  meniscus.rotation.x = Math.PI / 2; meniscus.position.y = 0.578; bottle.add(meniscus);

  // inner glow light (coloured by the scent)
  const innerLight = new THREE.PointLight(0xffb45c, 2.4, 6, 2); innerLight.position.set(0, -0.35, 0.55); bottle.add(innerLight);

  // --- gold: collar, fluted cap, crown
  const gold = new THREE.MeshStandardMaterial({ color: 0xd9b168, metalness: 1, roughness: 0.2, envMapIntensity: 1.55 });
  const goldDeep = new THREE.MeshStandardMaterial({ color: 0xb58b47, metalness: 1, roughness: 0.34, envMapIntensity: 1.3 });
  const goldBright = new THREE.MeshStandardMaterial({ color: 0xf3d896, metalness: 1, roughness: 0.12, envMapIntensity: 1.7 });
  // collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.332, 0.044, 20, 96), gold);
  collar.rotation.x = Math.PI / 2; collar.position.y = 1.792; bottle.add(collar);
  const collar2 = new THREE.Mesh(new THREE.CylinderGeometry(0.352, 0.352, 0.05, 72), goldDeep);
  collar2.position.y = 1.84; bottle.add(collar2);
  // cap body
  const cap = new THREE.Mesh(new THREE.LatheGeometry(pts([
    [0.352, 1.855], [0.392, 1.868], [0.404, 1.905], [0.408, 2.020], [0.408, 2.400], [0.402, 2.505],
    [0.378, 2.570], [0.320, 2.612], [0.230, 2.634], [0.120, 2.642], [0.000, 2.644],
  ]), 144), gold);
  bottle.add(cap);
  // fluting (44 slender rods) — catches the strip lights like guilloché
  const FL = 44;
  const fluteGeo = new THREE.CylinderGeometry(0.030, 0.030, 0.50, 10);
  const flutes = new THREE.InstancedMesh(fluteGeo, gold, FL);
  const dm = new THREE.Object3D();
  for (let i = 0; i < FL; i++) {
    const a = i / FL * Math.PI * 2;
    dm.position.set(Math.cos(a) * 0.402, 2.215, Math.sin(a) * 0.402);
    dm.rotation.y = -a; dm.updateMatrix(); flutes.setMatrixAt(i, dm.matrix);
  }
  bottle.add(flutes);
  // cap rims + crown
  const capBase = new THREE.Mesh(new THREE.TorusGeometry(0.414, 0.026, 16, 128), goldBright);
  capBase.rotation.x = Math.PI / 2; capBase.position.y = 1.893; bottle.add(capBase);
  const capTop = new THREE.Mesh(new THREE.TorusGeometry(0.398, 0.024, 16, 128), goldBright);
  capTop.rotation.x = Math.PI / 2; capTop.position.y = 2.528; bottle.add(capTop);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.33, 0.035, 96), goldDeep);
  crown.position.y = 2.628; bottle.add(crown);
  const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.014, 12, 96), goldBright);
  crownRing.rotation.x = Math.PI / 2; crownRing.position.y = 2.648; bottle.add(crownRing);
  const crownGem = new THREE.Mesh(new THREE.SphereGeometry(0.075, 32, 20), goldBright);
  crownGem.scale.y = 0.42; crownGem.position.y = 2.656; bottle.add(crownGem);

  // --- curved paper label
  const labelMat = new THREE.MeshStandardMaterial({
    map: labelTex.house, transparent: true, roughness: 0.66, metalness: 0.02, envMapIntensity: 0.55,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const THETA = 0.98;
  const label = new THREE.Mesh(new THREE.CylinderGeometry(1.014, 1.014, 1.25, 48, 1, true, -THETA / 2, THETA), labelMat);
  label.position.y = -0.04; label.renderOrder = 4; bottle.add(label);

  // ============================================================
  //  lights
  // ============================================================
  const keyL = new THREE.DirectionalLight(0xfff0da, 2.5); keyL.position.set(4, 5, 6); scene.add(keyL);
  const fillL = new THREE.DirectionalLight(0xbcd4ff, 1.0); fillL.position.set(-5, 1.5, 4); scene.add(fillL);
  const rimL = new THREE.DirectionalLight(0xffc27a, 2.2); rimL.position.set(-2, -2.5, -5); scene.add(rimL);
  const rimL2 = new THREE.DirectionalLight(0xffffff, 1.1); rimL2.position.set(5, 2, -5); scene.add(rimL2);
  // travelling glint — sweeps around the glass during swirls and chapter cuts
  const glint = new THREE.PointLight(0xffd9a8, 0.7, 9, 2); glint.position.set(2.2, 1.2, 2.4); scene.add(glint);

  // ============================================================
  //  aura, backdrop shade, gold dust
  // ============================================================
  function radialSprite(stops, size = 256) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'); const rg = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(([o, col]) => rg.addColorStop(o, col));
    g.fillStyle = rg; g.fillRect(0, 0, size, size);
    const t = new THREE.CanvasTexture(c); return t;
  }
  const auraTex = radialSprite([[0, 'rgba(255,255,255,1)'], [0.28, 'rgba(255,255,255,.5)'], [0.62, 'rgba(255,255,255,.13)'], [1, 'rgba(255,255,255,0)']]);
  const auraMat = new THREE.SpriteMaterial({ map: auraTex, color: 0xffb35e, transparent: true, opacity: 0.24, depthWrite: false, blending: THREE.AdditiveBlending });
  const aura = new THREE.Sprite(auraMat); aura.position.z = -2.6; scene.add(aura);

  const shadeTex = radialSprite([[0, 'rgba(0,0,0,.72)'], [0.5, 'rgba(0,0,0,.36)'], [1, 'rgba(0,0,0,0)']]);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadeTex, transparent: true, depthWrite: false, opacity: 0.9 }));
  shade.position.z = -1.4; scene.add(shade);

  // gold dust
  const DUST_N = 120;
  const dustPos = new Float32Array(DUST_N * 3);
  const dustSeed = [];
  const rndP = mulberry32(90210);
  for (let i = 0; i < DUST_N; i++) {
    dustSeed.push({
      a: rndP() * Math.PI * 2, rr: 1.25 + rndP() * 2.3, y: -2.4 + rndP() * 4.8, sp: 0.03 + rndP() * 0.10,
      wob: rndP() * 6.28, sz: 0.5 + rndP() * 1.3,
    });
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustTex = radialSprite([[0, 'rgba(255,244,220,1)'], [0.3, 'rgba(255,214,150,.6)'], [1, 'rgba(255,180,90,0)']], 64);
  const dustMat = new THREE.PointsMaterial({ color: 0xffdca6, map: dustTex, size: 0.075, sizeAttenuation: true, transparent: true, opacity: 0.62, depthWrite: false, blending: THREE.AdditiveBlending });
  const dust = new THREE.Points(dustGeo, dustMat); dust.frustumCulled = false; scene.add(dust);

  // ============================================================
  //  scents / palette
  // ============================================================
  const SCENTS = {
    house: { liquid: 0xcf8a30, glow: 0xffb45c, aura: 0xff9f4d },
    fumee: { liquid: 0xc9822a, glow: 0xffb04a, aura: 0xff9a44 },
    rose: { liquid: 0x9e2438, glow: 0xff5d74, aura: 0xff4d68 },
    iris: { liquid: 0x463a9e, glow: 0x8f80ff, aura: 0x7466ff },
  };
  const target = {
    liquid: new THREE.Color(SCENTS.house.liquid), glow: new THREE.Color(SCENTS.house.glow), aura: new THREE.Color(SCENTS.house.aura),
  };
  const cur = { liquid: target.liquid.clone(), glow: target.glow.clone(), aura: target.aura.clone() };
  const WHITE = new THREE.Color(0xffffff);

  // ============================================================
  //  "sillage" — ribbons of scented light orbiting the flacon
  //  (replaces Halo's flat sound rings: long calligraphic trails)
  // ============================================================
  const ribbonG = new THREE.Group(); rig.add(ribbonG);
  const trailDefs = [
    {
      // grand spiral from base to shoulder
      speed: 0.17, phase: 0.4, tilt: 0.05, strength: 1.0,
      pts: (u) => {
        const a = 0.62 + u * Math.PI * 2 * 1.12;
        const r = 1.24 + 0.24 * Math.sin(u * Math.PI) + 0.06 * Math.sin(u * Math.PI * 3);
        return [Math.cos(a) * r, -1.62 + u * 3.48, Math.sin(a) * r * 0.86];
      },
    },
    {
      // counter-spiral drifting the other way
      speed: -0.115, phase: 2.2, tilt: -0.04, strength: 0.78,
      pts: (u) => {
        const a = 3.35 - u * Math.PI * 2 * 0.82;
        const r = 1.60 - 0.22 * Math.sin(u * Math.PI);
        return [Math.cos(a) * r, -1.28 + u * 3.05, Math.sin(a) * r * 0.86];
      },
    },
    {
      // low swirl around the foot
      speed: 0.235, phase: 4.1, tilt: 0.02, strength: 0.62,
      pts: (u) => {
        const a = 2.55 + u * Math.PI * 1.22;
        const r = 1.44 + 0.24 * Math.sin(u * Math.PI);
        return [Math.cos(a) * r, -1.84 + u * 0.72 + 0.10 * Math.sin(u * Math.PI * 2), Math.sin(a) * r * 0.86];
      },
    },
  ];
  const trails = trailDefs.map((def) => {
    const p = [], N = 16;
    for (let i = 0; i < N; i++) { const q = def.pts(i / (N - 1)); p.push(new THREE.Vector3(q[0], q[1], q[2])); }
    const curve = new THREE.CatmullRomCurve3(p, false, 'centripetal', 0.5);
    const g = new THREE.Group();
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffe8c4, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const bloomMat = new THREE.MeshBasicMaterial({ color: 0xffb057, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const core = new THREE.Mesh(new THREE.TubeGeometry(curve, 150, 0.011, 6, false), coreMat);
    const bloom = new THREE.Mesh(new THREE.TubeGeometry(curve, 110, 0.058, 6, false), bloomMat);
    core.renderOrder = 7; bloom.renderOrder = 6;
    core.frustumCulled = false; bloom.frustumCulled = false;
    g.add(bloom, core); ribbonG.add(g);
    return { g, core, bloom, coreMat, bloomMat, speed: def.speed, phase: def.phase, tilt: def.tilt, strength: def.strength };
  });

  // ============================================================
  //  chapter moods — each section has its own micro-choreography
  //  (no scroll-scrubbed turns; the flacon acts inside the frame)
  // ============================================================
  const MODES = {
    float:   { pitch: 0.020, roll: 0.000, yawSway: 0.065, rollSway: 0.012, rollSpeed: 0.55, bob: 0.060, bobSpeed: 0.95, trail: 0.22, nod: 0.000 },
    lean:    { pitch: 0.035, roll: -0.085, yawSway: 0.048, rollSway: 0.020, rollSpeed: 0.62, bob: 0.042, bobSpeed: 0.85, trail: 0.26, nod: 0.000 },
    ribbon:  { pitch: 0.045, roll: 0.015, yawSway: 0.100, rollSway: 0.018, rollSpeed: 0.55, bob: 0.046, bobSpeed: 1.05, trail: 1.00, nod: 0.000 },
    rise:    { pitch: 0.015, roll: 0.000, yawSway: 0.055, rollSway: 0.014, rollSpeed: 0.50, bob: 0.055, bobSpeed: 0.80, trail: 0.55, nod: 0.000 },
    dolly:   { pitch: 0.028, roll: 0.008, yawSway: 0.060, rollSway: 0.016, rollSpeed: 0.52, bob: 0.038, bobSpeed: 0.90, trail: 0.42, nod: 0.035 },
    inspect: { pitch: 0.020, roll: 0.000, yawSway: 0.075, rollSway: 0.085, rollSpeed: 0.72, bob: 0.032, bobSpeed: 0.80, trail: 0.30, nod: 0.000 },
    profile: { pitch: -0.010, roll: -0.020, yawSway: 0.070, rollSway: 0.022, rollSpeed: 0.50, bob: 0.042, bobSpeed: 0.86, trail: 0.72, nod: 0.000 },
    present: { pitch: 0.020, roll: 0.000, yawSway: 0.055, rollSway: 0.014, rollSpeed: 0.50, bob: 0.040, bobSpeed: 0.90, trail: 0.46, nod: 0.000 },
  };

  // ============================================================
  //  chapter entries + scroll anchors (where each chapter is staged)
  // ============================================================
  const smoothstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const num = (v, d) => (v === undefined || v === '' || isNaN(+v)) ? d : +v;
  const isMobile = () => innerWidth < 900;

  const entries = [...document.querySelectorAll('[data-gl]')].map(el => {
    const d = el.dataset;
    return {
      el,
      x: num(d.glX, 0), y: num(d.glY, 0), s: num(d.glS, 0.62), ry: num(d.glRy, 0),
      mx: num(d.glMx, 0), my: num(d.glMy, 0.22), ms: num(d.glMs, 0.5), mry: num(d.glMry, NaN),
      scent: d.glScent || 'house', label: d.glLabel || d.glScent || 'house',
      glow: d.glGlow || null, gx: d.glGx || '50%', gy: d.glGy || '50%', mgx: d.glMgx || '50%', mgy: d.glMgy || '32%',
      anchor: d.glAnchor || 'auto',
      mode: d.glMode || 'present',
    };
  });

  let centers = [];
  function measure() {
    const mob = isMobile();
    centers = entries.map(e => {
      const r = e.el.getBoundingClientRect();
      const top = r.top + window.scrollY;
      if (e.anchor === 'center') return top + r.height / 2;
      if (mob) return top + innerHeight * 0.60;
      return top + r.height / 2;
    });
  }
  measure();

  const halfTan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  let halfH = halfTan * CAM_Z, halfW = halfH * (innerWidth / innerHeight);

  // ============================================================
  //  chapter state, cut veil, "Взболтать" trigger
  // ============================================================
  const CUT_DUR = 0.68, ENTER_DUR = 1.2, SWIRL_DUR = 2.0;
  const state = {
    active: -1, pending: 0, staged: 0,
    cutting: false, cutPhase: 1, swapped: true,
    enterT: 2, burst: 0, swirlT: -1, k: 0.5,
    mx: 0, my: 0, mxT: 0, myT: 0, time: 0, first: true,
  };

  let veil = document.getElementById('veil');
  if (!veil) {
    veil = document.createElement('div'); veil.id = 'veil'; veil.setAttribute('aria-hidden', 'true');
    veil.innerHTML = '<i></i>'; document.body.appendChild(veil);
  }
  const veilLine = veil.querySelector('i');

  let swirlBtn = document.getElementById('swirl');
  if (!swirlBtn) {
    swirlBtn = document.createElement('button'); swirlBtn.id = 'swirl'; swirlBtn.type = 'button';
    swirlBtn.setAttribute('aria-label', 'Взболтать флакон'); swirlBtn.title = 'Взболтать флакон';
    swirlBtn.innerHTML = '<i aria-hidden="true"></i><span>Взболтать</span>';
    document.body.appendChild(swirlBtn);
  }
  let swirlTimer = 0;
  function triggerSwirl() {
    if (REDUCED) return;
    state.swirlT = 0;
    state.burst = Math.max(state.burst, 0.5);
    swirlBtn.classList.remove('go'); void swirlBtn.offsetWidth; swirlBtn.classList.add('go');
    clearTimeout(swirlTimer);
    swirlTimer = setTimeout(() => swirlBtn.classList.remove('go'), SWIRL_DUR * 1000);
  }
  swirlBtn.addEventListener('click', (e) => { e.preventDefault(); triggerSwirl(); });
  const footerEl = document.querySelector('footer');
  if (footerEl && 'IntersectionObserver' in window) {
    new IntersectionObserver((es) => es.forEach(en => swirlBtn.classList.toggle('hide', en.isIntersecting)), { threshold: 0.04 }).observe(footerEl);
  }

  const bgEl = document.getElementById('bg');
  const DEFAULT_BG = 'radial-gradient(70% 55% at 50% 44%,rgba(201,166,107,.10),rgba(201,166,107,0) 70%),#0b0908';
  function bgFor(e) {
    if (!e.glow) return DEFAULT_BG;
    const m = isMobile();
    const gx = m ? e.mgx : e.gx, gy = m ? e.mgy : e.gy;
    return `radial-gradient(64% 58% at ${gx} ${gy}, rgba(${e.glow},.24), rgba(${e.glow},.07) 45%, rgba(${e.glow},0) 72%), #0b0908`;
  }

  function applyShot(i) {
    const e = entries[i]; if (!e) return;
    state.staged = i;
    const sc = SCENTS[e.scent] || SCENTS.house;
    target.liquid.set(sc.liquid); target.glow.set(sc.glow); target.aura.set(sc.aura);
    if (state.first) {
      cur.liquid.copy(target.liquid); cur.glow.copy(target.glow); cur.aura.copy(target.aura);
      state.first = false;
    }
    const lt = labelTex[e.label] || labelTex.house;
    if (labelMat.map !== lt) { labelMat.map = lt; labelMat.needsUpdate = true; }
    if (bgEl) bgEl.style.background = bgFor(e);
    state.enterT = 0;
    state.burst = REDUCED ? 0 : Math.min(1.5, state.burst + 0.85);
    window.dispatchEvent(new CustomEvent('sillage:active', { detail: { index: i, el: e.el } }));
  }

  function nearestIndex(pos) {
    let best = 0, bd = Infinity;
    for (let i = 0; i < centers.length; i++) {
      const d = Math.abs(pos - centers[i]);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  // instant: no veil (first paint, QA jump). otherwise: play a cut before swapping.
  function requestChapter(idx, instant) {
    if (idx < 0 || idx >= entries.length) return;
    if (instant || REDUCED) {
      state.active = idx; state.pending = idx;
      state.cutting = false; state.cutPhase = 1; state.swapped = true;
      if (state.staged !== idx || state.first) applyShot(idx);
      state.enterT = 4;
      return;
    }
    if (idx === state.pending) return;
    state.active = idx; state.pending = idx;
    state.cutting = true; state.cutPhase = 0; state.swapped = false;
  }

  function readScroll(instant) {
    if (!centers.length) return;
    const pos = window.scrollY + innerHeight / 2;
    const cand = nearestIndex(pos);
    if (instant || state.active < 0) { requestChapter(cand, true); return; }
    if (cand === state.active) return;
    // hysteresis: cross 4% past the midpoint between chapters before cutting
    const a = centers[state.active], b = centers[cand];
    const thr = (a + b) / 2 + Math.sign(cand - state.active) * Math.abs(b - a) * 0.04;
    if ((cand > state.active && pos > thr) || (cand < state.active && pos < thr)) requestChapter(cand, false);
  }

  // ============================================================
  //  input + lifecycle
  // ============================================================
  addEventListener('scroll', () => readScroll(false), { passive: true });
  addEventListener('pointermove', (e) => {
    state.mxT = (e.clientX / innerWidth) * 2 - 1;
    state.myT = (e.clientY / innerHeight) * 2 - 1;
  });
  addEventListener('pointerleave', () => { state.mxT = 0; state.myT = 0; });

  function onResize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    halfH = halfTan * CAM_Z; halfW = halfH * camera.aspect;
    measure();
    const e = entries[state.staged];
    if (e && bgEl) bgEl.style.background = bgFor(e);
    if (state.active < 0) readScroll(true);
  }
  addEventListener('resize', onResize);
  addEventListener('load', () => { measure(); if (state.active < 0) readScroll(true); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  setTimeout(() => { measure(); if (state.active < 0) readScroll(true); }, 420);
  if (window.ResizeObserver) new ResizeObserver(() => measure()).observe(document.body);

  readScroll(true);
  if (state.active < 0) requestChapter(0, true);

  // ============================================================
  //  render loop
  // ============================================================
  const tmpA = new THREE.Color();
  let last = performance.now(), glLost = false;

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault(); glLost = true;
    showGlFallback();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    glLost = false; last = performance.now();
    hideGlFallback();
  });

  function frame(now) {
    if (glLost) { requestAnimationFrame(frame); return; }
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
    const t = REDUCED ? 0 : (state.time += dt);
    const mob = isMobile();

    // --- chapter cut timeline: veil closes, shot swaps, veil opens
    if (state.cutting) {
      state.cutPhase += dt / CUT_DUR;
      if (!state.swapped && state.cutPhase >= 0.5) {
        state.swapped = true;
        applyShot(state.pending);
      }
      if (state.cutPhase >= 1) { state.cutPhase = 1; state.cutting = false; }
    }
    const cutPhase = clamp01(state.cutPhase);
    const cutV = (state.cutting && !REDUCED) ? Math.pow(Math.sin(Math.PI * cutPhase), 1.2) : 0;
    if (veil) {
      veil.style.opacity = cutV > 0.002 ? (cutV * 0.965).toFixed(3) : '0';
      if (veilLine) veilLine.style.transform = `scaleX(${(state.cutting ? 0.16 + 0.84 * Math.sin(Math.PI * cutPhase) : 0.16).toFixed(3)})`;
    }

    // --- smoothed inputs + timers
    const kIn = Math.min(1, dt * 4.0);
    state.mx += (state.mxT - state.mx) * kIn;
    state.my += (state.myT - state.my) * kIn;
    state.enterT += dt;
    state.burst *= Math.exp(-dt * 2.1);

    // --- on-demand swirl: a graceful twist + lift, never a full spin
    let swEnv = 0, yawSw = 0, rollSw = 0, pitchSw = 0;
    if (state.swirlT >= 0) {
      state.swirlT += dt;
      const su = state.swirlT / SWIRL_DUR;
      if (su >= 1) state.swirlT = -1;
      else {
        swEnv = Math.sin(Math.PI * su);
        yawSw = 0.52 * Math.sin(su * Math.PI * 2.6) * swEnv;
        rollSw = 0.085 * Math.sin(su * Math.PI * 3.1) * swEnv;
        pitchSw = 0.060 * Math.sin(su * Math.PI * 2.2 + 0.5) * swEnv;
      }
    }

    // --- staged chapter
    const E = entries[state.staged] || entries[0];
    const mode = MODES[E.mode] || MODES.present;
    const bx = mob ? E.mx : E.x, by = mob ? E.my : E.y, bs = mob ? E.ms : E.s;
    const bry = mob ? (isNaN(E.mry) ? E.ry * 0.7 : E.mry) : E.ry;

    // entrance: settles into the frame after every cut (no jump feel)
    const enterK = clamp01(state.enterT / ENTER_DUR);
    const rest = Math.pow(1 - enterK, 3);

    // dolly chapters (products, contact): one slow push-in across the section
    const rE = E.el.getBoundingClientRect();
    state.k = clamp01((innerHeight / 2 - rE.top) / Math.max(1, rE.height));
    const isDolly = E.mode === 'dolly';
    const push = isDolly ? smoothstep(0.1, 0.9, state.k) : 0;
    const nod = isDolly ? Math.sin(Math.PI * state.k) : 0;

    // placement + levitation
    const sEff = bs * (1 - 0.10 * rest + 0.06 * push + 0.022 * swEnv);
    const bob = Math.sin(t * mode.bobSpeed + state.staged * 1.3) * mode.bob + Math.sin(t * 0.43 + 1.1) * 0.018;
    rig.position.x = bx * halfW + state.mx * 0.06 + Math.sin(t * 2.1) * 0.02 * swEnv;
    rig.position.y = by * halfH + bob + 0.22 * rest - state.my * 0.035 + 0.06 * swEnv;
    // final chapter (closing band / FAQ): once its anchor is reached the flacon
    // scrolls up together with the page, so the heading and footer never slide
    // up underneath it. Earlier chapters hand over to the next one via a cut.
    if (state.staged === entries.length - 1) {
      const over = (window.scrollY + innerHeight / 2) - centers[state.staged];
      if (over > 0) rig.position.y += 2 * over / innerHeight * halfH;
    }
    rig.scale.setScalar(sEff);

    // pose: pointer-tilted, breathing, never scroll-scrubbed
    const rollOsc = E.mode === 'inspect'
      ? Math.sin(t * mode.rollSpeed) * mode.rollSway
      : Math.sin(t * mode.rollSpeed + 0.6 + state.staged) * mode.rollSway;
    bottle.rotation.y = bry + state.mx * 0.32 + Math.sin(t * 0.52 + state.staged * 0.7) * mode.yawSway + 0.36 * rest + yawSw;
    bottle.rotation.z = mode.roll + rollOsc - state.mx * 0.055 - 0.07 * rest + rollSw;
    bottle.rotation.x = mode.pitch + state.my * 0.085 + Math.sin(t * 0.41 + 1.1) * 0.012 + nod * mode.nod + 0.12 * rest + pitchSw;

    // colours + scent bloom
    const ce = Math.min(1, dt * 3.1);
    cur.liquid.lerp(target.liquid, ce); cur.glow.lerp(target.glow, ce); cur.aura.lerp(target.aura, ce);
    liquidMat.color.copy(cur.liquid); liquidMat.emissive.copy(cur.liquid);
    liquidMat.emissiveIntensity = 0.20 + 0.035 * Math.sin(t * 1.3) + 0.06 * swEnv + 0.02 * state.burst;
    innerLight.color.copy(cur.glow);
    innerLight.intensity = 2.4 + 0.25 * Math.sin(t * 1.1) + 1.1 * state.burst + 1.4 * swEnv;
    auraMat.color.copy(cur.aura);
    auraMat.opacity = 0.20 + 0.03 * Math.sin(t * 0.9) + 0.025 * state.burst;
    dustMat.color.copy(cur.glow).lerp(WHITE, 0.45);

    // ribbons of sillage
    ribbonG.scale.setScalar((1 + 0.026 * Math.sin(t * 1.35 + state.staged)) * (1 + 0.10 * swEnv + 0.16 * state.burst));
    ribbonG.rotation.z = 0.035 * Math.sin(t * 0.33 + state.staged * 1.7) + rollSw * 0.25;
    for (let i = 0; i < trails.length; i++) {
      const tr = trails[i];
      tr.g.rotation.y = t * tr.speed + tr.phase + state.mx * 0.20 + yawSw * 0.55 + state.staged * 0.9;
      tr.g.rotation.z = tr.tilt * Math.sin(t * 0.42 + tr.phase * 1.3) + 0.05 * rest;
      const flick = 0.76 + 0.24 * Math.sin(t * (1.15 + i * 0.17) + tr.phase * 2.0);
      const a = clamp01(mode.trail * tr.strength * flick + 0.30 * state.burst + 0.34 * swEnv);
      const coreO = Math.min(0.95, a * 0.62), bloomO = Math.min(0.95, a * 0.20);
      tr.coreMat.opacity = coreO; tr.bloomMat.opacity = bloomO;
      tr.coreMat.color.copy(tmpA.copy(cur.glow).lerp(WHITE, 0.62));
      tr.bloomMat.color.copy(cur.glow);
      tr.core.visible = tr.bloom.visible = a > 0.008;
    }

    // travelling glint
    glint.position.set(Math.cos(t * 0.37) * 2.4, 1.0 + Math.sin(t * 0.53) * 1.2, 2.4 + Math.sin(t * 0.29) * 0.5);
    glint.color.copy(cur.glow);
    glint.intensity = 0.55 + 0.20 * Math.sin(t * 1.6) + 0.75 * state.burst + 1.1 * swEnv;

    // aura + ground shade follow the flacon
    aura.position.set(rig.position.x * 0.85, rig.position.y + 0.18 * sEff, -2.6);
    const au = 5.6 * sEff * (1 + 0.05 * swEnv + 0.04 * state.burst);
    aura.scale.set(au, au, 1);
    shade.position.set(rig.position.x, rig.position.y - 2.16 * sEff, -1.4);
    shade.scale.set(2.5 * sEff, 0.52 * sEff, 1);

    // gold dust orbits the flacon and scatters on cuts / swirls
    const pushD = 1 + 0.20 * state.burst + 0.18 * swEnv;
    for (let i = 0; i < DUST_N; i++) {
      const s = dustSeed[i];
      const yy = ((s.y + t * s.sp * 0.75 + 2.4) % 4.8) - 2.4;
      const a = s.a + t * 0.045 + Math.sin(t * 0.3 + s.wob) * 0.15;
      const rr = (s.rr * 0.86 + 0.08 * Math.sin(t * 0.6 + s.wob)) * pushD;
      dustPos[i * 3] = rig.position.x * 0.92 + Math.cos(a) * rr;
      dustPos[i * 3 + 1] = rig.position.y + yy * (1 + 0.10 * state.burst + 0.08 * swEnv);
      dustPos[i * 3 + 2] = Math.sin(a) * rr * 0.78;
    }
    dustGeo.attributes.position.needsUpdate = true;

    // camera: only a quiet pointer drift, the flacon does the acting
    const kC = Math.min(1, dt * 3.2);
    camera.position.x += (state.mx * 0.18 - camera.position.x) * kC;
    camera.position.y += (-state.my * 0.10 - camera.position.y) * kC;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // debug / screenshot hook
  window.__sillage = {
    entries, state, renderer, scene, camera, MODES, trails, labelMat, bottle, rig, REDUCED,
    snap: () => {
      const idx = nearestIndex(window.scrollY + innerHeight / 2);
      state.cutting = false; state.cutPhase = 1; state.swapped = true;
      state.active = idx; state.pending = idx;
      if (state.staged !== idx) applyShot(idx);
      state.enterT = 4;
    },
    jump: (i) => {
      i = Math.max(0, Math.min(entries.length - 1, i | 0));
      window.scrollTo(0, Math.max(0, centers[i] - innerHeight / 2));
      state.active = i; state.pending = i; state.cutting = false; state.cutPhase = 1; state.swapped = true;
      if (state.staged !== i) applyShot(i);
      state.enterT = 4;
    },
    swirl: triggerSwirl,
  };
}
