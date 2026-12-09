import { useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { Power } from 'lucide-react';
import { AnimatePresence, motion, type Variants } from 'framer-motion';
import { APPS, APP_IDS, appById, type AppEntry, type AppId } from './apps/registry';
import { reduceMobileSheet, useIsMobileViewport, type MobileSheetState } from './os/mobile';
import { content } from './content/content';
import { persistTheme, readStoredTheme, resolveTheme, toggleTheme, type Theme } from './os/theme';
import { currentDeviceIsLowPower } from './os/lowPower';
import { usePrefersReducedMotion } from './os/usePrefersReducedMotion';
import { useWindowManager } from './os/useWindowManager';
import { elementCenterBySelector, type Point } from './os/motion';
import {
  BootSplash,
  ShutdownLog,
  BOOT_DURATION_MS,
  MOBILE_BOOT_DURATION_MS,
  SHUTDOWN_DURATION_MS,
  BLACK_BEAT_MS,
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

function systemPrefersDark(): boolean {
  try {
    return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {
    return false;
  }
}

/** App opened automatically on load: desktop About window / mobile identity-first sheet. */
const DEFAULT_APP_ID: AppId = 'about-me';

/**
 * Power phases (v2 ticket 02): boot log → desktop → shutdown log → black
 * beat (restart only) → boot log/off. Reduced motion / low power jumps
 * straight to the phase's end state (desktop/off) with no timers.
 */
type PowerPhase = 'boot' | 'desktop' | 'shutdown' | 'black' | 'off';

export default function App() {
  const reducedMotion = usePrefersReducedMotion();
  const isMobile = useIsMobileViewport();
  const isMobileRef = useRef(isMobile);
  useEffect(() => {
    isMobileRef.current = isMobile;
  }, [isMobile]);
  const [theme, setTheme] = useState<Theme>(() =>
    resolveTheme(readStoredTheme(), systemPrefersDark()),
  );
  // Low-powered devices (code-review #9): `data-low-power` on <html> reduces
  // glass blur / non-essential animation via CSS; layout is unchanged.
  // Ticket 07 gate: low power also disables the JS-paced effects (boot/
  // shutdown/stagger) exactly like reduced motion — one gate for all of it.
  const [lowPower] = useState(() => currentDeviceIsLowPower());
  const motionDisabled = reducedMotion || lowPower;
  const [powerPhase, setPowerPhase] = useState<PowerPhase>(() => (motionDisabled ? 'desktop' : 'boot'));
  const [bootCycle, setBootCycle] = useState(0);
  const [afterShutdown, setAfterShutdown] = useState<'off' | 'boot'>('off');
  const [bootDurationMs, setBootDurationMs] = useState(() =>
    isMobile ? MOBILE_BOOT_DURATION_MS : BOOT_DURATION_MS,
  );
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
  const openApp = useCallback((id: AppId, source?: 'dock' | 'desktop') => {
    const point = source === 'desktop'
      ? elementCenterBySelector(`[data-desktop-app="${id}"]`)
      : source === 'dock'
        ? elementCenterBySelector(`[data-dock-app="${id}"]`)
        : null;
    setLaunchOrigins((prev) => ({ ...prev, [id]: point }));
    dispatch({ type: 'open', appId: id });
  }, [dispatch]);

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

  // Terminal seams (v2 ticket 04): dispatch the real window manager / mobile
  // sheet and theme. `exit`/`close terminal` closes via the same seams.
  const terminalOpenApp = useCallback((id: string) => {
    if (isMobileRef.current) openMobileApp(id as AppId);
    else openApp(id as AppId);
  }, [openApp, openMobileApp]);
  const terminalCloseApp = useCallback((id: string) => {
    if (isMobileRef.current) {
      if (mobileSheet.activeAppId === id) closeMobileSheet();
    } else dispatch({ type: 'close', appId: id as AppId });
  }, [dispatch, mobileSheet.activeAppId, closeMobileSheet]);
  const terminalCloseSelf = useCallback(() => {
    if (isMobileRef.current) closeMobileSheet();
    else dispatch({ type: 'close', appId: 'terminal' });
  }, [dispatch, closeMobileSheet]);
  // v2 ticket 06 crossing: the session belongs to neither shell alone — it
  // resets only when the terminal is closed in BOTH shells. A breakpoint
  // excursion (sheet open -> desktop closed underneath, or vice versa)
  // must not wipe lines/history; returning restores the other shell's state.
  const terminalSessionStatus = mobileSheet.activeAppId === 'terminal'
    ? 'open' as const
    : (windowManagerState.windows['terminal']?.status ?? 'closed');

  // Boot log: ≤1.8s desktop / ~1s mobile (captured at boot start), click/any-key skip.
  useEffect(() => {
    if (powerPhase !== 'boot') return;
    const id = window.setTimeout(() => setPowerPhase('desktop'), bootDurationMs);
    return () => window.clearTimeout(id);
  }, [powerPhase, bootCycle, bootDurationMs]);

  // Shutdown log (~1.4s, not skippable) → off, or → black beat when restarting.
  useEffect(() => {
    if (powerPhase !== 'shutdown') return;
    const id = window.setTimeout(() => {
      setPowerPhase(afterShutdown === 'boot' ? 'black' : 'off');
    }, SHUTDOWN_DURATION_MS);
    return () => window.clearTimeout(id);
  }, [powerPhase, afterShutdown]);

  const startBoot = useCallback(() => {
    setBootDurationMs(isMobileRef.current ? MOBILE_BOOT_DURATION_MS : BOOT_DURATION_MS);
    setBootCycle((c) => c + 1);
    setPowerPhase('boot');
  }, []);

  // Brief black beat between the shutdown log and boot log on Restart.
  useEffect(() => {
    if (powerPhase !== 'black') return;
    const id = window.setTimeout(startBoot, BLACK_BEAT_MS);
    return () => window.clearTimeout(id);
  }, [powerPhase, startBoot]);

  const skipBoot = useCallback(() => setPowerPhase('desktop'), []);

  // Fresh boot state (ticket 06 ruling): About Me only, centered, like first load.
  const resetToFreshBoot = useCallback(() => {
    resetWindowManager();
    setLaunchOrigins({});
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
    if (motionDisabled) {
      setPowerPhase('desktop');
    } else {
      setAfterShutdown('boot');
      setPowerPhase('shutdown');
    }
  }, [resetToFreshBoot, motionDisabled]);

  const handleShutdown = useCallback(() => {
    setAfterShutdown('off');
    setPowerPhase(motionDisabled ? 'off' : 'shutdown');
  }, [motionDisabled]);

  const handlePowerOn = useCallback(() => {
    resetToFreshBoot();
    if (motionDisabled) setPowerPhase('desktop');
    else startBoot();
  }, [resetToFreshBoot, motionDisabled, startBoot]);

  // Activities previews: every open or minimized window exactly once,
  // derived from registry + WM state (closed apps excluded).
  const overviewPreviews: OverviewPreview[] = APPS.flatMap((app) => {
    const win = windowManagerState.windows[app.id];
    return win && (win.status === 'open' || win.status === 'minimized') ? [{ app, win }] : [];
  });

  const selectOverviewPreview = useCallback(
    (id: AppId) => {
      const win = windowManagerState.windows[id];
      if (win?.status === 'minimized') {
        setLaunchOrigins((prev) => ({ ...prev, [id]: elementCenterBySelector(`[data-dock-app="${id}"]`) }));
        dispatch({ type: 'restore', appId: id });
      } else if (win?.status === 'open') {
        dispatch({ type: 'focus', appId: id });
      }
      setOverviewOpen(false);
    },
    [dispatch, windowManagerState],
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
          onSelect={(id) => {
            if (isMobile) openMobileApp(id);
            else openApp(id);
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
