import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import type { RaceThemeId } from '../types/race';

export type HdriId =
  | 'snowy_park'
  | 'winter_evening'
  | 'village_night'
  | 'palace_hall'
  | 'sunset_track';

export type PbrTextureId =
  | 'snow'
  | 'cobble'
  | 'courtyard'
  | 'asphalt'
  | 'marble'
  | 'velvet'
  | 'wood'
  | 'gravel'
  | 'grass'
  | 'castle';

export type ModelId =
  | 'street_lamp'
  | 'wine_barrel'
  | 'wooden_bench'
  | 'chandelier'
  | 'horse_statue'
  | 'carrot_cake'
  | 'road_barrier';

export interface WorldAssetProfile {
  hdri: HdriId;
  groundPbr: PbrTextureId;
  trackPbr: PbrTextureId;
  envIntensity: number;
  skyEnvBackdrop: boolean;
  /** Whether to keep procedural track markings layered cleanly over the real PBR detail */
  trackRoughnessScale: number;
  trackNormalScale: number;
  groundNormalScale: number;
}

export interface PbrTextureSet {
  diff: THREE.Texture;
  nor: THREE.Texture;
  rough: THREE.Texture;
}

const WORLD_PROFILES: Record<RaceThemeId, WorldAssetProfile> = {
  // Polar Bear Fjord Sprint has its own arctic material/lighting profile; do not silently fall back to the generic snowman world.
  polarbear: { hdri: 'winter_evening', groundPbr: 'snow', trackPbr: 'marble', envIntensity: 0.62, skyEnvBackdrop: false, trackRoughnessScale: 0.24, trackNormalScale: 0.72, groundNormalScale: 1.12 },
  penguin: { hdri: 'winter_evening', groundPbr: 'snow', trackPbr: 'marble', envIntensity: 0.48, skyEnvBackdrop: false, trackRoughnessScale: 0.22, trackNormalScale: 0.55, groundNormalScale: 0.9 },
  polarbear: { hdri: 'winter_evening', groundPbr: 'snow', trackPbr: 'marble', envIntensity: 0.46, skyEnvBackdrop: false, trackRoughnessScale: 0.26, trackNormalScale: 0.6, groundNormalScale: 0.95 },
  snowman: { hdri: 'snowy_park', groundPbr: 'snow', trackPbr: 'snow', envIntensity: 0.36, skyEnvBackdrop: true, trackRoughnessScale: 0.78, trackNormalScale: 0.85, groundNormalScale: 1.0 },
  gingerbread: { hdri: 'village_night', groundPbr: 'snow', trackPbr: 'courtyard', envIntensity: 0.46, skyEnvBackdrop: false, trackRoughnessScale: 0.82, trackNormalScale: 0.9, groundNormalScale: 0.85 },
  santa: { hdri: 'winter_evening', groundPbr: 'snow', trackPbr: 'snow', envIntensity: 0.44, skyEnvBackdrop: false, trackRoughnessScale: 0.72, trackNormalScale: 0.85, groundNormalScale: 0.95 },
  sleigh: { hdri: 'winter_evening', groundPbr: 'snow', trackPbr: 'snow', envIntensity: 0.42, skyEnvBackdrop: false, trackRoughnessScale: 0.65, trackNormalScale: 0.8, groundNormalScale: 0.95 },
  caroler: { hdri: 'village_night', groundPbr: 'snow', trackPbr: 'cobble', envIntensity: 0.48, skyEnvBackdrop: false, trackRoughnessScale: 0.76, trackNormalScale: 1.15, groundNormalScale: 0.9 },
  market: { hdri: 'village_night', groundPbr: 'cobble', trackPbr: 'cobble', envIntensity: 0.5, skyEnvBackdrop: false, trackRoughnessScale: 0.74, trackNormalScale: 1.1, groundNormalScale: 1.0 },
  nutcracker: { hdri: 'palace_hall', groundPbr: 'courtyard', trackPbr: 'velvet', envIntensity: 0.54, skyEnvBackdrop: false, trackRoughnessScale: 0.85, trackNormalScale: 1.05, groundNormalScale: 1.0 },
  elf: { hdri: 'winter_evening', groundPbr: 'snow', trackPbr: 'wood', envIntensity: 0.46, skyEnvBackdrop: false, trackRoughnessScale: 0.8, trackNormalScale: 0.95, groundNormalScale: 0.85 },
  reindeer: { hdri: 'winter_evening', groundPbr: 'snow', trackPbr: 'snow', envIntensity: 0.45, skyEnvBackdrop: false, trackRoughnessScale: 0.68, trackNormalScale: 0.85, groundNormalScale: 0.9 },
  tree: { hdri: 'village_night', groundPbr: 'courtyard', trackPbr: 'courtyard', envIntensity: 0.48, skyEnvBackdrop: false, trackRoughnessScale: 0.75, trackNormalScale: 1.0, groundNormalScale: 0.95 },
  gifts: { hdri: 'palace_hall', groundPbr: 'courtyard', trackPbr: 'velvet', envIntensity: 0.52, skyEnvBackdrop: false, trackRoughnessScale: 0.78, trackNormalScale: 0.95, groundNormalScale: 0.95 },
  train: { hdri: 'village_night', groundPbr: 'snow', trackPbr: 'gravel', envIntensity: 0.46, skyEnvBackdrop: false, trackRoughnessScale: 0.9, trackNormalScale: 1.2, groundNormalScale: 0.95 },
  candy: { hdri: 'snowy_park', groundPbr: 'snow', trackPbr: 'marble', envIntensity: 0.38, skyEnvBackdrop: false, trackRoughnessScale: 0.35, trackNormalScale: 0.45, groundNormalScale: 0.8 },
  cake: { hdri: 'palace_hall', groundPbr: 'marble', trackPbr: 'marble', envIntensity: 0.44, skyEnvBackdrop: false, trackRoughnessScale: 0.38, trackNormalScale: 0.45, groundNormalScale: 0.55 },
  unicorn: { hdri: 'snowy_park', groundPbr: 'grass', trackPbr: 'marble', envIntensity: 0.4, skyEnvBackdrop: false, trackRoughnessScale: 0.22, trackNormalScale: 0.5, groundNormalScale: 0.9 },
  turkey: { hdri: 'sunset_track', groundPbr: 'grass', trackPbr: 'gravel', envIntensity: 0.42, skyEnvBackdrop: true, trackRoughnessScale: 0.94, trackNormalScale: 1.2, groundNormalScale: 1.1 },
  duck: { hdri: 'sunset_track', groundPbr: 'grass', trackPbr: 'gravel', envIntensity: 0.44, skyEnvBackdrop: true, trackRoughnessScale: 0.28, trackNormalScale: 0.7, groundNormalScale: 1.0 },
  donkey: { hdri: 'sunset_track', groundPbr: 'grass', trackPbr: 'gravel', envIntensity: 0.4, skyEnvBackdrop: true, trackRoughnessScale: 0.96, trackNormalScale: 1.25, groundNormalScale: 1.05 },
  car: { hdri: 'sunset_track', groundPbr: 'grass', trackPbr: 'asphalt', envIntensity: 0.58, skyEnvBackdrop: true, trackRoughnessScale: 0.72, trackNormalScale: 1.35, groundNormalScale: 1.0 },
};

export function getWorldAssetProfile(theme: RaceThemeId): WorldAssetProfile {
  return WORLD_PROFILES[theme] ?? WORLD_PROFILES.snowman;
}

const WORLD_DECOR_MODELS: Partial<Record<RaceThemeId, ModelId[]>> = {
  caroler: ['street_lamp', 'wooden_bench'],
  market: ['street_lamp', 'wine_barrel', 'wooden_bench'],
  nutcracker: ['chandelier', 'horse_statue'],
  gifts: ['chandelier', 'wooden_bench'],
  cake: ['carrot_cake', 'chandelier'],
  gingerbread: ['street_lamp', 'wooden_bench'],
  santa: ['street_lamp', 'wooden_bench'],
  sleigh: ['street_lamp'],
  elf: ['wine_barrel', 'wooden_bench'],
  reindeer: ['wooden_bench'],
  tree: ['street_lamp', 'wooden_bench'],
  train: ['street_lamp', 'wine_barrel'],
  turkey: ['wine_barrel', 'wooden_bench'],
  duck: ['wooden_bench'],
  donkey: ['wine_barrel', 'wooden_bench'],
  car: ['road_barrier'],
  snowman: ['wooden_bench'],
  unicorn: ['horse_statue'],
};

export function getWorldModelIds(theme: RaceThemeId): ModelId[] {
  return WORLD_DECOR_MODELS[theme] ?? [];
}

/**
 * Disposes only non-shared geometries, materials, and non-shared textures in a hierarchy,
 * leaving cached GLTF prototypes and shared racer/PBR assets intact across rebuilds.
 */
export function disposeObjectSafely(root: THREE.Object3D): void {
  const texKeys = [
    'map',
    'normalMap',
    'roughnessMap',
    'metalnessMap',
    'bumpMap',
    'alphaMap',
    'emissiveMap',
  ] as const;

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && !mesh.geometry.userData?.sharedAsset) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (!mat) return;
    const mats = Array.isArray(mat) ? mat : [mat];
    for (const m of mats) {
      if (!m || m.userData?.sharedAsset) continue;
      for (const k of texKeys) {
        const t = (m as unknown as Record<string, THREE.Texture | undefined>)[k];
        if (t && !t.userData?.sharedAsset) {
          t.dispose();
        }
      }
      m.dispose();
    }
  });
}

const baseUrl = () => {
  const b = (import.meta.env.BASE_URL || './').replace(/\/?$/, '/');
  return b;
};

class PolyHavenAssetManager {
  private hdrLoader = new HDRLoader();
  private texLoader = new THREE.TextureLoader();
  private gltfLoader = new GLTFLoader();

  private hdriCache = new Map<HdriId, THREE.WebGLRenderTarget>();
  private hdriInflight = new Map<HdriId, Promise<THREE.WebGLRenderTarget | null>>();

  private pbrCache = new Map<PbrTextureId, PbrTextureSet>();
  private pbrInflight = new Map<PbrTextureId, Promise<PbrTextureSet | null>>();

  private modelCache = new Map<ModelId, THREE.Group>();
  private modelInflight = new Map<ModelId, Promise<THREE.Group | null>>();

  public getCachedHdri(id: HdriId): THREE.WebGLRenderTarget | null {
    return this.hdriCache.get(id) ?? null;
  }

  public getCachedPbrBase(id: PbrTextureId): PbrTextureSet | null {
    return this.pbrCache.get(id) ?? null;
  }

  public getCachedModel(id: ModelId): THREE.Group | null {
    return this.modelCache.get(id) ?? null;
  }

  public async preloadWorldAssets(
    renderer: THREE.WebGLRenderer,
    theme: RaceThemeId,
    maxAnisotropy: number,
    loadModels = true
  ): Promise<{
    hdri: THREE.WebGLRenderTarget | null;
    groundPbr: PbrTextureSet | null;
    trackPbr: PbrTextureSet | null;
  }> {
    const profile = getWorldAssetProfile(theme);
    const modelIds = loadModels ? getWorldModelIds(theme) : [];
    const [hdri, groundPbr, trackPbr] = await Promise.all([
      this.loadHdri(renderer, profile.hdri),
      this.loadPbrBase(profile.groundPbr, maxAnisotropy),
      profile.trackPbr === profile.groundPbr
        ? this.loadPbrBase(profile.groundPbr, maxAnisotropy)
        : this.loadPbrBase(profile.trackPbr, maxAnisotropy),
      ...modelIds.map((m) => this.loadModelNormalized(m)),
    ]);
    return { hdri, groundPbr, trackPbr };
  }

  public async loadHdri(
    renderer: THREE.WebGLRenderer,
    id: HdriId,
    sharedPmrem?: THREE.PMREMGenerator
  ): Promise<THREE.WebGLRenderTarget | null> {
    const cached = this.hdriCache.get(id);
    if (cached) return cached;
    const pending = this.hdriInflight.get(id);
    if (pending) return pending;

    const p = (async () => {
      try {
        const gl = renderer.getContext();
        if (!gl || gl.isContextLost()) return null;
        const url = `${baseUrl()}assets/hdri/${id}.hdr`;
        const equirect = await this.hdrLoader.loadAsync(url);
        equirect.mapping = THREE.EquirectangularReflectionMapping;
        if (renderer.getContext().isContextLost()) {
          equirect.dispose();
          return null;
        }
        const pmrem = sharedPmrem ?? new THREE.PMREMGenerator(renderer);
        if (!sharedPmrem) pmrem.compileEquirectangularShader();
        const rt = pmrem.fromEquirectangular(equirect);
        equirect.dispose();
        if (!sharedPmrem) pmrem.dispose();
        this.hdriCache.set(id, rt);
        return rt;
      } catch {
        return null;
      } finally {
        this.hdriInflight.delete(id);
      }
    })();

    this.hdriInflight.set(id, p);
    return p;
  }

  public async loadPbrBase(id: PbrTextureId, maxAnisotropy: number): Promise<PbrTextureSet | null> {
    const cached = this.pbrCache.get(id);
    if (cached) return cached;
    const pending = this.pbrInflight.get(id);
    if (pending) return pending;

    const p = (async () => {
      try {
        const root = `${baseUrl()}assets/pbr/${id}`;
        const [diff, nor, rough] = await Promise.all([
          this.texLoader.loadAsync(`${root}/diff.jpg`),
          this.texLoader.loadAsync(`${root}/nor.jpg`),
          this.texLoader.loadAsync(`${root}/rough.jpg`),
        ]);
        diff.colorSpace = THREE.SRGBColorSpace;
        nor.colorSpace = THREE.NoColorSpace;
        rough.colorSpace = THREE.NoColorSpace;
        for (const t of [diff, nor, rough]) {
          t.wrapS = THREE.RepeatWrapping;
          t.wrapT = THREE.RepeatWrapping;
          t.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
          t.userData.sharedAsset = true;
          t.needsUpdate = true;
        }
        const set: PbrTextureSet = { diff, nor, rough };
        this.pbrCache.set(id, set);
        return set;
      } catch {
        return null;
      } finally {
        this.pbrInflight.delete(id);
      }
    })();

    this.pbrInflight.set(id, p);
    return p;
  }

  /** Clones cached PBR textures with independent tiling repeat values. */
  public clonePbrWithRepeat(set: PbrTextureSet, repeatX: number, repeatY: number): PbrTextureSet {
    const cloneOne = (src: THREE.Texture, colorSpace: THREE.ColorSpace) => {
      const c = src.clone();
      c.image = src.image;
      c.colorSpace = colorSpace;
      c.wrapS = THREE.RepeatWrapping;
      c.wrapT = THREE.RepeatWrapping;
      c.repeat.set(repeatX, repeatY);
      c.anisotropy = src.anisotropy;
      c.needsUpdate = true;
      return c;
    };
    return {
      diff: cloneOne(set.diff, THREE.SRGBColorSpace),
      nor: cloneOne(set.nor, THREE.NoColorSpace),
      rough: cloneOne(set.rough, THREE.NoColorSpace),
    };
  }

  public async loadModelNormalized(id: ModelId): Promise<THREE.Group | null> {
    const cached = this.modelCache.get(id);
    if (cached) return cached;
    const pending = this.modelInflight.get(id);
    if (pending) return pending;

    const p = (async () => {
      try {
        const url = `${baseUrl()}assets/models/${id}/${id}.gltf`;
        const gltf = await this.gltfLoader.loadAsync(url);
        const wrapper = new THREE.Group();
        const scene = gltf.scene;
        wrapper.add(scene);

        // Compute bounds & normalize so bottom-center rests cleanly at (0,0,0) with height=1
        const box = new THREE.Box3().setFromObject(scene);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        const h = Math.max(0.001, size.y);
        const scale = 1 / h;
        scene.scale.setScalar(scale);
        scene.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

        wrapper.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh) {
            if (mesh.geometry) mesh.geometry.userData.sharedAsset = true;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            mats.forEach((m) => {
              if (!m) return;
              m.userData.sharedAsset = true;
              const rec = m as unknown as Record<string, THREE.Texture | undefined>;
              for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'alphaMap']) {
                if (rec[k]) rec[k]!.userData.sharedAsset = true;
              }
            });
          }
        });

        this.modelCache.set(id, wrapper);
        return wrapper;
      } catch {
        return null;
      } finally {
        this.modelInflight.delete(id);
      }
    })();

    this.modelInflight.set(id, p);
    return p;
  }

  public instantiateCachedModel(
    id: ModelId,
    height: number,
    castShadow: boolean
  ): THREE.Group | null {
    const proto = this.modelCache.get(id);
    if (!proto) return null;
    const inst = proto.clone(true);
    inst.scale.setScalar(height);
    inst.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = castShadow;
        mesh.receiveShadow = true;
      }
    });
    return inst;
  }

  public async instantiateModel(
    id: ModelId,
    height: number,
    isSoftwareGl: boolean,
    castShadow = true
  ): Promise<THREE.Group | null> {
    const proto = await this.loadModelNormalized(id);
    if (!proto) return null;
    const inst = proto.clone(true);
    inst.scale.setScalar(height);
    inst.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = castShadow && !isSoftwareGl;
        mesh.receiveShadow = true;
      }
    });
    return inst;
  }

  public disposeAll(): void {
    this.hdriCache.forEach((rt) => rt.dispose());
    this.hdriCache.clear();
    this.pbrCache.forEach((set) => {
      set.diff.dispose();
      set.nor.dispose();
      set.rough.dispose();
    });
    this.pbrCache.clear();
    this.modelCache.forEach((grp) => {
      grp.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m?.dispose());
        }
      });
    });
    this.modelCache.clear();
  }
}

export const assetManager = new PolyHavenAssetManager();
