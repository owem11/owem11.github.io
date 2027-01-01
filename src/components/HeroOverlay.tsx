import { ArrowDown, ArrowDownToLine, ArrowUpFromLine, Package } from 'lucide-react';
import { profile } from '../data/profile';
import { usePortfolio } from '../context/PortfolioContext';
import { scrollState } from '../three/scrollStore';

export function HeroOverlay() {
  const { isDocked, setIsDocked, scrollToSection } = usePortfolio();

  const handleToggleDeck = () => {
    if (isDocked) {
      scrollState.userEjectedOnHero = true;
      setIsDocked(false);
      if (window.scrollY > 4) {
        scrollToSection('hero');
      }
    } else {
      scrollState.userEjectedOnHero = false;
      setIsDocked(true);
    }
  };

  return (
    <section
      id="hero"
      className="pointer-events-none relative z-10 flex min-h-[100dvh] flex-col justify-start bg-transparent px-5 pt-20 pb-3 sm:px-8 lg:min-h-screen lg:justify-center lg:px-0 lg:pt-[68px] lg:pb-16"
    >
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-10 lg:px-6">
        {/* Left on desktop / Upper half on mobile: Crisp Copy & CTAs */}
        <div className="pointer-events-auto z-10 lg:col-span-6">
          <h1 className="font-display text-4xl font-bold leading-[0.98] tracking-tight text-[#11111F] sm:text-6xl xl:text-7xl">
            {profile.headline}
          </h1>

          <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-[#4A4A5E] sm:mt-6 sm:text-lg">
            {profile.intro}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:mt-8 sm:gap-3.5">
            {/* Desktop 3D deck boot/eject button */}
            <button
              type="button"
              onClick={handleToggleDeck}
              aria-pressed={isDocked}
              className="hidden cursor-pointer items-center gap-2.5 rounded-[10px] border-2 border-[#11111F] bg-[#11111F] px-6 py-3.5 font-display text-sm font-bold uppercase tracking-wider text-[#F4F1EA] shadow-[4px_4px_0_#FFD426] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 lg:inline-flex"
            >
              {isDocked ? 'Eject deck' : 'Boot the rig'}
              {isDocked ? (
                <ArrowUpFromLine className="h-4 w-4 text-[#FFD426]" />
              ) : (
                <ArrowDownToLine className="h-4 w-4 text-[#FFD426]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('more')}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-[10px] border-2 border-[#11111F] bg-white px-5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#11111F] brutal-shadow transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 sm:text-sm lg:py-3.5"
            >
              <Package className="h-4 w-4" />
              More Bay
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('contact')}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-[10px] border-2 border-[#11111F] bg-[#FFD426] px-5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#11111F] brutal-shadow-sm transition-transform active:translate-y-0.5 sm:text-sm lg:hidden"
            >
              Contact
            </button>
          </div>

          {/* Subtle scroll-to-explore cue */}
          <div className="mt-4 inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-widest text-[#11111F]/70 lg:mt-8">
            <ArrowDown className="h-3.5 w-3.5 animate-bounce motion-reduce:animate-none" />
            <span>Scroll to explore</span>
          </div>
        </div>
      </div>

      {/* Unobstructed lower spacer on mobile so the live 3D CartridgeDeck sits cleanly below text */}
      <div className="pointer-events-none min-h-[42dvh] flex-1 lg:hidden" aria-hidden="true" />
    </section>
  );
}
