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
  safari: { hdri: 'sunset_track', groundPbr: 'gravel', trackPbr: 'gravel', envIntensity: 0.48, skyEnvBackdrop: true, trackRoughnessScale: 0.94, trackNormalScale: 1.25, groundNormalScale: 1.1 },
  lilymarsh: { hdri: 'sunset_track', groundPbr: 'grass', trackPbr: 'marble', envIntensity: 0.46, skyEnvBackdrop: true, trackRoughnessScale: 0.28, trackNormalScale: 0.72, groundNormalScale: 1.0 },
  dog_park: { hdri: 'sunset_track', groundPbr: 'grass', trackPbr: 'gravel', envIntensity: 0.46, skyEnvBackdrop: true, trackRoughnessScale: 0.88, trackNormalScale: 1.1, groundNormalScale: 1.02 },
  dirtarena: { hdri: 'sunset_track', groundPbr: 'gravel', trackPbr: 'gravel', envIntensity: 0.44, skyEnvBackdrop: true, trackRoughnessScale: 0.96, trackNormalScale: 1.3, groundNormalScale: 1.12 },
  suburbia: { hdri: 'sunset_track', groundPbr: 'grass', trackPbr: 'asphalt', envIntensity: 0.5, skyEnvBackdrop: true, trackRoughnessScale: 0.76, trackNormalScale: 1.1, groundNormalScale: 0.95 },
  dragonpeak: { hdri: 'village_night', groundPbr: 'castle', trackPbr: 'cobble', envIntensity: 0.56, skyEnvBackdrop: false, trackRoughnessScale: 0.82, trackNormalScale: 1.2, groundNormalScale: 1.1 },
  turtle_park: { hdri: 'sunset_track', groundPbr: 'grass', trackPbr: 'courtyard', envIntensity: 0.5, skyEnvBackdrop: true, trackRoughnessScale: 0.55, trackNormalScale: 0.85, groundNormalScale: 1.0 },
  skyway: { hdri: 'snowy_park', groundPbr: 'gravel', trackPbr: 'asphalt', envIntensity: 0.54, skyEnvBackdrop: true, trackRoughnessScale: 0.52, trackNormalScale: 0.92, groundNormalScale: 0.95 },
  balloon_fest: { hdri: 'sunset_track', groundPbr: 'grass', trackPbr: 'grass', envIntensity: 0.48, skyEnvBackdrop: true, trackRoughnessScale: 0.86, trackNormalScale: 0.9, groundNormalScale: 1.0 },
  airship_harbor: { hdri: 'sunset_track', groundPbr: 'cobble', trackPbr: 'wood', envIntensity: 0.54, skyEnvBackdrop: true, trackRoughnessScale: 0.72, trackNormalScale: 1.1, groundNormalScale: 1.05 },
  pirate_cove: { hdri: 'sunset_track', groundPbr: 'gravel', trackPbr: 'marble', envIntensity: 0.52, skyEnvBackdrop: true, trackRoughnessScale: 0.25, trackNormalScale: 0.72, groundNormalScale: 1.0 },
  jungle: { hdri: 'sunset_track', groundPbr: 'grass', trackPbr: 'cobble', envIntensity: 0.46, skyEnvBackdrop: true, trackRoughnessScale: 0.85, trackNormalScale: 1.15, groundNormalScale: 1.05 },
  laundry: { hdri: 'palace_hall', groundPbr: 'marble', trackPbr: 'marble', envIntensity: 0.52, skyEnvBackdrop: false, trackRoughnessScale: 0.3, trackNormalScale: 0.48, groundNormalScale: 0.58 },
  pasture: { hdri: 'sunset_track', groundPbr: 'grass', trackPbr: 'gravel', envIntensity: 0.46, skyEnvBackdrop: true, trackRoughnessScale: 0.9, trackNormalScale: 1.18, groundNormalScale: 1.05 },
  cow_pasture: { hdri: 'sunset_track', groundPbr: 'grass', trackPbr: 'gravel', envIntensity: 0.45, skyEnvBackdrop: true, trackRoughnessScale: 0.92, trackNormalScale: 1.15, groundNormalScale: 1.04 },
  fox_woods: { hdri: 'sunset_track', groundPbr: 'grass', trackPbr: 'gravel', envIntensity: 0.46, skyEnvBackdrop: true, trackRoughnessScale: 0.9, trackNormalScale: 1.16, groundNormalScale: 1.05 },
  tiger_wilds: { hdri: 'sunset_track', groundPbr: 'grass', trackPbr: 'cobble', envIntensity: 0.46, skyEnvBackdrop: true, trackRoughnessScale: 0.86, trackNormalScale: 1.18, groundNormalScale: 1.06 },
  uber_city: { hdri: 'village_night', groundPbr: 'asphalt', trackPbr: 'asphalt', envIntensity: 0.58, skyEnvBackdrop: false, trackRoughnessScale: 0.58, trackNormalScale: 1.08, groundNormalScale: 0.95 },
  speedway: { hdri: 'sunset_track', groundPbr: 'grass', trackPbr: 'asphalt', envIntensity: 0.58, skyEnvBackdrop: true, trackRoughnessScale: 0.72, trackNormalScale: 1.35, groundNormalScale: 1.0 },
  mug_cafe: { hdri: 'palace_hall', groundPbr: 'wood', trackPbr: 'marble', envIntensity: 0.52, skyEnvBackdrop: false, trackRoughnessScale: 0.36, trackNormalScale: 0.55, groundNormalScale: 0.72 },
  cat_garden: { hdri: 'sunset_track', groundPbr: 'grass', trackPbr: 'courtyard', envIntensity: 0.48, skyEnvBackdrop: true, trackRoughnessScale: 0.82, trackNormalScale: 1.04, groundNormalScale: 1.0 },
  unicorn_kingdom: { hdri: 'sunset_track', groundPbr: 'grass', trackPbr: 'marble', envIntensity: 0.56, skyEnvBackdrop: true, trackRoughnessScale: 0.28, trackNormalScale: 0.65, groundNormalScale: 0.96 },
  vacuum_house: { hdri: 'palace_hall', groundPbr: 'wood', trackPbr: 'wood', envIntensity: 0.5, skyEnvBackdrop: false, trackRoughnessScale: 0.52, trackNormalScale: 0.72, groundNormalScale: 0.8 },
  kitchen: { hdri: 'palace_hall', groundPbr: 'marble', trackPbr: 'wood', envIntensity: 0.52, skyEnvBackdrop: false, trackRoughnessScale: 0.42, trackNormalScale: 0.6, groundNormalScale: 0.6 },
  kettle_teahouse: { hdri: 'sunset_track', groundPbr: 'grass', trackPbr: 'courtyard', envIntensity: 0.5, skyEnvBackdrop: true, trackRoughnessScale: 0.68, trackNormalScale: 0.92, groundNormalScale: 0.95 },
  ice_cream_coast: { hdri: 'sunset_track', groundPbr: 'gravel', trackPbr: 'asphalt', envIntensity: 0.54, skyEnvBackdrop: true, trackRoughnessScale: 0.7, trackNormalScale: 1.08, groundNormalScale: 0.98 },
  banana_run: { hdri: 'sunset_track', groundPbr: 'grass', trackPbr: 'gravel', envIntensity: 0.48, skyEnvBackdrop: true, trackRoughnessScale: 0.88, trackNormalScale: 1.1, groundNormalScale: 1.0 },
  doughnut_bakery: { hdri: 'palace_hall', groundPbr: 'wood', trackPbr: 'marble', envIntensity: 0.52, skyEnvBackdrop: false, trackRoughnessScale: 0.35, trackNormalScale: 0.6, groundNormalScale: 0.7 },
  milk_express: { hdri: 'sunset_track', groundPbr: 'grass', trackPbr: 'asphalt', envIntensity: 0.5, skyEnvBackdrop: true, trackRoughnessScale: 0.75, trackNormalScale: 1.05, groundNormalScale: 0.95 },
  panda_grove: { hdri: 'sunset_track', groundPbr: 'grass', trackPbr: 'cobble', envIntensity: 0.46, skyEnvBackdrop: true, trackRoughnessScale: 0.85, trackNormalScale: 1.15, groundNormalScale: 1.05 },
  wizard_spire: { hdri: 'village_night', groundPbr: 'castle', trackPbr: 'cobble', envIntensity: 0.56, skyEnvBackdrop: false, trackRoughnessScale: 0.8, trackNormalScale: 1.2, groundNormalScale: 1.1 },
  detective_alley: { hdri: 'village_night', groundPbr: 'asphalt', trackPbr: 'asphalt', envIntensity: 0.56, skyEnvBackdrop: false, trackRoughnessScale: 0.6, trackNormalScale: 1.1, groundNormalScale: 0.95 },
  candle_speedway: { hdri: 'village_night', groundPbr: 'castle', trackPbr: 'cobble', envIntensity: 0.54, skyEnvBackdrop: false, trackRoughnessScale: 0.7, trackNormalScale: 1.15, groundNormalScale: 1.05 },
  supercar_gp: { hdri: 'sunset_track', groundPbr: 'asphalt', trackPbr: 'asphalt', envIntensity: 0.6, skyEnvBackdrop: true, trackRoughnessScale: 0.5, trackNormalScale: 1.4, groundNormalScale: 0.9 },
};

export function getWorldAssetProfile(theme: RaceThemeId): WorldAssetProfile {
  return WORLD_PROFILES[theme] ?? WORLD_PROFILES.safari;
}

const WORLD_DECOR_MODELS: Partial<Record<RaceThemeId, ModelId[]>> = {
  safari: ['wine_barrel', 'wooden_bench'],
  lilymarsh: ['wooden_bench'],
  dog_park: ['wooden_bench', 'street_lamp'],
  dirtarena: ['road_barrier', 'wine_barrel'],
  suburbia: ['street_lamp', 'road_barrier'],
  dragonpeak: ['horse_statue'],
  turtle_park: ['wooden_bench', 'street_lamp'],
  skyway: ['road_barrier', 'street_lamp'],
  balloon_fest: ['wooden_bench', 'wine_barrel'],
  airship_harbor: ['wine_barrel', 'street_lamp'],
  pirate_cove: ['wine_barrel', 'wooden_bench'],
  jungle: ['wooden_bench', 'wine_barrel'],
  laundry: ['wooden_bench'],
  pasture: ['wine_barrel', 'wooden_bench'],
  cow_pasture: ['wine_barrel', 'wooden_bench'],
  fox_woods: ['wooden_bench', 'wine_barrel'],
  tiger_wilds: ['wooden_bench', 'wine_barrel'],
  uber_city: ['street_lamp', 'road_barrier'],
  speedway: ['road_barrier'],
  mug_cafe: ['wooden_bench'],
  cat_garden: ['wooden_bench', 'street_lamp'],
  unicorn_kingdom: ['horse_statue'],
  vacuum_house: ['wooden_bench'],
  kitchen: ['wooden_bench'],
  kettle_teahouse: ['wooden_bench'],
  ice_cream_coast: ['wooden_bench', 'street_lamp'],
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
        renderer.setRenderTarget(null);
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
        const wrapper = new THREE.Group();
        let scene: THREE.Group | null = null;

        // Attempt to load genuine 1K-textured GLTF model from public/assets/models/
        if (typeof window !== 'undefined') {
          try {
            const url = `${baseUrl()}assets/models/${id}/${id}.gltf`;
            const gltf = await this.gltfLoader.loadAsync(url);
            if (gltf?.scene) {
              scene = gltf.scene;
            }
          } catch {
            // Fall through to procedural multi-part model below
          }
        }

        if (!scene) {
          scene = new THREE.Group();
          const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.65, metalness: 0.08 });
          const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.32, metalness: 0.82 });
          const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.2, metalness: 0.9 });
          const concreteMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.82, metalness: 0.08 });
          const glowMat = new THREE.MeshStandardMaterial({ color: 0xfff7cc, emissive: 0xffd166, emissiveIntensity: 1.5, roughness: 0.15 });

          if (id === 'street_lamp') {
            const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.16, 12), metalMat);
            base.position.y = 0.08;
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.058, 0.72, 12), metalMat);
            post.position.y = 0.44;
            const cap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.12, 8), metalMat);
            cap.position.y = 0.98;
            const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), glowMat);
            bulb.position.y = 0.86;
            scene.add(base, post, bulb, cap);
          } else if (id === 'wooden_bench') {
            const seat = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.06, 0.36), woodMat);
            seat.position.y = 0.45;
            const back = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.34, 0.05), woodMat);
            back.position.set(0, 0.68, -0.15);
            back.rotation.x = -0.12;
            scene.add(seat, back);
            const legGeo = new THREE.BoxGeometry(0.06, 0.45, 0.06);
            for (const x of [-0.36, 0.36]) {
              for (const z of [-0.12, 0.12]) {
                const leg = new THREE.Mesh(legGeo, metalMat);
                leg.position.set(x, 0.225, z);
                scene.add(leg);
              }
            }
          } else if (id === 'wine_barrel') {
            const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.68, 16), woodMat);
            barrel.scale.set(1.06, 1, 1.06);
            barrel.position.y = 0.34;
            scene.add(barrel);
            const ringGeo = new THREE.TorusGeometry(0.305, 0.016, 8, 24);
            for (const y of [-0.22, 0, 0.22]) {
              const ring = new THREE.Mesh(ringGeo, metalMat);
              ring.rotation.x = Math.PI / 2;
              ring.position.y = 0.34 + y;
              scene.add(ring);
            }
          } else if (id === 'chandelier') {
            const ring = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.022, 12, 24), goldMat);
            ring.rotation.x = Math.PI / 2;
            ring.position.y = 0.7;
            scene.add(ring);
            for (let i = 0; i < 6; i++) {
              const angle = (i / 6) * Math.PI * 2;
              const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.16, 8), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 }));
              candle.position.set(Math.cos(angle) * 0.34, 0.78, Math.sin(angle) * 0.34);
              const flame = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), glowMat);
              flame.position.set(Math.cos(angle) * 0.34, 0.89, Math.sin(angle) * 0.34);
              scene.add(candle, flame);
            }
          } else if (id === 'horse_statue') {
            const ped = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.56), concreteMat);
            ped.position.y = 0.12;
            const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.32, 8, 14), goldMat);
            body.rotation.z = Math.PI / 2;
            body.position.set(0, 0.54, 0);
            const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 0.28, 12), goldMat);
            neck.position.set(0.18, 0.72, 0);
            neck.rotation.z = -0.35;
            const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.14, 6, 10), goldMat);
            head.rotation.z = Math.PI * 0.36;
            head.position.set(0.28, 0.84, 0);
            scene.add(ped, body, neck, head);
          } else if (id === 'carrot_cake') {
            const base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.24, 24), new THREE.MeshStandardMaterial({ color: 0xc26d2d, roughness: 0.72 }));
            base.position.y = 0.12;
            const frost = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 24), new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.22 }));
            frost.position.y = 0.27;
            const top = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.16, 20), new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.2 }));
            top.position.y = 0.39;
            scene.add(base, frost, top);
          } else if (id === 'road_barrier') {
            const bar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.42, 0.24), concreteMat);
            bar.position.y = 0.21;
            const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.93, 0.1, 0.25), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }));
            stripe.position.y = 0.34;
            scene.add(bar, stripe);
          }
        }

        wrapper.add(scene);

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
              const std = m as THREE.MeshStandardMaterial;
              if (std.map) {
                std.map.colorSpace = THREE.SRGBColorSpace;
                std.map.anisotropy = 4;
                std.map.needsUpdate = true;
              }
              if (std.normalMap) std.normalMap.anisotropy = 4;
              if (std.roughnessMap) std.roughnessMap.anisotropy = 4;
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
