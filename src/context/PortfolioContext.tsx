import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

type ScrollHandler = (sectionId: string) => void;

interface PortfolioContextValue {
  activeSectionId: string;
  setActiveSectionId: (id: string) => void;
  isDocked: boolean;
  setIsDocked: (docked: boolean) => void;
  isStageVisible: boolean;
  setIsStageVisible: (visible: boolean) => void;
  registerScrollHandler: (fn: ScrollHandler | null) => void;
  scrollToSection: (id: string) => void;
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [activeSectionId, setActiveSectionId] = useState<string>('hero');
  const [isDocked, setIsDocked] = useState<boolean>(false);
  const [isStageVisible, setIsStageVisible] = useState<boolean>(true);
  const scrollHandlerRef = useRef<ScrollHandler | null>(null);

  const registerScrollHandler = useCallback((fn: ScrollHandler | null) => {
    scrollHandlerRef.current = fn;
  }, []);

  const scrollToSection = useCallback((id: string) => {
    if (scrollHandlerRef.current) {
      scrollHandlerRef.current(id);
      return;
    }

    setActiveSectionId(id);
    if (id === 'hero') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const value = useMemo<PortfolioContextValue>(
    () => ({
      activeSectionId,
      setActiveSectionId,
      isDocked,
      setIsDocked,
      isStageVisible,
      setIsStageVisible,
      registerScrollHandler,
      scrollToSection,
    }),
    [
      activeSectionId,
      isDocked,
      isStageVisible,
      registerScrollHandler,
      scrollToSection,
    ],
  );

  return (
    <PortfolioContext.Provider value={value}>
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio(): PortfolioContextValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error('usePortfolio must be used inside a PortfolioProvider');
  }
  return ctx;
}
