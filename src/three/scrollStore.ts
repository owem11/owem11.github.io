export interface SlotDomHandle {
  wrapEl: HTMLDivElement | null;
  clipEl: HTMLDivElement | null;
  scaleEl: HTMLDivElement | null;
  color: string;
}

export interface ScrollState {
  heroProgress: number;
  approachProgresses: number[];
  slotProgresses: number[];
  activeSlotIndex: number;
  activeU: number;
  userEjectedOnHero: boolean;
  selectedJumpIndex: number | null;
  jumpStartTime: number;
  jumpDuration: number;
  jumpSnapFrames: number;
  onJumpComplete: (() => void) | null;
  cardSpinX: number;
  cardSpinY: number;
  isSpinningCard: boolean;
  slotDomHandles: SlotDomHandle[];
}

export const APPROACH_WEIGHT = 0.6 / (0.6 + 0.65); // 0.48
export const JUMP_DURATION_MS = 1200;

export const scrollState: ScrollState = {
  heroProgress: 0,
  approachProgresses: [],
  slotProgresses: [],
  activeSlotIndex: -1,
  activeU: 0,
  userEjectedOnHero: false,
  selectedJumpIndex: null,
  jumpStartTime: 0,
  jumpDuration: JUMP_DURATION_MS,
  jumpSnapFrames: 0,
  onJumpComplete: null,
  cardSpinX: 0,
  cardSpinY: 0,
  isSpinningCard: false,
  slotDomHandles: [],
};

export function resetScrollState(slotCount: number) {
  scrollState.heroProgress = 0;
  scrollState.approachProgresses = Array.from({ length: slotCount }, () => 0);
  scrollState.slotProgresses = Array.from({ length: slotCount }, () => 0);
  scrollState.activeSlotIndex = -1;
  scrollState.activeU = 0;
  scrollState.userEjectedOnHero = false;
  scrollState.selectedJumpIndex = null;
  scrollState.jumpStartTime = 0;
  scrollState.jumpDuration = JUMP_DURATION_MS;
  scrollState.jumpSnapFrames = 0;
  scrollState.cardSpinX = 0;
  scrollState.cardSpinY = 0;
  scrollState.isSpinningCard = false;
  scrollState.slotDomHandles = Array.from({ length: slotCount }, () => ({
    wrapEl: null,
    clipEl: null,
    scaleEl: null,
    color: '#F4F1EA',
  }));
}

export function triggerScrollJumpSnap(frames = 3) {
  scrollState.jumpSnapFrames = Math.max(scrollState.jumpSnapFrames, frames);
}

export function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const span = edge1 - edge0;
  if (span <= 0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / span);
  return t * t * (3 - 2 * t);
}

export function shortestAngleDelta(angle: number): number {
  return ((angle + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
}

export function getSlotUnifiedU(index: number): number {
  const slotP = clamp01(scrollState.slotProgresses[index] ?? 0);
  if (slotP > 0) {
    return APPROACH_WEIGHT + slotP * (1 - APPROACH_WEIGHT);
  }
  const approachP = clamp01(scrollState.approachProgresses[index] ?? 0);
  return approachP * APPROACH_WEIGHT;
}

export function resolveActiveUnifiedSlot(): { index: number; u: number } {
  if (scrollState.selectedJumpIndex !== null) {
    const t = clamp01(
      (performance.now() - scrollState.jumpStartTime) /
        Math.max(100, scrollState.jumpDuration),
    );
    return { index: scrollState.selectedJumpIndex, u: t };
  }

  let bestPinnedIdx = -1;
  let bestPinnedU = -1;
  for (let i = 0; i < scrollState.slotProgresses.length; i += 1) {
    const slotP = scrollState.slotProgresses[i] ?? 0;
    const u = getSlotUnifiedU(i);
    if (slotP > 0 && u > 0 && u < 0.9 && u > bestPinnedU) {
      bestPinnedIdx = i;
      bestPinnedU = u;
    }
  }
  if (bestPinnedIdx >= 0) {
    return { index: bestPinnedIdx, u: bestPinnedU };
  }

  let bestIdx = -1;
  let bestU = -1;
  for (let i = 0; i < scrollState.approachProgresses.length; i += 1) {
    const u = getSlotUnifiedU(i);
    if (u > 0 && u < 0.9 && u > bestU) {
      bestIdx = i;
      bestU = u;
    }
  }
  return { index: bestIdx, u: bestU > 0 ? bestU : 0 };
}

export function applySlotDomHidden(handle: SlotDomHandle | undefined) {
  if (!handle) return;
  if (handle.wrapEl) {
    handle.wrapEl.style.pointerEvents = 'none';
  }
  if (handle.clipEl) {
    handle.clipEl.style.opacity = '0';
    handle.clipEl.style.visibility = 'hidden';
    handle.clipEl.style.pointerEvents = 'none';
    handle.clipEl.style.clipPath = '';
    handle.clipEl.style.backgroundColor = '';
    handle.clipEl.style.position = '';
    handle.clipEl.style.top = '';
    handle.clipEl.style.left = '';
    handle.clipEl.style.width = '';
    handle.clipEl.style.height = '';
    handle.clipEl.style.overflow = '';
  }
  if (handle.scaleEl) {
    handle.scaleEl.style.position = '';
    handle.scaleEl.style.top = '';
    handle.scaleEl.style.left = '';
    handle.scaleEl.style.width = '';
    handle.scaleEl.style.height = '';
    handle.scaleEl.style.overflow = '';
    handle.scaleEl.style.transform = '';
    handle.scaleEl.style.transformOrigin = '';
  }
}

export function applySlotDomSettled(handle: SlotDomHandle | undefined) {
  if (!handle) return;
  if (handle.wrapEl) {
    handle.wrapEl.style.pointerEvents = 'auto';
  }
  if (handle.clipEl) {
    handle.clipEl.style.position = '';
    handle.clipEl.style.top = '';
    handle.clipEl.style.left = '';
    handle.clipEl.style.width = '';
    handle.clipEl.style.height = '';
    handle.clipEl.style.overflow = '';
    handle.clipEl.style.clipPath = '';
    handle.clipEl.style.backgroundColor = '';
    handle.clipEl.style.opacity = '1';
    handle.clipEl.style.visibility = 'visible';
    handle.clipEl.style.pointerEvents = 'auto';
  }
  if (handle.scaleEl) {
    handle.scaleEl.style.position = '';
    handle.scaleEl.style.top = '';
    handle.scaleEl.style.left = '';
    handle.scaleEl.style.width = '';
    handle.scaleEl.style.height = '';
    handle.scaleEl.style.overflow = '';
    handle.scaleEl.style.transform = '';
    handle.scaleEl.style.transformOrigin = '';
  }
}
