import { useEffect, useState } from 'react';
import type { AppId } from '../apps/registry';

/** Below this viewport width (CSS px) the phone shell replaces the desktop. */
export const MOBILE_BREAKPOINT_PX = 768;

export type Presentation = 'mobile' | 'desktop';

export function isMobileWidth(width: number): boolean {
  return width < MOBILE_BREAKPOINT_PX;
}

export function presentationForWidth(width: number): Presentation {
  return isMobileWidth(width) ? 'mobile' : 'desktop';
}

/**
 * Mobile presentation state, kept separate from the desktop window-manager
 * state: opening/closing a sheet on mobile never opens/closes a desktop
 * window, so crossing the breakpoint in either direction preserves the
 * desktop windows underneath exactly as they were.
 */
export interface MobileSheetState {
  activeAppId: AppId | null;
}

export type MobileSheetAction =
  | { type: 'open'; appId: string }
  | { type: 'close' };

export function reduceMobileSheet(
  state: MobileSheetState,
  action: MobileSheetAction,
  appIds: readonly string[],
): MobileSheetState {
  switch (action.type) {
    case 'open':
      if (!appIds.includes(action.appId)) return state;
      if (state.activeAppId === action.appId) return state;
      return { activeAppId: action.appId as AppId };
    case 'close':
      if (state.activeAppId === null) return state;
      return { activeAppId: null };
    default:
      return state;
  }
}

/**
 * Minimum desktop width where the recruiter widget has room to float beside
 * the centered About window. Below this the centered 640px window and a
 * 288px card would overlap, so the widget renders as a separate compact bar
 * in the desktop area instead (never inside the About window body).
 */
export const RECRUITER_WIDGET_BESIDE_MIN_WIDTH = 1280;

const MOBILE_QUERY = `(max-width: ${MOBILE_BREAKPOINT_PX - 1}px)`;

function currentIsMobile(): boolean {
  if (typeof window === 'undefined') return false;
  let byQuery = false;
  try {
    if (typeof window.matchMedia === 'function') {
      byQuery = window.matchMedia(MOBILE_QUERY).matches;
    }
  } catch {
    byQuery = false;
  }
  // Either signal may be the truthful one (real browsers agree; embedded
  // webviews/test doubles sometimes only provide one of them).
  return byQuery || isMobileWidth(window.innerWidth || 0);
}

/** True below the mobile breakpoint; updates on resize/orientation change. */
export function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(currentIsMobile);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let mql: MediaQueryList | null = null;
    try {
      if (typeof window.matchMedia === 'function') mql = window.matchMedia(MOBILE_QUERY);
    } catch {
      mql = null;
    }
    const update = () => setIsMobile(currentIsMobile());
    update();
    mql?.addEventListener?.('change', update);
    window.addEventListener('resize', update);
    return () => {
      mql?.removeEventListener?.('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return isMobile;
}

/**
 * Live viewport width (CSS px), for layout decisions that need more than the
 * mobile boolean. Reads window.innerWidth directly (not matchMedia) so simple
 * test doubles still work, and follows resize like useIsMobileViewport.
 */
export function useViewportWidth(): number {
  const [width, setWidth] = useState<number>(() =>
    typeof window !== 'undefined' && window.innerWidth ? window.innerWidth : 1280,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const update = () => setWidth(window.innerWidth || 1280);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  return width;
}
