import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Island open/close controller (v4 ticket 04), kept out of App.tsx bulk
 * mirroring useActivitiesOverview (v3-07): the pure-state owner lives here
 * and is consumed by MenuBar (desktop) / MobileShell (mobile home header).
 * - `enabled` mirrors the overview power-phase gate: callers pass
 *   `powerPhase === 'desktop'`; leaving the desktop phase closes it.
 * - Close paths: pill toggle (caller), Esc, outside pointerdown, and
 *   activity launch (panel calls `closeIsland` first). Every close
 *   returns focus to the pill.
 * - Open moves focus into the panel (first focusable, else container).
 */
export function useIsland(args: { enabled?: boolean } = {}) {
  const enabled = args.enabled ?? true;
  const [islandOpen, setIslandOpen] = useState(false);
  const pillRef = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);

  const closeIsland = useCallback(() => {
    setIslandOpen(false);
    pillRef.current?.focus();
  }, []);

  const openIsland = useCallback(() => {
    if (enabled) setIslandOpen(true);
  }, [enabled]);

  const toggleIsland = useCallback(() => {
    setIslandOpen((v) => {
      if (!v && !enabled) return v;
      if (v) pillRef.current?.focus();
      return !v;
    });
  }, [enabled]);

  // Power-phase gate (overview precedent): leaving desktop closes it.
  useEffect(() => {
    if (!enabled) setIslandOpen(false);
  }, [enabled]);

  // Esc + outside pointerdown close; both return focus to the pill.
  useEffect(() => {
    if (!islandOpen) return;
    function onPointerDown(e: PointerEvent) {
      const target = e.target as Node;
      if (panelRef.current?.contains(target)) return;
      if (pillRef.current?.contains(target)) return; // pill toggle handles it
      closeIsland();
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') closeIsland();
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [islandOpen, closeIsland]);

  // Focus into the panel on open: first focusable control, else container.
  useEffect(() => {
    if (!islandOpen) return;
    const panel = panelRef.current;
    if (!panel) return;
    const first = panel.querySelector<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    (first ?? panel).focus();
  }, [islandOpen]);

  return { islandOpen, openIsland, closeIsland, toggleIsland, pillRef, panelRef };
}
