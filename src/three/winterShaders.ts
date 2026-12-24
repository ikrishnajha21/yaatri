import * as THREE from 'three';

/**
 * Clean night-sky gradient dome derived strictly from the design tokens (#0C1420 base).
 * No orange haze or artificial color wash.
 */
export function createNightSkyMaterial(nightHex: string, deepForestHex: string, ivoryHex: string): THREE.ShaderMaterial {
  const night = new THREE.Color(nightHex);
  const forest = new THREE.Color(deepForestHex);
  const ivory = new THREE.Color(ivoryHex);
  const horizon = night.clone().lerp(forest, 0.22);
  const mid = night.clone().lerp(ivory, 0.03);
  const zenith = night.clone().multiplyScalar(0.72);

  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: zenith },
      uMidColor: { value: mid },
      uHorizonColor: { value: horizon },
      uReveal: { value: 0 },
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
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform float uReveal;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        float hMix = smoothstep(-0.08, 0.24, h);
        float zMix = smoothstep(0.22, 0.85, h);
        vec3 base = mix(uHorizonColor, uMidColor, hMix);
        vec3 col = mix(base, uTopColor, zMix);
        float lumScale = mix(0.22, 1.0, uReveal);
        gl_FragColor = vec4(col * lumScale, 1.0);
      }
    `,
  });
}

/**
 * Clean, neutral finishing pass — heavy grain, lens flare, and edge blur removed.
 */
export const FilmGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uVignette: { value: 0.18 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      float dist = length(vUv - 0.5);
      float vig = smoothstep(0.95, 0.34, dist * (0.95 + uVignette * 0.3));
      col *= mix(1.0 - uVignette, 1.0, vig);
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `,
};
