import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildInterimCarousel, type CarouselRig } from '../three/buildCarousel';
import { getOptionalCarouselAssetConfig, loadOptionalCarouselAssets } from '../three/carouselLoader';
import {
  sampleBulbRingIntensities,
  sampleCarouselSpinFactor,
  sampleHeroCameraState,
  sampleOpeningTimeline,
  sampleTimeScale,
} from '../three/heroTimeline';
import { createNightSkyMaterial, FilmGradeShader } from '../three/winterShaders';
import {
  createMidnightLanternsWorld,
} from '../three/heroWorlds';
import { createHeroChristmasDecor } from '../three/heroChristmasDecor';
import { colorWithAlpha, getDerivedPalette, mixHex, threeHex } from '../styles/tokens';

export interface LampScreenCoords {
  xPct: number;
  yPct: number;
}

interface HeroCarouselSceneProps {
  scrollProgressRef: React.MutableRefObject<number>;
  openingActiveRef: React.MutableRefObject<boolean>;
  titleWrapRef: React.RefObject<HTMLDivElement | null>;
  snowEnabled: boolean;
  dragVelocityRef: React.MutableRefObject<number>;
  skyClickRef?: React.MutableRefObject<((ndcX: number, ndcY: number) => boolean) | null>;
  onIntroDone?: () => void;
  onLampScreenPos?: (coords: LampScreenCoords) => void;
  onReady?: () => void;
  onProgress?: (fraction: number) => void;
}

function createSnowDotTexture(): THREE.CanvasTexture {
  const p = getDerivedPalette();
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, colorWithAlpha(p.ivory, 0.92));
  grad.addColorStop(0.42, colorWithAlpha(p.moonlight, 0.48));
  grad.addColorStop(1, colorWithAlpha(p.moonlight, 0));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Matte, faintly blue uneven snow ground map with subtle wind drift imperfections */
function createSnowGroundMaps(maxAniso: number): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const p = getDerivedPalette();
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const baseSnow = mixHex(p.moonlight, p.night, 0.68);
  ctx.fillStyle = baseSnow;
  ctx.fillRect(0, 0, size, size);

  let seed = 313;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 180; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 18 + rand() * 58;
    const ry = 8 + rand() * 24;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
    g.addColorStop(0, colorWithAlpha(i % 2 === 0 ? p.moonlight : p.night, 0.14));
    g.addColorStop(1, colorWithAlpha(baseSnow, 0));
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 6);
  map.anisotropy = maxAniso;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = 256;
  bCanvas.height = 256;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = colorWithAlpha(p.ivory, 0.5);
  bCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) {
    bCtx.fillStyle = colorWithAlpha(i % 2 === 0 ? p.ivory : p.ink, 0.12);
    bCtx.beginPath();
    bCtx.arc(rand() * 256, rand() * 256, 2 + rand() * 9, 0, Math.PI * 2);
    bCtx.fill();
  }
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(8, 8);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

function createPineGroupGeometry() {
  const trunk = new THREE.CylinderGeometry(0.14, 0.24, 1.35, 6);
  trunk.translate(0, 0.675, 0);
  const foliageLower = new THREE.ConeGeometry(1.72, 2.35, 7);
  foliageLower.translate(0, 2.25, 0);
  const foliageMid = new THREE.ConeGeometry(1.32, 2.15, 7);
  foliageMid.translate(0, 3.65, 0);
  const foliageTop = new THREE.ConeGeometry(0.86, 1.95, 7);
  foliageTop.translate(0, 4.95, 0);
  return { trunk, foliageLower, foliageMid, foliageTop };
}

export function HeroCarouselScene({
  scrollProgressRef,
  openingActiveRef,
  titleWrapRef,
  snowEnabled,
  dragVelocityRef,
  skyClickRef,
  onIntroDone,
  onLampScreenPos,
  onReady,
  onProgress,
}: HeroCarouselSceneProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const snowEnabledRef = useRef(snowEnabled);
  const onIntroDoneRef = useRef(onIntroDone);
  const onLampPosRef = useRef(onLampScreenPos);
  const onReadyRef = useRef(onReady);
  const onProgressRef = useRef(onProgress);

  useEffect(() => { snowEnabledRef.current = snowEnabled; }, [snowEnabled]);
  useEffect(() => { onIntroDoneRef.current = onIntroDone; }, [onIntroDone]);
  useEffect(() => { onLampPosRef.current = onLampScreenPos; }, [onLampScreenPos]);
  useEffect(() => { onReadyRef.current = onReady; }, [onReady]);
  useEffect(() => { onProgressRef.current = onProgress; }, [onProgress]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const p = getDerivedPalette();
    const prefersReducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 768;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(threeHex(p.night), 0.022);

    const camera = new THREE.PerspectiveCamera(width / height < 0.85 ? 39 : 35, width / height, 0.1, 140);
    const initialCam = sampleHeroCameraState(prefersReducedMotion ? 1 : 0, width / height);
    camera.position.set(initialCam.position.x, initialCam.position.y, initialCam.position.z);
    camera.lookAt(initialCam.target.x, initialCam.target.y, initialCam.target.z);
    camera.updateMatrixWorld();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'default',
      });
    } catch {
      setWebglUnavailable(true);
      onReadyRef.current?.();
      return;
    }

    const glContext = renderer.getContext();
    if (!glContext || glContext.isContextLost()) {
      renderer.dispose();
      setWebglUnavailable(true);
      onReadyRef.current?.();
      return;
    }

    const isSoftwareGl = (() => {
      try {
        const ext = glContext.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : glContext.RENDERER;
        const gpu = String(glContext.getParameter(param) ?? '');
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    setWebglUnavailable(false);
    onProgressRef.current?.(0.32);

    // Calibrated ACES Filmic exposure 0.8, correct sRGB output
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.8;
    const maxDpr = isSoftwareGl ? 1 : isMobile ? 1.25 : 1.5;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(threeHex(p.night), 1);
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // HDRI reflections via RoomEnvironment capped at 0.4
    let envTex: THREE.Texture | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTex = pmrem.fromScene(roomEnv, 0.04).texture;
      scene.environment = envTex;
      scene.environmentIntensity = 0.4;
      roomEnv.dispose();
      pmrem.dispose();
    } catch {
      // Proceed gracefully if PMREM unavailable
    }

    // Quiet winter night dome (zero orange haze)
    const skyMat = createNightSkyMaterial(p.night, p.deepForest, p.ivory);
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(90, 24, 16), skyMat);
    scene.add(skyDome);

    // Subtle crisp starfield high in the sky
    const starCount = isMobile ? 96 : 180;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.36 + 0.14;
      const r = 72;
      starPos[i * 3] = Math.cos(theta) * Math.sin(phi) * r;
      starPos[i * 3 + 1] = Math.cos(phi) * r + 6;
      starPos[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * r - 12;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starFieldMat = new THREE.PointsMaterial({
      size: 0.16,
      color: p.ivory,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const starPoints = new THREE.Points(starGeo, starFieldMat);
    scene.add(starPoints);

    // Matte, faintly blue uneven snow ground with gentle distant hills
    const snowGroundMaps = createSnowGroundMaps(maxAniso);
    const groundGeo = new THREE.PlaneGeometry(140, 140, 56, 56);
    const gPos = groundGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < gPos.count; i++) {
      const gx = gPos.getX(i);
      const gz = gPos.getY(i);
      const dist = Math.hypot(gx, gz);
      const drift =
        dist > 3.6
          ? (Math.sin(gx * 0.32) * 0.07 + Math.cos(gz * 0.28) * 0.06) *
            Math.min(1, (dist - 3.6) * 0.2)
          : 0;
      const ridge =
        dist > 10 ? Math.sin(gx * 0.07) * Math.cos(gz * 0.065) * Math.min(3.2, (dist - 10) * 0.1) : 0;
      gPos.setZ(i, Math.max(-0.18, drift + ridge));
    }
    groundGeo.computeVertexNormals();
    const groundMat = new THREE.MeshStandardMaterial({
      map: snowGroundMaps.map,
      bumpMap: snowGroundMaps.bumpMap,
      bumpScale: 0.028,
      color: mixHex(p.moonlight, p.ivory, 0.25),
      roughness: 0.96,
      metalness: 0.0,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.01;
    ground.receiveShadow = !isSoftwareGl;
    scene.add(ground);

    // Distant instanced pines framing the courtyard behind the carousel
    const pineCount = isMobile ? 24 : 42;
    const pineGeos = createPineGroupGeometry();
    const pineTrunkMat = new THREE.MeshStandardMaterial({ color: p.ink, roughness: 0.96 });
    const pineFoliageMat = new THREE.MeshStandardMaterial({ color: p.pineDark, roughness: 0.94 });
    const pineTrunks = new THREE.InstancedMesh(pineGeos.trunk, pineTrunkMat, pineCount);
    const pineLower = new THREE.InstancedMesh(pineGeos.foliageLower, pineFoliageMat, pineCount);
    const pineMid = new THREE.InstancedMesh(pineGeos.foliageMid, pineFoliageMat, pineCount);
    const pineTop = new THREE.InstancedMesh(pineGeos.foliageTop, pineFoliageMat, pineCount);
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    const pineBaseA = new THREE.Color(p.pineDark);
    const pineBaseB = new THREE.Color(p.pineMid);

    let placed = 0;
    for (let i = 0; i < pineCount * 3 && placed < pineCount; i++) {
      const a = Math.PI + (i / (pineCount * 1.15)) * Math.PI * 1.65 - Math.PI * 0.82;
      const r = 24 + (i % 7) * 3.1;
      const px = Math.cos(a) * r;
      const pz = Math.sin(a) * r - 7;
      if (pz > 8 && Math.abs(px) < 16) continue;
      const s = 0.72 + ((i * 37) % 10) * 0.095;
      dummy.position.set(px, -0.1, pz);
      dummy.rotation.y = (i * 1.7) % (Math.PI * 2);
      dummy.scale.set(s, s * (0.9 + (i % 3) * 0.14), s);
      dummy.updateMatrix();
      pineTrunks.setMatrixAt(placed, dummy.matrix);
      pineLower.setMatrixAt(placed, dummy.matrix);
      pineMid.setMatrixAt(placed, dummy.matrix);
      pineTop.setMatrixAt(placed, dummy.matrix);
      tint.copy(pineBaseA).lerp(pineBaseB, (i % 5) / 4);
      pineLower.setColorAt(placed, tint);
      pineMid.setColorAt(placed, tint);
      pineTop.setColorAt(placed, tint);
      placed++;
    }
    pineTrunks.count = placed;
    pineLower.count = placed;
    pineMid.count = placed;
    pineTop.count = placed;
    for (const m of [pineTrunks, pineLower, pineMid, pineTop]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
      scene.add(m);
    }

    // Calibrated lighting rig:
    // - Warm 3000K key light
    // - Dim blue moonlight fill
    // - Thin rim light behind opposite the key
    const warm3000k = mixHex(p.ivory, p.gold, 0.44);
    const hemiLight = new THREE.HemisphereLight(threeHex(p.moonlight), threeHex(p.night), 0.28);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(threeHex(warm3000k), 1.38);
    keyLight.position.set(6.5, 8.8, 7.6);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 32;
      const d = 6.5;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const moonFillLight = new THREE.DirectionalLight(threeHex(p.moonlight), 0.56);
    moonFillLight.position.set(-8.5, 5.2, 5.0);
    scene.add(moonFillLight);

    // Thin rim light sculpting canopy edge and brass poles from behind
    const rimLight = new THREE.DirectionalLight(threeHex(p.moonlight), 0.72);
    rimLight.position.set(-5.0, 6.5, -10.5);
    scene.add(rimLight);

    // Localized soft practical light for the opening solitary brass lamp
    const heroBulbPoint = new THREE.PointLight(threeHex(warm3000k), 3.4, 5.4, 2.0);
    scene.add(heroBulbPoint);

    // Balanced warm under-canopy practical bounce
    const warmCoreLight = new THREE.PointLight(threeHex(warm3000k), 4.0, 9.2, 2.0);
    warmCoreLight.position.set(0, 2.15, 0.8);
    scene.add(warmCoreLight);

    const carouselRig: CarouselRig = buildInterimCarousel(isSoftwareGl, maxAniso);
    scene.add(carouselRig.root);
    heroBulbPoint.position.copy(carouselRig.heroBulbLocalPos);

    // Emit exact screen position of the opening solitary lamp so loader lamp matches 1:1
    const emitLampScreenPos = () => {
      const openCam = sampleHeroCameraState(0, camera.aspect);
      const tempCam = new THREE.PerspectiveCamera(openCam.fov, camera.aspect, 0.1, 140);
      tempCam.position.set(openCam.position.x, openCam.position.y, openCam.position.z);
      tempCam.lookAt(openCam.target.x, openCam.target.y, openCam.target.z);
      tempCam.updateMatrixWorld();
      const proj = carouselRig.heroBulbLocalPos.clone().project(tempCam);
      const xPct = (proj.x * 0.5 + 0.5) * 100;
      const yPct = (-proj.y * 0.5 + 0.5) * 100;
      onLampPosRef.current?.({ xPct, yPct });
    };
    emitLampScreenPos();

    let externalDispose: (() => void) | null = null;
    let externalGlbGroup: THREE.Group | null = null;
    let disposed = false;

    const assetConfig = getOptionalCarouselAssetConfig();
    if (assetConfig.glbUrl || assetConfig.hdrUrl) {
      loadOptionalCarouselAssets(renderer, assetConfig, (f) => onProgressRef.current?.(0.4 + f * 0.5))
        .then((loaded) => {
          if (disposed) {
            loaded.dispose();
            return;
          }
          externalDispose = loaded.dispose;
          if (loaded.envTexture) {
            scene.environment = loaded.envTexture;
            scene.environmentIntensity = 0.4;
          }
          if (loaded.carouselRoot) {
            externalGlbGroup = loaded.carouselRoot;
            carouselRig.root.visible = false;
            scene.add(loaded.carouselRoot);
          }
        })
        .catch(() => {
          // Retain sculptural carousel safely
        });
    }

    // Fine 3-depth parallax snowfall
    const snowTex = createSnowDotTexture();
    const makeSnowLayer = (count: number, size: number, baseOpacity: number, spreadX: number, spreadZ: number, minY: number, maxY: number) => {
      const pos = new Float32Array(count * 3);
      const spd = new Float32Array(count);
      const phase = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * spreadX;
        pos[i * 3 + 1] = minY + Math.random() * (maxY - minY);
        pos[i * 3 + 2] = (Math.random() - 0.5) * spreadZ;
        spd[i] = 0.35 + Math.random() * 0.52;
        phase[i] = Math.random() * Math.PI * 2;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({
        size,
        map: snowTex,
        transparent: true,
        opacity: baseOpacity,
        depthWrite: false,
      });
      const pts = new THREE.Points(geo, mat);
      scene.add(pts);
      return { pts, geo, mat, baseOpacity, spd, phase, count, spreadX, spreadZ, minY, maxY };
    };

    const snowLayers = [
      makeSnowLayer(isMobile ? 60 : 120, 0.058, 0.34, 36, 26, -1, 15),
      makeSnowLayer(isMobile ? 48 : 96, 0.092, 0.48, 24, 18, -1, 12),
      makeSnowLayer(isMobile ? 16 : 32, 0.135, 0.32, 16, 10, -0.5, 9.5),
    ];

    // Midnight Lanterns living background layer behind & around the locked carousel
    const midnightWorld = createMidnightLanternsWorld({
      isMobile,
      maxAniso,
    });
    scene.add(midnightWorld.root);
    if (skyClickRef) {
      skyClickRef.current = (ndcX: number, ndcY: number) =>
        midnightWorld.releaseLantern(ndcX, ndcY, camera);
    }

    // Add-only authentic Christmas celebration courtyard decorations around the carousel
    const christmasDecor = createHeroChristmasDecor({
      isMobile,
      isSoftwareGl,
    });
    scene.add(christmasDecor.root);

    // Calibrated bulb-only bloom: strength 0.2, radius 0.3, threshold 0.95
    let composer: EffectComposer | null = null;
    if (!isSoftwareGl) {
      try {
        composer = new EffectComposer(renderer);
        composer.addPass(new RenderPass(scene, camera));
        const bloomPass = new UnrealBloomPass(
          new THREE.Vector2(width, height),
          0.2,
          0.3,
          0.95
        );
        composer.addPass(bloomPass);
        composer.addPass(new ShaderPass(FilmGradeShader));
        composer.addPass(new OutputPass());
      } catch {
        composer = null;
      }
    }

    onProgressRef.current?.(0.85);

    const pointerTarget = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointerTarget.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerTarget.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      if (w < 1 || h < 1) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer?.setSize(w, h);
      emitLampScreenPos();
    };
    window.addEventListener('resize', onResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => onResize()) : null;
    resizeObserver?.observe(container);

    let frameId = 0;
    let contextLost = false;
    let tabHidden = document.hidden;
    let heroInView = true;
    let lastNow = performance.now();
    let realElapsed = 0;
    let openingElapsed = 0;
    let simElapsed = 0;
    let spinAngle = 0;
    let readySent = false;
    let introDoneSent = false;

    const afterDraw = (cb: () => void) => {
      if (disposed || contextLost || tabHidden) return;
      const gl = renderer.getContext() as WebGL2RenderingContext | null;
      if (!gl || gl.isContextLost()) return;
      const sync =
        typeof gl.fenceSync === 'function' ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 120);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed || contextLost || tabHidden || gl.isContextLost()) {
          if (!gl.isContextLost()) gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    };

    const _camPos = new THREE.Vector3();
    const _camTgt = new THREE.Vector3();
    const _groundBase = new THREE.Color(mixHex(p.moonlight, p.ivory, 0.2));
    const _goldHex = threeHex(p.gold);
    let camInitialized = false;

    if (!isSoftwareGl && !glContext.isContextLost()) {
      renderer.compile(scene, camera);
    }

    const tick = () => {
      if (disposed || contextLost || tabHidden || !heroInView) return;
      const activeGl = renderer.getContext();
      if (!activeGl || activeGl.isContextLost()) return;

      const now = performance.now();
      const rawDt = (now - lastNow) / 1000;
      lastNow = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.08);
      realElapsed += dt;

      const scrollP = prefersReducedMotion
        ? 1.0
        : Math.min(Math.max(scrollProgressRef.current, 0), 1);

      // Advance the 5-second opening sequence once the loader begins dissolving
      if (openingActiveRef.current && !prefersReducedMotion) {
        openingElapsed += dt;
      }

      const openState = sampleOpeningTimeline(prefersReducedMotion ? 10 : openingElapsed);
      // As soon as the user scrolls past 0.01, let scroll take complete control
      const scrollBlend = Math.min(1, scrollP / 0.04);
      const timeScale = prefersReducedMotion ? 1.0 : sampleTimeScale(scrollP);
      const simDt = dt * timeScale;
      simElapsed += simDt;

      const camSample = sampleHeroCameraState(scrollP, camera.aspect, {
        x: carouselRig.macroHorseLocalOffset.x,
        y: carouselRig.macroHorseLocalOffset.y,
        z: carouselRig.macroHorseLocalOffset.z,
      });

      pointerSmooth.x = THREE.MathUtils.damp(pointerSmooth.x, pointerTarget.x, 4.5, dt);
      pointerSmooth.y = THREE.MathUtils.damp(pointerSmooth.y, pointerTarget.y, 4.5, dt);

      const parallaxScale = scrollP > 0.8 || scrollP < 0.02 ? 0.28 : 0.08;
      _camPos.set(
        camSample.position.x + pointerSmooth.x * parallaxScale,
        camSample.position.y - pointerSmooth.y * (parallaxScale * 0.3),
        camSample.position.z
      );
      _camTgt.set(camSample.target.x, camSample.target.y, camSample.target.z);

      if (!camInitialized) {
        camera.position.copy(_camPos);
        camera.lookAt(_camTgt);
        camera.fov = camSample.fov;
        camera.updateProjectionMatrix();
        camInitialized = true;
      } else {
        const dampLambda = isSoftwareGl ? 24.0 : 14.0;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camPos.x, dampLambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camPos.y, dampLambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camPos.z, dampLambda, dt);
        camera.fov = THREE.MathUtils.damp(camera.fov, camSample.fov, dampLambda, dt);
        camera.updateProjectionMatrix();
        camera.lookAt(_camTgt);
      }

      // Blend 5s opening light state smoothly into scroll-driven light state
      const scrollBulbs = sampleBulbRingIntensities(scrollP, realElapsed);
      const bulbState = {
        heroBulb: THREE.MathUtils.lerp(openState.heroBulb, 1.0, scrollBlend),
        corniceWave: THREE.MathUtils.lerp(openState.corniceWave, Math.max(openState.corniceWave, scrollBulbs.corniceWave), scrollBlend),
        corniceRing: THREE.MathUtils.lerp(openState.corniceWave, Math.max(openState.corniceWave, scrollBulbs.corniceRing), scrollBlend),
        valancePlinthRing: THREE.MathUtils.lerp(openState.formReveal * 0.9, scrollBulbs.valancePlinthRing, scrollBlend),
        domeCupolaRing: THREE.MathUtils.lerp(openState.formReveal * 0.85, scrollBulbs.domeCupolaRing, scrollBlend),
        starSpire: THREE.MathUtils.lerp(openState.formReveal, scrollBulbs.starSpire, scrollBlend),
        ribbonGlow: 0,
      };
      carouselRig.applyBulbState(bulbState, _goldHex);

      // Update wordmark DOM opacity/rise smoothly with zero React re-renders
      if (titleWrapRef.current) {
        let titleOpacity = openState.titleOpacity;
        let titleY = openState.titleTranslateY;
        if (scrollP > 0.02 && scrollP < 0.8) {
          // Gently step aside during push-in / horse macro / orbit
          const fadeOut = 1 - THREE.MathUtils.smoothstep(scrollP, 0.03, 0.16);
          titleOpacity = openState.titleOpacity * fadeOut;
          titleY = (1 - fadeOut) * -14;
        } else if (scrollP >= 0.8) {
          const finalVis = THREE.MathUtils.smoothstep(scrollP, 0.82, 0.96);
          titleOpacity = finalVis;
          titleY = (1 - finalVis) * 18;
        }
        titleWrapRef.current.style.opacity = (prefersReducedMotion ? 1 : titleOpacity).toFixed(3);
        titleWrapRef.current.style.transform = `translate3d(0, ${(prefersReducedMotion ? 0 : titleY).toFixed(1)}px, 0)`;
      }

      const formFactor = THREE.MathUtils.lerp(openState.formReveal, 1.0, scrollBlend);
      const skyFactor = THREE.MathUtils.lerp(openState.skyReveal, camSample.campusReveal, scrollBlend);

      scene.environmentIntensity = 0.06 + formFactor * 0.34;
      heroBulbPoint.intensity = bulbState.heroBulb * 3.4;
      warmCoreLight.intensity = formFactor * camSample.practicalGlow * 4.0;
      keyLight.intensity = 0.04 + formFactor * camSample.practicalGlow * 1.38;
      moonFillLight.intensity = 0.06 + formFactor * camSample.moonFill * 0.56;
      rimLight.intensity = 0.08 + formFactor * 0.72;
      hemiLight.intensity = 0.04 + formFactor * 0.28;
      groundMat.color.copy(_groundBase).multiplyScalar(0.14 + formFactor * 0.86);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.density = 0.022 * camSample.fogFactor;
      }

      skyMat.uniforms.uReveal.value = skyFactor;
      starFieldMat.opacity = skyFactor * 0.58;

      if (!introDoneSent && (openState.done || prefersReducedMotion)) {
        introDoneSent = true;
        onIntroDoneRef.current?.();
      }

      midnightWorld.update({
        dt,
        realElapsed,
        skyFactor,
        prefersReducedMotion,
        pointerX: pointerSmooth.x,
        pointerY: pointerSmooth.y,
        scrollProgress: scrollP,
      });

      christmasDecor.update({
        dt,
        realElapsed,
        revealFactor: formFactor,
        prefersReducedMotion,
        snowEnabled: snowEnabledRef.current,
      });

      dragVelocityRef.current *= Math.pow(0.18, dt);
      const spinFactor = prefersReducedMotion ? 0 : sampleCarouselSpinFactor(scrollP);
      const baseSpeed = 0.24 * spinFactor;
      spinAngle += (baseSpeed + dragVelocityRef.current) * simDt;
      carouselRig.updateKinematics(simElapsed, spinAngle);
      if (externalGlbGroup) {
        externalGlbGroup.rotation.y = spinAngle;
      }

      const snowOn = snowEnabledRef.current;
      const snowAlphaMult = THREE.MathUtils.lerp(openState.snowOpacity, 1.0, scrollBlend);
      const windX = pointerSmooth.x * 0.28;
      for (const layer of snowLayers) {
        layer.pts.visible = snowOn;
        layer.mat.opacity = layer.baseOpacity * snowAlphaMult;
        if (snowOn && !prefersReducedMotion) {
          const arr = (layer.geo.getAttribute('position') as THREE.BufferAttribute).array as Float32Array;
          for (let i = 0; i < layer.count; i++) {
            let y = arr[i * 3 + 1] - layer.spd[i] * simDt;
            let x = arr[i * 3] + (windX + Math.sin(simElapsed * 0.65 + layer.phase[i]) * 0.14) * simDt;
            if (y < layer.minY) {
              y = layer.maxY;
              x = (Math.random() - 0.5) * layer.spreadX;
            }
            if (x > layer.spreadX * 0.5) x = -layer.spreadX * 0.5;
            if (x < -layer.spreadX * 0.5) x = layer.spreadX * 0.5;
            arr[i * 3] = x;
            arr[i * 3 + 1] = y;
          }
          (layer.geo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
        }
      }

      if (composer && !isSoftwareGl) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      if (!readySent) {
        readySent = true;
        onProgressRef.current?.(1);
        onReadyRef.current?.();
      }

      if (prefersReducedMotion) return;
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
    };
    const onContextRestored = () => {
      contextLost = false;
      lastNow = performance.now();
      if (!disposed && !tabHidden) tick();
    };
    const onVisibilityChange = () => {
      tabHidden = document.hidden;
      if (tabHidden) {
        cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
      } else if (!disposed && !contextLost) {
        lastNow = performance.now();
        tick();
      }
    };

    const heroViewObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const visibleNow = entries.some((e) => e.isIntersecting);
              if (visibleNow === heroInView) return;
              heroInView = visibleNow;
              if (!heroInView) {
                cancelAnimationFrame(frameId);
                window.clearTimeout(frameId);
              } else if (!disposed && !contextLost && !tabHidden) {
                lastNow = performance.now();
                tick();
              }
            },
            { threshold: 0.01 }
          )
        : null;
    heroViewObserver?.observe(container);

    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored, false);
    document.addEventListener('visibilitychange', onVisibilityChange);

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      resizeObserver?.disconnect();
      heroViewObserver?.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      if (skyClickRef) skyClickRef.current = null;
      christmasDecor.dispose();
      midnightWorld.dispose();
      externalDispose?.();
      carouselRig.dispose();
      skyDome.geometry.dispose();
      skyMat.dispose();
      starGeo.dispose();
      starFieldMat.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      snowGroundMaps.map.dispose();
      snowGroundMaps.bumpMap.dispose();
      pineGeos.trunk.dispose();
      pineGeos.foliageLower.dispose();
      pineGeos.foliageMid.dispose();
      pineGeos.foliageTop.dispose();
      pineTrunkMat.dispose();
      pineFoliageMat.dispose();
      snowLayers.forEach((l) => {
        l.geo.dispose();
        l.mat.dispose();
      });
      snowTex.dispose();
      envTex?.dispose();
      composer?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [scrollProgressRef, openingActiveRef, titleWrapRef, dragVelocityRef, skyClickRef]);

  return (
    <div
      ref={mountRef}
      data-testid="hero-3d-carousel"
      className="pointer-events-none absolute inset-0 z-10 h-full w-full"
      aria-hidden="true"
    >
      {webglUnavailable && (
        <div className="flex h-full w-full items-center justify-center bg-night">
          <div className="h-56 w-56 rounded-full border border-gold/40" />
        </div>
      )}
    </div>
  );
}
