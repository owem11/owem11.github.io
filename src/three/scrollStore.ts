export interface SlotDomHandle {
  wrapEl: HTMLDivElement | null;
  clipEl: HTMLDivElement | null;
  scaleEl: HTMLDivElement | null;
  color: string;
}

export interface InspectUiState {
  visible: boolean;
  isFlippedBack: boolean;
  slotLabel: string;
}

export interface ScrollState {
  heroProgress: number;
  footerProgress: number;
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
  targetSpinX: number;
  targetSpinY: number;
  isSpinningCard: boolean;
  isDraggingCard: boolean;
  inspectableSlotIndex: number;
  settleFlipDeadline: number;
  lastSettlingSlotIndex: number;
  onInspectUiChange: ((state: InspectUiState) => void) | null;
  onFrameInvalidate: (() => void) | null;
  slotDomHandles: SlotDomHandle[];
}

export const APPROACH_WEIGHT = 0.6 / (0.6 + 0.65); // 0.48
export const JUMP_DURATION_MS = 1200;

export const scrollState: ScrollState = {
  heroProgress: 0,
  footerProgress: 0,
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
  targetSpinX: 0,
  targetSpinY: 0,
  isSpinningCard: false,
  isDraggingCard: false,
  inspectableSlotIndex: -1,
  settleFlipDeadline: 0,
  lastSettlingSlotIndex: -1,
  onInspectUiChange: null,
  onFrameInvalidate: null,
  slotDomHandles: [],
};

export function resetScrollState(slotCount: number) {
  scrollState.heroProgress = 0;
  scrollState.footerProgress = 0;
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
  scrollState.targetSpinX = 0;
  scrollState.targetSpinY = 0;
  scrollState.isSpinningCard = false;
  scrollState.isDraggingCard = false;
  scrollState.inspectableSlotIndex = -1;
  scrollState.settleFlipDeadline = 0;
  scrollState.lastSettlingSlotIndex = -1;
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

export function normalizeAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

export function shortestAngleDelta(angle: number): number {
  return normalizeAngle(angle);
}

export function isCardShowingFront(): boolean {
  const normY = normalizeAngle(scrollState.cardSpinY);
  return Math.abs(normY) < 0.015 && Math.abs(scrollState.cardSpinX) < 0.015;
}

export function hasPendingCardSpin(): boolean {
  const normY = normalizeAngle(scrollState.cardSpinY);
  const normTargetY = normalizeAngle(scrollState.targetSpinY);
  return (
    scrollState.isDraggingCard ||
    Math.abs(normY) >= 0.015 ||
    Math.abs(scrollState.cardSpinX) >= 0.015 ||
    Math.abs(normTargetY) >= 0.015 ||
    Math.abs(scrollState.targetSpinX) >= 0.015
  );
}

export function toggleCardFlip() {
  if (scrollState.inspectableSlotIndex < 0 || scrollState.selectedJumpIndex !== null) {
    return;
  }
  const normY = normalizeAngle(scrollState.cardSpinY);
  if (Math.abs(normY) < Math.PI / 2) {
    // Shortest smooth flip to exact 180° back
    scrollState.targetSpinY = scrollState.cardSpinY + (Math.PI - normY);
  } else {
    // Shortest smooth flip to exact 0° front
    scrollState.targetSpinY = scrollState.cardSpinY - normY;
  }
  scrollState.targetSpinX = 0;
  scrollState.settleFlipDeadline = 0;
  scrollState.onFrameInvalidate?.();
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

  if (scrollState.footerProgress > 0.02) {
    return { index: -1, u: 0 };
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
  if (bestIdx >= 0) {
    return { index: bestIdx, u: bestU };
  }

  // Keep settling the last flipped/spun cartridge briefly as the user scrolls past u >= 0.9
  if (
    scrollState.lastSettlingSlotIndex >= 0 &&
    !isCardShowingFront()
  ) {
    return { index: scrollState.lastSettlingSlotIndex, u: 0.95 };
  }

  return { index: -1, u: 0 };
}

export function applySlotDomHidden(handle: SlotDomHandle | undefined) {
  if (!handle) return;
  if (handle.wrapEl) {
    handle.wrapEl.style.pointerEvents = 'none';
    handle.wrapEl.style.minHeight = '';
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
    handle.wrapEl.style.minHeight = '';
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
