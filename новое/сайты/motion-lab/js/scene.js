import * as THREE from 'three';
import { createCameraModel } from './camera-model.js';

export function initScene() {
  const canvas = document.getElementById('gl');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    document.body.classList.add('gl-off');
    if (window.__ml) window.__ml.gl = 'off';
    return;
  }
  if (window.__ml) window.__ml.gl = 'on';

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 60);
  camera.position.set(0, 0, 8.2);

  function makeStudioEnv(accentHex = '#e51b18') {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    const ctx = c.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, '#15161b');
    bg.addColorStop(0.5, '#08080b');
    bg.addColorStop(1, '#030304');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 1024, 512);

    const sb1 = ctx.createLinearGradient(170, 40, 310, 460);
    sb1.addColorStop(0, 'rgba(255,252,246,0.02)');
    sb1.addColorStop(0.35, 'rgba(255,252,246,0.95)');
    sb1.addColorStop(0.65, 'rgba(255,255,255,0.9)');
    sb1.addColorStop(1, 'rgba(255,252,246,0.02)');
    ctx.fillStyle = sb1; ctx.fillRect(175, 40, 130, 430);

    const sb2 = ctx.createLinearGradient(690, 80, 790, 420);
    sb2.addColorStop(0, 'rgba(255,255,255,0)');
    sb2.addColorStop(0.5, 'rgba(230,235,255,0.72)');
    sb2.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sb2; ctx.fillRect(690, 80, 100, 340);

    const acc = ctx.createRadialGradient(512, 380, 10, 512, 380, 260);
    acc.addColorStop(0, accentHex);
    acc.addColorStop(0.55, accentHex + '88');
    acc.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = acc; ctx.fillRect(220, 180, 580, 320);

    const top = ctx.createLinearGradient(0, 0, 1024, 0);
    top.addColorStop(0, 'rgba(255,255,255,0)');
    top.addColorStop(0.5, 'rgba(255,250,240,0.85)');
    top.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = top; ctx.fillRect(150, 0, 724, 46);

    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  let envRT = pmrem.fromEquirectangular(makeStudioEnv('#e51b18'));
  scene.environment = envRT.texture;

  const keyLight = new THREE.DirectionalLight(0xfff6ea, 2.2);
  keyLight.position.set(4, 5, 6); scene.add(keyLight);

  const rimLight = new THREE.SpotLight(0xe51b18, 26, 22, Math.PI / 5, 0.55, 1.1);
  rimLight.position.set(-4.8, -1.2, 3.0); scene.add(rimLight);

  const topLight = new THREE.PointLight(0xffffff, 12, 14);
  topLight.position.set(0, 4.5, 2.5); scene.add(topLight);

  const fillLight = new THREE.DirectionalLight(0xb8c2ff, 0.9);
  fillLight.position.set(-5, 2, 4); scene.add(fillLight);

  const rig = new THREE.Group();
  scene.add(rig);

  const camModel = createCameraModel();
  rig.add(camModel.group);
  camModel.group.rotation.set(0.04, -0.42, 0);

  const trailGroup = new THREE.Group();
  rig.add(trailGroup);
  const trailMat = new THREE.MeshBasicMaterial({
    color: 0xe51b18, transparent: true, opacity: 0.5,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  function makeOrbitTrail(radius, yAmp, turns, phase) {
    const pts = [];
    const N = 140;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const a = u * Math.PI * 2 * turns + phase;
      const r = radius + Math.sin(u * Math.PI * 3 + phase) * 0.26;
      pts.push(new THREE.Vector3(
        Math.cos(a) * r,
        Math.sin(u * Math.PI * 2 + phase) * yAmp + Math.cos(a * 2) * 0.14,
        Math.sin(a) * r * 0.82
      ));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.TubeGeometry(curve, 150, 0.012, 8, false);
    return new THREE.Mesh(tube, trailMat);
  }
  trailGroup.add(makeOrbitTrail(2.05, 0.85, 1.35, 0));
  trailGroup.add(makeOrbitTrail(2.30, 0.55, -1.15, 2.1));
  trailGroup.add(makeOrbitTrail(1.90, 1.00, 1.75, 4.0));

  const COUNT = 220;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    const r = 1.7 + Math.random() * 2.2;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pPos[i * 3]     = r * Math.sin(ph) * Math.cos(th);
    pPos[i * 3 + 1] = r * Math.cos(ph) * 0.85;
    pPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));

  const spriteCanvas = document.createElement('canvas');
  spriteCanvas.width = spriteCanvas.height = 64;
  const sctx = spriteCanvas.getContext('2d');
  const grd = sctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.35, 'rgba(255,255,255,.7)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  sctx.fillStyle = grd; sctx.fillRect(0, 0, 64, 64);
  const pTex = new THREE.CanvasTexture(spriteCanvas);

  const pMat = new THREE.PointsMaterial({
    map: pTex, size: 0.075, transparent: true, opacity: 0.7,
    color: 0xf4e6d8, blending: THREE.AdditiveBlending, depthWrite: false
  });
  const particles = new THREE.Points(pGeo, pMat);
  rig.add(particles);

  const sc = document.createElement('canvas');
  sc.width = sc.height = 256;
  const cx = sc.getContext('2d');
  const rg = cx.createRadialGradient(128, 128, 8, 128, 128, 124);
  rg.addColorStop(0, 'rgba(0,0,0,0.62)');
  rg.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  cx.fillStyle = rg; cx.fillRect(0, 0, 256, 256);

  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.4),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false })
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = -1.15;
  rig.add(shadowMesh);

  const targetAccent = new THREE.Color(0xe51b18);
  const targetRim = new THREE.Color(0xe51b18);
  const targetMetal = new THREE.Color(0xc9c6bf);
  let envAccent = '#e51b18';

  document.addEventListener('casechange', (e) => {
    const c = e.detail;
    targetAccent.set(c.accent);
    targetRim.set(c.accent);
    targetMetal.setHex(c.metalHex);
    if (envAccent !== c.accent) {
      envAccent = c.accent;
      const nextRT = pmrem.fromEquirectangular(makeStudioEnv(c.accent));
      if (envRT) envRT.dispose();
      envRT = nextRT;
      scene.environment = envRT.texture;
    }
  });

  let kineticEnergy = 0.5;
  document.addEventListener('speedchange', (e) => {
    kineticEnergy = e.detail.speed;
  });

  const hasGSAP = !!(window.gsap && window.ScrollTrigger);
  if (hasGSAP) {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    function setupScroll(isMobile) {
      const startScale = isMobile ? 0.72 : 1.28;
      rig.position.set(isMobile ? 0 : 0.15, isMobile ? 0.35 : 0.05, 0);
      rig.scale.setScalar(startScale);

      gsap.to(rig.position, {
        x: isMobile ? 0 : 2.35,
        y: isMobile ? 1.15 : -0.15,
        scrollTrigger: { trigger: '#craft', start: 'top bottom', end: 'top top', scrub: 0.85 }
      });
      gsap.to(rig.scale, {
        x: isMobile ? 0.85 : 1.05, y: isMobile ? 0.85 : 1.05, z: isMobile ? 0.85 : 1.05,
        scrollTrigger: { trigger: '#craft', start: 'top bottom', end: 'top top', scrub: 0.85 }
      });

      gsap.to(rig.position, {
        x: isMobile ? 0.3 : -1.0,
        y: isMobile ? 0.55 : 0.1,
        scrollTrigger: { trigger: '#statement', start: 'top bottom', end: 'top top', scrub: 0.85 }
      });
      gsap.to(rig.scale, {
        x: 0.85, y: 0.85, z: 0.85,
        scrollTrigger: { trigger: '#statement', start: 'top bottom', end: 'top top', scrub: 0.85 }
      });

      gsap.to(rig.position, {
        x: 0, y: isMobile ? 0.85 : 0.0,
        scrollTrigger: { trigger: '#work', start: 'top bottom', end: 'center center', scrub: 0.85 }
      });
      gsap.to(rig.scale, {
        x: isMobile ? 0.85 : 0.92, y: isMobile ? 0.85 : 0.92, z: isMobile ? 0.85 : 0.92,
        scrollTrigger: { trigger: '#work', start: 'top bottom', end: 'center center', scrub: 0.85 }
      });

      gsap.to(rig.position, {
        x: isMobile ? 0.05 : 1.55,
        y: isMobile ? 0.55 : -0.15,
        scrollTrigger: { trigger: '#contact', start: 'top bottom', end: 'center center', scrub: 0.85 }
      });
      gsap.to(rig.scale, {
        x: isMobile ? 0.7 : 0.8, y: isMobile ? 0.7 : 0.8, z: isMobile ? 0.7 : 0.8,
        scrollTrigger: { trigger: '#contact', start: 'top bottom', end: 'center center', scrub: 0.85 }
      });
    }

    mm.add('(min-width: 901px)', () => setupScroll(false));
    mm.add('(max-width: 900px)',  () => setupScroll(true));
  } else {
    rig.position.set(0, 0.05, 0);
    rig.scale.setScalar(1.1);
  }

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('mousemove', (e) => {
    mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
    mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  const clock = new THREE.Clock();
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let spinAngle = -0.42;

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    mouse.x += (mouse.tx - mouse.x) * 0.06;
    mouse.y += (mouse.ty - mouse.y) * 0.06;

    const speed = reduceMotion ? 0.15 : (0.35 + kineticEnergy * 2.2);

    spinAngle += dt * 0.28 * speed;
    camModel.group.rotation.y = spinAngle;
    camModel.group.rotation.x = 0.04 + Math.sin(t * 0.35 * speed) * 0.08 + mouse.y * 0.14;
    camModel.group.rotation.z = Math.cos(t * 0.25 * speed) * 0.05 - mouse.x * 0.10;

    camModel.group.position.y = Math.sin(t * 0.8 * speed) * 0.045;

    trailGroup.rotation.y = Math.sin(t * 0.25 * speed) * 0.6;
    trailGroup.rotation.x = Math.sin(t * 0.3 * speed + 1) * 0.22;
    trailGroup.rotation.z = Math.cos(t * 0.22 * speed) * 0.14;

    particles.rotation.y += dt * 0.05 * speed;
    particles.rotation.x = Math.sin(t * 0.18) * 0.1;

    camModel.materials.accentMat.color.lerp(targetAccent, 0.08);
    camModel.materials.accentMat.emissive.lerp(targetAccent, 0.08);
    trailMat.color.lerp(targetAccent, 0.08);
    rimLight.color.lerp(targetRim, 0.08);
    camModel.materials.topPlateMat.color.lerp(targetMetal, 0.06);

    camera.position.x = mouse.x * 0.42;
    camera.position.y = -mouse.y * 0.26;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
  }
  animate();
}