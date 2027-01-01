import * as THREE from 'three';
import {
  extraRepos,
  getOverflowProjects,
  type MORE_CARTRIDGE_META,
  type PrimaryType,
  type ProjectItem,
} from '../data/projects';
import { scrollState } from './scrollStore';

export interface CartridgeMeta {
  id: string;
  serial: string;
  backSerial?: string;
  backVersion?: string;
  backMode?: string;
  title: string;
  navLabel: string;
  shortPitch: string;
  color: string;
  textColor: string;
  stack: string[];
  version: string;
  year: string;
  primaryType?: PrimaryType;
  simKey?: string;
  previewImageUrl?: string;
  coldStartNote?: string;
  isMoreBay?: boolean;
  overflowCount?: number;
  repoCount?: number;
}

export interface CartridgeTextureBundle {
  shell: THREE.CanvasTexture;
  front: THREE.CanvasTexture;
  back: THREE.CanvasTexture;
  top: THREE.CanvasTexture;
  shellCanvas: HTMLCanvasElement;
  frontCanvas: HTMLCanvasElement;
  backCanvas: HTMLCanvasElement;
  topCanvas: HTMLCanvasElement;
  key: string;
}

const DISPLAY_FONT = "'Space Grotesk', system-ui, sans-serif";
const BODY_FONT = "'Inter', system-ui, sans-serif";
const MONO_FONT = "'JetBrains Mono', ui-monospace, monospace";

const INK = '#11111F';
const PAPER = '#F8F6F0';

const SHELL_W = 1440;
const SHELL_H = 930; // exact 2.40 / 1.55 ratio
const SCREEN_W = 1440;
const SCREEN_H = 768; // exact 1.875:1 widescreen ratio

const previewModules = import.meta.glob<string>(
  '../assets/previews/*.{webp,png,jpg,jpeg}',
  { eager: true, query: '?url', import: 'default' },
);

const LOCAL_PREVIEW_URLS: Record<string, string> = {};
for (const [path, url] of Object.entries(previewModules)) {
  const filename = path.split('/').pop() ?? '';
  const baseName = filename.replace(/\.[^.]+$/, '').toLowerCase();
  if (baseName && url) {
    LOCAL_PREVIEW_URLS[baseName] = url;
  }
}

function resolvePreviewImageUrl(meta: {
  id: string;
  simKey?: string;
  previewImageUrl?: string;
}): string | undefined {
  if (meta.previewImageUrl) return meta.previewImageUrl;
  return (
    LOCAL_PREVIEW_URLS[meta.id.toLowerCase()] ??
    (meta.simKey ? LOCAL_PREVIEW_URLS[meta.simKey.toLowerCase()] : undefined)
  );
}

const textureCache = new Map<string, CartridgeTextureBundle>();
const bundleMetaMap = new Map<string, { meta: CartridgeMeta; slotLabel: string; slotNumber: number }>();
const previewImageCache = new Map<string, HTMLImageElement>();
const edgeColorCache = new Map<string, string>();
let nameplateCache: { texture: THREE.CanvasTexture; canvas: HTMLCanvasElement } | null = null;
let fontsReadyBound = false;
let lastRefWidth =
  typeof document !== 'undefined'
    ? (document.documentElement.clientWidth || window.innerWidth || 1440)
    : 1440;
let lastRefHeight =
  typeof window !== 'undefined' ? (window.innerHeight || 768) : 768;
let lastRefNavH = 64;

function getLiveViewportMetrics() {
  const vw =
    typeof document !== 'undefined'
      ? document.documentElement.clientWidth || window.innerWidth || 1440
      : 1440;
  const vh = typeof window !== 'undefined' ? window.innerHeight || 768 : 768;
  const navEl =
    typeof document !== 'undefined' ? document.querySelector('header, nav') : null;
  const navH = navEl ? navEl.getBoundingClientRect().height : 64;
  return { vw, vh, navH };
}

function sampleEdgeBackgroundColor(
  img: HTMLImageElement,
  url: string,
  fallback: string,
): string {
  const cached = edgeColorCache.get(url);
  if (cached) return cached;
  try {
    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = 1;
    sampleCanvas.height = 1;
    const sctx = sampleCanvas.getContext('2d');
    if (sctx && img.naturalWidth > 12 && img.naturalHeight > 12) {
      sctx.drawImage(img, 6, 6, 1, 1, 0, 0, 1, 1);
      const data = sctx.getImageData(0, 0, 1, 1).data;
      if (data[3] > 200) {
        const hex = `#${data[0].toString(16).padStart(2, '0')}${data[1].toString(16).padStart(2, '0')}${data[2].toString(16).padStart(2, '0')}`;
        edgeColorCache.set(url, hex);
        return hex;
      }
    }
  } catch {
    // Fall back cleanly to meta.color on tainted canvas
  }
  return fallback;
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  baseSize: number,
  minSize: number,
  weight: string,
  fontFamily: string,
) {
  let size = baseSize;
  ctx.font = `${weight} ${size}px ${fontFamily}`;
  while (size > minSize && ctx.measureText(text).width > maxWidth) {
    size -= 1;
    ctx.font = `${weight} ${size}px ${fontFamily}`;
  }
  ctx.fillText(text, x, y, maxWidth);
}

export function toCartridgeMeta(
  item: ProjectItem | typeof MORE_CARTRIDGE_META,
): CartridgeMeta {
  if ('isFeatured' in item) {
    return {
      id: item.id,
      serial: item.serial,
      backSerial: item.backSerial,
      backVersion: item.backVersion,
      backMode: item.backMode,
      title: item.title,
      navLabel: item.navLabel,
      shortPitch: item.shortPitch,
      color: item.color,
      textColor: item.textColor,
      stack: item.stack,
      version: item.version,
      year: item.year,
      primaryType: item.primaryType,
      simKey: item.simKey,
      previewImageUrl: resolvePreviewImageUrl(item),
      coldStartNote: item.coldStartNote,
    };
  }

  const overflow = getOverflowProjects();
  return {
    id: item.id,
    serial: item.serial,
    title: item.title,
    navLabel: item.navLabel,
    shortPitch: item.shortPitch,
    color: item.color,
    textColor: item.textColor,
    stack: [`${overflow.length} Bonus Rig`, `${extraRepos.length} Repos`, 'Archive'],
    version: 'BAY',
    year: '2026',
    simKey: 'more',
    previewImageUrl: resolvePreviewImageUrl({ id: item.id, simKey: 'more' }),
    isMoreBay: true,
    overflowCount: overflow.length,
    repoCount: extraRepos.length,
  };
}

function makeCacheKey(meta: CartridgeMeta): string {
  return [
    meta.id,
    meta.serial,
    meta.backSerial ?? '',
    meta.backVersion ?? '',
    meta.backMode ?? '',
    meta.title,
    meta.navLabel,
    meta.color,
    meta.textColor,
    meta.version,
    meta.year,
    meta.primaryType ?? '',
    meta.previewImageUrl ?? '',
    meta.stack.join(','),
    meta.overflowCount ?? '',
    meta.repoCount ?? '',
  ].join('|');
}

function isLightColor(hex: string): boolean {
  return hex.toUpperCase() === '#FFFFFF';
}

function shadeHex(hex: string, factor: number): string {
  const c = new THREE.Color(hex);
  c.multiplyScalar(factor);
  return `#${c.getHexString()}`;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';

  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      lines.push(line);
      line = words[i];
      if (lines.length === maxLines - 1) {
        const rest = [line, ...words.slice(i + 1)].join(' ');
        if (ctx.measureText(rest).width > maxWidth) {
          let trimmed = rest;
          while (trimmed.length > 1 && ctx.measureText(`${trimmed}...`).width > maxWidth) {
            trimmed = trimmed.slice(0, -1);
          }
          lines.push(`${trimmed}...`);
        } else {
          lines.push(rest);
        }
        return lines;
      }
    } else {
      line = testLine;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawRivet(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, strokeCol: string) {
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.55, cy);
  ctx.lineTo(cx + r * 0.55, cy);
  ctx.stroke();
}

/**
 * Full-face retro-industrial cartridge faceplate texture (1440x930, matching 2.40 x 1.55).
 * Leaves the center 1.88:1 screen cutout solid #11111F (covered by the 3D bezel + screen plane).
 */
function drawFrontShellTexture(
  canvas: HTMLCanvasElement,
  meta: CartridgeMeta,
  slotLabel: string,
  slotNumber: number,
) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const lightText = isLightColor(meta.textColor);
  const fg = lightText ? '#FFFFFF' : INK;
  const subtleFg = lightText ? 'rgba(255,255,255,0.62)' : 'rgba(17,17,31,0.58)';
  const recessedColor = shadeHex(meta.color, 0.88);
  const grooveLine = shadeHex(meta.color, 0.66);

  // Base exact hex fill
  ctx.fillStyle = meta.color;
  ctx.fillRect(0, 0, w, h);

  // Outer crisp inset panel groove
  ctx.strokeStyle = grooveLine;
  ctx.lineWidth = 4;
  roundRect(ctx, 26, 26, w - 52, h - 52, 18);
  ctx.stroke();

  // Slightly darkened recessed faceplate bands inside groove
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // 4 outer corner recessed rivets/screws
  drawRivet(ctx, 56, 56, 11, subtleFg);
  drawRivet(ctx, w - 56, 56, 11, subtleFg);
  drawRivet(ctx, 56, h - 56, 11, subtleFg);
  drawRivet(ctx, w - 56, h - 56, 11, subtleFg);

  // Exact center 1.88:1 cutout matching Cartridge.tsx constants
  const cutW = w * 0.78;
  const cutH = cutW / 1.88;
  const cutX = (w - cutW) / 2;
  const cutY = (h - cutH) / 2;

  // Recessed outer bezel surround apron
  ctx.fillStyle = recessedColor;
  roundRect(ctx, cutX - 24, cutY - 22, cutW + 48, cutH + 44, 14);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Solid dark screen cutout interior (covered by 3D bezel + screen plane)
  ctx.fillStyle = INK;
  ctx.fillRect(cutX, cutY, cutW, cutH);

  // ===== TOP HEADER BAND (above screen) =====
  const topMidY = (cutY - 22) / 2 + 12;

  // Left: SLOT pill + serial + version
  ctx.fillStyle = INK;
  roundRect(ctx, 108, topMidY - 22, 146, 44, 9);
  ctx.fill();
  ctx.fillStyle = '#FFD426';
  ctx.font = `700 22px ${MONO_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(slotLabel, 181, topMidY + 1);
  ctx.textAlign = 'left';

  ctx.fillStyle = fg;
  ctx.font = `700 22px ${MONO_FONT}`;
  ctx.fillText(`${meta.serial}`, 272, topMidY + 1);
  ctx.fillStyle = subtleFg;
  ctx.font = `600 18px ${MONO_FONT}`;
  ctx.fillText(`// ${meta.version}`, 390, topMidY + 1);

  // Center: 4 embossed horizontal grip grooves flanking a crisp uppercase plate
  const labelText = meta.navLabel.toUpperCase();
  ctx.font = `700 18px ${DISPLAY_FONT}`;
  const plateW = Math.max(120, Math.min(200, ctx.measureText(labelText).width + 36));
  const plateX = w / 2 - plateW / 2;

  ctx.fillStyle = recessedColor;
  roundRect(ctx, plateX, topMidY - 18, plateW, 36, 6);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.fillText(labelText, w / 2, topMidY + 1);
  ctx.textAlign = 'left';

  [-14, -5, 5, 14].forEach((dy) => {
    ctx.fillStyle = grooveLine;
    // Left grooves
    roundRect(ctx, 540, topMidY + dy - 2, plateX - 556, 4, 2);
    ctx.fill();
    // Right grooves
    roundRect(ctx, plateX + plateW + 16, topMidY + dy - 2, 140, 4, 2);
    ctx.fill();
  });

  // Right: 5 vertical cooling-vent slits + green LED dot ringed in #11111F
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = INK;
    roundRect(ctx, w - 252 + i * 20, topMidY - 18, 9, 36, 4);
    ctx.fill();
  }
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(w - 116, topMidY, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.arc(w - 116, topMidY, 8.5, 0, Math.PI * 2);
  ctx.fill();

  // ===== LEFT & RIGHT SIDE RAILS =====
  // Calibration tick marks flanking bezel
  for (let i = 0; i < 11; i += 1) {
    const ty = cutY + 24 + (i * (cutH - 48)) / 10;
    const len = i % 5 === 0 ? 22 : 12;
    ctx.fillStyle = INK;
    ctx.fillRect(cutX - 24 - 10 - len, ty - 1.5, len, 3);
    ctx.fillRect(cutX + cutW + 24 + 10, ty - 1.5, len, 3);
  }

  // Left rail rotated micro-stamp: ABHISHEK // RIG-01 (no owem11)
  ctx.save();
  ctx.translate(64, h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = subtleFg;
  ctx.font = `700 17px ${MONO_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ABHISHEK // RIG-01', 0, 0);
  ctx.restore();

  // Right rail rotated micro-stamp: MODULE · 2026
  ctx.save();
  ctx.translate(w - 64, h / 2);
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = subtleFg;
  ctx.font = `700 17px ${MONO_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`MODULE · ${meta.year}`, 0, 0);
  ctx.restore();

  // ===== BOTTOM CHIN BAND (below screen, right above gold PCB pins) =====
  const botTop = cutY + cutH + 22;
  const botMidY = botTop + (h - 26 - botTop) / 2 - 4;
  const busNum = String(slotNumber).padStart(2, '0');

  // Left: REV 2026 · BUS-0X + micro-barcode / alignment dots
  ctx.fillStyle = fg;
  ctx.font = `700 19px ${MONO_FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillText(`REV ${meta.year} · BUS-${busNum}`, 108, botMidY - 12);

  // Micro barcode strip
  const bcX = 108;
  const bcY = botMidY + 8;
  const barWidths = [4, 2, 6, 2, 3, 5, 2, 4, 2, 7, 3, 2, 4, 5, 2, 3, 6, 2, 4];
  let curX = bcX;
  barWidths.forEach((bw, idx) => {
    if (idx % 2 === 0) {
      ctx.fillStyle = INK;
      ctx.fillRect(curX, bcY, bw, 18);
    }
    curX += bw + 4;
  });
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = i === 0 ? '#FFD426' : subtleFg;
    ctx.beginPath();
    ctx.arc(curX + 18 + i * 16, bcY + 9, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Center: Iconic downward insert chevron pointing straight toward gold PCB pins
  const chevX = w / 2;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(chevX - 24, botMidY - 16);
  ctx.lineTo(chevX + 24, botMidY - 16);
  ctx.lineTo(chevX, botMidY + 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = meta.color;
  ctx.beginPath();
  ctx.moveTo(chevX - 9, botMidY - 9);
  ctx.lineTo(chevX + 9, botMidY - 9);
  ctx.lineTo(chevX, botMidY + 6);
  ctx.closePath();
  ctx.fill();

  // Horizontal grip-rib lines flanking chevron
  [-10, 0, 10].forEach((dy) => {
    ctx.fillStyle = grooveLine;
    roundRect(ctx, chevX - 180, botMidY + dy - 2, 134, 4, 2);
    ctx.fill();
    roundRect(ctx, chevX + 46, botMidY + dy - 2, 134, 4, 2);
    ctx.fill();
  });

  // Right: Diagonal tech-stripe block + SIM MODULE micro-label
  ctx.save();
  roundRect(ctx, w - 300, botMidY - 22, 118, 44, 6);
  ctx.clip();
  ctx.fillStyle = recessedColor;
  ctx.fillRect(w - 300, botMidY - 22, 118, 44);
  ctx.fillStyle = INK;
  for (let i = -2; i < 9; i += 1) {
    ctx.beginPath();
    ctx.moveTo(w - 300 + i * 20, botMidY + 24);
    ctx.lineTo(w - 300 + i * 20 + 9, botMidY + 24);
    ctx.lineTo(w - 300 + i * 20 + 27, botMidY - 24);
    ctx.lineTo(w - 300 + i * 20 + 18, botMidY - 24);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  roundRect(ctx, w - 300, botMidY - 22, 118, 44, 6);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.font = `700 15px ${MONO_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('SIM', w - 108, botMidY - 9);
  ctx.fillStyle = subtleFg;
  ctx.font = `700 13px ${MONO_FONT}`;
  ctx.fillText('MODULE', w - 108, botMidY + 11);
  ctx.textAlign = 'left';
}

function drawSimulatorInterior(
  ctx: CanvasRenderingContext2D,
  meta: CartridgeMeta,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 14);
  ctx.clip();

  // Compact dark utility bar matching ProjectSection.tsx
  const barH = 40;
  ctx.fillStyle = INK;
  ctx.fillRect(x, y, w, barH);
  ctx.fillStyle = '#FFD426';
  ctx.font = `700 13px ${MONO_FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('>_', x + 16, y + barH / 2);
  ctx.fillStyle = '#F4F1EA';
  ctx.font = `600 13px ${MONO_FONT}`;
  ctx.fillText(
    meta.isMoreBay
      ? `${meta.title} — storage.box`
      : `${meta.title} — ${meta.simKey}.cartridge`,
    x + 40,
    y + barH / 2,
  );

  // LIVE SIM pill + 3 dots
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, x + w - 160, y + 9, 80, 22, 11);
  ctx.fill();
  ctx.fillStyle = '#00E676';
  ctx.beginPath();
  ctx.arc(x + w - 146, y + 20, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F4F1EA';
  ctx.font = `700 10px ${MONO_FONT}`;
  ctx.fillText('LIVE SIM', x + w - 136, y + 20);
  ['#FF3358', '#FFD426', '#00B86B'].forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x + w - 20 - idx * 16, y + barH / 2, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  const bx = x + 20;
  const by = y + barH + 18;
  const bw = w - 40;
  const bh = h - barH - 36;

  switch (meta.simKey) {
    case 'nirvana': {
      // Exact mirror of new Light (Pure White & Zinc White) Nirvana Lucid Control Overview screen
      const sy = y + barH;
      const sh = h - barH;
      ctx.fillStyle = '#F3F4F7';
      ctx.fillRect(x, sy, w, sh);

      // 1. Thin light top preview switcher bar (#E4E7EE)
      const swH = 26;
      ctx.fillStyle = '#E4E7EE';
      ctx.fillRect(x, sy, w, swH);
      ctx.fillStyle = '#DFE3EB';
      ctx.fillRect(x, sy + swH - 1, w, 1);

      ctx.fillStyle = '#DCF7E6';
      roundRect(ctx, x + 12, sy + 5, 76, 16, 4);
      ctx.fill();
      ctx.strokeStyle = '#16C65B';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#0B0C0F';
      ctx.font = `600 9px ${MONO_FONT}`;
      ctx.fillText('Desktop App', x + 20, sy + 13);
      ctx.fillStyle = '#5C6372';
      ctx.fillText('Taskbar Flyout   Dynamic Notch', x + 98, sy + 13);
      ctx.textAlign = 'right';
      ctx.fillText('Audio: OFF   Dark', x + w - 14, sy + 13);
      ctx.textAlign = 'left';

      // 2. Light app window title bar (#ECEEF2)
      const tbY = sy + swH;
      const tbH = 28;
      ctx.fillStyle = '#ECEEF2';
      ctx.fillRect(x, tbY, w, tbH);
      ctx.fillStyle = '#DFE3EB';
      ctx.fillRect(x, tbY + tbH - 1, w, 1);

      ctx.fillStyle = '#16C65B';
      roundRect(ctx, x + 12, tbY + 6, 16, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#0B0C0F';
      ctx.font = `700 8px ${MONO_FONT}`;
      ctx.fillText('NL', x + 14.5, tbY + 14.5);

      ctx.fillStyle = '#111318';
      ctx.font = `600 11px ${BODY_FONT}`;
      ctx.fillText('Nirvana Lucid Control', x + 36, tbY + 14);
      ctx.fillStyle = '#DCEFFB';
      roundRect(ctx, x + 158, tbY + 7, 36, 14, 3);
      ctx.fill();
      ctx.strokeStyle = '#82C8FA';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#0284C7';
      ctx.font = `700 8px ${MONO_FONT}`;
      ctx.fillText('DEMO', x + 166, tbY + 14);

      // 3. Left #ECEEF2 sidebar
      const sideY = tbY + tbH;
      const sideW = 148;
      const sideH = h - sideY + y;
      ctx.fillStyle = '#ECEEF2';
      ctx.fillRect(x, sideY, sideW, sideH);
      ctx.fillStyle = '#DFE3EB';
      ctx.fillRect(x + sideW - 1, sideY, 1, sideH);

      ctx.fillStyle = '#808796';
      ctx.font = `700 8px ${MONO_FONT}`;
      ctx.fillText('CONTROL', x + 14, sideY + 18);

      const navLabels = ['Overview', 'Modes', 'Sound EQ', 'Personalise', 'Protocol Lab'];
      navLabels.forEach((lbl, idx) => {
        const ny = sideY + 32 + idx * 30;
        if (idx === 0) {
          ctx.fillStyle = '#DCF7E6';
          roundRect(ctx, x + 10, ny, sideW - 20, 24, 6);
          ctx.fill();
          ctx.strokeStyle = '#16C65B';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.fillStyle = idx === 0 ? '#16C65B' : '#5C6372';
        ctx.beginPath();
        ctx.arc(x + 22, ny + 12, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = idx === 0 ? '#111318' : '#5C6372';
        ctx.font = `${idx === 0 ? '600' : '500'} 11px ${BODY_FONT}`;
        ctx.fillText(lbl, x + 32, ny + 12);
      });

      // Bottom sidebar white Demo Mode card
      const dmY = sideY + sideH - 68;
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, x + 10, dmY, sideW - 20, 56, 8);
      ctx.fill();
      ctx.strokeStyle = '#DFE3EB';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(x + 22, dmY + 16, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111318';
      ctx.font = `600 10px ${BODY_FONT}`;
      ctx.fillText('Demo Mode', x + 30, dmY + 16);
      ctx.fillStyle = '#F1F3F6';
      roundRect(ctx, x + 18, dmY + 30, sideW - 36, 18, 4);
      ctx.fill();
      ctx.strokeStyle = '#D5DBE5';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#111318';
      ctx.font = `600 9px ${BODY_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('Reconnect', x + sideW / 2, dmY + 39);
      ctx.textAlign = 'left';

      // 4. Right main Overview area (#F3F4F7)
      const mx = x + sideW + 20;
      const mw = w - sideW - 40;
      const my = sideY + 18;

      ctx.fillStyle = '#111318';
      ctx.font = `700 19px ${DISPLAY_FONT}`;
      ctx.fillText('Overview', mx, my + 8);
      ctx.fillStyle = '#5C6372';
      ctx.font = `500 9.5px ${BODY_FONT}`;
      ctx.fillText('Dual-bud RFCOMM telemetry, Fast Pair BLE case battery', mx, my + 24);

      // Green SpeakThru: OFF button
      ctx.fillStyle = '#16C65B';
      roundRect(ctx, mx + mw - 110, my, 110, 26, 7);
      ctx.fill();
      ctx.fillStyle = '#0B0C0F';
      ctx.font = `700 10px ${BODY_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('SpeakThru: OFF', mx + mw - 55, my + 13);
      ctx.textAlign = 'left';

      // White Device hero card
      const hy = my + 38;
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, mx, hy, mw, 64, 10);
      ctx.fill();
      ctx.strokeStyle = '#DFE3EB';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = '#F1F3F6';
      ctx.beginPath();
      ctx.arc(mx + 34, hy + 32, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#CDD3DF';
      ctx.stroke();
      // Light pearl-white trio earbud silhouette
      ctx.fillStyle = '#ECEFF5';
      roundRect(ctx, mx + 23, hy + 25, 22, 16, 5);
      ctx.fill();
      ctx.strokeStyle = '#9AA3B5';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#16C65B';
      ctx.beginPath();
      ctx.arc(mx + 34, hy + 33, 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#111318';
      ctx.font = `700 14px ${DISPLAY_FONT}`;
      ctx.fillText("Abhishek's Nirvana Lucid", mx + 68, hy + 22);
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(mx + 72, hy + 38, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5C6372';
      ctx.font = `500 9.5px ${BODY_FONT}`;
      ctx.fillText('Demo Mode — simulated earbuds', mx + 80, hy + 38);
      ctx.fillStyle = '#808796';
      ctx.font = `500 9px ${MONO_FONT}`;
      ctx.fillText('XX:XX:XX:XX:XX:XX  |  RFCOMM Ch. 3', mx + 68, hy + 52);

      // White Battery Status card with 3 emerald green progress rings (84%, 92%, 79%)
      const bty = hy + 78;
      const bth = 166;
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, mx, bty, mw, bth, 10);
      ctx.fill();
      ctx.strokeStyle = '#DFE3EB';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = '#111318';
      ctx.font = `700 12px ${BODY_FONT}`;
      ctx.fillText('Battery Status', mx + 14, bty + 18);
      ctx.fillStyle = '#5C6372';
      ctx.font = `500 8.5px ${MONO_FONT}`;
      ctx.fillText('RFCOMM 0x0CD6 + 0x0D01  |  Case Fast Pair 0xFE2C', mx + 14, bty + 32);

      // Three emerald rings with #DCE0E8 tracks & light silver/white earbud icons
      const rings: Array<{ lbl: string; pct: number; charge?: boolean }> = [
        { lbl: 'Left: 84%', pct: 84 },
        { lbl: 'Case: 92%', pct: 92, charge: true },
        { lbl: 'Right: 79%', pct: 79 },
      ];
      rings.forEach((rg, idx) => {
        const rcx = mx + ((idx + 0.5) / 3) * mw;
        const rcy = bty + 94;
        const rad = 36;
        // Empty track (#DCE0E8)
        ctx.strokeStyle = '#DCE0E8';
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(rcx, rcy, rad, -Math.PI / 2 + 0.3, Math.PI * 1.5 - 0.3);
        ctx.stroke();
        // Green progress arc (#16C65B)
        const span = (Math.PI * 2 - 0.6) * (rg.pct / 100);
        ctx.strokeStyle = '#16C65B';
        ctx.beginPath();
        ctx.arc(rcx, rcy, rad, -Math.PI / 2 + 0.3, -Math.PI / 2 + 0.3 + span);
        ctx.stroke();
        // 12 o'clock green badge
        ctx.fillStyle = '#16C65B';
        ctx.beginPath();
        ctx.arc(rcx, rcy - rad, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Inner light pearl/silver earbud or case icon
        ctx.fillStyle = '#ECEFF5';
        ctx.strokeStyle = '#9AA3B5';
        ctx.lineWidth = 1.2;
        if (idx === 1) {
          roundRect(ctx, rcx - 14, rcy - 11, 28, 22, 7);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#16C65B';
          ctx.beginPath();
          ctx.arc(rcx, rcy + 3, 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(rcx, rcy - 4, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          roundRect(ctx, rcx - 3, rcy, 6, 16, 3);
          ctx.fill();
          ctx.stroke();
        }
        // Label
        ctx.fillStyle = '#111318';
        ctx.font = `600 11px ${BODY_FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(rg.lbl, rcx, bty + 148);
        ctx.textAlign = 'left';
      });

      // 4 white bordered stat cards along bottom
      const sty = bty + bth + 14;
      const sth = Math.max(54, Math.min(72, h - (sty - y) - 18));
      const statW = (mw - 30) / 4;
      const stats = [
        ['ACTIVE MODE', 'ANC', '0x0901 notif'],
        ['SPEAKTHRU', 'OFF', '0x2003 sub 0x03'],
        ['PARTNER ROUTE', '--', 'Dynamic 0x0D00'],
        ['EQUALIZER', 'Local / APO', '10-band EQ'],
      ];
      stats.forEach(([lbl, val, sub], idx) => {
        const sx = mx + idx * (statW + 10);
        ctx.fillStyle = '#FFFFFF';
        roundRect(ctx, sx, sty, statW, sth, 9);
        ctx.fill();
        ctx.strokeStyle = '#DFE3EB';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#808796';
        ctx.font = `700 8px ${MONO_FONT}`;
        ctx.fillText(lbl, sx + 10, sty + 16);
        ctx.fillStyle = '#111318';
        ctx.font = `700 13px ${DISPLAY_FONT}`;
        ctx.fillText(val, sx + 10, sty + 36);
        ctx.fillStyle = '#5C6372';
        ctx.font = `500 8px ${MONO_FONT}`;
        ctx.fillText(sub, sx + 10, sty + 50);
      });
      break;
    }

    case 'deepfake': {
      // Exact mirror of new clean LIGHT-theme Live Pipeline view
      const sy = y + barH;
      const sh = h - barH;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x, sy, w, sh);

      // 1. Light #F8FAFC top 4-tab bar with coral underline on Live Pipeline
      const tabH = 30;
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(x, sy, w, tabH);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(x, sy + tabH - 1, w, 1);

      ctx.fillStyle = '#0F172A';
      ctx.font = `700 9.5px ${MONO_FONT}`;
      ctx.fillText('Live Pipeline', x + 16, sy + tabH / 2);
      ctx.fillStyle = '#FF3358';
      ctx.fillRect(x + 14, sy + tabH - 2.5, 76, 2.5);
      ctx.fillStyle = '#64748B';
      ctx.fillText('Metrics & Plots   Ablation & SOTA   Thesis & Setup', x + 106, sy + tabH / 2);

      // 2. Light pill control strip
      const scY = sy + tabH + 10;
      const scLabels = ['RV-RA · Real', 'RV-FA · Half-Fake', 'FV-RA · Half-Fake', 'FV-FA · Full Fake'];
      let sx = x + 14;
      scLabels.forEach((lbl, idx) => {
        const sw = idx === 0 ? 86 : 114;
        ctx.fillStyle = idx === 1 ? '#FF3358' : '#FFFFFF';
        roundRect(ctx, sx, scY, sw, 22, 5);
        ctx.fill();
        ctx.strokeStyle = idx === 1 ? '#FF3358' : '#CBD5E1';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = idx === 1 ? '#FFFFFF' : '#334155';
        ctx.font = `700 8.5px ${MONO_FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(lbl, sx + sw / 2, scY + 11);
        ctx.textAlign = 'left';
        sx += sw + 6;
      });

      // 3. Rounded #F8FAFC diagram card with crisp soft-blue visual + soft-amber acoustic -> soft-violet late fusion
      const dgY = scY + 34;
      const dgH = 198;
      ctx.fillStyle = '#F8FAFC';
      roundRect(ctx, x + 14, dgY, w - 28, dgH, 10);
      ctx.fill();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#64748B';
      ctx.font = `700 8.5px ${MONO_FONT}`;
      ctx.fillText('BIFURCATED LATE-FUSION ARCHITECTURE', x + 28, dgY + 18);

      const drawLightRow = (
        labels: string[],
        ry: number,
        fill: string,
        border: string,
        textCol: string,
        lineCol: string,
      ) => {
        const nw = 94;
        const gapX = 12;
        labels.forEach((lbl, i) => {
          const nx = x + 28 + i * (nw + gapX);
          ctx.fillStyle = fill;
          roundRect(ctx, nx, ry, nw, 46, 8);
          ctx.fill();
          ctx.strokeStyle = border;
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.fillStyle = textCol;
          ctx.font = `700 8.5px ${BODY_FONT}`;
          ctx.textAlign = 'center';
          ctx.fillText(lbl, nx + nw / 2, ry + 23);
          ctx.textAlign = 'left';
          if (i < labels.length - 1) {
            ctx.strokeStyle = lineCol;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(nx + nw, ry + 23);
            ctx.lineTo(nx + nw + gapX, ry + 23);
            ctx.stroke();
          }
        });
      };

      drawLightRow(['Input Video', 'Frame Ext.', 'XceptionNet', 'LSTM', 'Visual 512-D'], dgY + 42, '#EFF6FF', '#93C5FD', '#1E3A8A', '#2563EB');
      drawLightRow(['Input Audio', 'STFT', 'Mel 64×94', 'ResNet-18', 'Audio 512-D'], dgY + 122, '#FFFBEB', '#FCD34D', '#78350F', '#D97706');

      // Orthogonal merge lines into violet Late Fusion
      const mergeX = x + 28 + 5 * 94 + 4 * 12;
      const fx = mergeX + 26;
      ctx.strokeStyle = '#93C5FD';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(mergeX, dgY + 65);
      ctx.lineTo(mergeX + 12, dgY + 65);
      ctx.lineTo(mergeX + 12, dgY + 96);
      ctx.lineTo(fx, dgY + 96);
      ctx.stroke();

      ctx.strokeStyle = '#FCD34D';
      ctx.beginPath();
      ctx.moveTo(mergeX, dgY + 145);
      ctx.lineTo(mergeX + 12, dgY + 145);
      ctx.lineTo(mergeX + 12, dgY + 112);
      ctx.lineTo(fx, dgY + 112);
      ctx.stroke();

      ctx.fillStyle = '#F5F3FF';
      roundRect(ctx, fx, dgY + 78, 72, 52, 8);
      ctx.fill();
      ctx.strokeStyle = '#7C3AED';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#4C1D95';
      ctx.font = `700 8.5px ${BODY_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('Late Fusion', fx + 36, dgY + 98);
      ctx.font = `600 7.5px ${MONO_FONT}`;
      ctx.fillText('1024-D', fx + 36, dgY + 113);
      ctx.textAlign = 'left';

      // Right Sigmoid card
      const sgX = fx + 84;
      ctx.strokeStyle = '#C4B5FD';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(fx + 72, dgY + 104);
      ctx.lineTo(sgX, dgY + 104);
      ctx.stroke();

      ctx.fillStyle = '#FFF1F2';
      roundRect(ctx, sgX, dgY + 78, Math.max(54, x + w - 26 - sgX), 52, 8);
      ctx.fill();
      ctx.strokeStyle = '#FDA4AF';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#9F1239';
      ctx.font = `700 8.5px ${BODY_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('Sigmoid', sgX + Math.max(54, x + w - 26 - sgX) / 2, dgY + 98);
      ctx.fillText('0.99', sgX + Math.max(54, x + w - 26 - sgX) / 2, dgY + 113);
      ctx.textAlign = 'left';

      // 4. Bottom 3 crisp white/tinted summary cards
      const btY = dgY + dgH + 12;
      const btH = Math.max(76, sh - (btY - sy) - 16);
      const cw = (w - 28 - 20) / 3;

      // Card 1: Node Inspector
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, x + 14, btY, cw, btH, 10);
      ctx.fill();
      ctx.strokeStyle = '#E2E8F0';
      ctx.stroke();
      ctx.fillStyle = '#EDE9FE';
      roundRect(ctx, x + 26, btY + 12, 48, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#5B21B6';
      ctx.font = `700 7.5px ${MONO_FONT}`;
      ctx.fillText('FUSION', x + 34, btY + 20);
      ctx.fillStyle = '#0F172A';
      ctx.font = `700 11px ${DISPLAY_FONT}`;
      ctx.fillText('Late Fusion', x + 82, btY + 20);
      ctx.fillStyle = '#CBD5E1';
      roundRect(ctx, x + 26, btY + 42, cw - 36, 7, 3.5);
      ctx.fill();
      roundRect(ctx, x + 26, btY + 56, cw - 72, 7, 3.5);
      ctx.fill();

      // Card 2: Independent Branch Scores
      const c2x = x + 14 + cw + 10;
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, c2x, btY, cw, btH, 10);
      ctx.fill();
      ctx.strokeStyle = '#E2E8F0';
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.font = `700 9px ${BODY_FONT}`;
      ctx.fillText('Visual  0.07', c2x + 12, btY + 20);
      ctx.fillStyle = '#F1F5F9';
      roundRect(ctx, c2x + 12, btY + 30, cw - 24, 7, 3.5);
      ctx.fill();
      ctx.fillStyle = '#2563EB';
      roundRect(ctx, c2x + 12, btY + 30, (cw - 24) * 0.08, 7, 3.5);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.fillText('Audio   0.98', c2x + 12, btY + 52);
      ctx.fillStyle = '#F1F5F9';
      roundRect(ctx, c2x + 12, btY + 62, cw - 24, 7, 3.5);
      ctx.fill();
      ctx.fillStyle = '#D97706';
      roundRect(ctx, c2x + 12, btY + 62, (cw - 24) * 0.98, 7, 3.5);
      ctx.fill();

      // Card 3: Soft-rose FORGED verdict card
      const c3x = c2x + cw + 10;
      ctx.fillStyle = '#FFF1F2';
      roundRect(ctx, c3x, btY, cw, btH, 10);
      ctx.fill();
      ctx.strokeStyle = '#FDA4AF';
      ctx.stroke();
      ctx.fillStyle = '#64748B';
      ctx.font = `700 8px ${MONO_FONT}`;
      ctx.fillText('P(FAKE)', c3x + 12, btY + 18);
      ctx.fillStyle = '#E11D48';
      roundRect(ctx, c3x + cw - 66, btY + 10, 54, 16, 8);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 7.5px ${MONO_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('FORGED', c3x + cw - 39, btY + 18);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#9F1239';
      ctx.font = `700 32px ${DISPLAY_FONT}`;
      ctx.fillText('0.99', c3x + 12, btY + 54);
      break;
    }

    case 'mediahub': {
      ctx.fillStyle = '#E6F4F6';
      ctx.fillRect(x, y + barH, w, h - barH);

      // Subtle paper grid
      ctx.strokeStyle = 'rgba(17,17,31,0.06)';
      ctx.lineWidth = 1;
      for (let gx = x; gx < x + w; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, y + barH);
        ctx.lineTo(gx, y + h);
        ctx.stroke();
      }
      for (let gy = y + barH; gy < y + h; gy += 32) {
        ctx.beginPath();
        ctx.moveTo(x, gy);
        ctx.lineTo(x + w, gy);
        ctx.stroke();
      }

      // Centered Pixel phone mockup
      const phW = 248;
      const phH = bh - 10;
      const phX = bx + bw * 0.14;
      const phY = by + 5;
      ctx.fillStyle = '#0F172A';
      roundRect(ctx, phX, phY, phW, phH, 28);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `600 10px ${MONO_FONT}`;
      ctx.fillText('19:30', phX + 18, phY + 19);
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(phX + phW / 2, phY + 18, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#131C31';
      ctx.fillRect(phX + 6, phY + 32, phW - 12, 30);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 13px ${DISPLAY_FONT}`;
      ctx.fillText('MediaHub', phX + 16, phY + 47);
      ctx.fillStyle = '#00E676';
      roundRect(ctx, phX + phW - 84, phY + 39, 68, 16, 8);
      ctx.fill();

      // 2x3 gradient poster cards
      const posterCols = [
        ['#005F73', '#0A9396'],
        ['#3A0CA3', '#4CC9F0'],
        ['#9B2226', '#EE9B00'],
        ['#1D3557', '#457B9D'],
        ['#283618', '#DDA15E'],
        ['#FF3358', '#FF9F1C'],
      ];
      posterCols.forEach(([c1, c2], idx) => {
        const px = phX + 16 + (idx % 2) * 112;
        const py = phY + 76 + Math.floor(idx / 2) * 114;
        const grad = ctx.createLinearGradient(px, py, px + 102, py + 66);
        grad.addColorStop(0, c1);
        grad.addColorStop(1, c2);
        ctx.fillStyle = grad;
        roundRect(ctx, px, py, 102, 64, 8);
        ctx.fill();
        ctx.fillStyle = '#192338';
        ctx.fillRect(px, py + 60, 102, 38);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(px + 8, py + 69, 58, 6);
        ctx.fillStyle = '#FFD426';
        ctx.fillRect(px + 8, py + 82, 30, 5);
      });

      ctx.fillStyle = INK;
      ctx.fillRect(phX + 6, phY + phH - 42, phW - 12, 36);
      ['#38BDF8', '#64748B', '#64748B'].forEach((c, idx) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(phX + 52 + idx * 72, phY + phH - 24, 6, 0, Math.PI * 2);
        ctx.fill();
      });

      // White Unified Media Hub Demo side card
      const sx = phX + phW + 46;
      const sw = Math.min(286, bw - (sx - bx) - 18);
      const sy = phY + phH * 0.16;
      const sh = phH * 0.68;
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, sx, sy, sw, sh, 14);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.stroke();

      ctx.fillStyle = '#E6F4F6';
      roundRect(ctx, sx + 18, sy + 20, 148, 22, 5);
      ctx.fill();
      ctx.fillStyle = '#007B89';
      ctx.font = `700 10px ${MONO_FONT}`;
      ctx.fillText('SUPABASE · MOCK SYNC', sx + 26, sy + 31);

      ctx.fillStyle = INK;
      ctx.font = `700 20px ${DISPLAY_FONT}`;
      ctx.fillText('Unified Media', sx + 18, sy + 64);
      ctx.fillText('Hub Demo', sx + 18, sy + 88);

      // 2 saved / All readout boxes
      const rw = (sw - 46) / 2;
      ctx.fillStyle = '#F4F1EA';
      roundRect(ctx, sx + 18, sy + 114, rw, 52, 8);
      ctx.fill();
      roundRect(ctx, sx + 28 + rw, sy + 114, rw, 52, 8);
      ctx.fill();
      ctx.fillStyle = '#4A4A5E';
      ctx.font = `600 10px ${MONO_FONT}`;
      ctx.fillText('Watchlist', sx + 28, sy + 130);
      ctx.fillText('Source', sx + 38 + rw, sy + 130);
      ctx.fillStyle = INK;
      ctx.font = `700 15px ${MONO_FONT}`;
      ctx.fillText('2 saved', sx + 28, sy + 150);
      ctx.fillText('All', sx + 38 + rw, sy + 150);

      // Cyan Simulate push button + Reset demo
      ctx.fillStyle = '#00A6B8';
      roundRect(ctx, sx + 18, sy + 184, sw - 36, 40, 8);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 12px ${MONO_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('Simulate push', sx + sw / 2, sy + 204);

      ctx.fillStyle = '#F4F1EA';
      roundRect(ctx, sx + 18, sy + 236, sw - 36, 38, 8);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.fillText('Reset demo', sx + sw / 2, sy + 255);
      ctx.textAlign = 'left';
      break;
    }

    case 'animerch': {
      // Exact mirror of pure white Studio White Animerch homepage (no double browser chrome)
      const sy = y + barH;
      const sh = h - barH;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x, sy, w, sh);

      // 1. Centered bold black ANIMERCH wordmark
      ctx.fillStyle = '#0A0A0A';
      ctx.font = `700 32px ${DISPLAY_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ANIMERCH', x + w / 2, sy + 32);
      ctx.textAlign = 'left';

      // 2. Full-width solid black navbar bar
      const navY = sy + 62;
      const navH = 38;
      ctx.fillStyle = '#000000';
      ctx.fillRect(x, navY, w, navH);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `600 9px ${MONO_FONT}`;
      ctx.fillText('HOME   CATEGORIES ▾   BEST SELLERS   PREMIUM   SUPPORT', x + 16, navY + navH / 2);

      // Dark rounded Search merch... pill
      const srW = 148;
      const srX = x + w / 2 + 48;
      ctx.fillStyle = '#242424';
      roundRect(ctx, srX, navY + 8, srW, 22, 11);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#9CA3AF';
      ctx.font = `500 8.5px ${BODY_FONT}`;
      ctx.fillText('Search merch...', srX + 12, navY + navH / 2);

      // Palette dot + Bag dot + crisp white LOGIN pill
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x + w - 98, navY + navH / 2, 4.5, 0, Math.PI * 2);
      ctx.fill();
      roundRect(ctx, x + w - 66, navY + 8, 50, 22, 11);
      ctx.fill();
      ctx.fillStyle = '#000000';
      ctx.font = `700 8.5px ${MONO_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('LOGIN', x + w - 41, navY + navH / 2);
      ctx.textAlign = 'left';

      // 3. RECOMMENDED heading + thin divider
      const recX = x + 28;
      const recW = w - 56;
      const recY = navY + navH + 22;
      ctx.fillStyle = '#6B7280';
      ctx.font = `600 8px ${MONO_FONT}`;
      ctx.fillText('—  FOR YOU · LRS RANKED', recX, recY);
      ctx.fillStyle = '#0A0A0A';
      ctx.font = `700 22px ${DISPLAY_FONT}`;
      ctx.fillText('RECOMMENDED', recX, recY + 20);
      ctx.fillStyle = '#E5E7EB';
      ctx.fillRect(recX, recY + 38, recW, 1.5);

      // 4-column minimalist product cards
      const gap = 14;
      const cardW = (recW - gap * 3) / 4;
      const cardY = recY + 50;
      const cardH = 194;
      const cardArtColors = ['#141418', '#111216', '#4A5568', '#E5E7EB'];
      const cardLrs = ['LRS 94%', 'LRS 95%', 'LRS 92%', 'LRS 93%'];
      const cardPrices = ['₹1,299', '₹2,899', '₹3,499', '₹4,299'];

      for (let i = 0; i < 4; i += 1) {
        const cx = recX + i * (cardW + gap);
        ctx.fillStyle = '#FFFFFF';
        roundRect(ctx, cx, cardY, cardW, cardH, 6);
        ctx.fill();
        ctx.strokeStyle = '#E5E7EB';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Studio gray square image backdrop
        ctx.fillStyle = '#F6F6F7';
        roundRect(ctx, cx + 1, cardY + 1, cardW - 2, 128, 5);
        ctx.fill();

        // Tiny dark geometric product motif
        ctx.fillStyle = cardArtColors[i];
        roundRect(ctx, cx + cardW / 2 - 22, cardY + 42, 44, 52, 6);
        ctx.fill();
        ctx.fillStyle = '#E11D48';
        ctx.beginPath();
        ctx.arc(cx + cardW / 2, cardY + 68, 8, 0, Math.PI * 2);
        ctx.fill();

        // Tiny LRS tag
        ctx.fillStyle = '#FFFFFF';
        roundRect(ctx, cx + 7, cardY + 7, 42, 14, 3);
        ctx.fill();
        ctx.strokeStyle = '#E5E7EB';
        ctx.stroke();
        ctx.fillStyle = '#0A0A0A';
        ctx.font = `700 7px ${MONO_FONT}`;
        ctx.fillText(cardLrs[i], cx + 12, cardY + 14);

        // Title bar & price
        ctx.fillStyle = '#0A0A0A';
        roundRect(ctx, cx + 10, cardY + 142, cardW * 0.72, 7, 3);
        ctx.fill();
        ctx.fillStyle = '#6B7280';
        roundRect(ctx, cx + 10, cardY + 155, cardW * 0.4, 5, 2.5);
        ctx.fill();
        ctx.fillStyle = '#0A0A0A';
        ctx.font = `700 10px ${MONO_FONT}`;
        ctx.fillText(cardPrices[i], cx + 10, cardY + 177);
        ctx.fillStyle = '#0A0A0A';
        roundRect(ctx, cx + cardW - 38, cardY + 168, 28, 16, 3);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 7px ${MONO_FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('ADD', cx + cardW - 24, cardY + 176);
        ctx.textAlign = 'left';
      }

      // 4. NEW ARRIVALS heading peeking below
      const newY = cardY + cardH + 22;
      ctx.fillStyle = '#6B7280';
      ctx.font = `600 8px ${MONO_FONT}`;
      ctx.fillText('—  JUST DROPPED', recX, newY);
      ctx.fillStyle = '#0A0A0A';
      ctx.font = `700 22px ${DISPLAY_FONT}`;
      ctx.fillText('NEW ARRIVALS', recX, newY + 20);
      ctx.fillStyle = '#E5E7EB';
      ctx.fillRect(recX, newY + 38, recW, 1.5);
      break;
    }

    case 'raycast': {
      // Exact mirror of dark RayCasting01 Split View
      const sy = y + barH;
      const sh = h - barH;
      ctx.fillStyle = '#0B0E14';
      ctx.fillRect(x, sy, w, sh);

      // 1. Single dark top telemetry HUD bar
      const hudH = 30;
      ctx.fillStyle = '#0D1118';
      ctx.fillRect(x, sy, w, hudH);
      ctx.fillStyle = '#1E2532';
      ctx.fillRect(x, sy + hudH - 1, w, 1);

      const segs: Array<[string, string, string?]> = [
        ['FPS', '60.0'],
        ['VIEW', 'Split'],
        ['RAYS', '640'],
        ['FISHEYE', 'Corrected'],
        ['MODE', 'Textured'],
        ['PACK', 'Catacomb'],
      ];
      let hx = x + 12;
      ctx.textBaseline = 'middle';
      segs.forEach(([k, v], idx) => {
        ctx.fillStyle = '#64748B';
        ctx.font = `600 9.5px ${MONO_FONT}`;
        ctx.fillText(k, hx, sy + hudH / 2);
        hx += ctx.measureText(k).width + 6;
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 9.5px ${MONO_FONT}`;
        ctx.fillText(v, hx, sy + hudH / 2);
        hx += ctx.measureText(v).width + 12;
        if (idx < segs.length - 1) {
          ctx.fillStyle = '#1E2532';
          ctx.fillRect(hx - 6, sy + 6, 1, hudH - 12);
        }
      });

      // 2. Main Split View cards
      const botH = 24;
      const vpY = sy + hudH + 10;
      const vpH = sh - hudH - botH - 20;
      const vpX = x + 10;
      const vpW = w - 20;
      const leftW = Math.round(vpW * 0.39);
      const rightX = vpX + leftW + 10;
      const rightW = vpW - leftW - 10;

      // Left rounded 2D DDA grid card
      ctx.fillStyle = '#0F131A';
      roundRect(ctx, vpX, vpY, leftW, vpH, 8);
      ctx.fill();
      ctx.strokeStyle = '#222936';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#CBD5E1';
      ctx.font = `700 9px ${MONO_FONT}`;
      ctx.fillText('2D TOP-DOWN DDA GRID', vpX + 10, vpY + 14);
      ctx.fillStyle = '#64748B';
      ctx.textAlign = 'right';
      ctx.fillText('128/640 rays shown', vpX + leftW - 10, vpY + 14);
      ctx.textAlign = 'left';

      // Exact 16x12 wall grid inside left card
      const mapRows = [
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 0, 0, 2, 2, 2, 2, 0, 0, 0, 3, 3, 3, 0, 0, 1],
        [1, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 3, 0, 0, 1],
        [1, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 3, 0, 0, 1],
        [1, 0, 0, 4, 4, 4, 2, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 0, 4, 0, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 3, 3, 3, 0, 4, 0, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 0, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 2, 4, 0, 1],
        [1, 0, 0, 4, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      ];
      const cell = Math.min((leftW - 24) / 16, (vpH - 58) / 12);
      const gx0 = vpX + (leftW - cell * 16) / 2;
      const gy0 = vpY + 26 + (vpH - 58 - cell * 12) / 2;
      ctx.fillStyle = '#0B0F16';
      ctx.fillRect(gx0, gy0, cell * 16, cell * 12);
      const tints = ['#5F6673', '#5F6673', '#5F6673', '#5F6673'];
      for (let r = 0; r < 12; r += 1) {
        for (let c = 0; c < 16; c += 1) {
          const val = mapRows[r][c];
          if (val > 0) {
            ctx.fillStyle = tints[val - 1];
            ctx.fillRect(gx0 + c * cell + 0.5, gy0 + r * cell + 0.5, cell - 1, cell - 1);
          }
        }
      }

      // Blue #5b8def / Amber #e6a23c ray fan from (2.05, 4.45)
      const plX = gx0 + 2.05 * cell;
      const plY = gy0 + 4.45 * cell;
      for (let i = 0; i < 24; i += 1) {
        const a = -0.52 + (i / 23) * 1.04;
        const dist = i < 9 ? 3.8 : 4.6;
        const hitX = plX + Math.cos(a) * cell * Math.min(3.9, dist);
        const hitY = plY + Math.sin(a) * cell * Math.min(2.6, Math.abs(Math.sin(a)) * 3.8);
        const isV = i >= 6 && i <= 17;
        ctx.strokeStyle = isV ? 'rgba(91,141,239,0.42)' : 'rgba(230,162,60,0.42)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(plX, plY);
        ctx.lineTo(hitX, hitY);
        ctx.stroke();
        ctx.fillStyle = isV ? '#5b8def' : '#e6a23c';
        ctx.beginPath();
        ctx.arc(hitX, hitY, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(plX, plY, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Tiny legend dots bottom of 2D card
      ctx.font = `600 8px ${MONO_FONT}`;
      ctx.fillStyle = '#94A3B8';
      ctx.fillText('1 catacomb  2 catacomb  3 catacomb  4 catacomb', vpX + 10, vpY + vpH - 12);

      // Right rounded 2.5D card (matte dark ceiling/floor + stone-cobble catacomb walls)
      ctx.save();
      roundRect(ctx, rightX, vpY, rightW, vpH, 8);
      ctx.clip();
      const midY = vpY + vpH / 2;
      const cGrad = ctx.createLinearGradient(0, vpY, 0, midY);
      cGrad.addColorStop(0, '#0B0E14');
      cGrad.addColorStop(1, '#131822');
      ctx.fillStyle = cGrad;
      ctx.fillRect(rightX, vpY, rightW, vpH / 2);
      const fGrad = ctx.createLinearGradient(0, midY, 0, vpY + vpH);
      fGrad.addColorStop(0, '#181E29');
      fGrad.addColorStop(1, '#0D1117');
      ctx.fillStyle = fGrad;
      ctx.fillRect(rightX, midY, rightW, vpH / 2);

      // Perspective dark charcoal/gray stone-cobble catacomb walls with neutral directional shading
      const slices = 44;
      for (let i = 0; i < slices; i += 1) {
        const t = i / (slices - 1);
        const wallH = vpH * (0.36 + Math.abs(t - 0.5) * 0.72);
        const sx = rightX + (i * rightW) / slices;
        const sw = rightW / slices + 1;
        const isSideFace = t > 0.45 && t < 0.8;
        const base = isSideFace ? 66 : 92;
        const mortar = i % 3 === 0 ? -18 : ((i * 11) % 14) - 6;
        const shade = Math.max(32, Math.min(132, base + mortar));
        ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
        ctx.fillRect(sx, midY - wallH / 2, sw, wallH);
        // Subtle horizontal cobble mortar courses
        ctx.fillStyle = 'rgba(12,15,22,0.42)';
        const rows = 5;
        for (let rr = 1; rr < rows; rr += 1) {
          const ry = midY - wallH / 2 + (rr * wallH) / rows;
          ctx.fillRect(sx, ry, sw, 2);
        }
      }
      ctx.restore();
      roundRect(ctx, rightX, vpY, rightW, vpH, 8);
      ctx.strokeStyle = '#222936';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // 3. Bottom keybind strip
      ctx.fillStyle = '#64748B';
      ctx.font = `500 9px ${MONO_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(
        'WASD Move · ←/→ Rotate · V View · F Fisheye · [ ] Rays · G Render Mode · 1-7 / T Pack · Tab Textures',
        x + w / 2,
        y + h - botH / 2,
      );
      ctx.textAlign = 'left';
      break;
    }

    default: {
      // MoreBay modular overflow tray
      ctx.fillStyle = '#E6F6FE';
      ctx.fillRect(x, y + barH, w, h - barH);

      ctx.fillStyle = '#38BDF8';
      roundRect(ctx, bx, by, bw, 36, 8);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = `700 12px ${MONO_FONT}`;
      ctx.fillText('OVERFLOW STORAGE TRAY', bx + 16, by + 18);

      // Compact typing-master amber module
      const ty = by + 50;
      ctx.fillStyle = '#141422';
      roundRect(ctx, bx, ty, bw, 178, 11);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#E5A00D';
      roundRect(ctx, bx + 16, ty + 16, bw - 32, 36, 7);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.font = `700 14px ${MONO_FONT}`;
      ctx.fillText('typing-master · 15s / 30s · 72-word dev bank', bx + 28, ty + 34);
      ctx.fillStyle = '#F4F1EA';
      ctx.font = `600 24px ${MONO_FONT}`;
      ctx.fillText('code. plug in. run_', bx + 28, ty + 112);

      // 2x2 compact repo cards
      const gy = ty + 194;
      const gw = (bw - 18) / 2;
      const gh = (bh - (gy - by) - 16) / 2;
      ['GDSC GBU', 'Pygame-II', 'MinorProject', 'DXB Decor'].forEach((name, idx) => {
        const rx = bx + (idx % 2) * (gw + 18);
        const ry = gy + Math.floor(idx / 2) * (gh + 16);
        ctx.fillStyle = '#FFFFFF';
        roundRect(ctx, rx, ry, gw, gh, 10);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.font = `700 18px ${DISPLAY_FONT}`;
        ctx.fillText(name, rx + 18, ry + 32);
        ctx.fillStyle = '#EAE5DA';
        roundRect(ctx, rx + 18, ry + 54, 78, 20, 5);
        ctx.fill();
      });
      break;
    }
  }

  ctx.restore();

  roundRect(ctx, x, y, w, h, 14);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
}

/**
 * 1:1 widescreen preview screen canvas (1440x768, matching ProjectSection max-w-[1560px]).
 */
function drawFrontScreenTexture(
  canvas: HTMLCanvasElement,
  meta: CartridgeMeta,
  slotLabel: string,
) {
  const W = canvas.width;
  const H = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Solid accent background matching settled ProjectSection exactly
  ctx.fillStyle = meta.color;
  ctx.fillRect(0, 0, W, H);

  // Optional real screenshot override matching SceneController's exact vw x vh + navH letterbox
  const previewUrl = resolvePreviewImageUrl(meta);
  const loadedImg = previewUrl ? previewImageCache.get(previewUrl) : undefined;
  if (previewUrl && loadedImg && loadedImg.complete && loadedImg.naturalWidth > 0) {
    const bgHex = sampleEdgeBackgroundColor(loadedImg, previewUrl, meta.color);
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, W, H);

    const { vw, vh, navH } = getLiveViewportMetrics();
    lastRefWidth = vw;
    lastRefHeight = vh;
    lastRefNavH = navH;

    // Inset-crop 2 px from all 4 source edges to eliminate faint 1 px snip hairlines
    const crop = 2;
    const srcX = loadedImg.naturalWidth > crop * 2 ? crop : 0;
    const srcY = loadedImg.naturalHeight > crop * 2 ? crop : 0;
    const srcW = Math.max(1, loadedImg.naturalWidth - srcX * 2);
    const srcH = Math.max(1, loadedImg.naturalHeight - srcY * 2);

    let destX = 0;
    let destY = 0;
    let destW = W;
    let destH = H;

    if (vw >= vh) {
      // Desktop/landscape: mirror SceneController's exact scaleEl fit inside W x H (1440 x 768)
      const viewScale = Math.min(W / vw, H / vh);
      const viewX = (W - vw * viewScale) / 2;
      const viewY = (H - vh * viewScale) / 2;
      destX = viewX;
      destY = viewY + navH * viewScale;
      destW = vw * viewScale;
      destH = Math.max(1, (vh - navH) * viewScale);
    }

    const fit = Math.min(destW / srcW, destH / srcH);
    const drawW = srcW * fit;
    const drawH = srcH * fit;
    const drawX = destX + (destW - drawW) / 2;
    const drawY = destY + (destH - drawH) / 2;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(loadedImg, srcX, srcY, srcW, srcH, drawX, drawY, drawW, drawH);
    return;
  }

  // For MORE bay, render a dedicated full-width centered bento preview (no left 30% column!)
  if (meta.isMoreBay) {
    // Bold pure-white centered heading
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 46px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('More Projects & Archives', W / 2, 102);
    ctx.textAlign = 'left';

    // Outer dark #11111F tray (wider, matching max-w-[1720px] & generous gaps)
    const trayX = 48;
    const trayY = 148;
    const trayW = W - 96;
    const trayH = H - 178;
    ctx.fillStyle = INK;
    roundRect(ctx, trayX, trayY, trayW, trayH, 16);
    ctx.fill();

    // Helper for full-width gold PCB teeth strip matching MoreBay.tsx
    const drawFullWidthGoldPins = (px: number, py: number, pw: number, ph: number) => {
      ctx.fillStyle = '#1A1A2C';
      ctx.fillRect(px, py, pw, ph);
      const pitch = 20;
      const toothW = 11;
      for (let gx = px + 9; gx < px + pw - toothW + 2; gx += pitch) {
        ctx.fillStyle = '#E5B84B';
        ctx.fillRect(gx, py, Math.min(toothW, px + pw - gx), ph);
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + pw, py);
      ctx.stroke();
    };

    const trayPad = 24;
    const gap = 22;

    // Top wide #38BDF8 typing-master mini-cartridge
    const topX = trayX + trayPad;
    const topY = trayY + trayPad;
    const topW = trayW - trayPad * 2;
    const topH = 262;
    ctx.fillStyle = '#38BDF8';
    roundRect(ctx, topX, topY, topW, topH, 10);
    ctx.fill();
    // Top spine bar
    ctx.fillStyle = 'rgba(17,17,31,0.12)';
    ctx.fillRect(topX, topY, topW, 24);
    ctx.fillStyle = INK;
    roundRect(ctx, topX + 20, topY + 5, 62, 14, 3);
    ctx.fill();
    ctx.fillStyle = '#FFD426';
    ctx.font = `700 9px ${MONO_FONT}`;
    ctx.fillText('MORE-01', topX + 30, topY + 12);
    // Tiny FLIP badge on spine right
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, topX + topW - 68, topY + 5, 46, 14, 3);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = `700 8px ${MONO_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('FLIP', topX + topW - 45, topY + 12);
    ctx.textAlign = 'left';

    // Flipped Layout: LEFT (~30%) dark title/pitch/white CTA, RIGHT (~70%) Obsidian typing-master screen
    const lfx = topX + 26;
    const lfw = topW * 0.28;
    ctx.fillStyle = INK;
    ctx.font = `700 32px ${DISPLAY_FONT}`;
    ctx.fillText('Typing Master', lfx, topY + 68);
    ctx.fillStyle = 'rgba(17,17,31,0.72)';
    roundRect(ctx, lfx, topY + 100, lfw * 0.92, 8, 4);
    ctx.fill();
    roundRect(ctx, lfx, topY + 116, lfw * 0.78, 8, 4);
    ctx.fill();
    roundRect(ctx, lfx, topY + 132, lfw * 0.62, 8, 4);
    ctx.fill();
    // Crisp white OPEN THE FULL WEBSITE button pill matching ProjectSection.tsx
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, lfx, topY + 164, Math.min(200, lfw * 0.88), 34, 7);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = `700 10px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('OPEN THE FULL WEBSITE', lfx + Math.min(200, lfw * 0.88) / 2, topY + 181);
    ctx.textAlign = 'left';

    // Right (~70%): Black-top utility frame + deep Obsidian #0B0C0F typing screen
    const scX = topX + topW * 0.32;
    const scY = topY + 34;
    const scW = topW * 0.68 - 22;
    const scH = 198;
    ctx.save();
    roundRect(ctx, scX, scY, scW, scH, 8);
    ctx.clip();
    // Utility bar
    ctx.fillStyle = INK;
    ctx.fillRect(scX, scY, scW, 20);
    ctx.fillStyle = '#FFD426';
    ctx.font = `700 8px ${MONO_FONT}`;
    ctx.fillText('>_ Typing Master', scX + 10, scY + 10);
    // Obsidian background
    ctx.fillStyle = '#0B0C0F';
    ctx.fillRect(scX, scY + 20, scW, scH - 20);
    // Subtle top glow
    const tg = ctx.createRadialGradient(scX + scW / 2, scY + 20, 10, scX + scW / 2, scY + 20, scW * 0.5);
    tg.addColorStop(0, 'rgba(34,40,52,0.7)');
    tg.addColorStop(1, 'rgba(11,12,15,0)');
    ctx.fillStyle = tg;
    ctx.fillRect(scX, scY + 20, scW, scH - 20);
    // Top-left brand mark + top-right frosted 15 30 60 120 pill
    ctx.fillStyle = '#F3F5F8';
    ctx.font = `600 9px ${BODY_FONT}`;
    ctx.fillText('typing-master', scX + 16, scY + 36);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, scX + scW - 126, scY + 27, 110, 18, 9);
    ctx.fill();
    ctx.fillStyle = '#F3F5F8';
    ctx.font = `600 8px ${MONO_FONT}`;
    ctx.fillText('15  30  60  120', scX + scW - 114, scY + 36);
    // Centered countdown 15 + 3 word lines with crisp white caret
    ctx.fillStyle = '#F3F5F8';
    ctx.font = `600 13px ${MONO_FONT}`;
    ctx.fillText('15', scX + 54, scY + 72);
    ctx.fillStyle = '#5C6270';
    ctx.font = `500 15px ${MONO_FONT}`;
    ctx.fillText('diameter thin hung born brass break', scX + 54, scY + 100);
    ctx.fillStyle = '#F3F5F8';
    ctx.fillRect(scX + 52, scY + 91, 2, 18);
    ctx.fillStyle = '#5C6270';
    ctx.fillText('trunk breeze thread family curious', scX + 54, scY + 124);
    ctx.fillText('suddenly chance group world quiet', scX + 54, scY + 148);
    // Bottom Tab + Enter & Obsidian pill
    ctx.fillStyle = '#8A909E';
    ctx.font = `500 8px ${MONO_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('Tab + Enter to restart', scX + scW / 2, scY + scH - 14);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#F3F5F8';
    ctx.fillText('Obsidian ▾', scX + scW - 14, scY + scH - 14);
    ctx.textAlign = 'left';
    ctx.restore();
    roundRect(ctx, scX, scY, scW, scH, 8);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
    // Bottom full-width gold PCB pins strip
    drawFullWidthGoldPins(topX, topY + topH - 14, topW, 14);

    // Bottom row: 4 colorful mini-cartridge cards with wider gaps & full-width gold pins
    const bColors = ['#F4C95D', '#C4B5FD', '#6EE7B7', '#FDA4AF'];
    const bNames = ['Pygame-II', 'MinorProject', 'GDSC GBU', 'DXB Decor'];
    const cardW = (topW - gap * 3) / 4;
    const cardY = topY + topH + gap;
    const cardH = trayY + trayH - trayPad - cardY;

    bColors.forEach((col, idx) => {
      const cx = topX + idx * (cardW + gap);
      ctx.fillStyle = col;
      roundRect(ctx, cx, cardY, cardW, cardH, 10);
      ctx.fill();
      ctx.fillStyle = 'rgba(17,17,31,0.12)';
      ctx.fillRect(cx, cardY, cardW, 20);
      // Tiny FLIP badge on spine right
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, cx + cardW - 50, cardY + 4, 34, 12, 3);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // White illustration screen
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, cx + 14, cardY + 32, cardW - 28, cardH * 0.44, 6);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Title + tiny bars
      ctx.fillStyle = INK;
      ctx.font = `700 18px ${DISPLAY_FONT}`;
      ctx.fillText(bNames[idx], cx + 16, cardY + cardH * 0.44 + 56);
      ctx.fillStyle = 'rgba(17,17,31,0.35)';
      roundRect(ctx, cx + 16, cardY + cardH * 0.44 + 78, cardW * 0.68, 7, 3.5);
      ctx.fill();
      // Full-width gold PCB pins strip at bottom
      drawFullWidthGoldPins(cx, cardY + cardH - 12, cardW, 12);
    });
    return;
  }

  // Shared ProjectSection.tsx max-w-[1560px] grid layout helper
  const vwRef = lastRefWidth;
  const padX = Math.max(0.035, (1 - Math.min(1, 1560 / vwRef)) / 2 + 0.025) * W;
  const contentTop = 0.13 * H;
  const contentBottom = 0.91 * H;
  const contentH = contentBottom - contentTop;

  const innerW = W - padX * 2;
  const leftW = innerW * 0.29;
  const gap = innerW * 0.03;
  const rightX = padX + leftW + gap;
  const rightW = innerW - leftW - gap;

  const lightText = isLightColor(meta.textColor);
  const fg = lightText ? '#FFFFFF' : INK;
  const mutedFg = lightText ? 'rgba(255,255,255,0.82)' : 'rgba(17,17,31,0.74)';
  const chipBg = lightText ? 'rgba(255,255,255,0.16)' : 'rgba(17,17,31,0.09)';
  const chipBorder = lightText ? 'rgba(255,255,255,0.38)' : 'rgba(17,17,31,0.28)';

  // ===== LEFT COLUMN: top-aligned stack with uniform gap below actual wrapped title lines =====
  ctx.font = `700 54px ${DISPLAY_FONT}`;
  const titleLines = wrapTextLines(ctx, meta.title, leftW, 3);
  ctx.font = `500 17px ${BODY_FONT}`;
  const pitchLines = wrapTextLines(ctx, meta.shortPitch, leftW, 2);

  const rowBadgeH = 30;
  const descBarsH = meta.isMoreBay ? 0 : 42;
  const chipsH = meta.isMoreBay ? 0 : 54;
  const ctaH = meta.isMoreBay ? 0 : 50;

  let y = contentTop + 8;

  // 1. Badge row
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, padX, y, 96, 28, 6);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = `700 12px ${MONO_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(meta.serial, padX + 48, y + 14);

  ctx.fillStyle = chipBg;
  roundRect(ctx, padX + 106, y, 80, 28, 6);
  ctx.fill();
  ctx.strokeStyle = chipBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.fillText(slotLabel, padX + 146, y + 14);
  ctx.textAlign = 'left';

  ctx.fillStyle = mutedFg;
  ctx.font = `600 12px ${MONO_FONT}`;
  ctx.fillText(`${meta.version} · ${meta.year}`, padX + 196, y + 14);
  y += rowBadgeH + 14;

  // 2. Bold Space Grotesk title (enlarged to match ProjectSection h2)
  ctx.fillStyle = fg;
  ctx.textBaseline = 'top';
  ctx.font = `700 54px ${DISPLAY_FONT}`;
  titleLines.forEach((line) => {
    ctx.fillText(line, padX, y);
    y += 53;
  });
  // Uniform vertical gap below actual title bottom (mirrors mt-8 lg:mt-10 xl:mt-12)
  y += 38;

  // 3. 2-line pitch + 3 muted description bars
  ctx.fillStyle = fg;
  ctx.font = `500 17px ${BODY_FONT}`;
  pitchLines.forEach((line) => {
    ctx.fillText(line, padX, y);
    y += 23;
  });
  if (!meta.isMoreBay) {
    y += 14;
    [0.95, 0.88, 0.62].forEach((ratio, idx) => {
      ctx.fillStyle = lightText ? 'rgba(255,255,255,0.28)' : 'rgba(17,17,31,0.22)';
      roundRect(ctx, padX, y + idx * 14, leftW * ratio, 7, 3.5);
      ctx.fill();
    });
    y += descBarsH;

    // 4. Compact stack chips row
    y += 20;
    let cx = padX;
    let cy = y;
    ctx.font = `700 12px ${MONO_FONT}`;
    meta.stack.slice(0, 5).forEach((tech) => {
      const tw = ctx.measureText(tech).width + 20;
      if (cx + tw > padX + leftW) {
        cx = padX;
        cy += 30;
      }
      if (cy - y > 40) return;
      ctx.fillStyle = chipBg;
      roundRect(ctx, cx, cy, tw, 24, 5);
      ctx.fill();
      ctx.strokeStyle = chipBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = fg;
      ctx.textBaseline = 'middle';
      ctx.fillText(tech, cx + 10, cy + 12);
      cx += tw + 8;
    });
    y += chipsH;

    // 5. Crisp primary CTA pill
    y += 16;
    const ctaLabel = meta.primaryType === 'app' ? 'GET THE APP' : 'OPEN THE FULL WEBSITE';
    const ctaW = Math.min(leftW, meta.primaryType === 'app' ? 160 : 228);
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, padX, y, ctaW, 42, 8);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = `700 13px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ctaLabel, padX + ctaW / 2, y + 21);
    ctx.textAlign = 'left';
    y += ctaH;

    // 6. Subtle coldStartNote box
    if (meta.coldStartNote) {
      y += 16;
      ctx.fillStyle = chipBg;
      roundRect(ctx, padX, y, leftW, 46, 8);
      ctx.fill();
      ctx.strokeStyle = chipBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#FFD426';
      ctx.beginPath();
      ctx.arc(padX + 16, y + 23, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = mutedFg;
      ctx.font = `500 11px ${MONO_FONT}`;
      ctx.fillText('Simulated browser preview ready.', padX + 30, y + 23);
    }
  }

  // ===== RIGHT COLUMN: Accurate 1:1 Simulator Interior =====
  drawSimulatorInterior(ctx, meta, rightX, contentTop, rightW, contentH);
}

function drawBackTexture(canvas: HTMLCanvasElement, meta: CartridgeMeta) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  ctx.fillStyle = INK;
  ctx.fillRect(20, 20, w - 40, 86);
  ctx.fillStyle = meta.color;
  ctx.fillRect(36, 38, 18, 50);

  ctx.fillStyle = '#F4F1EA';
  ctx.font = `700 32px ${DISPLAY_FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillText(meta.title, 72, 64);

  ctx.fillStyle = '#FFD426';
  ctx.font = `700 22px ${MONO_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('SPEC LABEL', w - 48, 64);
  ctx.textAlign = 'left';

  const serialText = meta.backSerial || meta.serial;
  const versionText = meta.backVersion || meta.version;
  const modeText = meta.backMode || 'CLIENT-SIDE';

  const rows: Array<[string, string]> = meta.isMoreBay
    ? [
        ['SERIAL', serialText],
        ['BONUS RIGS', `${meta.overflowCount ?? 0} CARTRIDGE`],
        ['EXTRA REPOS', `${meta.repoCount ?? 0} ARCHIVED`],
        ['EDITION', `${versionText} · ${meta.year}`],
      ]
    : [
        ['SERIAL', serialText],
        ['VERSION', versionText],
        ['YEAR', meta.year],
        ['MODE', modeText],
      ];

  rows.forEach(([label, val], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const rx = 56 + col * 468;
    const ry = 138 + row * 94;

    ctx.fillStyle = '#E8E4DA';
    roundRect(ctx, rx, ry, 440, 74, 8);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#4A4A5E';
    ctx.font = `700 16px ${MONO_FONT}`;
    ctx.textBaseline = 'top';
    ctx.fillText(label, rx + 18, ry + 12);

    ctx.fillStyle = INK;
    drawFittedText(ctx, val, rx + 18, ry + 37, 404, 26, 15, '700', MONO_FONT);
  });

  ctx.fillStyle = '#4A4A5E';
  ctx.font = `700 17px ${MONO_FONT}`;
  ctx.fillText('INCLUDED STACK / MODULES', 56, 344);

  let sx = 56;
  const sy = 376;
  ctx.font = `700 18px ${MONO_FONT}`;
  meta.stack.forEach((tech) => {
    const tw = ctx.measureText(tech).width + 30;
    if (sx + tw > w - 56) return;
    ctx.fillStyle = meta.color;
    roundRect(ctx, sx, sy, tw, 44, 7);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = meta.textColor;
    ctx.textBaseline = 'middle';
    ctx.fillText(tech, sx + 15, sy + 23);
    sx += tw + 12;
  });

  ctx.fillStyle = '#4A4A5E';
  ctx.font = `700 14px ${MONO_FONT}`;
  ctx.textBaseline = 'top';
  ctx.fillText('COOLING VENTS', 56, 466);
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = INK;
    roundRect(ctx, 56, 496 + i * 18, 360, 8, 4);
    ctx.fill();
  }

  const bx = w - 420;
  const by = 472;
  const bw = 360;
  const bh = 104;
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, bx, by, bw, bh, 6);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();

  let barX = bx + 20;
  let seed = meta.serial.charCodeAt(meta.serial.length - 1) || 7;
  while (barX < bx + bw - 26) {
    seed = (seed * 31 + 17) % 97;
    const width = seed % 4 === 0 ? 7 : seed % 3 === 0 ? 5 : 3;
    const gap = seed % 5 === 0 ? 6 : 4;
    ctx.fillStyle = INK;
    ctx.fillRect(barX, by + 14, width, bh - 44);
    barX += width + gap;
  }
  ctx.fillStyle = INK;
  ctx.font = `700 16px ${MONO_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`*${meta.serial}-${meta.year}*`, bx + bw / 2, by + bh - 24);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#4A4A5E';
  ctx.font = `600 14px ${MONO_FONT}`;
  ctx.fillText('DESIGNED BY ABHISHEK KUMAR · STATIC CARTRIDGE HARDWARE', 56, h - 54);
}

function drawTopTexture(canvas: HTMLCanvasElement, meta: CartridgeMeta, slotLabel: string) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = meta.color;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, w, 10);
  ctx.fillRect(0, h - 10, w, 10);

  const safePad = 88;

  ctx.fillStyle = INK;
  roundRect(ctx, safePad, 26, 176, h - 52, 10);
  ctx.fill();
  ctx.fillStyle = '#FFD426';
  ctx.font = `700 28px ${MONO_FONT}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(slotLabel, safePad + 88, h / 2 + 1);

  ctx.fillStyle = meta.textColor;
  ctx.font = `700 44px ${DISPLAY_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(meta.navLabel.toUpperCase(), w / 2 + 8, h / 2 + 2);

  ctx.fillStyle = isLightColor(meta.textColor)
    ? 'rgba(255,255,255,0.92)'
    : 'rgba(17,17,31,0.85)';
  ctx.font = `700 26px ${MONO_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(meta.serial, w - safePad, h / 2 + 2);
  ctx.textAlign = 'left';
}

function drawDeckNameplate(canvas: HTMLCanvasElement) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#FFD426';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.fillStyle = '#22C55E';
  ctx.fillRect(28, h / 2 - 10, 20, 20);

  ctx.fillStyle = '#F4F1EA';
  ctx.font = `700 38px ${MONO_FONT}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText('ABHISHEK // RIG-01', w / 2 + 6, h / 2 + 2);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#FFD426';
  ctx.fillRect(w - 50, h / 2 - 12, 8, 24);
  ctx.fillRect(w - 36, h / 2 - 12, 8, 24);
}

function createCanvasTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function loadOptionalPreviewImage(url: string) {
  if (typeof Image === 'undefined' || previewImageCache.has(url)) return;
  const img = new Image();
  if (/^https?:\/\//i.test(url)) {
    img.crossOrigin = 'anonymous';
  }
  img.onload = () => {
    textureCache.forEach((bundle, bundleKey) => {
      const metaEntry = bundleMetaMap.get(bundleKey);
      if (!metaEntry) return;
      if (resolvePreviewImageUrl(metaEntry.meta) !== url) return;
      drawFrontScreenTexture(bundle.frontCanvas, metaEntry.meta, metaEntry.slotLabel);
      bundle.front.colorSpace = THREE.SRGBColorSpace;
      bundle.front.anisotropy = 4;
      bundle.front.needsUpdate = true;
    });
    scrollState.onFrameInvalidate?.();
  };
  img.src = url;
  previewImageCache.set(url, img);
}

function ensureFontsReadyListener() {
  if (fontsReadyBound || typeof document === 'undefined' || !document.fonts?.ready) {
    return;
  }
  fontsReadyBound = true;
  document.fonts.ready.then(() => {
    textureCache.forEach((bundle) => {
      const entry = bundleMetaMap.get(bundle.key);
      if (!entry) return;
      drawFrontShellTexture(bundle.shellCanvas, entry.meta, entry.slotLabel, entry.slotNumber);
      drawFrontScreenTexture(bundle.frontCanvas, entry.meta, entry.slotLabel);
      drawBackTexture(bundle.backCanvas, entry.meta);
      drawTopTexture(bundle.topCanvas, entry.meta, entry.slotLabel);
      bundle.shell.needsUpdate = true;
      bundle.front.needsUpdate = true;
      bundle.back.needsUpdate = true;
      bundle.top.needsUpdate = true;
    });

    if (nameplateCache) {
      drawDeckNameplate(nameplateCache.canvas);
      nameplateCache.texture.needsUpdate = true;
    }
  });
}

export function getCartridgeTextures(
  meta: CartridgeMeta,
  slotIndex = 0,
): CartridgeTextureBundle {
  const slotLabel = meta.isMoreBay
    ? 'MORE'
    : `SLOT ${String(slotIndex + 1).padStart(2, '0')}`;
  const slotNumber = slotIndex + 1;
  const key = `${makeCacheKey(meta)}|${slotLabel}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const shellCanvas = document.createElement('canvas');
  shellCanvas.width = SHELL_W;
  shellCanvas.height = SHELL_H;
  drawFrontShellTexture(shellCanvas, meta, slotLabel, slotNumber);

  const frontCanvas = document.createElement('canvas');
  frontCanvas.width = SCREEN_W;
  frontCanvas.height = SCREEN_H;
  drawFrontScreenTexture(frontCanvas, meta, slotLabel);

  const backCanvas = document.createElement('canvas');
  backCanvas.width = 1024;
  backCanvas.height = 660;
  drawBackTexture(backCanvas, meta);

  const topCanvas = document.createElement('canvas');
  topCanvas.width = 1024;
  topCanvas.height = 144;
  drawTopTexture(topCanvas, meta, slotLabel);

  const bundle: CartridgeTextureBundle = {
    shell: createCanvasTexture(shellCanvas),
    front: createCanvasTexture(frontCanvas),
    back: createCanvasTexture(backCanvas),
    top: createCanvasTexture(topCanvas),
    shellCanvas,
    frontCanvas,
    backCanvas,
    topCanvas,
    key,
  };

  bundleMetaMap.set(key, { meta, slotLabel, slotNumber });
  textureCache.set(key, bundle);

  const resolvedPreviewUrl = resolvePreviewImageUrl(meta);
  if (resolvedPreviewUrl) {
    loadOptionalPreviewImage(resolvedPreviewUrl);
  }

  ensureFontsReadyListener();
  return bundle;
}

export function getCartridgeFrontShellTexture(
  meta: CartridgeMeta,
  slotIndex = 0,
): THREE.CanvasTexture {
  return getCartridgeTextures(meta, slotIndex).shell;
}

export function getCartridgeFrontScreenTexture(
  meta: CartridgeMeta,
  slotIndex = 0,
): THREE.CanvasTexture {
  return getCartridgeTextures(meta, slotIndex).front;
}

export function refreshScreenTexturesIfNeeded(
  viewportWidth?: number,
  viewportHeight?: number,
) {
  const live = getLiveViewportMetrics();
  const nextW = viewportWidth ?? live.vw;
  const nextH = viewportHeight ?? live.vh;
  const nextNavH = live.navH;

  if (
    Math.abs(nextW - lastRefWidth) <= 16 &&
    Math.abs(nextH - lastRefHeight) <= 16 &&
    Math.abs(nextNavH - lastRefNavH) <= 2
  ) {
    return;
  }

  lastRefWidth = nextW;
  lastRefHeight = nextH;
  lastRefNavH = nextNavH;

  textureCache.forEach((bundle) => {
    const entry = bundleMetaMap.get(bundle.key);
    if (!entry) return;
    drawFrontScreenTexture(bundle.frontCanvas, entry.meta, entry.slotLabel);
    bundle.front.colorSpace = THREE.SRGBColorSpace;
    bundle.front.anisotropy = 4;
    bundle.front.needsUpdate = true;
  });
  scrollState.onFrameInvalidate?.();
}

export function getDeckNameplateTexture(): THREE.CanvasTexture {
  if (nameplateCache) return nameplateCache.texture;

  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 128;
  drawDeckNameplate(canvas);

  const texture = createCanvasTexture(canvas);
  nameplateCache = { texture, canvas };
  ensureFontsReadyListener();
  return texture;
}

export function disposeCartridgeTextures(key?: string) {
  if (key) {
    const bundle = textureCache.get(key);
    if (bundle) {
      bundle.shell.dispose();
      bundle.front.dispose();
      bundle.back.dispose();
      bundle.top.dispose();
      textureCache.delete(key);
      bundleMetaMap.delete(key);
    }
    return;
  }

  textureCache.forEach((bundle) => {
    bundle.shell.dispose();
    bundle.front.dispose();
    bundle.back.dispose();
    bundle.top.dispose();
  });
  textureCache.clear();
  bundleMetaMap.clear();

  if (nameplateCache) {
    nameplateCache.texture.dispose();
    nameplateCache = null;
  }
}
