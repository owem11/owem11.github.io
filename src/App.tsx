import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Check, Copy, Github, Mail } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { HeroOverlay } from './components/HeroOverlay';
import { ProjectSection } from './components/ProjectSection';
import { StageCanvas } from './three/StageCanvas';
import { refreshScreenTexturesIfNeeded } from './three/cartridgeTextures';
import {
  applySlotDomHidden,
  applySlotDomSettled,
  getJumpProgress,
  getSlotUnifiedU,
  resetScrollState,
  scrollState,
  triggerScrollJumpSnap,
} from './three/scrollStore';
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext';
import { profile } from './data/profile';
import { MORE_CARTRIDGE_META, getFeaturedProjects } from './data/projects';

gsap.registerPlugin(ScrollTrigger);

function PortfolioShell() {
  const {
    activeSectionId,
    setActiveSectionId,
    setIsStageVisible,
    registerScrollHandler,
  } = usePortfolio();

  const [copiedEmail, setCopiedEmail] = useState(false);
  const lenisRef = useRef<Lenis | null>(null);
  const stageVisibleRef = useRef(true);
  const activeIdRef = useRef('hero');
  const wrapRefs = useRef<Array<HTMLDivElement | null>>([]);
  const clipRefs = useRef<Array<HTMLDivElement | null>>([]);
  const scaleRefs = useRef<Array<HTMLDivElement | null>>([]);
  const pinTriggersRef = useRef<Array<ScrollTrigger | null>>([]);
  const approachTriggersRef = useRef<Array<ScrollTrigger | null>>([]);

  const featuredProjects = useMemo(() => getFeaturedProjects(), []);
  const deckSlots = useMemo(
    () => [...featuredProjects, MORE_CARTRIDGE_META],
    [featuredProjects],
  );

  const syncStageVisibility = useRef((nextVisible: boolean) => {
    if (stageVisibleRef.current !== nextVisible) {
      stageVisibleRef.current = nextVisible;
      setIsStageVisible(nextVisible);
    }
  });
  syncStageVisibility.current = (nextVisible: boolean) => {
    if (stageVisibleRef.current !== nextVisible) {
      stageVisibleRef.current = nextVisible;
      setIsStageVisible(nextVisible);
    }
  };

  const syncActiveSectionId = useRef((nextId: string) => {
    if (activeIdRef.current !== nextId) {
      activeIdRef.current = nextId;
      setActiveSectionId(nextId);
    }
  });
  syncActiveSectionId.current = (nextId: string) => {
    if (activeIdRef.current !== nextId) {
      activeIdRef.current = nextId;
      setActiveSectionId(nextId);
    }
  };

  useEffect(() => {
    resetScrollState(deckSlots.length);
    syncStageVisibility.current(true);

    deckSlots.forEach((slot, i) => {
      scrollState.slotDomHandles[i] = {
        wrapEl: wrapRefs.current[i],
        clipEl: clipRefs.current[i],
        scaleEl: scaleRefs.current[i],
        color: slot.color,
      };
      applySlotDomHidden(scrollState.slotDomHandles[i]);
    });

    const lenis = new Lenis({
      lerp: 0.11,
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    const syncAllFromTriggers = () => {
      const vh = window.innerHeight || 1;
      const scrollY = window.scrollY;
      const jumpIdx = scrollState.selectedJumpIndex;

      if (jumpIdx !== null) {
        const jt = getJumpProgress();
        deckSlots.forEach((_, idx) => {
          const handle = scrollState.slotDomHandles[idx];
          if (idx !== jumpIdx || jt < 0.5) {
            applySlotDomHidden(handle);
          } else if (jt >= 0.9) {
            applySlotDomSettled(handle);
          }
        });
        syncActiveSectionId.current(deckSlots[jumpIdx].id);
        syncStageVisibility.current(true);
        return;
      }

      let anyAnimating = false;
      let anyGapVisible = false;
      let chosenActive = 'hero';

      const heroEl = document.getElementById('hero');
      const heroRect = heroEl?.getBoundingClientRect();
      const heroVisible = heroRect ? heroRect.bottom > 0 : scrollY < vh;

      for (let i = 0; i < deckSlots.length; i += 1) {
        const aTrig = approachTriggersRef.current[i];
        const pTrig = pinTriggersRef.current[i];
        scrollState.approachProgresses[i] = aTrig ? aTrig.progress : 0;
        scrollState.slotProgresses[i] = pTrig ? pTrig.progress : 0;

        const u = getSlotUnifiedU(i);
        const handle = scrollState.slotDomHandles[i];

        if (u > 0 && u < 0.92) {
          anyAnimating = true;
        }

        // Enforce outer bounds (0.50 <= u < 0.90 is owned imperatively by SceneController)
        if (u < 0.5) {
          applySlotDomHidden(handle);
        } else if (u >= 0.9) {
          applySlotDomSettled(handle);
        }

        // Check exit gap between previous opaque section and this wrapper
        const wrapEl = wrapRefs.current[i];
        if (wrapEl && i > 0) {
          const prevWrap = wrapRefs.current[i - 1];
          const rect = wrapEl.getBoundingClientRect();
          const prevRect = prevWrap?.getBoundingClientRect();
          if (rect.top > 0 && prevRect && prevRect.bottom < vh) {
            anyGapVisible = true;
          }
        }

        if (u >= 0.3) {
          chosenActive = deckSlots[i].id;
        }
      }

      const contactEl = document.getElementById('contact');
      const contactRect = contactEl?.getBoundingClientRect();
      const contactFills = contactRect ? contactRect.top <= 0 && contactRect.bottom >= vh : false;
      if (contactRect && contactRect.top <= vh * 0.45) {
        chosenActive = 'contact';
      }

      const firstApproachStart = approachTriggersRef.current[0]?.start ?? vh;
      if (scrollY < firstApproachStart && chosenActive !== 'contact') {
        chosenActive = 'hero';
      }

      syncActiveSectionId.current(chosenActive);

      const stageNeeded = !contactFills && (heroVisible || anyAnimating || anyGapVisible);
      syncStageVisibility.current(stageNeeded);
    };

    const clearJumpState = () => {
      if (scrollState.selectedJumpIndex !== null) {
        scrollState.selectedJumpIndex = null;
        syncAllFromTriggers();
      }
    };

    const onKeyInterrupt = (e: KeyboardEvent) => {
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key)) {
        clearJumpState();
      }
    };

    window.addEventListener('wheel', clearJumpState, { passive: true });
    window.addEventListener('touchstart', clearJumpState, { passive: true });
    window.addEventListener('keydown', onKeyInterrupt);

    const onLenisScroll = () => {
      ScrollTrigger.update();
      if (scrollState.selectedJumpIndex !== null) {
        syncAllFromTriggers();
      }
    };
    lenis.on('scroll', onLenisScroll);

    const updateLenis = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(updateLenis);
    gsap.ticker.lagSmoothing(0);

    registerScrollHandler((sectionId: string) => {
      triggerScrollJumpSnap(4);

      if (sectionId === 'hero') {
        scrollState.selectedJumpIndex = null;
        syncStageVisibility.current(true);
        lenis.scrollTo(0, {
          duration: 0.7,
          onComplete: syncAllFromTriggers,
        });
        return;
      }

      if (sectionId === 'contact') {
        scrollState.selectedJumpIndex = null;
        const contactEl = document.getElementById('contact');
        if (contactEl) {
          lenis.scrollTo(contactEl, {
            offset: 0,
            duration: 0.7,
            onComplete: syncAllFromTriggers,
          });
        }
        return;
      }

      const slotIdx = deckSlots.findIndex((s) => s.id === sectionId);
      const targetTrig = slotIdx >= 0 ? pinTriggersRef.current[slotIdx] : null;
      if (slotIdx >= 0 && targetTrig) {
        const targetY = Math.max(0, targetTrig.end - 2);
        const startY = window.scrollY;
        if (Math.abs(targetY - startY) < 4) {
          scrollState.selectedJumpIndex = null;
          syncAllFromTriggers();
          return;
        }
        scrollState.selectedJumpIndex = slotIdx;
        scrollState.jumpStartY = startY;
        scrollState.jumpTargetY = targetY;
        syncStageVisibility.current(true);
        syncAllFromTriggers();

        lenis.scrollTo(targetY, {
          duration: 0.7,
          onComplete: () => {
            scrollState.selectedJumpIndex = null;
            syncAllFromTriggers();
          },
        });
      }
    });

    const ctx = gsap.context(() => {
      const heroEl = document.getElementById('hero');
      if (heroEl) {
        ScrollTrigger.create({
          trigger: heroEl,
          start: 'top top',
          end: 'bottom top',
          onUpdate: (self) => {
            scrollState.heroProgress = self.progress;
            syncAllFromTriggers();
          },
        });
      }

      deckSlots.forEach((_, i) => {
        const wrapEl = wrapRefs.current[i];
        if (!wrapEl) return;

        // 1. Non-pinned Approach Trigger: starts lifting as previous section leaves 40%
        const approachTrig = ScrollTrigger.create({
          trigger: wrapEl,
          start: 'top 60%',
          end: 'top top',
          onUpdate: (self) => {
            scrollState.approachProgresses[i] = self.progress;
            syncAllFromTriggers();
          },
          onEnter: () => syncAllFromTriggers(),
          onLeave: () => syncAllFromTriggers(),
          onEnterBack: () => syncAllFromTriggers(),
          onLeaveBack: () => syncAllFromTriggers(),
        });
        approachTriggersRef.current[i] = approachTrig;

        // 2. Pinned Trigger (0.65 * vh) — continuous curve, hard flat-lock, zero hold plateau
        const pinTrig = ScrollTrigger.create({
          trigger: wrapEl,
          start: 'top top',
          end: () => `+=${Math.round(window.innerHeight * 0.65)}`,
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          onUpdate: (self) => {
            scrollState.slotProgresses[i] = self.progress;
            syncAllFromTriggers();
          },
          onEnter: () => syncAllFromTriggers(),
          onLeave: () => syncAllFromTriggers(),
          onEnterBack: () => syncAllFromTriggers(),
          onLeaveBack: () => syncAllFromTriggers(),
        });
        pinTriggersRef.current[i] = pinTrig;
      });
    });

    let resizeTimer = 0;
    const handleResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        refreshScreenTexturesIfNeeded(window.innerWidth);
        ScrollTrigger.refresh();
        syncAllFromTriggers();
      }, 150);
    };
    window.addEventListener('resize', handleResize);

    ScrollTrigger.refresh();
    syncAllFromTriggers();

    return () => {
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('wheel', clearJumpState);
      window.removeEventListener('touchstart', clearJumpState);
      window.removeEventListener('keydown', onKeyInterrupt);
      registerScrollHandler(null);
      pinTriggersRef.current = [];
      approachTriggersRef.current = [];
      ctx.revert();
      gsap.ticker.remove(updateLenis);
      lenis.off('scroll', onLenisScroll);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [deckSlots, registerScrollHandler]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      setCopiedEmail(false);
    }
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F4F1EA] text-[#11111F]">
      <StageCanvas />
      <Navbar />

      <main className="pointer-events-none relative z-10">
        <HeroOverlay />

        {/* Pinned slots: wrapRef -> clipRef -> scaleRef -> ProjectSection */}
        {deckSlots.map((slot, index) => {
          const isMoreBay = slot.id === MORE_CARTRIDGE_META.id;
          const isSimActive = activeSectionId === slot.id;
          return (
            <div
              key={slot.id}
              ref={(el) => {
                wrapRefs.current[index] = el;
              }}
              className="pointer-events-none relative z-10 min-h-screen bg-transparent"
            >
              <div
                ref={(el) => {
                  clipRefs.current[index] = el;
                }}
                className="pointer-events-none w-full"
                style={{ opacity: 0, visibility: 'hidden' }}
              >
                <div
                  ref={(el) => {
                    scaleRefs.current[index] = el;
                  }}
                  className="w-full"
                >
                  {isMoreBay ? (
                    <ProjectSection
                      project={MORE_CARTRIDGE_META}
                      index={index}
                      isActive={isSimActive}
                      slotLabel="OVERFLOW BOX"
                    />
                  ) : (
                    <ProjectSection
                      project={slot}
                      index={index}
                      isActive={isSimActive}
                    />
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </main>

      {/* Footer / Contact */}
      <footer
        id="contact"
        className="pointer-events-auto relative z-10 scroll-mt-0 border-t-2 border-[#11111F] bg-[#11111F] py-16 text-[#F4F1EA]"
      >
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-8 px-6 md:flex-row md:items-center">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#FFD426]">
              Ready to plug in
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Let&apos;s build something sharp.
            </h2>
            <p className="mt-2 max-w-md text-sm text-[#F4F1EA]/70">
              {profile.name} · {profile.role} · {profile.location}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex items-center gap-2 rounded-[8px] border-2 border-[#F4F1EA] bg-[#FFD426] px-4 py-2.5 font-mono text-xs font-bold text-[#11111F] transition-transform hover:-translate-y-0.5 cursor-pointer"
            >
              {copiedEmail ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Email Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Email
                </>
              )}
            </button>
            <a
              href={`mailto:${profile.email}`}
              className="inline-flex items-center gap-2 rounded-[8px] border-2 border-[#353554] bg-[#1A1A2E] px-4 py-2.5 font-mono text-xs font-bold text-[#F4F1EA] hover:border-[#F4F1EA]"
            >
              <Mail className="h-3.5 w-3.5" />
              Email
            </a>
            <a
              href={profile.links.github}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-[8px] border-2 border-[#353554] bg-[#1A1A2E] px-4 py-2.5 font-mono text-xs font-bold text-[#F4F1EA] hover:border-[#F4F1EA]"
            >
              <Github className="h-3.5 w-3.5" />
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function App() {
  return (
    <PortfolioProvider>
      <PortfolioShell />
    </PortfolioProvider>
  );
}

export default App;
