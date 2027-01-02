import * as THREE from 'three';

/** Deterministic pseudo-random helper */
function seeded(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

const texCache = new Map<string, THREE.CanvasTexture>();
const geoCache = new Map<string, THREE.BufferGeometry>();

function markShared<T extends THREE.CanvasTexture | THREE.BufferGeometry>(obj: T): T {
  obj.userData.sharedAsset = true;
  return obj;
}

/**
 * Generates an alpha-cutout deciduous leaf cluster spray texture (branching woody twigs +
 * 65+ individual sunlit serrated leaves with midribs, dark interior AO, and bright tips).
 * Used on crossed curved frond cards for airy, realistic trees & shrubs instead of sphere blobs.
 */
export function getLeafSprayTexture(
  baseHex: string,
  tipHex: string,
  shadowHex: string,
  maxAnisotropy = 4,
  isBlossom = false
): THREE.CanvasTexture {
  const key = `leaf:${baseHex}:${tipHex}:${shadowHex}:${isBlossom ? 1 : 0}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  // 512px alpha texture keeps leaf edges crisp on close race cameras without
  // multiplying the number of foliage meshes or draw calls.
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  // Subtle branching twig skeleton
  ctx.strokeStyle = '#3d2817';
  ctx.lineCap = 'round';
  const cx = size * 0.5;
  const cy = size * 0.92;
  const twigs: Array<[number, number, number, number, number]> = [
    [cx, cy, cx, size * 0.18, 5.5],
    [cx, size * 0.68, size * 0.2, size * 0.36, 3.6],
    [cx, size * 0.62, size * 0.8, size * 0.32, 3.6],
    [cx, size * 0.44, size * 0.28, size * 0.18, 2.8],
    [cx, size * 0.42, size * 0.74, size * 0.16, 2.8],
  ];
  for (const [x1, y1, x2, y2, lw] of twigs) {
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) * 0.5 + (x2 - x1) * 0.08, (y1 + y2) * 0.5, x2, y2);
    ctx.stroke();
  }

  const baseCol = new THREE.Color(baseHex);
  const tipCol = new THREE.Color(tipHex);
  const shCol = new THREE.Color(shadowHex);
  const tmp = new THREE.Color();

  // Draw back-to-front layered leaves/blossoms for strong natural depth
  const count = isBlossom ? 58 : 74;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const rAng = seeded(i * 13.7 + 1.2) * Math.PI * 2;
    const dist = Math.pow(seeded(i * 7.9 + 3.4), 0.62) * (size * 0.41);
    const lx = cx + Math.cos(rAng) * dist * 1.04;
    const ly = size * 0.46 + Math.sin(rAng) * dist * 0.88;
    const rot = Math.atan2(ly - size * 0.78, lx - cx) + (seeded(i * 17.3) - 0.5) * 0.9;
    const lw = isBlossom ? 14 + seeded(i * 5.3) * 14 : 11 + seeded(i * 5.3) * 15;
    const lh = isBlossom ? lw * 0.95 : lw * (1.75 + seeded(i * 9.1) * 0.65);

    const sunFactor = THREE.MathUtils.clamp((1 - ly / size) * 0.72 + t * 0.38, 0, 1);
    tmp.copy(shCol).lerp(baseCol, THREE.MathUtils.smoothstep(sunFactor, 0.08, 0.55));
    tmp.lerp(tipCol, THREE.MathUtils.smoothstep(sunFactor, 0.58, 1.0));
    tmp.offsetHSL((seeded(i * 19.1) - 0.5) * 0.035, (seeded(i * 23.3) - 0.5) * 0.06, (seeded(i * 29.7) - 0.5) * 0.06);

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);

    if (isBlossom) {
      // 5-petal cluster blossom silhouette
      ctx.fillStyle = `#${tmp.getHexString()}`;
      const pR = lw * 0.42;
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(pa) * pR * 0.82, Math.sin(pa) * pR * 0.82, pR * 0.72, pR * 0.54, pa, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffe58a';
      ctx.beginPath();
      ctx.arc(0, 0, pR * 0.34, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Pointed botanical leaf silhouette with midrib highlight
      ctx.fillStyle = `#${tmp.getHexString()}`;
      ctx.beginPath();
      ctx.moveTo(0, -lh * 0.52);
      ctx.bezierCurveTo(lw * 0.62, -lh * 0.18, lw * 0.55, lh * 0.34, 0, lh * 0.5);
      ctx.bezierCurveTo(-lw * 0.55, lh * 0.34, -lw * 0.62, -lh * 0.18, 0, -lh * 0.52);
      ctx.closePath();
      ctx.fill();

      // Subtle midrib vein
      ctx.strokeStyle = 'rgba(255,255,230,0.28)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, lh * 0.42);
      ctx.lineTo(0, -lh * 0.38);
      ctx.stroke();
    }

    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  texCache.set(key, markShared(tex));
  return tex;
}

/**
 * Alpha-cutout feathery conifer/pine bough frond texture with layered radiating needles,
 * woody central stem, dark inner AO, and optional natural crisp snow dusting on upper tips.
 */
export function getPineBoughTexture(
  baseHex = '#1e5739',
  frosted = false,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const key = `pine:${baseHex}:${frosted ? 1 : 0}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const baseCol = new THREE.Color(baseHex);
  const darkCol = baseCol.clone().multiplyScalar(0.54);
  const lightCol = baseCol.clone().offsetHSL(0.018, 0.04, 0.14);
  const tmp = new THREE.Color();

  // Draw fanned feathery evergreen branchlets radiating from bottom-center outward
  const drawBranchlet = (sx: number, sy: number, ang: number, len: number, widthScale: number, seed: number) => {
    const ex = sx + Math.cos(ang) * len;
    const ey = sy + Math.sin(ang) * len;

    // Needles along both sides
    const needlePairs = Math.max(10, Math.floor(len * 0.24));
    for (let n = 0; n < needlePairs; n++) {
      const f = n / Math.max(1, needlePairs - 1);
      const nx = THREE.MathUtils.lerp(sx, ex, f);
      const ny = THREE.MathUtils.lerp(sy, ey, f);
      const nLen = (18 + (1 - f * 0.55) * 26) * widthScale * (0.85 + seeded(seed + n * 3.1) * 0.3);

      for (const side of [-1, 1]) {
        const na = ang + side * (0.62 + seeded(seed + n * 5.7 + side) * 0.28);
        tmp.copy(darkCol).lerp(baseCol, f * 0.72 + 0.18).lerp(lightCol, THREE.MathUtils.smoothstep(f, 0.55, 1.0));
        if (frosted && f > 0.35 && seeded(seed + n * 9.3 + side) > 0.42) {
          tmp.lerp(new THREE.Color('#eef7ff'), 0.72);
        }
        ctx.strokeStyle = `#${tmp.getHexString()}`;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(nx, ny);
        ctx.lineTo(nx + Math.cos(na) * nLen, ny + Math.sin(na) * nLen);
        ctx.stroke();
      }
    }

    // Woody inner stem
    ctx.strokeStyle = '#3c2919';
    ctx.lineWidth = 3.6 * widthScale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  };

  // Main spine & radiating secondary boughs
  drawBranchlet(128, 240, -Math.PI * 0.5, 208, 1.05, 11);
  drawBranchlet(128, 210, -Math.PI * 0.5 - 0.58, 140, 0.92, 31);
  drawBranchlet(128, 210, -Math.PI * 0.5 + 0.58, 140, 0.92, 47);
  drawBranchlet(128, 152, -Math.PI * 0.5 - 0.48, 118, 0.78, 73);
  drawBranchlet(128, 152, -Math.PI * 0.5 + 0.48, 118, 0.78, 89);
  drawBranchlet(128, 102, -Math.PI * 0.5 - 0.36, 78, 0.62, 103);
  drawBranchlet(128, 102, -Math.PI * 0.5 + 0.36, 78, 0.62, 119);

  // Subtle snow pillow flecks on frosted tips
  if (frosted) {
    ctx.fillStyle = 'rgba(242,249,255,0.88)';
    for (let i = 0; i < 24; i++) {
      const sx = 54 + seeded(i * 7.1) * 148;
      const sy = 36 + seeded(i * 11.3) * 155;
      const rx = 5 + seeded(i * 3.7) * 11;
      const ry = 3 + seeded(i * 5.9) * 5;
      ctx.beginPath();
      ctx.ellipse(sx, sy, rx, ry, (seeded(i * 13) - 0.5) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  texCache.set(key, markShared(tex));
  return tex;
}

/**
 * Alpha-cutout lush meadow grass & optional blooming wildflower tuft texture.
 */
export function getGrassTuftTexture(
  baseHex = '#2f7f38',
  tipHex = '#7fd456',
  flowerHex: string | null = null,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const key = `grass:${baseHex}:${tipHex}:${flowerHex ?? 'none'}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const w = 128;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const bCol = new THREE.Color(baseHex);
  const tCol = new THREE.Color(tipHex);

  const blades = 18;
  for (let i = 0; i < blades; i++) {
    const f = i / (blades - 1);
    const bx = 22 + f * 84 + (seeded(i * 3.7) - 0.5) * 12;
    const bh = 54 + seeded(i * 7.3) * 58;
    const lean = (f - 0.5) * 42 + (seeded(i * 11.1) - 0.5) * 20;
    const bw = 4.5 + seeded(i * 5.1) * 3.5;

    const grad = ctx.createLinearGradient(bx, h, bx + lean, h - bh);
    grad.addColorStop(0, `#${bCol.clone().multiplyScalar(0.65).getHexString()}`);
    grad.addColorStop(0.55, `#${bCol.getHexString()}`);
    grad.addColorStop(1, `#${tCol.getHexString()}`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(bx - bw * 0.5, h);
    ctx.quadraticCurveTo(bx + lean * 0.35 - bw * 0.25, h - bh * 0.58, bx + lean, h - bh);
    ctx.quadraticCurveTo(bx + lean * 0.35 + bw * 0.45, h - bh * 0.56, bx + bw * 0.5, h);
    ctx.closePath();
    ctx.fill();
  }

  if (flowerHex) {
    const fCol = new THREE.Color(flowerHex);
    const blooms = [
      [34, 48, 12],
      [66, 30, 14],
      [94, 52, 11],
      [52, 62, 9],
    ];
    for (const [fx, fy, fr] of blooms) {
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2 + fx * 0.1;
        ctx.fillStyle = `#${fCol.clone().offsetHSL(0, 0, (p % 2) * 0.05).getHexString()}`;
        ctx.beginPath();
        ctx.ellipse(fx + Math.cos(pa) * fr * 0.65, fy + Math.sin(pa) * fr * 0.65, fr * 0.58, fr * 0.38, pa, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffe05c';
      ctx.beginPath();
      ctx.arc(fx, fy, fr * 0.34, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  texCache.set(key, markShared(tex));
  return tex;
}

/**
 * Soft volumetric cumulus cloud puff billboard texture (warm sunlit top, cool belly).
 */
export function getCloudPuffTexture(isNight = false): THREE.CanvasTexture {
  const key = `cloud:${isNight ? 'n' : 'd'}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const puffs = [
    { x: 64, y: 78, r: 42 },
    { x: 102, y: 58, r: 48 },
    { x: 146, y: 52, r: 52 },
    { x: 188, y: 72, r: 40 },
    { x: 122, y: 80, r: 44 },
  ];

  // Cool shaded underside pass
  for (const p of puffs) {
    const sg = ctx.createRadialGradient(p.x, p.y + 12, 4, p.x, p.y + 10, p.r);
    if (isNight) {
      sg.addColorStop(0, 'rgba(38, 56, 98, 0.44)');
      sg.addColorStop(1, 'rgba(38, 56, 98, 0)');
    } else {
      sg.addColorStop(0, 'rgba(155, 186, 224, 0.56)');
      sg.addColorStop(1, 'rgba(155, 186, 224, 0)');
    }
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(p.x, p.y + 10, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Sunlit crown pass
  for (const p of puffs) {
    const cg = ctx.createRadialGradient(p.x - 6, p.y - 12, 2, p.x, p.y - 2, p.r * 0.94);
    if (isNight) {
      cg.addColorStop(0, 'rgba(168, 200, 245, 0.42)');
      cg.addColorStop(0.55, 'rgba(84, 114, 168, 0.22)');
      cg.addColorStop(1, 'rgba(42, 62, 108, 0)');
    } else {
      cg.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
      cg.addColorStop(0.58, 'rgba(244, 249, 255, 0.72)');
      cg.addColorStop(1, 'rgba(220, 236, 252, 0)');
    }
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 2, p.r * 0.94, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  texCache.set(key, markShared(tex));
  return tex;
}

/** Merge multiple indexed/non-indexed geometries retaining position, normal & uv attributes */
function mergeTexturedGeos(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonIdx = parts.map((p) => {
    const g = p.index ? p.toNonIndexed() : p;
    if (!g.attributes.normal) g.computeVertexNormals();
    return g;
  });
  let totalVerts = 0;
  for (const g of nonIdx) totalVerts += g.attributes.position.count;
  const pos = new Float32Array(totalVerts * 3);
  const norm = new Float32Array(totalVerts * 3);
  const uv = new Float32Array(totalVerts * 2);
  let off = 0;
  for (const g of nonIdx) {
    pos.set(g.attributes.position.array as Float32Array, off * 3);
    norm.set(g.attributes.normal.array as Float32Array, off * 3);
    if (g.attributes.uv) {
      uv.set(g.attributes.uv.array as Float32Array, off * 2);
    }
    off += g.attributes.position.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return out;
}

/**
 * Multi-card curved botanical crown cluster (3 intersecting arched frond planes at 60° angles
 * + tilted upper crown card) — lush, volumetric, airy from EVERY angle including Overhead Drone!
 */
export function getFoliageCrownClusterGeo(): THREE.BufferGeometry {
  const key = 'geo:crownCluster';
  const cached = geoCache.get(key);
  if (cached) return cached;

  const makeCurvedCard = (w: number, h: number, rotY: number, tiltX: number, yOff: number) => {
    const g = new THREE.PlaneGeometry(w, h, 3, 3);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i);
      const py = p.getY(i);
      const bend = -(px * px) * 0.22 - (py * py) * 0.08;
      p.setZ(i, bend);
    }
    g.computeVertexNormals();
    g.rotateX(tiltX);
    g.rotateY(rotY);
    g.translate(0, yOff, 0);
    return g;
  };

  const merged = mergeTexturedGeos([
    makeCurvedCard(2.45, 2.25, 0, -0.18, 0),
    makeCurvedCard(2.35, 2.2, Math.PI / 3, -0.14, 0.08),
    makeCurvedCard(2.35, 2.2, (Math.PI * 2) / 3, -0.22, -0.05),
    makeCurvedCard(2.15, 2.0, Math.PI / 6, -1.05, 0.58),
  ]);
  geoCache.set(key, markShared(merged));
  return merged;
}

/** Crossed curved card cluster for grounded meadow grass, shrubs & wildflowers */
export function getCrossedTuftGeo(width = 1.0, height = 0.85): THREE.BufferGeometry {
  const key = `geo:tuft:${width.toFixed(2)}:${height.toFixed(2)}`;
  const cached = geoCache.get(key);
  if (cached) return cached;

  const makePlane = (rotY: number) => {
    const g = new THREE.PlaneGeometry(width, height, 2, 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const py = Math.max(0, p.getY(i) + height * 0.5); // 0..height
      const f = Math.min(1, Math.max(0, py / height));
      p.setZ(i, p.getZ(i) + f * f * 0.14);
      p.setY(i, py);
    }
    g.computeVertexNormals();
    g.rotateY(rotY);
    return g;
  };

  const merged = mergeTexturedGeos([
    makePlane(0),
    makePlane(Math.PI / 3),
    makePlane((Math.PI * 2) / 3),
  ]);
  geoCache.set(key, markShared(merged));
  return merged;
}

/** Curved downward-arched evergreen pine bough fan card geometry */
export function getPineFrondWhorlGeo(radius = 2.4, droop = 0.45, fronds = 7): THREE.BufferGeometry {
  const key = `geo:pineWhorl:${radius.toFixed(2)}:${droop.toFixed(2)}:${fronds}`;
  const cached = geoCache.get(key);
  if (cached) return cached;

  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < fronds; i++) {
    const ang = (i / fronds) * Math.PI * 2;
    const g = new THREE.PlaneGeometry(radius * 0.96, radius * 1.18, 2, 4);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < p.count; v++) {
      const px = p.getX(v);
      const py = Math.max(0, p.getY(v) + radius * 0.59); // 0 at trunk -> radius*1.18 at tip
      const f = Math.min(1, Math.max(0, py / (radius * 1.18)));
      // Graceful curved droop outward and gentle V-cup across frond width
      const yPos = -droop * Math.pow(f, 1.45) + Math.abs(px) * 0.08;
      p.setXYZ(v, px, yPos, py);
    }
    g.computeVertexNormals();
    g.rotateY(ang);
    parts.push(g);
  }
  const merged = mergeTexturedGeos(parts);
  geoCache.set(key, markShared(merged));
  return merged;
}

/**
 * Multi-octave sculpted weathered granite boulder geometry (flatter stable bottom, angular natural facets,
 * smooth bevelled strata) — replaces bare primitive IcosahedronGeometry rocks everywhere!
 */
export function getSculptedBoulderGeo(variant = 0): THREE.BufferGeometry {
  const key = `geo:boulder:${variant}`;
  const cached = geoCache.get(key);
  if (cached) return cached;

  const geo = new THREE.SphereGeometry(1.0, 18, 14);
  const p = geo.attributes.position as THREE.BufferAttribute;
  const seed = variant * 13.7 + 2.3;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const n1 = Math.sin(x * 2.4 + seed) * Math.cos(z * 2.1 - seed * 0.6) * 0.22;
    const n2 = Math.sin(y * 3.8 + x * 2.9 + seed) * 0.1;
    const n3 = Math.abs(Math.cos(x * 4.5 - y * 3.1 + z * 3.7)) * -0.09;
    const strata = 1 + n1 + n2 + n3;
    const sy = y < 0 ? y * 0.42 : y * 0.72; // flattens underside so boulders sit solidly grounded
    p.setXYZ(i, x * strata * 1.15, sy * strata + 0.28, z * strata * 0.96);
  }
  geo.computeVertexNormals();
  geoCache.set(key, markShared(geo));
  return geo;
}
