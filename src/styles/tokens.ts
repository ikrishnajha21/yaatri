import * as THREE from 'three';

export interface PaletteTokens {
  ivory: string;
  ink: string;
  forest: string;
  deepForest: string;
  burgundy: string;
  gold: string;
  night: string;
}

let cachedPalette: PaletteTokens | null = null;

function readVar(name: string): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') return '';
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/**
 * Reads the canonical design tokens defined in src/styles/tokens.css.
 * No color hex literals live outside tokens.css.
 */
export function getPalette(): PaletteTokens {
  if (cachedPalette && cachedPalette.ivory) return cachedPalette;
  cachedPalette = {
    ivory: readVar('--color-ivory'),
    ink: readVar('--color-ink'),
    forest: readVar('--color-forest'),
    deepForest: readVar('--color-deep-forest'),
    burgundy: readVar('--color-burgundy'),
    gold: readVar('--color-gold'),
    night: readVar('--color-night'),
  };
  return cachedPalette;
}

export function hexToColor(hex: string): THREE.Color {
  return new THREE.Color(hex || undefined);
}

/** Mixes two CSS color strings in RGB space for procedural textures and shading */
export function mixHex(hexA: string, hexB: string, t: number): string {
  const cA = new THREE.Color(hexA);
  const cB = new THREE.Color(hexB);
  cA.lerp(cB, Math.max(0, Math.min(1, t)));
  return `#${cA.getHexString()}`;
}

export function colorWithAlpha(hex: string, alpha: number): string {
  const c = new THREE.Color(hex);
  const r = Math.round(c.r * 255);
  const g = Math.round(c.g * 255);
  const b = Math.round(c.b * 255);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

export function threeHex(hex: string): number {
  return new THREE.Color(hex).getHex();
}

/** Creates a cool moonlight tint by blending night sky with ivory */
export function getDerivedPalette() {
  const p = getPalette();
  return {
    ...p,
    moonlight: mixHex(p.night, p.ivory, 0.72),
    moonShadow: mixHex(p.night, p.deepForest, 0.45),
    slate: mixHex(p.ink, p.night, 0.5),
    snow: mixHex(p.ivory, p.night, 0.08),
    snowShadow: mixHex(p.ivory, p.night, 0.24),
    parchmentLine: colorWithAlpha(p.ink, 0.14),
    goldLine: colorWithAlpha(p.gold, 0.55),
    goldSoft: colorWithAlpha(p.gold, 0.18),
    ivorySoft: colorWithAlpha(p.ivory, 0.78),
    ivoryMuted: colorWithAlpha(p.ivory, 0.62),
    inkMuted: colorWithAlpha(p.ink, 0.72),
    woodLight: mixHex(p.ivory, p.gold, 0.18),
    woodMid: mixHex(p.ivory, p.gold, 0.34),
    woodWear: mixHex(p.ink, p.gold, 0.42),
    brassAged: mixHex(p.gold, p.ink, 0.24),
    brassLit: mixHex(p.gold, p.ivory, 0.35),
    bulbCore: mixHex(p.gold, p.ivory, 0.68),
    bulbOff: mixHex(p.ink, p.gold, 0.2),
    canopyDark: mixHex(p.burgundy, p.night, 0.45),
    canopyLight: mixHex(p.burgundy, p.ivory, 0.04),
    velvetDeep: mixHex(p.burgundy, p.ink, 0.42),
    pineDark: mixHex(p.deepForest, p.night, 0.32),
    pineMid: mixHex(p.forest, p.deepForest, 0.5),
    groundSnow: mixHex(p.night, p.ivory, 0.16),
    fogNight: mixHex(p.night, p.deepForest, 0.14),
  };
}
