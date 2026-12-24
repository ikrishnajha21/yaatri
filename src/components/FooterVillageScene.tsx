import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { colorWithAlpha, getDerivedPalette, mixHex, threeHex } from '../styles/tokens';

interface SmokePuff {
  sprite: THREE.Sprite;
  originX: number;
  originY: number;
  originZ: number;
  phase: number;
  speed: number;
  drift: number;
}

function createSmokeTexture(ivoryHex: string, snowShadowHex: string): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, colorWithAlpha(ivoryHex, 0.42));
  grad.addColorStop(0.55, colorWithAlpha(snowShadowHex, 0.2));
  grad.addColorStop(1, colorWithAlpha(snowShadowHex, 0));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCottageWindowTexture(
  frameHex: string,
  coreHex: string,
  goldHex: string,
  deepWarmHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = frameHex;
  ctx.fillRect(0, 0, 64, 64);
  const grad = ctx.createRadialGradient(32, 34, 4, 32, 32, 28);
  grad.addColorStop(0, coreHex);
  grad.addColorStop(0.55, goldHex);
  grad.addColorStop(1, deepWarmHex);
  ctx.fillStyle = grad;
  ctx.fillRect(8, 8, 48, 48);
  ctx.fillStyle = frameHex;
  ctx.fillRect(30, 8, 4, 48);
  ctx.fillRect(8, 30, 48, 4);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function VillageFallback() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-night"
    >
      <svg
        viewBox="0 0 1200 320"
        preserveAspectRatio="xMidYMax slice"
        className="h-full w-full opacity-60"
      >
        <path d="M0,260 Q280,210 560,252 T1200,240 L1200,320 L0,320 Z" className="fill-deep-forest" />
        <path d="M0,285 Q340,252 680,278 T1200,270 L1200,320 L0,320 Z" className="fill-forest" />
        {[120, 210, 980, 1080].map((cx) => (
          <g key={cx}>
            <rect x={cx - 26} y="232" width="52" height="36" className="fill-ink" />
            <polygon points={`${cx - 32},232 ${cx},202 ${cx + 32},232`} className="fill-ivory/80" />
            <rect x={cx - 8} y="242" width="16" height="14" className="fill-gold" />
          </g>
        ))}
        <polygon points="900,148 860,268 940,268" className="fill-deep-forest" />
        <circle cx="900" cy="144" r="5" className="fill-gold" />
      </svg>
    </div>
  );
}

export function FooterVillageScene() {
  const containerRef = useRef<HTMLDivElement>(null);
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
      { rootMargin: '220px 0px', threshold: 0.01 }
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

    const maxDpr = isSoftwareGl ? 1 : isMobile ? 1 : 1.5;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;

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
    scene.fog = new THREE.FogExp2(threeHex(p.night), 0.036);

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    const initialAspect = width / height;
    const camera = new THREE.PerspectiveCamera(
      initialAspect < 0.9 ? 54 : 38,
      initialAspect,
      0.1,
      90
    );
    camera.position.set(0, initialAspect < 0.9 ? 4.4 : 3.2, initialAspect < 0.9 ? 23.5 : 16.5);
    camera.lookAt(0, 1.45, -0.5);
    renderer.setSize(width, height, false);

    const hemi = new THREE.HemisphereLight(threeHex(p.moonlight), threeHex(p.night), 0.56);
    scene.add(hemi);

    const moon = new THREE.DirectionalLight(threeHex(p.moonlight), 0.92);
    moon.position.set(-8, 12, 9);
    scene.add(moon);

    const disposeGeos: THREE.BufferGeometry[] = [];
    const disposeMats: THREE.Material[] = [];
    const disposeTex: THREE.Texture[] = [];

    const snowMat = new THREE.MeshStandardMaterial({ color: threeHex(p.snowShadow), roughness: 0.92 });
    const pineMat = new THREE.MeshStandardMaterial({ color: threeHex(p.pineDark), roughness: 0.9 });
    const pineFarMat = new THREE.MeshStandardMaterial({ color: threeHex(p.moonShadow), roughness: 0.94 });
    const timberMat = new THREE.MeshStandardMaterial({ color: threeHex(p.ink), roughness: 0.86 });
    const slateRoofMat = new THREE.MeshStandardMaterial({ color: threeHex(p.slate), roughness: 0.84 });
    const chimneyMat = new THREE.MeshStandardMaterial({ color: threeHex(mixHex(p.ink, p.ivory, 0.2)), roughness: 0.92 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: threeHex(p.ink), roughness: 0.92 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: threeHex(p.bulbCore) });

    const winTex = createCottageWindowTexture(
      p.ink,
      p.bulbCore,
      p.gold,
      mixHex(p.gold, p.ink, 0.5)
    );
    const smokeTex = createSmokeTexture(p.ivory, p.snowShadow);
    disposeTex.push(winTex, smokeTex);
    const winMat = new THREE.MeshBasicMaterial({ map: winTex });

    disposeMats.push(snowMat, pineMat, pineFarMat, timberMat, slateRoofMat, chimneyMat, trunkMat, bulbMat, winMat);

    // Rolling snow terrain
    const groundGeo = new THREE.PlaneGeometry(54, 18, 36, 10);
    groundGeo.rotateX(-Math.PI / 2);
    const gPos = groundGeo.attributes.position;
    for (let i = 0; i < gPos.count; i++) {
      const x = gPos.getX(i);
      const z = gPos.getZ(i);
      const ridge = Math.sin(x * 0.14) * 0.48 + Math.cos(z * 0.25) * 0.24;
      const slope = z < -1.5 ? (-z - 1.5) * 0.16 : 0;
      gPos.setY(i, ridge + slope);
    }
    groundGeo.computeVertexNormals();
    const ground = new THREE.Mesh(groundGeo, snowMat);
    ground.position.y = -0.25;
    scene.add(ground);
    disposeGeos.push(groundGeo);

    const treeConeGeo = new THREE.ConeGeometry(0.95, 2.8, 6);
    const treeCapGeo = new THREE.ConeGeometry(0.62, 0.95, 6);
    disposeGeos.push(treeConeGeo, treeCapGeo);

    for (let i = 0; i < 24; i++) {
      const tx = -21 + (i / 23) * 42 + Math.sin(i * 4.3) * 0.6;
      const tz = -4.2 - (i % 3) * 1.65;
      const s = 0.72 + (i % 4) * 0.22;
      const yBase = 0.7 + Math.sin(tx * 0.14) * 0.35;
      const cone = new THREE.Mesh(treeConeGeo, i % 2 === 0 ? pineMat : pineFarMat);
      cone.position.set(tx, yBase + s * 1.25, tz);
      cone.scale.setScalar(s);
      scene.add(cone);
      const cap = new THREE.Mesh(treeCapGeo, snowMat);
      cap.position.set(tx, yBase + s * 2.15, tz);
      cap.scale.setScalar(s);
      scene.add(cap);
    }

    const smokePuffs: SmokePuff[] = [];
    const smokeMatBase = new THREE.SpriteMaterial({
      map: smokeTex,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    disposeMats.push(smokeMatBase);

    const cottageDefs = [
      { x: -10.8, z: -1.1, s: 1.05, rotY: 0.24 },
      { x: -7.9, z: 0.5, s: 0.88, rotY: 0.14 },
      { x: -5.4, z: -1.7, s: 0.92, rotY: 0.32 },
      { x: 5.8, z: -1.5, s: 0.94, rotY: -0.22 },
      { x: 8.6, z: 0.45, s: 0.98, rotY: -0.18 },
      { x: 11.4, z: -1.2, s: 0.86, rotY: -0.28 },
    ];

    const bodyGeo = new THREE.BoxGeometry(1.7, 1.05, 1.25);
    const roofGeo = new THREE.ConeGeometry(1.48, 0.88, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roofSnowGeo = new THREE.ConeGeometry(1.42, 0.6, 4);
    roofSnowGeo.rotateY(Math.PI / 4);
    const winGeo = new THREE.PlaneGeometry(0.42, 0.42);
    const chimGeo = new THREE.BoxGeometry(0.24, 0.62, 0.24);
    disposeGeos.push(bodyGeo, roofGeo, roofSnowGeo, winGeo, chimGeo);

    cottageDefs.forEach((def, idx) => {
      const c = new THREE.Group();
      const groundY = Math.sin(def.x * 0.14) * 0.42 + (def.z < -1.2 ? (-def.z - 1.2) * 0.1 : 0);
      c.position.set(def.x, groundY + 0.18, def.z);
      c.scale.setScalar(def.s);
      c.rotation.y = def.rotY;

      const body = new THREE.Mesh(bodyGeo, timberMat);
      body.position.y = 0.52;
      c.add(body);

      const roof = new THREE.Mesh(roofGeo, slateRoofMat);
      roof.scale.set(1.1, 1, 0.85);
      roof.position.y = 1.44;
      c.add(roof);

      const rSnow = new THREE.Mesh(roofSnowGeo, snowMat);
      rSnow.scale.set(1.06, 0.82, 0.82);
      rSnow.position.y = 1.62;
      c.add(rSnow);

      [-0.42, 0.42].forEach((wx) => {
        const w = new THREE.Mesh(winGeo, winMat);
        w.position.set(wx, 0.58, 0.635);
        c.add(w);
      });

      const chim = new THREE.Mesh(chimGeo, chimneyMat);
      chim.position.set(0.5, 1.56, -0.18);
      c.add(chim);

      const cottageGlow = new THREE.PointLight(threeHex(p.gold), 0.9, 4.0, 2);
      cottageGlow.position.set(0, 0.72, 1.1);
      c.add(cottageGlow);

      scene.add(c);

      const puffCount = isMobile ? 3 : 5;
      const worldChim = new THREE.Vector3(0.5, 1.92, -0.18);
      c.localToWorld(worldChim);

      for (let pf = 0; pf < puffCount; pf++) {
        const sm = smokeMatBase.clone();
        disposeMats.push(sm);
        const sprite = new THREE.Sprite(sm);
        sprite.position.copy(worldChim);
        scene.add(sprite);
        smokePuffs.push({
          sprite,
          originX: worldChim.x,
          originY: worldChim.y,
          originZ: worldChim.z,
          phase: pf / puffCount + idx * 0.19,
          speed: 0.16 + (pf % 3) * 0.03,
          drift: 0.35 + (idx % 2) * 0.18,
        });
      }
    });

    const villageTree = new THREE.Group();
    villageTree.position.set(1.9, 0.08, -0.8);

    const tTrunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 0.85, 7);
    const tTrunk = new THREE.Mesh(tTrunkGeo, trunkMat);
    tTrunk.position.y = 0.42;
    villageTree.add(tTrunk);
    disposeGeos.push(tTrunkGeo);

    const treeTiers = [
      { r: 1.55, h: 1.95, y: 1.55, bulbs: 10 },
      { r: 1.18, h: 1.72, y: 2.68, bulbs: 8 },
      { r: 0.82, h: 1.48, y: 3.68, bulbs: 6 },
      { r: 0.48, h: 1.18, y: 4.52, bulbs: 4 },
    ];
    const bulbGeo = new THREE.SphereGeometry(0.058, 7, 7);
    disposeGeos.push(bulbGeo);
    const twinklingBulbs: THREE.Mesh[] = [];

    treeTiers.forEach((tier, ti) => {
      const geo = new THREE.ConeGeometry(tier.r, tier.h, 8);
      disposeGeos.push(geo);
      const cone = new THREE.Mesh(geo, pineMat);
      cone.position.y = tier.y;
      villageTree.add(cone);

      const capGeo = new THREE.ConeGeometry(tier.r * 0.65, tier.h * 0.32, 8);
      disposeGeos.push(capGeo);
      const cap = new THREE.Mesh(capGeo, snowMat);
      cap.position.y = tier.y + tier.h * 0.36;
      villageTree.add(cap);

      for (let b = 0; b < tier.bulbs; b++) {
        const a = (b / tier.bulbs) * Math.PI * 2 + ti * 0.7;
        const bulb = new THREE.Mesh(bulbGeo, bulbMat);
        bulb.position.set(
          Math.cos(a) * tier.r * 0.76,
          tier.y - tier.h * 0.24 + (b % 2) * 0.14,
          Math.sin(a) * tier.r * 0.76
        );
        villageTree.add(bulb);
        twinklingBulbs.push(bulb);
      }
    });

    const starGeo = new THREE.OctahedronGeometry(0.22, 0);
    const star = new THREE.Mesh(starGeo, bulbMat);
    star.position.y = 5.26;
    villageTree.add(star);
    disposeGeos.push(starGeo);

    const treeLight = new THREE.PointLight(threeHex(p.gold), 2.1, 10, 1.7);
    treeLight.position.set(0, 2.8, 1.2);
    villageTree.add(treeLight);
    scene.add(villageTree);

    const starCount = isMobile ? 45 : 90;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 44;
      starPositions[i * 3 + 1] = 4.2 + Math.random() * 8.5;
      starPositions[i * 3 + 2] = -9 - Math.random() * 8;
    }
    const starsGeo = new THREE.BufferGeometry();
    starsGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starsMat = new THREE.PointsMaterial({
      color: threeHex(p.ivory),
      size: 0.1,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const stars = new THREE.Points(starsGeo, starsMat);
    scene.add(stars);
    disposeGeos.push(starsGeo);
    disposeMats.push(starsMat);

    const snowCount = isMobile ? 45 : 85;
    const snowPositions = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPositions[i * 3] = (Math.random() - 0.5) * 32;
      snowPositions[i * 3 + 1] = Math.random() * 9.5;
      snowPositions[i * 3 + 2] = -4 + Math.random() * 14;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
    const snowPtsMat = new THREE.PointsMaterial({
      color: threeHex(p.ivory),
      size: 0.08,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    const snowPts = new THREE.Points(snowGeo, snowPtsMat);
    scene.add(snowPts);
    disposeGeos.push(snowGeo);
    disposeMats.push(snowPtsMat);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      const a = w / h;
      camera.aspect = a;
      camera.fov = a < 0.9 ? 54 : 38;
      camera.position.y = a < 0.9 ? 4.4 : 3.2;
      camera.position.z = a < 0.9 ? 23.5 : 16.5;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    ro.observe(container);

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    const startTime = performance.now();

    let prevT = 0;

    const updateFrame = (t: number) => {
      const dt = Math.min(Math.max(t - prevT, 0), 0.06);
      prevT = t;

      camera.position.x = Math.sin(t * 0.14) * 0.5;
      camera.lookAt(0, 1.4, -0.5);

      smokePuffs.forEach((pf) => {
        const life = (pf.phase + t * pf.speed) % 1;
        pf.sprite.position.set(
          pf.originX + Math.sin(t * 0.7 + pf.phase * 9) * 0.25 + life * pf.drift * 1.4,
          pf.originY + life * 2.55,
          pf.originZ
        );
        const s = 0.34 + life * 0.95;
        pf.sprite.scale.set(s, s, 1);
        (pf.sprite.material as THREE.SpriteMaterial).opacity = Math.sin(life * Math.PI) * 0.34;
      });

      twinklingBulbs.forEach((b, i) => {
        const pulse = 0.86 + Math.sin(t * 1.5 + i * 1.3) * 0.14;
        b.scale.setScalar(pulse);
      });

      const attr = snowPts.geometry.getAttribute('position') as THREE.BufferAttribute;
      const fallStep = dt > 0 ? dt * 0.85 : 0;
      for (let i = 0; i < attr.count; i++) {
        let ny = attr.getY(i) - fallStep;
        if (ny < 0) ny = 9.5;
        const nx = attr.getX(i) + Math.sin(t * 0.5 + i) * 0.14 * dt;
        attr.setXY(i, nx, ny);
      }
      attr.needsUpdate = true;
    };

    updateFrame(0);
    renderer.render(scene, camera);

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      if (document.hidden || !visibleRef.current) return;
      const t = prefersReduced ? 0 : (performance.now() - startTime) * 0.001;
      if (!prefersReduced) updateFrame(t);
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
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, [shouldMount, webglFailed]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-night"
    >
      {webglFailed && <VillageFallback />}
    </div>
  );
}
