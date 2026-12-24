import * as THREE from 'three';
import type { BulbRingState } from './heroTimeline';
import { colorWithAlpha, getDerivedPalette, mixHex } from '../styles/tokens';

export interface CarouselRig {
  root: THREE.Group;
  spinner: THREE.Group;
  topStar: THREE.Mesh;
  macroHorseLocalOffset: THREE.Vector3;
  heroBulbLocalPos: THREE.Vector3;
  heroBulbWorldRef: THREE.Object3D;
  horseRigs: Array<{
    group: THREE.Group;
    baseY: number;
    phase: number;
    basePitch: number;
  }>;
  materials: {
    saddleLeather: THREE.MeshStandardMaterial;
    heroBulb: THREE.MeshStandardMaterial;
    corniceBulbs: THREE.MeshStandardMaterial[];
    valancePlinthBulb: THREE.MeshStandardMaterial;
    domeCupolaBulb: THREE.MeshStandardMaterial;
    starSpire: THREE.MeshStandardMaterial;
    ribbon: THREE.MeshBasicMaterial;
  };
  applyBulbState: (state: BulbRingState, moodEmissiveHex?: number) => void;
  updateKinematics: (simTime: number, spinAngle: number) => void;
  dispose: () => void;
}

function createSoftContactShadowTexture(shadowHex: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.14, size / 2, size / 2, size / 2);
  grad.addColorStop(0, colorWithAlpha(shadowHex, 0.82));
  grad.addColorStop(0.5, colorWithAlpha(shadowHex, 0.44));
  grad.addColorStop(0.8, colorWithAlpha(shadowHex, 0.1));
  grad.addColorStop(1, colorWithAlpha(shadowHex, 0));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoftLampHaloTexture(coreHex: string, midHex: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, colorWithAlpha(coreHex, 0.82));
  grad.addColorStop(0.28, colorWithAlpha(midHex, 0.24));
  grad.addColorStop(1, colorWithAlpha(midHex, 0));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Deep burgundy woven fabric canopy with visible linen cross-hatch weave */
function createCanopyStripeTexture(maxAniso: number): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const p = getDerivedPalette();
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const stripes = 12;
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    const x = i * sw;
    const isBurgundy = i % 2 === 0;
    const base = isBurgundy ? p.burgundy : mixHex(p.burgundy, p.night, 0.52);
    const seam = mixHex(base, p.night, 0.42);
    const grad = ctx.createLinearGradient(x, 0, x + sw, 0);
    grad.addColorStop(0, seam);
    grad.addColorStop(0.14, base);
    grad.addColorStop(0.5, mixHex(base, p.ivory, isBurgundy ? 0.05 : 0.02));
    grad.addColorStop(0.86, base);
    grad.addColorStop(1, seam);
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, sw + 1, h);

    // Antique gold stitched pinstripe seam
    ctx.strokeStyle = colorWithAlpha(p.gold, 0.72);
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(x + 2, 0);
    ctx.lineTo(x + 2, h);
    ctx.stroke();

    // Subtle diamond crest near lower valance
    ctx.strokeStyle = colorWithAlpha(p.ivory, 0.22);
    ctx.lineWidth = 1.5;
    const cx = x + sw * 0.5;
    ctx.beginPath();
    ctx.moveTo(cx, h * 0.6);
    ctx.lineTo(cx + sw * 0.18, h * 0.72);
    ctx.lineTo(cx, h * 0.84);
    ctx.lineTo(cx - sw * 0.18, h * 0.72);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = colorWithAlpha(p.gold, 0.52);
    ctx.beginPath();
    ctx.arc(cx, h * 0.72, 3.0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Visible canvas weave cross-hatch grain
  for (let y = 0; y < h; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? colorWithAlpha(p.ink, 0.16) : colorWithAlpha(p.ivory, 0.04);
    ctx.fillRect(0, y, w, 1);
  }
  for (let x = 0; x < w; x += 3) {
    ctx.fillStyle = colorWithAlpha(p.ink, 0.08);
    ctx.fillRect(x, 0, 1, h);
  }

  // Weathered apex & lower hem patina
  const wear = ctx.createLinearGradient(0, 0, 0, h);
  wear.addColorStop(0, colorWithAlpha(p.night, 0.38));
  wear.addColorStop(0.55, colorWithAlpha(p.night, 0));
  wear.addColorStop(1, colorWithAlpha(p.ink, 0.18));
  ctx.fillStyle = wear;
  ctx.fillRect(0, 0, w, h);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.anisotropy = maxAniso;

  // Pronounced woven fabric bump map
  const bCanvas = document.createElement('canvas');
  bCanvas.width = 256;
  bCanvas.height = 256;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = colorWithAlpha(p.ivory, 0.5);
  bCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    bCtx.fillStyle = colorWithAlpha(p.ink, y % 8 === 0 ? 0.42 : 0.18);
    bCtx.fillRect(0, y, 256, 2);
  }
  for (let x = 0; x < 256; x += 4) {
    bCtx.fillStyle = colorWithAlpha(p.ivory, x % 8 === 0 ? 0.32 : 0.1);
    bCtx.fillRect(x, 0, 1.5, 256);
  }
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(8, 4);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

/** Dappled painted carved wood horse maps (roughness 0.45 target) with subtle imperfections */
function createDappledHorseMaps(
  maxAniso: number,
  seedOffset: number,
  baseMix: number
): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const p = getDerivedPalette();
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const baseColor = mixHex(p.ivory, p.ink, baseMix);
  const darkerColor = mixHex(p.woodWear, p.ink, 0.25 + baseMix * 0.4);
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, mixHex(baseColor, p.ivory, 0.14));
  grad.addColorStop(0.6, baseColor);
  grad.addColorStop(1, darkerColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle carved wood grain strokes
  for (let i = 0; i < 88; i++) {
    const y = (i / 88) * size;
    ctx.strokeStyle =
      i % 3 === 0 ? colorWithAlpha(p.woodWear, 0.18) : colorWithAlpha(p.ivory, 0.08);
    ctx.lineWidth = 1.1 + (i % 2) * 0.6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      size * 0.33,
      y + Math.sin(i * 0.9 + seedOffset) * 6,
      size * 0.66,
      y - Math.cos(i * 0.7 + seedOffset) * 6,
      size,
      y
    );
    ctx.stroke();
  }

  // Deterministic hand-painted dappled spots + subtle age wear
  let seed = 101 + seedOffset * 97;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 190; i++) {
    const rx = rand() * size;
    const ry = rand() * size;
    const rr = 6 + rand() * 20;
    const isLight = i % 3 === 0;
    const tintHex = isLight ? p.ivory : darkerColor;
    const g = ctx.createRadialGradient(rx, ry, 0, rx, ry, rr);
    g.addColorStop(0, colorWithAlpha(tintHex, isLight ? 0.16 : 0.22));
    g.addColorStop(0.65, colorWithAlpha(tintHex, isLight ? 0.07 : 0.1));
    g.addColorStop(1, colorWithAlpha(tintHex, 0));
    ctx.fillStyle = g;
    ctx.fillRect(rx - rr, ry - rr, rr * 2, rr * 2);
  }

  // Fine scuff marks
  for (let i = 0; i < 45; i++) {
    const sx = rand() * size;
    const sy = rand() * size;
    ctx.strokeStyle = colorWithAlpha(p.ink, 0.12);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + (rand() - 0.5) * 18, sy + (rand() - 0.5) * 8);
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  // Linear roughness map centered around ~0.45 with brushed imperfections
  const rCanvas = document.createElement('canvas');
  rCanvas.width = 256;
  rCanvas.height = 256;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = mixHex(p.ink, p.ivory, 0.45);
  rCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 140; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 4 + rand() * 14;
    rCtx.fillStyle = colorWithAlpha(i % 2 === 0 ? p.ivory : p.ink, 0.16);
    rCtx.beginPath();
    rCtx.arc(x, y, r, 0, Math.PI * 2);
    rCtx.fill();
  }
  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.anisotropy = maxAniso;

  return { map, roughnessMap };
}

/** Stitched aged leather texture for horse saddles */
function createLeatherMaps(maxAniso: number): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const p = getDerivedPalette();
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const leatherBase = mixHex(p.burgundy, p.ink, 0.56);
  ctx.fillStyle = leatherBase;
  ctx.fillRect(0, 0, size, size);

  let seed = 77;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 220; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2 + rand() * 8;
    ctx.fillStyle = colorWithAlpha(i % 2 === 0 ? p.gold : p.ink, 0.08);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Border stitching along saddle edges
  ctx.strokeStyle = colorWithAlpha(p.gold, 0.65);
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.strokeRect(10, 10, size - 20, size - 20);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = 128;
  bCanvas.height = 128;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = colorWithAlpha(p.ivory, 0.5);
  bCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 320; i++) {
    bCtx.fillStyle = colorWithAlpha(i % 2 === 0 ? p.ink : p.ivory, 0.14);
    bCtx.fillRect(rand() * 128, rand() * 128, 2, 2);
  }
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

/** Brushed aged brass patina roughness map centered near 0.30 */
function createAgedBrassRoughnessMap(maxAniso: number): THREE.CanvasTexture {
  const p = getDerivedPalette();
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = mixHex(p.ink, p.ivory, 0.3);
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    ctx.fillStyle = colorWithAlpha(y % 4 === 0 ? p.ivory : p.ink, 0.14);
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createStarGeometry(outerR: number, innerR: number, points = 8, depth = 0.08): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.028,
    bevelThickness: 0.028,
  });
  geo.center();
  return geo;
}

function createTwistedPoleGeometry(height: number, radius: number, poleRadius: number, turns = 4): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const segs = 48;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const a = t * Math.PI * 2 * turns;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, t * height, Math.sin(a) * radius));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 56, poleRadius, 6, false);
}

function createSculptedHorse(
  woodMat: THREE.Material,
  maneMat: THREE.Material,
  brassMat: THREE.Material,
  saddleMat: THREE.Material,
  eyeMat: THREE.Material,
  catchlightMat: THREE.Material,
  castShadow: boolean
): { group: THREE.Group; headLocalOffset: THREE.Vector3 } {
  const horse = new THREE.Group();

  const markShadow = (mesh: THREE.Mesh) => {
    mesh.castShadow = castShadow;
    mesh.receiveShadow = castShadow;
    return mesh;
  };

  const chest = markShadow(new THREE.Mesh(new THREE.SphereGeometry(0.195, 16, 14), woodMat));
  chest.scale.set(1.18, 0.96, 0.86);
  chest.position.set(0.22, 0.02, 0);
  horse.add(chest);

  const belly = markShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.175, 0.42, 16), woodMat));
  belly.rotation.z = Math.PI / 2;
  belly.scale.set(0.95, 1, 0.88);
  belly.position.set(-0.02, 0.0, 0);
  horse.add(belly);

  const haunch = markShadow(new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 14), woodMat));
  haunch.scale.set(1.15, 0.96, 0.86);
  haunch.position.set(-0.26, 0.02, 0);
  horse.add(haunch);

  // Aged stitched leather saddle with aged brass edging & stirrups
  const saddle = markShadow(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.198, 0.36, 18, 1, true, -Math.PI * 0.62, Math.PI * 1.24),
      saddleMat
    )
  );
  saddle.rotation.z = Math.PI / 2;
  saddle.rotation.x = Math.PI;
  saddle.position.set(0.01, 0.02, 0);
  horse.add(saddle);

  for (const side of [-1, 1]) {
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.196, 0.014, 8, 20, Math.PI), brassMat);
    trim.rotation.y = Math.PI / 2;
    trim.position.set(side * 0.17, 0.015, 0);
    horse.add(trim);

    const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6), saddleMat);
    strap.position.set(0.02, -0.1, side * 0.165);
    horse.add(strap);

    const stirrup = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.007, 6, 12), brassMat);
    stirrup.position.set(0.02, -0.22, side * 0.165);
    stirrup.rotation.y = Math.PI / 2;
    horse.add(stirrup);
  }

  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), brassMat);
  pommel.position.set(0.12, 0.21, 0);
  horse.add(pommel);

  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24, 0.09, 0),
    new THREE.Vector3(0.32, 0.25, 0),
    new THREE.Vector3(0.42, 0.42, 0),
  ]);
  const neck = markShadow(new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 14, 0.115, 12, false), woodMat));
  neck.scale.set(1, 1, 0.8);
  horse.add(neck);

  const maneConfigs = [
    [0.2, 0.18, 0.01, 0.22, 0.34, 0.03, 0.36, 0.49, 0.01],
    [0.22, 0.2, -0.015, 0.24, 0.36, -0.04, 0.38, 0.5, -0.01],
    [0.18, 0.24, 0.025, 0.17, 0.38, 0.05, 0.33, 0.52, 0.02],
    [0.24, 0.14, 0.035, 0.21, 0.28, 0.055, 0.31, 0.44, 0.025],
    [0.24, 0.15, -0.03, 0.2, 0.29, -0.05, 0.32, 0.45, -0.02],
  ];
  for (const [x0, y0, z0, x1, y1, z1, x2, y2, z2] of maneConfigs) {
    const mCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x0, y0, z0),
      new THREE.Vector3(x1, y1, z1),
      new THREE.Vector3(x2, y2, z2),
    ]);
    horse.add(new THREE.Mesh(new THREE.TubeGeometry(mCurve, 12, 0.024, 6, false), maneMat));
  }

  const headGroup = new THREE.Group();
  headGroup.position.set(0.45, 0.44, 0);
  headGroup.rotation.z = -0.34;
  horse.add(headGroup);

  const cranium = markShadow(new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), woodMat));
  cranium.scale.set(1.15, 0.96, 0.88);
  headGroup.add(cranium);

  const snout = markShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.082, 0.22, 12), woodMat));
  snout.rotation.z = -Math.PI / 2 - 0.18;
  snout.position.set(0.14, -0.035, 0);
  headGroup.add(snout);

  const muzzleTip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), woodMat);
  muzzleTip.scale.set(1.0, 0.9, 0.88);
  muzzleTip.position.set(0.24, -0.055, 0);
  headGroup.add(muzzleTip);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.095, 8), woodMat);
    ear.position.set(-0.04, 0.115, side * 0.05);
    ear.rotation.x = side * 0.24;
    ear.rotation.z = 0.22;
    headGroup.add(ear);

    const eyeSocket = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 6, 12), brassMat);
    eyeSocket.position.set(0.045, 0.025, side * 0.082);
    eyeSocket.rotation.y = side * 0.28;
    headGroup.add(eyeSocket);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.019, 12, 12), eyeMat);
    eye.position.set(0.047, 0.025, side * 0.081);
    headGroup.add(eye);

    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), catchlightMat);
    catchlight.position.set(0.056, 0.032, side * 0.095);
    headGroup.add(catchlight);
  }

  const noseband = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.01, 6, 16), saddleMat);
  noseband.rotation.y = Math.PI / 2;
  noseband.position.set(0.18, -0.042, 0);
  headGroup.add(noseband);

  for (const side of [-1, 1]) {
    const bitRing = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 6, 12), brassMat);
    bitRing.position.set(0.2, -0.065, side * 0.055);
    headGroup.add(bitRing);

    const reinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.57, 0.34, side * 0.06),
      new THREE.Vector3(0.36, 0.14, side * 0.14),
      new THREE.Vector3(0.12, 0.2, side * 0.06),
    ]);
    horse.add(new THREE.Mesh(new THREE.TubeGeometry(reinCurve, 14, 0.008, 5, false), saddleMat));
  }

  const legPairs: Array<{ hip: THREE.Vector3; knee: THREE.Vector3; hoof: THREE.Vector3 }> = [
    { hip: new THREE.Vector3(0.28, -0.09, 0.1), knee: new THREE.Vector3(0.42, -0.22, 0.1), hoof: new THREE.Vector3(0.36, -0.44, 0.1) },
    { hip: new THREE.Vector3(0.26, -0.1, -0.1), knee: new THREE.Vector3(0.38, -0.26, -0.1), hoof: new THREE.Vector3(0.49, -0.41, -0.1) },
    { hip: new THREE.Vector3(-0.29, -0.09, 0.1), knee: new THREE.Vector3(-0.42, -0.25, 0.1), hoof: new THREE.Vector3(-0.48, -0.45, 0.1) },
    { hip: new THREE.Vector3(-0.27, -0.1, -0.1), knee: new THREE.Vector3(-0.36, -0.28, -0.1), hoof: new THREE.Vector3(-0.3, -0.47, -0.1) },
  ];

  for (const { hip, knee, hoof } of legPairs) {
    const legCurve = new THREE.CatmullRomCurve3([hip, knee, hoof]);
    horse.add(markShadow(new THREE.Mesh(new THREE.TubeGeometry(legCurve, 10, 0.032, 8, false), woodMat)));

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), woodMat);
    kneeCap.position.copy(knee);
    horse.add(kneeCap);

    const hoofMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.038, 0.06, 10), brassMat);
    hoofMesh.position.copy(hoof);
    horse.add(hoofMesh);
  }

  for (let i = 0; i < 3; i++) {
    const spread = (i - 1) * 0.04;
    const tCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.41, 0.05, spread * 0.4),
      new THREE.Vector3(-0.56, 0.02 - i * 0.02, spread),
      new THREE.Vector3(-0.62, -0.24 - i * 0.03, spread * 1.4),
    ]);
    horse.add(new THREE.Mesh(new THREE.TubeGeometry(tCurve, 12, 0.028, 6, false), maneMat));
  }

  return { group: horse, headLocalOffset: new THREE.Vector3(0.32, 0.24, 0.04) };
}

export function buildInterimCarousel(isSoftwareGl: boolean, maxAniso: number): CarouselRig {
  const p = getDerivedPalette();
  const textures: THREE.Texture[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const ownedMaterials: THREE.Material[] = [];

  const canopyMaps = createCanopyStripeTexture(maxAniso);
  const leatherMaps = createLeatherMaps(maxAniso);
  const brassRoughMap = createAgedBrassRoughnessMap(maxAniso);
  const contactShadowTex = createSoftContactShadowTexture(p.night);
  const heroHaloTex = createSoftLampHaloTexture(p.bulbCore, p.gold);

  // Two dappled wood coat variants for believable hand-painted variety
  const horseCoatA = createDappledHorseMaps(maxAniso, 1, 0.14);
  const horseCoatB = createDappledHorseMaps(maxAniso, 2, 0.26);

  textures.push(
    canopyMaps.map,
    canopyMaps.bumpMap,
    leatherMaps.map,
    leatherMaps.bumpMap,
    brassRoughMap,
    contactShadowTex,
    heroHaloTex,
    horseCoatA.map,
    horseCoatA.roughnessMap,
    horseCoatB.map,
    horseCoatB.roughnessMap
  );

  // Aged brushed brass poles — target roughness 0.30
  const agedBrassMat = new THREE.MeshStandardMaterial({
    color: p.brassAged,
    metalness: 0.85,
    roughness: 0.3,
    roughnessMap: brassRoughMap,
  });

  const trimBrassMat = new THREE.MeshStandardMaterial({
    color: p.gold,
    metalness: 0.88,
    roughness: 0.3,
    roughnessMap: brassRoughMap,
  });

  const mirrorPanelMat = new THREE.MeshStandardMaterial({
    color: mixHex(p.ivory, p.gold, 0.14),
    metalness: 0.88,
    roughness: 0.2,
  });

  // Aged stitched leather saddles
  const saddleLeatherMat = new THREE.MeshStandardMaterial({
    map: leatherMaps.map,
    bumpMap: leatherMaps.bumpMap,
    bumpScale: 0.015,
    metalness: 0.0,
    roughness: 0.62,
  });

  // Deep matte burgundy wool trim for base band & deck
  const velvetBaseMat = new THREE.MeshPhysicalMaterial({
    color: p.velvetDeep,
    metalness: 0.0,
    roughness: 0.92,
    sheen: 0.2,
    sheenRoughness: 0.85,
    sheenColor: new THREE.Color(p.burgundy),
  });

  // Deep burgundy woven fabric canopy with visible weave
  const canopyMat = new THREE.MeshPhysicalMaterial({
    map: canopyMaps.map,
    bumpMap: canopyMaps.bumpMap,
    bumpScale: 0.022,
    roughness: 0.94,
    metalness: 0.0,
    sheen: 0.16,
    sheenRoughness: 0.9,
    sheenColor: new THREE.Color(p.burgundy),
  });

  // Matte faintly blue snow settling on canopy rim
  const snowCapMat = new THREE.MeshStandardMaterial({
    color: mixHex(p.moonlight, p.snowShadow, 0.55),
    roughness: 0.96,
    metalness: 0.0,
  });

  // Dappled painted carved wood horses — target roughness 0.45
  const horseMatA = new THREE.MeshStandardMaterial({
    map: horseCoatA.map,
    roughnessMap: horseCoatA.roughnessMap,
    metalness: 0.0,
    roughness: 0.45,
  });

  const horseMatB = new THREE.MeshStandardMaterial({
    map: horseCoatB.map,
    roughnessMap: horseCoatB.roughnessMap,
    metalness: 0.0,
    roughness: 0.45,
  });

  const maneBrassMat = new THREE.MeshStandardMaterial({
    color: mixHex(p.woodWear, p.gold, 0.28),
    metalness: 0.32,
    roughness: 0.56,
  });

  const eyeMat = new THREE.MeshStandardMaterial({
    color: p.ink,
    metalness: 0.08,
    roughness: 0.14,
  });

  const catchlightMat = new THREE.MeshBasicMaterial({ color: p.ivory });

  const glassGlobeMat = new THREE.MeshStandardMaterial({
    color: p.ivory,
    transparent: true,
    opacity: 0.26,
    roughness: 0.22,
    metalness: 0.04,
    depthWrite: false,
  });

  const makeBulbMat = () =>
    new THREE.MeshStandardMaterial({
      color: p.bulbOff,
      emissive: p.gold,
      emissiveIntensity: 0,
      roughness: 0.2,
      metalness: 0.0,
    });

  const heroBulbMat = makeBulbMat();
  const valancePlinthBulbMat = makeBulbMat();
  const domeCupolaBulbMat = makeBulbMat();

  const starMat = new THREE.MeshStandardMaterial({
    color: p.brassLit,
    emissive: p.gold,
    emissiveIntensity: 0.06,
    metalness: 0.85,
    roughness: 0.28,
  });

  const ribbonMat = new THREE.MeshBasicMaterial({
    color: p.gold,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    visible: false,
  });

  ownedMaterials.push(
    agedBrassMat,
    trimBrassMat,
    mirrorPanelMat,
    saddleLeatherMat,
    velvetBaseMat,
    canopyMat,
    snowCapMat,
    horseMatA,
    horseMatB,
    maneBrassMat,
    eyeMat,
    catchlightMat,
    glassGlobeMat,
    heroBulbMat,
    valancePlinthBulbMat,
    domeCupolaBulbMat,
    starMat,
    ribbonMat
  );

  const root = new THREE.Group();

  // Soft contact shadow so carousel sits with real weight on the snow
  const shadowGeo = new THREE.PlaneGeometry(8.8, 8.8);
  geometries.push(shadowGeo);
  const contactShadow = new THREE.Mesh(
    shadowGeo,
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.9,
    })
  );
  ownedMaterials.push(contactShadow.material);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  root.add(contactShadow);

  // Stepped ornate Lathe plinth
  const plinthPoints = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(2.74, 0),
    new THREE.Vector2(2.68, 0.14),
    new THREE.Vector2(2.48, 0.24),
    new THREE.Vector2(2.42, 0.44),
    new THREE.Vector2(2.58, 0.52),
    new THREE.Vector2(2.5, 0.6),
    new THREE.Vector2(0, 0.6),
  ];
  const plinth = new THREE.Mesh(new THREE.LatheGeometry(plinthPoints, 48), agedBrassMat);
  plinth.receiveShadow = !isSoftwareGl;
  plinth.castShadow = !isSoftwareGl;
  root.add(plinth);

  const baseBand = new THREE.Mesh(
    new THREE.CylinderGeometry(2.45, 2.45, 0.22, 40, 1, true),
    velvetBaseMat
  );
  baseBand.position.y = 0.34;
  root.add(baseBand);

  for (const [ry, rr, tube] of [
    [0.14, 2.66, 0.036],
    [0.45, 2.46, 0.034],
    [0.6, 2.5, 0.04],
  ]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, tube, 10, 64), trimBrassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    root.add(ring);
  }

  const spinner = new THREE.Group();
  spinner.position.y = 0.6;
  root.add(spinner);

  const deckPlate = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.38, 0.1, 48), velvetBaseMat);
  deckPlate.position.y = 0.05;
  deckPlate.receiveShadow = !isSoftwareGl;
  spinner.add(deckPlate);

  // Mirrored octagonal central drum
  const coreDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.7, 2.18, 8), velvetBaseMat);
  coreDrum.position.y = 1.14;
  spinner.add(coreDrum);

  const panelGeo = new THREE.BoxGeometry(0.42, 1.72, 0.03);
  const frameGeo = new THREE.BoxGeometry(0.46, 1.78, 0.02);
  const pilasterGeo = new THREE.CylinderGeometry(0.035, 0.04, 2.14, 10);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const panelA = a + Math.PI / 8;

    const pilaster = new THREE.Mesh(pilasterGeo, trimBrassMat);
    pilaster.position.set(Math.cos(a) * 0.68, 1.14, Math.sin(a) * 0.68);
    spinner.add(pilaster);

    const frame = new THREE.Mesh(frameGeo, agedBrassMat);
    frame.position.set(Math.cos(panelA) * 0.635, 1.14, Math.sin(panelA) * 0.635);
    frame.rotation.y = -panelA + Math.PI / 2;
    spinner.add(frame);

    const mirror = new THREE.Mesh(panelGeo, mirrorPanelMat);
    mirror.position.set(Math.cos(panelA) * 0.645, 1.14, Math.sin(panelA) * 0.645);
    mirror.rotation.y = -panelA + Math.PI / 2;
    spinner.add(mirror);
  }

  for (const ty of [0.16, 1.14, 2.12]) {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.045, 10, 32), trimBrassMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = ty;
    spinner.add(collar);
  }

  // 12 outer twisted aged brass spiral poles
  const straightCoreGeo = new THREE.CylinderGeometry(0.024, 0.028, 2.26, 8);
  const helixGeo = createTwistedPoleGeometry(2.24, 0.034, 0.014, 4);
  const collarRingGeo = new THREE.TorusGeometry(0.06, 0.017, 6, 14);
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const px = Math.cos(angle) * 2.08;
    const pz = Math.sin(angle) * 2.08;
    const poleCore = new THREE.Mesh(straightCoreGeo, agedBrassMat);
    poleCore.position.set(px, 1.18, pz);
    poleCore.castShadow = !isSoftwareGl;
    spinner.add(poleCore);

    const helix = new THREE.Mesh(helixGeo, trimBrassMat);
    helix.position.set(px, 0.06, pz);
    spinner.add(helix);

    const capBottom = new THREE.Mesh(collarRingGeo, trimBrassMat);
    capBottom.rotation.x = Math.PI / 2;
    capBottom.position.set(px, 0.14, pz);
    spinner.add(capBottom);
  }

  // 6 sculpted dappled painted wooden horses with stitched leather saddles
  const horseRigs: CarouselRig['horseRigs'] = [];
  let macroHorseLocalOffset = new THREE.Vector3(1.54, 1.84, 0.25);

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const radius = 1.54;
    const rig = new THREE.Group();
    const { group: horse, headLocalOffset } = createSculptedHorse(
      i % 2 === 0 ? horseMatA : horseMatB,
      maneBrassMat,
      trimBrassMat,
      saddleLeatherMat,
      eyeMat,
      catchlightMat,
      !isSoftwareGl
    );
    horse.scale.setScalar(0.98);
    rig.position.set(Math.cos(angle) * radius, 0.96, Math.sin(angle) * radius);
    rig.rotation.y = -angle - Math.PI / 2;
    rig.add(horse);

    const mountRod = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 2.24, 8), trimBrassMat);
    mountRod.position.set(0.02, 0.26, 0);
    rig.add(mountRod);

    const mountHelix = new THREE.Mesh(createTwistedPoleGeometry(2.2, 0.028, 0.01, 5), agedBrassMat);
    mountHelix.position.set(0.02, -0.84, 0);
    rig.add(mountHelix);

    spinner.add(rig);
    const phase = (i / 6) * Math.PI * 2;
    horseRigs.push({
      group: rig,
      baseY: 0.96,
      phase,
      basePitch: (i % 2 === 0 ? 1 : -1) * 0.03,
    });

    if (i === 0) {
      const worldHead = headLocalOffset
        .clone()
        .multiplyScalar(0.98)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), rig.rotation.y);
      macroHorseLocalOffset = new THREE.Vector3(
        rig.position.x + worldHead.x,
        spinner.position.y + rig.position.y + worldHead.y,
        rig.position.z + worldHead.z
      );
    }
  }

  // Canopy cornice & striped woven burgundy fabric roof dome
  const cornice = new THREE.Mesh(new THREE.CylinderGeometry(2.44, 2.32, 0.34, 48), agedBrassMat);
  cornice.position.y = 2.46;
  cornice.castShadow = !isSoftwareGl;
  spinner.add(cornice);

  const valance = new THREE.Mesh(
    new THREE.CylinderGeometry(2.35, 2.33, 0.24, 48, 1, true),
    canopyMat
  );
  valance.position.y = 2.22;
  spinner.add(valance);

  const valanceRim = new THREE.Mesh(new THREE.TorusGeometry(2.33, 0.022, 8, 64), trimBrassMat);
  valanceRim.rotation.x = Math.PI / 2;
  valanceRim.position.y = 2.1;
  spinner.add(valanceRim);

  const scallopArchGeo = new THREE.TorusGeometry(0.155, 0.015, 6, 12, Math.PI);
  const beadGeo = new THREE.SphereGeometry(0.028, 8, 8);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const arch = new THREE.Mesh(scallopArchGeo, trimBrassMat);
    arch.position.set(Math.cos(a) * 2.33, 2.1, Math.sin(a) * 2.33);
    arch.rotation.y = -a + Math.PI / 2;
    arch.rotation.z = Math.PI;
    spinner.add(arch);

    const cuspA = a + Math.PI / 24;
    const bead = new THREE.Mesh(beadGeo, trimBrassMat);
    bead.position.set(Math.cos(cuspA) * 2.33, 2.085, Math.sin(cuspA) * 2.33);
    spinner.add(bead);
  }

  const domePoints = [
    new THREE.Vector2(2.44, 0),
    new THREE.Vector2(2.18, 0.28),
    new THREE.Vector2(1.78, 0.6),
    new THREE.Vector2(1.24, 0.94),
    new THREE.Vector2(0.76, 1.24),
    new THREE.Vector2(0.46, 1.54),
    new THREE.Vector2(0.32, 1.6),
    new THREE.Vector2(0, 1.62),
  ];
  const dome = new THREE.Mesh(new THREE.LatheGeometry(domePoints, 48), canopyMat);
  dome.position.y = 2.62;
  dome.castShadow = !isSoftwareGl;
  dome.receiveShadow = !isSoftwareGl;
  spinner.add(dome);

  const snowRim = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.056, 10, 48), snowCapMat);
  snowRim.rotation.x = Math.PI / 2;
  snowRim.scale.set(1, 1, 0.44);
  snowRim.position.y = 2.64;
  spinner.add(snowRim);

  const snowMid = new THREE.Mesh(new THREE.TorusGeometry(1.21, 0.04, 8, 36), snowCapMat);
  snowMid.rotation.x = Math.PI / 2;
  snowMid.scale.set(1, 1, 0.36);
  snowMid.position.y = 3.57;
  spinner.add(snowMid);

  const ribCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.42, 2.62, 0),
    new THREE.Vector3(1.86, 3.12, 0),
    new THREE.Vector3(1.18, 3.58, 0),
    new THREE.Vector3(0.48, 4.08, 0),
    new THREE.Vector3(0.32, 4.18, 0),
  ]);
  const ribGeo = new THREE.TubeGeometry(ribCurve, 20, 0.04, 8, false);
  for (let i = 0; i < 12; i++) {
    const rib = new THREE.Mesh(ribGeo, agedBrassMat);
    rib.rotation.y = (i / 12) * Math.PI * 2;
    spinner.add(rib);
  }

  // Cupola & 8-point antique gold star spire
  const cupolaBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.22, 20), agedBrassMat);
  cupolaBase.position.y = 4.18;
  spinner.add(cupolaBase);

  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.105, 0.58, 12), trimBrassMat);
  spire.position.y = 4.54;
  spinner.add(spire);

  const topStar = new THREE.Mesh(createStarGeometry(0.34, 0.12, 8, 0.065), starMat);
  topStar.position.y = 4.92;
  spinner.add(topStar);

  // Solitary front-center opening lamp (aligns cleanly with loader lamp!)
  const heroBulbAngle = Math.PI / 2; // dead center front (+Z)
  const heroBulbLocalPos = new THREE.Vector3(
    Math.cos(heroBulbAngle) * 2.45,
    spinner.position.y + 2.46,
    Math.sin(heroBulbAngle) * 2.45
  );
  const heroBulbCore = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 12), heroBulbMat);
  heroBulbCore.position.set(Math.cos(heroBulbAngle) * 2.45, 2.46, Math.sin(heroBulbAngle) * 2.45);
  spinner.add(heroBulbCore);

  const heroBulbGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.098, 14, 14), glassGlobeMat);
  heroBulbGlobe.position.copy(heroBulbCore.position);
  spinner.add(heroBulbGlobe);

  const heroHaloMat = new THREE.SpriteMaterial({
    map: heroHaloTex,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  ownedMaterials.push(heroHaloMat);
  const heroHalo = new THREE.Sprite(heroHaloMat);
  heroHalo.position.copy(heroBulbCore.position);
  heroHalo.scale.set(0.48, 0.48, 1);
  spinner.add(heroHalo);

  // Individual cornice bulbs ordered radially away from the opening lamp so they ignite ONE BY ONE around the canopy
  const coreGeo = new THREE.SphereGeometry(0.032, 8, 8);
  const globeGeo = new THREE.SphereGeometry(0.056, 8, 8);
  geometries.push(coreGeo, globeGeo);

  const corniceBulbMats: THREE.MeshStandardMaterial[] = [];
  const corniceTotal = 28;
  for (let i = 1; i < corniceTotal; i++) {
    // Alternate left & right starting outward from heroBulbAngle so the wave wraps gracefully around the canopy
    const step = Math.ceil(i / 2);
    const dir = i % 2 === 1 ? 1 : -1;
    const a = heroBulbAngle + dir * (step / corniceTotal) * Math.PI * 2;
    const mat = makeBulbMat();
    ownedMaterials.push(mat);
    corniceBulbMats.push(mat);

    const bulb = new THREE.Mesh(coreGeo, mat);
    bulb.position.set(Math.cos(a) * 2.44, 2.48, Math.sin(a) * 2.44);
    spinner.add(bulb);

    const globe = new THREE.Mesh(globeGeo, glassGlobeMat);
    globe.position.copy(bulb.position);
    spinner.add(globe);
  }

  // Remaining lower & upper decorative rings (instanced)
  const dummy = new THREE.Object3D();
  const buildBulbRing = (positions: THREE.Vector3[], mat: THREE.Material) => {
    const cores = new THREE.InstancedMesh(coreGeo, mat, positions.length);
    const globes = new THREE.InstancedMesh(globeGeo, glassGlobeMat, positions.length);
    positions.forEach((pos, idx) => {
      dummy.position.copy(pos);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      cores.setMatrixAt(idx, dummy.matrix);
      globes.setMatrixAt(idx, dummy.matrix);
    });
    cores.instanceMatrix.needsUpdate = true;
    globes.instanceMatrix.needsUpdate = true;
    cores.computeBoundingSphere();
    globes.computeBoundingSphere();
    spinner.add(cores);
    spinner.add(globes);
  };

  const valancePlinthPts: THREE.Vector3[] = [];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    valancePlinthPts.push(new THREE.Vector3(Math.cos(a) * 2.36, 2.26, Math.sin(a) * 2.36));
    valancePlinthPts.push(new THREE.Vector3(Math.cos(a) * 2.52, -0.02, Math.sin(a) * 2.52));
  }
  buildBulbRing(valancePlinthPts, valancePlinthBulbMat);

  const domeCupolaPts: THREE.Vector3[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    domeCupolaPts.push(new THREE.Vector3(Math.cos(a) * 1.24, 3.55, Math.sin(a) * 1.24));
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    domeCupolaPts.push(new THREE.Vector3(Math.cos(a) * 0.48, 4.24, Math.sin(a) * 0.48));
  }
  buildBulbRing(domeCupolaPts, domeCupolaBulbMat);

  const _litColor = new THREE.Color(p.bulbCore);
  const _offColor = new THREE.Color(p.bulbOff);
  const _goldColor = new THREE.Color(p.gold);

  const applyBulbState = (state: BulbRingState, moodEmissiveHex?: number) => {
    const emissiveHex = moodEmissiveHex !== undefined ? moodEmissiveHex : _goldColor.getHex();
    const setRing = (mat: THREE.MeshStandardMaterial, level: number, maxIntensity: number) => {
      mat.emissive.setHex(emissiveHex);
      mat.emissiveIntensity = level * maxIntensity;
      mat.color.copy(level > 0.15 ? _litColor : _offColor);
    };

    // Bulbs-only glow tuned for bloom threshold 0.95 / strength 0.2 / radius 0.3
    setRing(heroBulbMat, state.heroBulb, 2.3);
    heroHaloMat.opacity = 0.04 + state.heroBulb * 0.3;
    heroHaloMat.color.setHex(emissiveHex);

    // Individual cornice bulbs ignite sequentially one by one around the canopy
    const n = corniceBulbMats.length;
    const wave = state.corniceWave;
    for (let i = 0; i < n; i++) {
      const startAt = (i / n) * 0.85;
      const level = Math.max(0, Math.min(1, (wave - startAt) / 0.15));
      setRing(corniceBulbMats[i], level, 1.9);
    }

    setRing(valancePlinthBulbMat, state.valancePlinthRing, 1.7);
    setRing(domeCupolaBulbMat, state.domeCupolaRing, 1.8);
    starMat.emissiveIntensity = 0.04 + state.starSpire * 0.34;
    ribbonMat.opacity = 0;
  };

  const updateKinematics = (simTime: number, spinAngle: number) => {
    spinner.rotation.y = spinAngle;
    topStar.rotation.y = -simTime * 0.38;

    for (let i = 0; i < horseRigs.length; i++) {
      const rig = horseRigs[i];
      const wave = Math.sin(simTime * 1.45 + rig.phase);
      const easeWave = Math.sign(wave) * Math.pow(Math.abs(wave), 0.9);
      rig.group.position.y = rig.baseY + easeWave * 0.14;
      rig.group.rotation.z = rig.basePitch + Math.cos(simTime * 1.45 + rig.phase) * 0.024;
    }
  };

  const dispose = () => {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.InstancedMesh).isInstancedMesh) {
        (obj as THREE.Mesh).geometry?.dispose();
      }
    });
    geometries.forEach((g) => g.dispose());
    ownedMaterials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return {
    root,
    spinner,
    topStar,
    macroHorseLocalOffset,
    heroBulbLocalPos,
    heroBulbWorldRef: heroBulbCore,
    horseRigs,
    materials: {
      saddleLeather: saddleLeatherMat,
      heroBulb: heroBulbMat,
      corniceBulbs: corniceBulbMats,
      valancePlinthBulb: valancePlinthBulbMat,
      domeCupolaBulb: domeCupolaBulbMat,
      starSpire: starMat,
      ribbon: ribbonMat,
    },
    applyBulbState,
    updateKinematics,
    dispose,
  };
}
