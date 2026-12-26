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

  const size = 256;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  ctx.scale(0.5, 0.5);

  const heightC = document.createElement('canvas');
  heightC.width = size;
  heightC.height = size;
  const hCtx = heightC.getContext('2d')!;
  hCtx.scale(0.5, 0.5);

  const roughC = document.createElement('canvas');
  roughC.width = size;
  roughC.height = size;
  const rCtx = roughC.getContext('2d')!;
  rCtx.scale(0.5, 0.5);

  const drawSize = 512;
  // Base cloth color & height
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, drawSize, drawSize);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, drawSize, drawSize);
  rCtx.fillStyle = style === 'velvet' ? '#c8c8c8' : '#e4e4e4';
  rCtx.fillRect(0, 0, drawSize, drawSize);

  // Subtle baked pattern motif
  if (style === 'gingham') {
    ctx.fillStyle = accentHex;
    ctx.globalAlpha = 0.28;
    for (let i = 0; i < drawSize; i += 64) {
      ctx.fillRect(i, 0, 32, drawSize);
      ctx.fillRect(0, i, drawSize, 32);
    }
    ctx.globalAlpha = 1;
  } else if (style === 'stripe') {
    ctx.fillStyle = accentHex;
    ctx.globalAlpha = 0.42;
    for (let x = 0; x < drawSize; x += 64) {
      ctx.fillRect(x, 0, 26, drawSize);
    }
    ctx.globalAlpha = 1;
  } else if (style === 'chevron') {
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 18;
    ctx.globalAlpha = 0.55;
    for (let y = -32; y < drawSize + 64; y += 64) {
      ctx.beginPath();
      for (let x = 0; x <= drawSize; x += 32) {
        const py = y + ((x / 32) % 2 === 0 ? -14 : 14);
        if (x === 0) ctx.moveTo(x, py);
        else ctx.lineTo(x, py);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Woven warp/weft crosshatch micro-relief
  for (let i = 0; i < drawSize; i += 6) {
    const even = (i / 6) % 2 === 0;
    ctx.fillStyle = even ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(i, 0, 3, drawSize);
    ctx.fillRect(0, i, drawSize, 3);
    hCtx.fillStyle = even ? '#8d8d8d' : '#737373';
    hCtx.fillRect(i, 0, 3, drawSize);
    hCtx.fillRect(0, i, drawSize, 3);
  }

  // Tactile felt fiber flecks across albedo & height
  for (let i = 0; i < 1800; i++) {
    const fx = seeded(i * 3.7) * drawSize;
    const fy = seeded(i * 7.1) * drawSize;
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
    if (horizontal) ctx.fillRect(0, cx - 18, drawSize, 36);
    else ctx.fillRect(cx - 18, 0, 36, drawSize);

    const hg = horizontal
      ? hCtx.createLinearGradient(0, cx - 12, 0, cx + 12)
      : hCtx.createLinearGradient(cx - 12, 0, cx + 12, 0);
    hg.addColorStop(0, 'rgba(128,128,128,0)');
    hg.addColorStop(0.5, 'rgba(42,42,42,0.85)');
    hg.addColorStop(1, 'rgba(128,128,128,0)');
    hCtx.fillStyle = hg;
    if (horizontal) hCtx.fillRect(0, cx - 12, drawSize, 24);
    else hCtx.fillRect(cx - 12, 0, 24, drawSize);
  };
  bakeSeamShadow(drawSize * 0.5, false);
  bakeSeamShadow(drawSize * 0.5, true);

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

  drawStitchLine(drawSize * 0.5 - 7, 10, drawSize * 0.5 - 7, drawSize - 10, 22);
  drawStitchLine(drawSize * 0.5 + 7, 16, drawSize * 0.5 + 7, drawSize - 10, 22);
  drawStitchLine(10, drawSize * 0.5 - 6, drawSize - 10, drawSize * 0.5 - 6, 22);
  drawStitchLine(14, 14, drawSize - 14, 14, 22);
  drawStitchLine(14, drawSize - 14, drawSize - 14, drawSize - 14, 22);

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
    // Rich compacted canyon red-earth dirt with hoof/wagon ruts, mineral strata, pebbles & sunlit dust
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#8d4323');
    grad.addColorStop(0.14, '#b86234');
    grad.addColorStop(0.5, '#cc7a44');
    grad.addColorStop(0.86, '#b86234');
    grad.addColorStop(1, '#8d4323');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    // Subtle dusty swept wind drifts & compacted darker lane ruts
    for (let i = 0; i < 95; i++) {
      const sy = seeded(i * 7.3) * h;
      const sx = seeded(i * 11.9) * w;
      const rw = 65 + seeded(i * 3.1) * 180;
      const rg = ctx.createRadialGradient(sx, sy, 2, sx, sy, rw * 0.5);
      rg.addColorStop(0, i % 2 === 0 ? 'rgba(240,188,128,0.22)' : 'rgba(92,38,16,0.20)');
      rg.addColorStop(1, 'rgba(180,100,50,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.ellipse(sx, sy, rw * 0.5, 10 + seeded(i * 5.3) * 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Fine compacted earth grain, quartz flecks & natural desert gravel pebbles
    for (let i = 0; i < 4800; i++) {
      const px = seeded(i * 3.7) * w;
      const py = seeded(i * 11.3) * h;
      const sz = seeded(i * 5.9);
      if (sz > 0.96) {
        ctx.fillStyle = i % 3 === 0 ? 'rgba(232,196,154,0.58)' : 'rgba(98,48,26,0.55)';
        ctx.beginPath();
        ctx.ellipse(px, py, 2.2 + seeded(i * 13) * 3.2, 1.4 + seeded(i * 17) * 2.1, seeded(i * 19) * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(250,210,158,0.20)' : 'rgba(84,32,12,0.22)';
        ctx.fillRect(px, py, 1.2 + sz * 1.8, 1.2 + sz * 1.4);
      }
    }
    // Natural rocky bank shoulders instead of flat painted lines
    ctx.fillStyle = '#6c2e16';
    ctx.fillRect(0, 0, w, 14);
    ctx.fillRect(0, h - 14, w, 14);
    ctx.fillStyle = '#d99e68';
    ctx.fillRect(0, 14, w, 3);
    ctx.fillRect(0, h - 17, w, 3);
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
    // Deep sunlit garden river with organic layered caustics, current bands & mossy depth banks
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0c526f');
    grad.addColorStop(0.14, '#137ca3');
    grad.addColorStop(0.5, '#25a7c9');
    grad.addColorStop(0.86, '#137ca3');
    grad.addColorStop(1, '#0c526f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    // Soft organic subsurface depth patches & sunlit teal currents
    for (let i = 0; i < 85; i++) {
      const cx = seeded(i * 4.3) * w;
      const cy = seeded(i * 8.9) * h;
      const rx = 42 + seeded(i * 6.1) * 95;
      const ry = 14 + seeded(i * 3.7) * 32;
      const wg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
      wg.addColorStop(0, i % 3 === 0 ? 'rgba(130,235,250,0.24)' : 'rgba(6,62,92,0.22)');
      wg.addColorStop(1, 'rgba(20,120,155,0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, (seeded(i * 11) - 0.5) * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Delicate shimmering sinusoidal wavelets & caustic ribbons (no harsh straight strokes!)
    for (let i = 0; i < 240; i++) {
      const x = seeded(i * 3.3) * w;
      const y = seeded(i * 7.7) * h;
      const len = 36 + seeded(i * 9.1) * 68;
      const amp = 3 + seeded(i * 5.7) * 5;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(218,250,255,0.34)' : 'rgba(8,72,108,0.24)';
      ctx.lineWidth = 1.2 + seeded(i * 11.3) * 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + len * 0.33, y - amp, x + len * 0.66, y + amp, x + len, y);
      ctx.stroke();
    }
    // Soft mossy stone waterline edge fade
    for (const [edgeY, dir] of [[0, 1], [h, -1]] as const) {
      const bankG = ctx.createLinearGradient(0, edgeY, 0, edgeY + dir * 24);
      bankG.addColorStop(0, 'rgba(12,62,72,0.62)');
      bankG.addColorStop(1, 'rgba(12,62,72,0)');
      ctx.fillStyle = bankG;
      ctx.fillRect(0, dir > 0 ? 0 : h - 24, w, 24);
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
    ctx.lineWidth = theme === 'duck' ? 1.5 : lines > 18 ? 1.6 : 2.6;
    ctx.setLineDash(theme === 'duck' ? [22, 34] : theme === 'donkey' ? [18, 30] : [36, 26]);
    ctx.strokeStyle =
      theme === 'snowman' || theme === 'sleigh' || theme === 'reindeer' ? 'rgba(34, 78, 126, 0.34)'
      : theme === 'gingerbread' || theme === 'elf' || theme === 'santa' || theme === 'gifts' || theme === 'market' || theme === 'nutcracker' ? 'rgba(255, 240, 200, 0.68)'
      : theme === 'candy' || theme === 'cake' ? 'rgba(182, 42, 66, 0.36)'
      : theme === 'unicorn' ? 'rgba(145, 78, 165, 0.40)'
      : theme === 'duck' ? 'rgba(215, 250, 255, 0.28)'
      : theme === 'donkey' ? 'rgba(255, 224, 178, 0.32)'
      : 'rgba(255, 255, 255, 0.52)';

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
    ctx.fillStyle = theme === 'duck' ? '#585858' : theme === 'polarbear' ? '#484848' : '#383838';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 320; i++) {
      const v = theme === 'duck'
        ? 58 + Math.floor(seeded(i * 7) * 76)
        : 32 + Math.floor(seeded(i * 7) * 86);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.beginPath();
      ctx.ellipse(seeded(i * 3) * w, seeded(i * 11) * h, 10 + seeded(i * 5) * 28, 2 + seeded(i * 9) * 3, 0, 0, Math.PI * 2);
      ctx.fill();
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
const worldTexCache = new Map<string, THREE.CanvasTexture>();

function getOrCacheWorldTex(key: string, build: () => THREE.CanvasTexture): THREE.CanvasTexture {
  const existing = worldTexCache.get(key);
  if (existing) return existing;
  const tex = build();
  tex.userData.sharedAsset = true;
  worldTexCache.set(key, tex);
  return tex;
}

export function createBarkTexture(maxAnisotropy: number, darkHex = '#462b19', lightHex = '#754e32'): THREE.CanvasTexture {
  return getOrCacheWorldTex(`bark:${darkHex}:${lightHex}`, () => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = darkHex;
    ctx.fillRect(0, 0, 512, 512);

    // Deep vertical furrowed bark ridges with layered highlight edges & shadow fissures
    for (let i = 0; i < 190; i++) {
      const x = seeded(i * 5.3) * 512;
      const y = seeded(i * 7.7) * 512;
      const w = 6 + seeded(i * 11.1) * 16;
      const h = 48 + seeded(i * 13.3) * 145;
      ctx.fillStyle = i % 3 === 0 ? lightHex : i % 3 === 1 ? '#5c3a23' : 'rgba(18, 9, 4, 0.58)';
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 3);
      ctx.fill();
      if (i % 4 === 0) {
        ctx.fillStyle = 'rgba(218, 178, 132, 0.16)';
        ctx.fillRect(x + 1, y + 3, 2, h - 6);
      }
    }
    // Subtle dark fissures & tiny mossy/lichen flecks
    for (let i = 0; i < 65; i++) {
      ctx.strokeStyle = 'rgba(14, 7, 3, 0.72)';
      ctx.lineWidth = 2 + seeded(i * 3.1) * 2.5;
      const fx = seeded(i * 17.9) * 512;
      const fy = seeded(i * 23.1) * 512;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(fx + (seeded(i) - 0.5) * 12, fy + 40, fx + (seeded(i + 1) - 0.5) * 10, fy + 85);
      ctx.stroke();
    }
    for (let i = 0; i < 28; i++) {
      ctx.fillStyle = 'rgba(84, 118, 68, 0.28)';
      ctx.beginPath();
      ctx.ellipse(seeded(i * 31) * 512, seeded(i * 37) * 512, 5 + seeded(i * 41) * 9, 3 + seeded(i * 43) * 5, seeded(i), 0, Math.PI * 2);
      ctx.fill();
    }
    return configureTexture(canvas, 2, 3, maxAnisotropy, true);
  });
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
  return getOrCacheWorldTex(`ground:${theme}`, () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d')!;
    const size = 1024;

    const palette: Record<RaceThemeId, [string, string, string]> = {
      polarbear: ['#d4f0ff', '#7ac7f0', '#ffffff'],
      penguin: ['#b8ecff', '#62c4f5', '#ffffff'],
      snowman: ['#e0f2ff', '#a2d0f2', '#ffffff'],
      gingerbread: ['#efba7c', '#c67d39', '#ffecd2'],
      elf: ['#a0e0d0', '#4eb39a', '#e8faf5'],
      donkey: ['#d46c2a', '#963b0d', '#f5a552'],
      santa: ['#d8effe', '#94c9f8', '#ffffff'],
      sleigh: ['#f2d2db', '#d198ac', '#fff5f8'],
      caroler: ['#bdd6f5', '#7ea3d4', '#eef5ff'],
      turkey: ['#dcebfb', '#9ab8dc', '#ffffff'],
      gifts: ['#d4a4f5', '#9650d6', '#f8ebff'],
      candy: ['#ffa3c4', '#db5484', '#fff2f7'],
      reindeer: ['#9de0ff', '#48a4e4', '#e8f9ff'],
      tree: ['#72cf9f', '#278f60', '#dffced'],
      cake: ['#ffa4cd', '#d84a91', '#fff2f8'],
      train: ['#c8e4fc', '#82b6e6', '#ffffff'],
      market: ['#e8cbc7', '#bd7e78', '#fff4f1'],
      nutcracker: ['#d6e2f2', '#9fb4d1', '#f6f9ff'],
      unicorn: ['#3bc453', '#1e8c33', '#96f07e'],
      duck: ['#35ad38', '#1a7520', '#84e352'],
      car: ['#1b5a34', '#0e331e', '#2f824e'],
    };

    const [base, dark, light] = palette[theme];
    const isGrass = theme === 'unicorn' || theme === 'duck' || theme === 'car';
    const isDesert = theme === 'donkey';
    const isSnow = !isGrass && !isDesert && theme !== 'gingerbread' && theme !== 'candy' && theme !== 'cake';

    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    // Broad organic tonal patches for natural non-repeating macro breakup
    for (let i = 0; i < 420; i++) {
      const cx = seeded(i * 3.3) * size;
      const cy = seeded(i * 7.1) * size;
      const rx = 38 + seeded(i * 5.7) * 110;
      const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
      rg.addColorStop(0, i % 2 === 0 ? light : dark);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, rx * (0.4 + seeded(i * 11.3) * 0.45), seeded(i * 13.7) * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    if (isGrass) {
      // Crisp individual painted grass blade clusters across the meadow floor
      for (let i = 0; i < 5200; i++) {
        const x = seeded(i * 11.7) * size;
        const y = seeded(i * 17.3) * size;
        const len = 6 + seeded(i * 5.1) * 12;
        const lean = (seeded(i * 9.3) - 0.5) * 6;
        ctx.strokeStyle = i % 3 === 0 ? 'rgba(178,242,102,0.42)' : i % 3 === 1 ? 'rgba(20,72,26,0.34)' : 'rgba(62,150,58,0.32)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + lean * 0.5, y - len * 0.5, x + lean, y - len);
        ctx.stroke();
      }
    } else if (isDesert) {
      // Layered wind-swept sandstone ripples & grit
      for (let y = 0; y < size; y += 16) {
        ctx.strokeStyle = y % 32 === 0 ? 'rgba(255,212,150,0.22)' : 'rgba(110,40,8,0.2)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let x = 0; x <= size; x += 32) {
          const wy = y + Math.sin(x * 0.018 + y * 0.05) * 9;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
    } else if (isSnow) {
      // Wind-carved sastrugi drift streaks & diamond ice-crystal sparkle glints
      for (let i = 0; i < 320; i++) {
        const sx = seeded(i * 9.7) * size;
        const sy = seeded(i * 13.1) * size;
        const len = 50 + seeded(i * 4.3) * 160;
        const g = ctx.createLinearGradient(sx, sy, sx + len, sy + 14);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.5, i % 2 === 0 ? 'rgba(255,255,255,0.42)' : 'rgba(105,155,205,0.18)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 4 + seeded(i * 6.7) * 9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx + len * 0.5, sy - 10, sx + len, sy + 12);
        ctx.stroke();
      }
      for (let i = 0; i < 950; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillRect(seeded(i * 19.3) * size, seeded(i * 29.7) * size, 2.2, 2.2);
      }
    }

    // Fine mineral micro-grain so close-up terrain stays crisp
    for (let i = 0; i < 4200; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(16,24,38,0.1)';
      ctx.fillRect(seeded(i * 17.1) * size, seeded(i * 23.9) * size, 2.2, 2.2);
    }

    return configureTexture(canvas, 20, 14, maxAnisotropy, true);
  });
}

export function createGroundBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCacheWorldTex('groundBump', () => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(2, 2);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 640; i++) {
      const v = 74 + Math.floor(seeded(i * 5) * 120);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.globalAlpha = 0.42;
      ctx.beginPath();
      ctx.ellipse(
        seeded(i * 3) * 256,
        seeded(i * 7) * 256,
        6 + seeded(i * 9) * 24,
        3 + seeded(i * 11) * 11,
        seeded(i * 13) * Math.PI,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    return configureTexture(canvas, 20, 14, maxAnisotropy, false);
  });
}

export function createGroundNormalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return getOrCacheWorldTex('groundNormal', () => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 560; i++) {
      const v = 64 + Math.floor(seeded(i * 5) * 136);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.globalAlpha = 0.4;
      ctx.beginPath();
      ctx.ellipse(
        seeded(i * 3) * 256,
        seeded(i * 7) * 256,
        5 + seeded(i * 9) * 20,
        2.5 + seeded(i * 11) * 9,
        seeded(i * 13) * Math.PI,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 1600; i++) {
      const v = 88 + Math.floor(seeded(i * 19) * 92);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(seeded(i * 11) * 256, seeded(i * 29) * 256, 1.5, 1.5);
    }
    const normalCanvas = buildNormalCanvasFromHeight(canvas, 2.5);
    return configureTexture(normalCanvas, 20, 14, maxAnisotropy, false);
  });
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
  g.addColorStop(0, 'rgba(255,255,255,0.26)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.03)');
  g.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Crisp checkered racing end-caps for instant broadcast sports readability
  const sq = 24;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 2; col++) {
      const dark = (row + col) % 2 === 0;
      ctx.fillStyle = dark ? '#141923' : '#fff8eb';
      ctx.fillRect(14 + col * sq, row * sq, sq, sq);
      ctx.fillRect(canvas.width - 14 - (2 - col) * sq, row * sq, sq, sq);
    }
  }

  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 12;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,248,220,0.72)';
  ctx.strokeRect(68, 22, canvas.width - 136, canvas.height - 44);

  const upper = text.toUpperCase();
  let fontSize = upper.length > 18 ? 64 : upper.length > 12 ? 78 : 96;
  ctx.font = `900 ${fontSize}px "Outfit", "Plus Jakarta Sans", system-ui, sans-serif`;
  const maxTextW = canvas.width - 180;
  while (fontSize > 44 && ctx.measureText(upper).width > maxTextW) {
    fontSize -= 4;
    ctx.font = `900 ${fontSize}px "Outfit", "Plus Jakarta Sans", system-ui, sans-serif`;
  }

  ctx.fillStyle = textHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.58)';
  ctx.shadowBlur = 12;
  ctx.fillText(upper, canvas.width / 2, canvas.height / 2 + 3, maxTextW);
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

/** Ultra-crisp HD atmospheric sky dome with Rayleigh horizon scattering, wispy cirrus, layered cumulus, aurora glow & Milky Way stars */
export function createSkyDomeTexture(topHex: string, horizonHex: string, isNight: boolean): THREE.CanvasTexture {
  return getOrCacheWorldTex(`sky:${topHex}:${horizonHex}:${isNight ? 'n' : 'd'}`, () => {
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d')!;
    const w = 2048;
    const h = 1024;

    const topCol = new THREE.Color(topHex);
    const horCol = new THREE.Color(horizonHex);
    const midCol = topCol.clone().lerp(horCol, 0.42);
    const glowBand = horCol.clone().lerp(new THREE.Color(isNight ? '#4468a8' : '#fff0cf'), isNight ? 0.16 : 0.28);

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, `#${topCol.clone().multiplyScalar(isNight ? 0.72 : 0.88).getHexString()}`);
    grad.addColorStop(0.22, topHex);
    grad.addColorStop(0.37, `#${midCol.getHexString()}`);
    grad.addColorStop(0.47, `#${glowBand.getHexString()}`);
    grad.addColorStop(0.53, horizonHex);
    grad.addColorStop(1, `#${horCol.clone().multiplyScalar(0.8).getHexString()}`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (isNight) {
      // Diagonal Milky Way nebula band + subtle atmospheric aurora curtains
      ctx.save();
      ctx.translate(w * 0.48, h * 0.24);
      ctx.rotate(-0.22);
      const mwGrad = ctx.createLinearGradient(0, -160, 0, 160);
      mwGrad.addColorStop(0, 'rgba(130,175,255,0)');
      mwGrad.addColorStop(0.45, 'rgba(155,195,255,0.18)');
      mwGrad.addColorStop(0.55, 'rgba(195,180,255,0.15)');
      mwGrad.addColorStop(1, 'rgba(130,175,255,0)');
      ctx.fillStyle = mwGrad;
      ctx.fillRect(-1300, -160, 2600, 320);
      ctx.restore();

      const starTints = ['255,250,238', '205,232,255', '255,226,176', '238,215,255', '255,255,255'];
      for (let i = 0; i < 1250; i++) {
        const x = seeded(i * 3.1) * w;
        const y = seeded(i * 7.3) * (h * 0.48);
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

      // Luminous full moon with craters & soft atmospheric halo
      const mx = 1360;
      const my = 248;
      const halo = ctx.createRadialGradient(mx, my, 24, mx, my, 160);
      halo.addColorStop(0, 'rgba(255,248,220,0.72)');
      halo.addColorStop(0.24, 'rgba(186,218,255,0.24)');
      halo.addColorStop(1, 'rgba(186,218,255,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(mx, my, 160, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff9e6';
      ctx.beginPath();
      ctx.arc(mx, my, 42, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(186,182,168,0.24)';
      for (const [ox, oy, rr] of [[-12, -10, 11], [14, -4, 9], [-6, 14, 13], [11, 16, 7], [-18, 4, 6]]) {
        ctx.beginPath();
        ctx.arc(mx + ox, my + oy, rr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Moon-lit drifting cirrus clouds
      for (let i = 0; i < 16; i++) {
        const cx = seeded(i * 11.3) * w;
        const cy = 245 + seeded(i * 17.7) * 165;
        const count = 4 + Math.floor(seeded(i * 5.9) * 3);
        for (let p = 0; p < count; p++) {
          const px = cx + (p - count * 0.5) * 48;
          const py = cy - Math.sin((p / Math.max(1, count - 1)) * Math.PI) * 20 + (seeded(i * 7 + p) - 0.5) * 10;
          const rx = 44 + seeded(i * 19 + p * 3) * 42;
          const ry = 13 + seeded(i * 23 + p * 5) * 13;
          const cg = ctx.createLinearGradient(px, py - ry, px, py + ry);
          cg.addColorStop(0, 'rgba(202,226,255,0.24)');
          cg.addColorStop(0.55, 'rgba(85,112,165,0.17)');
          cg.addColorStop(1, 'rgba(30,45,82,0)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      // Radiant daytime sun + wide warm Mie horizon scatter band
      const sx = 1280;
      const sy = 278;
      const wideScatter = ctx.createRadialGradient(sx, sy + 60, 20, sx, sy + 40, 520);
      wideScatter.addColorStop(0, 'rgba(255,246,214,0.34)');
      wideScatter.addColorStop(0.45, 'rgba(255,224,168,0.14)');
      wideScatter.addColorStop(1, 'rgba(255,224,168,0)');
      ctx.fillStyle = wideScatter;
      ctx.beginPath();
      ctx.arc(sx, sy + 40, 520, 0, Math.PI * 2);
      ctx.fill();

      const sunHalo = ctx.createRadialGradient(sx, sy, 18, sx, sy, 175);
      sunHalo.addColorStop(0, 'rgba(255,253,238,0.98)');
      sunHalo.addColorStop(0.24, 'rgba(255,234,168,0.38)');
      sunHalo.addColorStop(0.65, 'rgba(255,222,150,0.08)');
      sunHalo.addColorStop(1, 'rgba(255,222,150,0)');
      ctx.fillStyle = sunHalo;
      ctx.beginPath();
      ctx.arc(sx, sy, 175, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fffef2';
      ctx.beginPath();
      ctx.arc(sx, sy, 44, 0, Math.PI * 2);
      ctx.fill();

      // Delicate upper-altitude wind-swept cirrus streaks for real sky depth
      for (let i = 0; i < 20; i++) {
        const cx = seeded(i * 19.7) * w;
        const cy = 95 + seeded(i * 29.3) * 140;
        const len = 180 + seeded(i * 13.9) * 260;
        const cg = ctx.createLinearGradient(cx - len * 0.5, cy, cx + len * 0.5, cy);
        cg.addColorStop(0, 'rgba(255,255,255,0)');
        cg.addColorStop(0.5, 'rgba(255,255,255,0.28)');
        cg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = cg;
        ctx.lineWidth = 6 + seeded(i * 7.1) * 12;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - len * 0.5, cy + 8);
        ctx.quadraticCurveTo(cx, cy - 12, cx + len * 0.5, cy + 4);
        ctx.stroke();
      }

      // Sculpted layered cumulus cloud decks with sunlit rims & cool bellies
      const drawCumulus = (baseX: number, baseY: number, scale: number, seedBase: number) => {
        const puffs = 7;
        for (let p = 0; p < puffs; p++) {
          const u = p / (puffs - 1);
          const px = baseX + (u - 0.5) * 210 * scale;
          const py = baseY + 13 * scale;
          const rx = (34 + Math.sin(u * Math.PI) * 36) * scale;
          const ry = (15 + Math.sin(u * Math.PI) * 12) * scale;
          const sg = ctx.createRadialGradient(px, py - ry * 0.2, 2, px, py, Math.max(rx, ry));
          sg.addColorStop(0, 'rgba(164,194,228,0.68)');
          sg.addColorStop(0.75, 'rgba(182,208,236,0.34)');
          sg.addColorStop(1, 'rgba(182,208,236,0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        for (let p = 0; p < puffs + 1; p++) {
          const u = p / puffs;
          const arch = Math.sin(u * Math.PI);
          const px = baseX + (u - 0.5) * 196 * scale + (seeded(seedBase + p * 7) - 0.5) * 18 * scale;
          const py = baseY - arch * (28 + seeded(seedBase + p * 11) * 22) * scale;
          const r = (24 + arch * 30 + seeded(seedBase + p * 5) * 13) * scale;
          const cg = ctx.createRadialGradient(px - r * 0.16, py - r * 0.25, r * 0.08, px, py, r);
          cg.addColorStop(0, 'rgba(255,255,255,0.97)');
          cg.addColorStop(0.6, 'rgba(248,251,255,0.88)');
          cg.addColorStop(1, 'rgba(222,235,250,0)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      for (let i = 0; i < 16; i++) {
        const cx = seeded(i * 6.3 + 1.1) * w;
        const cy = 205 + seeded(i * 9.7 + 2.3) * 185;
        const sc = 0.7 + seeded(i * 13.1 + 0.7) * 0.74;
        drawCumulus(cx, cy, sc, i * 37);
        if (cx < 240) drawCumulus(cx + w, cy, sc, i * 37);
        if (cx > w - 240) drawCumulus(cx - w, cy, sc, i * 37);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.needsUpdate = true;
    return tex;
  });
}

/**
 * Paired 512x512 realistic wood texture set (long fibers, cathedral growth rings, knots & plank bevels).
 */
export function createWoodTexturePair(
  baseHex: string,
  maxAnisotropy: number,
  style: 'plank' | 'timber' | 'polished' = 'timber'
): TactileTextureSet {
  const key = `wood:${baseHex}:${style}`;
  const cached = tactileTexCache.get(key);
  if (cached) return cached;

  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size; albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const heightC = document.createElement('canvas');
  heightC.width = size; heightC.height = size;
  const hCtx = heightC.getContext('2d')!;
  const roughC = document.createElement('canvas');
  roughC.width = size; roughC.height = size;
  const rCtx = roughC.getContext('2d')!;

  const base = new THREE.Color(baseHex);
  const darkHex = `#${base.clone().multiplyScalar(0.58).getHexString()}`;
  const midDarkHex = `#${base.clone().multiplyScalar(0.78).getHexString()}`;
  const lightHex = `#${base.clone().lerp(new THREE.Color('#e8c492'), 0.28).getHexString()}`;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#848484';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = style === 'polished' ? '#626262' : style === 'plank' ? '#bcbcbc' : '#dcdcdc';
  rCtx.fillRect(0, 0, size, size);

  const planks = style === 'plank' ? 4 : style === 'timber' ? 2 : 1;
  const plankH = size / planks;
  for (let p = 0; p < planks; p++) {
    const py = p * plankH;
    const toneShift = (seeded(p * 17.3 + 2.1) - 0.5) * 0.14;
    const pCol = base.clone().offsetHSL(toneShift * 0.04, toneShift * 0.12, toneShift);
    ctx.fillStyle = `#${pCol.getHexString()}`;
    ctx.fillRect(0, py, size, plankH);

    // Cathedral grain rings warped horizontally across each board
    const knotX = (0.18 + seeded(p * 31.7) * 0.64) * size;
    const knotY = py + (0.28 + seeded(p * 19.9) * 0.44) * plankH;
    for (let g = 0; g < 68; g++) {
      const gy = py + (g / 68) * plankH;
      const isDark = g % 3 === 0;
      ctx.strokeStyle = isDark ? midDarkHex : lightHex;
      ctx.globalAlpha = isDark ? 0.36 : 0.16;
      ctx.lineWidth = 1.6 + seeded(p * 91 + g * 5.7) * 2.8;
      hCtx.strokeStyle = isDark ? '#585858' : '#a8a8a8';
      hCtx.lineWidth = 2.0;
      rCtx.strokeStyle = isDark ? (style === 'polished' ? '#929292' : '#efefef') : (style === 'polished' ? '#484848' : '#9c9c9c');
      rCtx.lineWidth = 2.0;

      ctx.beginPath(); hCtx.beginPath(); rCtx.beginPath();
      for (let x = 0; x <= size; x += 16) {
        const dx = x - knotX;
        const dy = gy - knotY;
        const dist = Math.hypot(dx * 0.45, dy);
        const warp = Math.exp(-dist * 0.032) * (dy >= 0 ? 1 : -1) * 18;
        const wave = Math.sin(x * 0.015 + g * 0.4 + p * 2.1) * 4.2 + warp;
        if (x === 0) {
          ctx.moveTo(x, gy + wave); hCtx.moveTo(x, gy + wave); rCtx.moveTo(x, gy + wave);
        } else {
          ctx.lineTo(x, gy + wave); hCtx.lineTo(x, gy + wave); rCtx.lineTo(x, gy + wave);
        }
      }
      ctx.stroke(); hCtx.stroke(); rCtx.stroke();
    }
    ctx.globalAlpha = 1;

    // Tactile wood knot
    ctx.fillStyle = darkHex;
    ctx.beginPath(); ctx.ellipse(knotX, knotY, 16, 7.5, 0.08, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = lightHex; ctx.globalAlpha = 0.25; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1;
    hCtx.fillStyle = '#383838';
    hCtx.beginPath(); hCtx.ellipse(knotX, knotY, 16, 7.5, 0.08, 0, Math.PI * 2); hCtx.fill();

    // Fine long wood fiber scratches
    for (let s = 0; s < 140; s++) {
      const sy = py + seeded(p * 131 + s * 7.1) * plankH;
      const sx = seeded(p * 61 + s * 3.9) * size;
      const sl = 24 + seeded(s * 11.3) * 120;
      ctx.fillStyle = s % 2 === 0 ? 'rgba(255,232,196,0.09)' : 'rgba(20,10,4,0.16)';
      ctx.fillRect(sx, sy, sl, 1.4);
      hCtx.fillStyle = s % 2 === 0 ? '#989898' : '#646464';
      hCtx.fillRect(sx, sy, sl, 1.4);
    }

    // Plank seam bevel groove
    if (planks > 1) {
      ctx.fillStyle = 'rgba(18, 10, 4, 0.72)';
      ctx.fillRect(0, py, size, 4);
      ctx.fillStyle = 'rgba(255, 224, 180, 0.14)';
      ctx.fillRect(0, py + 4, size, 2);
      hCtx.fillStyle = '#181818';
      hCtx.fillRect(0, py, size, 5);
      rCtx.fillStyle = '#f8f8f8';
      rCtx.fillRect(0, py, size, 5);
    }
  }

  const normalCanvas = buildNormalCanvasFromHeight(heightC, style === 'polished' ? 2.2 : 3.6);
  const set: TactileTextureSet = {
    map: configureTexture(albedo, 1, 1, maxAnisotropy, true),
    normalMap: configureTexture(normalCanvas, 1, 1, maxAnisotropy, false),
    roughnessMap: configureTexture(roughC, 1, 1, maxAnisotropy, false),
  };
  tactileTexCache.set(key, markSharedTactile(set));
  return set;
}

/**
 * Paired 512x512 deeply furrowed bark texture set with Sobel normal & fissure roughness relief.
 */
export function createBarkTexturePair(
  maxAnisotropy: number,
  darkHex = '#462b19',
  lightHex = '#7c5335'
): TactileTextureSet {
  const key = `barkPair:${darkHex}:${lightHex}`;
  const cached = tactileTexCache.get(key);
  if (cached) return cached;

  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size; albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const heightC = document.createElement('canvas');
  heightC.width = size; heightC.height = size;
  const hCtx = heightC.getContext('2d')!;
  const roughC = document.createElement('canvas');
  roughC.width = size; roughC.height = size;
  const rCtx = roughC.getContext('2d')!;

  ctx.fillStyle = darkHex; ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#282828'; hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#f2f2f2'; rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 240; i++) {
    const x = seeded(i * 5.3) * size;
    const y = seeded(i * 7.7) * size;
    const w = 7 + seeded(i * 11.1) * 20;
    const h = 48 + seeded(i * 13.3) * 165;
    const bright = i % 3 === 0;
    ctx.fillStyle = bright ? lightHex : i % 3 === 1 ? '#5c3a23' : 'rgba(18, 9, 4, 0.65)';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 4); ctx.fill();
    if (bright) {
      ctx.fillStyle = 'rgba(228, 186, 138, 0.2)';
      ctx.fillRect(x + 1.5, y + 4, 2.5, h - 8);
    }
    const hv = bright ? 215 : i % 3 === 1 ? 158 : 68;
    hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hCtx.beginPath(); hCtx.roundRect(x, y, w, h, 4); hCtx.fill();
    const rv = bright ? 196 : 242;
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.beginPath(); rCtx.roundRect(x, y, w, h, 4); rCtx.fill();
  }
  for (let i = 0; i < 80; i++) {
    ctx.strokeStyle = 'rgba(12, 6, 2, 0.8)';
    ctx.lineWidth = 2.2 + seeded(i * 3.1) * 2.8;
    hCtx.strokeStyle = '#0e0e0e';
    hCtx.lineWidth = 3.2;
    const fx = seeded(i * 17.9) * size;
    const fy = seeded(i * 23.1) * size;
    ctx.beginPath(); ctx.moveTo(fx, fy);
    ctx.quadraticCurveTo(fx + (seeded(i) - 0.5) * 14, fy + 44, fx + (seeded(i + 1) - 0.5) * 12, fy + 92);
    ctx.stroke();
    hCtx.beginPath(); hCtx.moveTo(fx, fy);
    hCtx.quadraticCurveTo(fx + (seeded(i) - 0.5) * 14, fy + 44, fx + (seeded(i + 1) - 0.5) * 12, fy + 92);
    hCtx.stroke();
  }
  for (let i = 0; i < 30; i++) {
    ctx.fillStyle = 'rgba(84, 122, 68, 0.34)';
    ctx.beginPath();
    ctx.ellipse(seeded(i * 31) * size, seeded(i * 37) * size, 6 + seeded(i * 41) * 10, 4 + seeded(i * 43) * 6, seeded(i), 0, Math.PI * 2);
    ctx.fill();
  }

  const normalCanvas = buildNormalCanvasFromHeight(heightC, 4.4);
  const set: TactileTextureSet = {
    map: configureTexture(albedo, 2, 3, maxAnisotropy, true),
    normalMap: configureTexture(normalCanvas, 2, 3, maxAnisotropy, false),
    roughnessMap: configureTexture(roughC, 2, 3, maxAnisotropy, false),
  };
  tactileTexCache.set(key, markSharedTactile(set));
  return set;
}

/**
 * Paired 512x512 granular dirt, stratified desert sandstone, or chiseled stone PBR texture set.
 */
export function createDirtRockTexturePair(
  kind: 'dirt' | 'sandstone' | 'stone',
  baseHex: string,
  maxAnisotropy: number
): TactileTextureSet {
  const key = `rock:${kind}:${baseHex}`;
  const cached = tactileTexCache.get(key);
  if (cached) return cached;

  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size; albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const heightC = document.createElement('canvas');
  heightC.width = size; heightC.height = size;
  const hCtx = heightC.getContext('2d')!;
  const roughC = document.createElement('canvas');
  roughC.width = size; roughC.height = size;
  const rCtx = roughC.getContext('2d')!;

  const base = new THREE.Color(baseHex);
  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080'; hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = kind === 'stone' ? '#b8b8b8' : '#e6e6e6';
  rCtx.fillRect(0, 0, size, size);

  if (kind === 'sandstone') {
    // Bold horizontal sedimentary desert strata with erosion crevices
    for (let b = 0; b < 36; b++) {
      const y = (b / 36) * size;
      const bh = 8 + seeded(b * 7.3) * 18;
      const shift = (seeded(b * 11.7) - 0.5) * 0.24;
      const col = base.clone().offsetHSL(shift * 0.06, shift * 0.14, shift);
      ctx.fillStyle = `#${col.getHexString()}`;
      hCtx.fillStyle = `rgb(${105 + Math.floor(seeded(b * 5.9) * 120)},${105 + Math.floor(seeded(b * 5.9) * 120)},${105 + Math.floor(seeded(b * 5.9) * 120)})`;
      ctx.beginPath(); hCtx.beginPath();
      ctx.moveTo(0, y); hCtx.moveTo(0, y);
      for (let x = 0; x <= size; x += 16) {
        const wy = y + Math.sin(x * 0.018 + b * 0.9) * 5;
        ctx.lineTo(x, wy); hCtx.lineTo(x, wy);
      }
      ctx.lineTo(size, y + bh); ctx.lineTo(0, y + bh); ctx.closePath(); ctx.fill();
      hCtx.lineTo(size, y + bh); hCtx.lineTo(0, y + bh); hCtx.closePath(); hCtx.fill();
      ctx.fillStyle = 'rgba(32,12,4,0.34)'; ctx.fillRect(0, y, size, 2);
      hCtx.fillStyle = '#2c2c2c'; hCtx.fillRect(0, y, size, 2.5);
    }
    // Vertical cliff fissures
    for (let f = 0; f < 45; f++) {
      const fx = seeded(f * 13.7) * size;
      const fy = seeded(f * 5.1) * size;
      const fl = 28 + seeded(f * 9.3) * 90;
      ctx.strokeStyle = 'rgba(28,12,4,0.45)'; ctx.lineWidth = 1.5 + seeded(f) * 2;
      hCtx.strokeStyle = '#181818'; hCtx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + (seeded(f * 2) - 0.5) * 14, fy + fl); ctx.stroke();
      hCtx.beginPath(); hCtx.moveTo(fx, fy); hCtx.lineTo(fx + (seeded(f * 2) - 0.5) * 14, fy + fl); hCtx.stroke();
    }
  } else if (kind === 'stone') {
    // Interlocking rough-hewn masonry blocks with deep recessed mortar
    ctx.fillStyle = '#2c3038'; ctx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#1c1c1c'; hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#f0f0f0'; rCtx.fillRect(0, 0, size, size);
    const rows = 8;
    const rh = size / rows;
    for (let r = 0; r < rows; r++) {
      const cw = 64;
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= size / cw; c++) {
        const bx = c * cw + off;
        const by = r * rh;
        const shift = (seeded(r * 31 + c * 17) - 0.5) * 0.16;
        const sCol = base.clone().offsetHSL(0, 0, shift);
        ctx.fillStyle = `#${sCol.getHexString()}`;
        ctx.beginPath(); ctx.roundRect(bx + 3, by + 3, cw - 6, rh - 6, 5); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1.5; ctx.stroke();
        const hv = 165 + Math.floor(seeded(r * 19 + c * 29) * 72);
        hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
        hCtx.beginPath(); hCtx.roundRect(bx + 3, by + 3, cw - 6, rh - 6, 5); hCtx.fill();
        const rv = 138 + Math.floor(seeded(r * 11 + c * 23) * 68);
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.beginPath(); rCtx.roundRect(bx + 3, by + 3, cw - 6, rh - 6, 5); rCtx.fill();
      }
    }
  }

  // Tactile mineral grit, clods & small pebbles for unmistakable earthy close-up look
  const gritCount = kind === 'dirt' ? 4200 : 2800;
  for (let i = 0; i < gritCount; i++) {
    const gx = seeded(i * 3.7) * size;
    const gy = seeded(i * 7.3) * size;
    const rad = i % 19 === 0 ? 3.5 + seeded(i * 5.9) * 5.5 : 0.9 + seeded(i * 2.3) * 2.1;
    const light = i % 2 === 0;
    ctx.fillStyle = light ? 'rgba(255,232,202,0.22)' : 'rgba(20,12,6,0.26)';
    ctx.beginPath(); ctx.arc(gx, gy, rad, 0, Math.PI * 2); ctx.fill();
    hCtx.fillStyle = light ? '#bdbdbd' : '#4a4a4a';
    hCtx.beginPath(); hCtx.arc(gx, gy, rad, 0, Math.PI * 2); hCtx.fill();
    if (i % 19 === 0 && kind === 'stone') {
      rCtx.fillStyle = '#7c7c7c';
      rCtx.beginPath(); rCtx.arc(gx, gy, rad, 0, Math.PI * 2); rCtx.fill();
    }
  }

  const normalCanvas = buildNormalCanvasFromHeight(heightC, kind === 'stone' ? 4.4 : 3.9);
  const set: TactileTextureSet = {
    map: configureTexture(albedo, 2, 2, maxAnisotropy, true),
    normalMap: configureTexture(normalCanvas, 2, 2, maxAnisotropy, false),
    roughnessMap: configureTexture(roughC, 2, 2, maxAnisotropy, false),
  };
  tactileTexCache.set(key, markSharedTactile(set));
  return set;
}

/**
 * Paired 512x512 layered directional animal fur texture set (roots, overlapping soft hair tufts, guard hairs & normal sheen).
 */
export function createFurTexturePair(
  baseHex: string,
  tipHex: string,
  maxAnisotropy: number
): TactileTextureSet {
  const key = `fur:${baseHex}:${tipHex}`;
  const cached = tactileTexCache.get(key);
  if (cached) return cached;

  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size; albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const heightC = document.createElement('canvas');
  heightC.width = size; heightC.height = size;
  const hCtx = heightC.getContext('2d')!;
  const roughC = document.createElement('canvas');
  roughC.width = size; roughC.height = size;
  const rCtx = roughC.getContext('2d')!;

  const base = new THREE.Color(baseHex);
  const rootHex = `#${base.clone().multiplyScalar(0.68).getHexString()}`;
  const tipCol = new THREE.Color(tipHex);

  ctx.fillStyle = rootHex; ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#363636'; hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d4d4d4'; rCtx.fillRect(0, 0, size, size);

  // Paint thousands of overlapping tapered directional fur hairs (dark root -> bright silky tip)
  for (let i = 0; i < 4200; i++) {
    const hx = seeded(i * 4.3 + 0.5) * size;
    const hy = seeded(i * 8.1 + 0.2) * size;
    const len = 18 + seeded(i * 5.7) * 28;
    const sway = (seeded(i * 11.3) - 0.5) * 14;
    const w = 1.4 + seeded(i * 3.1) * 2.2;
    const isGuard = i % 7 === 0;
    const blendCol = base.clone().lerp(tipCol, isGuard ? 0.78 : 0.22 + seeded(i * 2.9) * 0.42);
    const tip = `#${blendCol.getHexString()}`;

    const grad = ctx.createLinearGradient(hx, hy, hx + sway, hy + len);
    grad.addColorStop(0, rootHex);
    grad.addColorStop(0.6, `#${base.getHexString()}`);
    grad.addColorStop(1, tip);
    ctx.strokeStyle = grad;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.quadraticCurveTo(hx + sway * 0.4, hy + len * 0.55, hx + sway, hy + len);
    ctx.stroke();

    const hg = hCtx.createLinearGradient(hx, hy, hx + sway, hy + len);
    hg.addColorStop(0, '#444444');
    hg.addColorStop(0.75, '#dadada');
    hg.addColorStop(1, '#fafafa');
    hCtx.strokeStyle = hg;
    hCtx.lineWidth = w + 0.8;
    hCtx.lineCap = 'round';
    hCtx.beginPath();
    hCtx.moveTo(hx, hy);
    hCtx.quadraticCurveTo(hx + sway * 0.4, hy + len * 0.55, hx + sway, hy + len);
    hCtx.stroke();

    rCtx.strokeStyle = isGuard ? '#848484' : '#c8c8c8';
    rCtx.lineWidth = w;
    rCtx.beginPath();
    rCtx.moveTo(hx, hy);
    rCtx.quadraticCurveTo(hx + sway * 0.4, hy + len * 0.55, hx + sway, hy + len);
    rCtx.stroke();
  }

  const normalCanvas = buildNormalCanvasFromHeight(heightC, 3.8);
  const set: TactileTextureSet = {
    map: configureTexture(albedo, 2, 2, maxAnisotropy, true),
    normalMap: configureTexture(normalCanvas, 2, 2, maxAnisotropy, false),
    roughnessMap: configureTexture(roughC, 2, 2, maxAnisotropy, false),
  };
  tactileTexCache.set(key, markSharedTactile(set));
  return set;
}

/**
 * Paired 512x512 combed human hair strand texture set (with directional shine & crisp normal grooves).
 * Use white/light baseHex when tinting per-instance via InstancedMesh.setColorAt!
 */
export function createHairTexturePair(baseHex: string, maxAnisotropy: number): TactileTextureSet {
  const key = `hair:${baseHex}`;
  const cached = tactileTexCache.get(key);
  if (cached) return cached;

  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size; albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const heightC = document.createElement('canvas');
  heightC.width = size; heightC.height = size;
  const hCtx = heightC.getContext('2d')!;
  const roughC = document.createElement('canvas');
  roughC.width = size; roughC.height = size;
  const rCtx = roughC.getContext('2d')!;

  const base = new THREE.Color(baseHex);
  const darkHex = `#${base.clone().multiplyScalar(0.68).getHexString()}`;
  const hiHex = `#${base.clone().lerp(new THREE.Color('#ffffff'), 0.28).getHexString()}`;

  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#707070'; hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#848484'; rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 640; i++) {
    const x = (i / 640) * size + (seeded(i * 3.1) - 0.5) * 4;
    const waveAmp = 5 + seeded(i * 5.7) * 8;
    const phase = seeded(i * 9.3) * Math.PI * 2;
    const isHi = i % 5 === 0;
    const isDk = i % 4 === 1;
    ctx.strokeStyle = isHi ? hiHex : isDk ? darkHex : baseHex;
    ctx.lineWidth = isHi ? 2.2 : 2.6;
    ctx.globalAlpha = isHi ? 0.72 : 0.65;
    hCtx.strokeStyle = isHi ? '#ececec' : isDk ? '#363636' : '#969696';
    hCtx.lineWidth = 2.4;
    rCtx.strokeStyle = isHi ? '#464646' : isDk ? '#a8a8a8' : '#7a7a7a';
    rCtx.lineWidth = 2.4;

    ctx.beginPath(); hCtx.beginPath(); rCtx.beginPath();
    for (let y = 0; y <= size; y += 24) {
      const ox = Math.sin(y * 0.022 + phase) * waveAmp;
      if (y === 0) {
        ctx.moveTo(x + ox, y); hCtx.moveTo(x + ox, y); rCtx.moveTo(x + ox, y);
      } else {
        ctx.lineTo(x + ox, y); hCtx.lineTo(x + ox, y); rCtx.lineTo(x + ox, y);
      }
    }
    ctx.stroke(); hCtx.stroke(); rCtx.stroke();
  }
  ctx.globalAlpha = 1;

  // Soft horizontal anisotropic sheen band across the crown
  const shine = ctx.createLinearGradient(0, size * 0.25, 0, size * 0.65);
  shine.addColorStop(0, 'rgba(255,255,255,0)');
  shine.addColorStop(0.5, 'rgba(255,255,255,0.22)');
  shine.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = shine;
  ctx.fillRect(0, size * 0.25, size, size * 0.4);

  const normalCanvas = buildNormalCanvasFromHeight(heightC, 3.6);
  const set: TactileTextureSet = {
    map: configureTexture(albedo, 1, 1, maxAnisotropy, true),
    normalMap: configureTexture(normalCanvas, 1, 1, maxAnisotropy, false),
    roughnessMap: configureTexture(roughC, 1, 1, maxAnisotropy, false),
  };
  tactileTexCache.set(key, markSharedTactile(set));
  return set;
}

/**
 * Paired 512x512 hard-boiled glossy candy swirl texture set (spiral lollipop face or twisted candy cane).
 */
export function createCandySwirlTexturePair(
  colorA: string,
  colorB: string,
  maxAnisotropy: number,
  spiral = true
): TactileTextureSet {
  const key = `candy:${colorA}:${colorB}:${spiral ? 'sp' : 'st'}`;
  const cached = tactileTexCache.get(key);
  if (cached) return cached;

  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size; albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const heightC = document.createElement('canvas');
  heightC.width = size; heightC.height = size;
  const hCtx = heightC.getContext('2d')!;
  const roughC = document.createElement('canvas');
  roughC.width = size; roughC.height = size;
  const rCtx = roughC.getContext('2d')!;

  ctx.fillStyle = colorB; ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#888888'; hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#141414'; rCtx.fillRect(0, 0, size, size); // mirror-slick boiled sugar glaze

  if (spiral) {
    // True multi-arm glossy Archimedean swirl for giant lollipops & peppermint discs!
    const img = ctx.createImageData(size, size);
    const hImg = hCtx.createImageData(size, size);
    const cA = new THREE.Color(colorA);
    const cB = new THREE.Color(colorB);
    const cx = size * 0.5;
    const cy = size * 0.5;
    const arms = 6;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = (x - cx) / cx;
        const dy = (y - cy) / cy;
        const r = Math.hypot(dx, dy);
        const theta = Math.atan2(dy, dx);
        const phase = theta * arms + r * 14.0;
        const wave = Math.sin(phase);
        const t = THREE.MathUtils.smoothstep(wave, -0.18, 0.18);
        const ridge = 0.5 + 0.5 * Math.cos(phase * 0.5);
        const sugarEdge = Math.exp(-Math.pow(wave * 5, 2)) * 0.25;

        const cr = (cB.r * (1 - t) + cA.r * t) * (1 - sugarEdge * 0.2) + sugarEdge * 0.35;
        const cg = (cB.g * (1 - t) + cA.g * t) * (1 - sugarEdge * 0.2) + sugarEdge * 0.35;
        const cb = (cB.b * (1 - t) + cA.b * t) * (1 - sugarEdge * 0.2) + sugarEdge * 0.35;

        const idx = (y * size + x) * 4;
        img.data[idx] = Math.min(255, Math.round(cr * 255));
        img.data[idx + 1] = Math.min(255, Math.round(cg * 255));
        img.data[idx + 2] = Math.min(255, Math.round(cb * 255));
        img.data[idx + 3] = 255;

        const hv = Math.round((0.36 + 0.54 * ridge + (t * 0.08)) * 255);
        hImg.data[idx] = hv; hImg.data[idx + 1] = hv; hImg.data[idx + 2] = hv; hImg.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    hCtx.putImageData(hImg, 0, 0);
  } else {
    // Pulled diagonal candy-cane twist with rounded sugar ridges
    for (let x = -size; x < size * 2; x += 64) {
      ctx.fillStyle = colorA;
      ctx.beginPath();
      ctx.moveTo(x, 0); ctx.lineTo(x + 30, 0);
      ctx.lineTo(x + 30 + size, size); ctx.lineTo(x + size, size);
      ctx.closePath(); ctx.fill();

      // Subtle glossy highlight ribbon down each pulled sugar stripe
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x + 15, 0); ctx.lineTo(x + 15 + size, size); ctx.stroke();

      hCtx.fillStyle = '#cfcfcf';
      hCtx.beginPath();
      hCtx.moveTo(x, 0); hCtx.lineTo(x + 30, 0);
      hCtx.lineTo(x + 30 + size, size); hCtx.lineTo(x + size, size);
      hCtx.closePath(); hCtx.fill();
    }
  }

  // Tiny sugar-crystal specular flecks
  for (let i = 0; i < 420; i++) {
    const sx = seeded(i * 7.1) * size;
    const sy = seeded(i * 13.7) * size;
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(sx, sy, 2, 2);
    rCtx.fillStyle = '#383838';
    rCtx.fillRect(sx, sy, 2.5, 2.5);
  }

  const normalCanvas = buildNormalCanvasFromHeight(heightC, spiral ? 2.4 : 2.1);
  const set: TactileTextureSet = {
    map: configureTexture(albedo, 1, 1, maxAnisotropy, true),
    normalMap: configureTexture(normalCanvas, 1, 1, maxAnisotropy, false),
    roughnessMap: configureTexture(roughC, 1, 1, maxAnisotropy, false),
  };
  tactileTexCache.set(key, markSharedTactile(set));
  return set;
}

/**
 * Paired 512x512 glacial ice crystal texture set (trapped air bubbles, shear fractures, frosted veins & sharp crystal normal).
 */
export function createIceTexturePair(baseHex: string, maxAnisotropy: number): TactileTextureSet {
  const key = `ice:${baseHex}`;
  const cached = tactileTexCache.get(key);
  if (cached) return cached;

  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size; albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const heightC = document.createElement('canvas');
  heightC.width = size; heightC.height = size;
  const hCtx = heightC.getContext('2d')!;
  const roughC = document.createElement('canvas');
  roughC.width = size; roughC.height = size;
  const rCtx = roughC.getContext('2d')!;

  const base = new THREE.Color(baseHex);
  const deepHex = `#${base.clone().multiplyScalar(0.55).getHexString()}`;
  const frostHex = '#f2fbff';

  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, frostHex);
  g.addColorStop(0.28, baseHex);
  g.addColorStop(0.7, deepHex);
  g.addColorStop(1, baseHex);
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#929292'; hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#202020'; rCtx.fillRect(0, 0, size, size); // mirror-slick clear glacier ice

  // Soft cloudy subsurface frost shelves
  for (let i = 0; i < 48; i++) {
    const cx = seeded(i * 5.9) * size;
    const cy = seeded(i * 11.3) * size;
    const r = 24 + seeded(i * 3.7) * 68;
    const fg = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    fg.addColorStop(0, 'rgba(240,252,255,0.44)');
    fg.addColorStop(1, 'rgba(240,252,255,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.45, seeded(i * 2.1) * Math.PI, 0, Math.PI * 2); ctx.fill();
    rCtx.fillStyle = 'rgba(180,180,180,0.42)';
    rCtx.beginPath(); rCtx.ellipse(cx, cy, r * 0.7, r * 0.3, seeded(i * 2.1) * Math.PI, 0, Math.PI * 2); rCtx.fill();
  }

  // Deep internal glacial shear fractures
  for (let i = 0; i < 65; i++) {
    const sx = seeded(i * 7.7) * size;
    const sy = seeded(i * 13.1) * size;
    const mx = sx + (seeded(i * 3.3) - 0.5) * 110;
    const my = sy + 24 + seeded(i * 17.9) * 85;
    const ex = mx + (seeded(i * 19.3) - 0.5) * 90;
    const ey = my + 20 + seeded(i * 23.1) * 70;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(240,252,255,0.82)' : 'rgba(6,54,104,0.48)';
    ctx.lineWidth = 1.4 + seeded(i) * 2.2;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(mx, my); ctx.lineTo(ex, ey); ctx.stroke();

    hCtx.strokeStyle = i % 2 === 0 ? '#f0f0f0' : '#262626';
    hCtx.lineWidth = 2.6;
    hCtx.beginPath(); hCtx.moveTo(sx, sy); hCtx.lineTo(mx, my); hCtx.lineTo(ex, ey); hCtx.stroke();

    rCtx.strokeStyle = '#d4d4d4';
    rCtx.lineWidth = 2.4;
    rCtx.beginPath(); rCtx.moveTo(sx, sy); rCtx.lineTo(mx, my); rCtx.lineTo(ex, ey); rCtx.stroke();
  }

  // Trapped air bubbles inside the glacier
  for (let i = 0; i < 160; i++) {
    const bx = seeded(i * 29.3) * size;
    const by = seeded(i * 37.1) * size;
    const br = 1.2 + seeded(i * 41.7) * 3.6;
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
  }

  const normalCanvas = buildNormalCanvasFromHeight(heightC, 4.0);
  const set: TactileTextureSet = {
    map: configureTexture(albedo, 1, 2, maxAnisotropy, true),
    normalMap: configureTexture(normalCanvas, 1, 2, maxAnisotropy, false),
    roughnessMap: configureTexture(roughC, 1, 2, maxAnisotropy, false),
  };
  tactileTexCache.set(key, markSharedTactile(set));
  return set;
}

/**
 * Paired 512x512 sparkling packed snow texture set (wind micro-ripples & crystalline diamond glint roughness).
 */
export function createSnowTexturePair(maxAnisotropy: number): TactileTextureSet {
  const key = 'snowSparkle:v1';
  const cached = tactileTexCache.get(key);
  if (cached) return cached;

  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size; albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const heightC = document.createElement('canvas');
  heightC.width = size; heightC.height = size;
  const hCtx = heightC.getContext('2d')!;
  const roughC = document.createElement('canvas');
  roughC.width = size; roughC.height = size;
  const rCtx = roughC.getContext('2d')!;

  ctx.fillStyle = '#f5f9ff'; ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080'; hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#dcdcdc'; rCtx.fillRect(0, 0, size, size);

  // Soft powder drifts & cool blue subsurface dimples
  for (let i = 0; i < 160; i++) {
    const cx = seeded(i * 4.7) * size;
    const cy = seeded(i * 9.1) * size;
    const r = 18 + seeded(i * 6.3) * 44;
    const sg = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
    sg.addColorStop(0, i % 2 === 0 ? 'rgba(255,255,255,0.85)' : 'rgba(190,218,248,0.28)');
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.62, seeded(i) * Math.PI, 0, Math.PI * 2); ctx.fill();

    const hg = hCtx.createRadialGradient(cx, cy, 2, cx, cy, r);
    hg.addColorStop(0, i % 2 === 0 ? 'rgba(220,220,220,0.45)' : 'rgba(65,65,65,0.35)');
    hg.addColorStop(1, 'rgba(128,128,128,0)');
    hCtx.fillStyle = hg;
    hCtx.beginPath(); hCtx.ellipse(cx, cy, r, r * 0.62, seeded(i) * Math.PI, 0, Math.PI * 2); hCtx.fill();
  }

  // Crisp granular ice crystals & bright mirror-smooth diamond glints!
  for (let i = 0; i < 2400; i++) {
    const sx = seeded(i * 11.7) * size;
    const sy = seeded(i * 17.3) * size;
    const isGlint = i % 9 === 0;
    ctx.fillStyle = isGlint ? '#ffffff' : 'rgba(176,208,242,0.22)';
    ctx.fillRect(sx, sy, isGlint ? 2.4 : 1.8, isGlint ? 2.4 : 1.8);
    hCtx.fillStyle = isGlint ? '#f8f8f8' : '#707070';
    hCtx.fillRect(sx, sy, 2, 2);
    if (isGlint) {
      rCtx.fillStyle = '#141414'; // sparkle catchlight points!
      rCtx.fillRect(sx, sy, 2.8, 2.8);
    }
  }

  const normalCanvas = buildNormalCanvasFromHeight(heightC, 2.6);
  const set: TactileTextureSet = {
    map: configureTexture(albedo, 2, 2, maxAnisotropy, true),
    normalMap: configureTexture(normalCanvas, 2, 2, maxAnisotropy, false),
    roughnessMap: configureTexture(roughC, 2, 2, maxAnisotropy, false),
  };
  tactileTexCache.set(key, markSharedTactile(set));
  return set;
}

/**
 * Paired 512x512 scalloped roof shingle texture set with real 3D overlap normal & snow/slate roughness.
 */
export function createShingleTexturePair(
  baseHex: string,
  snowy = true,
  maxAnisotropy = 4
): TactileTextureSet {
  const key = `shinglePair:${baseHex}:${snowy ? 's' : 'd'}`;
  const cached = tactileTexCache.get(key);
  if (cached) return cached;

  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size; albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const heightC = document.createElement('canvas');
  heightC.width = size; heightC.height = size;
  const hCtx = heightC.getContext('2d')!;
  const roughC = document.createElement('canvas');
  roughC.width = size; roughC.height = size;
  const rCtx = roughC.getContext('2d')!;

  const base = new THREE.Color(baseHex);
  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#303030'; hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#9c9c9c'; rCtx.fillRect(0, 0, size, size);

  const rows = 10;
  const cols = 10;
  const rh = size / rows;
  const cw = size / cols;
  for (let r = 0; r < rows + 1; r++) {
    const off = (r % 2) * (cw * 0.5);
    const y = r * rh;
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + off;
      const v = (seeded(r * 31 + c * 17) - 0.5) * 0.16;
      const tileCol = base.clone().offsetHSL(v * 0.08, v * 0.12, v);

      ctx.fillStyle = 'rgba(10,14,24,0.42)';
      ctx.beginPath(); ctx.moveTo(x, y + 5); ctx.lineTo(x + cw, y + 5);
      ctx.lineTo(x + cw, y + rh * 0.72 + 5);
      ctx.quadraticCurveTo(x + cw * 0.5, y + rh * 1.12 + 5, x, y + rh * 0.72 + 5);
      ctx.closePath(); ctx.fill();

      const g = ctx.createLinearGradient(x, y, x, y + rh);
      g.addColorStop(0, `#${tileCol.clone().multiplyScalar(0.8).getHexString()}`);
      g.addColorStop(0.68, `#${tileCol.getHexString()}`);
      g.addColorStop(1, `#${tileCol.clone().multiplyScalar(1.16).getHexString()}`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(x + 1, y); ctx.lineTo(x + cw - 1, y);
      ctx.lineTo(x + cw - 1, y + rh * 0.68);
      ctx.quadraticCurveTo(x + cw * 0.5, y + rh * 1.08, x + 1, y + rh * 0.68);
      ctx.closePath(); ctx.fill();

      const hg = hCtx.createLinearGradient(x, y, x, y + rh);
      hg.addColorStop(0, '#585858');
      hg.addColorStop(0.8, '#dcdcdc');
      hg.addColorStop(1, '#f4f4f4');
      hCtx.fillStyle = hg;
      hCtx.beginPath(); hCtx.moveTo(x + 1, y); hCtx.lineTo(x + cw - 1, y);
      hCtx.lineTo(x + cw - 1, y + rh * 0.68);
      hCtx.quadraticCurveTo(x + cw * 0.5, y + rh * 1.08, x + 1, y + rh * 0.68);
      hCtx.closePath(); hCtx.fill();

      if (snowy && seeded(r * 13 + c * 29) > 0.2) {
        const sg = ctx.createLinearGradient(x, y + rh * 0.55, x, y + rh * 0.98);
        sg.addColorStop(0, 'rgba(245,250,255,0)');
        sg.addColorStop(0.55, 'rgba(244,249,255,0.7)');
        sg.addColorStop(1, 'rgba(255,255,255,0.95)');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.ellipse(x + cw * 0.5, y + rh * 0.72, cw * 0.44, rh * 0.24, 0, 0, Math.PI * 2); ctx.fill();
        rCtx.fillStyle = '#d4d4d4';
        rCtx.beginPath(); rCtx.ellipse(x + cw * 0.5, y + rh * 0.72, cw * 0.44, rh * 0.24, 0, 0, Math.PI * 2); rCtx.fill();
      }
    }
  }

  const normalCanvas = buildNormalCanvasFromHeight(heightC, 4.2);
  const set: TactileTextureSet = {
    map: configureTexture(albedo, 2, 2, maxAnisotropy, true),
    normalMap: configureTexture(normalCanvas, 2, 2, maxAnisotropy, false),
    roughnessMap: configureTexture(roughC, 2, 2, maxAnisotropy, false),
  };
  tactileTexCache.set(key, markSharedTactile(set));
  return set;
}

/** Subtle 256x256 organic skin micro-pore normal map so faces look lifelike instead of flat plastic. */
export function createSkinNormalTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  return getOrCacheWorldTex('skinNormal:v1', () => {
    const size = 256;
    const heightC = document.createElement('canvas');
    heightC.width = size; heightC.height = size;
    const hCtx = heightC.getContext('2d')!;
    hCtx.fillStyle = '#808080'; hCtx.fillRect(0, 0, size, size);
    for (let i = 0; i < 3200; i++) {
      const v = 104 + Math.floor(seeded(i * 7.3) * 48);
      hCtx.fillStyle = `rgb(${v},${v},${v})`;
      hCtx.fillRect(seeded(i * 11.7) * size, seeded(i * 17.9) * size, 2, 2);
    }
    const normalCanvas = buildNormalCanvasFromHeight(heightC, 1.35);
    return configureTexture(normalCanvas, 2, 2, maxAnisotropy, false);
  });
}

/** Crisp glossy hard-candy spiral swirl texture for realistic sugar lollipops. */
export function createLollipopSwirlTexture(
  primaryHex: string,
  creamHex = '#fff9f2',
  maxAnisotropy = 4
): THREE.CanvasTexture {
  return getOrCacheWorldTex(`lollipopSwirl:${primaryHex}:${creamHex}`, () => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const cx = size * 0.5;
    const cy = size * 0.5;

    ctx.fillStyle = creamHex;
    ctx.fillRect(0, 0, size, size);

    // Sculpted Archimedes spiral ribbons alternating glossy flavor & cream sugar
    const arms = 6;
    const maxR = size * 0.52;
    for (let a = 0; a < arms; a++) {
      ctx.fillStyle = a % 2 === 0 ? primaryHex : creamHex;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      const baseAngle = (a / arms) * Math.PI * 2;
      const steps = 64;
      for (let s = 0; s <= steps; s++) {
        const f = s / steps;
        const r = f * maxR;
        const ang = baseAngle + f * Math.PI * 3.1;
        ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
      }
      for (let s = steps; s >= 0; s--) {
        const f = s / steps;
        const r = f * maxR;
        const ang = baseAngle + ((1 / arms) * Math.PI * 2) + f * Math.PI * 3.1;
        ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
      }
      ctx.closePath();
      ctx.fill();
    }

    // Subtle candy glaze sheen ring and glossy center refraction
    const sheen = ctx.createRadialGradient(cx - 58, cy - 64, 8, cx, cy, size * 0.5);
    sheen.addColorStop(0, 'rgba(255,255,255,0.44)');
    sheen.addColorStop(0.28, 'rgba(255,255,255,0.08)');
    sheen.addColorStop(0.78, 'rgba(0,0,0,0.04)');
    sheen.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = sheen;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.5, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.max(1, maxAnisotropy);
    tex.needsUpdate = true;
    return tex;
  });
}

/** Stratified sedimentary red-rock cliff normal map so canyon mesas look carved from real stone. */
export function createSandstoneNormalTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  return getOrCacheWorldTex('sandstoneNormal:v1', () => {
    const w = 512;
    const h = 256;
    const heightC = document.createElement('canvas');
    heightC.width = w;
    heightC.height = h;
    const ctx = heightC.getContext('2d')!;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);

    // Distinct horizontal sedimentary rock ledges & wind-eroded grooves
    for (let y = 0; y < h; y += 6) {
      const band = Math.floor(seeded(y * 3.7) * 85) + 80;
      ctx.fillStyle = `rgb(${band},${band},${band})`;
      ctx.fillRect(0, y, w, 4 + seeded(y * 1.9) * 5);
    }
    // Vertical erosion gullies & fractures
    for (let i = 0; i < 85; i++) {
      const x = seeded(i * 5.7) * w;
      const y = seeded(i * 8.1) * h;
      const len = 18 + seeded(i * 2.9) * 64;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(32,32,32,0.75)' : 'rgba(220,220,220,0.45)';
      ctx.lineWidth = 1.5 + seeded(i * 4.1) * 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (seeded(i * 6.3) - 0.5) * 14, y + len);
      ctx.stroke();
    }
    // Fine sandstone mineral grain
    for (let i = 0; i < 3600; i++) {
      const v = 90 + Math.floor(seeded(i * 9.3) * 80);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(seeded(i * 3.1) * w, seeded(i * 13.7) * h, 2, 2);
    }
    const normalCanvas = buildNormalCanvasFromHeight(heightC, 3.8);
    return configureTexture(normalCanvas, 2, 1, maxAnisotropy, false);
  });
}

/** Tactile wood-grain normal map so timber fences, beams, sleighs & docks read as carved wood. */
export function createWoodNormalTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  return getOrCacheWorldTex('woodNormal:v1', () => {
    const w = 512;
    const h = 256;
    const heightC = document.createElement('canvas');
    heightC.width = w;
    heightC.height = h;
    const ctx = heightC.getContext('2d')!;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 200; i++) {
      const y = seeded(i * 4.3) * h;
      const v = i % 3 === 0 ? 52 : i % 2 === 0 ? 172 : 108;
      ctx.strokeStyle = `rgba(${v},${v},${v},0.62)`;
      ctx.lineWidth = 1 + seeded(i * 2.7) * 3;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(w * 0.3, y + (seeded(i * 5) - 0.5) * 10, w * 0.7, y - (seeded(i * 7) - 0.5) * 10, w, y);
      ctx.stroke();
    }
    const normalCanvas = buildNormalCanvasFromHeight(heightC, 2.8);
    return configureTexture(normalCanvas, 3, 1, maxAnisotropy, false);
  });
}

/** Powdery packed snow normal & crystalline micro-sparkle roughness pair. */
export function createSnowSparkleTextures(maxAnisotropy = 4): { normalMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const key = 'snowSparkle:v1';
  const cached = tactileTexCache.get(key);
  if (cached) return { normalMap: cached.normalMap, roughnessMap: cached.roughnessMap };

  const size = 256;
  const heightC = document.createElement('canvas');
  heightC.width = size; heightC.height = size;
  const hCtx = heightC.getContext('2d')!;
  hCtx.fillStyle = '#808080'; hCtx.fillRect(0, 0, size, size);

  const roughC = document.createElement('canvas');
  roughC.width = size; roughC.height = size;
  const rCtx = roughC.getContext('2d')!;
  // Matte powdery base (0.88–0.95) with tiny sharp ice-crystal sparkle glints
  rCtx.fillStyle = '#e6e6e6'; rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 120; i++) {
    const cx = seeded(i * 3.7) * size;
    const cy = seeded(i * 8.3) * size;
    const r = 10 + seeded(i * 2.1) * 26;
    const g = hCtx.createRadialGradient(cx, cy, 1, cx, cy, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(195,195,195,0.45)' : 'rgba(75,75,75,0.38)');
    g.addColorStop(1, 'rgba(128,128,128,0)');
    hCtx.fillStyle = g;
    hCtx.beginPath(); hCtx.arc(cx, cy, r, 0, Math.PI * 2); hCtx.fill();
  }
  for (let i = 0; i < 950; i++) {
    const px = seeded(i * 11.1) * size;
    const py = seeded(i * 17.3) * size;
    rCtx.fillStyle = i % 11 === 0 ? '#2a2a2a' : i % 3 === 0 ? '#c8c8c8' : '#f2f2f2';
    rCtx.fillRect(px, py, i % 11 === 0 ? 1.5 : 2, i % 11 === 0 ? 1.5 : 2);
  }
  const normalCanvas = buildNormalCanvasFromHeight(heightC, 2.2);
  const normalMap = configureTexture(normalCanvas, 3, 3, maxAnisotropy, false);
  const roughnessMap = configureTexture(roughC, 3, 3, maxAnisotropy, false);
  const dummyMap = normalMap;
  tactileTexCache.set(key, markSharedTactile({ map: dummyMap, normalMap, roughnessMap }));
  return { normalMap, roughnessMap };
}

