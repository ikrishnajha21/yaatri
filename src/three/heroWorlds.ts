import * as THREE from 'three';
import { colorWithAlpha, getDerivedPalette, mixHex, threeHex } from '../styles/tokens';

export interface MidnightLanternsOptions {
  isMobile: boolean;
  maxAniso: number;
}

export interface MidnightLanternsUpdateParams {
  dt: number;
  realElapsed: number;
  skyFactor: number;
  prefersReducedMotion: boolean;
  pointerX: number;
  pointerY: number;
  scrollProgress: number;
}

export interface MidnightLanternsController {
  root: THREE.Group;
  releaseLantern: (ndcX: number, ndcY: number, camera: THREE.PerspectiveCamera) => boolean;
  update: (params: MidnightLanternsUpdateParams) => void;
  dispose: () => void;
}

const SLEIGH_INTERVAL_SEC = 25.0;
const SLEIGH_CROSS_DURATION_SEC = 9.5;
const SLEIGH_FIRST_DELAY_SEC = 9.0;

function makeRng(seedStart: number) {
  let s = seedStart;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function createRadialGlowTexture(
  coreHex: string,
  midHex: string,
  coreAlpha = 0.85,
  midAlpha = 0.25
): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, colorWithAlpha(coreHex, coreAlpha));
  grad.addColorStop(0.35, colorWithAlpha(midHex, midAlpha));
  grad.addColorStop(1, colorWithAlpha(midHex, 0));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Collegiate clock face texture with Roman numerals and hands near midnight */
function createClockFaceTexture(
  ivoryHex: string,
  goldHex: string,
  inkHex: string,
  maxAniso: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.46;

  ctx.clearRect(0, 0, size, size);
  const faceGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
  faceGrad.addColorStop(0, ivoryHex);
  faceGrad.addColorStop(0.68, mixHex(ivoryHex, goldHex, 0.32));
  faceGrad.addColorStop(1, mixHex(goldHex, inkHex, 0.25));

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = faceGrad;
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = inkHex;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.84, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = colorWithAlpha(inkHex, 0.72);
  ctx.stroke();

  const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.fillStyle = inkHex;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(numerals[i], cx + Math.cos(a) * r * 0.67, cy + Math.sin(a) * r * 0.67);

    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.84, cy + Math.sin(a) * r * 0.84);
    ctx.lineTo(cx + Math.cos(a) * r * 0.94, cy + Math.sin(a) * r * 0.94);
    ctx.lineWidth = i % 3 === 0 ? 3.5 : 2;
    ctx.strokeStyle = inkHex;
    ctx.stroke();
  }

  ctx.strokeStyle = inkHex;
  ctx.lineCap = 'round';
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  const hAngle = -Math.PI / 2 - 0.14;
  ctx.lineTo(cx + Math.cos(hAngle) * r * 0.44, cy + Math.sin(hAngle) * r * 0.44);
  ctx.stroke();

  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  const mAngle = -Math.PI / 2 - 0.52;
  ctx.lineTo(cx + Math.cos(mAngle) * r * 0.66, cy + Math.sin(mAngle) * r * 0.66);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fillStyle = inkHex;
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/** Tapered rice-paper sky lantern lathe profile */
function createPaperLanternGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.09, -0.22),
    new THREE.Vector2(0.14, -0.14),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.24, 0.16),
    new THREE.Vector2(0.19, 0.3),
    new THREE.Vector2(0.1, 0.36),
    new THREE.Vector2(0.0, 0.37),
  ];
  return new THREE.LatheGeometry(pts, 10);
}

/** Composite distant collegiate university clock tower silhouette with lit clock face */
function createClockTowerGroup(
  stoneHex: string,
  slateHex: string,
  goldHex: string,
  ivoryHex: string,
  inkHex: string,
  maxAniso: number,
  disposables: { geos: THREE.BufferGeometry[]; mats: THREE.Material[]; tex: THREE.Texture[] }
): { group: THREE.Group; clockMat: THREE.MeshBasicMaterial; belfryLightMat: THREE.MeshBasicMaterial } {
  const tower = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: threeHex(stoneHex),
    roughness: 0.94,
    metalness: 0.02,
  });
  const slateMat = new THREE.MeshStandardMaterial({
    color: threeHex(slateHex),
    roughness: 0.88,
    metalness: 0.08,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: threeHex(mixHex(goldHex, inkHex, 0.3)),
    roughness: 0.36,
    metalness: 0.8,
  });

  const plinthGeo = new THREE.BoxGeometry(5.2, 3.0, 5.2);
  plinthGeo.translate(0, 1.5, 0);
  tower.add(new THREE.Mesh(plinthGeo, stoneMat));

  const shaftGeo = new THREE.BoxGeometry(4.0, 12.2, 4.0);
  shaftGeo.translate(0, 9.1, 0);
  tower.add(new THREE.Mesh(shaftGeo, stoneMat));

  const buttGeo = new THREE.BoxGeometry(0.85, 13.8, 0.85);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const b = new THREE.Mesh(buttGeo, stoneMat);
      b.position.set(sx * 2.05, 6.9, sz * 2.05);
      tower.add(b);
    }
  }

  const corniceGeo = new THREE.BoxGeometry(4.85, 0.65, 4.85);
  corniceGeo.translate(0, 15.5, 0);
  tower.add(new THREE.Mesh(corniceGeo, stoneMat));

  const clockHousingGeo = new THREE.BoxGeometry(4.35, 3.5, 4.35);
  clockHousingGeo.translate(0, 17.55, 0);
  tower.add(new THREE.Mesh(clockHousingGeo, stoneMat));

  const clockTex = createClockFaceTexture(ivoryHex, goldHex, inkHex, maxAniso);
  const clockFaceGeo = new THREE.CircleGeometry(1.38, 28);
  const clockMat = new THREE.MeshBasicMaterial({
    map: clockTex,
    color: new THREE.Color().setRGB(0.86, 0.78, 0.62),
    transparent: true,
    opacity: 0,
  });
  const frontFace = new THREE.Mesh(clockFaceGeo, clockMat);
  frontFace.position.set(0, 17.55, 2.21);
  tower.add(frontFace);
  const rightFace = new THREE.Mesh(clockFaceGeo, clockMat);
  rightFace.position.set(2.21, 17.55, 0);
  rightFace.rotation.y = Math.PI / 2;
  tower.add(rightFace);

  const belfryGeo = new THREE.BoxGeometry(3.5, 2.4, 3.5);
  belfryGeo.translate(0, 20.5, 0);
  tower.add(new THREE.Mesh(belfryGeo, stoneMat));

  const belfryLightGeo = new THREE.PlaneGeometry(1.1, 1.55);
  const belfryLightMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color().setRGB(0.66, 0.5, 0.28),
    transparent: true,
    opacity: 0,
  });
  const bfFront = new THREE.Mesh(belfryLightGeo, belfryLightMat);
  bfFront.position.set(0, 20.4, 1.78);
  tower.add(bfFront);

  const spireGeo = new THREE.ConeGeometry(2.85, 6.2, 4);
  spireGeo.rotateY(Math.PI / 4);
  spireGeo.translate(0, 24.8, 0);
  tower.add(new THREE.Mesh(spireGeo, slateMat));

  const rodGeo = new THREE.CylinderGeometry(0.05, 0.08, 1.8, 6);
  rodGeo.translate(0, 28.6, 0);
  tower.add(new THREE.Mesh(rodGeo, brassMat));

  const orbGeo = new THREE.SphereGeometry(0.2, 8, 8);
  orbGeo.translate(0, 29.1, 0);
  tower.add(new THREE.Mesh(orbGeo, brassMat));

  disposables.geos.push(
    plinthGeo,
    shaftGeo,
    buttGeo,
    corniceGeo,
    clockHousingGeo,
    clockFaceGeo,
    belfryGeo,
    belfryLightGeo,
    spireGeo,
    rodGeo,
    orbGeo
  );
  disposables.mats.push(stoneMat, slateMat, brassMat, clockMat, belfryLightMat);
  disposables.tex.push(clockTex);

  return { group: tower, clockMat, belfryLightMat };
}

/** Composite silhouette sleigh and reindeer team crossing the distant sky */
function createSleighGroup(
  inkHex: string,
  goldHex: string,
  disposables: { geos: THREE.BufferGeometry[]; mats: THREE.Material[] }
): THREE.Group {
  const sleigh = new THREE.Group();
  const darkMat = new THREE.MeshBasicMaterial({
    color: threeHex(inkHex),
    transparent: true,
    opacity: 0.9,
  });
  const warmLanternMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color().setRGB(0.86, 0.72, 0.44),
  });
  const harnessMat = new THREE.LineBasicMaterial({
    color: threeHex(mixHex(goldHex, inkHex, 0.45)),
    transparent: true,
    opacity: 0.55,
  });

  const runnerGeo = new THREE.TorusGeometry(0.85, 0.045, 5, 16, Math.PI * 0.55);
  const runnerL = new THREE.Mesh(runnerGeo, darkMat);
  runnerL.position.set(0.35, -0.05, 0.3);
  runnerL.rotation.z = Math.PI * 1.15;
  sleigh.add(runnerL);

  const railGeo = new THREE.BoxGeometry(1.55, 0.07, 0.06);
  const railL = new THREE.Mesh(railGeo, darkMat);
  railL.position.set(-0.08, -0.58, 0.28);
  sleigh.add(railL);
  const railR = railL.clone();
  railR.position.z = -0.28;
  sleigh.add(railR);

  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-0.78, -0.35);
  bodyShape.lineTo(0.68, -0.35);
  bodyShape.quadraticCurveTo(0.95, 0.08, 0.58, 0.22);
  bodyShape.lineTo(0.25, -0.05);
  bodyShape.lineTo(-0.35, -0.05);
  bodyShape.quadraticCurveTo(-0.72, 0.42, -0.92, 0.32);
  bodyShape.lineTo(-0.82, -0.35);
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, { depth: 0.56, bevelEnabled: false });
  bodyGeo.translate(0, 0, -0.28);
  sleigh.add(new THREE.Mesh(bodyGeo, darkMat));

  const riderGeo = new THREE.CapsuleGeometry(0.18, 0.34, 4, 8);
  const rider = new THREE.Mesh(riderGeo, darkMat);
  rider.position.set(-0.3, 0.28, 0);
  sleigh.add(rider);

  const lampGeo = new THREE.SphereGeometry(0.085, 6, 6);
  const lamp = new THREE.Mesh(lampGeo, warmLanternMat);
  lamp.position.set(0.75, 0.14, 0);
  sleigh.add(lamp);

  const deerBodyGeo = new THREE.CapsuleGeometry(0.13, 0.46, 3, 6);
  deerBodyGeo.rotateZ(Math.PI / 2);
  const deerNeckGeo = new THREE.CapsuleGeometry(0.07, 0.28, 3, 5);
  deerNeckGeo.rotateZ(-0.48);
  const deerLegGeo = new THREE.BoxGeometry(0.05, 0.34, 0.05);
  const antlerGeo = new THREE.ConeGeometry(0.08, 0.24, 3);

  const deerNodes: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const d = new THREE.Group();
    d.position.set(1.9 + i * 1.15, 0.05, i % 2 === 0 ? 0.18 : -0.18);
    d.add(new THREE.Mesh(deerBodyGeo, darkMat));
    const dn = new THREE.Mesh(deerNeckGeo, darkMat);
    dn.position.set(0.28, 0.22, 0);
    d.add(dn);
    const fl = new THREE.Mesh(deerLegGeo, darkMat);
    fl.position.set(0.22, -0.18, 0);
    fl.rotation.z = 0.45;
    d.add(fl);
    const bl = new THREE.Mesh(deerLegGeo, darkMat);
    bl.position.set(-0.22, -0.18, 0);
    bl.rotation.z = -0.5;
    d.add(bl);
    const ant = new THREE.Mesh(antlerGeo, darkMat);
    ant.position.set(0.36, 0.46, 0);
    ant.rotation.z = -0.22;
    d.add(ant);
    sleigh.add(d);
    deerNodes.push(d);
  }
  sleigh.userData.deerNodes = deerNodes;

  const reinsGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0.7, 0.05, 0),
    new THREE.Vector3(1.9, 0.18, 0.18),
    new THREE.Vector3(3.05, 0.22, -0.18),
    new THREE.Vector3(4.2, 0.24, 0.18),
    new THREE.Vector3(5.35, 0.24, -0.18),
  ]);
  sleigh.add(new THREE.Line(reinsGeo, harnessMat));

  disposables.geos.push(
    runnerGeo,
    railGeo,
    bodyGeo,
    riderGeo,
    lampGeo,
    deerBodyGeo,
    deerNeckGeo,
    deerLegGeo,
    antlerGeo,
    reinsGeo
  );
  disposables.mats.push(darkMat, warmLanternMat, harnessMat);

  return sleigh;
}

/**
 * Midnight Lanterns hero background layer (add-only, behind & around the locked carousel):
 * - Hundreds of instanced rising paper lanterns at varied depths
 * - Collegiate university clock tower silhouette with softly lit clock face
 * - Rare shooting star across the far upper sky
 * - Passing sleigh trailing gold dust every ~25s
 * - Subtle outer snow tint + mouse parallax + click-to-release sky lanterns
 */
export function createMidnightLanternsWorld(
  opts: MidnightLanternsOptions
): MidnightLanternsController {
  const { isMobile, maxAniso } = opts;
  const p = getDerivedPalette();
  const root = new THREE.Group();
  root.name = 'hero-midnight-lanterns-world';

  const disposables = {
    geos: [] as THREE.BufferGeometry[],
    mats: [] as THREE.Material[],
    tex: [] as THREE.Texture[],
  };

  const softGoldGlowTex = createRadialGlowTexture(p.bulbCore, p.gold, 0.85, 0.28);
  disposables.tex.push(softGoldGlowTex);

  // Far parallax wrapper shifted gently by pointer depth
  const farParallaxGroup = new THREE.Group();
  root.add(farParallaxGroup);

  // Subtle midnight indigo tint across outer snow (never touches carousel plinth r < 3.6m)
  const groundTintGeo = new THREE.PlaneGeometry(136, 136);
  groundTintGeo.rotateX(-Math.PI / 2);
  const groundTintMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    uniforms: {
      uColor: { value: new THREE.Color().setHSL(0.62, 0.42, 0.24) },
      uStrength: { value: 0.14 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uStrength;
      varying vec3 vWorldPos;
      void main() {
        float d = length(vWorldPos.xz);
        float mask = smoothstep(3.6, 8.8, d) * (1.0 - smoothstep(26.0, 62.0, d));
        float a = uStrength * mask;
        if (a < 0.002) discard;
        gl_FragColor = vec4(uColor * a, a);
      }
    `,
  });
  const groundTintMesh = new THREE.Mesh(groundTintGeo, groundTintMat);
  groundTintMesh.position.y = 0.015;
  root.add(groundTintMesh);
  disposables.geos.push(groundTintGeo);
  disposables.mats.push(groundTintMat);

  // Hundreds of rising paper lanterns behind and flanking the carousel
  const lanternGeo = createPaperLanternGeometry();
  const skyLanternCount = isMobile ? 140 : 280;
  const slData = {
    x: new Float32Array(skyLanternCount),
    z: new Float32Array(skyLanternCount),
    y0: new Float32Array(skyLanternCount),
    speed: new Float32Array(skyLanternCount),
    scale: new Float32Array(skyLanternCount),
    phase: new Float32Array(skyLanternCount),
  };
  const mRng = makeRng(1225);
  for (let i = 0; i < skyLanternCount; i++) {
    const angle = Math.PI * 1.04 + mRng() * Math.PI * 0.92;
    const r = 17 + mRng() * 44;
    slData.x[i] = Math.cos(angle) * r;
    slData.z[i] = Math.sin(angle) * r - 4;
    slData.y0[i] = mRng();
    slData.speed[i] = 0.02 + mRng() * 0.022;
    slData.scale[i] = 0.62 + mRng() * 1.05;
    slData.phase[i] = mRng() * Math.PI * 2;
  }

  const skyLanternMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uOpacity: { value: 0 },
      uBottomColor: { value: new THREE.Color().setRGB(0.92, 0.64, 0.3) },
      uTopColor: { value: new THREE.Color().setRGB(0.62, 0.28, 0.14) },
    },
    vertexShader: /* glsl */ `
      varying float vH;
      varying float vRim;
      void main() {
        vH = clamp((position.y + 0.22) / 0.59, 0.0, 1.0);
        vec3 n = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vec3 vDir = normalize(-mv.xyz);
        vRim = 1.0 - max(dot(n, vDir), 0.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBottomColor;
      uniform vec3 uTopColor;
      uniform float uOpacity;
      varying float vH;
      varying float vRim;
      void main() {
        vec3 col = mix(uBottomColor, uTopColor, smoothstep(0.05, 0.92, vH));
        float core = exp(-pow(vH - 0.18, 2.0) * 8.0) * 0.22;
        col += vec3(0.18, 0.14, 0.08) * core;
        col *= mix(1.0, 0.72, vRim * 0.6);
        gl_FragColor = vec4(col * uOpacity, uOpacity * 0.94);
      }
    `,
  });
  const skyLanternInst = new THREE.InstancedMesh(lanternGeo, skyLanternMat, skyLanternCount);
  skyLanternInst.frustumCulled = false;
  farParallaxGroup.add(skyLanternInst);
  disposables.geos.push(lanternGeo);
  disposables.mats.push(skyLanternMat);

  // University clock tower silhouette on left horizon with softly glowing clock face
  const towerBuilt = createClockTowerGroup(
    mixHex(p.night, p.ink, 0.6),
    mixHex(p.night, p.slate, 0.35),
    p.gold,
    p.ivory,
    p.ink,
    maxAniso,
    disposables
  );
  towerBuilt.group.position.set(-16.5, -0.2, -37.0);
  towerBuilt.group.rotation.y = 0.28;
  farParallaxGroup.add(towerBuilt.group);

  // Rare shooting star across far upper sky
  const shootGeo = new THREE.PlaneGeometry(5.5, 0.14);
  const shootMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uAlpha: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uAlpha;
      varying vec2 vUv;
      void main() {
        float trail = smoothstep(0.0, 1.0, vUv.x);
        float coreY = 1.0 - abs(vUv.y - 0.5) * 2.0;
        float a = pow(trail, 2.2) * pow(coreY, 2.4) * uAlpha * 0.85;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vec3(0.88, 0.9, 0.94) * a, a);
      }
    `,
  });
  const shootMesh = new THREE.Mesh(shootGeo, shootMat);
  shootMesh.rotation.z = -0.34;
  shootMesh.visible = false;
  farParallaxGroup.add(shootMesh);
  disposables.geos.push(shootGeo);
  disposables.mats.push(shootMat);
  let shootTimer = 6.0;
  let shootAge = -1;
  let shootStartX = -18;
  let shootStartY = 23;

  // Passing sleigh trailing gold dust every ~25 seconds
  const sleighGroup = createSleighGroup(p.ink, p.gold, disposables);
  sleighGroup.scale.setScalar(0.68);
  sleighGroup.visible = false;
  farParallaxGroup.add(sleighGroup);

  const dustCount = isMobile ? 36 : 72;
  const dustPos = new Float32Array(dustCount * 3);
  const dustLife = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    dustLife[i] = 0;
    dustPos[i * 3 + 1] = -999;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  dustGeo.setAttribute('aLife', new THREE.BufferAttribute(dustLife, 1));
  const dustMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2) },
      uColor: { value: new THREE.Color().setRGB(0.86, 0.72, 0.36) },
    },
    vertexShader: /* glsl */ `
      attribute float aLife;
      uniform float uPixelRatio;
      varying float vLife;
      void main() {
        vLife = aLife;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(24.0 * aLife * uPixelRatio / max(-mv.z, 1.0), 1.0, 5.2);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vLife;
      void main() {
        if (vLife <= 0.01) discard;
        float d = length(gl_PointCoord - 0.5);
        float c = pow(smoothstep(0.5, 0.0, d), 1.5);
        float a = c * vLife * 0.76;
        gl_FragColor = vec4(uColor * a, a);
      }
    `,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.frustumCulled = false;
  farParallaxGroup.add(dustPoints);
  disposables.geos.push(dustGeo);
  disposables.mats.push(dustMat);
  let dustCursor = 0;
  let dustSpawnAccum = 0;
  let sleighTimer = SLEIGH_FIRST_DELAY_SEC;
  let sleighElapsed = -1;
  let sleighDir = 1;

  // Click-to-release sky lanterns (pool of 12)
  interface ReleasedLantern {
    group: THREE.Group;
    mat: THREE.MeshBasicMaterial;
    halo: THREE.Sprite;
    active: boolean;
    age: number;
    maxAge: number;
    vx: number;
    vy: number;
    vz: number;
    swayPhase: number;
  }
  const releasedPool: ReleasedLantern[] = [];
  const sharedReleaseGeo = createPaperLanternGeometry();
  disposables.geos.push(sharedReleaseGeo);

  for (let i = 0; i < 12; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color().setRGB(0.9, 0.66, 0.34),
      transparent: true,
      opacity: 0,
    });
    const mesh = new THREE.Mesh(sharedReleaseGeo, mat);
    const haloMat = new THREE.SpriteMaterial({
      map: softGoldGlowTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.scale.setScalar(1.35);
    halo.position.y = 0.06;
    const g = new THREE.Group();
    g.add(mesh, halo);
    g.visible = false;
    root.add(g);
    disposables.mats.push(mat, haloMat);
    releasedPool.push({
      group: g,
      mat,
      halo,
      active: false,
      age: 0,
      maxAge: 16,
      vx: 0,
      vy: 1.0,
      vz: -0.6,
      swayPhase: 0,
    });
  }

  const _raycaster = new THREE.Raycaster();
  const _ndc = new THREE.Vector2();
  const _carouselGuardSphere = new THREE.Sphere(new THREE.Vector3(0, 2.75, 0), 4.0);
  const _spawnPt = new THREE.Vector3();

  const releaseLantern = (ndcX: number, ndcY: number, camera: THREE.PerspectiveCamera): boolean => {
    _ndc.set(ndcX, ndcY);
    _raycaster.setFromCamera(_ndc, camera);
    if (_raycaster.ray.intersectsSphere(_carouselGuardSphere)) return false;

    const slot = releasedPool.find((l) => !l.active) ?? releasedPool[0];
    _raycaster.ray.at(24 + Math.random() * 6, _spawnPt);
    if (_spawnPt.y < 1.2) _spawnPt.y = 1.6;
    if (_spawnPt.z > -4) _spawnPt.z = -12;

    slot.group.position.copy(_spawnPt);
    slot.group.scale.setScalar(0.85 + Math.random() * 0.25);
    slot.active = true;
    slot.age = 0;
    slot.maxAge = 14 + Math.random() * 5;
    slot.vx = (Math.random() - 0.5) * 0.35;
    slot.vy = 0.85 + Math.random() * 0.35;
    slot.vz = -0.55 - Math.random() * 0.35;
    slot.swayPhase = Math.random() * Math.PI * 2;
    slot.group.visible = true;
    return true;
  };

  const _tmpDummy = new THREE.Object3D();

  const update = (params: MidnightLanternsUpdateParams) => {
    const {
      dt,
      realElapsed,
      skyFactor,
      prefersReducedMotion,
      pointerX,
      pointerY,
      scrollProgress,
    } = params;

    const pStrength = scrollProgress > 0.8 || scrollProgress < 0.05 ? 1.15 : 0.38;
    farParallaxGroup.position.x = THREE.MathUtils.damp(farParallaxGroup.position.x, -pointerX * pStrength, 2.2, dt);
    farParallaxGroup.position.y = THREE.MathUtils.damp(farParallaxGroup.position.y, pointerY * (pStrength * 0.25), 2.2, dt);

    groundTintMat.uniforms.uStrength.value = 0.14 * skyFactor;
    skyLanternMat.uniforms.uOpacity.value = skyFactor;
    towerBuilt.clockMat.opacity = skyFactor * 0.92;
    towerBuilt.belfryLightMat.opacity = skyFactor * 0.55;

    for (let i = 0; i < skyLanternCount; i++) {
      const life = (slData.y0[i] + (prefersReducedMotion ? 0 : realElapsed * slData.speed[i])) % 1;
      const y = 1.6 + life * 34.0;
      const swayX = Math.sin(realElapsed * 0.42 + slData.phase[i]) * 1.1;
      const swayZ = Math.cos(realElapsed * 0.34 + slData.phase[i]) * 0.6;
      const env = Math.min(1, Math.min(life * 5.0, (1 - life) * 4.0));
      const sc = slData.scale[i] * env;
      _tmpDummy.position.set(slData.x[i] + swayX, y, slData.z[i] + swayZ);
      _tmpDummy.rotation.set(
        Math.sin(realElapsed * 0.7 + slData.phase[i]) * 0.06,
        slData.phase[i] + realElapsed * 0.12,
        Math.cos(realElapsed * 0.6 + slData.phase[i]) * 0.05
      );
      _tmpDummy.scale.setScalar(Math.max(sc, 0.0001));
      _tmpDummy.updateMatrix();
      skyLanternInst.setMatrixAt(i, _tmpDummy.matrix);
    }
    skyLanternInst.instanceMatrix.needsUpdate = true;

    // Rare shooting star across upper sky
    if (!prefersReducedMotion && skyFactor > 0.45) {
      if (shootAge < 0) {
        shootTimer -= dt;
        if (shootTimer <= 0) {
          shootAge = 0;
          shootStartX = -22 + Math.random() * 26;
          shootStartY = 18 + Math.random() * 9;
          shootTimer = 14 + Math.random() * 10;
        }
      } else {
        shootAge += dt;
        const sp = shootAge / 1.15;
        if (sp >= 1) {
          shootMesh.visible = false;
          shootAge = -1;
        } else {
          shootMesh.visible = true;
          shootMesh.position.set(shootStartX + sp * 28, shootStartY - sp * 9.5, -56);
          shootMat.uniforms.uAlpha.value = Math.sin(sp * Math.PI) * skyFactor;
        }
      }
    } else {
      shootMesh.visible = false;
    }

    // Passing sleigh trailing gold dust every ~25s
    if (!prefersReducedMotion && skyFactor > 0.55) {
      if (sleighElapsed < 0) {
        sleighTimer -= dt;
        if (sleighTimer <= 0) {
          sleighElapsed = 0;
          sleighDir = Math.random() > 0.5 ? 1 : -1;
          sleighGroup.scale.x = 0.68 * sleighDir;
          sleighTimer = SLEIGH_INTERVAL_SEC;
        }
      } else {
        sleighElapsed += dt;
        const t = sleighElapsed / SLEIGH_CROSS_DURATION_SEC;
        if (t >= 1) {
          sleighGroup.visible = false;
          sleighElapsed = -1;
        } else {
          sleighGroup.visible = true;
          const sx = THREE.MathUtils.lerp(-42, 42, t) * sleighDir;
          const sy = 16.5 + Math.sin(t * Math.PI) * 3.8 + Math.sin(realElapsed * 1.8) * 0.25;
          const sz = -46;
          sleighGroup.position.set(sx, sy, sz);

          const deer = sleighGroup.userData.deerNodes as THREE.Group[] | undefined;
          deer?.forEach((d, idx) => {
            d.position.y = 0.05 + Math.sin(realElapsed * 7.2 + idx * 1.2) * 0.14;
            d.rotation.z = Math.sin(realElapsed * 7.2 + idx * 1.2) * 0.08;
          });

          dustSpawnAccum += dt;
          if (dustSpawnAccum >= 0.065) {
            dustSpawnAccum = 0;
            dustPos[dustCursor * 3] = sx - sleighDir * (0.9 + Math.random() * 0.5);
            dustPos[dustCursor * 3 + 1] = sy + (Math.random() - 0.5) * 0.45;
            dustPos[dustCursor * 3 + 2] = sz + (Math.random() - 0.5) * 0.6;
            dustLife[dustCursor] = 1.0;
            dustCursor = (dustCursor + 1) % dustCount;
          }
        }
      }
    }

    let dustDirty = false;
    for (let i = 0; i < dustCount; i++) {
      if (dustLife[i] > 0) {
        dustLife[i] = Math.max(0, dustLife[i] - dt * 0.42);
        dustPos[i * 3 + 1] -= dt * 0.28;
        dustDirty = true;
      }
    }
    if (dustDirty) {
      (dustGeo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
      (dustGeo.getAttribute('aLife') as THREE.BufferAttribute).needsUpdate = true;
    }

    for (const rl of releasedPool) {
      if (!rl.active) continue;
      rl.age += dt;
      if (rl.age >= rl.maxAge) {
        rl.active = false;
        rl.group.visible = false;
        continue;
      }
      const prog = rl.age / rl.maxAge;
      rl.group.position.x += (rl.vx + Math.sin(realElapsed * 0.8 + rl.swayPhase) * 0.25) * dt;
      rl.group.position.y += rl.vy * dt;
      rl.group.position.z += rl.vz * dt;
      rl.group.rotation.z = Math.sin(realElapsed * 1.1 + rl.swayPhase) * 0.08;
      const env = Math.min(1, rl.age * 2.2) * (1 - THREE.MathUtils.smoothstep(prog, 0.72, 1.0));
      rl.mat.opacity = env * 0.94;
      (rl.halo.material as THREE.SpriteMaterial).opacity = env * 0.34;
    }
  };

  const dispose = () => {
    disposables.geos.forEach((g) => g.dispose());
    disposables.mats.forEach((m) => m.dispose());
    disposables.tex.forEach((t) => t.dispose());
  };

  return {
    root,
    releaseLantern,
    update,
    dispose,
  };
}
