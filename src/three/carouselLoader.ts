import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

export interface OptionalCarouselAssetConfig {
  /** URL to a Draco/KTX2 compressed carousel GLB (set via VITE_CAROUSEL_GLB_URL) */
  glbUrl: string | null;
  /** URL to an equirectangular night sky HDRI (set via VITE_NIGHT_HDR_URL) */
  hdrUrl: string | null;
}

export interface LoadedExternalAssets {
  carouselRoot: THREE.Group | null;
  envTexture: THREE.Texture | null;
  sourceKind: 'glb' | 'interim-sculptural';
  dispose: () => void;
}

/**
 * Reads optional GLB & HDRI asset URLs from Vite environment variables.
 * Leaving them unset avoids spurious 404 network errors while keeping the full
 * Draco/KTX2 GLTFLoader + RGBELoader pipeline ready for drop-in realistic assets.
 */
export function getOptionalCarouselAssetConfig(): OptionalCarouselAssetConfig {
  const glb = (import.meta.env.VITE_CAROUSEL_GLB_URL as string | undefined)?.trim() || null;
  const hdr = (import.meta.env.VITE_NIGHT_HDR_URL as string | undefined)?.trim() || null;
  return { glbUrl: glb, hdrUrl: hdr };
}

/**
 * Loads an optional Draco/KTX2-compressed carousel GLB model and night HDRI environment.
 * Recommended free sources to drop into public/assets/ and point VITE_CAROUSEL_GLB_URL / VITE_NIGHT_HDR_URL at:
 *  - Carousel GLB: Sketchfab (CC0 / CC-BY 4.0) or Smithsonian Open Access (CC0), compressed via gltf-transform (Draco + KTX2).
 *  - Night HDRI: Poly Haven (CC0) — kloppenheim_02, moonless_golf, or dikhololo_night.
 */
export async function loadOptionalCarouselAssets(
  renderer: THREE.WebGLRenderer,
  config: OptionalCarouselAssetConfig,
  onProgress?: (fraction: number) => void
): Promise<LoadedExternalAssets> {
  const disposables: Array<() => void> = [];
  let carouselRoot: THREE.Group | null = null;
  let envTexture: THREE.Texture | null = null;

  const tasks: Array<Promise<void>> = [];

  if (config.hdrUrl) {
    tasks.push(
      new Promise<void>((resolve) => {
        const rgbeLoader = new RGBELoader();
        const pmrem = new THREE.PMREMGenerator(renderer);
        pmrem.compileEquirectangularShader();
        rgbeLoader.load(
          config.hdrUrl!,
          (hdrTex) => {
            hdrTex.mapping = THREE.EquirectangularReflectionMapping;
            const envRT = pmrem.fromEquirectangular(hdrTex);
            envTexture = envRT.texture;
            hdrTex.dispose();
            pmrem.dispose();
            disposables.push(() => envRT.dispose());
            resolve();
          },
          undefined,
          () => {
            pmrem.dispose();
            resolve();
          }
        );
      })
    );
  }

  if (config.glbUrl) {
    tasks.push(
      new Promise<void>((resolve) => {
        const dracoLoader = new DRACOLoader();
        dracoLoader.setDecoderPath('/draco/');

        const ktx2Loader = new KTX2Loader();
        ktx2Loader.setTranscoderPath('/basis/');
        ktx2Loader.detectSupport(renderer);

        const gltfLoader = new GLTFLoader();
        gltfLoader.setDRACOLoader(dracoLoader);
        gltfLoader.setKTX2Loader(ktx2Loader);

        gltfLoader.load(
          config.glbUrl!,
          (gltf) => {
            const root = gltf.scene;
            const box = new THREE.Box3().setFromObject(root);
            const size = new THREE.Vector3();
            box.getSize(size);
            const maxDim = Math.max(size.x, size.y, size.z) || 1;
            const targetScale = 5.4 / maxDim;
            root.scale.setScalar(targetScale);
            const center = new THREE.Vector3();
            box.getCenter(center);
            root.position.set(-center.x * targetScale, -box.min.y * targetScale, -center.z * targetScale);

            carouselRoot = root;
            disposables.push(() => {
              dracoLoader.dispose();
              ktx2Loader.dispose();
            });
            resolve();
          },
          (evt) => {
            if (evt.total > 0 && onProgress) {
              onProgress(Math.min(1, evt.loaded / evt.total));
            }
          },
          () => {
            dracoLoader.dispose();
            ktx2Loader.dispose();
            resolve();
          }
        );
      })
    );
  }

  await Promise.all(tasks);

  return {
    carouselRoot,
    envTexture,
    sourceKind: carouselRoot ? 'glb' : 'interim-sculptural',
    dispose: () => {
      disposables.forEach((fn) => fn());
    },
  };
}
