import { RotateCw } from 'lucide-react';
import { toggleCardFlip, type InspectUiState } from '../three/scrollStore';

interface CartridgeInspectBarProps {
  state: InspectUiState;
}

export function CartridgeInspectBar({ state }: CartridgeInspectBarProps) {
  const { visible, isFlippedBack, slotLabel } = state;

  return (
    <div
      className={`fixed bottom-5 left-1/2 z-30 -translate-x-1/2 transition-all duration-200 ${
        visible
          ? 'pointer-events-auto translate-y-0 opacity-100'
          : 'pointer-events-none translate-y-2 opacity-0'
      }`}
      aria-hidden={!visible}
    >
      <div className="flex items-center gap-3 rounded-full border-2 border-white/20 bg-[#11111F] px-4 py-2 font-mono text-xs text-white shadow-xl">
        <button
          type="button"
          onClick={() => toggleCardFlip()}
          tabIndex={visible ? 0 : -1}
          aria-label={`${isFlippedBack ? 'Flip to front' : 'Flip to back'} (${slotLabel || 'cartridge'})`}
          className="inline-flex cursor-pointer items-center gap-1.5 font-semibold tracking-wide text-white transition-colors hover:text-[#FFD426]"
        >
          <RotateCw
            className={`h-3.5 w-3.5 transition-transform duration-300 ${
              isFlippedBack ? '-rotate-180 text-[#FFD426]' : ''
            }`}
          />
          <span>{isFlippedBack ? 'Flip to front' : 'Flip to back'}</span>
        </button>

        <span className="hidden h-3.5 w-px bg-white/20 sm:inline-block" aria-hidden="true" />
        <span className="hidden text-white/60 sm:inline">Drag to inspect</span>
      </div>
    </div>
  );
}
