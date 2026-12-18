import { useCallback, useEffect, useState } from 'react';
import {
  createInitialWindowState,
  windowReducer,
  type HomeLayout,
  type WindowAction,
  type WindowManagerState,
  type WindowSizeSpec,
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
 *
 * `sizes` carries the per-app default/minimum sizes declared by the app
 * registry. `resetWindowManager(appId?)` rebuilds the designed home layout
 * (About unless another app is passed) so session-only geometry is discarded
 * on a fresh boot or a deep-link landing.
 */
export function useWindowManager(
  appIds: readonly string[],
  defaultAppId: string,
  sizes?: Record<string, WindowSizeSpec>,
  homeLayout?: HomeLayout,
): {
  windowManagerState: WindowManagerState;
  dispatch: (action: WindowAction) => void;
  resetWindowManager: (appId?: string) => void;
} {
  const [windowManagerState, setWindowManagerState] = useState<WindowManagerState>(() =>
    createInitialWindowState([...appIds], {
      viewport: viewportSize(),
      defaultAppId,
      sizes,
      homeLayout,
    }),
  );

  const dispatch = useCallback((action: WindowAction) => {
    setWindowManagerState((prev) => windowReducer(prev, action));
  }, []);

  // A reset with no app id rebuilds the designed home composition; a reset
  // with an app id is a deep-link landing that opens only that app.
  const resetWindowManager = useCallback(
    (appId?: string) => {
      setWindowManagerState(
        createInitialWindowState([...appIds], {
          viewport: viewportSize(),
          defaultAppId: appId ?? defaultAppId,
          sizes,
          homeLayout: appId === undefined ? homeLayout : undefined,
        }),
      );
    },
    [appIds, defaultAppId, sizes, homeLayout],
  );

  // Keep every window reachable when the viewport shrinks/grows.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => dispatch({ type: 'viewportResize', viewport: viewportSize() });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [dispatch]);

  return { windowManagerState, dispatch, resetWindowManager };
}
