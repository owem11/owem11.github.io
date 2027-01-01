import { useCallback, useEffect, useRef, useState } from 'react';
import { Eye } from 'lucide-react';
import { useSimActive } from '../hooks/useSimActive';
import type { SimulatorProps } from './index';
import { TexturePicker } from './raycast/TexturePicker';
import {
  MAX_DELTA_TIME,
  RAY_DENSITIES,
  ROT_SPEED_RAD,
  castRays,
  movePlayer,
  normalizeAngle,
  type PlayerState,
  type RayDensity,
  type RayHit,
} from './raycast/engine';
import { INITIAL_PLAYER, MAP_HEIGHT, MAP_WIDTH, WORLD_MAP } from './raycast/map';
import {
  DEFAULT_CATACOMB_SLOTS,
  SOLID_WALL_COLORS,
  TEXTURE_PACKS,
  getAllTextureAssets,
  getShadeLevelIndex,
  getTextureAsset,
  getTextureLevels,
  subscribeTextureUpdates,
  type TextureId,
} from './raycast/textures';

type ViewMode = 'Split' | 'Full 3D' | 'Expanded 2D';
type RenderMode = 'Textured' | 'Solid' | 'Depth';

const VIEW_MODES: ViewMode[] = ['Split', 'Full 3D', 'Expanded 2D'];
const RENDER_MODES: RenderMode[] = ['Textured', 'Solid', 'Depth'];

const V_HIT_COLOR = '#5b8def'; // Blue E/W
const H_HIT_COLOR = '#e6a23c'; // Amber N/S
const MAX_DRAWN_RAYS = 128;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function draw2DGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  player: PlayerState,
  hits: RayHit[],
  slotTints: [string, string, string, string],
  renderMode: RenderMode,
) {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#0B0F16';
  ctx.fillRect(0, 0, width, height);

  if (width <= 10 || height <= 10) return;

  const pad = 6;
  const cellSize = Math.min(
    (width - pad * 2) / MAP_WIDTH,
    (height - pad * 2) / MAP_HEIGHT,
  );
  const gridW = cellSize * MAP_WIDTH;
  const gridH = cellSize * MAP_HEIGHT;
  const ox = (width - gridW) / 2;
  const oy = (height - gridH) / 2;

  // Grid background
  ctx.fillStyle = '#0D121A';
  ctx.fillRect(ox, oy, gridW, gridH);

  // Subtle grid lines
  ctx.strokeStyle = '#1A212E';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= MAP_WIDTH; x += 1) {
    const px = Math.round(ox + x * cellSize) + 0.5;
    ctx.moveTo(px, oy);
    ctx.lineTo(px, oy + gridH);
  }
  for (let y = 0; y <= MAP_HEIGHT; y += 1) {
    const py = Math.round(oy + y * cellSize) + 0.5;
    ctx.moveTo(ox, py);
    ctx.lineTo(ox + gridW, py);
  }
  ctx.stroke();

  // Wall tiles tinted by active slot texture color (or neutral slate in Depth mode)
  ctx.font = `700 ${Math.max(8, Math.floor(cellSize * 0.42))}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let my = 0; my < MAP_HEIGHT; my += 1) {
    for (let mx = 0; mx < MAP_WIDTH; mx += 1) {
      const cell = WORLD_MAP[my][mx];
      if (cell <= 0) continue;
      const px = ox + mx * cellSize;
      const py = oy + my * cellSize;
      const slotIdx = Math.max(0, Math.min(3, cell - 1));
      ctx.fillStyle = renderMode === 'Depth' ? '#364152' : slotTints[slotIdx];
      ctx.fillRect(px + 1, py + 1, cellSize - 2, cellSize - 2);
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.strokeRect(px + 1, py + 1, cellSize - 2, cellSize - 2);

      if (cellSize >= 14) {
        ctx.fillStyle = 'rgba(255,255,255,0.68)';
        ctx.fillText(String(cell), px + cellSize / 2, py + cellSize / 2 + 0.5);
      }
    }
  }

  // Translucent subsampled ray fan (capped at 128 rays)
  const pxPlayer = ox + player.x * cellSize;
  const pyPlayer = oy + player.y * cellSize;
  const drawnCount = Math.min(hits.length, MAX_DRAWN_RAYS);

  for (let i = 0; i < drawnCount; i += 1) {
    const idx =
      drawnCount === hits.length
        ? i
        : Math.round((i * (hits.length - 1)) / Math.max(1, drawnCount - 1));
    const hit = hits[idx];
    if (!hit) continue;
    const hx = ox + hit.hitX * cellSize;
    const hy = oy + hit.hitY * cellSize;
    const isV = hit.hitAxis === 'V';

    ctx.strokeStyle = isV ? 'rgba(91,141,239,0.22)' : 'rgba(230,162,60,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pxPlayer, pyPlayer);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    // Hit marker dot
    ctx.fillStyle = isV ? V_HIT_COLOR : H_HIT_COLOR;
    ctx.beginPath();
    ctx.arc(hx, hy, Math.max(1.6, cellSize * 0.085), 0, Math.PI * 2);
    ctx.fill();
  }

  // Short white facing line
  const dirLen = cellSize * 0.9;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pxPlayer, pyPlayer);
  ctx.lineTo(
    pxPlayer + Math.cos(player.angleRad) * dirLen,
    pyPlayer + Math.sin(player.angleRad) * dirLen,
  );
  ctx.stroke();

  // Player diamond marker (white outline, dark center)
  const r = Math.max(4.5, cellSize * 0.24);
  ctx.save();
  ctx.translate(pxPlayer, pyPlayer);
  ctx.rotate(player.angleRad);
  ctx.fillStyle = '#0D1117';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(r * 1.15, 0);
  ctx.lineTo(0, -r * 0.85);
  ctx.lineTo(-r, 0);
  ctx.lineTo(0, r * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function draw3DColumns(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  hits: RayHit[],
  slotTextures: [TextureId, TextureId, TextureId, TextureId],
  slotSolidColors: [string, string, string, string],
  renderMode: RenderMode,
  isSolidPack: boolean,
  fisheyeCorrected: boolean,
) {
  if (width <= 10 || height <= 10) return;

  ctx.imageSmoothingEnabled = false;
  const halfH = height / 2;

  if (renderMode === 'Depth') {
    ctx.fillStyle = '#080A0E';
    ctx.fillRect(0, 0, width, height);
  } else {
    // Matte dark ceiling gradient (#0B0E14 -> #131822)
    const ceilGrad = ctx.createLinearGradient(0, 0, 0, halfH);
    ceilGrad.addColorStop(0, '#0B0E14');
    ceilGrad.addColorStop(1, '#131822');
    ctx.fillStyle = ceilGrad;
    ctx.fillRect(0, 0, width, halfH);

    // Matte dark floor gradient (#181E29 -> #0D1117)
    const floorGrad = ctx.createLinearGradient(0, halfH, 0, height);
    floorGrad.addColorStop(0, '#181E29');
    floorGrad.addColorStop(1, '#0D1117');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, halfH, width, halfH);
  }

  const rayCount = hits.length;
  if (rayCount === 0) return;

  const colW = width / rayCount;
  const projScale = height * 0.96;
  const solidRgbs = slotSolidColors.map(hexToRgb);
  const effectiveSolid = renderMode === 'Solid' || (renderMode === 'Textured' && isSolidPack);

  const levelSets =
    !effectiveSolid && renderMode === 'Textured'
      ? slotTextures.map((id) => getTextureLevels(id))
      : null;

  for (let i = 0; i < rayCount; i += 1) {
    const hit = hits[i];
    const depth = fisheyeCorrected ? hit.correctedDepth : hit.rawDepth;
    const wallH = Math.min(height * 4.5, projScale / Math.max(0.08, depth));
    const drawY = halfH - wallH / 2;
    const x0 = Math.floor(i * colW);
    const x1 = Math.ceil((i + 1) * colW);
    const w = Math.max(1, x1 - x0);

    const slotIdx = Math.max(0, Math.min(3, hit.wallId - 1));
    const dirShade = hit.hitAxis === 'H' ? 1.0 : 0.78;
    const distFalloff = 1 / (1 + depth * depth * 0.022);
    const brightness = Math.max(0.14, Math.min(1, dirShade * distFalloff));

    if (renderMode === 'Depth') {
      const g = Math.max(12, Math.min(248, Math.round((1 - Math.min(depth / 12, 1)) * 242)));
      ctx.fillStyle = `rgb(${g},${g},${g})`;
      ctx.fillRect(x0, drawY, w, wallH);
    } else if (effectiveSolid) {
      const [r, g, b] = solidRgbs[slotIdx];
      ctx.fillStyle = `rgb(${Math.round(r * brightness)},${Math.round(g * brightness)},${Math.round(b * brightness)})`;
      ctx.fillRect(x0, drawY, w, wallH);
    } else if (levelSets) {
      const levels = levelSets[slotIdx];
      const levelCanvas = levels[getShadeLevelIndex(brightness)];
      const texW = levelCanvas.width;
      const texH = levelCanvas.height;
      const texX = Math.max(0, Math.min(texW - 1, Math.floor(hit.texOffset * texW)));
      ctx.drawImage(levelCanvas, texX, 0, 1, texH, x0, drawY, w, wallH);
    }
  }
}

export default function RayCastSim({ isActive }: SimulatorProps) {
  const simActive = useSimActive(isActive);

  // Discrete UI state (low-frequency)
  const [viewMode, setViewMode] = useState<ViewMode>('Split');
  const [rayDensityIdx, setRayDensityIdx] = useState(4); // default 640
  const [fisheyeCorrected, setFisheyeCorrected] = useState(true);
  const [renderMode, setRenderMode] = useState<RenderMode>('Textured');
  const [packIndex, setPackIndex] = useState<number | null>(null); // default: Catacomb
  const [slotTextures, setSlotTextures] = useState<[TextureId, TextureId, TextureId, TextureId]>(
    () => [...DEFAULT_CATACOMB_SLOTS] as [TextureId, TextureId, TextureId, TextureId],
  );
  const [textureVersion, setTextureVersion] = useState(0);
  const [activeSlot, setActiveSlot] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerCursor, setPickerCursor] = useState(0);
  const [hudVisible, setHudVisible] = useState(true);
  const [isFocused, setIsFocused] = useState(false);
  const [pointerLocked, setPointerLocked] = useState(false);

  // Refs for hot loop (zero per-frame React setState!)
  const rootRef = useRef<HTMLDivElement>(null);
  const canvas2DRef = useRef<HTMLCanvasElement>(null);
  const canvas3DRef = useRef<HTMLCanvasElement>(null);
  const fpsElRef = useRef<HTMLSpanElement>(null);
  const posElRef = useRef<HTMLSpanElement>(null);
  const angleElRef = useRef<HTMLSpanElement>(null);
  const playerRef = useRef<PlayerState>({
    x: INITIAL_PLAYER.x,
    y: INITIAL_PLAYER.y,
    angleRad: (INITIAL_PLAYER.angleDeg * Math.PI) / 180,
  });
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const touchPadRef = useRef<{ f: number; s: number; r: number }>({ f: 0, s: 0, r: 0 });
  const rafRef = useRef<number | null>(null);
  const fpsAccumRef = useRef({ frames: 0, elapsed: 0, lastHudUpdate: 0 });

  // Mirror discrete state in refs for stable RAF loop access
  const stateRef = useRef({
    viewMode,
    rayCount: RAY_DENSITIES[rayDensityIdx] as RayDensity,
    fisheyeCorrected,
    renderMode,
    packIndex,
    slotTextures,
    pickerOpen,
    isFocused,
  });
  stateRef.current = {
    viewMode,
    rayCount: RAY_DENSITIES[rayDensityIdx],
    fisheyeCorrected,
    renderMode,
    packIndex,
    slotTextures,
    pickerOpen,
    isFocused,
  };

  // Pre-warm base 18 procedural swatches & trigger repaint when catacomb.jpeg finishes decoding
  useEffect(() => {
    getAllTextureAssets();
    return subscribeTextureUpdates(() => {
      setTextureVersion((v) => v + 1);
    });
  }, []);

  const rayCount = RAY_DENSITIES[rayDensityIdx];
  const activePack = packIndex !== null ? TEXTURE_PACKS[packIndex] : null;
  const activePackLabel = activePack ? activePack.name : 'Catacomb';
  const isSolidPack = Boolean(activePack?.isSolidPack);
  const slotSolidColors: [string, string, string, string] =
    activePack?.solidColors ?? SOLID_WALL_COLORS;

  const slotTints: [string, string, string, string] = [
    isSolidPack || renderMode === 'Solid'
      ? slotSolidColors[0]
      : getTextureAsset(slotTextures[0]).tint,
    isSolidPack || renderMode === 'Solid'
      ? slotSolidColors[1]
      : getTextureAsset(slotTextures[1]).tint,
    isSolidPack || renderMode === 'Solid'
      ? slotSolidColors[2]
      : getTextureAsset(slotTextures[2]).tint,
    isSolidPack || renderMode === 'Solid'
      ? slotSolidColors[3]
      : getTextureAsset(slotTextures[3]).tint,
  ];

  const selectPack = useCallback((idx: number) => {
    const safeIdx = ((idx % TEXTURE_PACKS.length) + TEXTURE_PACKS.length) % TEXTURE_PACKS.length;
    const pack = TEXTURE_PACKS[safeIdx];
    setPackIndex(safeIdx);
    setSlotTextures([...pack.slots] as [TextureId, TextureId, TextureId, TextureId]);
    if (pack.isSolidPack) {
      setRenderMode('Solid');
    } else {
      setRenderMode((prev) => (prev === 'Solid' ? 'Textured' : prev));
    }
  }, []);

  const handleAssignTexture = useCallback((slotIdx: number, texId: TextureId) => {
    setSlotTextures((prev) => {
      const next = [...prev] as [TextureId, TextureId, TextureId, TextureId];
      next[slotIdx] = texId;
      return next;
    });
    // Ensure texture edit is immediately visible if coming from Solid Untextured
    const curPackIdx = stateRef.current.packIndex;
    if (curPackIdx !== null && TEXTURE_PACKS[curPackIdx]?.isSolidPack) {
      setPackIndex(null);
    }
    setRenderMode((prev) => (prev === 'Solid' ? 'Textured' : prev));
  }, []);

  const resetCurrentPack = useCallback(() => {
    const curPackIdx = stateRef.current.packIndex;
    if (curPackIdx === null) {
      setSlotTextures([...DEFAULT_CATACOMB_SLOTS] as [TextureId, TextureId, TextureId, TextureId]);
      setRenderMode((prev) => (prev === 'Solid' ? 'Textured' : prev));
      return;
    }
    selectPack(curPackIdx);
  }, [selectPack]);

  const cycleView = useCallback(() => {
    setViewMode((prev) => VIEW_MODES[(VIEW_MODES.indexOf(prev) + 1) % VIEW_MODES.length]);
  }, []);

  const cycleRenderMode = useCallback(() => {
    setRenderMode((prev) => RENDER_MODES[(RENDER_MODES.indexOf(prev) + 1) % RENDER_MODES.length]);
  }, []);

  const stepRayDensity = useCallback((dir: -1 | 1) => {
    setRayDensityIdx((prev) => Math.max(0, Math.min(RAY_DENSITIES.length - 1, prev + dir)));
  }, []);

  const exitPointerLockSafe = useCallback(() => {
    try {
      if (typeof document !== 'undefined' && document.pointerLockElement) {
        document.exitPointerLock();
      }
    } catch {
      // ignore
    }
  }, []);

  const togglePointerLock = useCallback(() => {
    const target = canvas3DRef.current ?? rootRef.current;
    if (!target || typeof document === 'undefined') return;
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock();
      } else if (target.requestPointerLock) {
        target.requestPointerLock();
      }
    } catch {
      // fail silently if browser blocks pointer lock
    }
  }, []);

  // Track pointer lock changes & clean up on unmount
  useEffect(() => {
    const onPlChange = () => {
      const locked = Boolean(document.pointerLockElement);
      setPointerLocked(locked);
      if (!locked) {
        pressedKeysRef.current.clear();
      }
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!document.pointerLockElement) return;
      playerRef.current.angleRad = normalizeAngle(
        playerRef.current.angleRad + e.movementX * 0.0028,
      );
    };
    document.addEventListener('pointerlockchange', onPlChange);
    document.addEventListener('mousemove', onMouseMove);
    return () => {
      document.removeEventListener('pointerlockchange', onPlChange);
      document.removeEventListener('mousemove', onMouseMove);
      exitPointerLockSafe();
    };
  }, [exitPointerLockSafe]);

  // Clear pressed keys & pointer lock when deactivated
  useEffect(() => {
    if (!simActive) {
      pressedKeysRef.current.clear();
      touchPadRef.current = { f: 0, s: 0, r: 0 };
      exitPointerLockSafe();
    }
  }, [simActive, exitPointerLockSafe]);

  // Single render helper so initial mount, ResizeObserver, and discrete toggles paint immediately
  const renderOnce = useCallback(() => {
    const st = stateRef.current;
    const player = playerRef.current;
    const hits = castRays(player, st.rayCount);

    const c2d = canvas2DRef.current;
    if (c2d && (st.viewMode === 'Split' || st.viewMode === 'Expanded 2D')) {
      const ctx2d = c2d.getContext('2d');
      if (ctx2d) {
        const pack = st.packIndex !== null ? TEXTURE_PACKS[st.packIndex] : null;
        const solidCols = pack?.solidColors ?? SOLID_WALL_COLORS;
        const useSolidTint = Boolean(pack?.isSolidPack) || st.renderMode === 'Solid';
        const tints: [string, string, string, string] = [
          useSolidTint ? solidCols[0] : getTextureAsset(st.slotTextures[0]).tint,
          useSolidTint ? solidCols[1] : getTextureAsset(st.slotTextures[1]).tint,
          useSolidTint ? solidCols[2] : getTextureAsset(st.slotTextures[2]).tint,
          useSolidTint ? solidCols[3] : getTextureAsset(st.slotTextures[3]).tint,
        ];
        draw2DGrid(ctx2d, c2d.width, c2d.height, player, hits, tints, st.renderMode);
      }
    }

    const c3d = canvas3DRef.current;
    if (c3d && (st.viewMode === 'Split' || st.viewMode === 'Full 3D')) {
      const ctx3d = c3d.getContext('2d');
      if (ctx3d) {
        const pack = st.packIndex !== null ? TEXTURE_PACKS[st.packIndex] : null;
        draw3DColumns(
          ctx3d,
          c3d.width,
          c3d.height,
          hits,
          st.slotTextures,
          pack?.solidColors ?? SOLID_WALL_COLORS,
          st.renderMode,
          Boolean(pack?.isSolidPack),
          st.fisheyeCorrected,
        );
      }
    }

    if (posElRef.current) {
      posElRef.current.textContent = `(${player.x.toFixed(2)}, ${player.y.toFixed(2)})`;
    }
    if (angleElRef.current) {
      const deg = ((player.angleRad * 180) / Math.PI + 360) % 360;
      angleElRef.current.textContent = `${deg.toFixed(1)}°`;
    }
  }, []);

  // ResizeObserver for crisp DPR-scaled canvases (capped at 1.5)
  useEffect(() => {
    const syncCanvasSizes = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      [canvas2DRef.current, canvas3DRef.current].forEach((canvas) => {
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const nextW = Math.round(rect.width * dpr);
        const nextH = Math.round(rect.height * dpr);
        if (canvas.width !== nextW || canvas.height !== nextH) {
          canvas.width = nextW;
          canvas.height = nextH;
        }
      });
      renderOnce();
    };

    syncCanvasSizes();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', syncCanvasSizes);
      return () => window.removeEventListener('resize', syncCanvasSizes);
    }

    const ro = new ResizeObserver(() => syncCanvasSizes());
    if (rootRef.current) ro.observe(rootRef.current);
    return () => ro.disconnect();
  }, [viewMode, hudVisible, renderOnce]);

  // Paint immediately when discrete display parameters change (or catacomb.jpeg finishes decoding)
  useEffect(() => {
    renderOnce();
  }, [
    viewMode,
    rayDensityIdx,
    fisheyeCorrected,
    renderMode,
    packIndex,
    slotTextures,
    textureVersion,
    renderOnce,
  ]);

  // Main requestAnimationFrame loop (paused strictly when !simActive)
  useEffect(() => {
    if (!simActive) {
      renderOnce();
      return;
    }

    let lastTime = performance.now();

    const loop = (now: number) => {
      const rawDt = now - lastTime;
      lastTime = now;
      const clampedMs = Math.min(rawDt, MAX_DELTA_TIME);
      const dtSec = clampedMs / 1000;

      // Update player from keys / on-screen touch pad when picker closed
      if (!stateRef.current.pickerOpen) {
        const keys = pressedKeysRef.current;
        const pad = touchPadRef.current;
        let forward = pad.f;
        let strafe = pad.s;
        let rotate = pad.r;

        if (keys.has('KeyW')) forward += 1;
        if (keys.has('KeyS')) forward -= 1;
        if (keys.has('KeyD')) strafe += 1;
        if (keys.has('KeyA')) strafe -= 1;
        if (keys.has('ArrowRight')) rotate += 1;
        if (keys.has('ArrowLeft')) rotate -= 1;

        if (rotate !== 0) {
          playerRef.current.angleRad = normalizeAngle(
            playerRef.current.angleRad + rotate * ROT_SPEED_RAD * dtSec,
          );
        }
        if (forward !== 0 || strafe !== 0) {
          movePlayer(playerRef.current, forward, strafe, dtSec);
        }
      }

      renderOnce();

      // Throttled FPS readout (~4x/sec, zero React setState!)
      const acc = fpsAccumRef.current;
      acc.frames += 1;
      acc.elapsed += rawDt;
      if (now - acc.lastHudUpdate >= 250 && acc.elapsed > 0) {
        const fps = (acc.frames * 1000) / acc.elapsed;
        if (fpsElRef.current) {
          fpsElRef.current.textContent = Math.min(999, fps).toFixed(1);
        }
        acc.frames = 0;
        acc.elapsed = 0;
        acc.lastHudUpdate = now;
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [simActive, renderOnce]);

  // Scoped keyboard handler (only while focused or picker open)
  useEffect(() => {
    if (!isFocused && !pickerOpen) return;

    const allAssets = getAllTextureAssets();

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      // Esc cascade: close picker -> exit pointer lock -> release focus
      if (e.key === 'Escape') {
        e.preventDefault();
        pressedKeysRef.current.clear();
        if (pickerOpen) {
          setPickerOpen(false);
        } else if (document.pointerLockElement) {
          exitPointerLockSafe();
        } else {
          setIsFocused(false);
        }
        return;
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        pressedKeysRef.current.clear();
        setPickerOpen((prev) => !prev);
        return;
      }

      // Keyboard navigation inside Texture Picker
      if (pickerOpen) {
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter'].includes(e.key)) {
          e.preventDefault();
        }
        const cols = 6;
        if (e.key === 'ArrowRight') {
          setPickerCursor((c) => (c + 1) % allAssets.length);
        } else if (e.key === 'ArrowLeft') {
          setPickerCursor((c) => (c - 1 + allAssets.length) % allAssets.length);
        } else if (e.key === 'ArrowDown') {
          setPickerCursor((c) => Math.min(allAssets.length - 1, c + cols));
        } else if (e.key === 'ArrowUp') {
          setPickerCursor((c) => Math.max(0, c - cols));
        } else if (e.key === 'Enter') {
          const chosen = allAssets[pickerCursor];
          if (chosen) handleAssignTexture(activeSlot, chosen.id);
        } else if (e.code === 'KeyR') {
          resetCurrentPack();
        } else if (e.key >= '1' && e.key <= '7') {
          selectPack(parseInt(e.key, 10) - 1);
        }
        return;
      }

      // Simulation shortcuts
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        pressedKeysRef.current.add(e.key === 'ArrowLeft' ? 'ArrowLeft' : e.key === 'ArrowRight' ? 'ArrowRight' : e.code);
        return;
      }

      if (e.code === 'KeyV') {
        cycleView();
      } else if (e.code === 'KeyF') {
        setFisheyeCorrected((p) => !p);
      } else if (e.key === '[') {
        stepRayDensity(-1);
      } else if (e.key === ']') {
        stepRayDensity(1);
      } else if (e.code === 'KeyG') {
        cycleRenderMode();
      } else if (e.key >= '1' && e.key <= '7') {
        selectPack(parseInt(e.key, 10) - 1);
      } else if (e.code === 'KeyT') {
        const nextIdx =
          packIndex === null
            ? e.shiftKey
              ? TEXTURE_PACKS.length - 1
              : 0
            : packIndex + (e.shiftKey ? -1 : 1);
        selectPack(nextIdx);
      } else if (e.code === 'KeyH') {
        setHudVisible((p) => !p);
      } else if (e.key === 'F1') {
        e.preventDefault();
        togglePointerLock();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeysRef.current.delete(
        e.key === 'ArrowLeft' ? 'ArrowLeft' : e.key === 'ArrowRight' ? 'ArrowRight' : e.code,
      );
    };

    const onBlur = () => {
      pressedKeysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    isFocused,
    pickerOpen,
    pickerCursor,
    activeSlot,
    packIndex,
    cycleView,
    cycleRenderMode,
    stepRayDensity,
    selectPack,
    resetCurrentPack,
    handleAssignTexture,
    togglePointerLock,
    exitPointerLockSafe,
  ]);

  const setPadHold = (key: 'f' | 's' | 'r', val: number) => {
    touchPadRef.current[key] = val;
  };

  const rayBadgeText =
    rayCount > MAX_DRAWN_RAYS
      ? `${MAX_DRAWN_RAYS}/${rayCount} rays shown`
      : `${rayCount} rays (1:1)`;

  const show2D = viewMode === 'Split' || viewMode === 'Expanded 2D';
  const show3D = viewMode === 'Split' || viewMode === 'Full 3D';

  const legendNames = slotTextures.map((id, i) =>
    isSolidPack || renderMode === 'Solid' ? `${i + 1} solid` : `${i + 1} ${getTextureAsset(id).label}`,
  );

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      onMouseDown={() => setIsFocused(true)}
      className="relative flex h-full min-h-0 flex-1 select-none flex-col overflow-hidden bg-[#0B0E14] text-slate-100 outline-none"
    >
      {/* Top Telemetry HUD Bar (stays clickable even before focusing viewport) */}
      {hudVisible && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          className="flex h-8 shrink-0 items-center overflow-x-auto whitespace-nowrap border-b border-[#1E2532] bg-[#0D1118] px-1.5 font-mono text-[10px] sm:h-9 sm:text-[11px]"
        >
          <div className="flex shrink-0 items-center gap-1.5 border-r border-[#1E2532] px-2.5 py-1">
            <span className="text-slate-500">FPS</span>
            <span ref={fpsElRef} className="font-bold tabular-nums text-white">
              60.0
            </span>
          </div>

          <button
            type="button"
            onClick={cycleView}
            title="Cycle View (V)"
            className="flex shrink-0 cursor-pointer items-center gap-1.5 border-r border-[#1E2532] px-2.5 py-1 transition-colors hover:bg-white/5"
          >
            <span className="text-slate-500">VIEW</span>
            <span className="font-bold text-white">{viewMode}</span>
          </button>

          <div className="flex shrink-0 items-center gap-1.5 border-r border-[#1E2532] px-2.5 py-1">
            <span className="text-slate-500">POS</span>
            <span ref={posElRef} className="font-bold tabular-nums text-white">
              ({INITIAL_PLAYER.x.toFixed(2)}, {INITIAL_PLAYER.y.toFixed(2)})
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 border-r border-[#1E2532] px-2.5 py-1">
            <span className="text-slate-500">ANGLE</span>
            <span ref={angleElRef} className="font-bold tabular-nums text-white">
              {INITIAL_PLAYER.angleDeg.toFixed(1)}°
            </span>
          </div>

          <button
            type="button"
            onClick={() => setRayDensityIdx((prev) => (prev + 1) % RAY_DENSITIES.length)}
            title="Cycle Ray Density ([ / ])"
            className="flex shrink-0 cursor-pointer items-center gap-1.5 border-r border-[#1E2532] px-2.5 py-1 transition-colors hover:bg-white/5"
          >
            <span className="text-slate-500">RAYS</span>
            <span className="font-bold tabular-nums text-white">{rayCount}</span>
          </button>

          <button
            type="button"
            onClick={() => setFisheyeCorrected((p) => !p)}
            title="Toggle Fisheye Correction (F)"
            className="flex shrink-0 cursor-pointer items-center gap-1.5 border-r border-[#1E2532] px-2.5 py-1 transition-colors hover:bg-white/5"
          >
            <span className="text-slate-500">FISHEYE</span>
            <span
              className="font-bold"
              style={{ color: fisheyeCorrected ? '#FFFFFF' : '#e6a23c' }}
            >
              {fisheyeCorrected ? 'Corrected' : 'Raw'}
            </span>
          </button>

          <button
            type="button"
            onClick={cycleRenderMode}
            title="Cycle Render Mode (G)"
            className="flex shrink-0 cursor-pointer items-center gap-1.5 border-r border-[#1E2532] px-2.5 py-1 transition-colors hover:bg-white/5"
          >
            <span className="text-slate-500">MODE</span>
            <span
              className="font-bold"
              style={{
                color:
                  renderMode === 'Depth'
                    ? '#5b8def'
                    : renderMode === 'Solid'
                      ? '#16C65B'
                      : '#FFFFFF',
              }}
            >
              {renderMode}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            title="Open Texture & Material Picker (Tab)"
            className="flex shrink-0 cursor-pointer items-center gap-1.5 px-2.5 py-1 transition-colors hover:bg-white/5"
          >
            <span className="text-slate-500">PACK</span>
            <span className="font-bold text-white">{activePackLabel}</span>
          </button>
        </div>
      )}

      {/* Main Viewport Area */}
      <div className="relative flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden p-2 sm:p-2.5 md:flex-row">
        {/* 2D Top-Down DDA Grid Card */}
        {show2D && (
          <div
            className={`flex min-h-[240px] min-w-0 flex-col rounded-lg border border-[#222936] bg-[#0F131A] p-2.5 md:h-full md:min-h-0 ${
              viewMode === 'Expanded 2D' ? 'flex-1' : 'w-full md:w-[39%] md:min-w-[200px] md:shrink-0'
            }`}
          >
            <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2 font-mono text-[9.5px] text-slate-400 sm:text-[10px]">
              <span className="truncate font-semibold uppercase tracking-wider text-slate-300">
                2D TOP-DOWN DDA GRID
              </span>
              <span className="shrink-0 tabular-nums text-slate-500">{rayBadgeText}</span>
            </div>

            <div className="relative min-h-0 flex-1 overflow-hidden rounded border border-[#1A212E] bg-[#0B0F16]">
              <canvas ref={canvas2DRef} className="block h-full w-full" />
            </div>

            {/* Bottom Legend Row */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-2 font-mono text-[8.5px] text-slate-400 sm:text-[9.5px]">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                {legendNames.map((txt, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1">
                    <span
                      className="h-2 w-2 rounded-[2px] border border-white/20"
                      style={{ backgroundColor: slotTints[idx] }}
                    />
                    <span className="max-w-[78px] truncate">{txt}</span>
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: V_HIT_COLOR }} />
                  V-Hit (E/W)
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: H_HIT_COLOR }} />
                  H-Hit (N/S)
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 2.5D First-Person Projection Card */}
        {show3D && (
          <div className="relative min-h-[260px] min-w-0 flex-1 overflow-hidden rounded-lg border border-[#222936] bg-[#0D1117] md:h-full md:min-h-0">
            <canvas ref={canvas3DRef} className="block h-full w-full" />

            {/* Full 3D corner telemetry pill */}
            {viewMode === 'Full 3D' && hudVisible && (
              <div className="pointer-events-none absolute left-3 top-3 rounded-lg border border-white/15 bg-[#0D1118]/78 px-2.5 py-1.5 font-mono text-[9.5px] leading-snug text-slate-200 backdrop-blur-sm">
                <p>
                  RAYS {rayCount}&nbsp;&nbsp;·&nbsp;&nbsp;{renderMode.toUpperCase()}
                </p>
                <p style={{ color: fisheyeCorrected ? '#E2E8F0' : '#e6a23c' }}>
                  FISHEYE {fisheyeCorrected ? 'CORRECTED' : 'RAW'}
                </p>
              </div>
            )}

            {/* Compact bottom-right on-screen touch/mouse control pad */}
            {hudVisible && (
              <div
                onMouseDown={(e) => e.stopPropagation()}
                className="absolute bottom-2.5 right-2.5 z-10 grid grid-cols-3 gap-1 rounded-lg border border-white/15 bg-[#0D1118]/75 p-1 backdrop-blur-sm touch-none select-none"
                aria-label="On-screen movement controls"
              >
                <span />
                <button
                  type="button"
                  onPointerDown={() => setPadHold('f', 1)}
                  onPointerUp={() => setPadHold('f', 0)}
                  onPointerLeave={() => setPadHold('f', 0)}
                  onPointerCancel={() => setPadHold('f', 0)}
                  aria-label="Move forward"
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-white/15 bg-white/8 text-[9px] font-bold text-slate-200 hover:bg-white/20 active:bg-[#00B86B] active:text-[#0B0E14]"
                >
                  W
                </button>
                <span />
                <button
                  type="button"
                  onPointerDown={() => setPadHold('r', -1)}
                  onPointerUp={() => setPadHold('r', 0)}
                  onPointerLeave={() => setPadHold('r', 0)}
                  onPointerCancel={() => setPadHold('r', 0)}
                  aria-label="Rotate left"
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-white/15 bg-white/8 text-[9px] font-bold text-slate-200 hover:bg-white/20 active:bg-[#00B86B] active:text-[#0B0E14]"
                >
                  ◄
                </button>
                <button
                  type="button"
                  onPointerDown={() => setPadHold('f', -1)}
                  onPointerUp={() => setPadHold('f', 0)}
                  onPointerLeave={() => setPadHold('f', 0)}
                  onPointerCancel={() => setPadHold('f', 0)}
                  aria-label="Move backward"
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-white/15 bg-white/8 text-[9px] font-bold text-slate-200 hover:bg-white/20 active:bg-[#00B86B] active:text-[#0B0E14]"
                >
                  S
                </button>
                <button
                  type="button"
                  onPointerDown={() => setPadHold('r', 1)}
                  onPointerUp={() => setPadHold('r', 0)}
                  onPointerLeave={() => setPadHold('r', 0)}
                  onPointerCancel={() => setPadHold('r', 0)}
                  aria-label="Rotate right"
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-white/15 bg-white/8 text-[9px] font-bold text-slate-200 hover:bg-white/20 active:bg-[#00B86B] active:text-[#0B0E14]"
                >
                  ►
                </button>
              </div>
            )}

            {/* Pointer lock status chip */}
            {pointerLocked && (
              <div className="pointer-events-none absolute right-2.5 top-2.5 rounded border border-[#00B86B] bg-[#0B0E14]/85 px-2 py-0.5 font-mono text-[9.5px] font-bold text-[#00B86B]">
                Mouse Look Active (Esc)
              </div>
            )}
          </div>
        )}

        {/* Click-to-focus prompt overlay over viewport canvas area ONLY */}
        {!isFocused && !pickerOpen && hudVisible && (
          <div
            onClick={() => setIsFocused(true)}
            className="pointer-events-auto absolute bottom-5 left-1/2 z-10 -translate-x-1/2 cursor-pointer rounded-full border border-white/20 bg-[#0D1118]/86 px-3.5 py-1.5 font-mono text-[10px] font-semibold text-slate-200 shadow-lg backdrop-blur-sm transition-colors hover:border-[#00B86B] hover:text-white whitespace-nowrap"
          >
            Click to enter simulation · WASD move · ←/→ rotate
          </div>
        )}

        {/* Hidden HUD restore corner pill */}
        {!hudVisible && (
          <button
            type="button"
            onClick={() => setHudVisible(true)}
            className="absolute right-4 top-4 z-10 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-[#0D1118]/80 px-2.5 py-1 font-mono text-[10px] font-semibold text-slate-200 opacity-75 backdrop-blur-sm transition-opacity hover:opacity-100"
          >
            <Eye className="h-3 w-3" />
            Show HUD (H)
          </button>
        )}
      </div>

      {/* Bottom Keybind Footer Strip */}
      {hudVisible && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          className="flex h-7 shrink-0 items-center justify-center gap-1 overflow-x-auto whitespace-nowrap border-t border-[#1A202C] bg-[#0B0E14] px-2 font-mono text-[9.5px] text-slate-500 sm:text-[10.5px]"
        >
          <span>WASD Move</span>
          <span>·</span>
          <span>←/→ Rotate</span>
          <span>·</span>
          <button type="button" onClick={cycleView} className="cursor-pointer hover:text-slate-200">
            V View
          </button>
          <span>·</span>
          <button
            type="button"
            onClick={() => setFisheyeCorrected((p) => !p)}
            className="cursor-pointer hover:text-slate-200"
          >
            F Fisheye
          </button>
          <span>·</span>
          <span>[ ] Rays</span>
          <span>·</span>
          <button
            type="button"
            onClick={cycleRenderMode}
            className="cursor-pointer hover:text-slate-200"
          >
            G Render Mode
          </button>
          <span>·</span>
          <span>1-7 / T Pack</span>
          <span>·</span>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="cursor-pointer text-slate-400 hover:text-white"
          >
            Tab Textures
          </button>
          <span>·</span>
          <button
            type="button"
            onClick={() => setHudVisible(false)}
            className="cursor-pointer hover:text-slate-200"
          >
            H HUD
          </button>
          <span>·</span>
          <button
            type="button"
            onClick={togglePointerLock}
            className="cursor-pointer hover:text-slate-200"
          >
            F1 Mouse
          </button>
        </div>
      )}

      {/* Scoped Texture & Material Picker Modal */}
      {pickerOpen && (
        <TexturePicker
          packIndex={packIndex}
          slotTextures={slotTextures}
          activeSlot={activeSlot}
          cursorIndex={pickerCursor}
          textureVersion={textureVersion}
          onSelectPack={selectPack}
          onSelectSlot={setActiveSlot}
          onAssignTexture={handleAssignTexture}
          onCursorMove={setPickerCursor}
          onResetPack={resetCurrentPack}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  );
}
