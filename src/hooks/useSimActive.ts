import { useEffect, useState } from 'react';

function readPageVisible(): boolean {
  if (typeof document === 'undefined') {
    return true;
  }
  return document.visibilityState !== 'hidden' && !document.hidden;
}

/**
 * Combines section active state with browser tab visibility so simulators
 * pause animation frames, intervals, and Web Audio whenever off-screen
 * or backgrounded in another tab.
 */
export function useSimActive(isActive: boolean): boolean {
  const [isPageVisible, setIsPageVisible] = useState<boolean>(readPageVisible);

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const handleVisibilityChange = () => {
      setIsPageVisible(readPageVisible());
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return isActive && isPageVisible;
}
