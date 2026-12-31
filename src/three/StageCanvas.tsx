import {
  Component,
  useEffect,
  useRef,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { usePortfolio } from '../context/PortfolioContext';
import { CartridgeDeck } from './CartridgeDeck';
import {
  ORBIT_TARGET,
  SceneController,
  type DeckControllerBridge,
} from './SceneController';
import { triggerScrollJumpSnap } from './scrollStore';

interface ErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Minimal crash fallback below
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#F4F1EA] p-6 text-center">
          <div className="max-w-sm rounded-[12px] border-2 border-[#11111F] bg-white p-5 font-mono text-xs text-[#11111F] brutal-shadow">
            WebGL stage could not initialize. Please reload the page or enable hardware acceleration.
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function FrameInvalidator({ active }: { active: boolean }) {
  const { invalidate } = useThree();
  const prevActiveRef = useRef(active);

  useEffect(() => {
    if (active && !prevActiveRef.current) {
      triggerScrollJumpSnap(2);
      invalidate();
    }
    prevActiveRef.current = active;
  }, [active, invalidate]);

  return null;
}

export function StageCanvas() {
  const { isStageVisible } = usePortfolio();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const bridgeRef = useRef<DeckControllerBridge>({
    deckRoot: null,
    cartridges: [],
    slotBasePositions: [],
    ownedIndex: -1,
  });

  return (
    <div
      className="fixed inset-0 z-[1]"
      aria-label="Interactive 3D Cartridge Deck"
    >
      {/* Mount SceneController BEFORE CartridgeDeck so single-owner ownedIndex resolves cleanly */}
      <CanvasErrorBoundary>
        <Canvas
          dpr={[1, 1.5]}
          shadows={false}
          camera={{ fov: 32, near: 0.1, far: 100, position: [6.8, 5.4, 7.6] }}
          gl={{
            alpha: true,
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.NoToneMapping,
            outputColorSpace: THREE.SRGBColorSpace,
          }}
          onCreated={({ gl, scene }) => {
            scene.background = null;
            gl.setClearColor(0x000000, 0);
          }}
          frameloop={isStageVisible ? 'always' : 'never'}
        >
          <FrameInvalidator active={isStageVisible} />
          <OrbitControls
            ref={controlsRef}
            makeDefault
            target={ORBIT_TARGET}
            enableZoom={false}
            enablePan={false}
            enableDamping
            dampingFactor={0.08}
            minPolarAngle={0.25}
            maxPolarAngle={Math.PI * 0.48}
          />
          <SceneController bridgeRef={bridgeRef} controlsRef={controlsRef} />
          <CartridgeDeck bridgeRef={bridgeRef} />
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}
