import { useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { Power } from 'lucide-react';
import { AnimatePresence, motion, type Variants } from 'framer-motion';
import { APPS, APP_IDS, appById, type AppEntry, type AppId } from './apps/registry';
import { reduceMobileSheet, useIsMobileViewport, type MobileSheetState } from './os/mobile';
import { content } from './content/content';
import { persistTheme, readStoredTheme, resolveTheme, toggleTheme, type Theme } from './os/theme';
import { currentDeviceIsLowPower } from './os/lowPower';
import { useWindowManager } from './os/useWindowManager';
import { usePowerSequence, type PowerPhase } from './os/usePowerSequence';
import {
  desktopIconSelector,
  dockIconSelector,
  measureElementCenter,
  useMotionDisabled,
  type Point,
} from './os/motion';
import {
  BootSplash,
  ShutdownLog,
  SHUTDOWN_DURATION_MS,
} from './components/BootSplash';
import { MenuBar } from './components/MenuBar';
import { Dock } from './components/Dock';
import { DesktopIcons } from './components/DesktopIcons';
import { MobileShell } from './components/MobileShell';
import { WindowFrame } from './components/WindowFrame';
import { TerminalProvider } from './apps/terminalContext';
import { AboutDialog } from './components/AboutDialog';
import { Spotlight } from './components/Spotlight';
import { ActivitiesOverview, type OverviewPreview } from './components/ActivitiesOverview';

/** App opened automatically on load: desktop About window / mobile identity-first sheet. */
const DEFAULT_APP_ID: AppId = 'about-me';

export default function App() {
  const isMobile = useIsMobileViewport();
  const isMobileRef = useRef(isMobile);
  useEffect(() => {
    isMobileRef.current = isMobile;
  }, [isMobile]);
  const [theme, setTheme] = useState<Theme>(() =>
    resolveTheme(readStoredTheme()),
  );
  // Low-powered devices (code-review #9): `data-low-power` on <html> reduces
  // glass blur / non-essential animation via CSS; layout is unchanged.
  const [lowPower] = useState(() => currentDeviceIsLowPower());
  // One shared motion gate (v2 code-review #5): reduced-motion OR low-power
  // (via the data-low-power attribute the effect below publishes) disables
  // every JS-paced effect — boot/shutdown/stagger included (ticket 07).
  const motionDisabled = useMotionDisabled();
  const {
    powerPhase,
    bootCycle,
    bootDurationMs,
    skipBoot,
    beginRestart,
    beginShutdown,
    beginPowerOn,
  } = usePowerSequence(motionDisabled, isMobile);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [overviewOpen, setOverviewOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (lowPower) root.dataset.lowPower = 'true';
    else delete root.dataset.lowPower;
    return () => {
      delete root.dataset.lowPower;
    };
  }, [lowPower]);

  const { windowManagerState, dispatch, resetWindowManager } = useWindowManager(APP_IDS, DEFAULT_APP_ID);
  // v2 motion: center of the icon a window was launched from (desktop icon
  // or dock icon), measured before the window mounts so its open/restore
  // transition can grow from that point. Null when unmeasured -> fallback.
  const [launchOrigins, setLaunchOrigins] = useState<Partial<Record<AppId, Point | null>>>({});
  // Pending terminal-originated fade-close (v3, repointed from the v2
  // travel-close seam): the target WindowFrame fades+scales in place, then
  // settles this request and dispatches the real close. Reopening/focusing
  // the app clears it, cancelling the pending fade in the frame.
  const [fadeClose, setFadeClose] = useState<{ appId: AppId; nonce: number } | null>(null);
  const fadeCloseNonce = useRef(0);
  const clearFadeClose = useCallback(() => setFadeClose(null), []);
  const cancelFadeClose = useCallback((id: AppId) => {
    setFadeClose((prev) => (prev?.appId === id ? null : prev));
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
    setLaunchOrigins((prev) => ({ ...prev, [id]: point }));
    dispatch({ type: 'open', appId: id });
  }, [dispatch, cancelFadeClose]);

  // Mobile presentation state, independent of the desktop window manager:
  // crossing the breakpoint neither opens nor closes desktop windows.
  // Identity-first on first mobile load (code-review #8): the About Me
  // sheet starts active, closable to the grid like any other sheet.
  const [mobileSheet, dispatchMobileSheet] = useReducer(
    (state: MobileSheetState, action: Parameters<typeof reduceMobileSheet>[1]) =>
      reduceMobileSheet(state, action, APP_IDS),
    { activeAppId: DEFAULT_APP_ID },
  );
  const mobileActiveApp: AppEntry | null = mobileSheet.activeAppId
    ? (appById(mobileSheet.activeAppId) ?? null)
    : null;
  const openMobileApp = useCallback(
    (id: AppId) => dispatchMobileSheet({ type: 'open', appId: id }),
    [],
  );
  const closeMobileSheet = useCallback(() => dispatchMobileSheet({ type: 'close' }), []);

  // Single content renderer shared by desktop windows and mobile sheets;
  // the app-id -> window-component mapping lives in the app registry.
  const renderAppContent = useCallback((app: AppEntry): ReactNode => {
    const Content = app.Window;
    return <Content />;
  }, []);

  // Title + favicon from the content module.
  useEffect(() => {
    document.title = `${content.identity.name} — ${content.identity.role}`;
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = content.identity.faviconPath;
  }, []);

  // Theme class + persistence of explicit choice.
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = toggleTheme(prev);
      persistTheme(next);
      return next;
    });
  }, []);

  const handleSetTheme = useCallback((next: Theme) => {
    setTheme(next);
    persistTheme(next);
  }, []);

  // Request a terminal-originated fade-close (repoints the v2 travel-close
  // seam to the v3 fade). The originPoint parameter is retained for seam
  // compatibility with TerminalSeams.closeApp; the fade needs no point.
  // Non-open windows (closed/minimized) close immediately as before.
  const requestFadeClose = useCallback((id: AppId, _originPoint?: Point | null) => {
    if (windowManagerState.windows[id]?.status !== 'open') {
      dispatch({ type: 'close', appId: id });
      return;
    }
    fadeCloseNonce.current += 1;
    setFadeClose({ appId: id, nonce: fadeCloseNonce.current });
  }, [dispatch, windowManagerState]);

  // Terminal seams (v2 ticket 04): dispatch the real window manager / mobile
  // sheet and theme. Ids are the closed AppId union at this boundary; the
  // shell validates raw input against the registry and errors helpfully
  // before any seam is called. `exit`/`close terminal` close via the same
  // seams, with fade-close on desktop (v3; TerminalSeams API unchanged).
  const terminalOpenApp = useCallback((id: AppId, originPoint?: Point | null) => {
    if (isMobileRef.current) openMobileApp(id);
    else openApp(id, undefined, originPoint);
  }, [openApp, openMobileApp]);
  const terminalCloseApp = useCallback((id: AppId, originPoint?: Point | null) => {
    if (isMobileRef.current) {
      if (mobileSheet.activeAppId === id) closeMobileSheet();
    } else requestFadeClose(id, originPoint);
  }, [mobileSheet.activeAppId, closeMobileSheet, requestFadeClose]);
  const terminalCloseSelf = useCallback(() => {
    if (isMobileRef.current) closeMobileSheet();
    else requestFadeClose('terminal');
  }, [closeMobileSheet, requestFadeClose]);
  // v2 ticket 06 crossing: the session belongs to neither shell alone — it
  // resets only when the terminal is closed in BOTH shells. A breakpoint
  // excursion (sheet open -> desktop closed underneath, or vice versa)
  // must not wipe lines/history; returning restores the other shell's state.
  const terminalSessionStatus = mobileSheet.activeAppId === 'terminal'
    ? 'open' as const
    : (windowManagerState.windows['terminal']?.status ?? 'closed');

  // Power-phase timers/transitions live in usePowerSequence (see above).

  // Fresh boot state (ticket 06 ruling): About Me only, centered, like first load.
  const resetToFreshBoot = useCallback(() => {
    resetWindowManager();
    setLaunchOrigins({});
    setFadeClose(null);
    dispatchMobileSheet({ type: 'open', appId: DEFAULT_APP_ID });
    setAboutOpen(false);
    setSpotlightOpen(false);
    setOverviewOpen(false);
  }, [resetWindowManager]);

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

  // Cmd/Ctrl+K toggles Spotlight (not while shut down).
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (powerPhase === 'desktop') setSpotlightOpen((v) => !v);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [powerPhase]);

  // Restart: shutdown log → black beat → boot log → fresh desktop (one cycle).
  const restart = useCallback(() => {
    resetToFreshBoot();
    beginRestart();
  }, [resetToFreshBoot, beginRestart]);

  const handleShutdown = useCallback(() => {
    beginShutdown();
  }, [beginShutdown]);

  const handlePowerOn = useCallback(() => {
    resetToFreshBoot();
    beginPowerOn();
  }, [resetToFreshBoot, beginPowerOn]);

  // Focus after power-on (v2 code-review #11): when boot completes/skips
  // (or a disabled-motion power cycle) enters the desktop, land focus on
  // the About window's close button — a deterministic desktop landing
  // spot, instead of <body>.
  const prevPowerPhaseRef = useRef<PowerPhase | null>(null);
  useEffect(() => {
    const prev = prevPowerPhaseRef.current;
    prevPowerPhaseRef.current = powerPhase;
    if (powerPhase !== 'desktop' || prev === 'desktop' || isMobile) return;
    const title = appById(DEFAULT_APP_ID)?.title;
    const winEl = document.querySelector(`[data-app-id="${DEFAULT_APP_ID}"]`);
    Array.from(winEl?.querySelectorAll<HTMLElement>('button') ?? []).find(
      (b) => b.getAttribute('aria-label') === `Close ${title} window`,
    )?.focus();
  }, [powerPhase, isMobile]);

  // Activities previews: every open or minimized window exactly once,
  // derived from registry + WM state (closed apps excluded).
  const overviewPreviews: OverviewPreview[] = APPS.flatMap((app) => {
    const win = windowManagerState.windows[app.id];
    return win && (win.status === 'open' || win.status === 'minimized') ? [{ app, win }] : [];
  });

  const selectOverviewPreview = useCallback(
    (id: AppId) => {
      cancelFadeClose(id);
      const win = windowManagerState.windows[id];
      if (win?.status === 'minimized') {
        setLaunchOrigins((prev) => ({ ...prev, [id]: measureElementCenter(dockIconSelector(id)) }));
        dispatch({ type: 'restore', appId: id });
      } else if (win?.status === 'open') {
        dispatch({ type: 'focus', appId: id });
      }
      setOverviewOpen(false);
    },
    [dispatch, windowManagerState, cancelFadeClose],
  );

  // Desktop chrome stagger-in after boot (opacity only on wrappers — a
  // transform here would break the fixed-position chrome inside). Windows
  // spring in via WindowFrame's own mount animation; the whole desktop is
  // only mounted once boot completes/skips, so both start after the log.
  const desktopContainerVariants: Variants = {
    hidden: { opacity: motionDisabled ? 1 : 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: motionDisabled ? 0 : 0.09, duration: motionDisabled ? 0 : 0.25 },
    },
  };
  const desktopItemVariants: Variants = {
    hidden: { opacity: motionDisabled ? 1 : 0 },
    show: { opacity: 1, transition: { duration: motionDisabled ? 0 : 0.3 } },
  };

  if (powerPhase === 'off') {
    return (
      <button
        type="button"
        autoFocus
        onClick={handlePowerOn}
        className="flex h-full w-full flex-col items-center justify-center gap-4 bg-black text-white focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white"
        aria-label={content.copy.shell.powerOnLabel}
      >
        <span data-testid="power-button-glyph" className="power-pulse" aria-hidden="true"><Power className="h-16 w-16" strokeWidth={1.5} /></span>
        <span className="text-sm text-white/60">{content.copy.shell.powerOnHint}</span>
      </button>
    );
  }

  if (powerPhase === 'shutdown') {
    return <ShutdownLog lines={content.copy.shell.shutdownLines} durationMs={SHUTDOWN_DURATION_MS} />;
  }

  if (powerPhase === 'black') {
    return <div data-testid="power-black-screen" className="h-full w-full bg-black" aria-hidden="true" />;
  }

  if (powerPhase === 'boot') {
    return (
      <BootSplash
        key={bootCycle}
        lines={content.copy.shell.bootLines}
        durationMs={bootDurationMs}
        onSkip={skipBoot}
      />
    );
  }

  return (
    <TerminalProvider
      theme={theme}
      setTheme={handleSetTheme}
      openApp={terminalOpenApp}
      closeApp={terminalCloseApp}
      closeSelf={terminalCloseSelf}
      apps={APPS.map((a) => ({ id: a.id, title: a.title }))}
      sessionStatus={terminalSessionStatus}
    >
    <div className="relative h-full w-full overflow-hidden text-neutral-900 dark:text-neutral-100">
      {/* Generated wallpaper: asset file, also a CSS gradient fallback underneath. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-[#5b8def] via-[#9b6dd6] to-[#f28bb4]"
        style={{ backgroundImage: `url(${content.identity.wallpaperPath})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
      />

      <motion.div initial="hidden" animate="show" variants={desktopContainerVariants}>
        <motion.div variants={desktopItemVariants}>
          {isMobile ? (
            <MobileShell
              theme={theme}
              onToggleTheme={handleToggleTheme}
              activeApp={mobileActiveApp}
              onOpenApp={openMobileApp}
              onCloseSheet={closeMobileSheet}
              renderAppContent={renderAppContent}
            />
          ) : (
            <MenuBar
              theme={theme}
              onToggleTheme={handleToggleTheme}
              onAbout={() => setAboutOpen(true)}
              onRestart={restart}
              onShutdown={handleShutdown}
              onActivities={() => setOverviewOpen((v) => !v)}
              activitiesOpen={overviewOpen}
            />
          )}
        </motion.div>

        {!isMobile && (
          <>
            {/* Top-left hot corner: invisible 10px hover zone in the extreme
                corner, left of the menu-bar logo (12px padding) and above
                the desktop icons, so neighbours stay clickable. This branch
                only renders in the desktop power phase. */}
            <div
              data-testid="hot-corner"
              aria-hidden="true"
              className="fixed left-0 top-0 z-[95] h-2.5 w-2.5"
              onMouseEnter={() => setOverviewOpen(true)}
            />
            <motion.div variants={desktopItemVariants}>
              <DesktopIcons onOpenApp={openApp} />
            </motion.div>

            <AnimatePresence>
            {APPS.filter((app) => windowManagerState.windows[app.id]?.status === 'open').map((app) => {
              const win = windowManagerState.windows[app.id];
              return (
                <WindowFrame
                  key={app.id}
                  app={app}
                  win={win}
                  focused={windowManagerState.focusedId === app.id}
                  onClose={() => dispatch({ type: 'close', appId: app.id })}
                  onMinimize={() => dispatch({ type: 'minimize', appId: app.id })}
                  onToggleMaximize={() =>
                    dispatch({ type: win.maximized ? 'unmaximize' : 'maximize', appId: app.id })
                  }
                  onFocus={() => dispatch({ type: 'focus', appId: app.id })}
                  onMove={(x, y, viewport) => dispatch({ type: 'move', appId: app.id, x, y, viewport })}
                  originPoint={launchOrigins[app.id] ?? null}
                  fadeCloseRequest={fadeClose?.appId === app.id ? fadeClose : null}
                  onFadeCloseSettled={clearFadeClose}
                >
                  {renderAppContent(app)}
                </WindowFrame>
              );
              })}
            </AnimatePresence>
          </>
        )}

        {/* Dock stays above mobile sheets (z-[90]) so it is always reachable.
            On mobile its running dot reflects the active sheet only. */}
        <motion.div variants={desktopItemVariants}>
          <Dock
            windowManagerState={windowManagerState}
            isMobile={isMobile}
            onOpenApp={isMobile ? openMobileApp : openApp}
            activeAppId={isMobile ? mobileSheet.activeAppId : undefined}
            onHome={isMobile ? closeMobileSheet : undefined}
          />
        </motion.div>
      </motion.div>

      {aboutOpen && <AboutDialog onClose={() => setAboutOpen(false)} />}

      {spotlightOpen && (
        <Spotlight
          apps={APPS}
          onSelect={(id, originPoint) => {
            if (isMobile) openMobileApp(id);
            else if (windowManagerState.windows[id]?.status === 'minimized') {
              // Minimized-restore travels from the dock icon.
              cancelFadeClose(id);
              setLaunchOrigins((prev) => ({ ...prev, [id]: measureElementCenter(dockIconSelector(id)) }));
              dispatch({ type: 'open', appId: id });
            } else openApp(id, undefined, originPoint);
            setSpotlightOpen(false);
          }}
          onClose={() => setSpotlightOpen(false)}
        />
      )}

      {overviewOpen && !isMobile && (
        <ActivitiesOverview
          previews={overviewPreviews}
          onSelect={selectOverviewPreview}
          onClose={() => setOverviewOpen(false)}
        />
      )}

      {/* Reduced-motion / low-power visitors skip boot/shutdown logs entirely (powerPhase starts/ends at desktop/off). */}
    </div>
    </TerminalProvider>
  );
}
