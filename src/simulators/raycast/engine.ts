import { FOV_RAD, WORLD_MAP, inBounds } from './map';

export const RAY_DENSITIES = [40, 80, 160, 320, 640] as const;
export type RayDensity = (typeof RAY_DENSITIES)[number];

export const MAX_DELTA_TIME = 50; // ms clamp
export const COLLISION_MARGIN = 0.22;
export const MOVE_SPEED = 2.65; // units / sec
export const ROT_SPEED_RAD = 2.15; // rad / sec
const EPS = 1e-9;
const MAX_DDA_STEPS = 48;

export interface PlayerState {
  x: number;
  y: number;
  angleRad: number;
}

export interface RayHit {
  rayIndex: number;
  rayAngle: number;
  hitX: number;
  hitY: number;
  hitAxis: 'H' | 'V';
  rawDepth: number;
  correctedDepth: number;
  wallId: number;
  texOffset: number; // [0, 1)
}

export function normalizeAngle(rad: number): number {
  const twoPi = Math.PI * 2;
  let a = rad % twoPi;
  if (a < 0) a += twoPi;
  return a;
}

function isBlocked(x: number, y: number): boolean {
  const samples = [
    [x - COLLISION_MARGIN, y - COLLISION_MARGIN],
    [x + COLLISION_MARGIN, y - COLLISION_MARGIN],
    [x - COLLISION_MARGIN, y + COLLISION_MARGIN],
    [x + COLLISION_MARGIN, y + COLLISION_MARGIN],
  ];
  for (let i = 0; i < samples.length; i += 1) {
    const mx = Math.floor(samples[i][0]);
    const my = Math.floor(samples[i][1]);
    if (!inBounds(mx, my) || WORLD_MAP[my][mx] > 0) {
      return true;
    }
  }
  return false;
}

export function movePlayer(
  player: PlayerState,
  forwardInput: number,
  strafeInput: number,
  dtSec: number,
): void {
  if (forwardInput === 0 && strafeInput === 0) return;
  const len = Math.hypot(forwardInput, strafeInput);
  const f = forwardInput / len;
  const s = strafeInput / len;

  const cos = Math.cos(player.angleRad);
  const sin = Math.sin(player.angleRad);

  const dx = (cos * f - sin * s) * MOVE_SPEED * dtSec;
  const dy = (sin * f + cos * s) * MOVE_SPEED * dtSec;

  // Smooth wall sliding: test X and Y axes independently
  const nextX = player.x + dx;
  if (!isBlocked(nextX, player.y)) {
    player.x = nextX;
  }
  const nextY = player.y + dy;
  if (!isBlocked(player.x, nextY)) {
    player.y = nextY;
  }
}

/**
 * Single-pass 2D DDA grid traversal returning exact hit geometry for each ray.
 */
export function castRays(player: PlayerState, rayCount: number): RayHit[] {
  const hits: RayHit[] = new Array(rayCount);
  const startAngle = player.angleRad - FOV_RAD / 2;
  const stepAngle = rayCount > 1 ? FOV_RAD / (rayCount - 1) : 0;

  for (let i = 0; i < rayCount; i += 1) {
    const rayAngle = startAngle + i * stepAngle;
    const dirX = Math.cos(rayAngle);
    const dirY = Math.sin(rayAngle);

    let mapX = Math.floor(player.x);
    let mapY = Math.floor(player.y);

    const deltaDistX = Math.abs(dirX) < EPS ? 1e30 : Math.abs(1 / dirX);
    const deltaDistY = Math.abs(dirY) < EPS ? 1e30 : Math.abs(1 / dirY);

    let stepX: number;
    let sideDistX: number;
    if (dirX < 0) {
      stepX = -1;
      sideDistX = (player.x - mapX) * deltaDistX;
    } else {
      stepX = 1;
      sideDistX = (mapX + 1.0 - player.x) * deltaDistX;
    }

    let stepY: number;
    let sideDistY: number;
    if (dirY < 0) {
      stepY = -1;
      sideDistY = (player.y - mapY) * deltaDistY;
    } else {
      stepY = 1;
      sideDistY = (mapY + 1.0 - player.y) * deltaDistY;
    }

    let hitAxis: 'H' | 'V' = 'V';
    let wallId = 1;
    let hit = false;

    for (let step = 0; step < MAX_DDA_STEPS; step += 1) {
      if (sideDistX < sideDistY) {
        sideDistX += deltaDistX;
        mapX += stepX;
        hitAxis = 'V';
      } else {
        sideDistY += deltaDistY;
        mapY += stepY;
        hitAxis = 'H';
      }

      if (!inBounds(mapX, mapY)) {
        wallId = 1;
        hit = true;
        break;
      }

      const cell = WORLD_MAP[mapY][mapX];
      if (cell > 0) {
        wallId = cell;
        hit = true;
        break;
      }
    }

    const rawDepth = Math.max(
      0.0001,
      hitAxis === 'V' ? sideDistX - deltaDistX : sideDistY - deltaDistY,
    );
    const angleDiff = rayAngle - player.angleRad;
    const correctedDepth = Math.max(0.0001, rawDepth * Math.cos(angleDiff));

    const hitX = player.x + dirX * rawDepth;
    const hitY = player.y + dirY * rawDepth;

    let wallX = hitAxis === 'V' ? hitY - Math.floor(hitY) : hitX - Math.floor(hitX);
    if ((hitAxis === 'V' && dirX > 0) || (hitAxis === 'H' && dirY < 0)) {
      wallX = 1 - wallX;
    }
    const texOffset = Math.max(0, Math.min(0.9999, wallX));

    if (!hit) {
      wallId = 1;
    }

    hits[i] = {
      rayIndex: i,
      rayAngle,
      hitX,
      hitY,
      hitAxis,
      rawDepth,
      correctedDepth,
      wallId,
      texOffset,
    };
  }

  return hits;
}
