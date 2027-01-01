import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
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
  const [menuOpen, setMenuOpen] = useState(false);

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

  const getLedClass = (isActive: boolean): string =>
    isActive
      ? 'bg-[#22C55E] shadow-[0_0_7px_#22C55E]'
      : 'bg-[#1E293B]/65';

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const handleNav = (id: string) => {
    setMenuOpen(false);
    scrollToSection(id);
  };

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 h-14 border-b-2 border-[#11111F] bg-[#11111F] text-[#F4F1EA] lg:h-[68px]"
      role="banner"
    >
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: Clean Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('hero')}
          className="inline-flex shrink-0 cursor-pointer items-center rounded text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD426]"
          aria-label="Scroll to top"
        >
          <span className="font-display text-base font-bold tracking-tight text-[#F4F1EA] sm:text-lg">
            {profile.name}
          </span>
        </button>

        {/* Desktop Center: Mini Cartridge Deck (unchanged >= 1024px) */}
        <nav
          aria-label="Project cartridge deck"
          className="hidden items-end lg:flex"
        >
          <div className="flex items-end gap-1.5 rounded-[10px] border-2 border-[#2D2D48] bg-[#1A1A2E] px-2 pt-2 pb-1.5 shadow-[inset_0_2px_0_rgba(255,255,255,0.06)]">
            {deckSlots.map((slot) => {
              const isActive = activeSectionId === slot.id;
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => handleNav(slot.id)}
                  aria-current={isActive ? 'true' : undefined}
                  title={`${slot.serial} - ${slot.label}`}
                  className={`group relative flex h-[36px] min-w-[78px] cursor-pointer flex-col items-center justify-between overflow-hidden rounded-t-[6px] rounded-b-[3px] border-2 border-[#11111F] px-2 pb-1 pt-0.5 font-mono text-[10px] font-bold uppercase tracking-wide transition-all duration-200 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD426] ${
                    isActive
                      ? '-translate-y-1.5 shadow-[0_6px_0_#11111F,0_0_0_1px_rgba(255,255,255,0.55)]'
                      : 'translate-y-0 opacity-88 hover:-translate-y-0.5 hover:opacity-100'
                  }`}
                  style={{
                    backgroundColor: slot.color,
                    color: slot.textColor,
                  }}
                >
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
                      className={`h-[7px] w-[7px] rounded-full border border-[#11111F] transition-all duration-200 ${getLedClass(isActive)}`}
                    />
                  </span>

                  <span className="truncate leading-none">{slot.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Desktop Right: Flat crisp CONTACT button */}
        <div className="hidden shrink-0 items-center lg:flex">
          <button
            type="button"
            onClick={() => handleNav('contact')}
            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-[8px] bg-[#FFD426] px-4 font-display text-xs font-bold uppercase tracking-wider text-[#11111F] transition-colors duration-150 hover:bg-[#f2c414] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F1EA]"
          >
            Contact
          </button>
        </div>

        {/* Mobile Right: Hamburger toggle */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          className="inline-flex min-h-10 min-w-10 shrink-0 cursor-pointer items-center justify-center rounded-[8px] border border-white/20 bg-[#1A1A2E] text-[#F4F1EA] transition-colors hover:border-[#FFD426] lg:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Slide-Down Drawer + Dimmed Backdrop */}
      {menuOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setMenuOpen(false)}
            className="fixed inset-x-0 top-14 bottom-0 z-40 bg-[#11111F]/55 backdrop-blur-[1px] lg:hidden"
          />
          <nav
            aria-label="Mobile navigation"
            className="relative z-50 border-b-2 border-[#11111F] bg-[#F4F1EA] px-4 py-3 text-[#11111F] shadow-xl lg:hidden"
          >
            <div className="flex flex-col gap-1.5">
              {deckSlots.map((slot) => (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => handleNav(slot.id)}
                  className="flex min-h-11 w-full cursor-pointer items-center justify-between rounded-[8px] border-2 border-[#11111F] bg-white px-3.5 py-2 text-left font-display text-sm font-bold text-[#11111F] active:translate-y-0.5"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full border border-[#11111F]"
                      style={{ backgroundColor: slot.color }}
                      aria-hidden="true"
                    />
                    <span>{slot.label}</span>
                  </span>
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#4A4A5E]">
                    {slot.serial}
                  </span>
                </button>
              ))}

              <button
                type="button"
                onClick={() => handleNav('contact')}
                className="mt-1 flex min-h-11 w-full cursor-pointer items-center justify-center rounded-[8px] border-2 border-[#11111F] bg-[#FFD426] px-4 py-2 font-display text-sm font-bold uppercase tracking-wider text-[#11111F] brutal-shadow-sm active:translate-y-0.5"
              >
                Contact
              </button>
            </div>
          </nav>
        </>
      )}
    </header>
  );
}
