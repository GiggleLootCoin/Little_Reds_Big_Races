import * as THREE from 'three';
import type { RaceThemeId } from '../types/race';

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/** Deterministic pseudo-random helper for crisp repeatable procedural textures */
function seeded(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/** Converts a grayscale height canvas into a crisp tangent-space normal map via Sobel filtering */
function buildNormalCanvasFromHeight(src: HTMLCanvasElement, strength = 2.6): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const sCtx = src.getContext('2d')!;
  const srcData = sCtx.getImageData(0, 0, w, h).data;

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const oCtx = out.getContext('2d')!;
  const outImg = oCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return srcData[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  oCtx.putImageData(outImg, 0, 0);
  return out;
}

export interface TactileTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

const tactileTexCache = new Map<string, TactileTextureSet>();

function markSharedTactile(set: TactileTextureSet): TactileTextureSet {
  set.map.userData.sharedAsset = true;
  set.normalMap.userData.sharedAsset = true;
  set.roughnessMap.userData.sharedAsset = true;
  return set;
}

export type ClothStyle = 'felt' | 'linen' | 'velvet' | 'gingham' | 'stripe' | 'chevron';

/**
 * Generates and caches a baked 512x512 stitched-cloth figurine texture set:
 * - Albedo map (sRGB): organic wool/felt fibers, woven crosshatch, subtle seam AO shading, and hand-stitched embroidery seams
 * - Normal map (Linear/NoColorSpace): Sobel-derived thread, fiber, and stitch-groove relief
 * - Roughness map (Linear/NoColorSpace): matte felt body with subtly lustrous embroidery stitch highlights
 */
export function createClothTexturePair(
  baseHex: string,
  accentHex: string,
  stitchHex: string,
  maxAnisotropy: number,
  style: ClothStyle = 'felt'
): TactileTextureSet {
  const key = `cloth:${baseHex}:${accentHex}:${stitchHex}:${style}`;
  const cached = tactileTexCache.get(key);
  if (cached) return cached;

  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;

  const heightC = document.createElement('canvas');
  heightC.width = size;
  heightC.height = size;
  const hCtx = heightC.getContext('2d')!;

  const roughC = document.createElement('canvas');
  roughC.width = size;
  roughC.height = size;
  const rCtx = roughC.getContext('2d')!;

  // Base cloth color & height
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = style === 'velvet' ? '#c8c8c8' : '#e4e4e4';
  rCtx.fillRect(0, 0, size, size);

  // Subtle baked pattern motif
  if (style === 'gingham') {
    ctx.fillStyle = accentHex;
    ctx.globalAlpha = 0.28;
    for (let i = 0; i < size; i += 64) {
      ctx.fillRect(i, 0, 32, size);
      ctx.fillRect(0, i, size, 32);
    }
    ctx.globalAlpha = 1;
  } else if (style === 'stripe') {
    ctx.fillStyle = accentHex;
    ctx.globalAlpha = 0.42;
    for (let x = 0; x < size; x += 64) {
      ctx.fillRect(x, 0, 26, size);
    }
    ctx.globalAlpha = 1;
  } else if (style === 'chevron') {
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 18;
    ctx.globalAlpha = 0.55;
    for (let y = -32; y < size + 64; y += 64) {
      ctx.beginPath();
      for (let x = 0; x <= size; x += 32) {
        const py = y + ((x / 32) % 2 === 0 ? -14 : 14);
        if (x === 0) ctx.moveTo(x, py);
        else ctx.lineTo(x, py);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Woven warp/weft crosshatch micro-relief
  for (let i = 0; i < size; i += 6) {
    const even = (i / 6) % 2 === 0;
    ctx.fillStyle = even ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(i, 0, 3, size);
    ctx.fillRect(0, i, size, 3);
    hCtx.fillStyle = even ? '#8d8d8d' : '#737373';
    hCtx.fillRect(i, 0, 3, size);
    hCtx.fillRect(0, i, size, 3);
  }

  // Tactile felt fiber flecks across albedo & height
  for (let i = 0; i < 1800; i++) {
    const fx = seeded(i * 3.7) * size;
    const fy = seeded(i * 7.1) * size;
    const ang = seeded(i * 11.3) * Math.PI;
    const len = 3 + seeded(i * 5.9) * 6;
    const dx = Math.cos(ang) * len;
    const dy = Math.sin(ang) * len;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(255,255,255,0.11)' : 'rgba(12,16,24,0.09)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + dx, fy + dy);
    ctx.stroke();

    hCtx.strokeStyle = i % 2 === 0 ? '#9c9c9c' : '#686868';
    hCtx.lineWidth = 1.2;
    hCtx.beginPath();
    hCtx.moveTo(fx, fy);
    hCtx.lineTo(fx + dx, fy + dy);
    hCtx.stroke();
  }

  // Baked seam ambient-occlusion bands along UV panel edges & central join
  const bakeSeamShadow = (cx: number, horizontal: boolean) => {
    const g = horizontal
      ? ctx.createLinearGradient(0, cx - 18, 0, cx + 18)
      : ctx.createLinearGradient(cx - 18, 0, cx + 18, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, 'rgba(10,12,20,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    if (horizontal) ctx.fillRect(0, cx - 18, size, 36);
    else ctx.fillRect(cx - 18, 0, 36, size);

    const hg = horizontal
      ? hCtx.createLinearGradient(0, cx - 12, 0, cx + 12)
      : hCtx.createLinearGradient(cx - 12, 0, cx + 12, 0);
    hg.addColorStop(0, 'rgba(128,128,128,0)');
    hg.addColorStop(0.5, 'rgba(42,42,42,0.85)');
    hg.addColorStop(1, 'rgba(128,128,128,0)');
    hCtx.fillStyle = hg;
    if (horizontal) hCtx.fillRect(0, cx - 12, size, 24);
    else hCtx.fillRect(cx - 12, 0, 24, size);
  };
  bakeSeamShadow(size * 0.5, false);
  bakeSeamShadow(size * 0.5, true);

  // Hand-stitched embroidery running seams (visible dashed thread + recessed needle dimples)
  const drawStitchLine = (x1: number, y1: number, x2: number, y2: number, dashes = 18) => {
    // Needle holes
    for (let s = 0; s <= dashes; s++) {
      const t = s / dashes;
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t;
      ctx.fillStyle = 'rgba(12, 14, 20, 0.32)';
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
      hCtx.fillStyle = '#303030';
      hCtx.beginPath();
      hCtx.arc(px, py, 2.4, 0, Math.PI * 2);
      hCtx.fill();
    }
    // Raised embroidery thread dashes
    ctx.strokeStyle = stitchHex;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.setLineDash([12, 11]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    hCtx.strokeStyle = '#efefef';
    hCtx.lineWidth = 3.8;
    hCtx.lineCap = 'round';
    hCtx.setLineDash([12, 11]);
    hCtx.beginPath();
    hCtx.moveTo(x1, y1);
    hCtx.lineTo(x2, y2);
    hCtx.stroke();

    rCtx.strokeStyle = '#9e9e9e';
    rCtx.lineWidth = 3.6;
    rCtx.lineCap = 'round';
    rCtx.setLineDash([12, 11]);
    rCtx.beginPath();
    rCtx.moveTo(x1, y1);
    rCtx.lineTo(x2, y2);
    rCtx.stroke();

    ctx.setLineDash([]);
    hCtx.setLineDash([]);
    rCtx.setLineDash([]);
  };

  drawStitchLine(size * 0.5 - 7, 10, size * 0.5 - 7, size - 10, 22);
  drawStitchLine(size * 0.5 + 7, 16, size * 0.5 + 7, size - 10, 22);
  drawStitchLine(10, size * 0.5 - 6, size - 10, size * 0.5 - 6, 22);
  drawStitchLine(14, 14, size - 14, 14, 22);
  drawStitchLine(14, size - 14, size - 14, size - 14, 22);

  const normalCanvas = buildNormalCanvasFromHeight(heightC, 3.0);
  const set: TactileTextureSet = {
    map: configureTexture(albedo, 1, 1, maxAnisotropy, true),
    normalMap: configureTexture(normalCanvas, 1, 1, maxAnisotropy, false),
    roughnessMap: configureTexture(roughC, 1, 1, maxAnisotropy, false),
  };
  tactileTexCache.set(key, markSharedTactile(set));
  return set;
}

/** Chunky braided wool knit texture + normal pair for winter scarves, hats, cuffs, & sweaters */
export function createKnitTexturePair(
  primaryHex: string,
  secondaryHex: string,
  maxAnisotropy: number
): TactileTextureSet {
  const key = `knit:${primaryHex}:${secondaryHex}`;
  const cached = tactileTexCache.get(key);
  if (cached) return cached;

  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;

  const heightC = document.createElement('canvas');
  heightC.width = size;
  heightC.height = size;
  const hCtx = heightC.getContext('2d')!;

  const roughC = document.createElement('canvas');
  roughC.width = size;
  roughC.height = size;
  const rCtx = roughC.getContext('2d')!;

  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#525252';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#eaeaea';
  rCtx.fillRect(0, 0, size, size);

  const rowH = 24;
  const colW = 32;
  for (let r = 0; r < size / rowH + 1; r++) {
    const isStripe = r % 5 === 2;
    const yarnCol = isStripe ? secondaryHex : primaryHex;
    const y = r * rowH;
    for (let c = 0; c < size / colW + 1; c++) {
      const x = c * colW;
      // Left & right V-stitch loops
      for (const side of [-1, 1]) {
        ctx.strokeStyle = yarnCol;
        ctx.lineWidth = 7.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x + colW * 0.5 + side * 7, y + 4);
        ctx.lineTo(x + colW * 0.5 + side * 1.5, y + rowH - 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        hCtx.strokeStyle = '#dadada';
        hCtx.lineWidth = 7.5;
        hCtx.lineCap = 'round';
        hCtx.beginPath();
        hCtx.moveTo(x + colW * 0.5 + side * 7, y + 4);
        hCtx.lineTo(x + colW * 0.5 + side * 1.5, y + rowH - 2);
        hCtx.stroke();
      }
    }
  }

  const normalCanvas = buildNormalCanvasFromHeight(heightC, 3.2);
  const set: TactileTextureSet = {
    map: configureTexture(albedo, 2, 1, maxAnisotropy, true),
    normalMap: configureTexture(normalCanvas, 2, 1, maxAnisotropy, false),
    roughnessMap: configureTexture(roughC, 2, 1, maxAnisotropy, false),
  };
  tactileTexCache.set(key, markSharedTactile(set));
  return set;
}

/** Layered scalloped felt plumage/scale texture + normal pair for ducks, Christmas turkeys, unicorns & trees */
export function createPlushFeatherTexturePair(
  baseHex: string,
  tipHex: string,
  stitchHex: string,
  maxAnisotropy: number
): TactileTextureSet {
  const key = `feather:${baseHex}:${tipHex}:${stitchHex}`;
  const cached = tactileTexCache.get(key);
  if (cached) return cached;

  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;

  const heightC = document.createElement('canvas');
  heightC.width = size;
  heightC.height = size;
  const hCtx = heightC.getContext('2d')!;

  const roughC = document.createElement('canvas');
  roughC.width = size;
  roughC.height = size;
  const rCtx = roughC.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#5c5c5c';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#dfdfdf';
  rCtx.fillRect(0, 0, size, size);

  const rStep = 44;
  const cStep = 56;
  for (let row = -1; row < size / rStep + 2; row++) {
    const off = (row % 2) * (cStep * 0.5);
    const cy = row * rStep;
    for (let col = -1; col < size / cStep + 2; col++) {
      const cx = col * cStep + off;
      const g = ctx.createRadialGradient(cx, cy - 8, 4, cx, cy, 34);
      g.addColorStop(0, baseHex);
      g.addColorStop(0.75, baseHex);
      g.addColorStop(1, tipHex);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, 32, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = stitchHex;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, 28, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);

      const hg = hCtx.createRadialGradient(cx, cy - 6, 3, cx, cy, 32);
      hg.addColorStop(0, '#dadada');
      hg.addColorStop(0.85, '#929292');
      hg.addColorStop(1, '#3c3c3c');
      hCtx.fillStyle = hg;
      hCtx.beginPath();
      hCtx.arc(cx, cy, 31, 0, Math.PI * 2);
      hCtx.fill();
    }
  }

  const normalCanvas = buildNormalCanvasFromHeight(heightC, 2.7);
  const set: TactileTextureSet = {
    map: configureTexture(albedo, 1, 1, maxAnisotropy, true),
    normalMap: configureTexture(normalCanvas, 1, 1, maxAnisotropy, false),
    roughnessMap: configureTexture(roughC, 1, 1, maxAnisotropy, false),
  };
  tactileTexCache.set(key, markSharedTactile(set));
  return set;
}

/** Southwest geometric woven zigzag saddle blanket + normal pair for donkeys */
export function createSouthwestBlanketTexturePair(
  primaryHex: string,
  secondaryHex: string,
  maxAnisotropy: number
): TactileTextureSet {
  const key = `sw:${primaryHex}:${secondaryHex}`;
  const cached = tactileTexCache.get(key);
  if (cached) return cached;

  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const heightC = document.createElement('canvas');
  heightC.width = size;
  heightC.height = size;
  const hCtx = heightC.getContext('2d')!;
  const roughC = document.createElement('canvas');
  roughC.width = size;
  roughC.height = size;
  const rCtx = roughC.getContext('2d')!;

  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#787878';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#eaeaea';
  rCtx.fillRect(0, 0, size, size);

  // Geometric bands + diamonds + zigzag weaves
  const cols = [secondaryHex, '#fff3db', '#e04f2a', '#26a69a'];
  for (let b = 0; b < 8; b++) {
    const y = b * 64;
    ctx.fillStyle = cols[b % cols.length];
    ctx.fillRect(0, y + 6, size, 16);
    ctx.strokeStyle = '#fff5e4';
    ctx.lineWidth = 7;
    ctx.beginPath();
    for (let x = 0; x <= size; x += 32) {
      const py = y + 40 + ((x / 32) % 2 === 0 ? -12 : 12);
      if (x === 0) ctx.moveTo(x, py);
      else ctx.lineTo(x, py);
    }
    ctx.stroke();

    hCtx.fillStyle = '#bbbbbb';
    hCtx.fillRect(0, y + 6, size, 16);
    hCtx.strokeStyle = '#ececec';
    hCtx.lineWidth = 7;
    hCtx.stroke();
  }

  for (let i = 0; i < size; i += 6) {
    ctx.fillStyle = (i / 6) % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
    ctx.fillRect(i, 0, 3, size);
    hCtx.fillStyle = (i / 6) % 2 === 0 ? '#929292' : '#646464';
    hCtx.fillRect(i, 0, 3, size);
  }

  const normalCanvas = buildNormalCanvasFromHeight(heightC, 2.8);
  const set: TactileTextureSet = {
    map: configureTexture(albedo, 1, 1, maxAnisotropy, true),
    normalMap: configureTexture(normalCanvas, 1, 1, maxAnisotropy, false),
    roughnessMap: configureTexture(roughC, 1, 1, maxAnisotropy, false),
  };
  tactileTexCache.set(key, markSharedTactile(set));
  return set;
}

/**
 * Soft glowing particle sprite texture so snow, sugar dust, sparks, steam, and
 * trail bursts render as lush bokeh/flakes instead of hard squares.
 */
export function createParticleSpriteTexture(
  kind: 'soft' | 'sparkle' | 'flake'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 64, 64);

  if (kind === 'soft') {
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.38, 'rgba(255,255,255,0.72)');
    g.addColorStop(0.75, 'rgba(255,255,255,0.18)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  } else if (kind === 'sparkle') {
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 26);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,250,220,0.85)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(32, 2);
    ctx.lineTo(36, 28);
    ctx.lineTo(62, 32);
    ctx.lineTo(36, 36);
    ctx.lineTo(32, 62);
    ctx.lineTo(28, 36);
    ctx.lineTo(2, 32);
    ctx.lineTo(28, 28);
    ctx.closePath();
    ctx.fill();
  } else {
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 28);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.5, 'rgba(235,246,255,0.55)');
    g.addColorStop(1, 'rgba(235,246,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);

    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const x2 = 32 + Math.cos(a) * 20;
      const y2 = 32 + Math.sin(a) * 20;
      ctx.beginPath();
      ctx.moveTo(32, 32);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      const mx = 32 + Math.cos(a) * 12;
      const my = 32 + Math.sin(a) * 12;
      for (const d of [-0.6, 0.6]) {
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(mx + Math.cos(a + d) * 6, my + Math.sin(a + d) * 6);
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 19 completely distinct, high-resolution procedural track surfaces so no two
 * racing events share the same track look or border trim.
 */
export function createTrackTexture(
  theme: RaceThemeId,
  laneCount: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  const w = 1024;
  const h = 512;
  const lines = Math.min(Math.max(laneCount, 2), 30);
  const laneStep = h / lines;

  if (theme === 'polarbear') {
    // Wind-carved arctic fjord glacier track with glowing aurora ice & crisp frost drifts
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#9ce8ff');
    grad.addColorStop(0.24, '#3ab7ec');
    grad.addColorStop(0.5, '#72d8fa');
    grad.addColorStop(0.76, '#3ab7ec');
    grad.addColorStop(1, '#9ce8ff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const auroraWash = ctx.createLinearGradient(0, 0, w, h);
    auroraWash.addColorStop(0, 'rgba(38, 240, 198, 0.22)');
    auroraWash.addColorStop(0.5, 'rgba(120, 210, 255, 0.14)');
    auroraWash.addColorStop(1, 'rgba(38, 240, 198, 0.22)');
    ctx.fillStyle = auroraWash;
    ctx.fillRect(0, 0, w, h);

    // Sweeping organic snow-drift ribbons & subsurface ice depth cracks
    for (let i = 0; i < 85; i++) {
      const sx = seeded(i * 7) * w;
      const sy = seeded(i * 13) * h;
      const r = 32 + seeded(i * 3) * 76;
      const rg = ctx.createRadialGradient(sx, sy, 2, sx, sy, r);
      rg.addColorStop(0, i % 2 === 0 ? 'rgba(248, 253, 255, 0.45)' : 'rgba(8, 86, 145, 0.22)');
      rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.ellipse(sx, sy, r, r * 0.24, (seeded(i * 11) - 0.5) * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 55; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(230,252,255,0.52)' : 'rgba(10,66,118,0.28)';
      ctx.lineWidth = 1.5;
      const sx = seeded(i * 17) * w;
      const sy = seeded(i * 19) * h;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + 48, sy + (seeded(i * 23) - 0.5) * 28, sx + 96, sy + (seeded(i * 29) - 0.5) * 36);
      ctx.stroke();
    }
    ctx.fillStyle = '#e8fbff';
    ctx.fillRect(0, 0, w, 12);
    ctx.fillRect(0, h - 12, w, 12);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 12, w, 4);
    ctx.fillRect(0, h - 16, w, 4);
  } else if (theme === 'penguin') {
    // Deep sapphire glacial ice sheet with layered frost fractures & crystal lane guides
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#5ad2ff');
    grad.addColorStop(0.2, '#1d93df');
    grad.addColorStop(0.5, '#3cbef5');
    grad.addColorStop(0.8, '#1d93df');
    grad.addColorStop(1, '#5ad2ff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subsurface ice shear fractures
    for (let i = 0; i < 65; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(220,250,255,0.45)' : 'rgba(12,72,138,0.28)';
      ctx.lineWidth = 1.4 + seeded(i * 5) * 1.8;
      const sx = seeded(i * 7) * w;
      const sy = seeded(i * 13) * h;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 34 + seeded(i * 3) * 76, sy + (seeded(i * 11) - 0.5) * 34);
      ctx.lineTo(sx + 72 + seeded(i * 17) * 90, sy + (seeded(i * 19) - 0.5) * 48);
      ctx.stroke();
    }
    // Skate & belly-slide scrape streaks
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.34)' : 'rgba(168,242,255,0.24)';
      ctx.fillRect(seeded(i * 3) * w, seeded(i * 9) * h, 18 + seeded(i * 5) * 60, 1.5);
    }
    // Frosted glacial border trim
    for (let x = 0; x < w; x += 64) {
      ctx.fillStyle = (x / 64) % 2 === 0 ? '#dff7ff' : '#0f5e9c';
      ctx.fillRect(x, 0, 64, 14);
      ctx.fillRect(x, h - 14, 64, 14);
    }
  } else if (theme === 'snowman') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#eef6fd');
    grad.addColorStop(0.5, '#d1e4f6');
    grad.addColorStop(1, '#eef6fd');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Fine sculpted alpine corduroy groomer ridges
    for (let y = 4; y < h; y += 8) {
      ctx.fillStyle = 'rgba(255,255,255,0.52)';
      ctx.fillRect(0, y, w, 2.2);
      ctx.fillStyle = 'rgba(118,160,204,0.16)';
      ctx.fillRect(0, y + 3, w, 2);
    }
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.88)' : 'rgba(110,155,198,0.15)';
      ctx.beginPath();
      ctx.arc(seeded(i * 3) * w, seeded(i * 5) * h, 0.8 + seeded(i * 7) * 2.0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let x = 0; x < w; x += 64) {
      ctx.fillStyle = (x / 64) % 2 === 0 ? '#1f5b99' : '#f8fcff';
      ctx.fillRect(x, 0, 64, 14);
      ctx.fillRect(x, h - 14, 64, 14);
    }
  } else if (theme === 'sleigh') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#efe6f5');
    grad.addColorStop(0.5, '#cddcf2');
    grad.addColorStop(1, '#efe6f5');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,236,210,0.4)' : 'rgba(100,124,172,0.18)';
      ctx.fillRect(seeded(i * 2) * w, seeded(i * 7) * h, 28 + seeded(i * 11) * 140, 2);
    }
    for (let i = 0; i < lines; i++) {
      const y = (i + 0.5) * laneStep;
      const gap = Math.min(7, laneStep * 0.2);
      ctx.strokeStyle = 'rgba(58, 92, 144, 0.52)';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(0, y - gap);
      ctx.lineTo(w, y - gap);
      ctx.moveTo(0, y + gap);
      ctx.lineTo(w, y + gap);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 224, 165, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, y - gap + 2);
      ctx.lineTo(w, y - gap + 2);
      ctx.moveTo(0, y + gap + 2);
      ctx.lineTo(w, y + gap + 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#a81c29';
    ctx.fillRect(0, 0, w, 12);
    ctx.fillRect(0, h - 12, w, 12);
    ctx.fillStyle = '#f5ce66';
    ctx.fillRect(0, 12, w, 4);
    ctx.fillRect(0, h - 16, w, 4);
  } else if (theme === 'gingerbread') {
    ctx.fillStyle = '#5c2c12';
    ctx.fillRect(0, 0, w, h);
    const tileW = 64;
    const tileH = 32;
    for (let row = 0; row < h / tileH; row++) {
      const offset = (row % 2) * (tileW / 2);
      for (let col = -1; col < w / tileW + 1; col++) {
        const tx = col * tileW + offset;
        const ty = row * tileH;
        const shade = (row * 7 + col * 13 + 30) % 4;
        ctx.fillStyle = shade === 0 ? '#a85f2e' : shade === 1 ? '#934e23' : shade === 2 ? '#ba6f3a' : '#9f5729';
        ctx.beginPath();
        ctx.roundRect(tx + 2, ty + 2, tileW - 4, tileH - 4, 6);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 245, 224, 0.42)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,220,170,0.14)';
        ctx.fillRect(tx + 6, ty + 5, tileW - 14, 5);
      }
    }
    const sprinkleColors = ['#fff9f0', '#e83e4c', '#2bb072', '#f7ca56', '#f284b6'];
    for (let i = 0; i < 620; i++) {
      ctx.save();
      ctx.translate(seeded(i * 5) * w, seeded(i * 9) * h);
      ctx.rotate(seeded(i * 13) * Math.PI);
      ctx.fillStyle = sprinkleColors[i % sprinkleColors.length];
      ctx.globalAlpha = 0.72;
      ctx.fillRect(-4, -1.4, 8, 2.8);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff9f0';
    for (let x = 0; x <= w; x += 32) {
      ctx.beginPath();
      ctx.arc(x, 0, 17, 0, Math.PI);
      ctx.arc(x, h, 17, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    const studs = ['#e03545', '#27a86c', '#f5c036'];
    for (let x = 16; x < w; x += 64) {
      ctx.fillStyle = studs[(x / 64) % studs.length];
      ctx.beginPath();
      ctx.arc(x, 6, 4.5, 0, Math.PI * 2);
      ctx.arc(x, h - 6, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'santa') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#5a101b');
    grad.addColorStop(0.5, '#a81e2f');
    grad.addColorStop(1, '#5a101b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,215,150,0.09)' : 'rgba(20,2,6,0.16)';
      ctx.fillRect(seeded(i * 3) * w, seeded(i * 7) * h, 4, 4);
    }
    ctx.fillStyle = '#f5cb66';
    ctx.fillRect(0, 0, w, 14);
    ctx.fillRect(0, h - 14, w, 14);
    ctx.fillStyle = '#8b1522';
    for (let x = 0; x < w; x += 24) {
      ctx.fillRect(x + 4, 4, 12, 6);
      ctx.fillRect(x + 4, h - 10, 12, 6);
    }
    ctx.fillStyle = 'rgba(255, 224, 130, 0.4)';
    for (let x = 64; x < w; x += 128) {
      for (let i = 0; i < lines; i++) {
        const cy = (i + 0.5) * laneStep;
        ctx.beginPath();
        ctx.moveTo(x, cy - 9);
        ctx.lineTo(x + 3, cy - 3);
        ctx.lineTo(x + 9, cy);
        ctx.lineTo(x + 3, cy + 3);
        ctx.lineTo(x, cy + 9);
        ctx.lineTo(x - 3, cy + 3);
        ctx.lineTo(x - 9, cy);
        ctx.lineTo(x - 3, cy - 3);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else if (theme === 'nutcracker') {
    // Plush royal crimson velvet palace runner with gilded damask embroidery & gold tassel borders
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#5a0918');
    grad.addColorStop(0.18, '#8d1026');
    grad.addColorStop(0.5, '#b81533');
    grad.addColorStop(0.82, '#8d1026');
    grad.addColorStop(1, '#5a0918');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle velvet nap grain
    for (let i = 0; i < 2000; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,216,158,0.06)' : 'rgba(22,2,8,0.14)';
      ctx.fillRect(seeded(i * 3) * w, seeded(i * 7) * h, 4, 4);
    }

    // Ornate golden damask medallions down the runner
    ctx.strokeStyle = 'rgba(255, 214, 108, 0.42)';
    ctx.lineWidth = 2.6;
    for (let x = 64; x < w; x += 128) {
      for (const cy of [h * 0.28, h * 0.5, h * 0.72]) {
        ctx.beginPath();
        ctx.moveTo(x, cy - 20);
        ctx.lineTo(x + 18, cy);
        ctx.lineTo(x, cy + 20);
        ctx.lineTo(x - 18, cy);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, cy, 5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 224, 138, 0.36)';
        ctx.fill();
      }
    }

    // Braided gold palace border trim
    ctx.fillStyle = '#f5cb5c';
    ctx.fillRect(0, 0, w, 16);
    ctx.fillRect(0, h - 16, w, 16);
    ctx.fillStyle = '#8e1026';
    for (let x = 0; x < w; x += 28) {
      ctx.fillRect(x + 6, 5, 14, 6);
      ctx.fillRect(x + 6, h - 11, 14, 6);
    }
    ctx.fillStyle = '#fff3c4';
    ctx.fillRect(0, 16, w, 3);
    ctx.fillRect(0, h - 19, w, 3);
  } else if (theme === 'caroler') {
    ctx.fillStyle = '#2c303c';
    ctx.fillRect(0, 0, w, h);
    const cw = 40;
    const ch = 26;
    for (let r = 0; r < h / ch; r++) {
      const off = (r % 2) * (cw / 2);
      for (let c = -1; c < w / cw + 1; c++) {
        const shade = 52 + Math.floor(seeded(r * 31 + c * 17) * 42);
        ctx.fillStyle = `rgb(${shade + 6}, ${shade + 5}, ${shade + 14})`;
        ctx.beginPath();
        ctx.roundRect(c * cw + off + 2, r * ch + 2, cw - 4, ch - 4, 6);
        ctx.fill();
        ctx.strokeStyle = 'rgba(220,235,255,0.1)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    const topFrost = ctx.createLinearGradient(0, 0, 0, 58);
    topFrost.addColorStop(0, 'rgba(235,244,255,0.52)');
    topFrost.addColorStop(1, 'rgba(235,244,255,0)');
    ctx.fillStyle = topFrost;
    ctx.fillRect(0, 0, w, 58);
    const botFrost = ctx.createLinearGradient(0, h, 0, h - 58);
    botFrost.addColorStop(0, 'rgba(235,244,255,0.52)');
    botFrost.addColorStop(1, 'rgba(235,244,255,0)');
    ctx.fillStyle = botFrost;
    ctx.fillRect(0, h - 58, w, 58);
    for (let x = 128; x < w; x += 256) {
      for (const py of [h * 0.14, h * 0.86]) {
        const g = ctx.createRadialGradient(x, py, 4, x, py, 96);
        g.addColorStop(0, 'rgba(255, 208, 118, 0.34)');
        g.addColorStop(1, 'rgba(255, 208, 118, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - 100, py - 100, 200, 200);
      }
    }
  } else if (theme === 'market') {
    ctx.fillStyle = '#4e352b';
    ctx.fillRect(0, 0, w, h);
    const bw = 48;
    const bh = 22;
    for (let r = 0; r < h / bh; r++) {
      const off = (r % 2) * (bw / 2);
      for (let c = -1; c < w / bw + 1; c++) {
        const pick = Math.floor(seeded(r * 19 + c * 29) * 3);
        ctx.fillStyle = pick === 0 ? '#925842' : pick === 1 ? '#7d4d3e' : '#a4704f';
        ctx.beginPath();
        ctx.roundRect(c * bw + off + 2, r * bh + 2, bw - 4, bh - 4, 3);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#2d1c16';
    ctx.fillRect(0, 0, w, 16);
    ctx.fillRect(0, h - 16, w, 16);
    for (let x = 18; x < w; x += 36) {
      ctx.fillStyle = x % 72 === 18 ? '#ffd978' : '#e03e4d';
      ctx.beginPath();
      ctx.arc(x, 8, 5, 0, Math.PI * 2);
      ctx.arc(x, h - 8, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'turkey') {
    // Festive Christmas snowy cobblestone village lane matching Christmas Turkeys artwork
    ctx.fillStyle = '#333b4a';
    ctx.fillRect(0, 0, w, h);
    const cw = 42;
    const ch = 26;
    for (let r = 0; r < h / ch; r++) {
      const off = (r % 2) * (cw / 2);
      for (let c = -1; c < w / cw + 1; c++) {
        const shade = 70 + Math.floor(seeded(r * 29 + c * 17) * 48);
        ctx.fillStyle = `rgb(${shade + 14}, ${shade + 8}, ${shade + 10})`;
        ctx.beginPath();
        ctx.roundRect(c * cw + off + 2, r * ch + 2, cw - 4, ch - 4, 7);
        ctx.fill();
        ctx.fillStyle = 'rgba(232,244,255,0.22)';
        ctx.fillRect(c * cw + off + 5, r * ch + 3, cw - 10, 4);
      }
    }
    // Snow drifts along both curbs & warm lantern golden pools
    for (const [edgeY, dir] of [[0, 1], [h, -1]] as const) {
      const snowG = ctx.createLinearGradient(0, edgeY, 0, edgeY + dir * 72);
      snowG.addColorStop(0, 'rgba(244,250,255,0.88)');
      snowG.addColorStop(1, 'rgba(244,250,255,0)');
      ctx.fillStyle = snowG;
      ctx.fillRect(0, dir > 0 ? 0 : h - 72, w, 72);
    }
    for (let x = 110; x < w; x += 220) {
      for (const py of [h * 0.14, h * 0.86]) {
        const g = ctx.createRadialGradient(x, py, 6, x, py, 94);
        g.addColorStop(0, 'rgba(255, 212, 120, 0.36)');
        g.addColorStop(1, 'rgba(255, 212, 120, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - 96, py - 96, 192, 192);
      }
    }
    ctx.fillStyle = '#a81c28';
    ctx.fillRect(0, 0, w, 10);
    ctx.fillRect(0, h - 10, w, 10);
    ctx.fillStyle = '#f5cb66';
    ctx.fillRect(0, 10, w, 3);
    ctx.fillRect(0, h - 13, w, 3);
  } else if (theme === 'gifts') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#271538');
    grad.addColorStop(0.5, '#462b61');
    grad.addColorStop(1, '#271538');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(248, 212, 108, 0.44)';
    ctx.lineWidth = 6;
    for (let x = -64; x < w + 64; x += 96) {
      for (let i = 0; i < lines; i++) {
        const cy = (i + 0.5) * laneStep;
        const arm = Math.min(laneStep * 0.33, 17);
        ctx.beginPath();
        ctx.moveTo(x - arm, cy - arm);
        ctx.lineTo(x, cy);
        ctx.lineTo(x - arm, cy + arm);
        ctx.stroke();
      }
    }
    for (let x = 0; x < w; x += 40) {
      ctx.fillStyle = (x / 40) % 2 === 0 ? '#e03545' : '#f7cf60';
      ctx.fillRect(x, 0, 40, 14);
      ctx.fillRect(x, h - 14, 40, 14);
    }
  } else if (theme === 'candy') {
    ctx.fillStyle = '#fff5f8';
    ctx.fillRect(0, 0, w, h);
    for (let x = -h; x < w + h; x += 96) {
      ctx.fillStyle = x % 192 === 0 ? 'rgba(218, 42, 64, 0.24)' : 'rgba(64, 200, 152, 0.18)';
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 36, 0);
      ctx.lineTo(x + 36 + h * 0.35, h);
      ctx.lineTo(x + h * 0.35, h);
      ctx.closePath();
      ctx.fill();
    }
    for (let x = 0; x < w; x += 48) {
      ctx.fillStyle = (x / 48) % 2 === 0 ? '#d21e32' : '#ffffff';
      ctx.fillRect(x, 0, 48, 16);
      ctx.fillRect(x, h - 16, 48, 16);
    }
  } else if (theme === 'train') {
    ctx.fillStyle = '#564e47';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3800; i++) {
      const s = 48 + Math.floor(seeded(i * 3) * 96);
      ctx.fillStyle = `rgb(${s + 6}, ${s}, ${s - 6})`;
      ctx.fillRect(seeded(i * 7) * w, seeded(i * 11) * h, 3, 3);
    }
    for (let i = 0; i < lines; i++) {
      const cy = (i + 0.5) * laneStep;
      const railGap = Math.max(4, Math.min(10, laneStep * 0.24));
      ctx.fillStyle = '#472a18';
      for (let x = 0; x < w; x += 26) {
        ctx.fillRect(x, cy - railGap * 1.45, 9, railGap * 2.9);
      }
      ctx.fillStyle = '#e5edf5';
      ctx.fillRect(0, cy - railGap, w, 3.8);
      ctx.fillRect(0, cy + railGap - 3.8, w, 3.8);
      ctx.fillStyle = '#707985';
      ctx.fillRect(0, cy - railGap + 3.8, w, 1.6);
      ctx.fillRect(0, cy + railGap - 5.4, w, 1.6);
    }
  } else if (theme === 'tree') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#18402d');
    grad.addColorStop(0.5, '#2b6447');
    grad.addColorStop(1, '#18402d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2000; i++) {
      ctx.fillStyle = i % 6 === 0 ? 'rgba(255,224,118,0.4)' : i % 3 === 0 ? 'rgba(232,248,242,0.22)' : 'rgba(14,36,24,0.32)';
      ctx.fillRect(seeded(i * 3) * w, seeded(i * 9) * h, 7, 2);
    }
    ctx.fillStyle = '#f2c85c';
    ctx.fillRect(0, 0, w, 10);
    ctx.fillRect(0, h - 10, w, 10);
  } else if (theme === 'cake') {
    // Elegant patisserie marble & sugar glaze tile floor (replaces garish checkerboard blocks!)
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#fff2f7');
    grad.addColorStop(0.5, '#ffe5f0');
    grad.addColorStop(1, '#fff2f7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle hexagonal/diamond French patisserie floor tiles
    const tile = 64;
    for (let y = 0; y < h; y += tile) {
      for (let x = 0; x < w; x += tile) {
        const alt = ((x / tile) + (y / tile)) % 2 === 0;
        ctx.fillStyle = alt ? 'rgba(255, 255, 255, 0.72)' : 'rgba(255, 206, 226, 0.45)';
        ctx.beginPath();
        ctx.roundRect(x + 2, y + 2, tile - 4, tile - 4, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(222, 138, 174, 0.28)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    // Delicate gold-leaf border ribbons & pastel nonpareils
    const nonpareils = ['#ff4f8b', '#4ecdc4', '#ffd166', '#9b5de5'];
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = nonpareils[i % nonpareils.length];
      ctx.globalAlpha = 0.62;
      ctx.beginPath();
      ctx.arc(seeded(i * 5) * w, seeded(i * 7) * h, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#d9387a';
    ctx.fillRect(0, 0, w, 12);
    ctx.fillRect(0, h - 12, w, 12);
    ctx.fillStyle = '#f5cb66';
    ctx.fillRect(0, 12, w, 4);
    ctx.fillRect(0, h - 16, w, 4);
  } else if (theme === 'reindeer') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0a649e');
    grad.addColorStop(0.5, '#25aee8');
    grad.addColorStop(1, '#0a649e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    const au = ctx.createLinearGradient(0, 0, w, h);
    au.addColorStop(0, 'rgba(72, 255, 206, 0.26)');
    au.addColorStop(0.5, 'rgba(138, 86, 240, 0.24)');
    au.addColorStop(1, 'rgba(72, 255, 206, 0.26)');
    ctx.fillStyle = au;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 240; i++) {
      const sx = seeded(i * 3) * w;
      const sy = seeded(i * 7) * h;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 25 + seeded(i * 5) * 90, sy + (seeded(i * 11) - 0.5) * 20);
      ctx.stroke();
    }
  } else if (theme === 'elf') {
    ctx.fillStyle = '#733818';
    ctx.fillRect(0, 0, w, h);
    const plankH = 32;
    for (let y = 0; y < h; y += plankH) {
      ctx.fillStyle = (y / plankH) % 2 === 0 ? 'rgba(255,220,170,0.12)' : 'rgba(20,10,5,0.18)';
      ctx.fillRect(0, y, w, plankH);
      ctx.fillStyle = 'rgba(35,18,10,0.52)';
      ctx.fillRect(0, y, w, 2);
      ctx.fillStyle = 'rgba(255,215,175,0.06)';
      ctx.fillRect(0, y + 10, w, 3);
    }
    ctx.fillStyle = '#ffd230';
    for (let x = 32; x < w; x += 128) {
      for (let y = 16; y < h; y += plankH) {
        ctx.beginPath();
        ctx.arc(x, y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#0e8f48';
    ctx.fillRect(0, 0, w, 14);
    ctx.fillRect(0, h - 14, w, 14);
  } else if (theme === 'donkey') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#ae4b19');
    grad.addColorStop(0.5, '#e28d3e');
    grad.addColorStop(1, '#ae4b19');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3000; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,228,160,0.34)' : 'rgba(110,42,10,0.28)';
      ctx.beginPath();
      ctx.arc(seeded(i * 3) * w, seeded(i * 11) * h, 0.8 + seeded(i * 5) * 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8b2509';
    ctx.fillRect(0, 0, w, 14);
    ctx.fillRect(0, h - 14, w, 14);
  } else if (theme === 'unicorn') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#ff64aa');
    grad.addColorStop(0.2, '#ffd45b');
    grad.addColorStop(0.4, '#6cf5c2');
    grad.addColorStop(0.62, '#62ccf7');
    grad.addColorStop(0.84, '#b285f0');
    grad.addColorStop(1, '#ff64aa');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.36)';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 820; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,244,140,0.9)' : 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(seeded(i * 5) * w, seeded(i * 7) * h, 1.0 + seeded(i * 3) * 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f5cb66';
    ctx.fillRect(0, 0, w, 12);
    ctx.fillRect(0, h - 12, w, 12);
  } else if (theme === 'duck') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#005e9c');
    grad.addColorStop(0.5, '#0eb4df');
    grad.addColorStop(1, '#005e9c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const x = seeded(i * 3) * w;
      const y = seeded(i * 7) * h;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(220,252,255,0.65)' : 'rgba(0,68,118,0.34)';
      ctx.lineWidth = 1.6 + seeded(i * 11) * 2.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 28, y + (seeded(i * 5) - 0.5) * 18, x + 64, y);
      ctx.stroke();
    }
  } else {
    // High-grip motorsport asphalt with painted apex FIA red/white curbs & rubberized racing grooves
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#2a2f3a');
    grad.addColorStop(0.5, '#171a22');
    grad.addColorStop(1, '#2a2f3a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 6200; i++) {
      const shade = 18 + Math.floor(seeded(i * 3) * 50);
      ctx.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade + 8}, 0.46)`;
      ctx.fillRect(seeded(i * 7) * w, seeded(i * 11) * h, 2, 2);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let i = 0; i < lines; i++) {
      const cy = (i + 0.5) * laneStep;
      ctx.fillRect(0, cy - laneStep * 0.25, w, laneStep * 0.5);
    }
    for (let x = 0; x < w; x += 48) {
      ctx.fillStyle = (x / 48) % 2 === 0 ? '#d4202c' : '#f8f6f2';
      ctx.fillRect(x, 0, 48, 16);
      ctx.fillRect(x, h - 16, 48, 16);
    }
  }

  if (theme !== 'train') {
    ctx.lineWidth = lines > 18 ? 1.6 : 2.8;
    ctx.setLineDash(theme === 'duck' ? [28, 22] : [36, 26]);
    ctx.strokeStyle =
      theme === 'snowman' || theme === 'sleigh' || theme === 'reindeer' ? 'rgba(34, 78, 126, 0.36)'
      : theme === 'gingerbread' || theme === 'elf' || theme === 'santa' || theme === 'gifts' || theme === 'market' || theme === 'nutcracker' ? 'rgba(255, 240, 200, 0.72)'
      : theme === 'candy' || theme === 'cake' ? 'rgba(182, 42, 66, 0.46)'
      : theme === 'unicorn' ? 'rgba(145, 78, 165, 0.45)'
      : 'rgba(255, 255, 255, 0.58)';

    for (let i = 1; i < lines; i++) {
      const y = i * laneStep;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  return configureTexture(canvas, 8, 1, maxAnisotropy, true);
}

/**
 * Linear (NoColorSpace) height/bump map aligned with each track texture so light
 * rakes across cobble mortar, ski corduroy, rails, planks, ice cracks, and ripples.
 */
export function createTrackBumpTexture(
  theme: RaceThemeId,
  laneCount: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  const w = 512;
  const h = 256;
  const lines = Math.min(Math.max(laneCount, 2), 30);
  const laneStep = h / lines;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, w, h);

  if (theme === 'gingerbread') {
    ctx.fillStyle = '#202020';
    ctx.fillRect(0, 0, w, h);
    const tileW = 32;
    const tileH = 16;
    for (let row = 0; row < h / tileH; row++) {
      const off = (row % 2) * (tileW / 2);
      for (let col = -1; col < w / tileW + 1; col++) {
        ctx.fillStyle = `rgb(${180 + Math.floor(seeded(row * 17 + col * 11) * 55)}, ${180}, ${180})`;
        ctx.beginPath();
        ctx.roundRect(col * tileW + off + 1.5, row * tileH + 1.5, tileW - 3, tileH - 3, 3);
        ctx.fill();
      }
    }
  } else if (theme === 'caroler' || theme === 'market' || theme === 'turkey') {
    ctx.fillStyle = '#262626';
    ctx.fillRect(0, 0, w, h);
    const cw = theme === 'caroler' ? 20 : theme === 'turkey' ? 21 : 24;
    const ch = theme === 'caroler' ? 13 : theme === 'turkey' ? 13 : 11;
    for (let r = 0; r < h / ch; r++) {
      const off = (r % 2) * (cw / 2);
      for (let c = -1; c < w / cw + 1; c++) {
        const s = 155 + Math.floor(seeded(r * 23 + c * 13) * 85);
        ctx.fillStyle = `rgb(${s},${s},${s})`;
        ctx.beginPath();
        ctx.roundRect(c * cw + off + 1, r * ch + 1, cw - 2, ch - 2, 2.5);
        ctx.fill();
      }
    }
  } else if (theme === 'cake') {
    ctx.fillStyle = '#505050';
    ctx.fillRect(0, 0, w, h);
    const tile = 32;
    for (let y = 0; y < h; y += tile) {
      for (let x = 0; x < w; x += tile) {
        ctx.fillStyle = '#d4d4d4';
        ctx.beginPath();
        ctx.roundRect(x + 1, y + 1, tile - 2, tile - 2, 4);
        ctx.fill();
      }
    }
  } else if (theme === 'snowman' || theme === 'sleigh') {
    for (let y = 0; y < h; y += 4) {
      ctx.fillStyle = (y / 4) % 2 === 0 ? '#a8a8a8' : '#646464';
      ctx.fillRect(0, y, w, 2);
    }
    if (theme === 'sleigh') {
      for (let i = 0; i < lines; i++) {
        const y = (i + 0.5) * laneStep;
        const gap = Math.min(3.5, laneStep * 0.2);
        ctx.fillStyle = '#202020';
        ctx.fillRect(0, y - gap - 1, w, 2.2);
        ctx.fillRect(0, y + gap - 1, w, 2.2);
      }
    }
  } else if (theme === 'train') {
    for (let i = 0; i < 1600; i++) {
      const v = 50 + Math.floor(seeded(i * 5) * 120);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(seeded(i * 3) * w, seeded(i * 7) * h, 2, 2);
    }
    for (let i = 0; i < lines; i++) {
      const cy = (i + 0.5) * laneStep;
      const railGap = Math.max(2, Math.min(5, laneStep * 0.24));
      ctx.fillStyle = '#c8c8c8';
      for (let x = 0; x < w; x += 13) {
        ctx.fillRect(x, cy - railGap * 1.45, 4.5, railGap * 2.9);
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, cy - railGap, w, 2);
      ctx.fillRect(0, cy + railGap - 2, w, 2);
    }
  } else if (theme === 'elf') {
    for (let y = 0; y < h; y += 16) {
      ctx.fillStyle = '#9a9a9a';
      ctx.fillRect(0, y + 1, w, 14);
      ctx.fillStyle = '#222222';
      ctx.fillRect(0, y, w, 1.5);
    }
    ctx.fillStyle = '#ffffff';
    for (let x = 16; x < w; x += 64) {
      for (let y = 8; y < h; y += 16) {
        ctx.beginPath();
        ctx.arc(x, y, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (theme === 'duck') {
    ctx.fillStyle = '#505050';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 200; i++) {
      const x = seeded(i * 3) * w;
      const y = seeded(i * 7) * h;
      ctx.strokeStyle = '#d8d8d8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 14, y + (seeded(i * 5) - 0.5) * 10, x + 32, y);
      ctx.stroke();
    }
  } else if (theme === 'reindeer' || theme === 'penguin' || theme === 'polarbear') {
    ctx.fillStyle = '#b4b4b4';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#282828';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 120; i++) {
      const sx = seeded(i * 3) * w;
      const sy = seeded(i * 7) * h;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 16 + seeded(i * 5) * 45, sy + (seeded(i * 11) - 0.5) * 12);
      ctx.stroke();
    }
  } else {
    for (let i = 0; i < 2800; i++) {
      const v = 70 + Math.floor(seeded(i * 3) * 120);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(seeded(i * 7) * w, seeded(i * 11) * h, 2, 2);
    }
  }

  return configureTexture(canvas, 8, 1, maxAnisotropy, false);
}

/**
 * Tangent-space RGB normal map generated directly from each course's relief heightfield
 * so directional sunlight carves deep mortar, frost ridges, steel rails, and ripples.
 */
export function createTrackNormalTexture(
  theme: RaceThemeId,
  laneCount: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  const w = 512;
  const h = 256;
  const lines = Math.min(Math.max(laneCount, 2), 30);
  const laneStep = h / lines;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, w, h);

  if (theme === 'gingerbread') {
    ctx.fillStyle = '#181818';
    ctx.fillRect(0, 0, w, h);
    const tileW = 32;
    const tileH = 16;
    for (let row = 0; row < h / tileH; row++) {
      const off = (row % 2) * (tileW / 2);
      for (let col = -1; col < w / tileW + 1; col++) {
        const s = 175 + Math.floor(seeded(row * 17 + col * 11) * 65);
        ctx.fillStyle = `rgb(${s},${s},${s})`;
        ctx.beginPath();
        ctx.roundRect(col * tileW + off + 1.5, row * tileH + 1.5, tileW - 3, tileH - 3, 3);
        ctx.fill();
      }
    }
  } else if (theme === 'caroler' || theme === 'market' || theme === 'turkey') {
    ctx.fillStyle = '#1c1c1c';
    ctx.fillRect(0, 0, w, h);
    const cw = theme === 'caroler' ? 20 : theme === 'turkey' ? 21 : 24;
    const ch = theme === 'caroler' ? 13 : theme === 'turkey' ? 13 : 11;
    for (let r = 0; r < h / ch; r++) {
      const off = (r % 2) * (cw / 2);
      for (let c = -1; c < w / cw + 1; c++) {
        const s = 148 + Math.floor(seeded(r * 23 + c * 13) * 95);
        ctx.fillStyle = `rgb(${s},${s},${s})`;
        ctx.beginPath();
        ctx.roundRect(c * cw + off + 1, r * ch + 1, cw - 2, ch - 2, 2.5);
        ctx.fill();
      }
    }
  } else if (theme === 'cake') {
    ctx.fillStyle = '#484848';
    ctx.fillRect(0, 0, w, h);
    const tile = 32;
    for (let y = 0; y < h; y += tile) {
      for (let x = 0; x < w; x += tile) {
        ctx.fillStyle = '#dcdcdc';
        ctx.beginPath();
        ctx.roundRect(x + 1, y + 1, tile - 2, tile - 2, 4);
        ctx.fill();
      }
    }
  } else if (theme === 'snowman' || theme === 'sleigh') {
    for (let y = 0; y < h; y += 4) {
      ctx.fillStyle = (y / 4) % 2 === 0 ? '#b8b8b8' : '#585858';
      ctx.fillRect(0, y, w, 2);
    }
    if (theme === 'sleigh') {
      for (let i = 0; i < lines; i++) {
        const y = (i + 0.5) * laneStep;
        const gap = Math.min(3.5, laneStep * 0.2);
        ctx.fillStyle = '#202020';
        ctx.fillRect(0, y - gap - 1, w, 2.2);
        ctx.fillRect(0, y + gap - 1, w, 2.2);
      }
    }
  } else if (theme === 'train') {
    for (let i = 0; i < 1600; i++) {
      const v = 45 + Math.floor(seeded(i * 5) * 130);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(seeded(i * 3) * w, seeded(i * 7) * h, 2, 2);
    }
    for (let i = 0; i < lines; i++) {
      const cy = (i + 0.5) * laneStep;
      const railGap = Math.max(2, Math.min(5, laneStep * 0.24));
      ctx.fillStyle = '#c8c8c8';
      for (let x = 0; x < w; x += 13) {
        ctx.fillRect(x, cy - railGap * 1.45, 4.5, railGap * 2.9);
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, cy - railGap, w, 2);
      ctx.fillRect(0, cy + railGap - 2, w, 2);
    }
  } else if (theme === 'elf') {
    for (let y = 0; y < h; y += 16) {
      ctx.fillStyle = '#9a9a9a';
      ctx.fillRect(0, y + 1, w, 14);
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(0, y, w, 1.5);
    }
  } else if (theme === 'duck') {
    ctx.fillStyle = '#5a5a5a';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 280; i++) {
      const x = seeded(i * 3) * w;
      const y = seeded(i * 7) * h;
      ctx.strokeStyle = i % 2 === 0 ? '#e6e6e6' : '#303030';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 14, y + (seeded(i * 5) - 0.5) * 10, x + 32, y);
      ctx.stroke();
    }
  } else if (theme === 'reindeer' || theme === 'penguin' || theme === 'polarbear') {
    ctx.fillStyle = '#b4b4b4';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#383838';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 160; i++) {
      const sx = seeded(i * 3) * w;
      const sy = seeded(i * 7) * h;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 18 + seeded(i * 5) * 45, sy + (seeded(i * 11) - 0.5) * 14);
      ctx.stroke();
    }
  } else {
    for (let i = 0; i < 3200; i++) {
      const v = 64 + Math.floor(seeded(i * 3) * 130);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(seeded(i * 7) * w, seeded(i * 11) * h, 2, 2);
    }
  }

  const strength =
    theme === 'duck' ? 1.8
    : theme === 'caroler' || theme === 'market' || theme === 'gingerbread' ? 3.1
    : 2.2;
  const normalCanvas = buildNormalCanvasFromHeight(canvas, strength);
  return configureTexture(normalCanvas, 8, 1, maxAnisotropy, false);
}

/**
 * Linear (NoColorSpace) roughness map so rails, ice, sprinkles, gold trim, and
 * water crests gleam while snow, dirt, brick mortar, and plush carpet stay matte.
 */
export function createTrackRoughnessTexture(
  theme: RaceThemeId,
  laneCount: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  const w = 512;
  const h = 256;
  const lines = Math.min(Math.max(laneCount, 2), 30);
  const laneStep = h / lines;

  if (theme === 'duck' || theme === 'reindeer' || theme === 'penguin' || theme === 'polarbear') {
    ctx.fillStyle = theme === 'polarbear' ? '#3a3a3a' : '#262626';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 320; i++) {
      const v = 18 + Math.floor(seeded(i * 7) * 90);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(seeded(i * 3) * w, seeded(i * 11) * h, 14 + seeded(i * 5) * 32, 3);
    }
  } else if (theme === 'train') {
    ctx.fillStyle = '#e0e0e0';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < lines; i++) {
      const cy = (i + 0.5) * laneStep;
      const railGap = Math.max(2, Math.min(5, laneStep * 0.24));
      ctx.fillStyle = '#1f1f1f';
      ctx.fillRect(0, cy - railGap, w, 2);
      ctx.fillRect(0, cy + railGap - 2, w, 2);
    }
  } else if (theme === 'nutcracker') {
    ctx.fillStyle = '#d8d8d8';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#525252';
    ctx.fillRect(0, 0, w, 12);
    ctx.fillRect(0, h - 12, w, 12);
    for (let i = 0; i < 650; i++) {
      const v = 175 + Math.floor(seeded(i * 5) * 65);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(seeded(i * 3) * w, seeded(i * 7) * h, 4, 4);
    }
  } else if (theme === 'caroler' || theme === 'market' || theme === 'turkey') {
    ctx.fillStyle = '#a8a8a8';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 650; i++) {
      const v = 70 + Math.floor(seeded(i * 5) * 145);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(seeded(i * 3) * w, seeded(i * 7) * h, 10, 8);
    }
  } else if (theme === 'candy' || theme === 'cake' || theme === 'unicorn') {
    ctx.fillStyle = '#5c5c5c';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = '#222222';
      ctx.fillRect(seeded(i * 3) * w, seeded(i * 9) * h, 5, 5);
    }
  } else if (theme === 'car') {
    ctx.fillStyle = '#cfcfcf';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#787878';
    for (let i = 0; i < lines; i++) {
      const cy = (i + 0.5) * laneStep;
      ctx.fillRect(0, cy - laneStep * 0.24, w, laneStep * 0.48);
    }
  } else {
    ctx.fillStyle = '#d4d4d4';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) {
      const v = seeded(i * 11) > 0.8 ? 42 : 175 + Math.floor(seeded(i * 5) * 65);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.beginPath();
      ctx.arc(seeded(i * 3) * w, seeded(i * 7) * h, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return configureTexture(canvas, 8, 1, maxAnisotropy, false);
}

/**
 * Natural weathered pine / oak bark texture for tree trunks & wooden posts.
 */
export function createBarkTexture(maxAnisotropy: number, darkHex = '#4a2e1b', lightHex = '#724b30'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  ctx.fillStyle = darkHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = i % 2 === 0 ? lightHex : 'rgba(20,10,5,0.45)';
    const x = seeded(i * 5) * 256;
    const y = seeded(i * 7) * 256;
    const w = 3 + seeded(i * 11) * 7;
    const h = 24 + seeded(i * 13) * 68;
    ctx.fillRect(x, y, w, h);
  }
  return configureTexture(canvas, 2, 3, maxAnisotropy, true);
}

/**
 * Rich chiselled stone masonry texture for bridges, canals, walls & alpine plinths.
 */
export function createStoneWallTexture(maxAnisotropy: number, baseHex = '#6e7682'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  ctx.fillStyle = '#333840';
  ctx.fillRect(0, 0, 512, 256);

  const rows = 8;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const colW = 64;
    const off = (r % 2) * (colW / 2);
    for (let c = -1; c < 9; c++) {
      const tint = (seeded(r * 17 + c * 29) - 0.5) * 28;
      ctx.fillStyle = baseHex;
      ctx.beginPath();
      ctx.roundRect(c * colW + off + 2, r * rowH + 2, colW - 4, rowH - 4, 4);
      ctx.fill();
      ctx.fillStyle = tint > 0 ? `rgba(255,255,255,${tint / 120})` : `rgba(0,0,0,${-tint / 120})`;
      ctx.fill();
    }
  }
  return configureTexture(canvas, 6, 1, maxAnisotropy, true);
}


/** Weathered timber with long grain, knots, split fibres and sun-bleached variation. */
export function createWeatheredWoodTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#76502f'; ctx.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 260; i++) {
    const y = seeded(i * 4.7) * 512;
    const x = seeded(i * 9.1) * 1024;
    const w = 80 + seeded(i * 3.2) * 720;
    ctx.strokeStyle = i % 4 === 0 ? 'rgba(224,184,125,0.22)' : i % 3 === 0 ? 'rgba(28,17,10,0.34)' : 'rgba(42,25,13,0.18)';
    ctx.lineWidth = 1 + seeded(i * 6.3) * 5;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + w * .25, y - 5, x + w * .65, y + 6, x + w, y + (seeded(i * 2.1) - .5) * 12);
    ctx.stroke();
  }
  for (let i = 0; i < 13; i++) {
    const x = seeded(i * 17.3) * 1024, y = seeded(i * 23.7) * 512;
    ctx.strokeStyle = 'rgba(32,18,10,0.48)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y, 8 + seeded(i) * 13, 3 + seeded(i * 2) * 6, seeded(i * 3) * 2, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(218,174,112,0.42)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(x, y, 4 + seeded(i) * 8, 1.5 + seeded(i * 2) * 3, seeded(i * 3) * 2, 0, Math.PI * 2); ctx.stroke();
  }
  for (let i = 0; i < 1700; i++) {
    const x = seeded(i * 7.3) * 1024, y = seeded(i * 11.9) * 512;
    ctx.fillStyle = i % 2 ? 'rgba(240,207,155,0.13)' : 'rgba(18,12,8,0.16)';
    ctx.fillRect(x, y, 1 + seeded(i * 2) * 3, 1);
  }
  return configureTexture(canvas, 3, 1, maxAnisotropy, true);
}

/** Layered desert sandstone with sediment bands, erosion streaks, fissures and mineral colour variation. */
export function createDesertSandstoneTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const base = ctx.createLinearGradient(0, 0, 0, 512);
  base.addColorStop(0, '#d18a59'); base.addColorStop(.45, '#a94f30'); base.addColorStop(1, '#713a2b');
  ctx.fillStyle = base; ctx.fillRect(0, 0, 1024, 512);
  for (let band = 0; band < 42; band++) {
    const y = band * 13 + seeded(band * 8.1) * 9;
    ctx.beginPath(); ctx.moveTo(0, y);
    for (let x = 0; x <= 1024; x += 32) ctx.lineTo(x, y + Math.sin(x * .012 + band) * (2 + seeded(band * 3) * 5) + (seeded(x + band * 91) - .5) * 4);
    ctx.strokeStyle = band % 4 === 0 ? 'rgba(238,177,119,0.42)' : band % 3 === 0 ? 'rgba(54,25,20,0.28)' : 'rgba(226,133,81,0.24)';
    ctx.lineWidth = 2 + seeded(band * 4) * 5; ctx.stroke();
  }
  for (let i = 0; i < 190; i++) {
    const x = seeded(i * 5.1) * 1024, y = seeded(i * 7.7) * 512;
    const len = 8 + seeded(i * 9.3) * 42;
    ctx.strokeStyle = i % 2 ? 'rgba(53,28,22,0.32)' : 'rgba(245,190,135,0.26)';
    ctx.lineWidth = 1 + seeded(i * 2.3) * 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (seeded(i * 3.1) - .5) * 12, y + len); ctx.lineTo(x + (seeded(i * 4.1) - .5) * 22, y + len + 8); ctx.stroke();
  }
  for (let i = 0; i < 5200; i++) {
    const x = seeded(i * 3.7) * 1024, y = seeded(i * 8.9) * 512;
    ctx.fillStyle = i % 2 ? 'rgba(255,207,157,0.16)' : 'rgba(45,24,18,0.13)';
    ctx.fillRect(x, y, 1 + seeded(i * 2.7) * 2, 1 + seeded(i * 4.7) * 2);
  }
  return configureTexture(canvas, 2, 1, maxAnisotropy, true);
}

export function createGroundTexture(theme: RaceThemeId, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  const palette: Record<RaceThemeId, [string, string, string]> = {
    polarbear: ['#d4f0ff', '#7ac7f0', '#ffffff'],
    penguin: ['#b8ecff', '#62c4f5', '#ffffff'],
    snowman: ['#d8f1ff', '#9bd2f8', '#ffffff'],
    gingerbread: ['#f5be7c', '#cf823a', '#ffe8c6'],
    elf: ['#a8e8d8', '#52bda4', '#effcf8'],
    donkey: ['#d66d26', '#9e3e0e', '#f59f47'],
    santa: ['#d8effe', '#94c9f8', '#ffffff'],
    sleigh: ['#f5cfd6', '#d898aa', '#fff5f7'],
    caroler: ['#bdd6f5', '#7ea3d4', '#eef5ff'],
    turkey: ['#dcebfb', '#9ab8dc', '#ffffff'],
    gifts: ['#d4a4f5', '#9650d6', '#f8ebff'],
    candy: ['#ff9bc0', '#db5282', '#fff2f7'],
    reindeer: ['#9de0ff', '#48a4e4', '#e8f9ff'],
    tree: ['#7cd8ae', '#2e9e6d', '#e4fff2'],
    cake: ['#ff9ac9', '#db4691', '#fff0f7'],
    train: ['#c4e4ff', '#7cb8ed', '#ffffff'],
    market: ['#e8cbc7', '#bd7e78', '#fff4f1'],
    nutcracker: ['#d6e2f2', '#9fb4d1', '#f6f9ff'],
    unicorn: ['#36bd4d', '#1c8d31', '#ff88c4'],
    duck: ['#32ac34', '#1b7a22', '#7be046'],
    car: ['#144c2d', '#0b2d1a', '#237546'],
  };

  const [base, dark, light] = palette[theme];
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 620; i++) {
    const cx = seeded(i * 3) * 512;
    const cy = seeded(i * 7) * 512;
    const rx = 14 + seeded(i * 5) * 44;
    const rg = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    const col = i % 2 === 0 ? light : dark;
    rg.addColorStop(0, col);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.ellipse(
      cx,
      cy,
      rx,
      rx * (0.35 + seeded(i * 11) * 0.4),
      seeded(i * 13) * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  // Fine micro-grain speckle layer so close-up terrain holds crisp natural texture
  for (let i = 0; i < 3600; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(18,28,44,0.11)';
    ctx.fillRect(seeded(i * 17) * 512, seeded(i * 23) * 512, 2, 2);
  }
  ctx.globalAlpha = 1;

  return configureTexture(canvas, 18, 12, maxAnisotropy, true);
}

export function createGroundBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 520; i++) {
    const v = 78 + Math.floor(seeded(i * 5) * 115);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.ellipse(
      seeded(i * 3) * 256,
      seeded(i * 7) * 256,
      6 + seeded(i * 9) * 22,
      3 + seeded(i * 11) * 10,
      seeded(i * 13) * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  return configureTexture(canvas, 18, 12, maxAnisotropy, false);
}

export function createGroundNormalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 650; i++) {
    const v = 65 + Math.floor(seeded(i * 5) * 135);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.globalAlpha = 0.36;
    ctx.beginPath();
    ctx.ellipse(
      seeded(i * 3) * 512,
      seeded(i * 7) * 512,
      10 + seeded(i * 9) * 34,
      5 + seeded(i * 11) * 16,
      seeded(i * 13) * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 2400; i++) {
    const v = 90 + Math.floor(seeded(i * 19) * 90);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(seeded(i * 11) * 512, seeded(i * 29) * 512, 2, 2);
  }
  const normalCanvas = buildNormalCanvasFromHeight(canvas, 2.2);
  return configureTexture(normalCanvas, 18, 12, maxAnisotropy, false);
}

/** Rich procedural wall texture for 3D Gingerbread Houses */
export function createGingerbreadWallTexture(
  maxAnisotropy: number,
  shadeHex = '#9c5629'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  ctx.fillStyle = shadeHex;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(65,30,10,0.22)' : 'rgba(225,168,102,0.22)';
    ctx.fillRect(seeded(i * 3) * 512, seeded(i * 7) * 512, 3, 3);
  }

  ctx.strokeStyle = '#fff8ef';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 492);
  ctx.lineWidth = 6;
  ctx.setLineDash([12, 8]);
  ctx.strokeRect(24, 24, 464, 464);
  ctx.setLineDash([]);

  const drawWindow = (wx: number, wy: number, ww: number, wh: number) => {
    const grad = ctx.createRadialGradient(wx + ww / 2, wy + wh / 2, 6, wx + ww / 2, wy + wh / 2, ww * 0.72);
    grad.addColorStop(0, '#fff7c2');
    grad.addColorStop(0.65, '#f5a638');
    grad.addColorStop(1, '#c96f1e');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(wx, wy, ww, wh, 14);
    ctx.fill();
    ctx.strokeStyle = '#fff8ef';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(wx + ww / 2, wy);
    ctx.lineTo(wx + ww / 2, wy + wh);
    ctx.moveTo(wx, wy + wh / 2);
    ctx.lineTo(wx + ww, wy + wh / 2);
    ctx.stroke();
  };

  drawWindow(74, 150, 118, 128);
  drawWindow(320, 150, 118, 128);

  const gum = ['#e03c4a', '#26a66c', '#f5b82e'];
  for (let x = 56; x <= 456; x += 48) {
    ctx.fillStyle = gum[(x / 48) % gum.length];
    ctx.beginPath();
    ctx.arc(x, 456, 13, 0, Math.PI * 2);
    ctx.fill();
  }

  return configureTexture(canvas, 1, 1, maxAnisotropy, true);
}

/** Cozy brick/timber cottage wall texture with warm glowing windows & shutters */
export function createCottageWallTexture(
  wallHex: string,
  maxAnisotropy: number,
  isBrick = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 512, 512);

  if (isBrick) {
    for (let r = 0; r < 16; r++) {
      const off = (r % 2) * 32;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, r * 32, 512, 3);
      for (let c = -1; c < 9; c++) {
        ctx.fillRect(c * 64 + off, r * 32, 3, 32);
      }
    }
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    for (let y = 0; y < 512; y += 32) {
      ctx.fillRect(0, y, 512, 3);
    }
  }

  for (const wx of [76, 308]) {
    ctx.fillStyle = '#24303c';
    ctx.fillRect(wx - 24, 146, 20, 132);
    ctx.fillRect(wx + 132, 146, 20, 132);

    const grad = ctx.createRadialGradient(wx + 64, 210, 10, wx + 64, 210, 80);
    grad.addColorStop(0, '#fff9ce');
    grad.addColorStop(0.7, '#f2a83a');
    grad.addColorStop(1, '#ba6d1e');
    ctx.fillStyle = grad;
    ctx.fillRect(wx, 148, 128, 128);
    ctx.strokeStyle = '#3b281a';
    ctx.lineWidth = 10;
    ctx.strokeRect(wx, 148, 128, 128);
    ctx.beginPath();
    ctx.moveTo(wx + 64, 148);
    ctx.lineTo(wx + 64, 276);
    ctx.moveTo(wx, 212);
    ctx.lineTo(wx + 128, 212);
    ctx.stroke();

    ctx.fillStyle = '#f2f7fc';
    ctx.fillRect(wx - 8, 272, 144, 12);
  }

  return configureTexture(canvas, 1, 1, maxAnisotropy, true);
}

/** High-resolution 512x512 woven tartan plaid knit scarf & saddle texture */
export function createPlaidTexture(primary: string, secondary: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 512, 512);

  // Broad woven dark bands
  ctx.fillStyle = 'rgba(12, 16, 24, 0.44)';
  for (let i = 0; i < 512; i += 128) {
    ctx.fillRect(i, 0, 46, 512);
    ctx.fillRect(0, i, 512, 46);
  }
  // Mid secondary weave bars
  ctx.fillStyle = secondary;
  ctx.globalAlpha = 0.78;
  for (let i = 64; i < 512; i += 128) {
    ctx.fillRect(i - 4, 0, 12, 512);
    ctx.fillRect(0, i - 4, 512, 12);
  }
  // Crisp metallic gold/cream overcheck pin-stripes
  ctx.fillStyle = '#fff3d1';
  ctx.globalAlpha = 0.55;
  for (let i = 22; i < 512; i += 128) {
    ctx.fillRect(i, 0, 3, 512);
    ctx.fillRect(0, i, 512, 3);
  }
  // Diagonal twill textile grain
  ctx.globalAlpha = 0.14;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  for (let i = -512; i < 1024; i += 12) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 512, 512);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** High-resolution 512x512 brushed championship racing bib texture with corner grommets */
export function createBibTexture(number: number, borderColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(1, '#f4efe2');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(14, 14, 484, 484, 62);
  ctx.fill();

  // Outer vibrant accent border + subtle gold inner hairline
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 34;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(205, 165, 72, 0.55)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(42, 42, 428, 428, 42);
  ctx.stroke();

  // Subtle woven felt grain + blanket-stitch embroidered patch border
  ctx.fillStyle = 'rgba(20, 26, 40, 0.045)';
  for (let y = 44; y < 468; y += 7) {
    ctx.fillRect(44, y, 424, 2);
  }
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 7;
  ctx.setLineDash([16, 12]);
  ctx.beginPath();
  ctx.roundRect(56, 56, 400, 400, 32);
  ctx.stroke();
  ctx.setLineDash([]);

  // Brushed brass corner grommets
  for (const [gx, gy] of [[68, 68], [444, 68], [68, 444], [444, 444]]) {
    ctx.fillStyle = '#c89b3c';
    ctx.beginPath();
    ctx.arc(gx, gy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#242934';
    ctx.beginPath();
    ctx.arc(gx, gy, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#111622';
  ctx.font = '900 240px "Outfit", "JetBrains Mono", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(number), 256, 268);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** High-resolution 512x512 metallic-accented luxury gift wrapping texture */
export function createGiftWrapTexture(primary: string, secondary: string, style: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, primary);
  grad.addColorStop(1, primary);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle foil sheen diagonal
  const foil = ctx.createLinearGradient(0, 0, 512, 0);
  foil.addColorStop(0, 'rgba(255,255,255,0.08)');
  foil.addColorStop(0.5, 'rgba(255,255,255,0)');
  foil.addColorStop(1, 'rgba(0,0,0,0.14)');
  ctx.fillStyle = foil;
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = secondary;
  ctx.globalAlpha = 0.85;
  if (style % 3 === 0) {
    for (let y = 48; y < 512; y += 96) {
      for (let x = 48; x < 512; x += 96) {
        const ox = x + ((y / 96) % 2) * 44;
        ctx.beginPath();
        ctx.arc(ox, y, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.arc(ox - 6, y - 6, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = secondary;
      }
    }
  } else if (style % 3 === 1) {
    for (let x = -512; x < 1024; x += 96) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 36, 0);
      ctx.lineTo(x + 548, 512);
      ctx.lineTo(x + 512, 512);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    for (let y = 56; y < 512; y += 112) {
      for (let x = 56; x < 512; x += 112) {
        ctx.beginPath();
        ctx.moveTo(x, y - 28);
        ctx.lineTo(x + 8, y - 8);
        ctx.lineTo(x + 28, y);
        ctx.lineTo(x + 8, y + 8);
        ctx.lineTo(x, y + 28);
        ctx.lineTo(x - 8, y + 8);
        ctx.lineTo(x - 28, y);
        ctx.lineTo(x - 8, y - 8);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createSignTexture(
  label: string,
  bgHex = '#b8202c',
  textHex = '#fff8ee',
  borderHex = '#ffd872'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 320);
  grad.addColorStop(0, bgHex);
  grad.addColorStop(1, '#101522');
  ctx.fillStyle = bgHex;
  ctx.beginPath();
  ctx.roundRect(12, 12, 1000, 296, 44);
  ctx.fill();

  const gloss = ctx.createLinearGradient(0, 12, 0, 180);
  gloss.addColorStop(0, 'rgba(255,255,255,0.22)');
  gloss.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gloss;
  ctx.fill();

  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 18;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,250,230,0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(30, 30, 964, 260, 28);
  ctx.stroke();

  ctx.fillStyle = textHex;
  ctx.font = '800 108px "Outfit", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 14;
  ctx.fillText(label, 512, 166);
  ctx.shadowBlur = 0;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createCheckerTexture(maxAnisotropy: number, colorA = '#1a1d24', colorB = '#faf6ee'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const size = 32;
  for (let y = 0; y < canvas.height; y += size) {
    for (let x = 0; x < canvas.width; x += size) {
      const even = ((x / size) + (y / size)) % 2 === 0;
      ctx.fillStyle = even ? colorA : colorB;
      ctx.fillRect(x, y, size, size);
    }
  }
  return configureTexture(canvas, 2, 1, maxAnisotropy, true);
}

export function createStripeTexture(
  colorA: string,
  colorB: string,
  maxAnisotropy: number,
  repeatX = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = colorB;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = colorA;
  for (let x = -256; x < 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 32, 0);
    ctx.lineTo(x + 288, 256);
    ctx.lineTo(x + 256, 256);
    ctx.closePath();
    ctx.fill();
  }
  return configureTexture(canvas, repeatX, 1, maxAnisotropy, true);
}

export function createBannerTextTexture(
  text: string,
  bgHex: string,
  textHex: string,
  borderHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
  g.addColorStop(0, 'rgba(255,255,255,0.24)');
  g.addColorStop(0.48, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255,248,220,0.65)';
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

  ctx.fillStyle = textHex;
  ctx.font = '900 100px "Outfit", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.52)';
  ctx.shadowBlur = 14;
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 4);
  ctx.shadowBlur = 0;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 58);
  grad.addColorStop(0, 'rgba(10, 14, 24, 0.6)');
  grad.addColorStop(0.52, 'rgba(10, 14, 24, 0.25)');
  grad.addColorStop(1, 'rgba(10, 14, 24, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Ultra-crisp 1024x512 HD painted spectator face sprite wrapped on sphere UVs (front faces +X -> u = 0.5) */
export function createSpectatorFaceTexture(variant = 0): THREE.CanvasTexture {
  const v = ((variant % 4) + 4) % 4;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // White base so per-instance skin tone tints seamlessly
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle dimensional face lighting (forehead highlight, temple/jaw contouring)
  const vShade = ctx.createLinearGradient(0, 0, 0, 512);
  vShade.addColorStop(0, 'rgba(130,85,68,0.08)');
  vShade.addColorStop(0.28, 'rgba(255,252,248,0.06)');
  vShade.addColorStop(0.64, 'rgba(255,255,255,0.0)');
  vShade.addColorStop(1, 'rgba(102,54,42,0.26)');
  ctx.fillStyle = vShade;
  ctx.fillRect(0, 0, 1024, 512);

  const cx = 512;
  const eyeY = 236;
  const eyeSep = 82;
  const irisColors = ['#1f6ec2', '#1d8a55', '#5d3820', '#965e1f'];
  const irisHex = irisColors[v];

  // Forehead / cheekbone soft warm highlights
  const fhGrad = ctx.createRadialGradient(cx, 174, 8, cx, 174, 98);
  fhGrad.addColorStop(0, 'rgba(255,250,242,0.52)');
  fhGrad.addColorStop(1, 'rgba(255,250,242,0)');
  ctx.fillStyle = fhGrad;
  ctx.beginPath();
  ctx.ellipse(cx, 174, 98, 44, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm rosy winter cheeks + subtle freckles on variants 1 & 2
  for (const s of [-1, 1]) {
    const chx = cx + s * 116;
    const ch = ctx.createRadialGradient(chx, 304, 6, chx, 304, 58);
    ch.addColorStop(0, v === 1 ? 'rgba(235,84,96,0.68)' : 'rgba(232,96,110,0.60)');
    ch.addColorStop(0.55, 'rgba(232,115,120,0.26)');
    ch.addColorStop(1, 'rgba(232,115,120,0)');
    ctx.fillStyle = ch;
    ctx.beginPath();
    ctx.ellipse(chx, 304, 58, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    if (v === 1 || v === 2) {
      ctx.fillStyle = 'rgba(130,70,48,0.42)';
      for (const [fx, fy] of [[-18, -6], [0, -10], [16, -3], [-6, 8], [12, 10]]) {
        ctx.beginPath();
        ctx.arc(chx + fx, 302 + fy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Bold expressive sculpted eyebrows matching each mood
  ctx.strokeStyle = '#24140e';
  ctx.lineWidth = 14.5;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const lift = v === 1 ? -18 : v === 3 && s === 1 ? -10 : 0;
    ctx.beginPath();
    ctx.moveTo(cx + s * (eyeSep - 34), eyeY - 62 + lift);
    ctx.quadraticCurveTo(cx + s * eyeSep, eyeY - 86 + lift, cx + s * (eyeSep + 38), eyeY - 56 + lift);
    ctx.stroke();
  }

  // Bold crisp realistic eyes (unmistakably readable from broadcast camera distance!)
  for (const s of [-1, 1]) {
    const ex = cx + s * eyeSep;
    const isWink = v === 3 && s === 1;
    if (isWink) {
      ctx.strokeStyle = '#180d0a';
      ctx.lineWidth = 13.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, eyeY + 12, 34, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(84,42,32,0.52)';
      ctx.beginPath();
      ctx.moveTo(ex + 36, eyeY + 2);
      ctx.lineTo(ex + 52, eyeY - 6);
      ctx.moveTo(ex + 38, eyeY + 14);
      ctx.lineTo(ex + 54, eyeY + 16);
      ctx.stroke();
      continue;
    }

    // Soft orbital crease shadow
    ctx.fillStyle = 'rgba(72,38,28,0.28)';
    ctx.beginPath();
    ctx.ellipse(ex, eyeY - 2, 42, 48, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp bright sclera with subtle outline so eyes pop against every skin tone
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#241410';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, 37, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Vivid radial iris with dark outer limbal ring
    const irisGrad = ctx.createRadialGradient(ex, eyeY + 3, 4, ex, eyeY + 3, 27);
    irisGrad.addColorStop(0, '#0a0709');
    irisGrad.addColorStop(0.46, irisHex);
    irisGrad.addColorStop(0.84, irisHex);
    irisGrad.addColorStop(1, '#120d0c');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(ex, eyeY + 3, 25, 29, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp jet-black pupil
    ctx.fillStyle = '#090608';
    ctx.beginPath();
    ctx.arc(ex, eyeY + 3, 13.5, 0, Math.PI * 2);
    ctx.fill();

    // Bright dual specular catchlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 8.5, eyeY - 9, 8.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + 9.2, eyeY + 10.5, 4.4, 0, Math.PI * 2);
    ctx.fill();

    // Bold upper & delicate lower lash line
    ctx.strokeStyle = '#120807';
    ctx.lineWidth = 10.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(ex, eyeY + 6, 38.5, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(32,18,14,0.48)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ex, eyeY + 4, 38, Math.PI * 0.16, Math.PI * 0.84);
    ctx.stroke();
  }

  // Sculpted nose bridge shading & nostrils complementing the 3D rosy nose
  ctx.fillStyle = 'rgba(118,64,46,0.34)';
  ctx.beginPath();
  ctx.ellipse(cx - 18, 300, 9, 6.2, -0.25, 0, Math.PI * 2);
  ctx.ellipse(cx + 18, 300, 9, 6.2, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(116,60,42,0.52)';
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.arc(cx, 294, 21, Math.PI * 0.18, Math.PI * 0.82);
  ctx.stroke();

  // Philtrum crease
  ctx.strokeStyle = 'rgba(116,62,46,0.30)';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(cx - 8, 316);
  ctx.lineTo(cx - 5, 336);
  ctx.moveTo(cx + 8, 316);
  ctx.lineTo(cx + 5, 336);
  ctx.stroke();

  // Bold unmistakable cheering facial expression mouths!
  if (v === 1) {
    // Excited cheering "GO!" open shout
    ctx.fillStyle = '#6c1420';
    ctx.beginPath();
    ctx.ellipse(cx, 376, 44, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cx - 32, 334, 64, 19, 8);
    ctx.fill();
    ctx.fillStyle = '#e86876';
    ctx.beginPath();
    ctx.ellipse(cx, 398, 26, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9c2838';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(cx, 376, 45, 47, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (v === 2) {
    // Warm beaming smile with gleaming teeth & dimples
    ctx.fillStyle = '#7e1e2d';
    ctx.beginPath();
    ctx.moveTo(cx - 70, 344);
    ctx.quadraticCurveTo(cx, 412, cx + 70, 344);
    ctx.quadraticCurveTo(cx, 366, cx - 70, 344);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx - 52, 350);
    ctx.quadraticCurveTo(cx, 384, cx + 52, 350);
    ctx.quadraticCurveTo(cx, 362, cx - 52, 350);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9c2638';
    ctx.lineWidth = 9.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 72, 344);
    ctx.quadraticCurveTo(cx, 414, cx + 72, 344);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(120,58,48,0.52)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx - 80, 342, 13, Math.PI * 0.7, Math.PI * 1.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 80, 342, 13, -Math.PI * 0.35, Math.PI * 0.3);
    ctx.stroke();
  } else {
    // Big open joyful laugh / cheering smile (variants 0 & 3)
    ctx.fillStyle = '#7a1929';
    ctx.beginPath();
    ctx.moveTo(cx - 76, 340);
    ctx.quadraticCurveTo(cx, 428, cx + 76, 340);
    ctx.quadraticCurveTo(cx, 362, cx - 76, 340);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx - 60, 348);
    ctx.quadraticCurveTo(cx, 372, cx + 60, 348);
    ctx.quadraticCurveTo(cx, 382, cx - 60, 348);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#eb6c7c';
    ctx.beginPath();
    ctx.ellipse(cx, 384, 30, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9c2838';
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.moveTo(cx - 78, 339);
    ctx.quadraticCurveTo(cx, 362, cx + 78, 339);
    ctx.stroke();
  }

  // Subtle chin highlight
  const chin = ctx.createRadialGradient(cx, 434, 4, cx, 434, 36);
  chin.addColorStop(0, 'rgba(255,250,244,0.42)');
  chin.addColorStop(1, 'rgba(255,250,244,0)');
  ctx.fillStyle = chin;
  ctx.beginPath();
  ctx.ellipse(cx, 434, 36, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Crisp scalloped architectural roof shingle texture with subtle snow frosting option */
export function createShingleRoofTexture(baseHex: string, snowy = true, maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const base = new THREE.Color(baseHex);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const rows = 10;
  const cols = 10;
  const rh = size / rows;
  const cw = size / cols;

  for (let r = 0; r < rows + 1; r++) {
    const off = (r % 2) * (cw * 0.5);
    const y = r * rh;
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + off;
      const v = (seeded(r * 31 + c * 17) - 0.5) * 0.14;
      const tileCol = base.clone().offsetHSL(v * 0.08, v * 0.12, v);

      // Soft drop shadow beneath each scalloped shingle
      ctx.fillStyle = 'rgba(12,16,26,0.34)';
      ctx.beginPath();
      ctx.moveTo(x, y + 4);
      ctx.lineTo(x + cw, y + 4);
      ctx.lineTo(x + cw, y + rh * 0.7 + 4);
      ctx.quadraticCurveTo(x + cw * 0.5, y + rh * 1.12 + 4, x, y + rh * 0.7 + 4);
      ctx.closePath();
      ctx.fill();

      // Shingle body
      const g = ctx.createLinearGradient(x, y, x, y + rh);
      g.addColorStop(0, `#${tileCol.clone().multiplyScalar(0.84).getHexString()}`);
      g.addColorStop(0.65, `#${tileCol.getHexString()}`);
      g.addColorStop(1, `#${tileCol.clone().multiplyScalar(1.12).getHexString()}`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x + 1, y);
      ctx.lineTo(x + cw - 1, y);
      ctx.lineTo(x + cw - 1, y + rh * 0.68);
      ctx.quadraticCurveTo(x + cw * 0.5, y + rh * 1.08, x + 1, y + rh * 0.68);
      ctx.closePath();
      ctx.fill();

      // Fine shingle edge line
      ctx.strokeStyle = 'rgba(20,16,18,0.28)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Optional crisp snow dusting on upper shingle edges
      if (snowy && seeded(r * 13 + c * 29) > 0.22) {
        const sg = ctx.createLinearGradient(x, y + rh * 0.55, x, y + rh * 0.98);
        sg.addColorStop(0, 'rgba(245,250,255,0)');
        sg.addColorStop(0.55, 'rgba(244,249,255,0.62)');
        sg.addColorStop(1, 'rgba(255,255,255,0.9)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.ellipse(x + cw * 0.5, y + rh * 0.72, cw * 0.44, rh * 0.24, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  return configureTexture(canvas, 2, 2, maxAnisotropy, true);
}

/** Ultra-crisp HD atmospheric sky dome with sculpted sunlit clouds, radiant sun/moon, Milky Way & stars (ZERO haze!) */
export function createSkyDomeTexture(topHex: string, horizonHex: string, isNight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  const w = 2048;
  const h = 1024;

  const topCol = new THREE.Color(topHex);
  const horCol = new THREE.Color(horizonHex);
  const midCol = topCol.clone().lerp(horCol, 0.44);

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, `#${topCol.clone().multiplyScalar(isNight ? 0.78 : 0.9).getHexString()}`);
  grad.addColorStop(0.24, topHex);
  grad.addColorStop(0.39, `#${midCol.getHexString()}`);
  grad.addColorStop(0.51, horizonHex);
  grad.addColorStop(1, `#${horCol.clone().multiplyScalar(0.82).getHexString()}`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  if (isNight) {
    // Crisp tilted Milky Way diagonal star dust band (very clear, never muddy!)
    ctx.save();
    ctx.translate(w * 0.48, h * 0.24);
    ctx.rotate(-0.22);
    const mwGrad = ctx.createLinearGradient(0, -140, 0, 140);
    mwGrad.addColorStop(0, 'rgba(130,175,255,0)');
    mwGrad.addColorStop(0.5, 'rgba(155,195,255,0.16)');
    mwGrad.addColorStop(1, 'rgba(130,175,255,0)');
    ctx.fillStyle = mwGrad;
    ctx.fillRect(-1200, -140, 2400, 280);
    ctx.restore();

    // Rich crisp twinkling starfield with diffraction spikes on brightest stars
    const starTints = ['255,250,238', '205,232,255', '255,226,176', '238,215,255', '255,255,255'];
    for (let i = 0; i < 1100; i++) {
      const x = seeded(i * 3.1) * w;
      const y = seeded(i * 7.3) * (h * 0.47);
      const sz = seeded(i * 5.7);
      const r = sz > 0.96 ? 2.6 + seeded(i * 19) * 1.5 : 0.7 + sz * 1.8;
      const alpha = 0.4 + seeded(i * 11.9) * 0.6;
      const rgb = starTints[i % starTints.length];
      ctx.fillStyle = `rgba(${rgb},${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      if (sz > 0.965) {
        ctx.strokeStyle = `rgba(${rgb},${alpha * 0.65})`;
        ctx.lineWidth = 1.4;
        const arm = r * 4.2;
        ctx.beginPath();
        ctx.moveTo(x - arm, y);
        ctx.lineTo(x + arm, y);
        ctx.moveTo(x, y - arm);
        ctx.lineTo(x, y + arm);
        ctx.stroke();
      }
    }

    // Crisp luminous full moon with subtle Maria craters
    const mx = 1360;
    const my = 248;
    const halo = ctx.createRadialGradient(mx, my, 24, mx, my, 125);
    halo.addColorStop(0, 'rgba(255,248,220,0.68)');
    halo.addColorStop(0.28, 'rgba(198,224,255,0.2)');
    halo.addColorStop(1, 'rgba(198,224,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mx, my, 125, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff9e6';
    ctx.beginPath();
    ctx.arc(mx, my, 42, 0, Math.PI * 2);
    ctx.fill();

    // Subtle realistic moon craters
    ctx.fillStyle = 'rgba(186,182,168,0.22)';
    for (const [ox, oy, rr] of [
      [-12, -10, 11],
      [14, -4, 9],
      [-6, 14, 13],
      [11, 16, 7],
      [-18, 4, 6],
    ]) {
      ctx.beginPath();
      ctx.arc(mx + ox, my + oy, rr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp backlit silver-rimmed night cirrus clouds high above the horizon
    for (let i = 0; i < 14; i++) {
      const cx = seeded(i * 11.3) * w;
      const cy = 260 + seeded(i * 17.7) * 155;
      const count = 4 + Math.floor(seeded(i * 5.9) * 3);
      for (let p = 0; p < count; p++) {
        const px = cx + (p - count * 0.5) * 44;
        const py = cy - Math.sin((p / Math.max(1, count - 1)) * Math.PI) * 18 + (seeded(i * 7 + p) - 0.5) * 10;
        const rx = 42 + seeded(i * 19 + p * 3) * 38;
        const ry = 13 + seeded(i * 23 + p * 5) * 12;
        const cg = ctx.createLinearGradient(px, py - ry, px, py + ry);
        cg.addColorStop(0, 'rgba(195,220,255,0.22)');
        cg.addColorStop(0.55, 'rgba(85,112,165,0.16)');
        cg.addColorStop(1, 'rgba(30,45,82,0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // Crisp radiant daytime sun with subtle star-burst corona (NO washed-out haze!)
    const sx = 1280;
    const sy = 278;
    const sunHalo = ctx.createRadialGradient(sx, sy, 18, sx, sy, 165);
    sunHalo.addColorStop(0, 'rgba(255,253,234,0.96)');
    sunHalo.addColorStop(0.24, 'rgba(255,232,160,0.34)');
    sunHalo.addColorStop(0.65, 'rgba(255,220,145,0.06)');
    sunHalo.addColorStop(1, 'rgba(255,220,145,0)');
    ctx.fillStyle = sunHalo;
    ctx.beginPath();
    ctx.arc(sx, sy, 165, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fffdf0';
    ctx.beginPath();
    ctx.arc(sx, sy, 44, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted HD cumulus cloud banks with bright crisp sunlit crowns & soft cool undersides
    const drawCumulus = (baseX: number, baseY: number, scale: number, seedBase: number) => {
      const puffs = 6;
      // Soft cool underside shadow puffs first
      for (let p = 0; p < puffs; p++) {
        const u = p / (puffs - 1);
        const px = baseX + (u - 0.5) * 195 * scale;
        const py = baseY + 12 * scale;
        const rx = (34 + Math.sin(u * Math.PI) * 32) * scale;
        const ry = (15 + Math.sin(u * Math.PI) * 11) * scale;
        const sg = ctx.createRadialGradient(px, py - ry * 0.2, 2, px, py, Math.max(rx, ry));
        sg.addColorStop(0, 'rgba(170,198,228,0.68)');
        sg.addColorStop(0.75, 'rgba(182,208,236,0.35)');
        sg.addColorStop(1, 'rgba(182,208,236,0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Crisp bright white sunlit crown puffs
      for (let p = 0; p < puffs + 1; p++) {
        const u = p / puffs;
        const arch = Math.sin(u * Math.PI);
        const px = baseX + (u - 0.5) * 185 * scale + (seeded(seedBase + p * 7) - 0.5) * 18 * scale;
        const py = baseY - arch * (26 + seeded(seedBase + p * 11) * 20) * scale;
        const r = (24 + arch * 28 + seeded(seedBase + p * 5) * 12) * scale;
        const cg = ctx.createRadialGradient(px - r * 0.16, py - r * 0.25, r * 0.08, px, py, r);
        cg.addColorStop(0, 'rgba(255,255,255,0.96)');
        cg.addColorStop(0.62, 'rgba(248,251,255,0.88)');
        cg.addColorStop(1, 'rgba(222,235,250,0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    for (let i = 0; i < 16; i++) {
      const cx = seeded(i * 6.3 + 1.1) * w;
      const cy = 195 + seeded(i * 9.7 + 2.3) * 185;
      const sc = 0.68 + seeded(i * 13.1 + 0.7) * 0.72;
      drawCumulus(cx, cy, sc, i * 37);
      // Seamless wrap across equirectangular seam
      if (cx < 220) drawCumulus(cx + w, cy, sc, i * 37);
      if (cx > w - 220) drawCumulus(cx - w, cy, sc, i * 37);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}
