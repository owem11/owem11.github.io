import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Edges } from '@react-three/drei';
import * as THREE from 'three';
import {
  getCartridgeTextures,
  type CartridgeMeta,
} from './cartridgeTextures';
import { scrollState } from './scrollStore';

export const CARTRIDGE_WIDTH = 2.4;
export const CARTRIDGE_HEIGHT = 1.55;
export const CARTRIDGE_DEPTH = 0.28;
export const PCB_PROTRUSION = 0.095;

// Exact total geometric bounds (unchanged: side LEDs, top grips, bottom PCB header/pins)
export const CARTRIDGE_TOTAL_WIDTH = CARTRIDGE_WIDTH + (0.02 + 0.006) * 2; // 2.452
export const CARTRIDGE_TOP_Y = CARTRIDGE_HEIGHT / 2 + 0.018 + 0.034 / 2;   // +0.810
export const CARTRIDGE_BOTTOM_Y = -(CARTRIDGE_HEIGHT / 2 + PCB_PROTRUSION); // -0.870
export const CARTRIDGE_TOTAL_HEIGHT = CARTRIDGE_TOP_Y - CARTRIDGE_BOTTOM_Y; // 1.680
export const CARTRIDGE_CENTER_Y = (CARTRIDGE_TOP_Y + CARTRIDGE_BOTTOM_Y) / 2; // -0.030

// Widescreen 1.88:1 recessed front screen window centered in main front body
export const FRONT_SCREEN_WIDTH = CARTRIDGE_WIDTH * 0.78;                  // 1.872
export const FRONT_SCREEN_HEIGHT = FRONT_SCREEN_WIDTH / 1.88;              // ~0.996
export const FRONT_SCREEN_CENTER_Y = 0;
export const FRONT_SCREEN_Z = CARTRIDGE_DEPTH / 2 + 0.011;                 // 0.151

// Back sticker keeps its generous 2.18 x 1.40 recessed label plane
const BACK_STICKER_WIDTH = 2.18;
const BACK_STICKER_HEIGHT = 1.4;

const INK = '#11111F';
const PCB_DARK = '#1E242B';
const PCB_GOLD = '#E5B84B';
const LED_ACTIVE_COLOR = new THREE.Color('#22C55E');
const LED_IDLE_COLOR = new THREE.Color('#4A5568');
const IDENTITY_QUAT = new THREE.Quaternion();

const PIN_COUNT = 14;
const PIN_OFFSETS = Array.from({ length: PIN_COUNT }, (_, i) => {
  const span = 1.76;
  return -span / 2 + (i * span) / (PIN_COUNT - 1);
});

const GRIP_NOTCH_Y = [0.42, 0.22, 0.02, -0.18];

function shadeHex(hex: string, factor: number): string {
  const color = new THREE.Color(hex);
  color.multiplyScalar(factor);
  return `#${color.getHexString()}`;
}

export interface CartridgeProps {
  meta: CartridgeMeta;
  slotIndex?: number;
  basePosition?: [number, number, number];
  isDocked?: boolean;
  floatHeight?: number;
  staggerDelay?: number;
  interactive?: boolean;
  scale?: number;
  ownedIndexRef?: { current: number };
  onSelect?: (id: string) => void;
  onGroupRef?: (group: THREE.Group | null) => void;
}

export function Cartridge({
  meta,
  slotIndex = 0,
  basePosition = [0, 0, 0],
  isDocked = true,
  floatHeight = 0,
  staggerDelay = 0,
  interactive = false,
  scale = 1,
  ownedIndexRef,
  onSelect,
  onGroupRef,
}: CartridgeProps) {
  const groupRef = useRef<THREE.Group>(null);
  const ledLeftMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const ledRightMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const hoveredRef = useRef(false);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const prevEffectiveDockedRef = useRef(isDocked);
  const delayTimerRef = useRef(0);
  const delayedDockedRef = useRef(isDocked);

  const textures = useMemo(
    () => getCartridgeTextures(meta, slotIndex),
    [meta, slotIndex],
  );

  const sideColor = useMemo(() => shadeHex(meta.color, 0.86), [meta.color]);
  const grooveColor = useMemo(() => shadeHex(meta.color, 0.68), [meta.color]);
  const initialLedColor = isDocked ? '#22C55E' : '#4A5568';

  useEffect(() => {
    if (!onGroupRef) return;
    onGroupRef(groupRef.current);
    return () => onGroupRef(null);
  }, [onGroupRef]);

  useEffect(() => {
    return () => {
      if (hoveredRef.current && typeof document !== 'undefined') {
        document.body.style.cursor = '';
      }
    };
  }, []);

  const canInteractNow = () => {
    if (scrollState.selectedJumpIndex !== null) return false;
    if (ownedIndexRef && ownedIndexRef.current >= 0) return false;
    return scrollState.activeU <= 0.01;
  };

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    if (!interactive || !canInteractNow()) return;
    event.stopPropagation();
    hoveredRef.current = true;
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = () => {
    if (!interactive) return;
    hoveredRef.current = false;
    if (!scrollState.isSpinningCard) {
      document.body.style.cursor = '';
    }
  };

  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    if (!interactive) return;
    pointerDownPosRef.current = { x: event.clientX, y: event.clientY };
  };

  const handlePointerUp = (event: ThreeEvent<PointerEvent>) => {
    if (!interactive || !onSelect) return;
    const start = pointerDownPosRef.current;
    pointerDownPosRef.current = null;
    if (!start) return;
    const dist = Math.hypot(event.clientX - start.x, event.clientY - start.y);
    if (dist < 6 && canInteractNow()) {
      event.stopPropagation();
      onSelect(meta.id);
    }
  };

  useFrame((state, rawDelta) => {
    const group = groupRef.current;
    if (!group) return;

    const dt = Math.min(rawDelta, 0.05);
    const effectiveDocked = isDocked || scrollState.heroProgress > 0.04;

    if (prevEffectiveDockedRef.current !== effectiveDocked) {
      prevEffectiveDockedRef.current = effectiveDocked;
      delayTimerRef.current = scrollState.heroProgress > 0.04 ? 0 : staggerDelay;
    }

    if (delayTimerRef.current > 0) {
      delayTimerRef.current -= dt;
      if (delayTimerRef.current <= 0) {
        delayedDockedRef.current = effectiveDocked;
      }
    } else {
      delayedDockedRef.current = effectiveDocked;
    }

    const activeDocked = delayedDockedRef.current;

    const targetLed = activeDocked ? LED_ACTIVE_COLOR : LED_IDLE_COLOR;
    if (ledLeftMatRef.current) ledLeftMatRef.current.color.copy(targetLed);
    if (ledRightMatRef.current) ledRightMatRef.current.color.copy(targetLed);

    // Single-owner transform lock: SceneController owns this cartridge completely while ownedIndex === slotIndex
    if (ownedIndexRef && ownedIndexRef.current === slotIndex) {
      hoveredRef.current = false;
      return;
    }
    if (scrollState.activeSlotIndex === slotIndex) {
      hoveredRef.current = false;
      return;
    }

    const hoverAllowed = canInteractNow();
    if (!hoverAllowed) {
      hoveredRef.current = false;
    }

    const t = state.clock.elapsedTime;
    const phase = slotIndex * 0.92;
    const bob = activeDocked ? 0 : Math.sin(t * 1.9 + phase) * 0.075;
    const hoverLift = interactive && hoverAllowed && hoveredRef.current ? 0.16 : 0;
    const targetY = basePosition[1] + (activeDocked ? 0 : floatHeight) + bob + hoverLift;

    const targetRotX = activeDocked
      ? 0
      : Math.sin(t * 1.25 + phase) * 0.045 + (slotIndex % 2 === 0 ? 0.03 : -0.025);
    const targetRotZ = activeDocked
      ? 0
      : Math.cos(t * 1.05 + phase) * 0.035;

    if (scrollState.jumpSnapFrames > 0) {
      group.position.set(basePosition[0], targetY, basePosition[2]);
      group.rotation.set(targetRotX, 0, targetRotZ);
      group.scale.set(scale, scale, scale);
      return;
    }

    const lambda = activeDocked ? 11 : 6.5;

    group.position.x = THREE.MathUtils.damp(group.position.x, basePosition[0], lambda, dt);
    group.position.y = THREE.MathUtils.damp(group.position.y, targetY, lambda, dt);
    group.position.z = THREE.MathUtils.damp(group.position.z, basePosition[2], lambda, dt);

    if (Math.abs(group.quaternion.y) > 0.002 || Math.abs(group.quaternion.x) > 0.08) {
      group.quaternion.slerp(IDENTITY_QUAT, 1 - Math.exp(-12 * dt));
    } else {
      group.rotation.x = THREE.MathUtils.damp(group.rotation.x, targetRotX, 8, dt);
      group.rotation.y = THREE.MathUtils.damp(group.rotation.y, 0, 10, dt);
      group.rotation.z = THREE.MathUtils.damp(group.rotation.z, targetRotZ, 8, dt);
    }

    group.scale.x = THREE.MathUtils.damp(group.scale.x, scale, 12, dt);
    group.scale.y = THREE.MathUtils.damp(group.scale.y, scale, 12, dt);
    group.scale.z = THREE.MathUtils.damp(group.scale.z, scale, 12, dt);
  });

  const halfW = CARTRIDGE_WIDTH / 2;
  const halfH = CARTRIDGE_HEIGHT / 2;
  const halfD = CARTRIDGE_DEPTH / 2;

  return (
    <group
      ref={groupRef}
      position={basePosition}
      scale={scale}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
    >
      {/* Main solid cartridge body */}
      <mesh>
        <boxGeometry args={[CARTRIDGE_WIDTH, CARTRIDGE_HEIGHT, CARTRIDGE_DEPTH]} />
        <meshBasicMaterial attach="material-0" color={sideColor} toneMapped={false} />
        <meshBasicMaterial attach="material-1" color={sideColor} toneMapped={false} />
        <meshBasicMaterial attach="material-2" color={meta.color} toneMapped={false} />
        <meshBasicMaterial attach="material-3" color={grooveColor} toneMapped={false} />
        <meshBasicMaterial attach="material-4" color={meta.color} toneMapped={false} />
        <meshBasicMaterial attach="material-5" color={sideColor} toneMapped={false} />
        <Edges color={INK} threshold={15} />
      </mesh>

      {/* FRONT FACE: Full-face retro-industrial shell texture */}
      <mesh position={[0, 0, halfD + 0.002]}>
        <planeGeometry args={[CARTRIDGE_WIDTH, CARTRIDGE_HEIGHT]} />
        <meshBasicMaterial map={textures.shell} toneMapped={false} />
      </mesh>

      {/* Recessed dark #11111F screen bezel backing + widescreen 1.88:1 screen plane */}
      <mesh position={[0, FRONT_SCREEN_CENTER_Y, halfD + 0.005]}>
        <planeGeometry args={[FRONT_SCREEN_WIDTH + 0.084, FRONT_SCREEN_HEIGHT + 0.084]} />
        <meshBasicMaterial color={INK} toneMapped={false} />
      </mesh>
      <mesh position={[0, FRONT_SCREEN_CENTER_Y, FRONT_SCREEN_Z]}>
        <planeGeometry args={[FRONT_SCREEN_WIDTH, FRONT_SCREEN_HEIGHT]} />
        <meshBasicMaterial map={textures.front} toneMapped={false} />
      </mesh>

      {/* Crisp thin 3D bezel lip bars framing the recessed screen cutout */}
      <mesh
        position={[
          0,
          FRONT_SCREEN_CENTER_Y + FRONT_SCREEN_HEIGHT / 2 + 0.022,
          halfD + 0.011,
        ]}
      >
        <boxGeometry args={[FRONT_SCREEN_WIDTH + 0.088, 0.044, 0.012]} />
        <meshBasicMaterial color={INK} toneMapped={false} />
        <Edges color={INK} threshold={15} />
      </mesh>
      <mesh
        position={[
          0,
          FRONT_SCREEN_CENTER_Y - FRONT_SCREEN_HEIGHT / 2 - 0.022,
          halfD + 0.011,
        ]}
      >
        <boxGeometry args={[FRONT_SCREEN_WIDTH + 0.088, 0.044, 0.012]} />
        <meshBasicMaterial color={INK} toneMapped={false} />
        <Edges color={INK} threshold={15} />
      </mesh>
      <mesh
        position={[
          -(FRONT_SCREEN_WIDTH / 2 + 0.022),
          FRONT_SCREEN_CENTER_Y,
          halfD + 0.011,
        ]}
      >
        <boxGeometry args={[0.044, FRONT_SCREEN_HEIGHT, 0.012]} />
        <meshBasicMaterial color={INK} toneMapped={false} />
        <Edges color={INK} threshold={15} />
      </mesh>
      <mesh
        position={[
          FRONT_SCREEN_WIDTH / 2 + 0.022,
          FRONT_SCREEN_CENTER_Y,
          halfD + 0.011,
        ]}
      >
        <boxGeometry args={[0.044, FRONT_SCREEN_HEIGHT, 0.012]} />
        <meshBasicMaterial color={INK} toneMapped={false} />
        <Edges color={INK} threshold={15} />
      </mesh>

      {/* BACK FACE: Recessed spec sticker CanvasTexture */}
      <mesh position={[0, 0, -(halfD + 0.002)]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[2.24, 1.44]} />
        <meshBasicMaterial color={INK} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, -(halfD + 0.006)]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[BACK_STICKER_WIDTH, BACK_STICKER_HEIGHT]} />
        <meshBasicMaterial map={textures.back} toneMapped={false} />
      </mesh>

      {/* TOP FACE: Unobstructed spine strip inside the flat middle channel */}
      <mesh position={[0, halfH + 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.14, 0.21]} />
        <meshBasicMaterial map={textures.top} toneMapped={false} />
      </mesh>
      {[-halfD + 0.022, halfD - 0.022].map((rz) => (
        <mesh key={rz} position={[0, halfH + 0.014, rz]}>
          <boxGeometry args={[CARTRIDGE_WIDTH - 0.04, 0.028, 0.036]} />
          <meshBasicMaterial color={grooveColor} toneMapped={false} />
          <Edges color={INK} threshold={15} />
        </mesh>
      ))}
      {[-halfW + 0.04, halfW - 0.04].map((gx) => (
        <mesh key={gx} position={[gx, halfH + 0.018, 0]}>
          <boxGeometry args={[0.08, 0.034, CARTRIDGE_DEPTH - 0.03]} />
          <meshBasicMaterial color={grooveColor} toneMapped={false} />
          <Edges color={INK} threshold={15} />
        </mesh>
      ))}

      {/* LEFT & RIGHT SIDES: Grip notches + status LED dot */}
      {([-1, 1] as const).map((side) => (
        <group key={side}>
          {GRIP_NOTCH_Y.map((ny) => (
            <mesh key={ny} position={[side * (halfW + 0.01), ny, 0]}>
              <boxGeometry args={[0.024, 0.065, CARTRIDGE_DEPTH - 0.055]} />
              <meshBasicMaterial color={grooveColor} toneMapped={false} />
              <Edges color={INK} threshold={15} />
            </mesh>
          ))}

          <mesh position={[side * (halfW + 0.008), halfH - 0.19, 0.045]}>
            <boxGeometry args={[0.02, 0.095, 0.095]} />
            <meshBasicMaterial color={INK} toneMapped={false} />
          </mesh>
          <mesh position={[side * (halfW + 0.02), halfH - 0.19, 0.045]}>
            <boxGeometry args={[0.012, 0.055, 0.055]} />
            <meshBasicMaterial
              ref={side === -1 ? ledLeftMatRef : ledRightMatRef}
              color={initialLedColor}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* BOTTOM FACE: Recessed dark PCB header + gold connector pins */}
      <mesh position={[0, -(halfH + PCB_PROTRUSION / 2), 0]}>
        <boxGeometry args={[1.98, PCB_PROTRUSION, 0.15]} />
        <meshBasicMaterial color={PCB_DARK} toneMapped={false} />
        <Edges color={INK} threshold={15} />
      </mesh>
      {PIN_OFFSETS.map((px) => (
        <group key={px}>
          <mesh position={[px, -(halfH + PCB_PROTRUSION / 2 + 0.005), 0.078]}>
            <boxGeometry args={[0.072, PCB_PROTRUSION - 0.018, 0.014]} />
            <meshBasicMaterial color={PCB_GOLD} toneMapped={false} />
          </mesh>
          <mesh position={[px, -(halfH + PCB_PROTRUSION / 2 + 0.005), -0.078]}>
            <boxGeometry args={[0.072, PCB_PROTRUSION - 0.018, 0.014]} />
            <meshBasicMaterial color={PCB_GOLD} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
