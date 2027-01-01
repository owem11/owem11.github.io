import { useEffect, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import {
  CARTRIDGE_CENTER_Y,
  CARTRIDGE_TOTAL_HEIGHT,
  CARTRIDGE_TOTAL_WIDTH,
  FRONT_SCREEN_CENTER_Y,
  FRONT_SCREEN_HEIGHT,
  FRONT_SCREEN_WIDTH,
  FRONT_SCREEN_Z,
} from './Cartridge';
import {
  applySlotDomHidden,
  applySlotDomSettled,
  clamp01,
  getSlotUnifiedU,
  normalizeAngle,
  resolveActiveUnifiedSlot,
  scrollState,
  smoothstep,
  toggleCardFlip,
} from './scrollStore';

export const ORBIT_TARGET: [number, number, number] = [0, 0.25, 0];

export function getCanonicalCameraPosition(
  width: number,
  height: number,
): THREE.Vector3 {
  const aspect = width / Math.max(height, 1);
  if (width >= 1024) {
    const distScale = aspect < 1.35 ? 1.18 : 1.02;
    return new THREE.Vector3(6.8 * distScale, 5.4 * distScale, 7.6 * distScale);
  }
  // Dynamically fit all 6 cartridges within ~88% of phone width with zero clipping
  const baseDir = new THREE.Vector3(6.8, 5.4, 7.6).normalize();
  const vFovTan = Math.tan(THREE.MathUtils.degToRad(32 / 2));
  const deckVisualWidth = 5.6;
  const neededDistW = deckVisualWidth / 0.88 / (2 * vFovTan * Math.max(0.28, aspect));
  const dist = Math.max(12.2, neededDistW);
  return new THREE.Vector3(...ORBIT_TARGET).addScaledVector(baseDir, dist);
}

export function getBaseViewOffset(
  width: number,
  height: number,
): { x: number; y: number } {
  const aspect = width / Math.max(height, 1);
  if (width >= 1024) {
    return {
      x: -width * (aspect >= 1.55 ? 0.22 : 0.21),
      y: -height * 0.015,
    };
  }
  // Centered horizontally, shifted cleanly into the lower half (~71% down)
  return {
    x: 0,
    y: -height * 0.21,
  };
}

export interface DeckControllerBridge {
  deckRoot: THREE.Group | null;
  cartridges: Array<THREE.Group | null>;
  slotBasePositions: Array<[number, number, number]>;
  ownedIndex: number;
}

interface SceneControllerProps {
  bridgeRef: MutableRefObject<DeckControllerBridge>;
  controlsRef: MutableRefObject<OrbitControlsImpl | null>;
  stageWrapRef?: MutableRefObject<HTMLDivElement | null>;
  isDesktopStage: boolean;
}

const INSPECT_DISTANCE = 2.8;
const EXPAND_OVERSCAN = 1.02;
const CLEARANCE_ARC_HEIGHT = 1.15;
const IDENTITY_QUAT = new THREE.Quaternion();
const LOCAL_FRONT_NORMAL = new THREE.Vector3(0, 0, 1);

const SCREEN_CORNERS_LOCAL = [
  new THREE.Vector3(-FRONT_SCREEN_WIDTH / 2, FRONT_SCREEN_CENTER_Y + FRONT_SCREEN_HEIGHT / 2, FRONT_SCREEN_Z),
  new THREE.Vector3(FRONT_SCREEN_WIDTH / 2, FRONT_SCREEN_CENTER_Y + FRONT_SCREEN_HEIGHT / 2, FRONT_SCREEN_Z),
  new THREE.Vector3(FRONT_SCREEN_WIDTH / 2, FRONT_SCREEN_CENTER_Y - FRONT_SCREEN_HEIGHT / 2, FRONT_SCREEN_Z),
  new THREE.Vector3(-FRONT_SCREEN_WIDTH / 2, FRONT_SCREEN_CENTER_Y - FRONT_SCREEN_HEIGHT / 2, FRONT_SCREEN_Z),
];

function getNavbarHeight(): number {
  if (typeof document === 'undefined') return 68;
  const el = document.querySelector('header, nav');
  return el ? el.getBoundingClientRect().height : 64;
}

function getSlotLabelForIndex(slotIndex: number, slotCount: number): string {
  if (slotIndex < 0) return '';
  if (slotIndex === slotCount - 1) return 'MORE';
  return `SLOT ${String(slotIndex + 1).padStart(2, '0')}`;
}

function applyProjectedOverlay(
  handle: {
    wrapEl: HTMLDivElement | null;
    clipEl: HTMLDivElement | null;
    scaleEl: HTMLDivElement | null;
    color: string;
  },
  activeGroup: THREE.Group,
  persp: THREE.PerspectiveCamera,
  canvasRect: DOMRect,
  cornerVec: THREE.Vector3,
  domOpacity: number,
  isPortraitStretch: boolean,
) {
  const { wrapEl, clipEl, scaleEl, color } = handle;
  if (!wrapEl || !clipEl || !scaleEl) return;

  const wrapRect = wrapEl.getBoundingClientRect();
  const vw = wrapRect.width || document.documentElement.clientWidth || canvasRect.width;
  const vh = canvasRect.height || window.innerHeight;
  if (vw <= 0 || vh <= 0 || canvasRect.width <= 0 || canvasRect.height <= 0) return;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (let i = 0; i < 4; i += 1) {
    cornerVec.copy(SCREEN_CORNERS_LOCAL[i]);
    cornerVec.applyMatrix4(activeGroup.matrixWorld).project(persp);
    const px = canvasRect.left + (cornerVec.x * 0.5 + 0.5) * canvasRect.width;
    const py = canvasRect.top + (-cornerVec.y * 0.5 + 0.5) * canvasRect.height;
    const lx = px - wrapRect.left;
    const ly = py - wrapRect.top;
    if (lx < minX) minX = lx;
    if (lx > maxX) maxX = lx;
    if (ly < minY) minY = ly;
    if (ly > maxY) maxY = ly;
  }

  const rectW = Math.max(0, maxX - minX);
  const rectH = Math.max(0, maxY - minY);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  const top = Math.max(0, minY);
  const right = Math.max(0, vw - maxX);
  const bottom = Math.max(0, vh - maxY);
  const left = Math.max(0, minX);

  wrapEl.style.pointerEvents = 'none';

  // Preserve natural stacked height on mobile while clipEl temporarily goes absolute
  if (isPortraitStretch && !wrapEl.style.minHeight) {
    const natH = wrapEl.offsetHeight;
    if (natH > 0) {
      wrapEl.style.minHeight = `${natH}px`;
    }
  }

  clipEl.style.position = 'absolute';
  clipEl.style.top = '0px';
  clipEl.style.left = '0px';
  clipEl.style.width = `${vw}px`;
  clipEl.style.height = `${vh}px`;
  clipEl.style.overflow = 'hidden';
  clipEl.style.backgroundColor = color;
  clipEl.style.clipPath = `inset(${top.toFixed(2)}px ${right.toFixed(2)}px ${bottom.toFixed(2)}px ${left.toFixed(2)}px)`;
  clipEl.style.visibility = 'visible';
  clipEl.style.pointerEvents = 'none';
  clipEl.style.opacity = domOpacity.toFixed(4);

  scaleEl.style.position = 'absolute';
  scaleEl.style.top = '0px';
  scaleEl.style.left = '0px';
  scaleEl.style.width = `${vw}px`;
  scaleEl.style.height = `${vh}px`;
  scaleEl.style.overflow = 'hidden';

  if (isPortraitStretch) {
    // Uniform width-only scale anchored cleanly to top-left of clip aperture (zero vertical squish!)
    const domScale = Math.min(1, rectW / vw);
    scaleEl.style.transformOrigin = '0 0';
    scaleEl.style.transform = `translate3d(${minX.toFixed(3)}px, ${minY.toFixed(3)}px, 0) scale(${domScale.toFixed(5)})`;
  } else {
    const domScale = Math.min(1, rectW / vw, rectH / vh);
    scaleEl.style.transformOrigin = '50% 50%';
    scaleEl.style.transform = `translate3d(${(cx - vw / 2).toFixed(3)}px, ${(cy - vh / 2).toFixed(3)}px, 0) scale(${domScale.toFixed(5)})`;
  }
}

export function SceneController({
  bridgeRef,
  controlsRef,
  stageWrapRef,
  isDesktopStage,
}: SceneControllerProps) {
  const { camera, gl, scene, size, invalidate } = useThree();
  const initializedRef = useRef(false);
  const lastIsDesktopRef = useRef(isDesktopStage);
  const lastOffsetWeightRef = useRef(-1);
  const lastSizeRef = useRef({ width: 0, height: 0 });
  const wasControlsDisabledRef = useRef(false);
  const wasInFooterRef = useRef(false);
  const isCardSpinRangeRef = useRef(false);
  const dragPosRef = useRef<{ x: number; y: number } | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const dragIntentRef = useRef<'pending' | 'horizontal' | 'vertical' | null>(null);
  const lastUiRef = useRef({ visible: false, isFlippedBack: false, slotLabel: '' });

  const scratch = useRef({
    camForward: new THREE.Vector3(),
    camBack: new THREE.Vector3(),
    camUp: new THREE.Vector3(),
    baseLocalPos: new THREE.Vector3(),
    deckWorldPos: new THREE.Vector3(),
    deckSlotWorldQuat: new THREE.Quaternion(),
    inspectCenterWorld: new THREE.Vector3(),
    expandCenterWorld: new THREE.Vector3(),
    baseCenterWorld: new THREE.Vector3(),
    targetCenterWorld: new THREE.Vector3(),
    pivotLocal: new THREE.Vector3(),
    pivotOffsetWorld: new THREE.Vector3(),
    targetWorldPos: new THREE.Vector3(),
    targetWorldQuat: new THREE.Quaternion(),
    targetWorldQuatNoSpin: new THREE.Quaternion(),
    parentWorldQuat: new THREE.Quaternion(),
    parentWorldQuatInv: new THREE.Quaternion(),
    localPos: new THREE.Vector3(),
    localQuat: new THREE.Quaternion(),
    spinEuler: new THREE.Euler(0, 0, 0, 'YXZ'),
    spinQuat: new THREE.Quaternion(),
    frontNormalWorld: new THREE.Vector3(),
    cartridgeWorldQuat: new THREE.Quaternion(),
    cornerVec: new THREE.Vector3(),
  });

  // Keep WebGL canvas transparent so the dedicated DOM backdrop behind StageCanvas handles #F4F1EA / #11111F
  // Re-assert touch-action: pan-y on the inner canvas so OrbitControls never overrides native vertical scroll on mobile
  useEffect(() => {
    scene.background = null;
    gl.setClearColor(0x000000, 0);
    gl.domElement.style.touchAction = 'pan-y';
    return () => {
      if (typeof document !== 'undefined') {
        document.body.style.cursor = '';
        document.documentElement.style.cursor = '';
        document.body.style.overflow = '';
        document.documentElement.style.overflow = '';
      }
      gl.domElement.style.cursor = '';
    };
  }, [gl, isDesktopStage, scene]);

  // Register frame invalidator so texture loads & Flip button wake the canvas immediately
  useEffect(() => {
    scrollState.onFrameInvalidate = invalidate;
    return () => {
      if (scrollState.onFrameInvalidate === invalidate) {
        scrollState.onFrameInvalidate = null;
      }
    };
  }, [invalidate]);

  // Initial camera setup & resize viewOffset
  useEffect(() => {
    const persp = camera as THREE.PerspectiveCamera;
    if (!persp.isPerspectiveCamera) return;

    const { width, height } = size;
    const isJump = scrollState.selectedJumpIndex !== null;
    const heroOffsetWeight =
      scrollState.heroProgress >= 0.35
        ? 0
        : 1 - smoothstep(0, 0.35, scrollState.heroProgress);
    const footerOffsetWeight =
      !isJump && scrollState.footerProgress > 0.001
        ? smoothstep(0, 0.4, scrollState.footerProgress)
        : 0;
    const forceClear = scrollState.activeU > 0 || isJump;
    const weight = forceClear ? 0 : Math.max(heroOffsetWeight, footerOffsetWeight);

    if (weight > 0.001) {
      const baseOffset = getBaseViewOffset(width, height);
      persp.setViewOffset(
        width,
        height,
        baseOffset.x * weight,
        baseOffset.y * weight,
        width,
        height,
      );
    } else {
      persp.clearViewOffset();
    }
    persp.updateProjectionMatrix();
    lastOffsetWeightRef.current = weight;
    lastSizeRef.current = { width, height };

    const modeChanged = lastIsDesktopRef.current !== isDesktopStage;
    lastIsDesktopRef.current = isDesktopStage;

    if (!initializedRef.current || modeChanged || (!isDesktopStage && scrollState.activeU === 0)) {
      const canonical = getCanonicalCameraPosition(width, height);
      persp.position.copy(canonical);
      persp.lookAt(...ORBIT_TARGET);
      if (controlsRef.current) {
        controlsRef.current.target.set(...ORBIT_TARGET);
        controlsRef.current.update();
      }
      initializedRef.current = true;
    }

    return () => {
      persp.clearViewOffset();
      persp.updateProjectionMatrix();
    };
  }, [camera, controlsRef, isDesktopStage, size]);

  // Unrestricted 360° drag spin + double-click flip across 0.32 <= u < 0.88
  // Touch swipes wait to distinguish horizontal spin vs vertical native scroll
  useEffect(() => {
    const dom = gl.domElement;

    const endDrag = () => {
      dragIntentRef.current = null;
      touchStartRef.current = null;
      if (!scrollState.isDraggingCard && !scrollState.isSpinningCard) return;
      scrollState.isDraggingCard = false;
      scrollState.isSpinningCard = false;
      dragPosRef.current = null;
      dom.style.cursor = isCardSpinRangeRef.current ? 'grab' : '';
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!isCardSpinRangeRef.current) return;
      if (e.pointerType === 'touch') {
        touchStartRef.current = { x: e.clientX, y: e.clientY };
        dragPosRef.current = { x: e.clientX, y: e.clientY };
        dragIntentRef.current = 'pending';
        return;
      }
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      scrollState.isDraggingCard = true;
      scrollState.isSpinningCard = true;
      dragPosRef.current = { x: e.clientX, y: e.clientY };
      dom.style.cursor = 'grabbing';
      try {
        dom.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      invalidate();
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        const intent = dragIntentRef.current;
        const start = touchStartRef.current;
        if (!intent || !start) return;

        if (intent === 'pending') {
          const dxTotal = e.clientX - start.x;
          const dyTotal = e.clientY - start.y;
          if (Math.hypot(dxTotal, dyTotal) <= 8) return;

          if (Math.abs(dxTotal) > Math.abs(dyTotal) * 1.25) {
            dragIntentRef.current = 'horizontal';
            scrollState.isDraggingCard = true;
            scrollState.isSpinningCard = true;
            dragPosRef.current = { x: e.clientX, y: e.clientY };
            invalidate();
          } else {
            dragIntentRef.current = 'vertical';
          }
          return;
        }

        if (intent === 'horizontal' && scrollState.isDraggingCard && dragPosRef.current) {
          const dx = e.clientX - dragPosRef.current.x;
          const dy = e.clientY - dragPosRef.current.y;
          dragPosRef.current = { x: e.clientX, y: e.clientY };
          scrollState.targetSpinY += dx * 0.01;
          scrollState.targetSpinX = THREE.MathUtils.clamp(
            scrollState.targetSpinX + dy * 0.003,
            -0.35,
            0.35,
          );
          invalidate();
        }
        return;
      }

      if (!scrollState.isDraggingCard || !dragPosRef.current) return;
      const dx = e.clientX - dragPosRef.current.x;
      const dy = e.clientY - dragPosRef.current.y;
      dragPosRef.current = { x: e.clientX, y: e.clientY };

      scrollState.targetSpinY += dx * 0.0085;
      scrollState.targetSpinX = THREE.MathUtils.clamp(
        scrollState.targetSpinX + dy * 0.006,
        -0.55,
        0.55,
      );
      invalidate();
    };

    const handlePointerUp = (e: PointerEvent) => {
      endDrag();
      try {
        if (dom.hasPointerCapture(e.pointerId)) {
          dom.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
    };

    const handleDoubleClick = () => {
      if (!isCardSpinRangeRef.current) return;
      toggleCardFlip();
    };

    dom.addEventListener('pointerdown', handlePointerDown);
    dom.addEventListener('dblclick', handleDoubleClick);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      dom.removeEventListener('pointerdown', handlePointerDown);
      dom.removeEventListener('dblclick', handleDoubleClick);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      endDrag();
    };
  }, [gl, invalidate]);

  // Default priority 0 so R3F auto-rendering stays enabled
  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const persp = camera as THREE.PerspectiveCamera;
    const controls = controlsRef.current;
    const dom = gl.domElement;
    const bridge = bridgeRef.current;
    const s = scratch.current;

    const emitInspectUi = (visible: boolean, isFlippedBack: boolean, slotLabel: string) => {
      const prev = lastUiRef.current;
      if (
        prev.visible === visible &&
        prev.isFlippedBack === isFlippedBack &&
        prev.slotLabel === slotLabel
      ) {
        return;
      }
      prev.visible = visible;
      prev.isFlippedBack = isFlippedBack;
      prev.slotLabel = slotLabel;
      scrollState.onInspectUiChange?.({ visible, isFlippedBack, slotLabel });
    };

    const isJump = scrollState.selectedJumpIndex !== null;
    const inFooter = !isJump && scrollState.footerProgress > 0.02;
    const { index: activeIdx, u } = resolveActiveUnifiedSlot();
    scrollState.activeSlotIndex = activeIdx;
    scrollState.activeU = u;
    bridge.ownedIndex = activeIdx;

    if (scrollState.jumpSnapFrames > 0) {
      scrollState.jumpSnapFrames -= 1;
    }

    // Snap camera cleanly back to exact canonical hero pose once on footer entry
    if (inFooter && !wasInFooterRef.current && persp.isPerspectiveCamera) {
      const canonical = getCanonicalCameraPosition(size.width, size.height);
      persp.position.copy(canonical);
      persp.lookAt(...ORBIT_TARGET);
      if (controls) {
        controls.target.set(...ORBIT_TARGET);
        controls.update();
      }
    }
    wasInFooterRef.current = inFooter;

    // 1. Lock OrbitControls cleanly during ANY transition (prevents damping drift mid-zoom!)
    if (controls) {
      const shouldLock = u > 0.01 || isJump;
      if (shouldLock) {
        if (!wasControlsDisabledRef.current) {
          controls.enabled = false;
          wasControlsDisabledRef.current = true;
        }
      } else if (wasControlsDisabledRef.current) {
        controls.update();
        controls.enabled = true;
        wasControlsDisabledRef.current = false;
      }
    }

    // 2. Clear hero viewOffset early (0 -> 0.35), smoothly re-apply on footer entry (0 -> 0.4),
    //    and unconditionally clear once activeU > 0 or jumping
    const heroOffsetWeight =
      scrollState.heroProgress >= 0.35
        ? 0
        : 1 - smoothstep(0, 0.35, scrollState.heroProgress);
    const footerOffsetWeight =
      !isJump && scrollState.footerProgress > 0.001
        ? smoothstep(0, 0.4, scrollState.footerProgress)
        : 0;
    const forceClearOffset = u > 0 || isJump;
    const offsetWeight = forceClearOffset
      ? 0
      : Math.max(heroOffsetWeight, footerOffsetWeight);
    const sizeChanged =
      lastSizeRef.current.width !== size.width ||
      lastSizeRef.current.height !== size.height;

    if (
      persp.isPerspectiveCamera &&
      (Math.abs(offsetWeight - lastOffsetWeightRef.current) > 0.0005 || sizeChanged)
    ) {
      if (offsetWeight > 0.001) {
        const baseOffset = getBaseViewOffset(size.width, size.height);
        persp.setViewOffset(
          size.width,
          size.height,
          baseOffset.x * offsetWeight,
          baseOffset.y * offsetWeight,
          size.width,
          size.height,
        );
      } else {
        persp.clearViewOffset();
      }
      persp.updateProjectionMatrix();
      lastOffsetWeightRef.current = offsetWeight;
      lastSizeRef.current = { width: size.width, height: size.height };
    }

    // Always update camera world matrix before computing vectors or projecting corners
    persp.updateMatrixWorld(true);

    // 3. Expanded inspectable & flippable window: 0.32 <= u < inspectMaxU (while not jumping or in footer)
    const isPortraitViewport = size.width < 1024 || size.width < size.height;
    const settleU = isPortraitViewport ? 0.88 : 0.9;
    const inspectMaxU = isPortraitViewport ? 0.86 : 0.88;
    const inCardSpinRange =
      !isJump &&
      scrollState.footerProgress <= 0.05 &&
      activeIdx >= 0 &&
      u >= 0.32 &&
      u < inspectMaxU;
    scrollState.inspectableSlotIndex = inCardSpinRange ? activeIdx : -1;

    // Release StageCanvas pointer events when a section is settled full-screen so taps hit UI cleanly
    const wrapElStage = stageWrapRef?.current;
    if (wrapElStage) {
      let anySettled = false;
      for (let i = 0; i < bridge.cartridges.length; i += 1) {
        if (getSlotUnifiedU(i) >= settleU) {
          anySettled = true;
          break;
        }
      }
      const allowCanvasPointer =
        isJump ||
        inFooter ||
        inCardSpinRange ||
        (scrollState.heroProgress < 0.35 && !anySettled);
      wrapElStage.style.pointerEvents = allowCanvasPointer ? 'auto' : 'none';
    }

    if (inCardSpinRange) {
      scrollState.lastSettlingSlotIndex = activeIdx;
      scrollState.settleFlipDeadline = 0;
    }

    if (inFooter) {
      scrollState.cardSpinX = 0;
      scrollState.cardSpinY = 0;
      scrollState.targetSpinX = 0;
      scrollState.targetSpinY = 0;
      scrollState.isDraggingCard = false;
      scrollState.isSpinningCard = false;
      scrollState.lastSettlingSlotIndex = -1;
      scrollState.settleFlipDeadline = 0;
    }

    if (isCardSpinRangeRef.current !== inCardSpinRange) {
      isCardSpinRangeRef.current = inCardSpinRange;
      if (!inCardSpinRange) {
        scrollState.isDraggingCard = false;
        scrollState.isSpinningCard = false;
        dragPosRef.current = null;
        if (dom.style.cursor === 'grab' || dom.style.cursor === 'grabbing') {
          dom.style.cursor = '';
        }
      } else {
        dom.style.cursor = 'grab';
      }
    }

    // Smooth shortest-angle auto-return once exiting inspectable bounds
    if (isJump || activeIdx < 0 || u >= settleU || u < 0.28) {
      scrollState.isDraggingCard = false;
      scrollState.isSpinningCard = false;
      dragPosRef.current = null;
      dragIntentRef.current = null;
      touchStartRef.current = null;
      const curNormY = normalizeAngle(scrollState.cardSpinY);
      scrollState.targetSpinY = scrollState.cardSpinY - curNormY;
      scrollState.targetSpinX = 0;
    }

    // Smooth damping every frame (faster return if scrolling rapidly into full-screen)
    const dampLambda = u >= settleU ? 16 : 10;
    scrollState.cardSpinX = THREE.MathUtils.damp(
      scrollState.cardSpinX,
      scrollState.targetSpinX,
      dampLambda,
      dt,
    );
    scrollState.cardSpinY = THREE.MathUtils.damp(
      scrollState.cardSpinY,
      scrollState.targetSpinY,
      dampLambda,
      dt,
    );
    if (Math.abs(scrollState.cardSpinX - scrollState.targetSpinX) < 0.0008) {
      scrollState.cardSpinX = scrollState.targetSpinX;
    }
    if (Math.abs(scrollState.cardSpinY - scrollState.targetSpinY) < 0.0008) {
      scrollState.cardSpinY = scrollState.targetSpinY;
    }

    const normY = normalizeAngle(scrollState.cardSpinY);
    const isShowingFront =
      Math.abs(normY) < 0.015 && Math.abs(scrollState.cardSpinX) < 0.015;
    const isFlippedBack = Math.abs(normY) > Math.PI / 2;
    const spinAmount = clamp01(
      Math.max(Math.abs(normY), Math.abs(scrollState.cardSpinX)) / 0.45,
    );

    const deckRoot = bridge.deckRoot;
    const slotCount = bridge.cartridges.length;
    emitInspectUi(
      inCardSpinRange,
      isFlippedBack,
      getSlotLabelForIndex(activeIdx, slotCount),
    );

    if (!deckRoot || !persp.isPerspectiveCamera) {
      return;
    }

    if (inFooter) {
      const footerEase = smoothstep(0, 0.85, scrollState.footerProgress);
      deckRoot.position.y = THREE.MathUtils.lerp(-1.12, -0.78, footerEase);
      deckRoot.scale.setScalar(THREE.MathUtils.lerp(0.92, 1.0, footerEase));
    } else if (deckRoot.position.y !== -0.78 || deckRoot.scale.x !== 1) {
      deckRoot.position.y = -0.78;
      deckRoot.scale.setScalar(1);
    }

    deckRoot.updateMatrixWorld(true);
    deckRoot.getWorldQuaternion(s.parentWorldQuat);
    s.parentWorldQuatInv.copy(s.parentWorldQuat).invert();

    // Fast-scroll safety: enforce DOM state & seat all non-active cartridges immediately
    for (let i = 0; i < slotCount; i += 1) {
      if (i === activeIdx) continue;

      const group = bridge.cartridges[i];
      const basePosArr = bridge.slotBasePositions[i];
      if (
        group &&
        basePosArr &&
        (Math.abs(group.scale.x - 1) > 0.005 ||
          Math.abs(group.scale.y - 1) > 0.005 ||
          Math.abs(group.scale.z - 1) > 0.005 ||
          Math.abs(group.quaternion.y) > 0.01 ||
          Math.abs(group.quaternion.x) > 0.12 ||
          group.position.y > basePosArr[1] + 1.25)
      ) {
        group.position.set(basePosArr[0], basePosArr[1], basePosArr[2]);
        group.quaternion.copy(IDENTITY_QUAT);
        group.scale.setScalar(1);
        group.updateMatrixWorld(true);
      }

      const handle = scrollState.slotDomHandles[i];
      if (!handle) continue;
      if (isJump) {
        applySlotDomHidden(handle);
      } else {
        const slotU = getSlotUnifiedU(i);
        if (slotU >= settleU) {
          applySlotDomSettled(handle);
        } else {
          applySlotDomHidden(handle);
        }
      }
    }

    if (activeIdx < 0) {
      scrollState.lastSettlingSlotIndex = -1;
      scrollState.settleFlipDeadline = 0;
      return;
    }

    const activeGroup = bridge.cartridges[activeIdx];
    const basePosArr = bridge.slotBasePositions[activeIdx];
    const domHandle = scrollState.slotDomHandles[activeIdx];
    if (!activeGroup || !activeGroup.parent || !basePosArr) {
      return;
    }

    // At u >= settleU: finish returning any flipped card (max 250ms fallback so scrolling never stalls)
    if (u >= settleU && !isJump) {
      if (!isShowingFront) {
        const now = performance.now();
        if (scrollState.settleFlipDeadline === 0) {
          scrollState.settleFlipDeadline = now + 250;
        }
        if (now >= scrollState.settleFlipDeadline) {
          scrollState.cardSpinX = 0;
          scrollState.cardSpinY = 0;
          scrollState.targetSpinX = 0;
          scrollState.targetSpinY = 0;
          scrollState.settleFlipDeadline = 0;
          scrollState.lastSettlingSlotIndex = -1;
          bridge.ownedIndex = -1;
          applySlotDomSettled(domHandle);
          return;
        }
        // Keep returning smoothly while hiding DOM overlay until front-facing
        applySlotDomHidden(domHandle);
      } else {
        scrollState.cardSpinX = 0;
        scrollState.cardSpinY = 0;
        scrollState.targetSpinX = 0;
        scrollState.targetSpinY = 0;
        scrollState.settleFlipDeadline = 0;
        scrollState.lastSettlingSlotIndex = -1;
        applySlotDomSettled(domHandle);
        return;
      }
    }

    // Complete ScrollTrigger-isolated 1200ms jump cleanly at t >= 0.92
    if (isJump && u >= 0.92) {
      applySlotDomSettled(domHandle);
      bridge.ownedIndex = -1;
      scrollState.selectedJumpIndex = null;
      scrollState.activeSlotIndex = -1;
      scrollState.activeU = 1;
      scrollState.lastSettlingSlotIndex = -1;
      scrollState.settleFlipDeadline = 0;
      if (scrollState.onJumpComplete) {
        scrollState.onJumpComplete();
      }
      return;
    }

    // Measure exact rendered canvas rect (excludes Windows vertical scrollbar!)
    const canvasRect = dom.getBoundingClientRect();
    const vw = canvasRect.width || document.documentElement.clientWidth || size.width;
    const vh = canvasRect.height || window.innerHeight || size.height;
    const exactAspect = vw / Math.max(vh, 1);
    if (Math.abs(persp.aspect - exactAspect) > 0.0005) {
      persp.aspect = exactAspect;
      persp.updateProjectionMatrix();
    }

    const navH = getNavbarHeight();
    const availH = Math.max(200, vh - navH);
    const isPortraitStretch = vw < 1024 || vw < vh;

    // Frustum dimensions at INSPECT_DISTANCE (2.8, safely above near = 0.1)
    const vFovRad = THREE.MathUtils.degToRad(persp.fov);
    const frustumH = 2 * Math.tan(vFovRad / 2) * INSPECT_DISTANCE;
    const frustumW = frustumH * (vw / Math.max(1, vh));

    persp.getWorldDirection(s.camForward);
    s.camBack.copy(s.camForward).negate();
    s.camUp.set(0, 1, 0).applyQuaternion(persp.quaternion).normalize();

    // World start pose of this deck slot
    s.baseLocalPos.set(basePosArr[0], basePosArr[1], basePosArr[2]);
    s.deckWorldPos.copy(s.baseLocalPos).applyMatrix4(deckRoot.matrixWorld);
    s.deckSlotWorldQuat.copy(s.parentWorldQuat);

    // Inspect midpoint (dead-center of visible area below navbar)
    const inspectDownOffset = (navH / 2 / vh) * frustumH;
    s.inspectCenterWorld
      .copy(persp.position)
      .addScaledVector(s.camForward, INSPECT_DISTANCE)
      .addScaledVector(s.camUp, -inspectDownOffset);

    const availFrustumH = frustumH * (availH / vh);
    const inspectScale = isPortraitStretch
      ? Math.min(
          (frustumW * 0.9) / CARTRIDGE_TOTAL_WIDTH,
          (frustumH * 0.52) / CARTRIDGE_TOTAL_HEIGHT,
        )
      : Math.min(
          (frustumW * 0.62) / CARTRIDGE_TOTAL_WIDTH,
          (availFrustumH * 0.56) / CARTRIDGE_TOTAL_HEIGHT,
        );

    // Full-viewport expanded target
    s.expandCenterWorld
      .copy(persp.position)
      .addScaledVector(s.camForward, INSPECT_DISTANCE);

    const expandScale =
      Math.max(frustumW / FRONT_SCREEN_WIDTH, frustumH / FRONT_SCREEN_HEIGHT) *
      EXPAND_OVERSCAN;
    const targetSX = (frustumW * EXPAND_OVERSCAN) / FRONT_SCREEN_WIDTH;
    const targetSY = (frustumH * EXPAND_OVERSCAN) / FRONT_SCREEN_HEIGHT;

    // Rotation & Continuous Position/Scale/Pivot
    let scaleX = 1;
    let scaleY = 1;
    let scaleZ = 1;
    let pivotY = 0;
    let pivotZ = 0;
    let allowOverlay = false;
    let domOpacity = 0;

    if (isJump) {
      if (u <= 0.16) {
        const cueT = u / 0.16;
        s.targetCenterWorld.copy(s.deckWorldPos);
        s.targetCenterWorld.y += Math.sin(cueT * Math.PI) * 0.28;
        s.targetWorldQuat.copy(s.deckSlotWorldQuat);
        scaleX = 1;
        scaleY = 1;
        scaleZ = 1;
        pivotY = 0;
        pivotZ = 0;
        allowOverlay = false;
      } else if (u <= 0.5) {
        const lt = smoothstep(0.16, 0.5, u);
        s.targetCenterWorld.lerpVectors(s.deckWorldPos, s.inspectCenterWorld, lt);
        s.targetCenterWorld.y += Math.sin(lt * Math.PI) * 0.95;
        s.targetWorldQuat.slerpQuaternions(
          s.deckSlotWorldQuat,
          persp.quaternion,
          smoothstep(0.18, 0.44, u),
        );
        const uniform = THREE.MathUtils.lerp(1, inspectScale, lt);
        scaleX = uniform;
        scaleY = uniform;
        scaleZ = uniform;
        pivotY = THREE.MathUtils.lerp(0, CARTRIDGE_CENTER_Y, lt);
        pivotZ = 0;
        allowOverlay = false;
      } else {
        const ex = clamp01((u - 0.5) / 0.42);
        s.targetCenterWorld.lerpVectors(s.inspectCenterWorld, s.expandCenterWorld, ex);
        if (isPortraitStretch) {
          const stretchT = smoothstep(0.52, 0.88, u);
          scaleX = THREE.MathUtils.lerp(inspectScale, targetSX, stretchT);
          scaleY = THREE.MathUtils.lerp(inspectScale, targetSY, stretchT);
          scaleZ = inspectScale;
          pivotY = THREE.MathUtils.lerp(CARTRIDGE_CENTER_Y, FRONT_SCREEN_CENTER_Y, stretchT);
          pivotZ = FRONT_SCREEN_Z * stretchT;
          allowOverlay = u >= 0.72 && u < 0.92;
          domOpacity = smoothstep(0.72, 0.84, u);
        } else {
          const uniform = THREE.MathUtils.lerp(inspectScale, expandScale, ex);
          scaleX = uniform;
          scaleY = uniform;
          scaleZ = uniform;
          pivotY = THREE.MathUtils.lerp(CARTRIDGE_CENTER_Y, FRONT_SCREEN_CENTER_Y, ex);
          pivotZ = FRONT_SCREEN_Z * ex;
          allowOverlay = u >= 0.78 && u < 0.92;
          domOpacity = clamp01((u - 0.78) / 0.12);
        }
        s.targetWorldQuat.copy(persp.quaternion);
      }
    } else {
      if (u < 0.4) {
        const rotT = smoothstep(0.04, 0.4, u);
        s.targetWorldQuatNoSpin.slerpQuaternions(s.deckSlotWorldQuat, persp.quaternion, rotT);
      } else {
        s.targetWorldQuatNoSpin.copy(persp.quaternion);
      }

      if (spinAmount > 0 || scrollState.isDraggingCard || !isShowingFront) {
        s.spinEuler.set(scrollState.cardSpinX, scrollState.cardSpinY, 0, 'YXZ');
        s.spinQuat.setFromEuler(s.spinEuler);
        s.targetWorldQuat.copy(s.targetWorldQuatNoSpin).multiply(s.spinQuat);
      } else {
        s.targetWorldQuat.copy(s.targetWorldQuatNoSpin);
      }

      if (isPortraitStretch) {
        if (u <= 0.48) {
          const a = clamp01(u / 0.48);
          s.targetCenterWorld.lerpVectors(s.deckWorldPos, s.inspectCenterWorld, a);
          s.targetCenterWorld.y += Math.sin(a * Math.PI) * CLEARANCE_ARC_HEIGHT;
          const uniform = THREE.MathUtils.lerp(1, inspectScale, a);
          scaleX = uniform;
          scaleY = uniform;
          scaleZ = uniform;
          pivotY = THREE.MathUtils.lerp(0, CARTRIDGE_CENTER_Y, a);
          pivotZ = 0;
        } else if (u < 0.88) {
          const stretchT = smoothstep(0.52, 0.88, u);
          s.targetCenterWorld.lerpVectors(s.inspectCenterWorld, s.expandCenterWorld, stretchT);
          scaleX = THREE.MathUtils.lerp(inspectScale, targetSX, stretchT);
          scaleY = THREE.MathUtils.lerp(inspectScale, targetSY, stretchT);
          scaleZ = inspectScale;
          pivotY = THREE.MathUtils.lerp(CARTRIDGE_CENTER_Y, FRONT_SCREEN_CENTER_Y, stretchT);
          pivotZ = FRONT_SCREEN_Z * stretchT;
        } else {
          s.targetCenterWorld.copy(s.expandCenterWorld);
          scaleX = targetSX;
          scaleY = targetSY;
          scaleZ = inspectScale;
          pivotY = FRONT_SCREEN_CENTER_Y;
          pivotZ = FRONT_SCREEN_Z;
        }
      } else if (u <= 0.48) {
        const a = clamp01(u / 0.48);
        s.targetCenterWorld.lerpVectors(s.deckWorldPos, s.inspectCenterWorld, a);
        s.targetCenterWorld.y += Math.sin(a * Math.PI) * CLEARANCE_ARC_HEIGHT;
        const uniform = THREE.MathUtils.lerp(1, inspectScale, a);
        scaleX = uniform;
        scaleY = uniform;
        scaleZ = uniform;
        pivotY = THREE.MathUtils.lerp(0, CARTRIDGE_CENTER_Y, a);
        pivotZ = 0;
      } else if (u < 0.9) {
        const b = clamp01((u - 0.48) / 0.42);
        s.targetCenterWorld.lerpVectors(s.inspectCenterWorld, s.expandCenterWorld, b);
        const uniform = THREE.MathUtils.lerp(inspectScale, expandScale, b);
        scaleX = uniform;
        scaleY = uniform;
        scaleZ = uniform;
        pivotY = THREE.MathUtils.lerp(CARTRIDGE_CENTER_Y, FRONT_SCREEN_CENTER_Y, b);
        pivotZ = FRONT_SCREEN_Z * b;
      } else {
        s.targetCenterWorld.copy(s.expandCenterWorld);
        scaleX = expandScale;
        scaleY = expandScale;
        scaleZ = expandScale;
        pivotY = FRONT_SCREEN_CENTER_Y;
        pivotZ = FRONT_SCREEN_Z;
      }

      // Auto-frame while spun/flipped so the entire back spec sticker stays undistorted & readable
      if (spinAmount > 0) {
        const basePivotY = pivotY;
        const basePivotZ = pivotZ;
        s.baseCenterWorld.copy(s.targetCenterWorld);
        scaleX = THREE.MathUtils.lerp(scaleX, Math.min(scaleX, inspectScale), spinAmount);
        scaleY = THREE.MathUtils.lerp(scaleY, Math.min(scaleY, inspectScale), spinAmount);
        scaleZ = THREE.MathUtils.lerp(scaleZ, Math.min(scaleZ, inspectScale), spinAmount);
        s.targetCenterWorld.lerpVectors(s.baseCenterWorld, s.inspectCenterWorld, spinAmount);
        pivotY = THREE.MathUtils.lerp(basePivotY, CARTRIDGE_CENTER_Y, spinAmount);
        pivotZ = THREE.MathUtils.lerp(basePivotZ, 0, spinAmount);
      }

      const slotP = scrollState.slotProgresses[activeIdx] ?? 0;
      if (isPortraitStretch) {
        allowOverlay = slotP > 0 && u >= 0.72 && u < 0.88;
        domOpacity = smoothstep(0.72, 0.84, u);
      } else {
        allowOverlay = slotP > 0 && u >= 0.78 && u < 0.9;
        domOpacity = clamp01((u - 0.78) / 0.1);
      }
    }

    // Pivot-accurate world position (supports per-axis scale for portrait screen stretch)
    s.pivotLocal.set(0, pivotY * scaleY, pivotZ * scaleZ);
    s.pivotOffsetWorld.copy(s.pivotLocal).applyQuaternion(s.targetWorldQuat);
    s.targetWorldPos.copy(s.targetCenterWorld).sub(s.pivotOffsetWorld);

    // Convert world -> parent local space cleanly
    const parent = activeGroup.parent;
    parent.updateMatrixWorld(true);
    parent.worldToLocal(s.localPos.copy(s.targetWorldPos));
    parent.getWorldQuaternion(s.parentWorldQuat).invert();
    s.localQuat.copy(s.parentWorldQuat).multiply(s.targetWorldQuat);

    activeGroup.position.copy(s.localPos);
    activeGroup.quaternion.copy(s.localQuat);
    activeGroup.scale.set(scaleX, scaleY, scaleZ);
    activeGroup.updateMatrixWorld(true);

    // 4. Hard Dead-Flat, Pinned & Front-Facing Guard before showing 2D DOM overlay!
    activeGroup.getWorldQuaternion(s.cartridgeWorldQuat);
    s.frontNormalWorld
      .copy(LOCAL_FRONT_NORMAL)
      .applyQuaternion(s.cartridgeWorldQuat)
      .normalize();
    const isDeadFlat = s.frontNormalWorld.dot(s.camBack) > 0.999;

    const canShowOverlay = allowOverlay && isDeadFlat && isShowingFront;

    if (!canShowOverlay) {
      applySlotDomHidden(domHandle);
      return;
    }

    // Shared wrapEl-local projection using canvasRect (zero scrollbar left-shift!)
    if (domHandle) {
      applyProjectedOverlay(
        domHandle,
        activeGroup,
        persp,
        canvasRect,
        s.cornerVec,
        domOpacity,
        isPortraitStretch,
      );
    }
  });

  return null;
}
