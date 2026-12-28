import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Crosshair, RotateCcw } from 'lucide-react';
import { useSimActive } from '../hooks/useSimActive';
import type { SimulatorProps } from './index';

const CANVAS_W = 480;
const CANVAS_H = 270;
const MAP_SIZE = 16;

// 0 = empty, 1 = slate stone, 2 = tech panel, 3 = amber hazard rib, 4 = emerald exit door
const MAP: number[][] = [
  [1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 3, 3, 0, 1],
  [1, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [2, 0, 0, 0, 2, 2, 0, 0, 0, 0, 2, 2, 0, 0, 0, 2],
  [2, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 2, 0, 3, 0, 2],
  [2, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 2],
  [2, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 2],
  [2, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2],
  [2, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 2],
  [1, 0, 0, 0, 2, 2, 0, 0, 0, 0, 2, 2, 0, 3, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 2, 0, 0, 0, 0, 3, 3, 0, 0, 0, 0, 2, 0, 1],
  [1, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 4, 4, 0, 0, 0, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 4, 4, 1, 1, 1, 1, 1, 1, 1],
];

const SPAWN = {
  x: 2.5,
  y: 1.5,
  dirX: 0.72,
  dirY: 0.69,
  planeX: -0.45,
  planeY: 0.47,
};

const MOVE_SPEED = 3.1;
const ROT_SPEED = 2.15;
const PLAYER_RADIUS = 0.24;

interface PlayerState {
  x: number;
  y: number;
  dirX: number;
  dirY: number;
  planeX: number;
  planeY: number;
}

const WALL_COLORS: Record<number, [number, number, number]> = {
  1: [112, 126, 134], // slate stone
  2: [78, 92, 108],   // dark tech panel
  3: [224, 160, 28],  // amber hazard rib
  4: [0, 200, 118],   // glowing emerald exit door
};

function isWalkable(x: number, y: number): boolean {
  const minX = Math.floor(x - PLAYER_RADIUS);
  const maxX = Math.floor(x + PLAYER_RADIUS);
  const minY = Math.floor(y - PLAYER_RADIUS);
  const maxY = Math.floor(y + PLAYER_RADIUS);

  for (let cy = minY; cy <= maxY; cy += 1) {
    for (let cx = minX; cx <= maxX; cx += 1) {
      if (cy < 0 || cy >= MAP_SIZE || cx < 0 || cx >= MAP_SIZE) return false;
      if (MAP[cy][cx] !== 0) return false;
    }
  }
  return true;
}

function rotatePlayer(p: PlayerState, angle: number) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const oldDirX = p.dirX;
  p.dirX = p.dirX * cos - p.dirY * sin;
  p.dirY = oldDirX * sin + p.dirY * cos;
  const oldPlaneX = p.planeX;
  p.planeX = p.planeX * cos - p.planeY * sin;
  p.planeY = oldPlaneX * sin + p.planeY * cos;
}

function renderScene(ctx: CanvasRenderingContext2D, player: PlayerState) {
  // Ceiling gradient (Doom-64 moody slate-charcoal)
  const ceilGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H / 2);
  ceilGrad.addColorStop(0, '#0B0E13');
  ceilGrad.addColorStop(1, '#192226');
  ctx.fillStyle = ceilGrad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H / 2);

  // Floor gradient
  const floorGrad = ctx.createLinearGradient(0, CANVAS_H / 2, 0, CANVAS_H);
  floorGrad.addColorStop(0, '#131A1D');
  floorGrad.addColorStop(1, '#090D0E');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, CANVAS_H / 2, CANVAS_W, CANVAS_H / 2);

  // Column step 2px for crisp retro speed & ultra-low CPU
  const step = 2;
  const fovRays: Array<[number, number]> = [];

  for (let x = 0; x < CANVAS_W; x += step) {
    const cameraX = (2 * x) / CANVAS_W - 1;
    const rayDirX = player.dirX + player.planeX * cameraX;
    const rayDirY = player.dirY + player.planeY * cameraX;

    let mapX = Math.floor(player.x);
    let mapY = Math.floor(player.y);

    const deltaDistX = rayDirX === 0 ? 1e30 : Math.abs(1 / rayDirX);
    const deltaDistY = rayDirY === 0 ? 1e30 : Math.abs(1 / rayDirY);

    let stepX = 0;
    let stepY = 0;
    let sideDistX = 0;
    let sideDistY = 0;

    if (rayDirX < 0) {
      stepX = -1;
      sideDistX = (player.x - mapX) * deltaDistX;
    } else {
      stepX = 1;
      sideDistX = (mapX + 1.0 - player.x) * deltaDistX;
    }
    if (rayDirY < 0) {
      stepY = -1;
      sideDistY = (player.y - mapY) * deltaDistY;
    } else {
      stepY = 1;
      sideDistY = (mapY + 1.0 - player.y) * deltaDistY;
    }

    let hit = 0;
    let side = 0;
    let wallType = 1;
    let guard = 0;

    while (hit === 0 && guard < 40) {
      guard += 1;
      if (sideDistX < sideDistY) {
        sideDistX += deltaDistX;
        mapX += stepX;
        side = 0;
      } else {
        sideDistY += deltaDistY;
        mapY += stepY;
        side = 1;
      }

      if (mapX < 0 || mapX >= MAP_SIZE || mapY < 0 || mapY >= MAP_SIZE) {
        hit = 1;
        wallType = 1;
        break;
      }

      const tile = MAP[mapY][mapX];
      if (tile > 0) {
        hit = 1;
        wallType = tile;
      }
    }

    const perpWallDist = Math.max(
      0.1,
      side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY,
    );

    if (x % 32 === 0 || x === CANVAS_W - step) {
      fovRays.push([player.x + rayDirX * perpWallDist, player.y + rayDirY * perpWallDist]);
    }

    const lineHeight = Math.floor(CANVAS_H / perpWallDist);
    let drawStart = Math.floor(-lineHeight / 2 + CANVAS_H / 2);
    let drawEnd = Math.floor(lineHeight / 2 + CANVAS_H / 2);
    if (drawStart < 0) drawStart = 0;
    if (drawEnd >= CANVAS_H) drawEnd = CANVAS_H - 1;

    // Fractional wall hit coordinate for procedural vertical stripe shading
    let wallX = side === 0 ? player.y + perpWallDist * rayDirY : player.x + perpWallDist * rayDirX;
    wallX -= Math.floor(wallX);

    const base = WALL_COLORS[wallType] ?? WALL_COLORS[1];
    let shade = side === 1 ? 0.72 : 1.0;

    // Lightweight procedural stripe patterns per wall type
    if (wallType === 1) {
      // Slate stone seams
      if (wallX < 0.06 || wallX > 0.94 || (wallX > 0.48 && wallX < 0.52)) shade *= 0.62;
    } else if (wallType === 2) {
      // Tech panel vertical ribs
      const rib = Math.floor(wallX * 8);
      if (rib % 2 === 0) shade *= 0.82;
      if (wallX < 0.04 || wallX > 0.96) shade *= 0.55;
    } else if (wallType === 3) {
      // Amber hazard stripe columns
      const band = Math.floor(wallX * 6);
      shade *= band % 2 === 0 ? 1.08 : 0.45;
    } else if (wallType === 4) {
      // Glowing emerald exit door frame
      if (wallX < 0.1 || wallX > 0.9) shade *= 0.42;
      else shade *= 1.15;
    }

    // Smooth distance fog toward dark backdrop
    const fogFactor = wallType === 4
      ? Math.max(0.28, 1 - perpWallDist / 19)
      : Math.max(0.08, 1 - perpWallDist / 14);

    const fogR = 10;
    const fogG = 14;
    const fogB = 16;
    const r = Math.round(fogR + (base[0] * shade - fogR) * fogFactor);
    const g = Math.round(fogG + (base[1] * shade - fogG) * fogFactor);
    const b = Math.round(fogB + (base[2] * shade - fogB) * fogFactor);

    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(x, drawStart, step, drawEnd - drawStart + 1);

    // Subtle glowing top/bottom trim on exit door
    if (wallType === 4 && drawEnd - drawStart > 10) {
      ctx.fillStyle = 'rgba(0, 255, 148, 0.7)';
      ctx.fillRect(x, drawStart, step, 2);
      ctx.fillRect(x, drawEnd - 2, step, 2);
    }
  }

  // Translucent 2D Minimap Overlay (bottom-left corner)
  const cell = 5;
  const pad = 10;
  const mmW = MAP_SIZE * cell;
  const mmH = MAP_SIZE * cell;
  const ox = pad;
  const oy = CANVAS_H - mmH - pad;

  ctx.fillStyle = 'rgba(10, 14, 18, 0.76)';
  ctx.fillRect(ox - 2, oy - 2, mmW + 4, mmH + 4);
  ctx.strokeStyle = 'rgba(0, 184, 107, 0.7)';
  ctx.lineWidth = 1;
  ctx.strokeRect(ox - 2, oy - 2, mmW + 4, mmH + 4);

  for (let my = 0; my < MAP_SIZE; my += 1) {
    for (let mx = 0; mx < MAP_SIZE; mx += 1) {
      const tile = MAP[my][mx];
      if (tile === 0) continue;
      ctx.fillStyle =
        tile === 4
          ? '#00E676'
          : tile === 3
            ? '#E5A00D'
            : tile === 2
              ? '#4A5568'
              : '#718096';
      ctx.fillRect(ox + mx * cell, oy + my * cell, cell, cell);
    }
  }

  // Live FOV cone
  if (fovRays.length >= 2) {
    ctx.fillStyle = 'rgba(0, 230, 118, 0.22)';
    ctx.beginPath();
    ctx.moveTo(ox + player.x * cell, oy + player.y * cell);
    fovRays.forEach(([rx, ry]) => {
      ctx.lineTo(ox + rx * cell, oy + ry * cell);
    });
    ctx.closePath();
    ctx.fill();
  }

  // Player dot
  ctx.fillStyle = '#FFD426';
  ctx.fillRect(ox + player.x * cell - 2, oy + player.y * cell - 2, 4, 4);
}

export default function RayCastSim({ isActive }: SimulatorProps) {
  const simActive = useSimActive(isActive);
  const [isFocused, setIsFocused] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fpsSpanRef = useRef<HTMLSpanElement>(null);
  const playerRef = useRef<PlayerState>({ ...SPAWN });
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const touchDirsRef = useRef<{ forward: boolean; back: boolean; left: boolean; right: boolean }>({
    forward: false,
    back: false,
    left: false,
    right: false,
  });
  const rafRef = useRef<number | null>(null);
  const isFocusedRef = useRef(isFocused);
  isFocusedRef.current = isFocused;

  const clearInputs = useCallback(() => {
    pressedKeysRef.current.clear();
    touchDirsRef.current.forward = false;
    touchDirsRef.current.back = false;
    touchDirsRef.current.left = false;
    touchDirsRef.current.right = false;
  }, []);

  const drawNow = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderScene(ctx, playerRef.current);
  }, []);

  const handleReset = useCallback(() => {
    playerRef.current = { ...SPAWN };
    drawNow();
  }, [drawNow]);

  // Draw initial frame immediately on mount
  useEffect(() => {
    drawNow();
  }, [drawNow]);

  // Release focus & clear pressed keys whenever !simActive
  useEffect(() => {
    if (!simActive) {
      setIsFocused(false);
      clearInputs();
    }
  }, [simActive, clearInputs]);

  // Strict keyboard isolation & outside-click / window-blur release
  useEffect(() => {
    if (!isFocused || !simActive) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFocused(false);
        clearInputs();
        return;
      }

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      pressedKeysRef.current.add(e.key.toLowerCase());
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      pressedKeysRef.current.delete(e.key.toLowerCase());
    };

    const handleBlur = () => {
      setIsFocused(false);
      clearInputs();
    };

    const handlePointerDownOutside = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsFocused(false);
        clearInputs();
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('pointerdown', handlePointerDownOutside);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('pointerdown', handlePointerDownOutside);
      clearInputs();
    };
  }, [isFocused, simActive, clearInputs]);

  // Main render loop (strictly paused when !simActive; clamped delta)
  useEffect(() => {
    if (!simActive) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastTime = performance.now();
    let fpsAccum = 0;
    let fpsFrames = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const keys = pressedKeysRef.current;
      const touch = touchDirsRef.current;
      const p = playerRef.current;

      const forward =
        touch.forward ||
        (isFocusedRef.current && (keys.has('w') || keys.has('arrowup')));
      const backward =
        touch.back ||
        (isFocusedRef.current && (keys.has('s') || keys.has('arrowdown')));
      const turnLeft =
        touch.left ||
        (isFocusedRef.current && (keys.has('a') || keys.has('arrowleft')));
      const turnRight =
        touch.right ||
        (isFocusedRef.current && (keys.has('d') || keys.has('arrowright')));

      if (turnLeft) rotatePlayer(p, ROT_SPEED * dt);
      if (turnRight) rotatePlayer(p, -ROT_SPEED * dt);

      const moveDir = (forward ? 1 : 0) - (backward ? 1 : 0);
      if (moveDir !== 0) {
        const nextX = p.x + p.dirX * moveDir * MOVE_SPEED * dt;
        const nextY = p.y + p.dirY * moveDir * MOVE_SPEED * dt;
        // Smooth wall-sliding collision check per axis
        if (isWalkable(nextX, p.y)) p.x = nextX;
        if (isWalkable(p.x, nextY)) p.y = nextY;
      }

      renderScene(ctx, p);

      // Throttled FPS readout via DOM ref (zero per-frame setState)
      fpsAccum += dt;
      fpsFrames += 1;
      if (fpsAccum >= 0.35) {
        if (fpsSpanRef.current) {
          fpsSpanRef.current.textContent = `${Math.round(fpsFrames / fpsAccum)} FPS`;
        }
        fpsAccum = 0;
        fpsFrames = 0;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [simActive]);

  const setTouchDir = (
    dir: 'forward' | 'back' | 'left' | 'right',
    pressed: boolean,
  ) => {
    touchDirsRef.current[dir] = pressed;
  };

  return (
    <div
      ref={containerRef}
      className="flex h-full flex-1 flex-col justify-between bg-[#0B0F11] p-3 text-[#F4F1EA] sm:p-4"
    >
      {/* Compact Top HUD Strip */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase tracking-wider">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-[5px] border border-[#00B86B]/55 bg-[#00B86B]/15 px-2 py-1 text-[#00E676]">
            MAP 01 · DOOM-64 STYLE
          </span>
          <span className="hidden text-white/55 sm:inline">
            WASD / Arrows · Esc releases
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-[5px] border px-2 py-1 ${
              isFocused
                ? 'border-[#FFD426] bg-[#FFD426]/20 text-[#FFD426]'
                : 'border-white/15 bg-white/5 text-white/60'
            }`}
          >
            <Crosshair className="h-3 w-3" />
            {isFocused ? 'Captured' : 'Click to focus'}
          </span>

          <span
            ref={fpsSpanRef}
            className="min-w-[54px] rounded-[5px] border border-white/15 bg-[#121A1D] px-2 py-1 text-center text-[#38BDF8]"
          >
            60 FPS
          </span>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-[5px] border border-white/20 bg-white/10 px-2 py-1 text-white hover:bg-white/20 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>
      </div>

      {/* Pixelated 2.5D Viewport */}
      <div
        className={`relative flex-1 overflow-hidden rounded-[10px] border-2 bg-black ${
          isFocused ? 'border-[#FFD426]' : 'border-[#11111F]'
        }`}
        onClick={() => {
          if (simActive && !isFocused) {
            setIsFocused(true);
          }
        }}
      >
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="h-full min-h-[340px] w-full object-cover sm:min-h-[390px]"
          style={{ imageRendering: 'pixelated' }}
        />

        {/* Unfocused overlay button */}
        {!isFocused && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#0B0F11]/45 p-4 text-center backdrop-blur-[1px]">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (simActive) setIsFocused(true);
              }}
              className="pointer-events-auto rounded-[10px] border-2 border-[#11111F] bg-[#00B86B] px-5 py-2.5 font-display text-sm font-bold uppercase tracking-wider text-[#11111F] brutal-shadow transition-transform hover:-translate-y-0.5 cursor-pointer"
            >
              Click to enter level
            </button>
            <span className="mt-2.5 rounded-full border border-white/20 bg-[#11111F]/80 px-3 py-1 font-mono text-[10px] text-[#F4F1EA]/85">
              WASD / Arrows to move · Esc to release
            </span>
          </div>
        )}

        {/* On-Screen Touch / Mouse Control Pad (bottom-right) */}
        <div
          className="absolute right-3 bottom-3 z-10 grid grid-cols-3 gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <span />
          <button
            type="button"
            aria-label="Move forward"
            onPointerDown={(e) => {
              e.preventDefault();
              setTouchDir('forward', true);
            }}
            onPointerUp={() => setTouchDir('forward', false)}
            onPointerLeave={() => setTouchDir('forward', false)}
            onPointerCancel={() => setTouchDir('forward', false)}
            className="touch-none select-none flex h-9 w-9 items-center justify-center rounded-[7px] border-2 border-[#11111F] bg-[#F4F1EA]/85 text-[#11111F] active:bg-[#FFD426] cursor-pointer"
          >
            <ChevronUp className="h-4 w-4" />
          </button>
          <span />

          <button
            type="button"
            aria-label="Turn left"
            onPointerDown={(e) => {
              e.preventDefault();
              setTouchDir('left', true);
            }}
            onPointerUp={() => setTouchDir('left', false)}
            onPointerLeave={() => setTouchDir('left', false)}
            onPointerCancel={() => setTouchDir('left', false)}
            className="touch-none select-none flex h-9 w-9 items-center justify-center rounded-[7px] border-2 border-[#11111F] bg-[#F4F1EA]/85 text-[#11111F] active:bg-[#FFD426] cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Move backward"
            onPointerDown={(e) => {
              e.preventDefault();
              setTouchDir('back', true);
            }}
            onPointerUp={() => setTouchDir('back', false)}
            onPointerLeave={() => setTouchDir('back', false)}
            onPointerCancel={() => setTouchDir('back', false)}
            className="touch-none select-none flex h-9 w-9 items-center justify-center rounded-[7px] border-2 border-[#11111F] bg-[#F4F1EA]/85 text-[#11111F] active:bg-[#FFD426] cursor-pointer"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Turn right"
            onPointerDown={(e) => {
              e.preventDefault();
              setTouchDir('right', true);
            }}
            onPointerUp={() => setTouchDir('right', false)}
            onPointerLeave={() => setTouchDir('right', false)}
            onPointerCancel={() => setTouchDir('right', false)}
            className="touch-none select-none flex h-9 w-9 items-center justify-center rounded-[7px] border-2 border-[#11111F] bg-[#F4F1EA]/85 text-[#11111F] active:bg-[#FFD426] cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Tiny footer hint */}
      <p className="mt-2 text-center font-mono text-[10px] text-white/45">
        Find the glowing emerald exit door · 480×270 DDA software raycaster · Zero external assets
      </p>
    </div>
  );
}
