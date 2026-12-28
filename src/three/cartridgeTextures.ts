import * as THREE from 'three';
import {
  extraRepos,
  getOverflowProjects,
  type MORE_CARTRIDGE_META,
  type PrimaryType,
  type ProjectItem,
} from '../data/projects';

export interface CartridgeMeta {
  id: string;
  serial: string;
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
  isMoreBay?: boolean;
  overflowCount?: number;
  repoCount?: number;
}

export interface CartridgeTextureBundle {
  front: THREE.CanvasTexture;
  back: THREE.CanvasTexture;
  top: THREE.CanvasTexture;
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

const textureCache = new Map<string, CartridgeTextureBundle>();
const bundleMetaMap = new Map<string, { meta: CartridgeMeta; slotLabel: string }>();
const previewImageCache = new Map<string, HTMLImageElement>();
let nameplateCache: { texture: THREE.CanvasTexture; canvas: HTMLCanvasElement } | null = null;
let fontsReadyBound = false;

export function toCartridgeMeta(
  item: ProjectItem | typeof MORE_CARTRIDGE_META,
): CartridgeMeta {
  if ('isFeatured' in item) {
    return {
      id: item.id,
      serial: item.serial,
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
      previewImageUrl: item.previewImageUrl,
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
    isMoreBay: true,
    overflowCount: overflow.length,
    repoCount: extraRepos.length,
  };
}

function makeCacheKey(meta: CartridgeMeta): string {
  return [
    meta.id,
    meta.serial,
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

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
): number {
  const words = text.split(' ');
  let line = '';
  let linesDrawn = 0;

  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      linesDrawn += 1;
      if (linesDrawn >= maxLines) {
        ctx.fillText(`${line}...`, x, y);
        return y + lineHeight;
      }
      ctx.fillText(line, x, y);
      line = words[i];
      y += lineHeight;
    } else {
      line = testLine;
    }
  }

  if (line) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

function drawSimulatorScreen(
  ctx: CanvasRenderingContext2D,
  meta: CartridgeMeta,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 10);
  ctx.clip();

  // Optional real screenshot override
  const loadedImg = meta.previewImageUrl
    ? previewImageCache.get(meta.previewImageUrl)
    : undefined;
  if (loadedImg && loadedImg.complete && loadedImg.naturalWidth > 0) {
    const imgAspect = loadedImg.naturalWidth / loadedImg.naturalHeight;
    const boxAspect = w / h;
    let drawW = w;
    let drawH = h;
    let drawX = x;
    let drawY = y;
    if (imgAspect > boxAspect) {
      drawW = h * imgAspect;
      drawX = x - (drawW - w) / 2;
    } else {
      drawH = w / imgAspect;
      drawY = y - (drawH - h) / 2;
    }
    ctx.drawImage(loadedImg, drawX, drawY, drawW, drawH);
    ctx.restore();
    roundRect(ctx, x, y, w, h, 10);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.stroke();
    return;
  }

  // Top dark utility bar matching ProjectSection.tsx
  const barH = 34;
  ctx.fillStyle = INK;
  ctx.fillRect(x, y, w, barH);
  ctx.fillStyle = '#FFD426';
  ctx.font = `700 11px ${MONO_FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('>_', x + 12, y + barH / 2);
  ctx.fillStyle = '#F4F1EA';
  ctx.font = `600 11px ${MONO_FONT}`;
  ctx.fillText(
    meta.isMoreBay
      ? `${meta.title} — storage.box`
      : `${meta.title} — ${meta.simKey}.cartridge`,
    x + 30,
    y + barH / 2,
  );

  // LIVE SIM pill + 3 dots
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, x + w - 134, y + 8, 66, 18, 9);
  ctx.fill();
  ctx.fillStyle = '#00E676';
  ctx.beginPath();
  ctx.arc(x + w - 122, y + 17, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F4F1EA';
  ctx.font = `700 8px ${MONO_FONT}`;
  ctx.fillText('LIVE SIM', x + w - 114, y + 17);

  ['#FF3358', '#FFD426', '#00B86B'].forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x + w - 16 - idx * 13, y + barH / 2, 4.2, 0, Math.PI * 2);
    ctx.fill();
  });

  const bx = x + 14;
  const by = y + barH + 14;
  const bw = w - 28;
  const bh = h - barH - 28;

  switch (meta.simKey) {
    case 'deepfake': {
      // Exact initial 1.8s state: Keynote_Swap.mp4 -> 59% SUSPICIOUS (Visual 90%, Audio 15%)
      ctx.fillStyle = '#12131C';
      ctx.fillRect(x, y + barH, w, h - barH);

      // 3 Clip Tabs + Heatmap ON button
      const tabs = [
        { name: 'Interview_01.mp4', active: false },
        { name: 'Keynote_Swap.mp4', active: true },
        { name: 'Podcast_Clone.mp4', active: false },
      ];
      let tx = bx;
      tabs.forEach((tab) => {
        const tw = 122;
        ctx.fillStyle = tab.active ? '#FF3358' : '#1C1E2E';
        roundRect(ctx, tx, by, tw, 24, 5);
        ctx.fill();
        ctx.fillStyle = tab.active ? '#FFFFFF' : '#CBD5E1';
        ctx.font = `700 9px ${MONO_FONT}`;
        ctx.fillText(tab.name, tx + 8, by + 12);
        tx += tw + 6;
      });
      ctx.fillStyle = '#FFD426';
      roundRect(ctx, bx + bw - 96, by, 96, 24, 5);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.font = `700 9px ${MONO_FONT}`;
      ctx.fillText('Heatmap ON', bx + bw - 82, by + 12);

      // Face-Scan Viewport
      const fy = by + 34;
      const fw = bw * 0.54;
      const fh = bh * 0.58;
      ctx.fillStyle = '#0D0E16';
      roundRect(ctx, bx, fy, fw, fh, 8);
      ctx.fill();
      const fcx = bx + fw / 2;
      const fcy = fy + fh / 2;
      ctx.strokeStyle = 'rgba(244,241,234,0.58)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(fcx, fcy, 40, 50, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Amber + coral heatmap zones
      const g1 = ctx.createRadialGradient(fcx, fcy + 16, 3, fcx, fcy + 16, 36);
      g1.addColorStop(0, 'rgba(255,51,88,0.68)');
      g1.addColorStop(1, 'rgba(255,51,88,0)');
      ctx.fillStyle = g1;
      ctx.beginPath();
      ctx.arc(fcx, fcy + 16, 36, 0, Math.PI * 2);
      ctx.fill();
      const g2 = ctx.createRadialGradient(fcx - 16, fcy - 12, 2, fcx - 16, fcy - 12, 24);
      g2.addColorStop(0, 'rgba(255,179,0,0.62)');
      g2.addColorStop(1, 'rgba(255,179,0,0)');
      ctx.fillStyle = g2;
      ctx.beginPath();
      ctx.arc(fcx - 16, fcy - 12, 24, 0, Math.PI * 2);
      ctx.fill();

      // Yellow SUSPICIOUS ROI box
      ctx.strokeStyle = '#FFD426';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(fcx - 52, fcy - 60, 104, 120);
      ctx.fillStyle = '#FFD426';
      ctx.fillRect(fcx - 52, fcy - 76, 86, 16);
      ctx.fillStyle = INK;
      ctx.font = `700 8px ${MONO_FONT}`;
      ctx.fillText('ROI 90% ANOM', fcx - 46, fcy - 68);

      // Right Late-Fusion Verdict Panel (exact 59% SUSPICIOUS)
      const rx = bx + fw + 12;
      const rw = bw - fw - 12;
      ctx.fillStyle = '#1A1C2A';
      roundRect(ctx, rx, fy, rw, fh, 8);
      ctx.fill();
      ctx.fillStyle = '#94A3B8';
      ctx.font = `700 8px ${MONO_FONT}`;
      ctx.fillText('LATE-FUSION VERDICT', rx + 12, fy + 18);

      ctx.fillStyle = '#FFD426';
      roundRect(ctx, rx + rw - 86, fy + 9, 74, 18, 4);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.font = `700 8px ${MONO_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('SUSPICIOUS', rx + rw - 49, fy + 18);
      ctx.textAlign = 'left';

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 34px ${DISPLAY_FONT}`;
      ctx.fillText('59%', rx + 12, fy + 56);
      ctx.fillStyle = '#94A3B8';
      ctx.font = `500 9px ${MONO_FONT}`;
      ctx.fillText('synthetic risk', rx + 88, fy + 62);

      // Fused yellow bar
      ctx.fillStyle = '#0D0E16';
      roundRect(ctx, rx + 12, fy + 80, rw - 24, 9, 4.5);
      ctx.fill();
      ctx.fillStyle = '#FFD426';
      roundRect(ctx, rx + 12, fy + 80, (rw - 24) * 0.59, 9, 4.5);
      ctx.fill();

      // Visual 90%
      ctx.fillStyle = '#CBD5E1';
      ctx.font = `600 8px ${MONO_FONT}`;
      ctx.fillText('Visual · XceptionNet', rx + 12, fy + 108);
      ctx.textAlign = 'right';
      ctx.fillText('90%', rx + rw - 12, fy + 108);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#0D0E16';
      roundRect(ctx, rx + 12, fy + 118, rw - 24, 7, 3.5);
      ctx.fill();
      ctx.fillStyle = '#FF3358';
      roundRect(ctx, rx + 12, fy + 118, (rw - 24) * 0.9, 7, 3.5);
      ctx.fill();

      // Audio 15%
      ctx.fillStyle = '#CBD5E1';
      ctx.fillText('Audio · ResNet-18', rx + 12, fy + 144);
      ctx.textAlign = 'right';
      ctx.fillText('15%', rx + rw - 12, fy + 144);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#0D0E16';
      roundRect(ctx, rx + 12, fy + 154, rw - 24, 7, 3.5);
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      roundRect(ctx, rx + 12, fy + 154, (rw - 24) * 0.15, 7, 3.5);
      ctx.fill();

      // Bottom Spectrogram + scrubber
      const sy = fy + fh + 12;
      const sh = bh - (fh + 46);
      ctx.fillStyle = '#1A1C2A';
      roundRect(ctx, bx, sy, bw, sh, 8);
      ctx.fill();
      ctx.fillStyle = '#0D0E16';
      roundRect(ctx, bx + 10, sy + 10, bw - 20, sh - 38, 5);
      ctx.fill();
      const cols = 42;
      for (let i = 0; i < cols; i += 1) {
        const amp = 0.28 + 0.62 * Math.abs(Math.sin(i * 0.45) * Math.cos(i * 0.19));
        const barH = amp * (sh - 48);
        ctx.fillStyle = i >= 28 && i <= 34 ? '#FF3358' : '#2563EB';
        ctx.fillRect(
          bx + 14 + i * ((bw - 28) / cols),
          sy + sh - 32 - barH,
          (bw - 28) / cols - 2,
          barH,
        );
      }
      // Playhead at 1.8 / 6.0 = 0.30
      const px = bx + 14 + (bw - 28) * 0.3;
      ctx.strokeStyle = '#FFD426';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(px, sy + 10);
      ctx.lineTo(px, sy + sh - 28);
      ctx.stroke();

      // Transport bar
      ctx.fillStyle = '#FFD426';
      roundRect(ctx, bx + 10, sy + sh - 22, 48, 16, 4);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.font = `700 8px ${MONO_FONT}`;
      ctx.fillText('▶ Play', bx + 17, sy + sh - 14);
      ctx.fillStyle = '#F4F1EA';
      ctx.textAlign = 'right';
      ctx.fillText('01.8s · F054 / 180', bx + bw - 12, sy + sh - 14);
      ctx.textAlign = 'left';
      break;
    }

    case 'nirvana': {
      ctx.fillStyle = '#0B0D14';
      ctx.fillRect(x, y + barH, w, h - barH);
      const glow = ctx.createRadialGradient(x + w * 0.5, y + h * 0.36, 12, x + w * 0.5, y + h * 0.36, 220);
      glow.addColorStop(0, 'rgba(91,61,245,0.42)');
      glow.addColorStop(1, 'rgba(11,13,20,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x, y + barH, w, h - barH);

      // Top connection pill + media notch
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      roundRect(ctx, bx, by, 170, 26, 13);
      ctx.fill();
      ctx.fillStyle = '#00E676';
      ctx.beginPath();
      ctx.arc(bx + 12, by + 13, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E2E8F0';
      ctx.font = `600 8px ${MONO_FONT}`;
      ctx.fillText('boAt Nirvana · Connected', bx + 22, by + 13);

      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      roundRect(ctx, bx + 186, by, 210, 26, 13);
      ctx.fill();
      ctx.fillStyle = '#5B3DF5';
      roundRect(ctx, bx + 191, by + 4, 72, 18, 9);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 8px ${MONO_FONT}`;
      ctx.fillText('▶ Preview', bx + 201, by + 13);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillText('Midnight Drive', bx + 272, by + 13);

      // Waveform canvas
      const wy = by + 42;
      const wh = 112;
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      roundRect(ctx, bx, wy, bw, wh, 10);
      ctx.fill();
      [
        { col: '#5B3DF5', amp: 28, s: 0, lw: 3 },
        { col: '#38BDF8', amp: 18, s: 1.4, lw: 2 },
      ].forEach((wv) => {
        ctx.strokeStyle = wv.col;
        ctx.lineWidth = wv.lw;
        ctx.beginPath();
        for (let wx = 0; wx <= bw - 24; wx += 8) {
          const n = wx / (bw - 24);
          const py = wy + wh / 2 + Math.sin(n * Math.PI * 3.5 + wv.s) * wv.amp * Math.sin(n * Math.PI);
          if (wx === 0) ctx.moveTo(bx + 12 + wx, py);
          else ctx.lineTo(bx + 12 + wx, py);
        }
        ctx.stroke();
      });

      // Battery + ANC pills
      const my = wy + wh + 14;
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      roundRect(ctx, bx, my, bw * 0.48, 56, 9);
      ctx.fill();
      [['L', '88%'], ['Case', '64%'], ['R', '85%']].forEach(([lbl, val], idx) => {
        const px = bx + 14 + idx * ((bw * 0.48 - 28) / 3);
        ctx.fillStyle = '#94A3B8';
        ctx.font = `600 9px ${MONO_FONT}`;
        ctx.fillText(lbl, px, my + 16);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 13px ${MONO_FONT}`;
        ctx.fillText(val, px, my + 34);
        ctx.fillStyle = '#00E676';
        ctx.fillRect(px, my + 44, 42, 4);
      });

      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      roundRect(ctx, bx + bw * 0.52, my, bw * 0.48, 56, 9);
      ctx.fill();
      ['ANC', 'Ambient', 'SpeakThru', 'Off'].forEach((m, idx) => {
        const pw = (bw * 0.48 - 20) / 4;
        ctx.fillStyle = idx === 0 ? '#5B3DF5' : 'rgba(0,0,0,0.35)';
        roundRect(ctx, bx + bw * 0.52 + 10 + idx * pw, my + 14, pw - 4, 28, 6);
        ctx.fill();
        ctx.fillStyle = idx === 0 ? '#FFFFFF' : '#94A3B8';
        ctx.font = `700 7.5px ${MONO_FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(m, bx + bw * 0.52 + 10 + idx * pw + (pw - 4) / 2, my + 28);
      });
      ctx.textAlign = 'left';

      // Bottom 5 EQ curve cards
      const ey = my + 70;
      const eqW = (bw - 32) / 5;
      ['Balanced', 'Bass', 'Vocal', 'Studio', 'Late'].forEach((eq, idx) => {
        const ex = bx + idx * (eqW + 8);
        ctx.fillStyle = idx === 0 ? 'rgba(91,61,245,0.28)' : 'rgba(255,255,255,0.05)';
        roundRect(ctx, ex, ey, eqW, bh - (ey - by), 8);
        ctx.fill();
        ctx.strokeStyle = idx === 0 ? '#5B3DF5' : 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.strokeStyle = idx === 0 ? '#38BDF8' : '#A594FF';
        ctx.beginPath();
        ctx.moveTo(ex + 10, ey + 28);
        ctx.quadraticCurveTo(ex + eqW / 2, ey + (idx === 1 ? 8 : idx === 2 ? 12 : 34), ex + eqW - 10, ey + 22);
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 9px ${MONO_FONT}`;
        ctx.fillText(eq, ex + 10, ey + bh - (ey - by) - 16);
      });
      break;
    }

    case 'mediahub': {
      ctx.fillStyle = '#E6F4F6';
      ctx.fillRect(x, y + barH, w, h - barH);

      // Centered Pixel phone (matching MediaHubSim density)
      const phW = 196;
      const phH = bh - 2;
      const phX = bx + 52;
      const phY = by + 1;
      ctx.fillStyle = '#0F172A';
      roundRect(ctx, phX, phY, phW, phH, 24);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `600 8.5px ${MONO_FONT}`;
      ctx.fillText('16:28', phX + 16, phY + 17);
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(phX + phW / 2, phY + 16, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#131C31';
      ctx.fillRect(phX + 6, phY + 28, phW - 12, 26);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 11px ${DISPLAY_FONT}`;
      ctx.fillText('MediaHub', phX + 14, phY + 41);
      ctx.fillStyle = '#00E676';
      roundRect(ctx, phX + phW - 72, phY + 34, 58, 14, 7);
      ctx.fill();

      // 6 small gradient poster cards (2x3)
      const posterCols = [
        ['#005F73', '#0A9396'],
        ['#3A0CA3', '#4CC9F0'],
        ['#9B2226', '#EE9B00'],
        ['#1D3557', '#457B9D'],
        ['#283618', '#DDA15E'],
        ['#FF3358', '#FF9F1C'],
      ];
      posterCols.forEach(([c1, c2], idx) => {
        const px = phX + 12 + (idx % 2) * 89;
        const py = phY + 62 + Math.floor(idx / 2) * 76;
        const grad = ctx.createLinearGradient(px, py, px + 82, py + 48);
        grad.addColorStop(0, c1);
        grad.addColorStop(1, c2);
        ctx.fillStyle = grad;
        roundRect(ctx, px, py, 82, 46, 6);
        ctx.fill();
        ctx.fillStyle = '#192338';
        ctx.fillRect(px, py + 44, 82, 24);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(px + 6, py + 50, 46, 4.5);
        ctx.fillStyle = '#FFD426';
        ctx.fillRect(px + 6, py + 59, 24, 3.5);
      });

      ctx.fillStyle = INK;
      ctx.fillRect(phX + 6, phY + phH - 32, phW - 12, 26);
      ['#38BDF8', '#64748B', '#64748B'].forEach((c, idx) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(phX + 44 + idx * 54, phY + phH - 19, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // White side control card matching MediaHubSim
      const sx = phX + phW + 28;
      const sw = bw - (sx - bx) - 16;
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, sx, phY + 34, sw, phH - 68, 12);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#E6F4F6';
      roundRect(ctx, sx + 14, phY + 52, sw - 28, 20, 5);
      ctx.fill();
      ctx.fillStyle = '#007B89';
      ctx.font = `700 8px ${MONO_FONT}`;
      ctx.fillText('SUPABASE · MOCK SYNC', sx + 22, phY + 62);
      ctx.fillStyle = INK;
      ctx.font = `700 13px ${DISPLAY_FONT}`;
      ctx.fillText('Unified Media', sx + 14, phY + 90);
      ctx.fillText('Hub Demo', sx + 14, phY + 108);
      ctx.fillStyle = '#F4F1EA';
      roundRect(ctx, sx + 14, phY + 128, (sw - 34) / 2, 34, 6);
      ctx.fill();
      roundRect(ctx, sx + 20 + (sw - 34) / 2, phY + 128, (sw - 34) / 2, 34, 6);
      ctx.fill();
      ctx.fillStyle = '#00A6B8';
      roundRect(ctx, sx + 14, phY + 174, sw - 28, 30, 7);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 9px ${MONO_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('Simulate push', sx + sw / 2, phY + 189);
      ctx.fillStyle = '#F4F1EA';
      roundRect(ctx, sx + 14, phY + 214, sw - 28, 28, 7);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.fillText('Reset demo', sx + sw / 2, phY + 228);
      ctx.textAlign = 'left';
      break;
    }

    case 'animerch': {
      ctx.fillStyle = '#F4F1EA';
      ctx.fillRect(x, y + barH, w, h - barH);

      ctx.fillStyle = '#EAE5DA';
      ctx.fillRect(x, y + barH, w, 30);
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, bx, y + barH + 6, bw * 0.45, 18, 5);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = `600 8px ${MONO_FONT}`;
      ctx.fillText('owem11.github.io/animerch', bx + 8, y + barH + 15);

      const hy = y + barH + 30;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x, hy, w, 38);
      ctx.fillStyle = '#FF6B2B';
      roundRect(ctx, bx, hy + 7, 94, 24, 5);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = `700 12px ${DISPLAY_FONT}`;
      ctx.fillText('ANIMERCH', bx + 11, hy + 19);
      ctx.fillStyle = INK;
      roundRect(ctx, bx + bw - 74, hy + 7, 74, 24, 6);
      ctx.fill();
      ctx.fillStyle = '#FFD426';
      ctx.font = `700 9px ${MONO_FONT}`;
      ctx.fillText('CART (0)', bx + bw - 60, hy + 19);

      const py = hy + 56;
      const pH = h - (py - y) - 22;
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, bx, py, bw * 0.44, pH, 12);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.stroke();
      const mcx = bx + bw * 0.22;
      const mcy = py + pH / 2;
      ctx.fillStyle = '#EAE5DA';
      ctx.beginPath();
      ctx.arc(mcx, mcy, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.strokeStyle = '#14141F';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(mcx + 30, mcy + 6, 16, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.fillStyle = '#14141F';
      roundRect(ctx, mcx - 28, mcy - 28, 56, 64, 7);
      ctx.fill();
      ctx.fillStyle = '#FF3358';
      ctx.beginPath();
      ctx.arc(mcx, mcy + 4, 14, 0, Math.PI * 2);
      ctx.fill();

      const dx = bx + bw * 0.49;
      ctx.fillStyle = '#FFD426';
      roundRect(ctx, dx, py + 8, 66, 20, 4);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.font = `700 9px ${MONO_FONT}`;
      ctx.fillText('DROP 01', dx + 12, py + 18);
      ctx.font = `700 22px ${DISPLAY_FONT}`;
      ctx.fillText('Shinigami', dx, py + 54);
      ctx.fillText('Ceramic Mug', dx, py + 78);

      ['#14141F', '#C81E3B', '#F4F1EA'].forEach((dot, idx) => {
        ctx.fillStyle = dot;
        ctx.beginPath();
        ctx.arc(dx + 14 + idx * 28, py + 118, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      });

      ['350ml', '450ml'].forEach((sz, idx) => {
        ctx.fillStyle = idx === 0 ? INK : '#FFFFFF';
        roundRect(ctx, dx + idx * 66, py + 146, 56, 26, 6);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = idx === 0 ? '#FFFFFF' : INK;
        ctx.font = `700 10px ${MONO_FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(sz, dx + idx * 66 + 28, py + 159);
      });
      ctx.textAlign = 'left';

      ctx.fillStyle = INK;
      ctx.font = `700 24px ${DISPLAY_FONT}`;
      ctx.fillText('₹499', dx, py + 206);
      ctx.fillStyle = '#FF6B2B';
      roundRect(ctx, dx + 80, py + 188, 120, 34, 7);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = `700 11px ${MONO_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('Add to Cart', dx + 140, py + 205);
      ctx.textAlign = 'left';
      break;
    }

    case 'raycast': {
      ctx.fillStyle = '#0B0F11';
      ctx.fillRect(x, y + barH, w, h - barH);

      ctx.fillStyle = '#00B86B';
      roundRect(ctx, bx, by, 134, 22, 4);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.font = `700 9px ${MONO_FONT}`;
      ctx.fillText('MAP 01 · DOOM-64', bx + 10, by + 11);
      ctx.fillStyle = '#38BDF8';
      ctx.font = `700 10px ${MONO_FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText('60 FPS', bx + bw - 4, by + 11);
      ctx.textAlign = 'left';

      const vx = bx;
      const vy = by + 30;
      const vw = bw;
      const vh = bh - 34;
      const cg = ctx.createLinearGradient(vx, vy, vx, vy + vh / 2);
      cg.addColorStop(0, '#0B0E13');
      cg.addColorStop(1, '#192226');
      ctx.fillStyle = cg;
      ctx.fillRect(vx, vy, vw, vh / 2);
      const fg = ctx.createLinearGradient(vx, vy + vh / 2, vx, vy + vh);
      fg.addColorStop(0, '#131A1D');
      fg.addColorStop(1, '#090D0E');
      ctx.fillStyle = fg;
      ctx.fillRect(vx, vy + vh / 2, vw, vh / 2);

      const slices = 28;
      for (let i = 0; i < slices; i += 1) {
        const dist = Math.abs(i - (slices - 1) / 2) / (slices / 2);
        const wallH = vh * (0.28 + dist * 0.62);
        const isExit = i >= 12 && i <= 15;
        if (isExit) {
          ctx.fillStyle = '#00C876';
        } else {
          const v = Math.round(45 + dist * 85);
          ctx.fillStyle = i % 5 === 0 ? '#E5A00D' : `rgb(${v}, ${v + 12}, ${v + 18})`;
        }
        ctx.fillRect(vx + (i * vw) / slices, vy + (vh - wallH) / 2, vw / slices - 1, wallH);
      }

      // Corner minimap
      ctx.fillStyle = 'rgba(10,14,18,0.84)';
      ctx.fillRect(vx + 14, vy + vh - 86, 86, 72);
      ctx.strokeStyle = '#00B86B';
      ctx.lineWidth = 2;
      ctx.strokeRect(vx + 14, vy + vh - 86, 86, 72);
      ctx.fillStyle = 'rgba(0,230,118,0.28)';
      ctx.beginPath();
      ctx.moveTo(vx + 46, vy + vh - 36);
      ctx.lineTo(vx + 86, vy + vh - 72);
      ctx.lineTo(vx + 86, vy + vh - 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFD426';
      ctx.fillRect(vx + 43, vy + vh - 39, 6, 6);

      // Center "Click to enter level" badge
      ctx.fillStyle = '#00B86B';
      roundRect(ctx, vx + vw / 2 - 92, vy + vh / 2 - 20, 184, 40, 8);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = `700 12px ${DISPLAY_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('CLICK TO ENTER LEVEL', vx + vw / 2, vy + vh / 2);
      ctx.textAlign = 'left';
      break;
    }

    default: {
      // MoreBay modular storage tray preview (typing-master module + 2x2 repo cards)
      ctx.fillStyle = '#E6F6FE';
      ctx.fillRect(x, y + barH, w, h - barH);

      // Top tray badge
      ctx.fillStyle = '#38BDF8';
      roundRect(ctx, bx, by, bw, 28, 7);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = `700 10px ${MONO_FONT}`;
      ctx.fillText('OVERFLOW STORAGE TRAY', bx + 12, by + 14);

      // typing-master amber module
      const ty = by + 40;
      ctx.fillStyle = '#141422';
      roundRect(ctx, bx, ty, bw, 134, 9);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#E5A00D';
      roundRect(ctx, bx + 12, ty + 12, bw - 24, 30, 6);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.font = `700 12px ${MONO_FONT}`;
      ctx.fillText('typing-master · 15s / 30s', bx + 22, ty + 27);
      ctx.fillStyle = '#F4F1EA';
      ctx.font = `600 18px ${MONO_FONT}`;
      ctx.fillText('code. plug in. run_', bx + 22, ty + 84);

      // 2x2 compact repo cards below
      const gy = ty + 148;
      const gw = (bw - 14) / 2;
      const gh = (bh - (gy - by) - 12) / 2;
      ['GDSC GBU', 'Pygame-II', 'MinorProject', 'DXB Decor'].forEach((name, idx) => {
        const cx = bx + (idx % 2) * (gw + 14);
        const cy = gy + Math.floor(idx / 2) * (gh + 12);
        ctx.fillStyle = '#FFFFFF';
        roundRect(ctx, cx, cy, gw, gh, 8);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.font = `700 13px ${DISPLAY_FONT}`;
        ctx.fillText(name, cx + 14, cy + 28);
        ctx.fillStyle = '#EAE5DA';
        roundRect(ctx, cx + 14, cy + 44, 62, 16, 4);
        ctx.fill();
      });
      break;
    }
  }

  ctx.restore();

  roundRect(ctx, x, y, w, h, 10);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
}

function drawFrontTexture(canvas: HTMLCanvasElement, meta: CartridgeMeta, slotLabel: string) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Outer 12px border matches FRONT_SCREEN_WIDTH / FRONT_SCREEN_HEIGHT exact zoom bounds
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, w, h);

  const sx = 12;
  const sy = 12;
  const sw = w - 24;
  const sh = h - 24;

  // Fill exact solid ProjectSection color
  ctx.fillStyle = meta.color;
  ctx.fillRect(sx, sy, sw, sh);

  const lightText = isLightColor(meta.textColor);
  const fg = lightText ? '#FFFFFF' : INK;
  const mutedFg = lightText ? 'rgba(255,255,255,0.82)' : 'rgba(17,17,31,0.78)';
  const chipBg = lightText ? 'rgba(255,255,255,0.16)' : 'rgba(17,17,31,0.09)';
  const chipBorder = lightText ? 'rgba(255,255,255,0.38)' : 'rgba(17,17,31,0.28)';

  // Left 32%: comfortable outer inset matching ProjectSection max-w-7xl
  const lx = sx + 44;
  const lw = Math.round(sw * 0.275);

  // Serial + SLOT badge row
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, lx, sy + 72, 84, 24, 5);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = `700 11px ${MONO_FONT}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(meta.serial, lx + 42, sy + 84);
  ctx.textAlign = 'left';

  ctx.fillStyle = chipBg;
  roundRect(ctx, lx + 92, sy + 72, 68, 24, 5);
  ctx.fill();
  ctx.strokeStyle = chipBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.font = `700 10px ${MONO_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(slotLabel, lx + 126, sy + 84);
  ctx.textAlign = 'left';

  ctx.fillStyle = mutedFg;
  ctx.font = `600 10px ${MONO_FONT}`;
  ctx.fillText(`${meta.version} · ${meta.year}`, lx + 168, sy + 84);

  // Title
  ctx.fillStyle = fg;
  ctx.textBaseline = 'top';
  ctx.font = `700 32px ${DISPLAY_FONT}`;
  const afterTitle = wrapText(ctx, meta.title, lx, sy + 120, lw, 36, 3);

  // Pitch
  ctx.fillStyle = fg;
  ctx.font = `500 14px ${BODY_FONT}`;
  const afterPitch = wrapText(ctx, meta.shortPitch, lx, afterTitle + 16, lw, 20, 4);

  // Accurate Stack Pills (now matches Kotlin/Android/Supabase for MediaHub!)
  let cx = lx;
  let cy = afterPitch + 18;
  ctx.font = `700 10px ${MONO_FONT}`;
  meta.stack.slice(0, 5).forEach((tech) => {
    const tw = ctx.measureText(tech).width + 16;
    if (cx + tw > lx + lw) {
      cx = lx;
      cy += 28;
    }
    if (cy > sy + sh - 120) return;
    ctx.fillStyle = chipBg;
    roundRect(ctx, cx, cy, tw, 22, 4);
    ctx.fill();
    ctx.strokeStyle = chipBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = fg;
    ctx.textBaseline = 'middle';
    ctx.fillText(tech, cx + 8, cy + 11);
    cx += tw + 6;
  });

  // Primary CTA Pill (hidden for MORE box)
  if (!meta.isMoreBay) {
    const ctaLabel =
      meta.primaryType === 'app' ? 'GET THE APP' : 'OPEN FULL WEBSITE';
    const ctaW = Math.min(lw, meta.primaryType === 'app' ? 128 : 168);
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, lx, sy + sh - 92, ctaW, 34, 7);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = `700 11px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ctaLabel, lx + ctaW / 2, sy + sh - 75);
    ctx.textAlign = 'left';
  }

  // Right 68%: Crisp 2px bordered simulator frame matching ProjectSection 1:1
  const fx = lx + lw + 26;
  const fw = sx + sw - 40 - fx;
  const fh = sh - 124;
  const fy = sy + 62;
  drawSimulatorScreen(ctx, meta, fx, fy, fw, fh);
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

  const rows: Array<[string, string]> = meta.isMoreBay
    ? [
        ['SERIAL', meta.serial],
        ['BONUS RIGS', `${meta.overflowCount ?? 0} CARTRIDGE`],
        ['EXTRA REPOS', `${meta.repoCount ?? 0} ARCHIVED`],
        ['EDITION', `${meta.version} · ${meta.year}`],
      ]
    : [
        ['SERIAL', meta.serial],
        ['VERSION', meta.version],
        ['YEAR', meta.year],
        ['MODE', 'CLIENT-SIDE'],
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
    ctx.font = `700 26px ${MONO_FONT}`;
    ctx.fillText(val, rx + 18, ry + 36);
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

  // Generous horizontal safe inset so outer raised grip blocks NEVER clip text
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

function loadOptionalPreviewImage(url: string, key: string) {
  if (typeof Image === 'undefined' || previewImageCache.has(url)) return;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const bundle = textureCache.get(key);
    const metaEntry = bundleMetaMap.get(key);
    if (bundle && metaEntry) {
      drawFrontTexture(bundle.frontCanvas, metaEntry.meta, metaEntry.slotLabel);
      bundle.front.needsUpdate = true;
    }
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
      const { meta, slotLabel } = bundleMetaMap.get(bundle.key) ?? {};
      if (!meta || !slotLabel) return;
      drawFrontTexture(bundle.frontCanvas, meta, slotLabel);
      drawBackTexture(bundle.backCanvas, meta);
      drawTopTexture(bundle.topCanvas, meta, slotLabel);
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
  const key = `${makeCacheKey(meta)}|${slotLabel}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const frontCanvas = document.createElement('canvas');
  frontCanvas.width = 1024;
  frontCanvas.height = 660;
  drawFrontTexture(frontCanvas, meta, slotLabel);

  const backCanvas = document.createElement('canvas');
  backCanvas.width = 1024;
  backCanvas.height = 660;
  drawBackTexture(backCanvas, meta);

  const topCanvas = document.createElement('canvas');
  topCanvas.width = 1024;
  topCanvas.height = 144;
  drawTopTexture(topCanvas, meta, slotLabel);

  const bundle: CartridgeTextureBundle = {
    front: createCanvasTexture(frontCanvas),
    back: createCanvasTexture(backCanvas),
    top: createCanvasTexture(topCanvas),
    frontCanvas,
    backCanvas,
    topCanvas,
    key,
  };

  bundleMetaMap.set(key, { meta, slotLabel });
  textureCache.set(key, bundle);

  if (meta.previewImageUrl) {
    loadOptionalPreviewImage(meta.previewImageUrl, key);
  }

  ensureFontsReadyListener();
  return bundle;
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
      bundle.front.dispose();
      bundle.back.dispose();
      bundle.top.dispose();
      textureCache.delete(key);
      bundleMetaMap.delete(key);
    }
    return;
  }

  textureCache.forEach((bundle) => {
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
