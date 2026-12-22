import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function makeLeatherBump() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const v = 128 + (Math.random() - 0.5) * 90;
    img.data[i * 4] = v;
    img.data[i * 4 + 1] = v;
    img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  for (let i = 0; i < 3000; i++) {
    const v = 60 + Math.random() * 100;
    ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 1, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function makeTextTexture(text, opts = {}) {
  const { font = '600 72px "Cormorant Garamond", Georgia, serif', color = '#f4f0e8',
          width = 512, height = 128, letterSpacing = 0 } = opts;
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if ('letterSpacing' in ctx) ctx.letterSpacing = letterSpacing + 'px';
  ctx.fillText(text, width / 2, height / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createCameraModel() {
  const group = new THREE.Group();

  const leatherMat = new THREE.MeshPhysicalMaterial({
    color: 0x141518, metalness: 0.0, roughness: 0.82,
    clearcoat: 0.15, clearcoatRoughness: 0.7, envMapIntensity: 0.55,
    bumpMap: makeLeatherBump(), bumpScale: 0.014
  });
  const darkMetalMat = new THREE.MeshPhysicalMaterial({
    color: 0x18191e, metalness: 0.92, roughness: 0.32, envMapIntensity: 1.5
  });
  const barrelMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e0e10, metalness: 0.85, roughness: 0.42, envMapIntensity: 1.2
  });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6e2d8, metalness: 1.0, roughness: 0.07, envMapIntensity: 2.2
  });
  const topPlateMat = new THREE.MeshPhysicalMaterial({
    color: 0xc9c6bf, metalness: 1.0, roughness: 0.18, envMapIntensity: 2.1
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a0f18, metalness: 0.55, roughness: 0.04,
    clearcoat: 1.0, clearcoatRoughness: 0.01, envMapIntensity: 2.6
  });
  const screenMat = new THREE.MeshPhysicalMaterial({
    color: 0x05060a, metalness: 0.15, roughness: 0.08,
    clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 1.7
  });
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: 0xe51b18, emissive: 0xe51b18, emissiveIntensity: 0.85,
    metalness: 0.5, roughness: 0.35
  });
  const innerDarkMat = new THREE.MeshBasicMaterial({ color: 0x020203 });

  const body = new THREE.Mesh(new RoundedBoxGeometry(1.9, 1.05, 0.66, 4, 0.09), leatherMat);
  group.add(body);

  const topPlate = new THREE.Mesh(new RoundedBoxGeometry(1.92, 0.16, 0.68, 3, 0.04), topPlateMat);
  topPlate.position.set(0, 0.605, 0);
  group.add(topPlate);

  const bottomPlate = new THREE.Mesh(new RoundedBoxGeometry(1.92, 0.08, 0.68, 3, 0.03), darkMetalMat);
  bottomPlate.position.set(0, -0.565, 0);
  group.add(bottomPlate);

  const grip = new THREE.Mesh(new RoundedBoxGeometry(0.40, 1.03, 0.48, 5, 0.12), leatherMat);
  grip.position.set(0.78, -0.015, 0.10);
  group.add(grip);

  const lensGroup = new THREE.Group();
  lensGroup.position.set(0, 0.02, 0);
  group.add(lensGroup);

  function addCyl(rTop, rBot, h, z, mat, segs = 48) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, segs), mat);
    m.rotation.x = Math.PI / 2;
    m.position.z = z;
    lensGroup.add(m);
    return m;
  }
  addCyl(0.30, 0.30, 0.10, 0.36, chromeMat);
  addCyl(0.28, 0.30, 0.30, 0.55, barrelMat);
  addCyl(0.325, 0.325, 0.14, 0.72, barrelMat);
  addCyl(0.30, 0.28, 0.20, 0.88, barrelMat);
  addCyl(0.335, 0.32, 0.06, 1.00, chromeMat);
  addCyl(0.24, 0.24, 0.10, 0.94, innerDarkMat, 32);

  const accentBand = new THREE.Mesh(new THREE.CylinderGeometry(0.327, 0.327, 0.022, 48), accentMat);
  accentBand.rotation.x = Math.PI / 2;
  accentBand.position.z = 0.80;
  lensGroup.add(accentBand);

  const frontGlass = new THREE.Mesh(new THREE.CircleGeometry(0.29, 64), glassMat);
  frontGlass.position.z = 1.035;
  lensGroup.add(frontGlass);

  const vfFrame = new THREE.Mesh(new RoundedBoxGeometry(0.20, 0.13, 0.03, 2, 0.015), chromeMat);
  vfFrame.position.set(-0.62, 0.35, 0.335);
  group.add(vfFrame);

  const vfGlass = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.08, 0.015, 2, 0.008), screenMat);
  vfGlass.position.set(-0.62, 0.35, 0.348);
  group.add(vfGlass);

  const redDot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.016, 32), accentMat);
  redDot.rotation.x = Math.PI / 2;
  redDot.position.set(-0.62, 0.12, 0.343);
  group.add(redDot);

  const shutterBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 32), chromeMat);
  shutterBtn.position.set(0.72, 0.71, 0.06);
  group.add(shutterBtn);

  const modeDial = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.06, 32), chromeMat);
  modeDial.position.set(0.35, 0.715, 0.06);
  group.add(modeDial);

  const expDial = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 32), chromeMat);
  expDial.position.set(-0.35, 0.71, 0.06);
  group.add(expDial);

  const hotShoe = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.03, 0.18, 2, 0.006), chromeMat);
  hotShoe.position.set(0, 0.70, 0.06);
  group.add(hotShoe);

  const lugGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.09, 16);
  const lugL = new THREE.Mesh(lugGeo, chromeMat);
  lugL.rotation.z = Math.PI / 2; lugL.position.set(-0.97, 0.38, 0);
  group.add(lugL);
  const lugR = new THREE.Mesh(lugGeo, chromeMat);
  lugR.rotation.z = Math.PI / 2; lugR.position.set(0.97, 0.38, 0);
  group.add(lugR);

  const backScreen = new THREE.Mesh(new RoundedBoxGeometry(0.85, 0.62, 0.02, 3, 0.008), screenMat);
  backScreen.position.set(-0.10, 0.0, -0.345);
  group.add(backScreen);

  const dpad = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.025, 32), darkMetalMat);
  dpad.rotation.x = Math.PI / 2;
  dpad.position.set(0.62, -0.05, -0.34);
  group.add(dpad);

  const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 32), chromeMat);
  mount.position.set(0, -0.62, 0);
  group.add(mount);

  const brandTex = makeTextTexture('MOTION', {
    font: '700 64px "Inter", "Segoe UI", system-ui, sans-serif',
    color: '#f4f0e8', width: 512, height: 96, letterSpacing: 2
  });
  const brandPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 0.075),
    new THREE.MeshBasicMaterial({ map: brandTex, transparent: true, depthWrite: false, opacity: 0.92 })
  );
  brandPlane.position.set(0.5, 0.35, 0.336);
  group.add(brandPlane);

  const subTex = makeTextTexture('ML·35', {
    font: '500 40px "Cormorant Garamond", Georgia, serif',
    color: 'rgba(244,240,232,0.72)', width: 256, height: 64
  });
  const subPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.20, 0.05),
    new THREE.MeshBasicMaterial({ map: subTex, transparent: true, depthWrite: false, opacity: 0.85 })
  );
  subPlane.position.set(0.5, 0.24, 0.336);
  group.add(subPlane);

  return {
    group,
    materials: { topPlateMat, accentMat, leatherMat, barrelMat, chromeMat, darkMetalMat, glassMat, screenMat },
    parts: { redDot, accentBand, lensGroup, topPlate }
  };
}