import { useCallback, useRef, useState } from 'react';
import type { AppId } from '../apps/registry';
import type { WindowAction, WindowManagerState } from './windowManager';
import {
  desktopIconSelector,
  dockIconSelector,
  measureElementCenter,
  type Point,
} from './motion';

/**
 * Terminal seams + launch-origin / fade-close wiring (extracted from
 * App.tsx, v3 ticket 07; behavior preserved exactly). Owns:
 * - launch origins: center of the icon a window was launched from
 *   (desktop/dock), measured before mount so open/restore can grow from
 *   that point; null when unmeasured -> fallback.
 * - pending terminal-originated fade-close (v3, repointed from the v2
 *   travel-close seam): the target WindowFrame fades+scales in place,
 *   then settles this request and dispatches the real close.
 *   Reopening/focusing the app clears it, cancelling the pending fade.
 * - the TerminalSeams callbacks (open/close/closeSelf) dispatching the
 *   real window manager / mobile sheet per shell, with fade-close on
 *   desktop. Ids are the closed AppId union at this boundary; the shell
 *   validates raw input against the registry before any seam is called.
 */
export function useTerminalSeams(args: {
  dispatch: (action: WindowAction) => void;
  windowManagerState: WindowManagerState;
  isMobileRef: { current: boolean };
  mobileActiveAppId: AppId | null;
  openMobileApp: (id: AppId) => void;
  closeMobileSheet: () => void;
}) {
  const { dispatch, windowManagerState, isMobileRef, mobileActiveAppId, openMobileApp, closeMobileSheet } = args;

  const [launchOrigins, setLaunchOrigins] = useState<Partial<Record<AppId, Point | null>>>({});
  const [fadeClose, setFadeClose] = useState<{ appId: AppId; nonce: number } | null>(null);
  const fadeCloseNonce = useRef(0);

  const clearFadeClose = useCallback(() => setFadeClose(null), []);
  const cancelFadeClose = useCallback((id: AppId) => {
    setFadeClose((prev) => (prev?.appId === id ? null : prev));
  }, []);
  const recordLaunchOrigin = useCallback((id: AppId, point: Point | null) => {
    setLaunchOrigins((prev) => ({ ...prev, [id]: point }));
  }, []);
  /** Fresh-boot reset leg: forget launch origins and any pending fade. */
  const resetLaunchOriginsAndFadeClose = useCallback(() => {
    setLaunchOrigins({});
    setFadeClose(null);
  }, []);

  const openApp = useCallback((id: AppId, source?: 'dock' | 'desktop', originPoint?: Point | null) => {
    cancelFadeClose(id);
    const point = originPoint !== undefined
      ? originPoint
      : source === 'desktop'
        ? measureElementCenter(desktopIconSelector(id))
        : source === 'dock'
          ? measureElementCenter(dockIconSelector(id))
          : null;
    recordLaunchOrigin(id, point);
    dispatch({ type: 'open', appId: id });
  }, [dispatch, cancelFadeClose, recordLaunchOrigin]);

  // Request a terminal-originated fade-close (repoints the v2 travel-close
  // seam to the v3 fade); the fade needs no origin point.
  // Non-open windows (closed/minimized) close immediately as before.
  const requestFadeClose = useCallback((id: AppId) => {
    if (windowManagerState.windows[id]?.status !== 'open') {
      dispatch({ type: 'close', appId: id });
      return;
    }
    fadeCloseNonce.current += 1;
    setFadeClose({ appId: id, nonce: fadeCloseNonce.current });
  }, [dispatch, windowManagerState]);

  const terminalOpenApp = useCallback((id: AppId, originPoint?: Point | null) => {
    if (isMobileRef.current) openMobileApp(id);
    else openApp(id, undefined, originPoint);
  }, [openApp, openMobileApp, isMobileRef]);
  // Seam API is internal: the external TerminalSeams.closeApp signature
  // (id, originPoint?) is unchanged for terminalShell handlers, which may
  // pass an origin this wrapper simply does not forward to the fade.
  const terminalCloseApp = useCallback((id: AppId) => {
    if (isMobileRef.current) {
      if (mobileActiveAppId === id) closeMobileSheet();
    } else requestFadeClose(id);
  }, [mobileActiveAppId, closeMobileSheet, requestFadeClose, isMobileRef]);
  const terminalCloseSelf = useCallback(() => {
    if (isMobileRef.current) closeMobileSheet();
    else requestFadeClose('terminal');
  }, [closeMobileSheet, requestFadeClose, isMobileRef]);

  // v2 ticket 06 crossing: the session belongs to neither shell alone — it
  // resets only when the terminal is closed in BOTH shells. A breakpoint
  // excursion (sheet open -> desktop closed underneath, or vice versa)
  // must not wipe lines/history; returning restores the other shell's state.
  const terminalSessionStatus = mobileActiveAppId === 'terminal'
    ? 'open' as const
    : (windowManagerState.windows['terminal']?.status ?? 'closed');

  return {
    launchOrigins,
    recordLaunchOrigin,
    resetLaunchOriginsAndFadeClose,
    fadeClose,
    clearFadeClose,
    cancelFadeClose,
    openApp,
    requestFadeClose,
    terminalOpenApp,
    terminalCloseApp,
    terminalCloseSelf,
    terminalSessionStatus,
  };
}
