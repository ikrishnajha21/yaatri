export type HeroShotId = 1 | 2 | 3 | 4 | 5;

export interface HeroShotMeta {
  id: HeroShotId;
  code: string;
  label: string;
  start: number;
  end: number;
  anchor: number;
}

export const HERO_SHOTS: readonly HeroShotMeta[] = [
  { id: 1, code: '01', label: 'First Light', start: 0.0, end: 0.2, anchor: 0.06 },
  { id: 2, code: '02', label: 'Painted Craft', start: 0.2, end: 0.4, anchor: 0.3 },
  { id: 3, code: '03', label: 'Ring by Ring', start: 0.4, end: 0.6, anchor: 0.5 },
  { id: 4, code: '04', label: 'Held Breath', start: 0.6, end: 0.8, anchor: 0.7 },
  { id: 5, code: '05', label: 'Atharva University', start: 0.8, end: 1.0, anchor: 1.0 },
] as const;

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface HeroCameraSample {
  position: Vec3Tuple;
  target: Vec3Tuple;
  fov: number;
  dofStrength: number;
  practicalGlow: number;
  moonFill: number;
  fogFactor: number;
  campusReveal: number;
}

export interface BulbRingState {
  heroBulb: number;
  /** 0..1 progress of individual cornice bulbs igniting sequentially around the canopy */
  corniceWave: number;
  corniceRing: number;
  valancePlinthRing: number;
  domeCupolaRing: number;
  starSpire: number;
  ribbonGlow: number;
}

export interface OpeningTimelineState {
  /** 0..1 progress of whole 5s opening */
  normalized: number;
  heroBulb: number;
  corniceWave: number;
  formReveal: number;
  titleOpacity: number;
  titleTranslateY: number;
  skyReveal: number;
  snowOpacity: number;
  done: boolean;
}

export const OPENING_DURATION_SEC = 5.0;

export function clamp01(v: number): number {
  if (Number.isNaN(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpVec3(a: Vec3Tuple, b: Vec3Tuple, t: number): Vec3Tuple {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t),
  };
}

export function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export function getShotAtProgress(progress: number): HeroShotMeta {
  const p = clamp01(progress);
  for (let i = HERO_SHOTS.length - 1; i >= 0; i--) {
    if (p >= HERO_SHOTS[i].start) return HERO_SHOTS[i];
  }
  return HERO_SHOTS[0];
}

/**
 * Exact 5-second one-shot opening timeline:
 * 0.0s: Night sky, barely visible snow
 * 0.8s: One warm bulb ignites with a slight filament flicker
 * 1.6s: Bulbs light one by one around the canopy
 * 3.0s: Poles, horses, and platform emerge from shadow
 * 4.0s: "Atharva University" rises softly into clear space
 */
export function sampleOpeningTimeline(elapsedSec: number): OpeningTimelineState {
  const t = Math.max(0, elapsedSec);

  // Subtle realistic tungsten flicker around 0.8s..1.45s
  let heroBulb = 0;
  if (t >= 0.65) {
    const ramp = smoothstep(0.75, 1.35, t);
    const flickerWindow = 1 - smoothstep(1.3, 1.85, t);
    const jitter =
      flickerWindow * (Math.sin(t * 42) * 0.14 + Math.sin(t * 71) * 0.08);
    heroBulb = clamp01(ramp + jitter * ramp);
  }

  // Bulbs light one by one around the canopy from 1.6s -> 2.95s
  const corniceWave = smoothstep(1.6, 2.95, t);

  // Poles, horses, and platform emerge from shadow 2.8s -> 4.1s
  const formReveal = smoothstep(2.8, 4.1, t);

  // Title rises gently into clear space from 4.0s -> 4.95s
  const titleOpacity = smoothstep(4.0, 4.95, t);

  // Sky softly wakes up from near-black loader night
  const skyReveal = lerp(0.18, 0.92, smoothstep(0.0, 3.8, t));

  // Snow starts barely visible at 0.0s and settles in softly
  const snowOpacity = lerp(0.22, 1.0, smoothstep(0.4, 3.6, t));

  return {
    normalized: clamp01(t / OPENING_DURATION_SEC),
    heroBulb,
    corniceWave,
    formReveal,
    titleOpacity,
    titleTranslateY: lerp(18, 0, titleOpacity),
    skyReveal,
    snowOpacity,
    done: t >= OPENING_DURATION_SEC,
  };
}

export function sampleTimeScale(progress: number): number {
  const p = clamp01(progress);
  if (p < 0.58) return 1;
  if (p < 0.64) {
    return lerp(1, 0.02, smoothstep(0.58, 0.64, p));
  }
  if (p < 0.78) return 0.02;
  if (p < 0.84) {
    return lerp(0.02, 1, smoothstep(0.78, 0.84, p));
  }
  return 1;
}

function singleBulbFlicker(p: number, elapsed: number): number {
  if (p < 0.02) return 0.14 + 0.04 * Math.sin(elapsed * 2.2);
  if (p < 0.16) {
    const warmUp = smoothstep(0.02, 0.14, p);
    const gentle = 0.94 + 0.06 * Math.sin(elapsed * 6.0);
    return clamp01(warmUp * gentle);
  }
  return 1;
}

export function sampleBulbRingIntensities(progress: number, elapsed: number): BulbRingState {
  const p = clamp01(progress);
  const heroBulb = singleBulbFlicker(p, elapsed);
  const corniceRing = smoothstep(0.32, 0.48, p);
  const corniceWave = corniceRing;
  const valancePlinthRing = smoothstep(0.42, 0.56, p);
  const domeCupolaRing = smoothstep(0.5, 0.62, p);
  const starSpire = smoothstep(0.56, 0.68, p);

  return {
    heroBulb,
    corniceWave,
    corniceRing,
    valancePlinthRing,
    domeCupolaRing,
    starSpire,
    ribbonGlow: 0,
  };
}

export function sampleCarouselSpinFactor(progress: number): number {
  const p = clamp01(progress);
  return smoothstep(0.4, 0.56, p);
}

export function sampleHeroTitleVisibility(progress: number): {
  opacity: number;
  translateY: number;
  controlsOpacity: number;
} {
  const p = clamp01(progress);
  const opacity = smoothstep(0.82, 0.96, p);
  const controlsOpacity = smoothstep(0.88, 0.98, p);
  return {
    opacity,
    translateY: lerp(18, 0, opacity),
    controlsOpacity,
  };
}

/**
 * Wide, level establishing view with the full carousel in frame (35-50mm lens feel, FOV 35° desktop / 39° mobile).
 * Scroll Journey:
 * - 0–20%  : slow push toward the lights
 * - 20–40% : close detail of horse's head and saddle (safe radius outside poles)
 * - 40–60% : pull back as the carousel turns
 * - 60–80% : time nearly stops: snow hangs, camera orbits gracefully
 * - 80–100%: wide final frame, "Atharva University" centred in clear sky above the spire
 */
export function sampleHeroCameraState(
  progress: number,
  aspect: number,
  macroHorseWorldPos: Vec3Tuple = { x: 1.54, y: 1.84, z: 0.25 }
): HeroCameraSample {
  const p = clamp01(progress);
  const isNarrow = aspect < 0.85;
  const distScale = isNarrow ? 1.32 : 1.0;

  // 0% wide level establishing frame (whole carousel visible, headroom for wordmark)
  const widePos: Vec3Tuple = {
    x: 0,
    y: isNarrow ? 3.55 : 3.15,
    z: isNarrow ? 25.8 : 19.6,
  };
  const wideTarget: Vec3Tuple = {
    x: 0,
    y: isNarrow ? 4.2 : 3.75,
    z: 0,
  };

  // 20% pushed in toward the glowing canopy lights
  const lightsPos: Vec3Tuple = {
    x: -1.6 * distScale,
    y: isNarrow ? 3.1 : 2.95,
    z: isNarrow ? 14.5 : 10.6,
  };
  const lightsTarget: Vec3Tuple = {
    x: -0.2,
    y: 2.85,
    z: 0.4,
  };

  // 34-40% close detail of horse's head, brass bridle, and leather saddle (strictly outside 2.74 plinth radius)
  const detailPos: Vec3Tuple = {
    x: macroHorseWorldPos.x + (isNarrow ? 2.65 : 2.15),
    y: macroHorseWorldPos.y + 0.16,
    z: macroHorseWorldPos.z + (isNarrow ? 3.1 : 2.25),
  };
  const detailTarget: Vec3Tuple = {
    x: macroHorseWorldPos.x - 0.08,
    y: macroHorseWorldPos.y - 0.1,
    z: macroHorseWorldPos.z - 0.05,
  };

  // 60% pulled back as carousel turns smoothly
  const pullBackPos: Vec3Tuple = {
    x: 1.2 * distScale,
    y: isNarrow ? 3.4 : 3.2,
    z: isNarrow ? 22.8 : 16.8,
  };
  const pullBackTarget: Vec3Tuple = {
    x: 0,
    y: isNarrow ? 3.45 : 3.1,
    z: 0,
  };

  // 100% wide final frame, wordmark centred cleanly above spire
  const finalPos: Vec3Tuple = {
    x: 0,
    y: isNarrow ? 3.9 : 3.7,
    z: isNarrow ? 25.8 : 19.8,
  };
  const finalTarget: Vec3Tuple = {
    x: 0,
    y: isNarrow ? 4.45 : 4.1,
    z: 0,
  };

  const baseFov = isNarrow ? 39 : 35;

  if (p < 0.2) {
    const t = easeInOutCubic(p / 0.2);
    return {
      position: lerpVec3(widePos, lightsPos, t),
      target: lerpVec3(wideTarget, lightsTarget, t),
      fov: baseFov,
      dofStrength: 0,
      practicalGlow: lerp(0.82, 0.96, t),
      moonFill: lerp(0.75, 0.9, t),
      fogFactor: lerp(0.95, 0.85, t),
      campusReveal: lerp(0.85, 0.92, t),
    };
  }

  if (p < 0.4) {
    const t = easeInOutCubic((p - 0.2) / 0.2);
    return {
      position: lerpVec3(lightsPos, detailPos, t),
      target: lerpVec3(lightsTarget, detailTarget, t),
      fov: lerp(baseFov, isNarrow ? 38 : 33, t),
      dofStrength: 0,
      practicalGlow: lerp(0.96, 1.0, t),
      moonFill: lerp(0.9, 1.0, t),
      fogFactor: lerp(0.85, 0.72, t),
      campusReveal: lerp(0.92, 0.96, t),
    };
  }

  if (p < 0.6) {
    const t = easeInOutCubic((p - 0.4) / 0.2);
    return {
      position: lerpVec3(detailPos, pullBackPos, t),
      target: lerpVec3(detailTarget, pullBackTarget, t),
      fov: lerp(isNarrow ? 38 : 33, baseFov, t),
      dofStrength: 0,
      practicalGlow: 1.0,
      moonFill: 1.0,
      fogFactor: lerp(0.72, 0.82, t),
      campusReveal: lerp(0.96, 1.0, t),
    };
  }

  if (p < 0.8) {
    // Smooth horizontal orbit while time & snow nearly freeze
    const t = easeInOutCubic((p - 0.6) / 0.2);
    const orbitRadius = isNarrow ? 23.6 : 17.6;
    const startAngle = Math.atan2(pullBackPos.x, pullBackPos.z);
    const endAngle = -0.38;
    const angle = lerp(startAngle, endAngle, t);
    const orbitPos: Vec3Tuple = {
      x: Math.sin(angle) * orbitRadius,
      y: lerp(pullBackPos.y, isNarrow ? 3.8 : 3.55, t),
      z: Math.cos(angle) * orbitRadius,
    };
    return {
      position: orbitPos,
      target: lerpVec3(pullBackTarget, { x: 0, y: isNarrow ? 3.9 : 3.55, z: 0 }, t),
      fov: baseFov,
      dofStrength: 0,
      practicalGlow: 1.0,
      moonFill: 1.0,
      fogFactor: lerp(0.82, 0.76, t),
      campusReveal: 1.0,
    };
  }

  // 80–100%: glide back to wide centred final hero frame
  const t = easeInOutCubic((p - 0.8) / 0.2);
  const orbitEndRadius = isNarrow ? 23.6 : 17.6;
  const orbitEndAngle = -0.38;
  const start5Pos: Vec3Tuple = {
    x: Math.sin(orbitEndAngle) * orbitEndRadius,
    y: isNarrow ? 3.8 : 3.55,
    z: Math.cos(orbitEndAngle) * orbitEndRadius,
  };
  const start5Target: Vec3Tuple = { x: 0, y: isNarrow ? 3.9 : 3.55, z: 0 };

  return {
    position: lerpVec3(start5Pos, finalPos, t),
    target: lerpVec3(start5Target, finalTarget, t),
    fov: baseFov,
    dofStrength: 0,
    practicalGlow: 1.0,
    moonFill: 1.0,
    fogFactor: lerp(0.76, 0.72, t),
    campusReveal: 1.0,
  };
}
