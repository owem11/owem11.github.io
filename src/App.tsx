import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Navbar } from './components/Navbar';
import { HeroOverlay } from './components/HeroOverlay';
import { ProjectSection } from './components/ProjectSection';
import { CartridgeInspectBar } from './components/CartridgeInspectBar';
import { Footer } from './components/Footer';
import { SimulatorHost } from './simulators';
import { StageCanvas } from './three/StageCanvas';
import { refreshScreenTexturesIfNeeded } from './three/cartridgeTextures';
import {
  JUMP_DURATION_MS,
  applySlotDomHidden,
  applySlotDomSettled,
  clamp01,
  hasPendingCardSpin,
  isCardShowingFront,
  resetScrollState,
  scrollState,
  triggerScrollJumpSnap,
  type InspectUiState,
} from './three/scrollStore';
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext';
import { MORE_CARTRIDGE_META, getFeaturedProjects } from './data/projects';

gsap.registerPlugin(ScrollTrigger);

function PortfolioShell() {
  const {
    activeSectionId,
    setActiveSectionId,
    isDocked,
    setIsDocked,
    setIsStageVisible,
    registerScrollHandler,
  } = usePortfolio();

  const [, setHydrated] = useState(0);
  const [inspectUi, setInspectUi] = useState<InspectUiState>({
    visible: false,
    isFlippedBack: false,
    slotLabel: '',
  });
  const lenisRef = useRef<Lenis | null>(null);
  const stageVisibleRef = useRef(true);
  const activeIdRef = useRef('hero');
  const isDockedRef = useRef(isDocked);
  isDockedRef.current = isDocked;

  const wrapRefs = useRef<Array<HTMLDivElement | null>>([]);
  const clipRefs = useRef<Array<HTMLDivElement | null>>([]);
  const scaleRefs = useRef<Array<HTMLDivElement | null>>([]);
  const pinTriggersRef = useRef<Array<ScrollTrigger | null>>([]);
  const approachTriggersRef = useRef<Array<ScrollTrigger | null>>([]);
  const footerBackdropRef = useRef<HTMLDivElement | null>(null);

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

  const syncDockedState = useRef((nextDocked: boolean) => {
    if (isDockedRef.current !== nextDocked) {
      isDockedRef.current = nextDocked;
      setIsDocked(nextDocked);
    }
  });
  syncDockedState.current = (nextDocked: boolean) => {
    if (isDockedRef.current !== nextDocked) {
      isDockedRef.current = nextDocked;
      setIsDocked(nextDocked);
    }
  };

  useEffect(() => {
    resetScrollState(deckSlots.length);
    syncStageVisibility.current(true);
    setHydrated((v) => v + 1);
    scrollState.onInspectUiChange = (nextState) => {
      setInspectUi(nextState);
    };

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

    const getUnifiedU = (index: number): number => {
      const slotP = Math.max(0, Math.min(1, scrollState.slotProgresses[index] ?? 0));
      if (slotP > 0) return 0.48 + slotP * 0.52;
      const appP = Math.max(0, Math.min(1, scrollState.approachProgresses[index] ?? 0));
      return appP * 0.48;
    };

    const syncAllFromTriggers = () => {
      // Strictly ignore ALL ScrollTrigger sync while a direct jump sequence is active
      if (scrollState.selectedJumpIndex !== null) return;

      const vh = window.innerHeight || 1;
      const scrollY = window.scrollY;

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

        const u = getUnifiedU(i);
        const handle = scrollState.slotDomHandles[i];

        if (u > 0 && u < 0.92) {
          anyAnimating = true;
        }

        if (u < 0.78) {
          applySlotDomHidden(handle);
        } else if (u >= 0.9 && isCardShowingFront()) {
          applySlotDomSettled(handle);
        }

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

      // Scroll-to-dock sync (ref-guarded discrete state update only!)
      if (scrollState.heroProgress > 0.12 && scrollState.userEjectedOnHero) {
        scrollState.userEjectedOnHero = false;
      }
      if (
        !scrollState.userEjectedOnHero &&
        (scrollState.heroProgress > 0.06 || scrollState.activeU > 0) &&
        !isDockedRef.current
      ) {
        syncDockedState.current(true);
      }

      const contactEl = document.getElementById('contact');
      const contactRect = contactEl?.getBoundingClientRect();
      const footerProgress = contactRect
        ? clamp01((vh - contactRect.top) / Math.max(1, vh))
        : 0;
      scrollState.footerProgress = footerProgress;
      const backdropEl = footerBackdropRef.current;
      if (backdropEl) {
        if (contactRect && contactRect.top < vh) {
          backdropEl.style.top = `${Math.max(0, contactRect.top).toFixed(1)}px`;
          backdropEl.style.visibility = 'visible';
        } else {
          backdropEl.style.top = '100vh';
          backdropEl.style.visibility = 'hidden';
        }
      }
      if (contactRect && contactRect.top <= vh * 0.45) {
        chosenActive = 'contact';
      }
      if (footerProgress > 0.02 && !isDockedRef.current) {
        syncDockedState.current(true);
      }

      const firstApproachStart = approachTriggersRef.current[0]?.start ?? vh;
      if (scrollY < firstApproachStart && chosenActive !== 'contact') {
        chosenActive = 'hero';
      }

      syncActiveSectionId.current(chosenActive);

      const stageNeeded =
        heroVisible ||
        footerProgress > 0.02 ||
        anyAnimating ||
        anyGapVisible ||
        hasPendingCardSpin();
      syncStageVisibility.current(stageNeeded);
    };

    const finishJump = (pauseStage: boolean) => {
      scrollState.selectedJumpIndex = null;
      lenis.start();
      ScrollTrigger.update();
      syncAllFromTriggers();
      if (pauseStage) {
        syncStageVisibility.current(false);
      }
    };

    scrollState.onJumpComplete = () => finishJump(true);

    const cancelJump = () => {
      if (scrollState.selectedJumpIndex !== null) {
        finishJump(false);
      }
    };

    const onKeyInterrupt = (e: KeyboardEvent) => {
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key)) {
        cancelJump();
      }
    };

    window.addEventListener('wheel', cancelJump, { passive: true });
    window.addEventListener('touchstart', cancelJump, { passive: true });
    window.addEventListener('keydown', onKeyInterrupt);

    const onLenisScroll = () => {
      if (scrollState.selectedJumpIndex !== null) return;
      ScrollTrigger.update();
      // Keep footerProgress & StageCanvas wake state in sync even past the last pinned slot trigger
      const contactEl = document.getElementById('contact');
      if (contactEl) {
        const vh = window.innerHeight || 1;
        const rect = contactEl.getBoundingClientRect();
        const nextFp = clamp01((vh - rect.top) / Math.max(1, vh));
        if (Math.abs(nextFp - scrollState.footerProgress) > 0.0005) {
          syncAllFromTriggers();
        }
      }
    };
    lenis.on('scroll', onLenisScroll);

    const updateLenis = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(updateLenis);
    gsap.ticker.lagSmoothing(0);

    registerScrollHandler((sectionId: string) => {
      if (sectionId === 'hero') {
        cancelJump();
        syncStageVisibility.current(true);
        lenis.scrollTo(0, {
          duration: 0.6,
          onComplete: syncAllFromTriggers,
        });
        return;
      }

      if (sectionId === 'contact') {
        cancelJump();
        syncDockedState.current(true);
        syncStageVisibility.current(true);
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
        const targetY = Math.round(targetTrig.end - 4);

        // No-op / gentle scroll if already active and settled at this section
        if (activeIdRef.current === sectionId && Math.abs(window.scrollY - targetY) < 40) {
          return;
        }
        if (activeIdRef.current === sectionId && sectionId === 'more') {
          lenis.scrollTo(targetY, { duration: 0.45 });
          return;
        }

        // 1. Synchronously hide EVERY slot overlay so pure #F4F1EA 3D deck is visible frame 1
        deckSlots.forEach((_, idx) => {
          applySlotDomHidden(scrollState.slotDomHandles[idx]);
        });

        // 2. Isolate jump state & start 1200ms timer
        scrollState.userEjectedOnHero = false;
        scrollState.footerProgress = 0;
        if (footerBackdropRef.current) {
          footerBackdropRef.current.style.top = '100vh';
          footerBackdropRef.current.style.visibility = 'hidden';
        }
        scrollState.selectedJumpIndex = slotIdx;
        scrollState.jumpStartTime = performance.now();
        scrollState.jumpDuration = JUMP_DURATION_MS;
        scrollState.cardSpinX = 0;
        scrollState.cardSpinY = 0;
        scrollState.targetSpinX = 0;
        scrollState.targetSpinY = 0;
        scrollState.isDraggingCard = false;
        scrollState.isSpinningCard = false;
        scrollState.settleFlipDeadline = 0;
        scrollState.lastSettlingSlotIndex = -1;
        triggerScrollJumpSnap(3);

        syncDockedState.current(true);
        syncActiveSectionId.current(sectionId);
        syncStageVisibility.current(true);

        // 3. Stop Lenis & teleport scroll position behind hidden overlay
        lenis.stop();
        lenis.scrollTo(targetY, { immediate: true, force: true });
        window.scrollTo(0, targetY);
        ScrollTrigger.update();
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
            if (scrollState.selectedJumpIndex !== null) return;
            scrollState.heroProgress = self.progress;
            syncAllFromTriggers();
          },
        });
      }

      deckSlots.forEach((_, i) => {
        const wrapEl = wrapRefs.current[i];
        if (!wrapEl) return;

        const approachTrig = ScrollTrigger.create({
          trigger: wrapEl,
          start: 'top 60%',
          end: 'top top',
          onUpdate: (self) => {
            if (scrollState.selectedJumpIndex !== null) return;
            scrollState.approachProgresses[i] = self.progress;
            syncAllFromTriggers();
          },
          onEnter: () => {
            if (scrollState.selectedJumpIndex !== null) return;
            syncAllFromTriggers();
          },
          onLeave: () => {
            if (scrollState.selectedJumpIndex !== null) return;
            syncAllFromTriggers();
          },
          onEnterBack: () => {
            if (scrollState.selectedJumpIndex !== null) return;
            syncAllFromTriggers();
          },
          onLeaveBack: () => {
            if (scrollState.selectedJumpIndex !== null) return;
            syncAllFromTriggers();
          },
        });
        approachTriggersRef.current[i] = approachTrig;

        const pinTrig = ScrollTrigger.create({
          trigger: wrapEl,
          start: 'top top',
          end: () => `+=${Math.round(window.innerHeight * 0.65)}`,
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          onUpdate: (self) => {
            if (scrollState.selectedJumpIndex !== null) return;
            scrollState.slotProgresses[i] = self.progress;
            syncAllFromTriggers();
          },
          onEnter: () => {
            if (scrollState.selectedJumpIndex !== null) return;
            syncAllFromTriggers();
          },
          onLeave: () => {
            if (scrollState.selectedJumpIndex !== null) return;
            syncAllFromTriggers();
          },
          onEnterBack: () => {
            if (scrollState.selectedJumpIndex !== null) return;
            syncAllFromTriggers();
          },
          onLeaveBack: () => {
            if (scrollState.selectedJumpIndex !== null) return;
            syncAllFromTriggers();
          },
        });
        pinTriggersRef.current[i] = pinTrig;
      });

      const contactEl = document.getElementById('contact');
      if (contactEl) {
        ScrollTrigger.create({
          trigger: contactEl,
          start: 'top bottom',
          end: 'bottom bottom',
          onUpdate: () => {
            if (scrollState.selectedJumpIndex !== null) return;
            syncAllFromTriggers();
          },
          onEnter: () => {
            if (scrollState.selectedJumpIndex !== null) return;
            syncAllFromTriggers();
          },
          onLeave: () => {
            if (scrollState.selectedJumpIndex !== null) return;
            syncAllFromTriggers();
          },
          onEnterBack: () => {
            if (scrollState.selectedJumpIndex !== null) return;
            syncAllFromTriggers();
          },
          onLeaveBack: () => {
            if (scrollState.selectedJumpIndex !== null) return;
            syncAllFromTriggers();
          },
        });
      }
    });

    let resizeTimer = 0;
    const handleResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        refreshScreenTexturesIfNeeded(
          document.documentElement.clientWidth || window.innerWidth,
          window.innerHeight,
        );
        ScrollTrigger.refresh();
        if (scrollState.selectedJumpIndex === null) {
          syncAllFromTriggers();
        }
      }, 150);
    };
    window.addEventListener('resize', handleResize);

    ScrollTrigger.refresh();
    syncAllFromTriggers();

    return () => {
      scrollState.onJumpComplete = null;
      scrollState.onInspectUiChange = null;
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('wheel', cancelJump);
      window.removeEventListener('touchstart', cancelJump);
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

  return (
    <div className="relative isolate min-h-screen overflow-x-clip bg-[#F4F1EA] text-[#11111F]">
      {/* Dedicated #11111F footer backdrop placed strictly behind StageCanvas */}
      <div
        ref={footerBackdropRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-0 bg-[#11111F]"
        style={{ top: '100vh', visibility: 'hidden' }}
      />
      <StageCanvas />
      <Navbar />

      <main className="pointer-events-none relative z-10">
        <HeroOverlay />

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
                    <section
                      id="more"
                      className="relative z-10 min-h-full min-h-screen w-full bg-[#38BDF8] px-3 pt-24 pb-16 text-[#11111F] sm:px-5 lg:px-7"
                    >
                      <div className="mx-auto w-full max-w-[1720px]">
                        <h2 className="mb-8 text-center font-display text-4xl font-bold tracking-[-0.03em] text-white sm:mb-10 sm:text-5xl lg:text-6xl xl:text-[4.5rem] 2xl:text-[5rem]">
                          More Projects &amp; Archives
                        </h2>
                        <SimulatorHost
                          simKey="more"
                          isActive={isSimActive}
                          accentColor={MORE_CARTRIDGE_META.color}
                        />
                      </div>
                    </section>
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

      <Footer />
      <CartridgeInspectBar state={inspectUi} />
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
