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
  resolveActiveUnifiedSlot,
  scrollState,
  shortestAngleDelta,
  smoothstep,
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
  const distScale = width < 520 ? 1.32 : 1.15;
  return new THREE.Vector3(6.6 * distScale, 5.8 * distScale, 7.8 * distScale);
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
  return {
    x: 0,
    y: -height * 0.19,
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
  const domScale = Math.min(1, rectW / vw, rectH / vh);

  wrapEl.style.pointerEvents = 'none';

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
  scaleEl.style.transformOrigin = '50% 50%';
  scaleEl.style.transform = `translate3d(${(cx - vw / 2).toFixed(3)}px, ${(cy - vh / 2).toFixed(3)}px, 0) scale(${domScale.toFixed(5)})`;
}

export function SceneController({
  bridgeRef,
  controlsRef,
}: SceneControllerProps) {
  const { camera, gl, size } = useThree();
  const initializedRef = useRef(false);
  const lastOffsetWeightRef = useRef(-1);
  const lastSizeRef = useRef({ width: 0, height: 0 });
  const wasControlsDisabledRef = useRef(false);
  const isCardSpinRangeRef = useRef(false);
  const dragPosRef = useRef<{ x: number; y: number } | null>(null);

  const scratch = useRef({
    camForward: new THREE.Vector3(),
    camBack: new THREE.Vector3(),
    camUp: new THREE.Vector3(),
    baseLocalPos: new THREE.Vector3(),
    deckWorldPos: new THREE.Vector3(),
    deckSlotWorldQuat: new THREE.Quaternion(),
    inspectCenterWorld: new THREE.Vector3(),
    expandCenterWorld: new THREE.Vector3(),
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

  // Initial camera setup & resize viewOffset
  useEffect(() => {
    const persp = camera as THREE.PerspectiveCamera;
    if (!persp.isPerspectiveCamera) return;

    const { width, height } = size;
    const forceClear =
      scrollState.heroProgress >= 0.35 ||
      scrollState.activeU > 0 ||
      scrollState.selectedJumpIndex !== null;
    const weight = forceClear ? 0 : 1 - smoothstep(0, 0.35, scrollState.heroProgress);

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

    if (!initializedRef.current) {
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
  }, [camera, controlsRef, size]);

  // Card 360° drag spin strictly when 0.38 <= u <= 0.48 (cleared immediately on wheel/exit)
  useEffect(() => {
    const dom = gl.domElement;

    const forceEndSpin = () => {
      if (scrollState.isSpinningCard || scrollState.cardSpinX !== 0 || scrollState.cardSpinY !== 0) {
        scrollState.isSpinningCard = false;
        scrollState.cardSpinX = 0;
        scrollState.cardSpinY = 0;
      }
      dragPosRef.current = null;
      if (dom.style.cursor === 'grab' || dom.style.cursor === 'grabbing') {
        dom.style.cursor = '';
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!isCardSpinRangeRef.current) return;
      scrollState.isSpinningCard = true;
      dragPosRef.current = { x: e.clientX, y: e.clientY };
      dom.style.cursor = 'grabbing';
      try {
        dom.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!scrollState.isSpinningCard || !dragPosRef.current) return;
      const dx = e.clientX - dragPosRef.current.x;
      const dy = e.clientY - dragPosRef.current.y;
      dragPosRef.current = { x: e.clientX, y: e.clientY };

      scrollState.cardSpinY += dx * 0.012;
      scrollState.cardSpinX = THREE.MathUtils.clamp(
        scrollState.cardSpinX + dy * 0.009,
        -1.05,
        1.05,
      );
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!scrollState.isSpinningCard) return;
      scrollState.isSpinningCard = false;
      dragPosRef.current = null;
      dom.style.cursor = isCardSpinRangeRef.current ? 'grab' : '';
      try {
        if (dom.hasPointerCapture(e.pointerId)) {
          dom.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
    };

    dom.addEventListener('pointerdown', handlePointerDown);
    dom.addEventListener('pointermove', handlePointerMove);
    dom.addEventListener('pointerup', handlePointerUp);
    dom.addEventListener('pointercancel', handlePointerUp);
    window.addEventListener('wheel', forceEndSpin, { passive: true });

    return () => {
      dom.removeEventListener('pointerdown', handlePointerDown);
      dom.removeEventListener('pointermove', handlePointerMove);
      dom.removeEventListener('pointerup', handlePointerUp);
      dom.removeEventListener('pointercancel', handlePointerUp);
      window.removeEventListener('wheel', forceEndSpin);
      forceEndSpin();
    };
  }, [gl]);

  // Default priority 0 so R3F auto-rendering stays enabled
  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const persp = camera as THREE.PerspectiveCamera;
    const controls = controlsRef.current;
    const dom = gl.domElement;
    const bridge = bridgeRef.current;
    const s = scratch.current;

    const isJump = scrollState.selectedJumpIndex !== null;
    const { index: activeIdx, u } = resolveActiveUnifiedSlot();
    scrollState.activeSlotIndex = activeIdx;
    scrollState.activeU = u;
    bridge.ownedIndex = activeIdx;

    if (scrollState.jumpSnapFrames > 0) {
      scrollState.jumpSnapFrames -= 1;
    }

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

    // 2. Clear hero viewOffset early (0 -> 0.35), unconditionally cleared once activeU > 0 or jumping
    const forceClearOffset =
      scrollState.heroProgress >= 0.35 || u > 0 || isJump;
    const offsetWeight = forceClearOffset
      ? 0
      : 1 - smoothstep(0, 0.35, scrollState.heroProgress);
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

    // 3. Optional 360° card spin strictly inside 0.38 <= u <= 0.48 (and not jumping)
    const inCardSpinRange = !isJump && activeIdx >= 0 && u >= 0.38 && u <= 0.48;
    if (isCardSpinRangeRef.current !== inCardSpinRange) {
      isCardSpinRangeRef.current = inCardSpinRange;
      if (!inCardSpinRange) {
        scrollState.isSpinningCard = false;
        scrollState.cardSpinX = 0;
        scrollState.cardSpinY = 0;
        dragPosRef.current = null;
        if (dom.style.cursor === 'grab' || dom.style.cursor === 'grabbing') {
          dom.style.cursor = '';
        }
      } else {
        dom.style.cursor = 'grab';
      }
    }

    if (!inCardSpinRange) {
      scrollState.cardSpinX = 0;
      scrollState.cardSpinY = 0;
    } else if (!scrollState.isSpinningCard) {
      // Gently hold dragged angle while parked in 0.38..0.48
      const wrappedY = shortestAngleDelta(scrollState.cardSpinY);
      if (Math.abs(wrappedY - scrollState.cardSpinY) > 0.0001) {
        scrollState.cardSpinY = wrappedY;
      }
      void dt;
    }

    const deckRoot = bridge.deckRoot;
    if (!deckRoot || !persp.isPerspectiveCamera) {
      return;
    }

    deckRoot.updateMatrixWorld(true);
    deckRoot.getWorldQuaternion(s.parentWorldQuat);
    s.parentWorldQuatInv.copy(s.parentWorldQuat).invert();

    // Fast-scroll safety: enforce DOM state & seat all non-active cartridges immediately
    const slotCount = bridge.cartridges.length;
    for (let i = 0; i < slotCount; i += 1) {
      if (i === activeIdx) continue;

      const group = bridge.cartridges[i];
      const basePosArr = bridge.slotBasePositions[i];
      if (
        group &&
        basePosArr &&
        (group.scale.x > 1.005 ||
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
        if (slotU >= 0.9) {
          applySlotDomSettled(handle);
        } else {
          applySlotDomHidden(handle);
        }
      }
    }

    if (activeIdx < 0) {
      return;
    }

    const activeGroup = bridge.cartridges[activeIdx];
    const basePosArr = bridge.slotBasePositions[activeIdx];
    const domHandle = scrollState.slotDomHandles[activeIdx];
    if (!activeGroup || !activeGroup.parent || !basePosArr) {
      return;
    }

    if (u >= 0.9 && !isJump) {
      applySlotDomSettled(domHandle);
      return;
    }

    // Complete ScrollTrigger-isolated 1200ms jump cleanly at t >= 0.92
    if (isJump && u >= 0.92) {
      applySlotDomSettled(domHandle);
      bridge.ownedIndex = -1;
      scrollState.selectedJumpIndex = null;
      scrollState.activeSlotIndex = -1;
      scrollState.activeU = 1;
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

    // Frustum dimensions at INSPECT_DISTANCE (2.8, safely above near = 0.1)
    const frustumH =
      2 * INSPECT_DISTANCE * Math.tan(THREE.MathUtils.degToRad(persp.fov / 2));
    const frustumW = frustumH * persp.aspect;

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
    const inspectScale = Math.min(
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

    // Rotation & Continuous Position/Scale/Pivot
    let scaleVal = 1;
    let pivotY = 0;
    let pivotZ = 0;
    let allowOverlay = false;
    let domOpacity = 0;

    if (isJump) {
      // ScrollTrigger-isolated 1200ms jump: ignore approachProgresses & slotProgresses completely!
      if (u <= 0.16) {
        // 0.00 -> 0.16: Slot Origin Cue (+0.28 nudge so user spots exact slot)
        const cueT = u / 0.16;
        s.targetCenterWorld.copy(s.deckWorldPos);
        s.targetCenterWorld.y += Math.sin(cueT * Math.PI) * 0.28;
        s.targetWorldQuat.copy(s.deckSlotWorldQuat);
        scaleVal = 1;
        pivotY = 0;
        pivotZ = 0;
        allowOverlay = false;
      } else if (u <= 0.5) {
        // 0.16 -> 0.50: Lift (+Y clearance arc) to centered Phase 6F inspect pose, flat by t = 0.44
        const lt = smoothstep(0.16, 0.5, u);
        s.targetCenterWorld.lerpVectors(s.deckWorldPos, s.inspectCenterWorld, lt);
        s.targetCenterWorld.y += Math.sin(lt * Math.PI) * 0.95;
        s.targetWorldQuat.slerpQuaternions(
          s.deckSlotWorldQuat,
          persp.quaternion,
          smoothstep(0.18, 0.44, u),
        );
        scaleVal = THREE.MathUtils.lerp(1, inspectScale, lt);
        pivotY = THREE.MathUtils.lerp(0, CARTRIDGE_CENTER_Y, lt);
        pivotZ = 0;
        allowOverlay = false;
      } else {
        // 0.50 -> 0.92: Expand with pixel-locked DOM projection (fade 0.52 -> 0.58)
        const ex = clamp01((u - 0.5) / 0.42);
        s.targetCenterWorld.lerpVectors(s.inspectCenterWorld, s.expandCenterWorld, ex);
        scaleVal = THREE.MathUtils.lerp(inspectScale, expandScale, ex);
        pivotY = THREE.MathUtils.lerp(CARTRIDGE_CENTER_Y, FRONT_SCREEN_CENTER_Y, ex);
        pivotZ = FRONT_SCREEN_Z * ex;
        s.targetWorldQuat.copy(persp.quaternion);
        allowOverlay = u >= 0.52 && u < 0.92;
        domOpacity = clamp01((u - 0.52) / 0.06);
      }
    } else {
      // Standard continuous scroll curve (unchanged from Phase 6E/6F)
      if (u < 0.4) {
        const rotT = smoothstep(0.04, 0.4, u);
        s.targetWorldQuatNoSpin.slerpQuaternions(s.deckSlotWorldQuat, persp.quaternion, rotT);
      } else {
        s.targetWorldQuatNoSpin.copy(persp.quaternion);
      }

      if (inCardSpinRange) {
        s.spinEuler.set(scrollState.cardSpinX, scrollState.cardSpinY, 0, 'YXZ');
        s.spinQuat.setFromEuler(s.spinEuler);
        s.targetWorldQuat.copy(s.targetWorldQuatNoSpin).multiply(s.spinQuat);
      } else {
        s.targetWorldQuat.copy(s.targetWorldQuatNoSpin);
      }

      if (u <= 0.48) {
        const a = clamp01(u / 0.48);
        s.targetCenterWorld.lerpVectors(s.deckWorldPos, s.inspectCenterWorld, a);
        s.targetCenterWorld.y += Math.sin(a * Math.PI) * CLEARANCE_ARC_HEIGHT;
        scaleVal = THREE.MathUtils.lerp(1, inspectScale, a);
        pivotY = THREE.MathUtils.lerp(0, CARTRIDGE_CENTER_Y, a);
        pivotZ = 0;
      } else {
        const b = clamp01((u - 0.48) / 0.42);
        s.targetCenterWorld.lerpVectors(s.inspectCenterWorld, s.expandCenterWorld, b);
        scaleVal = THREE.MathUtils.lerp(inspectScale, expandScale, b);
        pivotY = THREE.MathUtils.lerp(CARTRIDGE_CENTER_Y, FRONT_SCREEN_CENTER_Y, b);
        pivotZ = FRONT_SCREEN_Z * b;
      }
      const slotP = scrollState.slotProgresses[activeIdx] ?? 0;
      allowOverlay = slotP > 0 && u >= 0.5 && u < 0.9;
      domOpacity = clamp01((u - 0.5) / 0.06);
    }

    // Pivot-accurate world position
    s.pivotLocal.set(0, pivotY, pivotZ);
    s.pivotOffsetWorld
      .copy(s.pivotLocal)
      .multiplyScalar(scaleVal)
      .applyQuaternion(s.targetWorldQuat);
    s.targetWorldPos.copy(s.targetCenterWorld).sub(s.pivotOffsetWorld);

    // Convert world -> parent local space cleanly
    const parent = activeGroup.parent;
    parent.updateMatrixWorld(true);
    parent.worldToLocal(s.localPos.copy(s.targetWorldPos));
    parent.getWorldQuaternion(s.parentWorldQuat).invert();
    s.localQuat.copy(s.parentWorldQuat).multiply(s.targetWorldQuat);

    activeGroup.position.copy(s.localPos);
    activeGroup.quaternion.copy(s.localQuat);
    activeGroup.scale.setScalar(scaleVal);
    activeGroup.updateMatrixWorld(true);

    // 4. Hard Dead-Flat & Pinned Guard before showing 2D DOM overlay!
    activeGroup.getWorldQuaternion(s.cartridgeWorldQuat);
    s.frontNormalWorld
      .copy(LOCAL_FRONT_NORMAL)
      .applyQuaternion(s.cartridgeWorldQuat)
      .normalize();
    const isDeadFlat = s.frontNormalWorld.dot(s.camBack) > 0.999;

    const canShowOverlay =
      allowOverlay &&
      isDeadFlat &&
      Math.abs(scrollState.cardSpinX) < 0.01 &&
      Math.abs(scrollState.cardSpinY) < 0.01;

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
      );
    }
  });

  return null;
}
