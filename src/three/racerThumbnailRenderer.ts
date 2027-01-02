import * as THREE from 'three';
import { RACER_ARCHETYPE_MAP, type RacerArchetypeDef } from '../data/racers';
import type { RacerArchetypeId } from '../types/race';
import { createRacerRig } from './racers';

// Cache in-memory so thumbnails are only generated once per session
const thumbnailCache = new Map<RacerArchetypeId, string>();
const pendingGenerations = new Map<RacerArchetypeId, Promise<string>>();

let offscreenRenderer: THREE.WebGLRenderer | null = null;
let offscreenScene: THREE.Scene | null = null;
let offscreenCamera: THREE.PerspectiveCamera | null = null;
let shadowTexture: THREE.CanvasTexture | null = null;

function getSharedShadowTexture(): THREE.CanvasTexture {
  if (shadowTexture) return shadowTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 60);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
    grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.35)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  shadowTexture = new THREE.CanvasTexture(canvas);
  return shadowTexture;
}

let offscreenStudioFailed = false;
const renderQueue: Array<{ racerId: RacerArchetypeId; resolve: (url: string) => void }> = [];
let queueTimer = 0;

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function shouldSkipOffscreenWebGL(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return true;
  if (offscreenStudioFailed) return true;
  const nav = navigator as Navigator & { deviceMemory?: number };
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) return true;
  return false;
}

function initOffscreenStudio() {
  if (offscreenRenderer && offscreenScene && offscreenCamera) {
    return { renderer: offscreenRenderer, scene: offscreenScene, camera: offscreenCamera };
  }
  if (shouldSkipOffscreenWebGL()) return null;

  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 192;

  try {
    offscreenRenderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
      preserveDrawingBuffer: true,
    });
    const gl = offscreenRenderer.getContext();
    let gpuName = '';
    if (gl && typeof gl.getParameter === 'function' && !gl.isContextLost()) {
      try {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        gpuName = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
      } catch {
        gpuName = '';
      }
    }
    if (/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpuName)) {
      offscreenRenderer.dispose();
      offscreenRenderer = null;
      offscreenStudioFailed = true;
      return null;
    }
    offscreenRenderer.setSize(192, 192, false);
    offscreenRenderer.setPixelRatio(1);
    offscreenRenderer.outputColorSpace = THREE.SRGBColorSpace;
    offscreenRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    offscreenRenderer.toneMappingExposure = 1.15;
  } catch (err) {
    offscreenStudioFailed = true;
    console.warn('WebGL offscreen studio initialization failed, using stylized SVG cards:', err);
    return null;
  }

  offscreenScene = new THREE.Scene();

  // Studio lighting setup: Key light, rim backlight, and ambient fill
  const keyLight = new THREE.DirectionalLight('#ffffff', 2.4);
  keyLight.position.set(3.2, 4.8, 3.8);
  offscreenScene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#ffd885', 2.0);
  rimLight.position.set(-3.5, 3.2, -3.2);
  offscreenScene.add(rimLight);

  const fillLight = new THREE.DirectionalLight('#8ec5fc', 1.2);
  fillLight.position.set(-2.8, -1.2, 2.8);
  offscreenScene.add(fillLight);

  const amb = new THREE.AmbientLight('#fff8f0', 1.1);
  offscreenScene.add(amb);

  offscreenCamera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
  offscreenCamera.position.set(2.8, 1.8, 3.2);
  offscreenCamera.lookAt(0, 0.72, 0);

  return { renderer: offscreenRenderer, scene: offscreenScene, camera: offscreenCamera };
}

/**
 * Generates an instant high-resolution stylized vector badge for any racer archetype.
 * Provides rich, immediate visual artwork with division badges, custom palette gradients,
 * checkered racing accents, and character traits.
 */
export function getRacerIllustrationSvg(racer: RacerArchetypeDef): string {
  const { id, name, category, categoryLabel, trait, accentHex, secondaryHex } = racer;

  // Category specific iconography and color themes
  const catTheme = {
    animals: { badge: 'ANIMAL PRO', icon: '🐾', glow: '#4ade80' },
    fantasy: { badge: 'MYTHIC', icon: '✨', glow: '#c084fc' },
    vehicles: { badge: 'GT SPEED', icon: '⚡', glow: '#fbbf24' },
    appliances: { badge: 'HOUSEHOLD', icon: '⚙️', glow: '#38bdf8' },
    water: { badge: 'NAUTICAL', icon: '🌊', glow: '#22d3ee' },
  }[category] || { badge: 'RACER', icon: '🏁', glow: '#facc15' };

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" width="320" height="320">
    <defs>
      <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#182030"/>
        <stop offset="50%" stop-color="#101522"/>
        <stop offset="100%" stop-color="#090d15"/>
      </linearGradient>
      <linearGradient id="accentGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${accentHex}"/>
        <stop offset="100%" stop-color="${secondaryHex}"/>
      </linearGradient>
      <radialGradient id="rimGlow" cx="50%" cy="45%" r="55%">
        <stop offset="0%" stop-color="${catTheme.glow}" stop-opacity="0.32"/>
        <stop offset="60%" stop-color="${accentHex}" stop-opacity="0.12"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
      </radialGradient>
    </defs>

    <!-- Card Background -->
    <rect width="320" height="320" rx="28" fill="url(#bgGrad)"/>
    
    <!-- Outer Glow & Horizon Arc -->
    <circle cx="160" cy="145" r="115" fill="url(#rimGlow)"/>
    <ellipse cx="160" cy="225" rx="130" ry="32" fill="#000000" fill-opacity="0.45"/>

    <!-- Subtle Checkered Flag Speed Strip -->
    <g opacity="0.08" transform="rotate(-15 160 160)">
      <rect x="-40" y="80" width="400" height="24" fill="#ffffff"/>
      <rect x="-40" y="80" width="24" height="24" fill="#000000"/>
      <rect x="8" y="80" width="24" height="24" fill="#000000"/>
      <rect x="56" y="80" width="24" height="24" fill="#000000"/>
      <rect x="104" y="80" width="24" height="24" fill="#000000"/>
      <rect x="152" y="80" width="24" height="24" fill="#000000"/>
      <rect x="200" y="80" width="24" height="24" fill="#000000"/>
      <rect x="248" y="80" width="24" height="24" fill="#000000"/>
      <rect x="296" y="80" width="24" height="24" fill="#000000"/>
    </g>

    <!-- Center Hero Shield & Crest -->
    <g>
      <circle cx="160" cy="151" r="78" fill="#000000" fill-opacity="0.35"/>
      <circle cx="160" cy="145" r="76" fill="url(#accentGrad)" stroke="#ffffff" stroke-width="3" stroke-opacity="0.25"/>
      <circle cx="160" cy="145" r="68" fill="#0d131f" fill-opacity="0.35"/>
      
      <!-- Inner Specular Arc -->
      <path d="M 96 140 A 64 64 0 0 1 224 140" fill="none" stroke="#ffffff" stroke-width="3" stroke-opacity="0.45" stroke-linecap="round"/>
      
      <!-- Character Emblem Core -->
      <text x="160" y="152" font-family="system-ui, -apple-system, sans-serif" font-size="64" text-anchor="middle" dominant-baseline="central">
        ${getFallbackEmoji(id)}
      </text>
    </g>

    <!-- Top Division Pill Badge -->
    <g transform="translate(160, 36)">
      <rect x="-65" y="-14" width="130" height="28" rx="14" fill="#0b0f19" stroke="${catTheme.glow}" stroke-width="1.5" stroke-opacity="0.6"/>
      <text x="0" y="4" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="10" fill="#f8fafc" letter-spacing="1.5" text-anchor="middle">
        ${escapeXml(catTheme.badge)}
      </text>
    </g>

    <!-- Racer Name and Trait Banner -->
    <g transform="translate(160, 260)">
      <text x="0" y="-8" font-family="Outfit, Plus Jakarta Sans, system-ui, sans-serif" font-weight="900" font-size="20" fill="#ffffff" letter-spacing="0.5" text-anchor="middle">
        ${escapeXml(name.toUpperCase())}
      </text>
      <text x="0" y="14" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="11" fill="${catTheme.glow}" text-anchor="middle">
        ★ ${escapeXml(trait)} ★
      </text>
    </g>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function getFallbackEmoji(id: RacerArchetypeId): string {
  const map: Record<string, string> = {
    camel: '🐫', frog: '🐸', dog_spaniel: '🐕', dog_husky: '🐺', dog_pug: '🐶', cat: '🐈',
    horse: '🐎', cow: '🐄', fox: '🦊', tiger: '🐅', gorilla: '🦍', turtle: '🐢',
    unicorn: '🦄', snail: '🐌', pig: '🐖', chicken: '🐓', duck: '🦆', kangaroo: '🦘',
    penguin: '🐧', rabbit: '🐇', elephant: '🐘', giraffe: '🦒', dinosaur: '🦖', donkey: '🫏',
    polarbear: '🐻‍❄️', dragon: '🐉', ufo_human: '🛸', hot_air_balloon: '🎈', airship: '🚢',
    root_tree: '🌳', smoking_tree: '🌲', mushroom: '🍄', gnome: '🧙‍♂️', robot: '🤖', monster: '👾',
    monster_truck: '🛻', classic_car: '🚗', sports_car: '🏎️', vintage_racer: '🚙',
    delivery_van: '🚐', food_car: '🚚', ice_cream_van: '🍦', go_kart: '🏎️', tractor: '🚜',
    bicycle: '🚲', skateboard: '🛹', shopping_cart: '🛒', lawn_mower: '🚜',
    washing_machine: '🧺', vacuum: '🧹', toaster: '🍞', kettle: '🫖', coffee_mug: '☕',
    fridge: '🧊', food_mixer: '🥣', pirate_ship: '🏴‍☠️', sailing_ship: '⛵', speedboat: '🚤',
    wooden_boat: '🛶', sea_creature: '🐙',
  };
  return map[id] || '🏁';
}

function processNextThumbnail(): void {
  queueTimer = 0;
  const item = renderQueue.shift();
  if (!item) return;

  const { racerId, resolve } = item;
  const cached = thumbnailCache.get(racerId);
  if (cached) {
    pendingGenerations.delete(racerId);
    resolve(cached);
  } else {
    const def = RACER_ARCHETYPE_MAP[racerId];
    if (!def) {
      pendingGenerations.delete(racerId);
      resolve('');
    } else {
      try {
        const studio = initOffscreenStudio();
        if (!studio) {
          const svg = getRacerIllustrationSvg(def);
          thumbnailCache.set(racerId, svg);
          resolve(svg);
        } else {
          const { renderer, scene, camera } = studio;
          const shadowTex = getSharedShadowTexture();
          const rig = createRacerRig(racerId, def.accentHex, def.secondaryHex, 0, 1, 1, shadowTex);
          scene.add(rig.root);

          const fp = def.footprintScale || 1.7;
          camera.position.set(2.4 * (fp * 0.58), 1.6 * (fp * 0.55), 2.9 * (fp * 0.58));
          camera.lookAt(0, (rig.labelAnchorY || 1.6) * 0.42, 0);

          renderer.render(scene, camera);

          let dataUrl = '';
          try {
            dataUrl = renderer.domElement.toDataURL('image/webp', 0.9);
          } catch {
            dataUrl = renderer.domElement.toDataURL('image/png');
          }

          scene.remove(rig.root);
          rig.root.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh;
              if (mesh.geometry && !mesh.geometry.userData?.sharedAsset) mesh.geometry.dispose();
              if (Array.isArray(mesh.material)) {
                mesh.material.forEach((m) => {
                  if (m && !m.userData?.sharedAsset) m.dispose();
                });
              } else if (mesh.material && !mesh.material.userData?.sharedAsset) {
                mesh.material.dispose();
              }
            }
          });

          const finalUrl = dataUrl && dataUrl.length > 200 ? dataUrl : getRacerIllustrationSvg(def);
          thumbnailCache.set(racerId, finalUrl);
          resolve(finalUrl);
        }
      } catch (err) {
        console.warn(`Failed 3D snapshot for racer ${racerId}, falling back to SVG card:`, err);
        const fallback = getRacerIllustrationSvg(def);
        thumbnailCache.set(racerId, fallback);
        resolve(fallback);
      } finally {
        pendingGenerations.delete(racerId);
      }
    }
  }

  if (renderQueue.length > 0) {
    queueTimer = window.setTimeout(processNextThumbnail, 18);
  }
}

/**
 * Returns a high-definition 3D studio rendered snapshot data URL for the given racer archetype.
 * Renders asynchronously 1-at-a-time off the main burst so opening the modal stays instant.
 */
export async function getRacerThumbnail(racerId: RacerArchetypeId): Promise<string> {
  const cached = thumbnailCache.get(racerId);
  if (cached) return cached;

  const def = RACER_ARCHETYPE_MAP[racerId];
  if (!def) return '';

  if (pendingGenerations.has(racerId)) {
    return pendingGenerations.get(racerId)!;
  }

  const promise = new Promise<string>((resolve) => {
    renderQueue.push({ racerId, resolve });
    if (!queueTimer) {
      queueTimer = window.setTimeout(processNextThumbnail, 12);
    }
  });

  pendingGenerations.set(racerId, promise);
  return promise;
}
