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
    // Crisp soft-edged crystalline snowflake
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
 * 20 completely distinct, high-resolution procedural track surfaces so no two
 * racing events share the same track look or border trim.
 */
export function createTrackTexture(
  theme: RaceThemeId,
  laneCount: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  const lines = Math.min(Math.max(laneCount, 2), 30);
  const laneStep = h / lines;

  if (theme === 'penguin') {
    // Vivid electric-blue mirror-gloss Antarctic glacier ice track!
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#00b4ff');
    grad.addColorStop(0.32, '#0077d6');
    grad.addColorStop(0.5, '#00c6ff');
    grad.addColorStop(0.68, '#0077d6');
    grad.addColorStop(1, '#00b4ff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Shimmering subsurface ice veins & crystalline fractures
    ctx.strokeStyle = 'rgba(200,250,255,0.42)';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 42; i++) {
      const sx = seeded(i * 7) * w;
      const sy = seeded(i * 13) * h;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 28 + seeded(i * 3) * 70, sy + (seeded(i * 5) - 0.5) * 32);
      ctx.lineTo(sx + 54 + seeded(i * 11) * 90, sy + (seeded(i * 17) - 0.5) * 44);
      ctx.stroke();
    }
    // Bright specular frost sparkles
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.88)' : 'rgba(0,255,213,0.45)';
      ctx.beginPath();
      ctx.arc(seeded(i * 3) * w, seeded(i * 9) * h, 1 + seeded(i * 5) * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Crisp glowing lane dividers + festive red/white candy-cane edges
    ctx.strokeStyle = 'rgba(220,252,255,0.75)';
    ctx.lineWidth = 2.5;
    for (let i = 1; i < lines; i++) {
      ctx.beginPath();
      ctx.moveTo(0, i * laneStep);
      ctx.lineTo(w, i * laneStep);
      ctx.stroke();
    }
    for (let x = 0; x < w; x += 48) {
      ctx.fillStyle = (x / 48) % 2 === 0 ? '#ff1738' : '#ffffff';
      ctx.fillRect(x, 0, 48, 16);
      ctx.fillRect(x, h - 16, 48, 16);
    }
  } else if (theme === 'snowman') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#f2f8fe');
    grad.addColorStop(0.5, '#cfe3f6');
    grad.addColorStop(1, '#f2f8fe');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Fine corduroy ski-groomer ridges
    ctx.strokeStyle = 'rgba(255,255,255,0.48)';
    ctx.lineWidth = 2;
    for (let y = 6; y < h; y += 10) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(130,170,210,0.16)';
      ctx.beginPath();
      ctx.moveTo(0, y + 3);
      ctx.lineTo(w, y + 3);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.48)';
    }
    for (let i = 0; i < 1100; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.85)' : 'rgba(92,138,180,0.16)';
      ctx.beginPath();
      ctx.arc(seeded(i * 3) * w, seeded(i * 5) * h, 0.9 + seeded(i * 7) * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let x = 0; x < w; x += 64) {
      ctx.fillStyle = (x / 64) % 2 === 0 ? '#2460a2' : '#f7fbff';
      ctx.fillRect(x, 0, 64, 14);
      ctx.fillRect(x, h - 14, 64, 14);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(0, 14, w, 3);
    ctx.fillRect(0, h - 17, w, 3);
  } else if (theme === 'sleigh') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#f7e7ef');
    grad.addColorStop(0.5, '#d3e1f4');
    grad.addColorStop(1, '#f7e7ef');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,234,208,0.38)' : 'rgba(110,130,175,0.18)';
      ctx.fillRect(seeded(i * 2) * w, seeded(i * 7) * h, 24 + seeded(i * 11) * 140, 2);
    }
    for (let i = 0; i < lines; i++) {
      const y = (i + 0.5) * laneStep;
      const gap = Math.min(7, laneStep * 0.2);
      ctx.strokeStyle = 'rgba(66, 98, 146, 0.48)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, y - gap);
      ctx.lineTo(w, y - gap);
      ctx.moveTo(0, y + gap);
      ctx.lineTo(w, y + gap);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 224, 165, 0.52)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, y - gap + 2);
      ctx.lineTo(w, y - gap + 2);
      ctx.moveTo(0, y + gap + 2);
      ctx.lineTo(w, y + gap + 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#b8212f';
    ctx.fillRect(0, 0, w, 12);
    ctx.fillRect(0, h - 12, w, 12);
    ctx.fillStyle = '#f7cf68';
    ctx.fillRect(0, 12, w, 4);
    ctx.fillRect(0, h - 16, w, 4);
  } else if (theme === 'gingerbread') {
    ctx.fillStyle = '#6c3515';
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
        ctx.strokeStyle = 'rgba(255, 245, 224, 0.36)';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        // subtle baked biscuit highlight
        ctx.fillStyle = 'rgba(255,220,170,0.12)';
        ctx.fillRect(tx + 6, ty + 5, tileW - 14, 5);
      }
    }
    const sprinkleColors = ['#fff9f0', '#e83e4c', '#2bb072', '#f7ca56', '#f284b6'];
    for (let i = 0; i < 720; i++) {
      ctx.save();
      ctx.translate(seeded(i * 5) * w, seeded(i * 9) * h);
      ctx.rotate(seeded(i * 13) * Math.PI);
      ctx.fillStyle = sprinkleColors[i % sprinkleColors.length];
      ctx.globalAlpha = 0.68;
      ctx.fillRect(-4, -1.4, 8, 2.8);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    // Piped royal-icing scalloped lane dividers matching the storybook artwork!
    for (let i = 1; i < lines; i++) {
      const ly = i * laneStep;
      ctx.fillStyle = '#fffaf2';
      for (let x = 0; x <= w; x += 26) {
        ctx.beginPath();
        ctx.arc(x, ly, 7.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ff6b7c';
      for (let x = 13; x < w; x += 52) {
        ctx.beginPath();
        ctx.arc(x, ly, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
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
  } else if (theme === 'nutcracker') {
    // Plush Royal Crimson Velvet Carpet with gilded gold filigree & starry lane dividers
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#61091c');
    grad.addColorStop(0.18, '#a6122f');
    grad.addColorStop(0.5, '#c41838');
    grad.addColorStop(0.82, '#a6122f');
    grad.addColorStop(1, '#61091c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle woven velvet pile sheen
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,210,140,0.06)' : 'rgba(28,2,10,0.16)';
      ctx.fillRect(seeded(i * 3) * w, seeded(i * 7) * h, 4, 2);
    }

    // Ornate golden damask scroll border strips
    ctx.fillStyle = '#f5ca56';
    ctx.fillRect(0, 0, w, 20);
    ctx.fillRect(0, h - 20, w, 20);
    ctx.fillStyle = '#6e0d20';
    for (let x = 0; x < w; x += 32) {
      ctx.beginPath();
      ctx.arc(x + 16, 10, 6, 0, Math.PI * 2);
      ctx.arc(x + 16, h - 10, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffe590';
    for (let x = 0; x < w; x += 32) {
      ctx.beginPath();
      ctx.arc(x + 16, 10, 2.6, 0, Math.PI * 2);
      ctx.arc(x + 16, h - 10, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd966';
    ctx.fillRect(0, 24, w, 4);
    ctx.fillRect(0, h - 28, w, 4);

    // Golden royal diamond-and-star motifs running down every lane
    ctx.strokeStyle = 'rgba(255, 218, 112, 0.52)';
    ctx.fillStyle = 'rgba(255, 224, 128, 0.42)';
    ctx.lineWidth = 2;
    for (let i = 0; i < lines; i++) {
      const cy = (i + 0.5) * laneStep;
      for (let x = 48; x < w; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, cy - 11);
        ctx.lineTo(x + 11, cy);
        ctx.lineTo(x, cy + 11);
        ctx.lineTo(x - 11, cy);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, cy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (theme === 'santa') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#5a101b');
    grad.addColorStop(0.5, '#a81e2f');
    grad.addColorStop(1, '#5a101b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) {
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
    ctx.fillStyle = 'rgba(255, 224, 130, 0.38)';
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
  } else if (theme === 'caroler') {
    ctx.fillStyle = '#323440';
    ctx.fillRect(0, 0, w, h);
    const cw = 40;
    const ch = 26;
    for (let r = 0; r < h / ch; r++) {
      const off = (r % 2) * (cw / 2);
      for (let c = -1; c < w / cw + 1; c++) {
        const shade = 54 + Math.floor(seeded(r * 31 + c * 17) * 42);
        ctx.fillStyle = `rgb(${shade + 5}, ${shade + 3}, ${shade + 12})`;
        ctx.beginPath();
        ctx.roundRect(c * cw + off + 2, r * ch + 2, cw - 4, ch - 4, 6);
        ctx.fill();
        ctx.strokeStyle = 'rgba(220,235,255,0.08)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    const topFrost = ctx.createLinearGradient(0, 0, 0, 58);
    topFrost.addColorStop(0, 'rgba(235,244,255,0.56)');
    topFrost.addColorStop(1, 'rgba(235,244,255,0)');
    ctx.fillStyle = topFrost;
    ctx.fillRect(0, 0, w, 58);
    const botFrost = ctx.createLinearGradient(0, h, 0, h - 58);
    botFrost.addColorStop(0, 'rgba(235,244,255,0.56)');
    botFrost.addColorStop(1, 'rgba(235,244,255,0)');
    ctx.fillStyle = botFrost;
    ctx.fillRect(0, h - 58, w, 58);
    for (let x = 128; x < w; x += 256) {
      const g = ctx.createRadialGradient(x, h * 0.14, 4, x, h * 0.14, 96);
      g.addColorStop(0, 'rgba(255, 206, 112, 0.34)');
      g.addColorStop(1, 'rgba(255, 206, 112, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 100, 0, 200, 200);
      const g2 = ctx.createRadialGradient(x, h * 0.86, 4, x, h * 0.86, 96);
      g2.addColorStop(0, 'rgba(255, 206, 112, 0.34)');
      g2.addColorStop(1, 'rgba(255, 206, 112, 0)');
      ctx.fillStyle = g2;
      ctx.fillRect(x - 100, h - 200, 200, 200);
    }
  } else if (theme === 'market') {
    ctx.fillStyle = '#533930';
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
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#724420');
    grad.addColorStop(0.5, '#a1693b');
    grad.addColorStop(1, '#724420');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2000; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(240,198,125,0.24)' : 'rgba(56,30,12,0.26)';
      ctx.beginPath();
      ctx.arc(seeded(i * 3) * w, seeded(i * 11) * h, 1 + seeded(i * 7) * 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    const leafColors = ['#c84220', '#de8a28', '#a32828', '#edb948', '#b85c24'];
    for (let i = 0; i < 280; i++) {
      ctx.save();
      ctx.translate(seeded(i * 5) * w, seeded(i * 13) * h);
      ctx.rotate(seeded(i * 17) * Math.PI);
      ctx.fillStyle = leafColors[i % leafColors.length];
      ctx.globalAlpha = 0.74;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.5, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#d4aa48';
    ctx.fillRect(0, 0, w, 10);
    ctx.fillRect(0, h - 10, w, 10);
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
    ctx.fillStyle = '#5a524b';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3400; i++) {
      const s = 50 + Math.floor(seeded(i * 3) * 90);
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
    grad.addColorStop(0, '#1b4732');
    grad.addColorStop(0.5, '#2d684a');
    grad.addColorStop(1, '#1b4732');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = i % 6 === 0 ? 'rgba(255,224,118,0.4)' : i % 3 === 0 ? 'rgba(232,248,242,0.22)' : 'rgba(14,36,24,0.32)';
      ctx.fillRect(seeded(i * 3) * w, seeded(i * 9) * h, 7, 2);
    }
    ctx.fillStyle = '#f2c85c';
    ctx.fillRect(0, 0, w, 10);
    ctx.fillRect(0, h - 10, w, 10);
  } else if (theme === 'cake') {
    // Vivid checkered carnival patisserie track!
    const tile = 64;
    const cols = ['#ff2e88', '#ffd93d', '#00c2ff', '#ffffff'];
    for (let y = 0; y < h; y += tile) {
      for (let x = 0; x < w; x += tile) {
        const idx = ((x / tile) + (y / tile)) % cols.length;
        ctx.fillStyle = cols[idx];
        ctx.fillRect(x, y, tile, tile);
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(0, 0, w, h);
    const nonpareils = ['#ff0055', '#0099ff', '#ffbb00', '#00cc66', '#9b00ff'];
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = nonpareils[i % nonpareils.length];
      ctx.beginPath();
      ctx.arc(seeded(i * 5) * w, seeded(i * 7) * h, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ff0a68';
    ctx.fillRect(0, 0, w, 12);
    ctx.fillRect(0, h - 12, w, 12);
  } else if (theme === 'reindeer') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0077b6');
    grad.addColorStop(0.5, '#00c4ff');
    grad.addColorStop(1, '#0077b6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    const au = ctx.createLinearGradient(0, 0, w, h);
    au.addColorStop(0, 'rgba(0, 255, 195, 0.38)');
    au.addColorStop(0.5, 'rgba(138, 43, 226, 0.32)');
    au.addColorStop(1, 'rgba(0, 255, 195, 0.38)');
    ctx.fillStyle = au;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 220; i++) {
      const sx = seeded(i * 3) * w;
      const sy = seeded(i * 7) * h;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 25 + seeded(i * 5) * 90, sy + (seeded(i * 11) - 0.5) * 20);
      ctx.stroke();
    }
  } else if (theme === 'elf') {
    ctx.fillStyle = '#7d3f1d';
    ctx.fillRect(0, 0, w, h);
    const plankH = 32;
    for (let y = 0; y < h; y += plankH) {
      ctx.fillStyle = (y / plankH) % 2 === 0 ? 'rgba(255,220,170,0.12)' : 'rgba(20,10,5,0.18)';
      ctx.fillRect(0, y, w, plankH);
      ctx.fillStyle = 'rgba(35,18,10,0.5)';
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
    ctx.fillStyle = '#00a84f';
    ctx.fillRect(0, 0, w, 14);
    ctx.fillRect(0, h - 14, w, 14);
  } else if (theme === 'donkey') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#b84f18');
    grad.addColorStop(0.5, '#e89341');
    grad.addColorStop(1, '#b84f18');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,228,160,0.34)' : 'rgba(110,42,10,0.26)';
      ctx.beginPath();
      ctx.arc(seeded(i * 3) * w, seeded(i * 11) * h, 0.9 + seeded(i * 5) * 3.0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#9e2a0c';
    ctx.fillRect(0, 0, w, 14);
    ctx.fillRect(0, h - 14, w, 14);
  } else if (theme === 'unicorn') {
    // Iridescent crystal-marble rainbow track matching the Unicorn Cup artwork!
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#ffd4f0');
    grad.addColorStop(0.2, '#d6f5ff');
    grad.addColorStop(0.42, '#fff4cc');
    grad.addColorStop(0.64, '#d9ffe8');
    grad.addColorStop(0.84, '#e5d4ff');
    grad.addColorStop(1, '#ffd4f0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle crystalline tile seams & golden sparkles
    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    ctx.lineWidth = 2.5;
    for (let x = 0; x < w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 32, h);
      ctx.stroke();
    }
    for (let i = 0; i < 620; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,220,90,0.92)' : 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      ctx.arc(seeded(i * 5) * w, seeded(i * 7) * h, 1.2 + seeded(i * 3) * 3.0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd230';
    ctx.fillRect(0, 0, w, 14);
    ctx.fillRect(0, h - 14, w, 14);
  } else if (theme === 'duck') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0066aa');
    grad.addColorStop(0.5, '#00b8e6');
    grad.addColorStop(1, '#0066aa');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 380; i++) {
      const x = seeded(i * 3) * w;
      const y = seeded(i * 7) * h;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(220,252,255,0.62)' : 'rgba(0,68,118,0.34)';
      ctx.lineWidth = 1.8 + seeded(i * 11) * 2.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 28, y + (seeded(i * 5) - 0.5) * 18, x + 64, y);
      ctx.stroke();
    }
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#2c313b');
    grad.addColorStop(0.5, '#1a1d24');
    grad.addColorStop(1, '#2c313b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) {
      const shade = 20 + Math.floor(seeded(i * 3) * 48);
      ctx.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade + 8}, 0.45)`;
      ctx.fillRect(seeded(i * 7) * w, seeded(i * 11) * h, 2, 2);
    }
    // subtle dark rubberized racing lines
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
      : theme === 'gingerbread' || theme === 'elf' || theme === 'santa' || theme === 'gifts' || theme === 'market' || theme === 'nutcracker' ? 'rgba(255, 232, 162, 0.78)'
      : theme === 'candy' || theme === 'cake' ? 'rgba(182, 42, 66, 0.46)'
      : theme === 'unicorn' ? 'rgba(180, 120, 220, 0.56)'
      : 'rgba(255, 255, 255, 0.56)';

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
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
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
  } else if (theme === 'caroler' || theme === 'market') {
    ctx.fillStyle = '#262626';
    ctx.fillRect(0, 0, w, h);
    const cw = theme === 'caroler' ? 20 : 24;
    const ch = theme === 'caroler' ? 13 : 11;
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
  } else if (theme === 'snowman' || theme === 'sleigh') {
    for (let y = 0; y < h; y += 5) {
      ctx.fillStyle = (y / 5) % 2 === 0 ? '#a8a8a8' : '#646464';
      ctx.fillRect(0, y, w, 2.5);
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
  } else if (theme === 'reindeer') {
    ctx.fillStyle = '#b0b0b0';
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
    // Micro-grain tactile relief (asphalt, dirt, plush carpet, sugar, waffle)
    for (let i = 0; i < 2600; i++) {
      const v = 70 + Math.floor(seeded(i * 3) * 120);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(seeded(i * 7) * w, seeded(i * 11) * h, 2, 2);
    }
  }

  return configureTexture(canvas, 8, 1, maxAnisotropy, false);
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
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  const lines = Math.min(Math.max(laneCount, 2), 30);
  const laneStep = h / lines;

  if (theme === 'duck' || theme === 'reindeer' || theme === 'penguin') {
    // Glossy ice / mirror water with subtle frosted/rippled roughness variation
    ctx.fillStyle = '#282828';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 320; i++) {
      const v = 18 + Math.floor(seeded(i * 7) * 90);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(seeded(i * 3) * w, seeded(i * 11) * h, 14 + seeded(i * 5) * 32, 3);
    }
  } else if (theme === 'train') {
    // Matte stone ballast, shiny mirror steel rails!
    ctx.fillStyle = '#e0e0e0';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < lines; i++) {
      const cy = (i + 0.5) * laneStep;
      const railGap = Math.max(2, Math.min(5, laneStep * 0.24));
      ctx.fillStyle = '#1f1f1f';
      ctx.fillRect(0, cy - railGap, w, 2);
      ctx.fillRect(0, cy + railGap - 2, w, 2);
    }
  } else if (theme === 'caroler' || theme === 'market') {
    // Damp evening cobblestones with soft glowing sheen variance
    ctx.fillStyle = '#a8a8a8';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 650; i++) {
      const v = 70 + Math.floor(seeded(i * 5) * 145);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(seeded(i * 3) * w, seeded(i * 7) * h, 10, 8);
    }
  } else if (theme === 'candy' || theme === 'cake' || theme === 'unicorn') {
    // Glossy sugar glaze & pearlescent shimmer
    ctx.fillStyle = '#626262';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = '#222222';
      ctx.fillRect(seeded(i * 3) * w, seeded(i * 9) * h, 5, 5);
    }
  } else if (theme === 'car') {
    // Slick rubberized lane centers vs grippy matte asphalt edges
    ctx.fillStyle = '#cfcfcf';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#787878';
    for (let i = 0; i < lines; i++) {
      const cy = (i + 0.5) * laneStep;
      ctx.fillRect(0, cy - laneStep * 0.24, w, laneStep * 0.48);
    }
  } else {
    // Crisp matte snow/dirt/carpet with occasional crystalline glints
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

export function createGroundTexture(theme: RaceThemeId, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const palette: Record<RaceThemeId, [string, string, string]> = {
    penguin: ['#b8ecff', '#5cc8ff', '#ffffff'],
    snowman: ['#d8f1ff', '#99d2ff', '#ffffff'],
    gingerbread: ['#ffc987', '#e09143', '#fff0d6'],
    elf: ['#b8f0e4', '#5cc8b2', '#ffffff'],
    donkey: ['#db7325', '#a64310', '#ffa447'],
    santa: ['#d9f0ff', '#99ceff', '#ffffff'],
    sleigh: ['#ffcfcc', '#ff99a8', '#fff5eb'],
    caroler: ['#bdd6f5', '#7ea3d4', '#eef5ff'],
    turkey: ['#c97b1e', '#8f470c', '#ffbc42'],
    gifts: ['#dca6ff', '#a855e8', '#fff0ff'],
    candy: ['#ff94b8', '#e64d80', '#ffffff'],
    reindeer: ['#9ce0ff', '#48a8e8', '#e8f9ff'],
    tree: ['#9cf0c8', '#3ebf85', '#e8fff4'],
    cake: ['#ff7ec3', '#e03692', '#fff0f7'],
    train: ['#c4e4ff', '#7cb8ed', '#ffffff'],
    market: ['#edd2cf', '#c98882', '#fff5f2'],
    unicorn: ['#2db843', '#158a2e', '#ff80bf'],
    duck: ['#2ea82d', '#19781f', '#72d93d'],
    car: ['#0e4024', '#082917', '#1c6b3d'],
    nutcracker: ['#d0e2f8', '#7ca0d0', '#ffffff'],
  };

  const [base, dark, light] = palette[theme];
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 820; i++) {
    ctx.fillStyle = i % 2 === 0 ? light : dark;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.ellipse(
      seeded(i * 3) * 512,
      seeded(i * 7) * 512,
      8 + seeded(i * 5) * 34,
      4 + seeded(i * 11) * 14,
      seeded(i * 13) * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  return configureTexture(canvas, 18, 12, maxAnisotropy, true);
}

export function createGroundBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const v = 90 + Math.floor(seeded(i * 5) * 90);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.globalAlpha = 0.35;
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

/** Rich procedural wall texture for 3D Gingerbread Houses */
export function createGingerbreadWallTexture(
  maxAnisotropy: number,
  shadeHex = '#9c5629'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = shadeHex;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 2200; i++) {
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
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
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
    // Decorative dark timber shutters flanking each window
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

    // Snow/frost window sill
    ctx.fillStyle = '#f2f7fc';
    ctx.fillRect(wx - 8, 272, 144, 12);
  }

  return configureTexture(canvas, 1, 1, maxAnisotropy, true);
}

/** Tartan plaid knit scarf texture */
export function createPlaidTexture(primary: string, secondary: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = 'rgba(15, 18, 24, 0.45)';
  for (let i = 0; i < 128; i += 32) {
    ctx.fillRect(i, 0, 12, 128);
    ctx.fillRect(0, i, 128, 12);
  }
  ctx.fillStyle = secondary;
  ctx.globalAlpha = 0.72;
  for (let i = 16; i < 128; i += 32) {
    ctx.fillRect(i, 0, 3, 128);
    ctx.fillRect(0, i, 128, 3);
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Crisp numbered chest racing bib texture (1..30) */
export function createBibTexture(number: number, borderColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fffdf7';
  ctx.beginPath();
  ctx.roundRect(4, 4, 120, 120, 18);
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 11;
  ctx.stroke();

  ctx.fillStyle = '#14171f';
  ctx.font = '800 68px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(number), 64, 68);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGiftWrapTexture(primary: string, secondary: string, style: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = secondary;
  ctx.globalAlpha = 0.78;
  if (style % 3 === 0) {
    for (let y = 16; y < 128; y += 32) {
      for (let x = 16; x < 128; x += 32) {
        ctx.beginPath();
        ctx.arc(x + ((y / 32) % 2) * 14, y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (style % 3 === 1) {
    for (let x = -128; x < 256; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 12, 0);
      ctx.lineTo(x + 140, 128);
      ctx.lineTo(x + 128, 128);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    for (let y = 20; y < 128; y += 38) {
      for (let x = 20; x < 128; x += 38) {
        ctx.fillRect(x - 6, y - 2, 12, 4);
        ctx.fillRect(x - 2, y - 6, 4, 12);
      }
    }
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSignTexture(
  label: string,
  bgHex = '#b8202c',
  textHex = '#fff8ee',
  borderHex = '#ffd872'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.beginPath();
  ctx.roundRect(6, 6, 500, 148, 22);
  ctx.fill();
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.fillStyle = textHex;
  ctx.font = '800 54px "Fraunces", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 84);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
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

  // Subtle metallic shimmer sweep
  const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
  g.addColorStop(0, 'rgba(255,255,255,0.16)');
  g.addColorStop(0.5, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255,248,220,0.55)';
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

  ctx.fillStyle = textHex;
  ctx.font = '800 92px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 12;
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 5);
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

/** High-resolution atmospheric sky dome with glowing sun/moon orb, soft layered clouds, and Milky Way stars */
export function createSkyDomeTexture(topHex: string, horizonHex: string, isNight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.32, topHex);
  grad.addColorStop(0.49, horizonHex);
  grad.addColorStop(1, horizonHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  if (isNight) {
    // Luminous horizon twilight glow band
    const hGlow = ctx.createLinearGradient(0, 160, 0, 265);
    hGlow.addColorStop(0, 'rgba(255,255,255,0)');
    hGlow.addColorStop(1, 'rgba(255,205,155,0.22)');
    ctx.fillStyle = hGlow;
    ctx.fillRect(0, 160, 1024, 105);

    // Subtle shimmering Milky Way dust band across zenith
    ctx.save();
    ctx.translate(512, 110);
    ctx.rotate(-0.18);
    const mw = ctx.createLinearGradient(0, -58, 0, 58);
    mw.addColorStop(0, 'rgba(160,190,255,0)');
    mw.addColorStop(0.5, 'rgba(180,210,255,0.09)');
    mw.addColorStop(1, 'rgba(160,190,255,0)');
    ctx.fillStyle = mw;
    ctx.fillRect(-600, -58, 1200, 116);
    ctx.restore();

    // Rich twinkling starfield with soft color tints
    const starTints = ['255,250,235', '215,235,255', '255,232,188', '245,225,255'];
    for (let i = 0; i < 420; i++) {
      const x = seeded(i * 3) * 1024;
      const y = seeded(i * 7) * 238;
      const r = 0.6 + seeded(i * 5) * 1.9;
      ctx.fillStyle = `rgba(${starTints[i % starTints.length]},${0.32 + seeded(i * 11) * 0.68})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing Full Moon + soft atmospheric corona
    const mx = 680;
    const my = 128;
    const halo = ctx.createRadialGradient(mx, my, 12, mx, my, 92);
    halo.addColorStop(0, 'rgba(255,248,218,0.85)');
    halo.addColorStop(0.28, 'rgba(220,232,255,0.28)');
    halo.addColorStop(1, 'rgba(220,232,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mx, my, 92, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff8e2';
    ctx.beginPath();
    ctx.arc(mx, my, 20, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Warm sunlit sky glow & bright sun corona
    const sx = 640;
    const sy = 152;
    const sunHalo = ctx.createRadialGradient(sx, sy, 8, sx, sy, 150);
    sunHalo.addColorStop(0, 'rgba(255,252,226,0.95)');
    sunHalo.addColorStop(0.22, 'rgba(255,232,168,0.45)');
    sunHalo.addColorStop(1, 'rgba(255,232,168,0)');
    ctx.fillStyle = sunHalo;
    ctx.beginPath();
    ctx.arc(sx, sy, 150, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffbe8';
    ctx.beginPath();
    ctx.arc(sx, sy, 22, 0, Math.PI * 2);
    ctx.fill();

    // Layered billowing sunlit cloud banks
    for (let i = 0; i < 42; i++) {
      const cx = seeded(i * 5) * 1024;
      const cy = 128 + seeded(i * 9) * 112;
      const rx = 42 + seeded(i * 13) * 95;
      const ry = 12 + seeded(i * 17) * 20;
      const cg = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
      cg.addColorStop(0, 'rgba(255,255,255,0.42)');
      cg.addColorStop(1, 'rgba(255,245,235,0.08)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
