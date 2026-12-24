import * as THREE from 'three';
import { colorWithAlpha, getDerivedPalette, mixHex, threeHex } from '../styles/tokens';

export interface HeroChristmasDecorOptions {
  isMobile: boolean;
  isSoftwareGl: boolean;
}

export interface HeroChristmasDecorUpdateParams {
  dt: number;
  realElapsed: number;
  revealFactor: number;
  prefersReducedMotion: boolean;
  snowEnabled: boolean;
}

export interface HeroChristmasDecorController {
  root: THREE.Group;
  update: (params: HeroChristmasDecorUpdateParams) => void;
  dispose: () => void;
}

function makeRng(seedStart: number) {
  let s = seedStart;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function createSparkleTexture(ivoryHex: string, goldHex: string): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, colorWithAlpha(ivoryHex, 0.95));
  grad.addColorStop(0.32, colorWithAlpha(goldHex, 0.55));
  grad.addColorStop(1, colorWithAlpha(goldHex, 0));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLanternPaneTexture(ivoryHex: string, goldHex: string): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 34, 3, 32, 32, 32);
  grad.addColorStop(0, ivoryHex);
  grad.addColorStop(0.45, goldHex);
  grad.addColorStop(1, mixHex(goldHex, ivoryHex, 0.1));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Add-only authentic Christmas celebration courtyard decorations around the locked carousel:
 * - Flanking grand snow-dusted Christmas trees with gold garlands, baubles, micro lights, and star toppers
 * - Victorian cast-iron lampposts dressed with pine wreaths, holly berries, and burgundy velvet bows
 * - Clusters of wrapped holiday gift parcels with satin gold ribbons
 * - Sweeping evergreen garland swags connecting the courtyard lampposts and trees
 * - Softly rising golden holiday sparkles around the courtyard edges
 * Zero edits to carousel model, camera, exposure, bloom, or Midnight Lanterns world.
 */
export function createHeroChristmasDecor(
  opts: HeroChristmasDecorOptions
): HeroChristmasDecorController {
  const p = getDerivedPalette();
  const root = new THREE.Group();
  root.name = 'hero-christmas-decor';

  const rng = makeRng(20261225);
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  // Shared token-derived PBR materials (matte wood/foliage, rich burgundy, aged gold)
  const barkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: threeHex(mixHex(p.ink, p.night, 0.25)), roughness: 0.94 })
  );
  const pineRichMat = trackMat(
    new THREE.MeshStandardMaterial({ color: threeHex(p.forest), roughness: 0.88 })
  );
  const pineDeepMat = trackMat(
    new THREE.MeshStandardMaterial({ color: threeHex(p.deepForest), roughness: 0.92 })
  );
  const snowCapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: threeHex(mixHex(p.ivory, p.moonlight, 0.35)),
      roughness: 0.94,
    })
  );
  const ironMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: threeHex(mixHex(p.ink, p.night, 0.5)),
      metalness: 0.65,
      roughness: 0.42,
    })
  );
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: threeHex(p.gold),
      metalness: 0.78,
      roughness: 0.28,
    })
  );
  const burgundyVelvetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: threeHex(p.burgundy),
      roughness: 0.74,
      metalness: 0.08,
    })
  );
  const burgundyBaubleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: threeHex(p.burgundy),
      metalness: 0.55,
      roughness: 0.24,
    })
  );
  const goldBaubleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: threeHex(p.gold),
      metalness: 0.82,
      roughness: 0.2,
    })
  );
  const ivoryBaubleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: threeHex(p.ivory),
      metalness: 0.38,
      roughness: 0.3,
    })
  );
  const garlandMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: threeHex(mixHex(p.gold, p.ivory, 0.15)),
      metalness: 0.72,
      roughness: 0.35,
    })
  );
  const berryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: threeHex(p.burgundy),
      roughness: 0.45,
      metalness: 0.05,
    })
  );
  const starGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: threeHex(p.bulbCore),
      emissive: threeHex(p.gold),
      emissiveIntensity: 1.15,
      roughness: 0.25,
      metalness: 0.4,
    })
  );
  const paneTex = createLanternPaneTexture(p.ivory, p.gold);
  texs.push(paneTex);
  const lanternPaneMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: paneTex,
      emissive: threeHex(p.gold),
      emissiveMap: paneTex,
      emissiveIntensity: 0.92,
      roughness: 0.35,
    })
  );

  // Tracked dynamic lights & pulsing fairy bulbs
  const dynamicPointLights: Array<{ light: THREE.PointLight; base: number }> = [];
  const starToppers: Array<{ mesh: THREE.Object3D; phase: number }> = [];

  // Shared fairy bulb points buffer (lightweight, crisp warm twinkle)
  const fairyCoords: number[] = [];
  const fairyPhases: number[] = [];

  // ------------------------------------------------------------------
  // 1. GRAND COURTYARD CHRISTMAS TREES (framing left & right of carousel)
  // ------------------------------------------------------------------
  const treePlacements = opts.isMobile
    ? [
        { x: -6.4, z: -2.0, s: 1.16, rot: 0.2 },
        { x: 6.5, z: -2.2, s: 1.22, rot: -0.3 },
        { x: -10.8, z: -7.2, s: 0.98, rot: 0.7 },
        { x: 10.7, z: -6.8, s: 1.04, rot: 1.4 },
      ]
    : [
        { x: -6.8, z: -1.8, s: 1.22, rot: 0.2 },
        { x: 6.9, z: -2.1, s: 1.28, rot: -0.35 },
        { x: -10.8, z: -6.2, s: 1.05, rot: 0.75 },
        { x: 10.6, z: -5.8, s: 1.12, rot: 1.4 },
        { x: -14.2, z: -10.5, s: 0.94, rot: 2.1 },
        { x: 14.0, z: -10.0, s: 0.98, rot: -1.6 },
      ];

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.26, 1.05, 8));
  const tierDefs = [
    { r: 1.72, h: 1.75, y: 1.55 },
    { r: 1.38, h: 1.62, y: 2.62 },
    { r: 1.02, h: 1.48, y: 3.62 },
    { r: 0.64, h: 1.32, y: 4.55 },
  ];
  const tierGeos = tierDefs.map((t) => trackGeo(new THREE.ConeGeometry(t.r, t.h, 11)));
  const snowTrimGeos = tierDefs.map((t) =>
    trackGeo(new THREE.ConeGeometry(t.r * 0.72, t.h * 0.28, 11))
  );
  const baubleGeo = trackGeo(new THREE.SphereGeometry(0.088, 10, 8));
  const starMainGeo = trackGeo(new THREE.OctahedronGeometry(0.24, 0));
  const starSpikeGeo = trackGeo(new THREE.OctahedronGeometry(0.18, 0));

  const baubleMats = [burgundyBaubleMat, goldBaubleMat, ivoryBaubleMat];

  treePlacements.forEach((tp, treeIdx) => {
    const group = new THREE.Group();
    group.position.set(tp.x, -0.02, tp.z);
    group.scale.setScalar(tp.s);
    group.rotation.y = tp.rot;

    const trunk = new THREE.Mesh(trunkGeo, barkMat);
    trunk.position.y = 0.52;
    group.add(trunk);

    tierDefs.forEach((td, ti) => {
      const cone = new THREE.Mesh(tierGeos[ti], ti % 2 === 0 ? pineDeepMat : pineRichMat);
      cone.position.y = td.y;
      if (!opts.isSoftwareGl && treeIdx < 2) {
        cone.castShadow = true;
        cone.receiveShadow = true;
      }
      group.add(cone);

      const snow = new THREE.Mesh(snowTrimGeos[ti], snowCapMat);
      snow.position.y = td.y + td.h * 0.37;
      group.add(snow);
    });

    // Spiraling antique-gold tinsel garland wrapping cleanly up the tree
    const spiralPts: THREE.Vector3[] = [];
    const spiralTurns = 3.2;
    const spiralSteps = opts.isMobile ? 36 : 54;
    for (let i = 0; i <= spiralSteps; i++) {
      const u = i / spiralSteps;
      const y = 0.95 + u * 4.05;
      const r = (1 - u) * 1.56 + 0.14;
      const a = u * spiralTurns * Math.PI * 2;
      spiralPts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    const spiralCurve = new THREE.CatmullRomCurve3(spiralPts);
    const spiralGeo = trackGeo(new THREE.TubeGeometry(spiralCurve, spiralSteps, 0.032, 6, false));
    group.add(new THREE.Mesh(spiralGeo, garlandMat));

    // Ornament baubles distributed nicely around tiers
    const baublesPerTree = treeIdx < 2 ? (opts.isMobile ? 20 : 28) : opts.isMobile ? 10 : 14;
    for (let b = 0; b < baublesPerTree; b++) {
      const u = 0.12 + rng() * 0.76;
      const y = 0.95 + u * 3.85;
      const r = (1 - u) * 1.48 + 0.18;
      const a = rng() * Math.PI * 2;
      const bauble = new THREE.Mesh(baubleGeo, baubleMats[(b + treeIdx) % baubleMats.length]);
      bauble.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      const bs = 0.8 + rng() * 0.45;
      bauble.scale.setScalar(bs);
      group.add(bauble);
    }

    // Store world-space micro fairy lights along the garland & outer branches
    const bulbsOnTree = treeIdx < 2 ? (opts.isMobile ? 26 : 40) : opts.isMobile ? 14 : 20;
    const tmp = new THREE.Vector3();
    for (let f = 0; f < bulbsOnTree; f++) {
      const u = (f / bulbsOnTree) * 0.92 + 0.03;
      const y = 0.92 + u * 4.15;
      const r = (1 - u) * 1.56 + 0.2;
      const a = u * spiralTurns * Math.PI * 2 + (f % 2 === 0 ? 0.16 : -0.16);
      tmp.set(Math.cos(a) * r, y, Math.sin(a) * r);
      tmp.multiplyScalar(tp.s);
      tmp.applyAxisAngle(new THREE.Vector3(0, 1, 0), tp.rot);
      fairyCoords.push(tmp.x + tp.x, tmp.y - 0.02, tmp.z + tp.z);
      fairyPhases.push(rng() * Math.PI * 2);
    }

    // 8-point sculpted Bethlehem star topper
    const topper = new THREE.Group();
    topper.position.y = 5.42;
    topper.add(new THREE.Mesh(starMainGeo, starGlowMat));
    const cross = new THREE.Mesh(starSpikeGeo, brassMat);
    cross.rotation.set(Math.PI / 4, Math.PI / 4, 0);
    topper.add(cross);
    group.add(topper);
    starToppers.push({ mesh: topper, phase: rng() * Math.PI * 2 });

    // Soft local warm glow pool beneath the two hero flanking trees only
    if (treeIdx < 2 && !opts.isSoftwareGl) {
      const treePool = new THREE.PointLight(threeHex(p.gold), 1.45, 7.5, 2.0);
      treePool.position.set(0, 2.4, 1.3);
      group.add(treePool);
      dynamicPointLights.push({ light: treePool, base: 1.45 });
    }

    root.add(group);
  });

  // ------------------------------------------------------------------
  // 2. VICTORIAN LAMPPOSTS WITH PINE WREATHS & BURGUNDY BOWS
  // ------------------------------------------------------------------
  const postBaseGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.24, 0.55, 8));
  const postShaftGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.09, 2.85, 8));
  const postCollarGeo = trackGeo(new THREE.TorusGeometry(0.1, 0.026, 6, 12));
  const lampBodyGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.14, 0.44, 4));
  const lampRoofGeo = trackGeo(new THREE.ConeGeometry(0.28, 0.28, 4));
  const lampFinialGeo = trackGeo(new THREE.SphereGeometry(0.05, 8, 8));
  const wreathTorusGeo = trackGeo(new THREE.TorusGeometry(0.28, 0.075, 7, 16));
  const bowLoopGeo = trackGeo(new THREE.TorusGeometry(0.095, 0.028, 6, 10));
  const bowTailGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.22, 0.02));
  const berryGeo = trackGeo(new THREE.SphereGeometry(0.028, 6, 6));

  const postPositions = [
    { x: -4.9, z: 4.9, hasLight: true },
    { x: 4.9, z: 4.9, hasLight: true },
    { x: -8.9, z: 2.3, hasLight: false },
    { x: 8.9, z: 2.3, hasLight: false },
  ];

  postPositions.forEach((pp) => {
    const post = new THREE.Group();
    post.position.set(pp.x, -0.01, pp.z);
    // Face center courtyard slightly
    post.rotation.y = Math.atan2(-pp.x, 4 - pp.z);

    const base = new THREE.Mesh(postBaseGeo, ironMat);
    base.position.y = 0.27;
    post.add(base);

    const shaft = new THREE.Mesh(postShaftGeo, ironMat);
    shaft.position.y = 1.92;
    post.add(shaft);

    const collar = new THREE.Mesh(postCollarGeo, brassMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 3.22;
    post.add(collar);

    const lantern = new THREE.Mesh(lampBodyGeo, lanternPaneMat);
    lantern.position.y = 3.5;
    lantern.rotation.y = Math.PI / 4;
    post.add(lantern);

    const roof = new THREE.Mesh(lampRoofGeo, ironMat);
    roof.position.y = 3.84;
    roof.rotation.y = Math.PI / 4;
    post.add(roof);

    const finial = new THREE.Mesh(lampFinialGeo, brassMat);
    finial.position.y = 4.02;
    post.add(finial);

    // Evergreen pine wreath mounted facing viewer/walkway
    const wreath = new THREE.Group();
    wreath.position.set(0, 2.52, 0.12);
    wreath.add(new THREE.Mesh(wreathTorusGeo, pineRichMat));

    // Burgundy velvet bow at bottom of wreath
    const bowLeft = new THREE.Mesh(bowLoopGeo, burgundyVelvetMat);
    bowLeft.position.set(-0.08, -0.27, 0.06);
    bowLeft.rotation.z = 0.35;
    wreath.add(bowLeft);

    const bowRight = new THREE.Mesh(bowLoopGeo, burgundyVelvetMat);
    bowRight.position.set(0.08, -0.27, 0.06);
    bowRight.rotation.z = -0.35;
    wreath.add(bowRight);

    const tailL = new THREE.Mesh(bowTailGeo, burgundyVelvetMat);
    tailL.position.set(-0.055, -0.4, 0.05);
    tailL.rotation.z = 0.22;
    wreath.add(tailL);

    const tailR = new THREE.Mesh(bowTailGeo, burgundyVelvetMat);
    tailR.position.set(0.055, -0.4, 0.05);
    tailR.rotation.z = -0.22;
    wreath.add(tailR);

    // Tiny holly berries around wreath
    for (let bi = 0; bi < 6; bi++) {
      const a = (bi / 6) * Math.PI * 2 + 0.3;
      const berry = new THREE.Mesh(berryGeo, berryMat);
      berry.position.set(Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0.08);
      wreath.add(berry);
    }

    post.add(wreath);

    if (pp.hasLight && !opts.isSoftwareGl) {
      const glow = new THREE.PointLight(threeHex(p.gold), 0.95, 5.8, 2.0);
      glow.position.set(0, 3.45, 0);
      post.add(glow);
      dynamicPointLights.push({ light: glow, base: 0.95 });
    }

    root.add(post);
  });

  // ------------------------------------------------------------------
  // 3. SWEEPING EVERGREEN GARLAND SWAGS (linking flanking lampposts & trees)
  // ------------------------------------------------------------------
  const swagSpans: Array<[THREE.Vector3, THREE.Vector3]> = [
    [new THREE.Vector3(-8.9, 3.12, 2.3), new THREE.Vector3(-4.9, 3.15, 4.9)],
    [new THREE.Vector3(8.9, 3.12, 2.3), new THREE.Vector3(4.9, 3.15, 4.9)],
    [new THREE.Vector3(-8.9, 3.12, 2.3), new THREE.Vector3(-6.8, 3.25, -1.8)],
    [new THREE.Vector3(8.9, 3.12, 2.3), new THREE.Vector3(6.9, 3.25, -2.1)],
  ];
  swagSpans.forEach(([a, b]) => {
    const mid = a.clone().lerp(b, 0.5);
    mid.y -= 0.72;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const swagGeo = trackGeo(new THREE.TubeGeometry(curve, 18, 0.085, 6, false));
    root.add(new THREE.Mesh(swagGeo, pineDeepMat));

    const pts = curve.getPoints(10);
    pts.forEach((pt, idx) => {
      if (idx === 0 || idx === pts.length - 1) return;
      fairyCoords.push(pt.x, pt.y - 0.09, pt.z);
      fairyPhases.push(rng() * Math.PI * 2);
      if (idx % 3 === 0) {
        const orb = new THREE.Mesh(baubleGeo, idx % 2 === 0 ? burgundyBaubleMat : goldBaubleMat);
        orb.scale.setScalar(0.75);
        orb.position.set(pt.x, pt.y - 0.14, pt.z);
        root.add(orb);
      }
    });
  });

  // ------------------------------------------------------------------
  // 4. WRAPPED VINTAGE HOLIDAY GIFT PARCELS
  // ------------------------------------------------------------------
  const giftDefs = [
    { x: -6.1, z: -0.35, w: 0.62, h: 0.44, d: 0.58, mat: burgundyVelvetMat, rot: 0.25 },
    { x: -6.85, z: -0.5, w: 0.46, h: 0.56, d: 0.46, mat: pineRichMat, rot: -0.4 },
    { x: -5.6, z: -0.65, w: 0.42, h: 0.34, d: 0.4, mat: ivoryBaubleMat, rot: 0.65 },
    { x: 6.2, z: -0.55, w: 0.66, h: 0.48, d: 0.56, mat: pineDeepMat, rot: -0.3 },
    { x: 7.05, z: -0.7, w: 0.48, h: 0.52, d: 0.48, mat: burgundyVelvetMat, rot: 0.45 },
    { x: 5.75, z: -0.82, w: 0.38, h: 0.32, d: 0.38, mat: ivoryBaubleMat, rot: -0.6 },
    { x: -4.28, z: 4.55, w: 0.44, h: 0.34, d: 0.42, mat: burgundyVelvetMat, rot: 0.18 },
    { x: 4.3, z: 4.5, w: 0.46, h: 0.36, d: 0.44, mat: pineRichMat, rot: -0.28 },
  ];

  giftDefs.forEach((g) => {
    const gift = new THREE.Group();
    gift.position.set(g.x, -0.01, g.z);
    gift.rotation.y = g.rot;

    const boxGeo = trackGeo(new THREE.BoxGeometry(g.w, g.h, g.d));
    const box = new THREE.Mesh(boxGeo, g.mat);
    box.position.y = g.h / 2;
    gift.add(box);

    // Crossed antique-gold ribbons
    const ribXGeo = trackGeo(new THREE.BoxGeometry(g.w + 0.02, g.h + 0.02, 0.06));
    const ribX = new THREE.Mesh(ribXGeo, brassMat);
    ribX.position.y = g.h / 2;
    gift.add(ribX);

    const ribZGeo = trackGeo(new THREE.BoxGeometry(0.06, g.h + 0.02, g.d + 0.02));
    const ribZ = new THREE.Mesh(ribZGeo, brassMat);
    ribZ.position.y = g.h / 2;
    gift.add(ribZ);

    // Top ribbon bow knot
    const knot = new THREE.Mesh(bowLoopGeo, brassMat);
    knot.scale.setScalar(0.65);
    knot.position.set(-0.04, g.h + 0.05, 0);
    knot.rotation.x = 0.4;
    gift.add(knot);
    const knot2 = knot.clone();
    knot2.position.x = 0.04;
    knot2.rotation.y = Math.PI;
    gift.add(knot2);

    root.add(gift);
  });

  // ------------------------------------------------------------------
  // 5. WARM TWINKLING FAIRY-LIGHT POINTS (trees + garland swags)
  // ------------------------------------------------------------------
  const sparkleTex = createSparkleTexture(p.ivory, p.gold);
  texs.push(sparkleTex);
  const fairyGeo = trackGeo(new THREE.BufferGeometry());
  fairyGeo.setAttribute('position', new THREE.Float32BufferAttribute(fairyCoords, 3));
  const fairyMat = trackMat(
    new THREE.PointsMaterial({
      size: 0.28,
      map: sparkleTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: threeHex(mixHex(p.ivory, p.gold, 0.45)),
    })
  );
  const fairyPoints = new THREE.Points(fairyGeo, fairyMat);
  root.add(fairyPoints);

  // ------------------------------------------------------------------
  // 6. DRIFTING GOLDEN HOLIDAY SPARKLES around the courtyard edges
  // ------------------------------------------------------------------
  const moteCount = opts.isMobile ? 42 : 76;
  const motePositions = new Float32Array(moteCount * 3);
  const moteSpeeds = new Float32Array(moteCount);
  const motePhases = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    motePositions[i * 3] = side * (4.2 + rng() * 9.5);
    motePositions[i * 3 + 1] = 0.3 + rng() * 6.8;
    motePositions[i * 3 + 2] = -7.5 + rng() * 13.0;
    moteSpeeds[i] = 0.22 + rng() * 0.38;
    motePhases[i] = rng() * Math.PI * 2;
  }
  const moteGeo = trackGeo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = trackMat(
    new THREE.PointsMaterial({
      size: 0.2,
      map: sparkleTex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: threeHex(p.gold),
    })
  );
  const motePoints = new THREE.Points(moteGeo, moteMat);
  root.add(motePoints);

  const update = ({
    dt,
    realElapsed,
    revealFactor,
    prefersReducedMotion,
    snowEnabled,
  }: HeroChristmasDecorUpdateParams) => {
    const r = Math.max(0, Math.min(1, revealFactor));

    // Gently bring courtyard lights & sparkles alive with the hero opening reveal
    dynamicPointLights.forEach((entry, i) => {
      const shimmer = prefersReducedMotion
        ? 1
        : 0.92 + Math.sin(realElapsed * 1.9 + i * 2.1) * 0.08;
      entry.light.intensity = entry.base * r * shimmer;
    });

    const twinkle = prefersReducedMotion ? 1 : 0.8 + Math.sin(realElapsed * 2.4) * 0.16;
    fairyMat.opacity = 0.88 * r * twinkle;

    starGlowMat.emissiveIntensity = 0.15 + r * (prefersReducedMotion ? 1.05 : 1.05 + Math.sin(realElapsed * 1.6) * 0.16);
    lanternPaneMat.emissiveIntensity = 0.12 + r * 0.88;

    if (!prefersReducedMotion) {
      starToppers.forEach((st) => {
        st.mesh.rotation.y = realElapsed * 0.45 + st.phase;
      });
    }

    motePoints.visible = snowEnabled;
    moteMat.opacity = 0.62 * r;
    if (snowEnabled && !prefersReducedMotion) {
      const attr = moteGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < moteCount; i++) {
        let y = arr[i * 3 + 1] + moteSpeeds[i] * dt;
        const x = arr[i * 3] + Math.sin(realElapsed * 0.6 + motePhases[i]) * 0.16 * dt;
        if (y > 7.5) y = 0.25;
        arr[i * 3] = x;
        arr[i * 3 + 1] = y;
      }
      attr.needsUpdate = true;
    }
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
  };

  return { root, update, dispose };
}
