import catacombImageUrl from '../../assets/catacomb.jpeg';

export const TEXTURE_SIZE = 64;
export const IMAGE_TEXTURE_SIZE = 256;
export const SHADE_LEVELS = 20;

export const DEFAULT_CATACOMB_SLOTS: [TextureId, TextureId, TextureId, TextureId] = [
  'catacomb',
  'catacomb',
  'catacomb',
  'catacomb',
];

export type TextureId =
  | 'acheron'
  | 'ancients'
  | 'catacomb'
  | 'classic brick'
  | 'cocoarampage'
  | 'deathbykitty'
  | 'deathbypuppy'
  | 'emerald jormungandr'
  | 'icarus fell'
  | 'kami'
  | 'lastdive'
  | 'minotaur'
  | 'paw'
  | 'redtires'
  | 'sputnik'
  | 'suninleo'
  | 'sunset'
  | 'target';

export interface TextureAsset {
  id: TextureId;
  label: string;
  tint: string; // Representative tint for 2D grid tiles & legend
  canvas: HTMLCanvasElement;
  dataUrl: string;
  levels: HTMLCanvasElement[] | null; // Lazily pre-baked 20 neutral grayscale brightness levels
}

export interface TexturePack {
  id: number;
  name: string;
  slots: [TextureId, TextureId, TextureId, TextureId];
  isSolidPack?: boolean;
  solidColors?: [string, string, string, string];
}

export const SOLID_WALL_COLORS: [string, string, string, string] = [
  '#4A90D9',
  '#2EC4B6',
  '#F4B942',
  '#E85D75',
];

export const TEXTURE_PACKS: TexturePack[] = [
  {
    id: 1,
    name: 'Mixed Showcase',
    slots: ['ancients', 'sputnik', 'redtires', 'target'],
  },
  {
    id: 2,
    name: 'Classic Brick',
    slots: ['classic brick', 'classic brick', 'classic brick', 'classic brick'],
  },
  {
    id: 3,
    name: 'Monochrome Stone',
    slots: ['catacomb', 'classic brick', 'acheron', 'kami'],
  },
  {
    id: 4,
    name: 'Geometric & Tech',
    slots: ['sputnik', 'target', 'kami', 'minotaur'],
  },
  {
    id: 5,
    name: 'Warm & Cool',
    slots: ['sunset', 'lastdive', 'icarus fell', 'emerald jormungandr'],
  },
  {
    id: 6,
    name: 'Illustrated',
    slots: ['deathbykitty', 'deathbypuppy', 'paw', 'suninleo'],
  },
  {
    id: 7,
    name: 'Solid Untextured',
    slots: ['ancients', 'sputnik', 'redtires', 'target'],
    isSolidPack: true,
    solidColors: SOLID_WALL_COLORS,
  },
];

function makeCanvas(size = TEXTURE_SIZE): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

function addNoise(ctx: CanvasRenderingContext2D, seedInit: number, alpha = 0.08) {
  let seed = seedInit;
  for (let i = 0; i < 220; i += 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const x = seed % 64;
    const y = (seed >>> 6) % 64;
    const light = (seed >>> 12) % 2 === 0;
    ctx.fillStyle = light ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
    ctx.fillRect(x, y, 2, 2);
  }
}

function drawSwatch(id: TextureId, ctx: CanvasRenderingContext2D) {
  const S = TEXTURE_SIZE;
  switch (id) {
    case 'acheron': {
      ctx.fillStyle = '#2A303B';
      ctx.fillRect(0, 0, S, S);
      // Hazard diagonal stripe band across middle
      ctx.fillStyle = '#1B1F27';
      ctx.fillRect(0, 22, S, 20);
      ctx.fillStyle = '#A8323B';
      for (let x = -16; x < S + 16; x += 14) {
        ctx.beginPath();
        ctx.moveTo(x, 42);
        ctx.lineTo(x + 7, 42);
        ctx.lineTo(x + 17, 22);
        ctx.lineTo(x + 10, 22);
        ctx.closePath();
        ctx.fill();
      }
      // Riveted steel plates top & bottom
      ctx.strokeStyle = '#535D6E';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, S - 4, 18);
      ctx.strokeRect(2, 44, S - 4, 18);
      [8, 56].forEach((rx) => {
        [8, 14, 50, 56].forEach((ry) => {
          ctx.fillStyle = '#6E798C';
          ctx.fillRect(rx, ry, 2, 2);
        });
      });
      addNoise(ctx, 11, 0.08);
      break;
    }

    case 'ancients': {
      ctx.fillStyle = '#1E3A36';
      ctx.fillRect(0, 0, S, S);
      // Carved stone tile grid with ochre relief
      for (let y = 0; y < S; y += 16) {
        for (let x = 0; x < S; x += 16) {
          ctx.fillStyle = ((x + y) / 16) % 2 === 0 ? '#274C45' : '#21423C';
          ctx.fillRect(x + 1, y + 1, 14, 14);
          ctx.strokeStyle = '#8F7A47';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 3.5, y + 3.5, 9, 9);
        }
      }
      ctx.strokeStyle = '#B89A52';
      ctx.lineWidth = 2;
      ctx.strokeRect(18, 18, 28, 28);
      ctx.beginPath();
      ctx.moveTo(32, 22);
      ctx.lineTo(42, 32);
      ctx.lineTo(32, 42);
      ctx.lineTo(22, 32);
      ctx.closePath();
      ctx.stroke();
      addNoise(ctx, 23, 0.07);
      break;
    }

    case 'catacomb': {
      ctx.fillStyle = '#2B2F36';
      ctx.fillRect(0, 0, S, S);
      const rows = [
        [0, 20, 42],
        [10, 32, 52],
        [0, 24, 44],
        [12, 36, 54],
      ];
      rows.forEach((cols, r) => {
        const y = r * 16;
        cols.forEach((x, c) => {
          const w = c === cols.length - 1 ? 64 - x + 10 : cols[c + 1] - x - 2;
          const shade = 74 + ((r * 13 + c * 17) % 34);
          ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
          ctx.beginPath();
          ctx.roundRect(x - 1, y + 1, w, 14, 4);
          ctx.fill();
        });
      });
      addNoise(ctx, 37, 0.09);
      break;
    }

    case 'classic brick': {
      ctx.fillStyle = '#9EA4AD';
      ctx.fillRect(0, 0, S, S);
      const bh = 16;
      const bw = 32;
      for (let row = 0; row < 4; row += 1) {
        const off = row % 2 === 0 ? 0 : bw / 2;
        for (let col = -1; col < 3; col += 1) {
          const bx = col * bw + off;
          const by = row * bh;
          const v = 186 + ((row * 19 + col * 31) % 30);
          ctx.fillStyle = `rgb(${v},${v - 2},${v - 5})`;
          ctx.fillRect(bx + 1.5, by + 1.5, bw - 3, bh - 3);
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(bx + 2, by + 2, bw - 4, 2);
          ctx.fillStyle = 'rgba(0,0,0,0.12)';
          ctx.fillRect(bx + 2, by + bh - 3, bw - 4, 1.5);
        }
      }
      // Subtle hairline crack
      ctx.strokeStyle = 'rgba(70,74,82,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(22, 17);
      ctx.lineTo(25, 25);
      ctx.lineTo(21, 31);
      ctx.stroke();
      addNoise(ctx, 41, 0.06);
      break;
    }

    case 'cocoarampage': {
      ctx.fillStyle = '#332219';
      ctx.fillRect(0, 0, S, S);
      for (let y = 0; y < S; y += 6) {
        ctx.fillStyle = y % 12 === 0 ? '#4E3426' : '#261811';
        ctx.fillRect(0, y, S, 4);
      }
      ctx.strokeStyle = '#75503A';
      ctx.lineWidth = 2;
      for (let x = 8; x < S; x += 18) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 4, 32);
        ctx.lineTo(x - 2, S);
        ctx.stroke();
      }
      addNoise(ctx, 53, 0.1);
      break;
    }

    case 'deathbykitty': {
      ctx.fillStyle = '#1E1433';
      ctx.fillRect(0, 0, S, S);
      const colors = ['#00E5FF', '#FF2D95', '#FFD426', '#7C3AED'];
      for (let y = 0; y < 4; y += 1) {
        for (let x = 0; x < 4; x += 1) {
          ctx.fillStyle = colors[(x + y * 2) % colors.length];
          ctx.beginPath();
          ctx.moveTo(x * 16, y * 16);
          ctx.lineTo(x * 16 + 16, y * 16);
          ctx.lineTo(x * 16, y * 16 + 16);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = colors[(x + y + 1) % colors.length];
          ctx.beginPath();
          ctx.arc(x * 16 + 11, y * 16 + 11, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.strokeStyle = '#11111F';
      ctx.lineWidth = 1.5;
      for (let i = 0; i <= S; i += 16) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, S);
        ctx.moveTo(0, i);
        ctx.lineTo(S, i);
        ctx.stroke();
      }
      break;
    }

    case 'deathbypuppy': {
      ctx.fillStyle = '#1C2B33';
      ctx.fillRect(0, 0, S, S);
      ctx.fillStyle = '#2EC4B6';
      ctx.fillRect(0, 0, 32, 32);
      ctx.fillRect(32, 32, 32, 32);
      ctx.fillStyle = '#FF6B6B';
      ctx.beginPath();
      ctx.arc(16, 48, 13, 0, Math.PI * 2);
      ctx.arc(48, 16, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F4F1EA';
      ctx.fillRect(10, 10, 12, 12);
      ctx.fillRect(42, 42, 12, 12);
      ctx.strokeStyle = '#111820';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 32);
      ctx.lineTo(S, 32);
      ctx.moveTo(32, 0);
      ctx.lineTo(32, S);
      ctx.stroke();
      break;
    }

    case 'emerald jormungandr': {
      ctx.fillStyle = '#0B3A2C';
      ctx.fillRect(0, 0, S, S);
      ctx.lineWidth = 5;
      for (let i = -1; i < 4; i += 1) {
        ctx.strokeStyle = i % 2 === 0 ? '#16C65B' : '#0EA57A';
        ctx.beginPath();
        ctx.moveTo(0, i * 20 + 6);
        ctx.bezierCurveTo(20, i * 20 - 8, 44, i * 20 + 22, 64, i * 20 + 6);
        ctx.stroke();
      }
      ctx.strokeStyle = '#6EE7B7';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(32, 32, 18, 0, Math.PI * 2);
      ctx.stroke();
      addNoise(ctx, 67, 0.06);
      break;
    }

    case 'icarus fell': {
      ctx.fillStyle = '#070E1A';
      ctx.fillRect(0, 0, S, S);
      const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 34);
      grad.addColorStop(0, '#67E8F9');
      grad.addColorStop(0.35, '#0284C7');
      grad.addColorStop(1, '#070E1A');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, S, S);
      ctx.strokeStyle = 'rgba(165,243,252,0.8)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(32, 32);
        ctx.lineTo(32 + Math.cos(a) * 32, 32 + Math.sin(a) * 32);
        ctx.stroke();
      }
      break;
    }

    case 'kami': {
      ctx.fillStyle = '#F2EFE9';
      ctx.fillRect(0, 0, S, S);
      ctx.strokeStyle = '#181B24';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(2, 2, S - 4, S - 4);
      ctx.beginPath();
      ctx.moveTo(0, 32);
      ctx.lineTo(S, 32);
      ctx.moveTo(32, 0);
      ctx.lineTo(32, 32);
      ctx.moveTo(20, 32);
      ctx.lineTo(20, S);
      ctx.stroke();
      // Halftone dots
      ctx.fillStyle = 'rgba(24,27,36,0.35)';
      for (let y = 6; y < 28; y += 6) {
        for (let x = 6; x < 28; x += 6) {
          ctx.beginPath();
          ctx.arc(x, y, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = '#D9463E';
      ctx.beginPath();
      ctx.arc(48, 16, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#181B24';
      ctx.fillRect(28, 42, 26, 4);
      ctx.fillRect(28, 50, 18, 4);
      break;
    }

    case 'lastdive': {
      ctx.fillStyle = '#0F3840';
      ctx.fillRect(0, 0, S, S);
      ctx.fillStyle = '#B84A39';
      ctx.fillRect(0, 0, S, 16);
      ctx.fillRect(0, 38, S, 12);
      ctx.strokeStyle = '#5EEAD4';
      ctx.lineWidth = 2;
      for (let x = 8; x < S; x += 16) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 26);
        ctx.lineTo(x + 8, 34);
        ctx.lineTo(x + 8, S);
        ctx.stroke();
      }
      addNoise(ctx, 79, 0.08);
      break;
    }

    case 'minotaur': {
      ctx.fillStyle = '#18244D';
      ctx.fillRect(0, 0, S, S);
      ctx.strokeStyle = '#60A5FA';
      ctx.lineWidth = 3;
      ctx.strokeRect(6, 6, 52, 52);
      ctx.strokeRect(16, 16, 32, 32);
      ctx.strokeRect(26, 26, 12, 12);
      ctx.strokeStyle = '#18244D';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(32, 6);
      ctx.lineTo(32, 18);
      ctx.moveTo(16, 32);
      ctx.lineTo(28, 32);
      ctx.stroke();
      addNoise(ctx, 83, 0.06);
      break;
    }

    case 'paw': {
      ctx.fillStyle = '#2B2420';
      ctx.fillRect(0, 0, S, S);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(0, 0, 34, 34);
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(46, 20, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#EA580C';
      ctx.beginPath();
      ctx.moveTo(0, 64);
      ctx.lineTo(44, 34);
      ctx.lineTo(64, 64);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#F4F1EA';
      [14, 24, 34].forEach((cx, i) => {
        ctx.beginPath();
        ctx.arc(cx, 50 - i * 4, 3.5, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case 'redtires': {
      ctx.fillStyle = '#212228';
      ctx.fillRect(0, 0, S, S);
      for (let y = 0; y < S; y += 8) {
        ctx.fillStyle = '#2B2D35';
        ctx.fillRect(0, y, S, 4);
        ctx.fillStyle = '#B91C1C';
        for (let x = (y % 16 === 0 ? 2 : 10); x < S; x += 16) {
          ctx.fillRect(x, y + 1, 7, 2);
        }
      }
      ctx.strokeStyle = '#141519';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(32, 0);
      ctx.lineTo(32, S);
      ctx.stroke();
      addNoise(ctx, 97, 0.08);
      break;
    }

    case 'sputnik': {
      ctx.fillStyle = '#141B29';
      ctx.fillRect(0, 0, S, S);
      // Tech grid struts
      ctx.strokeStyle = 'rgba(226,200,130,0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(S, S);
      ctx.moveTo(S, 0);
      ctx.lineTo(0, S);
      ctx.stroke();
      // Gold & cream satellite rings
      ctx.strokeStyle = '#E5C068';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(32, 32, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#F3EFE4';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(32, 32, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#E5C068';
      ctx.beginPath();
      ctx.arc(32, 32, 4.5, 0, Math.PI * 2);
      ctx.fill();
      // Corner rivets
      ctx.fillStyle = '#C9A84E';
      ctx.fillRect(3, 3, 4, 4);
      ctx.fillRect(S - 7, 3, 4, 4);
      ctx.fillRect(3, S - 7, 4, 4);
      ctx.fillRect(S - 7, S - 7, 4, 4);
      break;
    }

    case 'suninleo': {
      ctx.fillStyle = '#141133';
      ctx.fillRect(0, 0, S, S);
      ctx.strokeStyle = 'rgba(199,210,254,0.38)';
      ctx.lineWidth = 1.2;
      [12, 20, 28].forEach((r) => {
        ctx.beginPath();
        ctx.arc(32, 32, r, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.fillStyle = '#FCD34D';
      ctx.beginPath();
      ctx.arc(32, 32, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E0E7FF';
      [
        [12, 18], [52, 14], [48, 50], [18, 48], [32, 8], [56, 32],
      ].forEach(([sx, sy]) => {
        ctx.fillRect(sx, sy, 2, 2);
      });
      break;
    }

    case 'sunset': {
      ctx.fillStyle = '#521B1D';
      ctx.fillRect(0, 0, S, S);
      const bands = ['#8F2D27', '#C84B31', '#E07A3A', '#B23A2E', '#6E2120'];
      bands.forEach((col, idx) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(0, idx * 12 + 8);
        ctx.bezierCurveTo(20, idx * 12, 44, idx * 12 + 16, S, idx * 12 + 6);
        ctx.lineTo(S, S);
        ctx.lineTo(0, S);
        ctx.closePath();
        ctx.fill();
      });
      addNoise(ctx, 109, 0.06);
      break;
    }

    case 'target': {
      ctx.fillStyle = '#2A101B';
      ctx.fillRect(0, 0, S, S);
      // Crosshairs
      ctx.strokeStyle = 'rgba(56,189,248,0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(32, 0);
      ctx.lineTo(32, S);
      ctx.moveTo(0, 32);
      ctx.lineTo(S, 32);
      ctx.stroke();
      // Concentric magenta/cyan reticle rings
      ctx.strokeStyle = '#EC4899';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(32, 32, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(32, 32, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.arc(32, 32, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
}

const ASSET_DEFS: Array<{ id: TextureId; label: string; tint: string }> = [
  { id: 'acheron', label: 'acheron', tint: '#7A3540' },
  { id: 'ancients', label: 'ancients', tint: '#2B5B51' },
  { id: 'catacomb', label: 'catacomb', tint: '#5F6673' },
  { id: 'classic brick', label: 'classic brick', tint: '#B8BDC6' },
  { id: 'cocoarampage', label: 'cocoarampage', tint: '#5A3B2B' },
  { id: 'deathbykitty', label: 'deathbykitty', tint: '#D946EF' },
  { id: 'deathbypuppy', label: 'deathbypuppy', tint: '#2EC4B6' },
  { id: 'emerald jormungandr', label: 'emerald jormungandr', tint: '#16C65B' },
  { id: 'icarus fell', label: 'icarus fell', tint: '#0EA5E9' },
  { id: 'kami', label: 'kami', tint: '#E2DDD3' },
  { id: 'lastdive', label: 'lastdive', tint: '#2A7B7B' },
  { id: 'minotaur', label: 'minotaur', tint: '#3B66B8' },
  { id: 'paw', label: 'paw', tint: '#E68A1E' },
  { id: 'redtires', label: 'redtires', tint: '#8E2B2E' },
  { id: 'sputnik', label: 'sputnik', tint: '#8F7A42' },
  { id: 'suninleo', label: 'suninleo', tint: '#4338CA' },
  { id: 'sunset', label: 'sunset', tint: '#C84B31' },
  { id: 'target', label: 'target', tint: '#C0267A' },
];

const assetCache = new Map<TextureId, TextureAsset>();
const textureListeners = new Set<() => void>();
let catacombLoadStarted = false;

export function subscribeTextureUpdates(listener: () => void): () => void {
  textureListeners.add(listener);
  return () => {
    textureListeners.delete(listener);
  };
}

function notifyTextureUpdates() {
  textureListeners.forEach((cb) => cb());
}

function computeAverageHex(ctx: CanvasRenderingContext2D, size: number): string {
  try {
    const data = ctx.getImageData(0, 0, size, size).data;
    let r = 0;
    let g = 0;
    let b = 0;
    let count = 0;
    const step = 16; // sample every 4th pixel for speed
    for (let i = 0; i < data.length; i += step) {
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
      count += 1;
    }
    if (count === 0) return '#5F6673';
    const toHex = (n: number) =>
      Math.max(0, Math.min(255, Math.round(n / count)))
        .toString(16)
        .padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  } catch {
    return '#5F6673';
  }
}

function startCatacombImageLoad() {
  if (catacombLoadStarted || typeof Image === 'undefined') return;
  catacombLoadStarted = true;

  const img = new Image();
  img.onload = () => {
    const existing = assetCache.get('catacomb');
    if (!existing) return;

    const side = Math.min(img.naturalWidth, img.naturalHeight);
    if (side <= 0) return;
    const sx = (img.naturalWidth - side) / 2;
    const sy = (img.naturalHeight - side) / 2;

    const hiCanvas = makeCanvas(IMAGE_TEXTURE_SIZE);
    const ctx = hiCanvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, side, side, 0, 0, IMAGE_TEXTURE_SIZE, IMAGE_TEXTURE_SIZE);

    existing.canvas = hiCanvas;
    existing.tint = computeAverageHex(ctx, IMAGE_TEXTURE_SIZE);
    existing.dataUrl = hiCanvas.toDataURL('image/png');
    existing.levels = null; // Force rebuild of 20 shaded brightness levels from real JPEG
    getTextureLevels('catacomb');
    notifyTextureUpdates();
  };
  img.onerror = () => {
    // Silently retain procedural fallback
  };
  img.src = catacombImageUrl;
}

export function getAllTextureAssets(): TextureAsset[] {
  if (assetCache.size === ASSET_DEFS.length) {
    startCatacombImageLoad();
    return ASSET_DEFS.map((d) => assetCache.get(d.id)!);
  }

  ASSET_DEFS.forEach((def) => {
    if (assetCache.has(def.id)) return;
    const canvas = makeCanvas(TEXTURE_SIZE);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      drawSwatch(def.id, ctx);
    }
    assetCache.set(def.id, {
      id: def.id,
      label: def.label,
      tint: def.tint,
      canvas,
      dataUrl: canvas.toDataURL('image/png'),
      levels: null,
    });
  });

  startCatacombImageLoad();
  return ASSET_DEFS.map((d) => assetCache.get(d.id)!);
}

export function getTextureAsset(id: TextureId): TextureAsset {
  if (!assetCache.has(id)) {
    getAllTextureAssets();
  }
  return assetCache.get(id)!;
}

/**
 * Lazily pre-bake 20 neutral grayscale brightness levels (index 0 darkest -> 19 full 1.0x).
 * Uses dynamic canvas.width / canvas.height so 256x256 catacomb.jpeg and 64x64 procedural swatches both work cleanly.
 */
export function getTextureLevels(id: TextureId): HTMLCanvasElement[] {
  const asset = getTextureAsset(id);
  if (asset.levels) return asset.levels;

  const w = asset.canvas.width;
  const h = asset.canvas.height;
  const levels: HTMLCanvasElement[] = [];
  for (let i = 0; i < SHADE_LEVELS; i += 1) {
    const brightness = 0.14 + (i / (SHADE_LEVELS - 1)) * 0.86;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.drawImage(asset.canvas, 0, 0);
      const darkAlpha = Math.max(0, 1 - brightness);
      if (darkAlpha > 0.005) {
        ctx.fillStyle = `rgba(0,0,0,${darkAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
      }
    }
    levels.push(c);
  }
  asset.levels = levels;
  return levels;
}

export function getShadeLevelIndex(brightness: number): number {
  const clamped = Math.max(0, Math.min(1, brightness));
  return Math.max(0, Math.min(SHADE_LEVELS - 1, Math.round(clamped * (SHADE_LEVELS - 1))));
}
