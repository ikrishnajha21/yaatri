import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { animate as animeRun } from 'animejs';
import { getDerivedPalette, mixHex, threeHex } from '../styles/tokens';

export interface CampusBuildingDef {
  id: string;
  label: string;
  query: string;
  sub: string;
  shuttleEta: string;
  hours: string;
  note: string;
}

interface CampusMap3DProps {
  buildings: CampusBuildingDef[];
  selectedId: string;
  onSelectBuilding: (id: string) => void;
}

function createMapWindowStrip(
  cols: number,
  rows: number,
  frameHex: string,
  litHex: string,
  dimHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 80;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = frameHex;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const padX = 10;
  const padY = 12;
  const gapX = 8;
  const gapY = 8;
  const w = (canvas.width - padX * 2 - gapX * (cols - 1)) / cols;
  const h = (canvas.height - padY * 2 - gapY * (rows - 1)) / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const lit = (r * cols + c) % 7 !== 3;
      const x = padX + c * (w + gapX);
      const y = padY + r * (h + gapY);
      ctx.fillStyle = lit ? litHex : dimHex;
      ctx.fillRect(x, y, w, h);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createShuttleCurve(): THREE.CatmullRomCurve3 {
  const hw = 4.95;
  const hd = 3.55;
  const pts: THREE.Vector3[] = [];
  const cornerR = 1.65;

  const corners = [
    { cx: hw - cornerR, cz: -hd + cornerR, start: -Math.PI / 2, end: 0 },
    { cx: hw - cornerR, cz: hd - cornerR, start: 0, end: Math.PI / 2 },
    { cx: -hw + cornerR, cz: hd - cornerR, start: Math.PI / 2, end: Math.PI },
    { cx: -hw + cornerR, cz: -hd + cornerR, start: Math.PI, end: (Math.PI * 3) / 2 },
  ];

  corners.forEach((c) => {
    for (let i = 0; i <= 5; i++) {
      const a = c.start + ((c.end - c.start) * i) / 5;
      pts.push(new THREE.Vector3(c.cx + Math.cos(a) * cornerR, 0.28, c.cz + Math.sin(a) * cornerR));
    }
  });

  return new THREE.CatmullRomCurve3(pts, true, 'centripetal');
}

function CampusMapFallback({ buildings, selectedId, onSelectBuilding }: CampusMap3DProps) {
  const coords: Record<string, { x: number; y: number; cls: string }> = {
    northgate: { x: 88, y: 36, cls: 'fill-deep-forest' },
    bell: { x: 312, y: 36, cls: 'fill-forest' },
    library: { x: 88, y: 204, cls: 'fill-forest' },
    conservatory: { x: 312, y: 204, cls: 'fill-burgundy' },
  };
  return (
    <svg
      viewBox="0 0 520 290"
      className="h-full w-full bg-night"
      role="img"
      aria-label="Campus map of Atharva University showing buildings and heated shuttle loop"
    >
      <rect x="64" y="48" width="392" height="194" rx="44" fill="none" className="stroke-burgundy" strokeWidth="3" strokeDasharray="8 6" />
      <circle cx="260" cy="145" r="24" className="fill-burgundy stroke-gold" strokeWidth="2.5" />
      <circle cx="260" cy="145" r="5" className="fill-ivory" />
      {buildings.map((b) => {
        const c = coords[b.id] ?? { x: 88, y: 36, cls: 'fill-deep-forest' };
        const active = b.id === selectedId;
        return (
          <g
            key={b.id}
            onClick={() => onSelectBuilding(b.id)}
            className="cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label={`Select ${b.label}`}
          >
            <rect
              x={c.x}
              y={c.y}
              width="120"
              height="48"
              rx="4"
              className={`${c.cls} ${active ? 'stroke-gold' : 'stroke-ivory/30'}`}
              strokeWidth={active ? 3 : 1}
            />
            <text x={c.x + 60} y={c.y + 22} textAnchor="middle" className="fill-ivory" fontSize="11" fontWeight="600">
              {b.label}
            </text>
            <text x={c.x + 60} y={c.y + 36} textAnchor="middle" className="fill-gold" fontSize="9">
              {b.sub}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function CampusMap3D({ buildings, selectedId, onSelectBuilding }: CampusMap3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedIdRef = useRef(selectedId);
  const onSelectRef = useRef(onSelectBuilding);
  const visibleRef = useRef(false);
  const [shouldMount, setShouldMount] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  selectedIdRef.current = selectedId;
  onSelectRef.current = onSelectBuilding;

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
    renderer.toneMappingExposure = 0.9;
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

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    const frustum = 10.6;
    const aspect = width / height;
    const camera = new THREE.OrthographicCamera(
      (-frustum * aspect) / 2,
      (frustum * aspect) / 2,
      frustum / 2,
      -frustum / 2,
      0.1,
      80
    );
    camera.position.set(11.5, 11.2, 12.2);
    camera.lookAt(0, 0.35, 0);
    renderer.setSize(width, height, false);

    const hemi = new THREE.HemisphereLight(threeHex(p.moonlight), threeHex(p.night), 0.72);
    scene.add(hemi);

    const moonKey = new THREE.DirectionalLight(threeHex(p.moonlight), 1.15);
    moonKey.position.set(-10, 14, 9);
    if (!isSoftwareGl) {
      moonKey.castShadow = true;
      moonKey.shadow.mapSize.set(512, 512);
      moonKey.shadow.camera.near = 2;
      moonKey.shadow.camera.far = 36;
      moonKey.shadow.camera.left = -9;
      moonKey.shadow.camera.right = 9;
      moonKey.shadow.camera.top = 9;
      moonKey.shadow.camera.bottom = -9;
    }
    scene.add(moonKey);

    const warmFill = new THREE.DirectionalLight(threeHex(p.gold), 0.45);
    warmFill.position.set(8, 5, -6);
    scene.add(warmFill);

    const disposeGeos: THREE.BufferGeometry[] = [];
    const disposeMats: THREE.Material[] = [];
    const disposeTex: THREE.Texture[] = [];

    const snowMat = new THREE.MeshStandardMaterial({ color: threeHex(p.snow), roughness: 0.9 });
    const slateMat = new THREE.MeshStandardMaterial({ color: threeHex(p.slate), roughness: 0.78 });
    const brickMat = new THREE.MeshStandardMaterial({ color: threeHex(p.velvetDeep), roughness: 0.76 });
    const pineDarkMat = new THREE.MeshStandardMaterial({ color: threeHex(p.pineDark), roughness: 0.88 });
    const brassMat = new THREE.MeshStandardMaterial({ color: threeHex(p.brassAged), roughness: 0.34, metalness: 0.82 });
    const ivoryMat = new THREE.MeshStandardMaterial({ color: threeHex(p.ivory), roughness: 0.68 });
    const crimsonMat = new THREE.MeshStandardMaterial({ color: threeHex(p.burgundy), roughness: 0.58 });
    disposeMats.push(snowMat, slateMat, brickMat, pineDarkMat, brassMat, ivoryMat, crimsonMat);

    const baseGeo = new THREE.BoxGeometry(12.2, 0.46, 9.2);
    const baseMat = new THREE.MeshStandardMaterial({ color: threeHex(p.ink), roughness: 0.7 });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = -0.14;
    scene.add(base);

    const rimGeo = new THREE.BoxGeometry(12.34, 0.08, 9.34);
    const rim = new THREE.Mesh(rimGeo, brassMat);
    rim.position.y = 0.1;
    scene.add(rim);

    const groundGeo = new THREE.BoxGeometry(11.8, 0.24, 8.8);
    const ground = new THREE.Mesh(groundGeo, snowMat);
    ground.position.y = 0.15;
    ground.receiveShadow = true;
    scene.add(ground);

    disposeGeos.push(baseGeo, rimGeo, groundGeo);
    disposeMats.push(baseMat);

    const loopCurve = createShuttleCurve();
    const trackGeo = new THREE.TubeGeometry(loopCurve, 96, 0.24, 8, true);
    const totalTrackIndices = trackGeo.index ? trackGeo.index.count : trackGeo.attributes.position.count;
    const trackMat = new THREE.MeshStandardMaterial({ color: threeHex(mixHex(p.ink, p.ivory, 0.18)), roughness: 0.92 });
    const track = new THREE.Mesh(trackGeo, trackMat);
    track.scale.y = 0.14;
    track.position.y = 0.245;
    scene.add(track);

    const dashGeo = new THREE.BoxGeometry(0.32, 0.025, 0.06);
    const dashMeshes: THREE.Mesh[] = [];
    for (let i = 0; i < 32; i++) {
      const u = i / 32;
      const pt = loopCurve.getPointAt(u);
      const t = loopCurve.getTangentAt(u);
      const dash = new THREE.Mesh(dashGeo, crimsonMat);
      dash.position.set(pt.x, 0.285, pt.z);
      dash.rotation.y = -Math.atan2(t.z, t.x);
      scene.add(dash);
      dashMeshes.push(dash);
    }
    disposeGeos.push(trackGeo, dashGeo);
    disposeMats.push(trackMat);

    // Central Main Quad Carousel Landmark
    const quadRingGeo = new THREE.CylinderGeometry(1.42, 1.48, 0.14, 24);
    const quadRing = new THREE.Mesh(quadRingGeo, brassMat);
    quadRing.position.y = 0.3;
    scene.add(quadRing);

    const carouselGroup = new THREE.Group();
    carouselGroup.position.set(0, 0.38, 0);
    const cDeckGeo = new THREE.CylinderGeometry(1.05, 1.12, 0.18, 20);
    const cDeck = new THREE.Mesh(cDeckGeo, ivoryMat);
    cDeck.position.y = 0.09;
    carouselGroup.add(cDeck);

    const cCoreGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.95, 12);
    const cCore = new THREE.Mesh(cCoreGeo, brassMat);
    cCore.position.y = 0.62;
    carouselGroup.add(cCore);

    const cRoofGeo = new THREE.ConeGeometry(1.22, 0.88, 16);
    const cRoof = new THREE.Mesh(cRoofGeo, crimsonMat);
    cRoof.position.y = 1.42;
    cRoof.castShadow = true;
    carouselGroup.add(cRoof);

    const cFinialGeo = new THREE.SphereGeometry(0.12, 10, 10);
    const cFinialMat = new THREE.MeshBasicMaterial({ color: threeHex(p.bulbCore) });
    const cFinial = new THREE.Mesh(cFinialGeo, cFinialMat);
    cFinial.position.y = 1.92;
    carouselGroup.add(cFinial);

    const cBulbGeo = new THREE.SphereGeometry(0.048, 6, 6);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const bulb = new THREE.Mesh(cBulbGeo, cFinialMat);
      bulb.position.set(Math.cos(a) * 1.12, 1.0, Math.sin(a) * 1.12);
      carouselGroup.add(bulb);
    }

    const quadLight = new THREE.PointLight(threeHex(p.gold), 1.45, 5.5, 1.8);
    quadLight.position.set(0, 1.5, 0);
    carouselGroup.add(quadLight);

    scene.add(carouselGroup);
    disposeGeos.push(quadRingGeo, cDeckGeo, cCoreGeo, cRoofGeo, cFinialGeo, cBulbGeo);
    disposeMats.push(cFinialMat);

    // Interactive Campus Buildings
    const winTexPine = createMapWindowStrip(5, 2, p.deepForest, p.gold, p.ink);
    const winTexBrick = createMapWindowStrip(4, 2, p.velvetDeep, p.gold, p.ink);
    disposeTex.push(winTexPine, winTexBrick);
    const winMatPine = new THREE.MeshStandardMaterial({
      map: winTexPine,
      roughness: 0.72,
      emissive: threeHex(mixHex(p.gold, p.ink, 0.7)),
      emissiveIntensity: 0.25,
    });
    const winMatBrick = new THREE.MeshStandardMaterial({
      map: winTexBrick,
      roughness: 0.72,
      emissive: threeHex(mixHex(p.gold, p.ink, 0.7)),
      emissiveIntensity: 0.25,
    });
    disposeMats.push(winMatPine, winMatBrick);

    const hitTargets: THREE.Object3D[] = [];
    const buildingGroups: Record<string, { group: THREE.Group; ring: THREE.Mesh }> = {};

    const createBuilding = (
      id: string,
      x: number,
      z: number,
      buildMesh: (g: THREE.Group) => void
    ) => {
      const g = new THREE.Group();
      g.position.set(x, 0.27, z);
      g.userData.buildingId = id;
      buildMesh(g);

      const selRingGeo = new THREE.RingGeometry(1.38, 1.62, 28);
      selRingGeo.rotateX(-Math.PI / 2);
      const selRingMat = new THREE.MeshBasicMaterial({
        color: threeHex(p.gold),
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(selRingGeo, selRingMat);
      ring.position.y = 0.03;
      g.add(ring);
      disposeGeos.push(selRingGeo);
      disposeMats.push(selRingMat);

      g.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh && obj !== ring) {
          obj.userData.buildingId = id;
          hitTargets.push(obj);
        }
      });

      scene.add(g);
      buildingGroups[id] = { group: g, ring };
    };

    createBuilding('northgate', -3.05, -1.9, (g) => {
      const bodyGeo = new THREE.BoxGeometry(2.55, 1.25, 1.45);
      const body = new THREE.Mesh(bodyGeo, winMatPine);
      body.position.y = 0.625;
      body.castShadow = true;
      g.add(body);
      const roofGeo = new THREE.ConeGeometry(1.9, 0.85, 4);
      roofGeo.rotateY(Math.PI / 4);
      const roof = new THREE.Mesh(roofGeo, slateMat);
      roof.scale.set(1.08, 1, 0.68);
      roof.position.y = 1.66;
      roof.castShadow = true;
      g.add(roof);
      const capGeo = new THREE.ConeGeometry(1.4, 0.44, 4);
      capGeo.rotateY(Math.PI / 4);
      const cap = new THREE.Mesh(capGeo, snowMat);
      cap.scale.set(1.04, 1, 0.65);
      cap.position.y = 1.94;
      g.add(cap);
      disposeGeos.push(bodyGeo, roofGeo, capGeo);
    });

    createBuilding('bell', 3.05, -1.9, (g) => {
      const wingGeo = new THREE.BoxGeometry(2.1, 1.08, 1.35);
      const wing = new THREE.Mesh(wingGeo, winMatPine);
      wing.position.set(-0.2, 0.54, 0);
      wing.castShadow = true;
      g.add(wing);
      const towerGeo = new THREE.BoxGeometry(0.86, 2.55, 0.86);
      const tower = new THREE.Mesh(towerGeo, slateMat);
      tower.position.set(0.66, 1.275, 0.05);
      tower.castShadow = true;
      g.add(tower);
      const belfryGeo = new THREE.BoxGeometry(0.56, 0.4, 0.9);
      const belfryMat = new THREE.MeshBasicMaterial({ color: threeHex(p.gold) });
      const belfry = new THREE.Mesh(belfryGeo, belfryMat);
      belfry.position.set(0.66, 2.1, 0.05);
      g.add(belfry);
      const spireGeo = new THREE.ConeGeometry(0.66, 1.28, 4);
      spireGeo.rotateY(Math.PI / 4);
      const spire = new THREE.Mesh(spireGeo, brassMat);
      spire.position.set(0.66, 3.16, 0.05);
      spire.castShadow = true;
      g.add(spire);
      disposeGeos.push(wingGeo, towerGeo, belfryGeo, spireGeo);
      disposeMats.push(belfryMat);
    });

    createBuilding('library', -3.05, 1.9, (g) => {
      const bodyGeo = new THREE.BoxGeometry(2.65, 1.12, 1.55);
      const body = new THREE.Mesh(bodyGeo, winMatPine);
      body.position.y = 0.56;
      body.castShadow = true;
      g.add(body);
      const flatRoofGeo = new THREE.BoxGeometry(2.75, 0.14, 1.65);
      const flatRoof = new THREE.Mesh(flatRoofGeo, snowMat);
      flatRoof.position.y = 1.18;
      g.add(flatRoof);
      const skyGeo = new THREE.BoxGeometry(1.75, 0.3, 0.72);
      const skyMat = new THREE.MeshBasicMaterial({ color: threeHex(p.gold) });
      const sky = new THREE.Mesh(skyGeo, skyMat);
      sky.position.y = 1.38;
      g.add(sky);
      disposeGeos.push(bodyGeo, flatRoofGeo, skyGeo);
      disposeMats.push(skyMat);
    });

    createBuilding('conservatory', 3.05, 1.9, (g) => {
      const bodyGeo = new THREE.BoxGeometry(2.45, 1.04, 1.48);
      const body = new THREE.Mesh(bodyGeo, winMatBrick);
      body.position.y = 0.52;
      body.castShadow = true;
      g.add(body);
      const drumGeo = new THREE.CylinderGeometry(0.76, 0.82, 0.34, 18);
      const drum = new THREE.Mesh(drumGeo, brickMat);
      drum.position.y = 1.18;
      g.add(drum);
      const domeGeo = new THREE.SphereGeometry(0.74, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      const domeMat = new THREE.MeshStandardMaterial({
        color: threeHex(p.brassAged),
        emissive: threeHex(mixHex(p.gold, p.ink, 0.55)),
        emissiveIntensity: 0.25,
        roughness: 0.32,
        metalness: 0.7,
      });
      const dome = new THREE.Mesh(domeGeo, domeMat);
      dome.position.y = 1.32;
      dome.castShadow = true;
      g.add(dome);
      const topOrbGeo = new THREE.SphereGeometry(0.1, 8, 8);
      const topOrbMat = new THREE.MeshBasicMaterial({ color: threeHex(p.bulbCore) });
      const topOrb = new THREE.Mesh(topOrbGeo, topOrbMat);
      topOrb.position.y = 2.12;
      g.add(topOrb);
      disposeGeos.push(bodyGeo, drumGeo, domeGeo, topOrbGeo);
      disposeMats.push(domeMat, topOrbMat);
    });

    const pineGeo = new THREE.ConeGeometry(0.32, 0.92, 6);
    const pineCapGeo = new THREE.ConeGeometry(0.22, 0.36, 6);
    disposeGeos.push(pineGeo, pineCapGeo);
    const treePositions: [number, number][] = [
      [-5.35, -3.55], [-5.35, 0], [-5.35, 3.55],
      [5.35, -3.55], [5.35, 0], [5.35, 3.55],
      [0, -3.85], [0, 3.85], [-1.5, 0], [1.5, 0],
    ];
    treePositions.forEach(([tx, tz]) => {
      const cone = new THREE.Mesh(pineGeo, pineDarkMat);
      cone.position.set(tx, 0.72, tz);
      cone.castShadow = true;
      scene.add(cone);
      const cap = new THREE.Mesh(pineCapGeo, snowMat);
      cap.position.set(tx, 1.02, tz);
      scene.add(cap);
    });

    const shuttle = new THREE.Group();
    const sBodyGeo = new THREE.BoxGeometry(0.76, 0.34, 0.36);
    const sBody = new THREE.Mesh(sBodyGeo, ivoryMat);
    sBody.position.y = 0.22;
    sBody.castShadow = true;
    shuttle.add(sBody);

    const sStripeGeo = new THREE.BoxGeometry(0.78, 0.1, 0.38);
    const sStripe = new THREE.Mesh(sStripeGeo, crimsonMat);
    sStripe.position.y = 0.16;
    shuttle.add(sStripe);

    const sLightGeo = new THREE.SphereGeometry(0.05, 6, 6);
    const sHeadMat = new THREE.MeshBasicMaterial({ color: threeHex(p.bulbCore) });
    [-0.1, 0.1].forEach((lz) => {
      const lamp = new THREE.Mesh(sLightGeo, sHeadMat);
      lamp.position.set(0.39, 0.18, lz);
      shuttle.add(lamp);
    });
    const shuttleLight = new THREE.PointLight(threeHex(p.gold), 1.0, 2.5, 2);
    shuttleLight.position.set(0.65, 0.28, 0);
    shuttle.add(shuttleLight);

    scene.add(shuttle);
    disposeGeos.push(sBodyGeo, sStripeGeo, sLightGeo);
    disposeMats.push(sHeadMat);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let hoveredId: string | null = null;

    const pickBuilding = (clientX: number, clientY: number): string | null => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitTargets, false);
      if (hits.length === 0) return null;
      return (hits[0].object.userData.buildingId as string) ?? null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const id = pickBuilding(e.clientX, e.clientY);
      hoveredId = id;
      canvas.style.cursor = id ? 'pointer' : 'default';
    };

    const onClick = (e: MouseEvent) => {
      const id = pickBuilding(e.clientX, e.clientY);
      if (id) onSelectRef.current(id);
    };

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('click', onClick);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      const a = w / h;
      camera.left = (-frustum * a) / 2;
      camera.right = (frustum * a) / 2;
      camera.top = frustum / 2;
      camera.bottom = -frustum / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    ro.observe(container);

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const applyPathDraw = (progress: number) => {
      const pVal = Math.max(0, Math.min(1, progress));
      const drawCount = Math.floor((totalTrackIndices * pVal) / 3) * 3;
      trackGeo.setDrawRange(0, drawCount);
      const revealedDashes = Math.floor(dashMeshes.length * pVal);
      dashMeshes.forEach((mesh, idx) => {
        if (idx < revealedDashes) {
          mesh.visible = true;
          mesh.scale.set(1, 1, 1);
        } else if (idx === revealedDashes && pVal > 0 && pVal < 1) {
          const local = (dashMeshes.length * pVal) - idx;
          mesh.visible = true;
          mesh.scale.set(Math.max(0.05, local), 1, 1);
        } else {
          mesh.visible = pVal >= 1;
          mesh.scale.set(pVal >= 1 ? 1 : 0.01, 1, 1);
        }
      });
    };

    const drawState = { value: prefersReduced ? 1 : 0 };
    applyPathDraw(drawState.value);
    let drawAnim: ReturnType<typeof animeRun> | null = null;
    let drawObserver: IntersectionObserver | null = null;

    if (!prefersReduced) {
      const startDraw = () => {
        if (drawAnim) return;
        drawAnim = animeRun(drawState, {
          value: [0, 1],
          duration: 1850,
          ease: 'inOutCubic',
          onUpdate: () => applyPathDraw(drawState.value),
        });
      };

      if (typeof IntersectionObserver !== 'undefined') {
        drawObserver = new IntersectionObserver(
          (entries) => {
            if (entries.some((e) => e.isIntersecting)) {
              startDraw();
              drawObserver?.disconnect();
            }
          },
          { threshold: 0.25 }
        );
        drawObserver.observe(container);
      } else {
        startDraw();
      }
    }

    let rafId = 0;
    const startTime = performance.now();

    const updateDynamicState = (elapsed: number) => {
      const u = (elapsed * 0.055) % 1;
      const pos = loopCurve.getPointAt(u);
      const tan = loopCurve.getTangentAt(u);
      shuttle.position.set(pos.x, pos.y + 0.02, pos.z);
      shuttle.rotation.y = -Math.atan2(tan.z, tan.x);

      carouselGroup.rotation.y = elapsed * 0.45;

      Object.entries(buildingGroups).forEach(([id, entry]) => {
        const isActive = id === selectedIdRef.current;
        const isHovered = id === hoveredId;
        entry.ring.visible = isActive || isHovered;
        const ringMat = entry.ring.material as THREE.MeshBasicMaterial;
        ringMat.opacity = isActive ? 0.78 + Math.sin(elapsed * 2.6) * 0.16 : 0.45;
        const targetY = isActive ? 0.39 : isHovered ? 0.33 : 0.27;
        entry.group.position.y += (targetY - entry.group.position.y) * 0.14;
      });
    };

    updateDynamicState(0);
    renderer.render(scene, camera);

    const animateLoop = () => {
      rafId = window.requestAnimationFrame(animateLoop);
      if (document.hidden || !visibleRef.current) return;
      const elapsed = prefersReduced ? 0 : (performance.now() - startTime) * 0.001;
      updateDynamicState(elapsed);
      renderer.render(scene, camera);
    };
    rafId = window.requestAnimationFrame(animateLoop);

    return () => {
      window.cancelAnimationFrame(rafId);
      drawObserver?.disconnect();
      drawAnim?.pause();
      ro.disconnect();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('click', onClick);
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
      role="region"
      aria-label="Interactive isometric 3D campus map of Atharva University"
      className="relative aspect-[16/10] w-full overflow-hidden rounded-sm bg-night"
    >
      {webglFailed && (
        <CampusMapFallback
          buildings={buildings}
          selectedId={selectedId}
          onSelectBuilding={onSelectBuilding}
        />
      )}
    </div>
  );
}
