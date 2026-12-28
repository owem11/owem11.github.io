import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Edges } from '@react-three/drei';
import * as THREE from 'three';
import {
  MORE_CARTRIDGE_META,
  getFeaturedProjects,
} from '../data/projects';
import { usePortfolio } from '../context/PortfolioContext';
import {
  CARTRIDGE_DEPTH,
  CARTRIDGE_HEIGHT,
  CARTRIDGE_WIDTH,
  Cartridge,
} from './Cartridge';
import {
  getDeckNameplateTexture,
  toCartridgeMeta,
} from './cartridgeTextures';
import { scrollState } from './scrollStore';
import type { DeckControllerBridge } from './SceneController';

const INK = '#11111F';
const SHELL_TOP = '#E8E4DA';
const SHELL_SIDE = '#D5D0C3';
const SHELL_DARK = '#B9B2A2';
const STAGE_SHADOW = '#E2DDD1';

const SLOT_SPACING = 0.56;
const BAY_MARGIN_Z = 0.42;
const DECK_WIDTH = CARTRIDGE_WIDTH + 0.86;
const DECK_HEIGHT = 0.72;
const FOOT_HEIGHT = 0.1;

const DOCKED_CARTRIDGE_CENTER_Y =
  FOOT_HEIGHT + DECK_HEIGHT - 0.24 + CARTRIDGE_HEIGHT / 2;
const FLOAT_HEIGHT = 0.92;

const POWER_DOCKED_COLOR = new THREE.Color('#22C55E');
const POWER_IDLE_COLOR = new THREE.Color('#FFD426');
const GUIDE_IDLE_COLOR = new THREE.Color('#52526B');

interface CartridgeDeckProps {
  bridgeRef: MutableRefObject<DeckControllerBridge>;
}

export function CartridgeDeck({ bridgeRef }: CartridgeDeckProps) {
  const { isDocked, scrollToSection } = usePortfolio();
  const ownedIndexRef = useRef(-1);
  const deckRootRef = useRef<THREE.Group>(null);
  const chassisRef = useRef<THREE.Group>(null);
  const powerLedMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const guideLedRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const prevEffectiveDockedRef = useRef(isDocked);
  const recoilRef = useRef(0);
  const recoilVelRef = useRef(0);

  const slots = useMemo(
    () =>
      [...getFeaturedProjects(), MORE_CARTRIDGE_META].map((item) =>
        toCartridgeMeta(item),
      ),
    [],
  );

  const nameplateTexture = useMemo(() => getDeckNameplateTexture(), []);

  const bayDepth = Math.max(1.2, slots.length * SLOT_SPACING + 0.12);
  const deckDepth = bayDepth + BAY_MARGIN_Z * 2;
  const halfDeckW = DECK_WIDTH / 2;
  const halfDeckD = deckDepth / 2;

  const slotPositionsZ = useMemo(() => {
    const totalSpan = (slots.length - 1) * SLOT_SPACING;
    return slots.map((_, i) => totalSpan / 2 - i * SLOT_SPACING);
  }, [slots]);

  const dividerPositionsZ = useMemo(() => {
    if (slots.length <= 1) return [];
    const totalSpan = (slots.length - 1) * SLOT_SPACING;
    return Array.from({ length: slots.length - 1 }, (_, i) => {
      return totalSpan / 2 - i * SLOT_SPACING - SLOT_SPACING / 2;
    });
  }, [slots.length]);

  useEffect(() => {
    bridgeRef.current.deckRoot = deckRootRef.current;
    bridgeRef.current.cartridges.length = slots.length;
    bridgeRef.current.slotBasePositions = slots.map((_, i) => [
      0,
      DOCKED_CARTRIDGE_CENTER_Y,
      slotPositionsZ[i],
    ]);
    return () => {
      bridgeRef.current.deckRoot = null;
    };
  }, [bridgeRef, slotPositionsZ, slots]);

  useFrame((_, rawDelta) => {
    ownedIndexRef.current = bridgeRef.current.ownedIndex;
    const chassis = chassisRef.current;
    if (!chassis) return;
    const dt = Math.min(rawDelta, 0.05);

    const effectiveDocked = isDocked || scrollState.heroProgress > 0.04;
    if (!prevEffectiveDockedRef.current && effectiveDocked) {
      recoilVelRef.current = -0.95;
    }
    prevEffectiveDockedRef.current = effectiveDocked;

    if (powerLedMatRef.current) {
      powerLedMatRef.current.color.copy(
        effectiveDocked ? POWER_DOCKED_COLOR : POWER_IDLE_COLOR,
      );
    }
    for (let i = 0; i < guideLedRefs.current.length; i += 1) {
      const mat = guideLedRefs.current[i];
      if (mat) {
        mat.color.copy(effectiveDocked ? POWER_DOCKED_COLOR : GUIDE_IDLE_COLOR);
      }
    }

    const k = 140;
    const c = 18;
    const acc = -k * recoilRef.current - c * recoilVelRef.current;
    recoilVelRef.current += acc * dt;
    recoilRef.current += recoilVelRef.current * dt;

    chassis.position.y = recoilRef.current;
  });

  const footOffsets: Array<[number, number]> = [
    [-halfDeckW + 0.34, halfDeckD - 0.34],
    [halfDeckW - 0.34, halfDeckD - 0.34],
    [-halfDeckW + 0.34, -halfDeckD + 0.34],
    [halfDeckW - 0.34, -halfDeckD + 0.34],
  ];

  const ventOffsetsZ = useMemo(() => {
    const count = Math.min(7, Math.max(4, slots.length));
    const span = deckDepth * 0.54;
    return Array.from({ length: count }, (_, i) => -span / 2 + (i * span) / (count - 1));
  }, [deckDepth, slots.length]);

  return (
    <group ref={deckRootRef} position={[0, -0.78, 0]}>
      {/* Solid flat contact shadow oval on studio paper stage */}
      <mesh
        position={[0, -0.01, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[halfDeckW * 1.38, halfDeckD * 1.28, 1]}
      >
        <circleGeometry args={[1, 48]} />
        <meshBasicMaterial color={STAGE_SHADOW} toneMapped={false} />
      </mesh>

      {/* Chassis + recoil group */}
      <group ref={chassisRef}>
        {footOffsets.map(([fx, fz]) => (
          <mesh key={`${fx}-${fz}`} position={[fx, FOOT_HEIGHT / 2, fz]}>
            <boxGeometry args={[0.38, FOOT_HEIGHT, 0.38]} />
            <meshBasicMaterial color={INK} toneMapped={false} />
          </mesh>
        ))}

        <mesh position={[0, FOOT_HEIGHT + 0.08, 0]}>
          <boxGeometry args={[DECK_WIDTH + 0.08, 0.16, deckDepth + 0.08]} />
          <meshBasicMaterial color={SHELL_DARK} toneMapped={false} />
          <Edges color={INK} threshold={15} />
        </mesh>

        <mesh position={[0, FOOT_HEIGHT + DECK_HEIGHT / 2, 0]}>
          <boxGeometry args={[DECK_WIDTH, DECK_HEIGHT, deckDepth]} />
          <meshBasicMaterial attach="material-0" color={SHELL_SIDE} toneMapped={false} />
          <meshBasicMaterial attach="material-1" color={SHELL_SIDE} toneMapped={false} />
          <meshBasicMaterial attach="material-2" color={SHELL_TOP} toneMapped={false} />
          <meshBasicMaterial attach="material-3" color={SHELL_DARK} toneMapped={false} />
          <meshBasicMaterial attach="material-4" color={SHELL_SIDE} toneMapped={false} />
          <meshBasicMaterial attach="material-5" color={SHELL_SIDE} toneMapped={false} />
          <Edges color={INK} threshold={15} />
        </mesh>

        <mesh position={[0, FOOT_HEIGHT + DECK_HEIGHT + 0.004, 0]}>
          <boxGeometry args={[CARTRIDGE_WIDTH + 0.24, 0.02, bayDepth]} />
          <meshBasicMaterial color={INK} toneMapped={false} />
          <Edges color={INK} threshold={15} />
        </mesh>

        {dividerPositionsZ.map((dz) => (
          <mesh key={dz} position={[0, FOOT_HEIGHT + DECK_HEIGHT + 0.036, dz]}>
            <boxGeometry args={[CARTRIDGE_WIDTH + 0.16, 0.055, 0.055]} />
            <meshBasicMaterial color={SHELL_TOP} toneMapped={false} />
            <Edges color={INK} threshold={15} />
          </mesh>
        ))}

        {slotPositionsZ.map((sz, i) => (
          <group key={slots[i].id} position={[0, FOOT_HEIGHT + DECK_HEIGHT + 0.022, sz]}>
            <mesh position={[-(halfDeckW - 0.16), 0, 0]}>
              <boxGeometry args={[0.1, 0.032, 0.22]} />
              <meshBasicMaterial color={slots[i].color} toneMapped={false} />
              <Edges color={INK} threshold={15} />
            </mesh>
            <mesh position={[halfDeckW - 0.16, 0, 0]}>
              <boxGeometry args={[0.07, 0.024, CARTRIDGE_DEPTH - 0.06]} />
              <meshBasicMaterial
                ref={(mat) => {
                  guideLedRefs.current[i] = mat;
                }}
                color={isDocked ? '#22C55E' : '#52526B'}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}

        {([-1, 1] as const).map((side) => (
          <group key={side}>
            {ventOffsetsZ.map((vz) => (
              <mesh
                key={vz}
                position={[
                  side * (halfDeckW + 0.008),
                  FOOT_HEIGHT + DECK_HEIGHT * 0.56,
                  vz,
                ]}
              >
                <boxGeometry args={[0.022, 0.22, 0.09]} />
                <meshBasicMaterial color={INK} toneMapped={false} />
              </mesh>
            ))}
          </group>
        ))}

        <mesh position={[-0.2, FOOT_HEIGHT + DECK_HEIGHT * 0.55, halfDeckD + 0.01]}>
          <planeGeometry args={[1.65, 0.33]} />
          <meshBasicMaterial map={nameplateTexture} toneMapped={false} />
        </mesh>

        <mesh position={[halfDeckW - 0.5, FOOT_HEIGHT + DECK_HEIGHT * 0.55, halfDeckD + 0.01]}>
          <boxGeometry args={[0.42, 0.16, 0.03]} />
          <meshBasicMaterial color={INK} toneMapped={false} />
        </mesh>
        <mesh position={[halfDeckW - 0.5, FOOT_HEIGHT + DECK_HEIGHT * 0.55, halfDeckD + 0.028]}>
          <boxGeometry args={[0.28, 0.068, 0.012]} />
          <meshBasicMaterial
            ref={powerLedMatRef}
            color={isDocked ? '#22C55E' : '#FFD426'}
            toneMapped={false}
          />
        </mesh>

        {[-halfDeckW + 0.24, halfDeckW - 0.16].map((rx) => (
          <mesh
            key={rx}
            position={[rx, FOOT_HEIGHT + DECK_HEIGHT * 0.55, halfDeckD + 0.008]}
          >
            <boxGeometry args={[0.07, 0.07, 0.02]} />
            <meshBasicMaterial color={SHELL_DARK} toneMapped={false} />
            <Edges color={INK} threshold={15} />
          </mesh>
        ))}

        <mesh position={[0, FOOT_HEIGHT + DECK_HEIGHT * 0.55, -(halfDeckD + 0.008)]}>
          <boxGeometry args={[1.8, 0.28, 0.024]} />
          <meshBasicMaterial color={INK} toneMapped={false} />
        </mesh>
        <mesh position={[0, FOOT_HEIGHT + DECK_HEIGHT * 0.55, -(halfDeckD + 0.022)]}>
          <boxGeometry args={[1.56, 0.06, 0.012]} />
          <meshBasicMaterial color={SHELL_DARK} toneMapped={false} />
        </mesh>
      </group>

      {/* Uniform Cartridges for all 6 slots (5 featured + MORE) */}
      {slots.map((meta, index) => (
        <Cartridge
          key={meta.id}
          meta={meta}
          slotIndex={index}
          basePosition={[0, DOCKED_CARTRIDGE_CENTER_Y, slotPositionsZ[index]]}
          isDocked={isDocked}
          floatHeight={FLOAT_HEIGHT + (index % 2) * 0.12}
          staggerDelay={index * 0.055}
          interactive
          ownedIndexRef={ownedIndexRef}
          onSelect={(id) => scrollToSection(id)}
          onGroupRef={(group) => {
            bridgeRef.current.cartridges[index] = group;
          }}
        />
      ))}
    </group>
  );
}
