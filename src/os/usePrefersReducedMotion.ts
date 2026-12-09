import { useEffect, useState } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

function currentPrefersReducedMotion(): boolean {
  try {
    return typeof window.matchMedia === 'function' && window.matchMedia(QUERY).matches;
  } catch {
    return false;
  }
}

/**
 * Shared live `prefers-reduced-motion` hook (App shell + Dock).
 * Reads the current value on mount and follows changes.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(currentPrefersReducedMotion);

  useEffect(() => {
    let mql: MediaQueryList;
    try {
      if (typeof window.matchMedia !== 'function') return;
      mql = window.matchMedia(QUERY);
    } catch {
      return;
    }
    setReduced(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mql.addEventListener?.('change', onChange);
    mql.addListener?.(onChange);
    return () => {
      mql.removeEventListener?.('change', onChange);
      mql.removeListener?.(onChange);
    };
  }, []);

  return reduced;
}
