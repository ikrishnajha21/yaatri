import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { getDerivedPalette, mixHex, threeHex } from '../styles/tokens';

export type DioramaVariant = 'lecture-hall' | 'conservatory-lab';

interface ProgramDiorama3DProps {
  variant: DioramaVariant;
  label: string;
}

function createWindowTexture(
  bgHex: string,
  frameHex: string,
  warmHex: string,
  coreHex: string,
  deepWarmHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 128, 192);

  const grad = ctx.createRadialGradient(64, 110, 12, 64, 102, 86);
  grad.addColorStop(0, coreHex);
  grad.addColorStop(0.5, warmHex);
  grad.addColorStop(1, deepWarmHex);

  ctx.beginPath();
  ctx.moveTo(16, 184);
  ctx.lineTo(16, 68);
  ctx.arc(64, 68, 48, Math.PI, 0, false);
  ctx.lineTo(112, 184);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = frameHex;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(64, 20);
  ctx.lineTo(64, 184);
  ctx.moveTo(16, 92);
  ctx.lineTo(112, 92);
  ctx.moveTo(16, 138);
  ctx.lineTo(112, 138);
  ctx.lineWidth = 5;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildDioramaSnow(
  count: number,
  spreadX: number,
  spreadZ: number,
  height: number,
  snowColorHex: number
): THREE.Points {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * spreadX;
    positions[i * 3 + 1] = Math.random() * height + 0.3;
    positions[i * 3 + 2] = (Math.random() - 0.5) * spreadZ;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: snowColorHex,
    size: 0.072,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  return new THREE.Points(geo, mat);
}

function addPineTree(
  parent: THREE.Group,
  x: number,
  z: number,
  scale: number,
  palette: ReturnType<typeof getDerivedPalette>,
  disposeGeos: THREE.BufferGeometry[],
  disposeMats: THREE.Material[]
) {
  const tree = new THREE.Group();
  tree.position.set(x, 0.28, z);
  tree.scale.setScalar(scale);

  const trunkGeo = new THREE.CylinderGeometry(0.09, 0.14, 0.55, 6);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: threeHex(palette.ink),
    roughness: 0.92,
  });
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 0.27;
  tree.add(trunk);

  const foliageMat = new THREE.MeshStandardMaterial({
    color: threeHex(palette.pineDark),
    roughness: 0.88,
  });
  const snowCapMat = new THREE.MeshStandardMaterial({
    color: threeHex(palette.snow),
    roughness: 0.86,
  });
  const bulbMat = new THREE.MeshBasicMaterial({ color: threeHex(palette.bulbCore) });
  disposeMats.push(trunkMat, foliageMat, snowCapMat, bulbMat);
  disposeGeos.push(trunkGeo);

  const tiers = [
    { r: 0.68, h: 1.0, y: 0.85 },
    { r: 0.52, h: 0.9, y: 1.42 },
    { r: 0.34, h: 0.78, y: 1.94 },
  ];
  tiers.forEach((t, ti) => {
    const geo = new THREE.ConeGeometry(t.r, t.h, 7);
    disposeGeos.push(geo);
    const cone = new THREE.Mesh(geo, foliageMat);
    cone.position.y = t.y;
    cone.castShadow = true;
    tree.add(cone);

    const capGeo = new THREE.ConeGeometry(t.r * 0.68, t.h * 0.36, 7);
    disposeGeos.push(capGeo);
    const cap = new THREE.Mesh(capGeo, snowCapMat);
    cap.position.y = t.y + t.h * 0.34;
    tree.add(cap);

    const bGeo = new THREE.SphereGeometry(0.032, 6, 6);
    disposeGeos.push(bGeo);
    const bulbsInTier = 4 - ti;
    for (let i = 0; i < bulbsInTier; i++) {
      const a = (i / bulbsInTier) * Math.PI * 2 + ti * 0.8;
      const b = new THREE.Mesh(bGeo, bulbMat);
      b.position.set(Math.cos(a) * t.r * 0.72, t.y - t.h * 0.25, Math.sin(a) * t.r * 0.72);
      tree.add(b);
    }
  });

  parent.add(tree);
}

function buildLectureHallDiorama(
  scene: THREE.Scene,
  p: ReturnType<typeof getDerivedPalette>,
  disposeGeos: THREE.BufferGeometry[],
  disposeMats: THREE.Material[],
  disposeTex: THREE.Texture[]
): { group: THREE.Group; snow: THREE.Points; setWarmth: (w: number) => void } {
  const group = new THREE.Group();

  const rimGeo = new THREE.BoxGeometry(8.8, 0.26, 5.4);
  const rimMat = new THREE.MeshStandardMaterial({ color: threeHex(p.ink), roughness: 0.72, metalness: 0.2 });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.position.y = 0.02;
  group.add(rim);

  const brassTrimGeo = new THREE.BoxGeometry(8.92, 0.05, 5.52);
  const brassMat = new THREE.MeshStandardMaterial({
    color: threeHex(p.brassAged),
    roughness: 0.36,
    metalness: 0.84,
  });
  const brassTrim = new THREE.Mesh(brassTrimGeo, brassMat);
  brassTrim.position.y = 0.14;
  group.add(brassTrim);

  const snowGroundGeo = new THREE.BoxGeometry(8.5, 0.24, 5.1);
  const snowMat = new THREE.MeshStandardMaterial({
    color: threeHex(p.snow),
    roughness: 0.9,
    metalness: 0.02,
  });
  const snowGround = new THREE.Mesh(snowGroundGeo, snowMat);
  snowGround.position.y = 0.24;
  snowGround.receiveShadow = true;
  group.add(snowGround);

  const walkGeo = new THREE.BoxGeometry(1.4, 0.04, 2.3);
  const walkMat = new THREE.MeshStandardMaterial({
    color: threeHex(mixHex(p.ink, p.ivory, 0.3)),
    roughness: 0.88,
  });
  const walk = new THREE.Mesh(walkGeo, walkMat);
  walk.position.set(0, 0.37, 1.35);
  group.add(walk);

  const wallGeo = new THREE.BoxGeometry(5.6, 2.15, 2.6);
  const wallMat = new THREE.MeshStandardMaterial({
    color: threeHex(mixHex(p.forest, p.ink, 0.4)),
    roughness: 0.78,
  });
  const hall = new THREE.Mesh(wallGeo, wallMat);
  hall.position.set(0, 1.43, -0.45);
  hall.castShadow = true;
  hall.receiveShadow = true;
  group.add(hall);

  const pilasterGeo = new THREE.BoxGeometry(0.24, 2.2, 0.26);
  const stoneMat = new THREE.MeshStandardMaterial({
    color: threeHex(mixHex(p.ivory, p.ink, 0.38)),
    roughness: 0.76,
  });
  [-2.74, -0.95, 0.95, 2.74].forEach((px) => {
    const pil = new THREE.Mesh(pilasterGeo, stoneMat);
    pil.position.set(px, 1.43, 0.85);
    group.add(pil);
  });

  const roofShape = new THREE.Shape();
  roofShape.moveTo(-3.12, 0);
  roofShape.lineTo(0, 1.42);
  roofShape.lineTo(3.12, 0);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 3.0, bevelEnabled: false });
  roofGeo.translate(0, 0, -1.5);
  const roofMat = new THREE.MeshStandardMaterial({ color: threeHex(p.slate), roughness: 0.8 });
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.set(0, 2.5, -0.45);
  roof.castShadow = true;
  group.add(roof);

  const snowSlopeGeo = new THREE.BoxGeometry(3.45, 0.14, 2.94);
  const leftSnow = new THREE.Mesh(snowSlopeGeo, snowMat);
  leftSnow.position.set(-1.52, 3.24, -0.45);
  leftSnow.rotation.z = Math.atan2(1.42, 3.12);
  group.add(leftSnow);

  const rightSnow = new THREE.Mesh(snowSlopeGeo, snowMat);
  rightSnow.position.set(1.52, 3.24, -0.45);
  rightSnow.rotation.z = -Math.atan2(1.42, 3.12);
  group.add(rightSnow);

  const finialGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.45, 8);
  const finial = new THREE.Mesh(finialGeo, stoneMat);
  finial.position.set(0, 4.02, -0.45);
  group.add(finial);
  const spireGeo = new THREE.ConeGeometry(0.16, 0.55, 8);
  const spire = new THREE.Mesh(spireGeo, brassMat);
  spire.position.set(0, 4.5, -0.45);
  group.add(spire);

  const wreathGeo = new THREE.TorusGeometry(0.32, 0.08, 10, 24);
  const wreathMat = new THREE.MeshStandardMaterial({ color: threeHex(p.forest), roughness: 0.85 });
  const wreath = new THREE.Mesh(wreathGeo, wreathMat);
  wreath.position.set(0, 3.05, 1.07);
  group.add(wreath);

  const bowGeo = new THREE.SphereGeometry(0.08, 8, 8);
  const crimsonMat = new THREE.MeshStandardMaterial({ color: threeHex(p.burgundy), roughness: 0.6 });
  const bow = new THREE.Mesh(bowGeo, crimsonMat);
  bow.position.set(0, 2.75, 1.13);
  group.add(bow);

  const doorFrameGeo = new THREE.BoxGeometry(1.18, 1.56, 0.22);
  const doorFrame = new THREE.Mesh(doorFrameGeo, stoneMat);
  doorFrame.position.set(0, 1.12, 0.88);
  group.add(doorFrame);

  const doorGlowGeo = new THREE.PlaneGeometry(0.76, 1.32);
  const doorGlowMat = new THREE.MeshBasicMaterial({ color: threeHex(p.gold) });
  const doorGlow = new THREE.Mesh(doorGlowGeo, doorGlowMat);
  doorGlow.position.set(0, 1.05, 1.01);
  group.add(doorGlow);

  const doorWreathGeo = new THREE.TorusGeometry(0.18, 0.045, 8, 18);
  const doorWreath = new THREE.Mesh(doorWreathGeo, wreathMat);
  doorWreath.position.set(0, 1.28, 1.04);
  group.add(doorWreath);

  const winTex = createWindowTexture(
    p.deepForest,
    p.ink,
    p.gold,
    p.bulbCore,
    mixHex(p.gold, p.ink, 0.45)
  );
  disposeTex.push(winTex);
  const winMat = new THREE.MeshBasicMaterial({ map: winTex });
  const winGeo = new THREE.PlaneGeometry(0.62, 1.12);
  [-2.18, -1.46, 1.46, 2.18].forEach((wx) => {
    const w = new THREE.Mesh(winGeo, winMat);
    w.position.set(wx, 1.44, 0.865);
    group.add(w);
  });

  const bulbGeo = new THREE.SphereGeometry(0.042, 8, 8);
  const bulbMat = new THREE.MeshBasicMaterial({ color: threeHex(p.bulbCore) });
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const x = -3.0 + t * 6.0;
    const y = 2.52 + (1 - Math.abs(t * 2 - 1)) * 1.42;
    const b = new THREE.Mesh(bulbGeo, bulbMat);
    b.position.set(x, y, 1.08);
    group.add(b);
  }
  for (let i = 0; i <= 12; i++) {
    const x = -2.75 + (i / 12) * 5.5;
    const b = new THREE.Mesh(bulbGeo, bulbMat);
    b.position.set(x, 2.48, 0.96);
    group.add(b);
  }

  const postGeo = new THREE.CylinderGeometry(0.032, 0.045, 1.05, 6);
  const lanternHeadGeo = new THREE.SphereGeometry(0.1, 10, 10);
  const postMat = new THREE.MeshStandardMaterial({ color: threeHex(p.ink), roughness: 0.45, metalness: 0.72 });
  const lanternGlowMat = new THREE.MeshBasicMaterial({ color: threeHex(p.bulbCore) });
  [-1.02, 1.02].forEach((lx) => {
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(lx, 0.86, 1.72);
    group.add(post);
    const head = new THREE.Mesh(lanternHeadGeo, lanternGlowMat);
    head.position.set(lx, 1.42, 1.72);
    group.add(head);

    const pool = new THREE.PointLight(threeHex(p.gold), 1.1, 3.6, 2);
    pool.position.set(lx, 1.38, 1.72);
    group.add(pool);
  });

  addPineTree(group, -3.45, 0.35, 1.08, p, disposeGeos, disposeMats);
  addPineTree(group, -2.95, -1.35, 0.82, p, disposeGeos, disposeMats);
  addPineTree(group, 3.45, 0.35, 1.12, p, disposeGeos, disposeMats);
  addPineTree(group, 2.95, -1.35, 0.85, p, disposeGeos, disposeMats);

  const doorLight = new THREE.PointLight(threeHex(p.gold), 1.35, 5.0, 1.8);
  doorLight.position.set(0, 1.5, 1.8);
  group.add(doorLight);

  const snow = buildDioramaSnow(60, 8.2, 5.0, 4.4, threeHex(p.ivory));
  group.add(snow);
  scene.add(group);

  disposeGeos.push(
    rimGeo, brassTrimGeo, snowGroundGeo, walkGeo, wallGeo, pilasterGeo, roofGeo,
    snowSlopeGeo, finialGeo, spireGeo, wreathGeo, bowGeo, doorFrameGeo, doorGlowGeo,
    doorWreathGeo, winGeo, bulbGeo, postGeo, lanternHeadGeo
  );
  disposeMats.push(
    rimMat, brassMat, snowMat, walkMat, wallMat, stoneMat, roofMat, wreathMat,
    crimsonMat, doorGlowMat, winMat, bulbMat, postMat, lanternGlowMat
  );

  const coolWinTint = new THREE.Color(threeHex(mixHex(p.night, p.slate, 0.55)));
  const warmWinTint = new THREE.Color(threeHex(p.ivory));
  const dimDoorColor = new THREE.Color(threeHex(mixHex(p.night, p.slate, 0.42)));
  const warmDoorColor = new THREE.Color(threeHex(p.gold));
  const dimLanternColor = new THREE.Color(threeHex(mixHex(p.slate, p.gold, 0.25)));
  const warmLanternColor = new THREE.Color(threeHex(p.bulbCore));
  const lanternPools: THREE.PointLight[] = [];
  group.traverse((obj) => {
    if ((obj as THREE.PointLight).isPointLight && obj !== doorLight) {
      lanternPools.push(obj as THREE.PointLight);
    }
  });

  const setWarmth = (w: number) => {
    const t = Math.max(0, Math.min(1, w));
    winMat.color.lerpColors(coolWinTint, warmWinTint, t);
    doorGlowMat.color.lerpColors(dimDoorColor, warmDoorColor, t);
    lanternGlowMat.color.lerpColors(dimLanternColor, warmLanternColor, t);
    bulbMat.color.lerpColors(dimLanternColor, warmLanternColor, t);
    doorLight.intensity = 0.12 + t * 1.45;
    lanternPools.forEach((pl) => {
      pl.intensity = 0.1 + t * 1.08;
    });
  };
  setWarmth(0);

  return { group, snow, setWarmth };
}

function buildConservatoryDiorama(
  scene: THREE.Scene,
  p: ReturnType<typeof getDerivedPalette>,
  disposeGeos: THREE.BufferGeometry[],
  disposeMats: THREE.Material[],
  disposeTex: THREE.Texture[]
): { group: THREE.Group; snow: THREE.Points; setWarmth: (w: number) => void } {
  const group = new THREE.Group();

  const rimGeo = new THREE.BoxGeometry(8.8, 0.26, 5.4);
  const rimMat = new THREE.MeshStandardMaterial({ color: threeHex(p.ink), roughness: 0.7, metalness: 0.22 });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.position.y = 0.02;
  group.add(rim);

  const brassTrimGeo = new THREE.BoxGeometry(8.92, 0.05, 5.52);
  const brassMat = new THREE.MeshStandardMaterial({
    color: threeHex(p.brassAged),
    roughness: 0.34,
    metalness: 0.85,
  });
  const brassTrim = new THREE.Mesh(brassTrimGeo, brassMat);
  brassTrim.position.y = 0.14;
  group.add(brassTrim);

  const snowGroundGeo = new THREE.BoxGeometry(8.5, 0.24, 5.1);
  const snowMat = new THREE.MeshStandardMaterial({
    color: threeHex(p.snow),
    roughness: 0.9,
    metalness: 0.02,
  });
  const snowGround = new THREE.Mesh(snowGroundGeo, snowMat);
  snowGround.position.y = 0.24;
  snowGround.receiveShadow = true;
  group.add(snowGround);

  const wingGeo = new THREE.BoxGeometry(6.8, 1.9, 2.35);
  const wingMat = new THREE.MeshStandardMaterial({ color: threeHex(p.velvetDeep), roughness: 0.78 });
  const wing = new THREE.Mesh(wingGeo, wingMat);
  wing.position.set(0, 1.31, -0.45);
  wing.castShadow = true;
  wing.receiveShadow = true;
  group.add(wing);

  const corniceGeo = new THREE.BoxGeometry(7.05, 0.16, 2.62);
  const cornice = new THREE.Mesh(corniceGeo, brassMat);
  cornice.position.set(0, 2.32, -0.45);
  group.add(cornice);

  const corniceSnowGeo = new THREE.BoxGeometry(6.95, 0.09, 2.48);
  const corniceSnow = new THREE.Mesh(corniceSnowGeo, snowMat);
  corniceSnow.position.set(0, 2.43, -0.45);
  group.add(corniceSnow);

  const drumGeo = new THREE.CylinderGeometry(1.42, 1.48, 0.56, 24);
  const drumMat = new THREE.MeshStandardMaterial({
    color: threeHex(mixHex(p.burgundy, p.ink, 0.35)),
    roughness: 0.68,
  });
  const drum = new THREE.Mesh(drumGeo, drumMat);
  drum.position.set(0, 2.64, -0.45);
  group.add(drum);

  const domeGeo = new THREE.SphereGeometry(1.38, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const domeMat = new THREE.MeshStandardMaterial({
    color: threeHex(p.brassAged),
    emissive: threeHex(mixHex(p.gold, p.ink, 0.55)),
    emissiveIntensity: 0.25,
    roughness: 0.34,
    metalness: 0.72,
  });
  const dome = new THREE.Mesh(domeGeo, domeMat);
  dome.position.set(0, 2.86, -0.45);
  group.add(dome);

  const ribGeo = new THREE.TorusGeometry(1.39, 0.035, 6, 32, Math.PI);
  for (let i = 0; i < 4; i++) {
    const rib = new THREE.Mesh(ribGeo, brassMat);
    rib.position.set(0, 2.86, -0.45);
    rib.rotation.y = (i / 4) * Math.PI;
    group.add(rib);
  }

  const cupolaGeo = new THREE.CylinderGeometry(0.22, 0.26, 0.42, 10);
  const cupola = new THREE.Mesh(cupolaGeo, brassMat);
  cupola.position.set(0, 4.35, -0.45);
  group.add(cupola);
  const orbGeo = new THREE.SphereGeometry(0.14, 12, 12);
  const orbMat = new THREE.MeshBasicMaterial({ color: threeHex(p.bulbCore) });
  const orb = new THREE.Mesh(orbGeo, orbMat);
  orb.position.set(0, 4.68, -0.45);
  group.add(orb);

  const bayTex = createWindowTexture(
    p.velvetDeep,
    p.ink,
    p.gold,
    p.bulbCore,
    mixHex(p.gold, p.ink, 0.45)
  );
  disposeTex.push(bayTex);
  const bayMat = new THREE.MeshBasicMaterial({ map: bayTex });
  const bayGeo = new THREE.PlaneGeometry(0.72, 1.44);
  const swagGeo = new THREE.TorusGeometry(0.36, 0.045, 6, 16, Math.PI);
  const swagMat = new THREE.MeshStandardMaterial({ color: threeHex(p.forest), roughness: 0.88 });
  const bulbGeo = new THREE.SphereGeometry(0.038, 8, 8);
  const bulbMat = new THREE.MeshBasicMaterial({ color: threeHex(p.bulbCore) });

  for (let i = -3; i <= 3; i++) {
    const bx = i * 0.92;
    const bay = new THREE.Mesh(bayGeo, bayMat);
    bay.position.set(bx, 1.18, 0.74);
    group.add(bay);

    const swag = new THREE.Mesh(swagGeo, swagMat);
    swag.position.set(bx, 2.1, 0.78);
    swag.rotation.z = Math.PI;
    group.add(swag);

    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(bx, 2.26, 0.89);
    group.add(bulb);
  }

  const poolMat = new THREE.MeshBasicMaterial({
    color: threeHex(p.gold),
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  const poolGeo = new THREE.CircleGeometry(0.75, 20);
  poolGeo.rotateX(-Math.PI / 2);
  [-1.84, 0, 1.84].forEach((px) => {
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.position.set(px, 0.37, 1.52);
    pool.scale.set(1.15, 1, 0.65);
    group.add(pool);
  });

  const bollardGeo = new THREE.CylinderGeometry(0.06, 0.075, 0.56, 8);
  const bollardTopGeo = new THREE.SphereGeometry(0.065, 8, 8);
  [-2.6, -1.0, 1.0, 2.6].forEach((lx) => {
    const b = new THREE.Mesh(bollardGeo, brassMat);
    b.position.set(lx, 0.64, 1.98);
    group.add(b);
    const top = new THREE.Mesh(bollardTopGeo, orbMat);
    top.position.set(lx, 0.94, 1.98);
    group.add(top);
  });

  addPineTree(group, -3.72, 0.75, 0.78, p, disposeGeos, disposeMats);
  addPineTree(group, 3.72, 0.75, 0.78, p, disposeGeos, disposeMats);

  const domeLight = new THREE.PointLight(threeHex(p.gold), 1.6, 6.0, 1.8);
  domeLight.position.set(0, 2.6, 1.6);
  group.add(domeLight);

  const snow = buildDioramaSnow(60, 8.2, 5.0, 4.4, threeHex(p.ivory));
  group.add(snow);
  scene.add(group);

  disposeGeos.push(
    rimGeo, brassTrimGeo, snowGroundGeo, wingGeo, corniceGeo, corniceSnowGeo,
    drumGeo, domeGeo, ribGeo, cupolaGeo, orbGeo, bayGeo, swagGeo, bulbGeo,
    poolGeo, bollardGeo, bollardTopGeo
  );
  disposeMats.push(
    rimMat, brassMat, snowMat, wingMat, drumMat, domeMat, orbMat, bayMat,
    swagMat, bulbMat, poolMat
  );

  const coolBayTint = new THREE.Color(threeHex(mixHex(p.night, p.slate, 0.52)));
  const warmBayTint = new THREE.Color(threeHex(p.ivory));
  const dimOrbColor = new THREE.Color(threeHex(mixHex(p.slate, p.gold, 0.28)));
  const warmOrbColor = new THREE.Color(threeHex(p.bulbCore));

  const setWarmth = (w: number) => {
    const t = Math.max(0, Math.min(1, w));
    bayMat.color.lerpColors(coolBayTint, warmBayTint, t);
    bulbMat.color.lerpColors(dimOrbColor, warmOrbColor, t);
    orbMat.color.lerpColors(dimOrbColor, warmOrbColor, t);
    domeMat.emissiveIntensity = 0.04 + t * 0.28;
    poolMat.opacity = 0.02 + t * 0.16;
    domeLight.intensity = 0.14 + t * 1.62;
  };
  setWarmth(0);

  return { group, snow, setWarmth };
}

function DioramaFallback({ variant, label }: ProgramDiorama3DProps) {
  const isHall = variant === 'lecture-hall';
  return (
    <div
      role="img"
      aria-label={label}
      className="flex h-full w-full items-center justify-center bg-night"
    >
      <svg viewBox="0 0 320 160" className="h-4/5 w-4/5 opacity-90" aria-hidden="true">
        {isHall ? (
          <>
            <polygon points="60,82 160,34 260,82" className="fill-deep-forest stroke-gold" strokeWidth="1.5" />
            <rect x="74" y="82" width="172" height="54" className="fill-forest" />
            {[102, 134, 186, 218].map((wx) => (
              <rect key={wx} x={wx - 8} y="96" width="16" height="28" rx="8" className="fill-gold" />
            ))}
          </>
        ) : (
          <>
            <path d="M110,78 C110,36 210,36 210,78 Z" className="fill-gold/75 stroke-gold" strokeWidth="1.5" />
            <rect x="46" y="78" width="228" height="58" className="fill-burgundy" />
            {[74, 108, 142, 176, 210, 244].map((ax) => (
              <rect key={ax} x={ax - 10} y="90" width="20" height="40" rx="10" className="fill-gold" />
            ))}
          </>
        )}
        <rect x="0" y="134" width="320" height="26" className="fill-ivory/85" />
      </svg>
    </div>
  );
}

export function ProgramDiorama3D({ variant, label }: ProgramDiorama3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const visibleRef = useRef(false);
  const [shouldMount, setShouldMount] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setShouldMount(true);
      visibleRef.current = true;
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        visibleRef.current = entry.isIntersecting;
        if (entry.isIntersecting) setShouldMount(true);
      },
      { rootMargin: '180px 0px', threshold: 0.01 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!shouldMount || webglFailed) return;
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'default',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const p = getDerivedPalette();
    const gl = renderer.getContext();
    const dbg = gl?.getExtension('WEBGL_debug_renderer_info');
    const rendererInfo = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software/i.test(rendererInfo);
    const isMobile = window.innerWidth < 768;

    const maxDpr = isSoftwareGl ? 1 : isMobile ? 1.5 : 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    canvas.addEventListener('webglcontextlost', onContextLost, false);

    const scene = new THREE.Scene();
    const isHall = variant === 'lecture-hall';
    scene.fog = new THREE.FogExp2(threeHex(p.night), 0.044);

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    camera.position.set(0, 3.65, 12.1);
    camera.lookAt(0, 1.75, -0.25);
    renderer.setSize(width, height, false);

    const hemi = new THREE.HemisphereLight(threeHex(p.moonlight), threeHex(p.night), 0.62);
    scene.add(hemi);

    const moonKey = new THREE.DirectionalLight(threeHex(p.moonlight), 1.05);
    moonKey.position.set(-6, 9, 7);
    if (!isSoftwareGl) {
      moonKey.castShadow = true;
      moonKey.shadow.mapSize.set(512, 512);
    }
    scene.add(moonKey);

    const warmRim = new THREE.DirectionalLight(threeHex(p.gold), 0.55);
    warmRim.position.set(7, 4, -5);
    scene.add(warmRim);

    const disposeGeos: THREE.BufferGeometry[] = [];
    const disposeMats: THREE.Material[] = [];
    const disposeTex: THREE.Texture[] = [];

    const rig = isHall
      ? buildLectureHallDiorama(scene, p, disposeGeos, disposeMats, disposeTex)
      : buildConservatoryDiorama(scene, p, disposeGeos, disposeMats, disposeTex);

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let warmthProgress = prefersReduced ? 1 : 0;
    rig.setWarmth(warmthProgress);
    renderer.render(scene, camera);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      if (prefersReduced) renderer.render(scene, camera);
    });
    ro.observe(container);

    let rafId = 0;
    const startTime = performance.now();
    let lastFrameTime = startTime;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min((now - lastFrameTime) * 0.001, 0.05);
      lastFrameTime = now;
      if (document.hidden || !visibleRef.current) return;

      const t = (now - startTime) * 0.001;
      if (!prefersReduced) {
        if (warmthProgress < 1) {
          warmthProgress = Math.min(1, warmthProgress + dt / 1.5);
          const eased = 1 - Math.pow(1 - warmthProgress, 3);
          rig.setWarmth(eased);
        }

        const targetYaw = pointerRef.current.x * 0.2 + Math.sin(t * 0.35) * 0.06;
        const targetPitch = 3.55 + pointerRef.current.y * 0.35 + Math.sin(t * 0.45) * 0.08;
        rig.group.rotation.y += (targetYaw - rig.group.rotation.y) * 0.055;
        camera.position.y += (targetPitch - camera.position.y) * 0.055;
        camera.lookAt(0, 1.75, -0.25);

        const attr = rig.snow.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < attr.count; i++) {
          let ny = attr.getY(i) - 0.013;
          if (ny < 0.35) ny = 4.65;
          const nx = attr.getX(i) + Math.sin(t * 0.7 + i) * 0.002;
          attr.setXY(i, nx, ny);
        }
        attr.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };

    if (!prefersReduced) {
      rafId = window.requestAnimationFrame(animate);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost, false);
      disposeGeos.forEach((g) => g.dispose());
      disposeMats.forEach((m) => m.dispose());
      disposeTex.forEach((tx) => tx.dispose());
      rig.snow.geometry.dispose();
      (rig.snow.material as THREE.Material).dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, [shouldMount, variant, webglFailed]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={label}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        pointerRef.current.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      }}
      onPointerLeave={() => {
        pointerRef.current.x = 0;
        pointerRef.current.y = 0;
      }}
      className="h-full w-full bg-night"
    >
      {webglFailed && <DioramaFallback variant={variant} label={label} />}
    </div>
  );
}
