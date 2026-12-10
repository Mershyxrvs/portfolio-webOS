import { useCallback, useEffect, useState } from 'react';
import { APPS, type AppId } from '../apps/registry';
import type { OverviewPreview } from '../components/ActivitiesOverview';
import type { WindowAction, WindowManagerState } from './windowManager';
import { dockIconSelector, measureElementCenter } from './motion';
import type { PowerPhase } from './usePowerSequence';

/**
 * Activities overview controller (extracted from App.tsx, v3 ticket 07;
 * behavior preserved exactly): open state, the desktop-phase/
 * desktop-viewport gating, the Super/Meta toggle, the top-left hot
 * corner, preview derivation (every open or minimized window exactly
 * once, closed apps excluded), and the select handler (minimized ->
 * restore from dock origin, open -> focus, then close the overview).
 */
export function useActivitiesOverview(args: {
  powerPhase: PowerPhase;
  isMobile: boolean;
  windowManagerState: WindowManagerState;
  dispatch: (action: WindowAction) => void;
  cancelFadeClose: (id: AppId) => void;
  recordLaunchOrigin: (id: AppId, point: import('./motion').Point | null) => void;
}) {
  const { powerPhase, isMobile, windowManagerState, dispatch, cancelFadeClose, recordLaunchOrigin } = args;

  const [overviewOpen, setOverviewOpen] = useState(false);

  const closeOverview = useCallback(() => setOverviewOpen(false), []);
  // Desktop-phase/viewport gating at the trigger itself (v4-02: the lock
  // overlay covers the desktop, but programmatic/late events while locked
  // must still be no-ops rather than queueing an overview for unlock).
  const openOverview = useCallback(() => {
    if (powerPhase === 'desktop' && !isMobile) setOverviewOpen(true);
  }, [powerPhase, isMobile]);
  const toggleOverview = useCallback(() => {
    if (powerPhase === 'desktop' && !isMobile) setOverviewOpen((v) => !v);
  }, [powerPhase, isMobile]);

  // Overview is desktop-phase desktop-viewport only: leaving either closes
  // it rather than letting it reappear when the desktop returns.
  useEffect(() => {
    if (powerPhase !== 'desktop' || isMobile) setOverviewOpen(false);
  }, [powerPhase, isMobile]);

  // Super/Meta key toggles the Activities overview (desktop phase/viewport only).
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== 'Meta') return;
      if (powerPhase !== 'desktop' || isMobile) return;
      setOverviewOpen((v) => !v);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [powerPhase, isMobile]);

  const overviewPreviews: OverviewPreview[] = APPS.flatMap((app) => {
    const win = windowManagerState.windows[app.id];
    return win && (win.status === 'open' || win.status === 'minimized') ? [{ app, win }] : [];
  });

  const selectOverviewPreview = useCallback(
    (id: AppId) => {
      cancelFadeClose(id);
      const win = windowManagerState.windows[id];
      if (win?.status === 'minimized') {
        recordLaunchOrigin(id, measureElementCenter(dockIconSelector(id)));
        dispatch({ type: 'restore', appId: id });
      } else if (win?.status === 'open') {
        dispatch({ type: 'focus', appId: id });
      }
      setOverviewOpen(false);
    },
    [dispatch, windowManagerState, cancelFadeClose, recordLaunchOrigin],
  );

  return {
    overviewOpen,
    closeOverview,
    openOverview,
    toggleOverview,
    onHotCornerEnter: openOverview,
    overviewPreviews,
    selectOverviewPreview,
  };
}
