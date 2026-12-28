import { RotateCcw, X } from 'lucide-react';
import {
  SOLID_WALL_COLORS,
  TEXTURE_PACKS,
  getAllTextureAssets,
  getTextureAsset,
  type TextureId,
} from './textures';

export interface TexturePickerProps {
  packIndex: number | null;
  slotTextures: [TextureId, TextureId, TextureId, TextureId];
  activeSlot: number; // 0..3
  cursorIndex: number; // 0..17 for keyboard arrow navigation
  textureVersion: number;
  onSelectPack: (idx: number) => void;
  onSelectSlot: (slotIdx: number) => void;
  onAssignTexture: (slotIdx: number, texId: TextureId) => void;
  onCursorMove: (nextIdx: number) => void;
  onResetPack: () => void;
  onClose: () => void;
}

export function TexturePicker({
  packIndex,
  slotTextures,
  activeSlot,
  cursorIndex,
  textureVersion: _textureVersion,
  onSelectPack,
  onSelectSlot,
  onAssignTexture,
  onCursorMove,
  onResetPack,
  onClose,
}: TexturePickerProps) {
  const assets = getAllTextureAssets();
  const activePack = packIndex !== null ? TEXTURE_PACKS[packIndex] : null;
  const isSolidPack = Boolean(activePack?.isSolidPack);
  const assignedId = slotTextures[activeSlot];

  return (
    <div
      className="absolute inset-0 z-20 flex items-center justify-center bg-[#06080D]/75 p-2.5 backdrop-blur-[2px] sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Texture and Material Picker"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-[780px] flex-col overflow-hidden rounded-xl border border-[#2A3446] bg-[#10151E] text-slate-100 shadow-2xl"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2635] bg-[#0D1119] px-4 py-2.5">
          <div className="min-w-0">
            <h4 className="font-display text-sm font-bold text-white sm:text-base">
              Texture &amp; Material Picker
            </h4>
            <p className="font-mono text-[9.5px] text-slate-400">
              Click or use arrows + Enter to assign textures live&nbsp;&nbsp;·&nbsp;&nbsp;Tab / Esc to close
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onResetPack}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#2E384B] bg-[#171E2B] px-2.5 py-1 font-mono text-[10px] font-semibold text-slate-200 transition-colors hover:border-[#5b8def] hover:text-white"
            >
              <RotateCcw className="h-3 w-3" />
              [R] Reset Pack Defaults
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close texture picker"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[#2E384B] bg-[#171E2B] text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* 2-Column Scrollable Body */}
        <div
          className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-y-auto p-3.5 md:grid-cols-[226px_1fr]"
          data-lenis-prevent
        >
          {/* Left Column: 7 Texture Packs */}
          <div className="flex flex-col gap-1.5">
            <p className="mb-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-slate-400">
              TEXTURE PACKS (1–7)
            </p>
            {TEXTURE_PACKS.map((pack, idx) => {
              const active = idx === packIndex;
              return (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => onSelectPack(idx)}
                  className={`flex cursor-pointer flex-col gap-1.5 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                    active
                      ? 'border-[#5b8def] bg-[#5b8def]/12'
                      : 'border-[#1E2635] bg-[#0C1017] hover:border-[#334057]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold text-slate-400">
                      {pack.id}
                    </span>
                    <span className="truncate text-[11px] font-semibold text-slate-100">
                      {pack.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 pl-4">
                    {pack.slots.map((texId, si) =>
                      pack.isSolidPack ? (
                        <span
                          key={si}
                          className="h-4 w-4 rounded-[3px] border border-black/40"
                          style={{ backgroundColor: SOLID_WALL_COLORS[si] }}
                        />
                      ) : (
                        <img
                          key={si}
                          src={getTextureAsset(texId).dataUrl}
                          alt=""
                          className="h-4 w-4 rounded-[3px] border border-black/40 object-cover"
                        />
                      ),
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Column: Active Wall Slots + 18 Procedural Assets */}
          <div className="flex min-w-0 flex-col gap-3.5">
            {/* Active Wall Slots 1-4 */}
            <div>
              <p className="mb-1.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-slate-400">
                ACTIVE WALL SLOTS (CLICK TO TARGET)
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {slotTextures.map((texId, si) => {
                  const selected = si === activeSlot;
                  const asset = getTextureAsset(texId);
                  return (
                    <button
                      key={si}
                      type="button"
                      onClick={() => onSelectSlot(si)}
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2 py-2 text-left transition-colors ${
                        selected
                          ? 'border-[#5b8def] bg-[#5b8def]/12'
                          : 'border-[#1E2635] bg-[#0C1017] hover:border-[#334057]'
                      }`}
                    >
                      {isSolidPack ? (
                        <span
                          className="h-7 w-7 shrink-0 rounded border border-black/40"
                          style={{ backgroundColor: SOLID_WALL_COLORS[si] }}
                        />
                      ) : (
                        <img
                          src={asset.dataUrl}
                          alt=""
                          className="h-7 w-7 shrink-0 rounded border border-black/40 object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="font-mono text-[9px] font-bold text-[#5b8def]">
                          SLOT {si + 1}
                        </p>
                        <p className="truncate font-mono text-[9.5px] text-slate-200">
                          {isSolidPack ? 'solid' : asset.label}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 18 Normalized Assets Grid */}
            <div>
              <p className="mb-1.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-slate-400">
                ASSIGN TEXTURE TO SLOT {activeSlot + 1} (18 NORMALIZED ASSETS)
              </p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {assets.map((asset, idx) => {
                  const isAssigned = !isSolidPack && asset.id === assignedId;
                  const isCursor = idx === cursorIndex;
                  return (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => {
                        onCursorMove(idx);
                        onAssignTexture(activeSlot, asset.id);
                      }}
                      title={asset.label}
                      className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg border p-1.5 transition-colors ${
                        isAssigned
                          ? 'border-[#5b8def] bg-[#5b8def]/18'
                          : isCursor
                            ? 'border-slate-300 bg-white/10'
                            : 'border-[#1E2635] bg-[#0C1017] hover:border-[#3A4863]'
                      }`}
                    >
                      <img
                        src={asset.dataUrl}
                        alt={asset.label}
                        className="aspect-square w-full rounded-[4px] border border-black/40 object-cover"
                      />
                      <span className="w-full truncate text-center font-mono text-[8.5px] text-slate-300">
                        {asset.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
