import { useCallback, useEffect, useState } from 'react';
import {
  createInitialWindowState,
  windowReducer,
  type WindowAction,
  type WindowManagerState,
} from './windowManager';

export function viewportSize(): { width: number; height: number } {
  return {
    width: typeof window !== 'undefined' && window.innerWidth ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' && window.innerHeight ? window.innerHeight : 800,
  };
}

/**
 * Desktop window-manager state hook (extracted from App.tsx, code-review #6):
 * owns the reducer state, fresh-boot reset, and re-clamping of all window
 * geometry whenever the viewport is resized.
 */
export function useWindowManager(
  appIds: readonly string[],
  defaultAppId: string,
): {
  windowManagerState: WindowManagerState;
  dispatch: (action: WindowAction) => void;
  resetWindowManager: () => void;
} {
  const [windowManagerState, setWindowManagerState] = useState<WindowManagerState>(() =>
    createInitialWindowState([...appIds], { viewport: viewportSize(), defaultAppId }),
  );

  const dispatch = useCallback((action: WindowAction) => {
    setWindowManagerState((prev) => windowReducer(prev, action));
  }, []);

  const resetWindowManager = useCallback(() => {
    setWindowManagerState(
      createInitialWindowState([...appIds], { viewport: viewportSize(), defaultAppId }),
    );
  }, [appIds, defaultAppId]);

  // Keep every window reachable when the viewport shrinks/grows.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => dispatch({ type: 'viewportResize', viewport: viewportSize() });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [dispatch]);

  return { windowManagerState, dispatch, resetWindowManager };
}
