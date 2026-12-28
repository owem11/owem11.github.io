import { profile } from '../data/profile';
import { MORE_CARTRIDGE_META, getFeaturedProjects } from '../data/projects';
import { usePortfolio } from '../context/PortfolioContext';

interface DeckSlot {
  id: string;
  label: string;
  serial: string;
  color: string;
  textColor: string;
}

export function Navbar() {
  const { activeSectionId, scrollToSection } = usePortfolio();

  const featuredProjects = getFeaturedProjects();
  const deckSlots: DeckSlot[] = [
    ...featuredProjects.map((project, index) => ({
      id: project.id,
      label: project.navLabel,
      serial: `SLOT 0${index + 1}`,
      color: project.color,
      textColor: project.textColor,
    })),
    {
      id: MORE_CARTRIDGE_META.id,
      label: 'MORE',
      serial: MORE_CARTRIDGE_META.serial,
      color: MORE_CARTRIDGE_META.color,
      textColor: MORE_CARTRIDGE_META.textColor,
    },
  ];

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 h-[68px] border-b-2 border-[#11111F] bg-[#11111F] text-[#F4F1EA]"
      role="banner"
    >
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: Clean Wordmark */}
        <button
          type="button"
          onClick={() => scrollToSection('hero')}
          className="shrink-0 rounded text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD426] cursor-pointer"
          aria-label="Scroll to top"
        >
          <span className="font-display text-base font-bold tracking-tight text-[#F4F1EA] sm:text-lg">
            {profile.name}
          </span>
        </button>

        {/* Center: Mini Cartridge Deck (uniform across all 6 slots) */}
        <nav
          aria-label="Project cartridge deck"
          className="hidden md:flex items-end"
        >
          <div className="flex items-end gap-1.5 rounded-[10px] border-2 border-[#2D2D48] bg-[#1A1A2E] px-2 pt-2 pb-1.5 shadow-[inset_0_2px_0_rgba(255,255,255,0.06)]">
            {deckSlots.map((slot) => {
              const isActive = activeSectionId === slot.id;
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => scrollToSection(slot.id)}
                  aria-current={isActive ? 'true' : undefined}
                  title={`${slot.serial} — ${slot.label}`}
                  className={`group relative flex h-[36px] min-w-[78px] flex-col items-center justify-between overflow-hidden rounded-t-[6px] rounded-b-[3px] border-2 border-[#11111F] px-2 pb-1 pt-0.5 font-mono text-[10px] font-bold uppercase tracking-wide transition-all duration-200 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD426] cursor-pointer ${
                    isActive
                      ? '-translate-y-1.5 shadow-[0_6px_0_#11111F,0_0_0_1px_rgba(255,255,255,0.55)]'
                      : 'translate-y-0 opacity-88 hover:-translate-y-0.5 hover:opacity-100'
                  }`}
                  style={{
                    backgroundColor: slot.color,
                    color: slot.textColor,
                  }}
                >
                  {/* Top hardware notch strip + green LED dot */}
                  <span
                    className="flex w-full items-center justify-between pt-0.5"
                    aria-hidden="true"
                  >
                    <span
                      className={`h-[3px] w-5 rounded-full ${
                        isActive ? 'bg-white/95' : 'bg-[#11111F]/40'
                      }`}
                    />
                    <span
                      className={`h-[7px] w-[7px] rounded-full border border-[#11111F] transition-all duration-200 ${
                        isActive
                          ? 'bg-[#22C55E] shadow-[0_0_7px_#22C55E]'
                          : 'bg-[#1E293B]/65'
                      }`}
                    />
                  </span>

                  <span className="truncate leading-none">{slot.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Right: Contact Button */}
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={() => scrollToSection('contact')}
            className="inline-flex h-9 items-center justify-center rounded-[8px] border-2 border-[#11111F] bg-[#FFD426] px-4 font-display text-xs font-bold uppercase tracking-wider text-[#11111F] shadow-[2px_2px_0_#F4F1EA] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F1EA] cursor-pointer"
          >
            Contact
          </button>
        </div>
      </div>

      {/* Mobile compact cartridge strip */}
      <div className="flex items-center gap-1 overflow-x-auto border-t border-[#262640] bg-[#161627] px-3 py-1.5 md:hidden">
        {deckSlots.map((slot) => {
          const isActive = activeSectionId === slot.id;
          return (
            <button
              key={slot.id}
              type="button"
              onClick={() => scrollToSection(slot.id)}
              aria-current={isActive ? 'true' : undefined}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-[5px] border border-[#11111F] px-2.5 py-1 font-mono text-[10px] font-bold uppercase transition-transform ${
                isActive ? '-translate-y-0.5 ring-1 ring-white' : 'opacity-80'
              }`}
              style={{
                backgroundColor: slot.color,
                color: slot.textColor,
              }}
            >
              <span
                className={`h-[6px] w-[6px] rounded-full border border-[#11111F] ${
                  isActive ? 'bg-[#22C55E] shadow-[0_0_6px_#22C55E]' : 'bg-[#1E293B]/65'
                }`}
                aria-hidden="true"
              />
              {slot.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
