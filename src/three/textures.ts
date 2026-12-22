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
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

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

  // Base surface color & organic grain
  if (theme === 'snowman' || theme === 'reindeer') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (theme === 'snowman') {
      grad.addColorStop(0, '#dae8f4');
      grad.addColorStop(0.5, '#c8dcee');
      grad.addColorStop(1, '#dae8f4');
    } else {
      grad.addColorStop(0, '#b7cde0');
      grad.addColorStop(0.5, '#9cb7ce');
      grad.addColorStop(1, '#b7cde0');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Groomed snow micro-streaks along racing axis (U/X)
    for (let i = 0; i < 650; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const len = 30 + Math.random() * 140;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(92,126,158,0.12)';
      ctx.fillRect(x, y, len, 1 + Math.random() * 2);
    }
  } else if (theme === 'gingerbread') {
    ctx.fillStyle = '#995729';
    ctx.fillRect(0, 0, w, h);
    // Baked biscuit speckles & warm grain
    for (let i = 0; i < 1800; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      ctx.fillStyle = Math.random() > 0.45 ? 'rgba(65,30,10,0.25)' : 'rgba(220,165,105,0.22)';
      ctx.beginPath();
      ctx.arc(x, y, 1 + Math.random() * 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Diagonal sugar wafer sheen
    ctx.strokeStyle = 'rgba(255, 232, 200, 0.14)';
    ctx.lineWidth = 3;
    for (let x = -h; x < w + h; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h, h);
      ctx.stroke();
    }
  } else if (theme === 'elf') {
    ctx.fillStyle = '#75462b';
    ctx.fillRect(0, 0, w, h);
    // Workshop timber planks
    const plankH = 32;
    for (let y = 0; y < h; y += plankH) {
      ctx.fillStyle = (y / plankH) % 2 === 0 ? 'rgba(255,220,180,0.05)' : 'rgba(20,10,5,0.1)';
      ctx.fillRect(0, y, w, plankH);
      ctx.fillStyle = 'rgba(35,18,10,0.35)';
      ctx.fillRect(0, y, w, 2);
      for (let g = 0; g < 18; g++) {
        ctx.fillStyle = 'rgba(48,25,12,0.18)';
        ctx.fillRect(Math.random() * w, y + Math.random() * plankH, 60 + Math.random() * 140, 1.5);
      }
    }
  } else if (theme === 'donkey') {
    ctx.fillStyle = '#b98856';
    ctx.fillRect(0, 0, w, h);
    // Sun-baked dirt & fine pebbles
    for (let i = 0; i < 2200; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(244,215,172,0.22)' : 'rgba(96,60,30,0.22)';
      ctx.beginPath();
      ctx.arc(x, y, 0.8 + Math.random() * 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'unicorn') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#f3e5db');
    grad.addColorStop(0.5, '#e6d3e8');
    grad.addColorStop(1, '#f3e5db');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.45)' : 'rgba(205,155,215,0.2)';
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'duck') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#186a94');
    grad.addColorStop(0.5, '#2689b8');
    grad.addColorStop(1, '#186a94');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    // Caustic ripples
    for (let i = 0; i < 180; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      ctx.strokeStyle = Math.random() > 0.4 ? 'rgba(180,238,255,0.28)' : 'rgba(10,60,92,0.24)';
      ctx.lineWidth = 1.5 + Math.random() * 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 25, y + (Math.random() - 0.5) * 14, x + 55, y);
      ctx.stroke();
    }
  } else {
    // Car asphalt
    ctx.fillStyle = '#2d3139';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3800; i++) {
      const shade = 25 + Math.floor(Math.random() * 45);
      ctx.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade + 6}, 0.45)`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    // Subtle rubber groove lines
    ctx.fillStyle = 'rgba(12,14,18,0.25)';
    ctx.fillRect(0, h * 0.25, w, 12);
    ctx.fillRect(0, h * 0.75, w, 12);
  }

  // Painted lane divider lines
  const lines = Math.min(laneCount, 30);
  const laneStep = h / lines;
  ctx.lineWidth = lines > 18 ? 1.5 : 2.5;
  ctx.setLineDash(theme === 'duck' ? [26, 22] : [36, 28]);
  ctx.strokeStyle =
    theme === 'snowman' || theme === 'reindeer' ? 'rgba(42, 85, 125, 0.34)'
    : theme === 'gingerbread' ? 'rgba(255, 245, 228, 0.65)'
    : theme === 'elf' ? 'rgba(244, 210, 120, 0.48)'
    : theme === 'donkey' ? 'rgba(255, 242, 214, 0.55)'
    : theme === 'unicorn' ? 'rgba(175, 110, 185, 0.4)'
    : theme === 'duck' ? 'rgba(235, 250, 255, 0.5)'
    : 'rgba(255, 255, 255, 0.38)';

  for (let i = 1; i < lines; i++) {
    const y = i * laneStep;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  return configureTexture(canvas, 8, 1, maxAnisotropy, true);
}

export function createGroundTexture(theme: RaceThemeId, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const palette: Record<RaceThemeId, [string, string, string]> = {
    snowman: ['#e5eef7', '#d2e2f0', '#ffffff'],
    gingerbread: ['#f0d9be', '#dfb990', '#fff7ee'],
    elf: ['#dce8ee', '#bfd3dd', '#f5fbff'],
    donkey: ['#cba06c', '#b0804c', '#e6c594'],
    reindeer: ['#cedee9', '#adc3d4', '#eef6fc'],
    unicorn: ['#98c48b', '#7da871', '#f3dae8'],
    duck: ['#6d9e54', '#55823e', '#96c270'],
    car: ['#252c27', '#1d241f', '#363f38'],
  };

  const [base, dark, light] = palette[theme];
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? light : dark;
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.ellipse(
      Math.random() * 512,
      Math.random() * 512,
      8 + Math.random() * 28,
      4 + Math.random() * 14,
      Math.random() * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  return configureTexture(canvas, 18, 12, maxAnisotropy, true);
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

  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 12;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  ctx.fillStyle = textHex;
  ctx.font = 'bold 84px "Fraunces", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 58);
  grad.addColorStop(0, 'rgba(10, 14, 24, 0.55)');
  grad.addColorStop(0.55, 'rgba(10, 14, 24, 0.22)');
  grad.addColorStop(1, 'rgba(10, 14, 24, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSkyDomeTexture(topHex: string, horizonHex: string, isNight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.48, horizonHex);
  grad.addColorStop(1, horizonHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  if (isNight) {
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 220;
      const r = 0.6 + Math.random() * 1.4;
      ctx.fillStyle = `rgba(255,250,235,${0.3 + Math.random() * 0.6})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Subtle soft atmospheric clouds near horizon
    for (let i = 0; i < 22; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.ellipse(
        Math.random() * 512,
        150 + Math.random() * 90,
        35 + Math.random() * 75,
        8 + Math.random() * 16,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
