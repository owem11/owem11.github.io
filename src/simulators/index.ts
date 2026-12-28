import {
  Suspense,
  createElement,
  lazy,
  useEffect,
  type ComponentType,
  type LazyExoticComponent,
} from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { SimKey } from '../data/projects';

export interface SimulatorProps {
  isActive: boolean;
}

export const SIMULATOR_REGISTRY: Partial<
  Record<SimKey, LazyExoticComponent<ComponentType<SimulatorProps>>>
> = {
  deepfake: lazy(() => import('./DeepfakeSim')),
  nirvana: lazy(() => import('./NirvanaSim')),
  raycast: lazy(() => import('./RayCastSim')),
  mediahub: lazy(() => import('./MediaHubSim')),
  typing: lazy(() => import('./TypingSim')),
  animerch: lazy(() => import('./AnimerchSim')),
  more: lazy(() => import('./MoreBay')),
};

export function hasSimulator(simKey: SimKey): boolean {
  return Boolean(SIMULATOR_REGISTRY[simKey]);
}

let refreshTimer: number | undefined;
function scheduleScrollTriggerRefresh() {
  if (typeof window === 'undefined') return;
  window.clearTimeout(refreshTimer);
  refreshTimer = window.setTimeout(() => {
    ScrollTrigger.refresh();
  }, 120);
}

function SimulatorMountedNotifier({
  Component,
  isActive,
}: {
  Component: ComponentType<SimulatorProps>;
  isActive: boolean;
}) {
  useEffect(() => {
    scheduleScrollTriggerRefresh();
  }, []);

  return createElement(Component, { isActive });
}

export interface SimulatorHostProps {
  simKey: SimKey;
  isActive: boolean;
  accentColor: string;
}

export function SimulatorHost({
  simKey,
  isActive,
  accentColor,
}: SimulatorHostProps) {
  const LazySim = SIMULATOR_REGISTRY[simKey];
  if (!LazySim) return null;

  const isMore = simKey === 'more';
  const fallback = createElement(
    'div',
    {
      className: isMore
        ? 'paper-grid flex min-h-[480px] flex-1 flex-col items-center justify-center p-8 text-center lg:min-h-[min(74vh,680px)]'
        : 'paper-grid flex h-full min-h-0 flex-1 flex-col items-center justify-center p-8 text-center',
    },
    createElement(
      'div',
      {
        className:
          'rounded-[10px] border-2 border-[#11111F] bg-white px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-widest text-[#11111F] brutal-shadow-sm',
      },
      createElement('span', {
        className: 'mr-2 inline-block h-2.5 w-2.5 rounded-full border border-[#11111F] animate-pulse',
        style: { backgroundColor: accentColor },
        'aria-hidden': 'true',
      }),
      'LOADING MODULE...',
    ),
  );

  return createElement(
    Suspense,
    { fallback },
    createElement(SimulatorMountedNotifier, {
      Component: LazySim,
      isActive,
    }),
  );
}
