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
      className="pointer-events-none relative z-10 flex min-h-screen flex-col justify-start pt-[118px] pb-16 lg:justify-center lg:pt-[68px]"
      style={{ backgroundColor: 'transparent' }}
    >
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-12 px-6 lg:grid-cols-12 lg:gap-10">
        {/* Left: Crisp Copy & CTAs */}
        <div className="pointer-events-auto lg:col-span-6">
          <h1 className="font-display text-5xl font-bold leading-[0.98] tracking-tight text-[#11111F] sm:text-6xl xl:text-7xl">
            {profile.headline}
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-[#4A4A5E] sm:text-lg">
            {profile.intro}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={handleToggleDeck}
              aria-pressed={isDocked}
              className="inline-flex items-center gap-2.5 rounded-[10px] border-2 border-[#11111F] bg-[#11111F] px-6 py-3.5 font-display text-sm font-bold uppercase tracking-wider text-[#F4F1EA] shadow-[4px_4px_0_#FFD426] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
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
              className="inline-flex items-center gap-2 rounded-[10px] border-2 border-[#11111F] bg-white px-5 py-3.5 font-display text-sm font-bold uppercase tracking-wider text-[#11111F] brutal-shadow transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
            >
              <Package className="h-4 w-4" />
              More Bay
            </button>
          </div>

          {/* Subtle scroll-to-explore cue */}
          <div className="mt-8 inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-widest text-[#11111F]/70">
            <ArrowDown className="h-3.5 w-3.5 animate-bounce motion-reduce:animate-none" />
            <span>Scroll to explore</span>
          </div>
        </div>
      </div>
    </section>
  );
}
