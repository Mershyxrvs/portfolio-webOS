import { useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { Power } from 'lucide-react';
import { AnimatePresence, motion, type Variants } from 'framer-motion';
import { APPS, APP_IDS, APP_WINDOW_SIZES, appById, type AppEntry, type AppId } from './apps/registry';
import {
  RECRUITER_WIDGET_BESIDE_MIN_WIDTH,
  reduceMobileSheet,
  useIsMobileViewport,
  useViewportWidth,
  type MobileSheetState,
} from './os/mobile';
import { content } from './content/content';
import { fillTemplate } from './os/copyTemplate';
import {
  persistTheme,
  readStoredTheme,
  resolveTheme,
  toggleTheme,
  wallpaperPathForTheme,
  wallpaperVariantForTheme,
  type Theme,
} from './os/theme';
import { currentDeviceIsLowPower } from './os/lowPower';
import { useWindowManager } from './os/useWindowManager';
import { usePowerSequence, type PowerPhase } from './os/usePowerSequence';
import { useTerminalSeams } from './os/useTerminalSeams';
import { useActivitiesOverview } from './os/useActivitiesOverview';
import {
  FEEDS_APP_ID,
  PROJECTS_APP_ID,
  parseDeepLink,
  resolveDeepLink,
  serializeDeepLink,
  type DeepLinkResolution,
} from './os/deepLink';
import { setAppLocation, useAppLocation } from './os/appLocation';
import { setProjectsCardTarget, setProjectsDetailTarget } from './apps/ProjectsWindow';
import { setFeedsScrollTarget } from './apps/FeedsWindow';
import {
  dockIconSelector,
  measureElementCenter,
  useMotionDisabled,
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
import { RecruiterWidget } from './components/RecruiterWidget';
import { WindowFrame } from './components/WindowFrame';
import { TerminalProvider } from './apps/terminalContext';
import { AboutDialog } from './components/AboutDialog';
import { Spotlight } from './components/Spotlight';
import { ActivitiesOverview } from './components/ActivitiesOverview';
import { LockScreen } from './components/LockScreen';

/** App opened automatically on load: desktop About window / mobile identity-first sheet. */
const DEFAULT_APP_ID: AppId = 'about-me';

/** The app the address bar should describe right now, if any. */
function resolveActiveAppId(args: {
  powerPhase: PowerPhase;
  isMobile: boolean;
  mobileAppId: AppId | null;
  focusedId: string | null;
  isWindowOpen: (appId: string) => boolean;
}): AppId | null {
  if (args.powerPhase !== 'desktop') return null;
  if (args.isMobile) return args.mobileAppId;
  if (!args.focusedId) return null;
  return args.isWindowOpen(args.focusedId) ? (args.focusedId as AppId) : null;
}

export default function App() {
  const isMobile = useIsMobileViewport();
  // The recruiter widget floats beside the centered About window only when
  // there is room for both; narrower desktops render a separate compact bar
  // instead of injecting the card into About's body (v5-13 QA + review).
  const viewportWidth = useViewportWidth();
  const isMobileRef = useRef(isMobile);
  useEffect(() => {
    isMobileRef.current = isMobile;
  }, [isMobile]);
  const widgetBeside = !isMobile && viewportWidth >= RECRUITER_WIDGET_BESIDE_MIN_WIDTH;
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
    lock,
    unlock,
    beginRestart,
    beginShutdown,
    beginPowerOn,
  } = usePowerSequence(motionDisabled, isMobile);
  // v4-02: the desktop subtree stays mounted in both `desktop` and `locked`
  // (inert + aria-hidden behind the lock overlay while locked); only the
  // boot/shutdown/black/off screens replace it.
  const locked = powerPhase === 'locked';
  // Post-unlock exit beat for the lock overlay (see render site below).
  const [lockLeaving, setLockLeaving] = useState(false);
  const handleUnlock = useCallback(() => {
    unlock();
    if (!motionDisabled) setLockLeaving(true);
  }, [unlock, motionDisabled]);
  useEffect(() => {
    if (!lockLeaving) return;
    const id = window.setTimeout(() => setLockLeaving(false), 380);
    return () => window.clearTimeout(id);
  }, [lockLeaving]);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [spotlightOpen, setSpotlightOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (lowPower) root.dataset.lowPower = 'true';
    else delete root.dataset.lowPower;
    return () => {
      delete root.dataset.lowPower;
    };
  }, [lowPower]);

  const { windowManagerState, dispatch, resetWindowManager } = useWindowManager(
    APP_IDS,
    DEFAULT_APP_ID,
    APP_WINDOW_SIZES,
  );

  // Re-lock focus (v4 code-review #11): capture the WM-focused app at lock()
  // time so unlock can return focus there. The post-boot About landing fires
  // only on the FIRST unlock after boot/power-on (consume-once flag, reset by
  // resetToFreshBoot); re-lock unlocks restore the pre-lock window instead.
  const focusedIdRef = useRef<string | null>(windowManagerState.focusedId);
  useEffect(() => {
    focusedIdRef.current = windowManagerState.focusedId;
  }, [windowManagerState.focusedId]);
  const preLockFocusedIdRef = useRef<string | null>(null);
  const bootFocusPendingRef = useRef(true);
  const handleLock = useCallback(() => {
    preLockFocusedIdRef.current = focusedIdRef.current;
    lock();
  }, [lock]);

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

  // Launch origins, fade-close, and the terminal seams live in
  // useTerminalSeams (v3 ticket 07); App only composes them.
  const {
    launchOrigins,
    recordLaunchOrigin,
    resetLaunchOriginsAndFadeClose,
    fadeClose,
    clearFadeClose,
    cancelFadeClose,
    openApp,
    terminalOpenApp,
    terminalCloseApp,
    terminalCloseSelf,
    terminalSessionStatus,
  } = useTerminalSeams({
    dispatch,
    windowManagerState,
    isMobileRef,
    mobileActiveAppId: mobileSheet.activeAppId,
    openMobileApp,
    closeMobileSheet,
  });

  // Terminal `demoexam` (v5-11): focus the flagship project's detail, then
  // open Projects through the normal shell path (desktop window or mobile sheet).
  const terminalOpenProject = useCallback(
    (projectId: string, originPoint?: Parameters<typeof terminalOpenApp>[1]) => {
      setProjectsDetailTarget(projectId);
      terminalOpenApp('projects', originPoint);
    },
    [terminalOpenApp],
  );

  /**
   * One path from the lock screen (or a deep link) into an app: unlock first
   * when still locked, then open the desktop window or mobile sheet. Shared
   * by Skip-to-projects and the deep-link landing so the exit beat can never
   * drift between them.
   */
  const revealApp = useCallback(
    (appId: AppId) => {
      if (powerPhase === 'locked') {
        unlock();
        if (!motionDisabled) setLockLeaving(true);
      }
      if (isMobile) openMobileApp(appId);
      else openApp(appId);
    },
    [powerPhase, unlock, motionDisabled, isMobile, openMobileApp, openApp],
  );

  // v5-04 Skip to projects: unlock and land on the Projects list with the
  // flagship (demoexam, first in content) in view. The card target clears any
  // remembered detail view and active filter, so a re-lock skip still shows
  // demoexam first instead of the last project the visitor opened.
  const handleSkipToProjects = useCallback(() => {
    setProjectsCardTarget('demoexam');
    bootFocusPendingRef.current = false;
    preLockFocusedIdRef.current = 'projects';
    revealApp('projects');
  }, [revealApp]);

  // App-opening handlers gated to the desktop phase (v4-02): while locked
  // the desktop subtree is inert/aria-hidden behind the overlay, and these
  // guards make even programmatic activations (dock, desktop icons, mobile
  // grid) no-ops instead of opening windows behind the lock.
  const guardedOpenApp = useCallback(
    (id: AppId, source?: 'dock' | 'desktop', originPoint?: Parameters<typeof openApp>[2]) => {
      if (powerPhase === 'desktop') openApp(id, source, originPoint);
    },
    [openApp, powerPhase],
  );
  const guardedOpenMobileApp = useCallback(
    (id: AppId) => {
      if (powerPhase === 'desktop') openMobileApp(id);
    },
    [openMobileApp, powerPhase],
  );

  // v5-06 deep links: ?app=<id>[&project=<id>|&post=<id>]. Resolved once
  // against the live app/content ids; a valid app is a recruiter fast path
  // that skips boot + lock, an unknown app is the normal lock-screen entry,
  // and stale project/post ids fall back to the app's default view.
  const initialDeepLinkRef = useRef<DeepLinkResolution>(
    resolveDeepLink(
      parseDeepLink(typeof window === 'undefined' ? '' : window.location.search),
      APP_IDS,
      content.projects.map((p) => p.id),
      content.feedPosts.map((p) => p.id),
    ),
  );
  const deepLinkPendingRef = useRef(initialDeepLinkRef.current.kind === 'app');
  // The landing pass dispatches app/window state; skip one URL sync so the
  // address bar is not temporarily rewritten from the pre-landing state.
  const suppressUrlSyncRef = useRef(false);
  useEffect(() => {
    if (!deepLinkPendingRef.current) return;
    if (powerPhase === 'boot') {
      skipBoot();
      return;
    }
    if (powerPhase !== 'locked' && powerPhase !== 'desktop') return;
    deepLinkPendingRef.current = false;
    const target = initialDeepLinkRef.current;
    if (target.kind !== 'app') return;
    // Seed the in-app location from the URL so the first sync pass does not
    // strip the very project/post params the link arrived with.
    setAppLocation({ project: target.project, post: target.post });
    if (target.project) setProjectsDetailTarget(target.project);
    if (target.post) setFeedsScrollTarget(target.post);
    suppressUrlSyncRef.current = true;
    // A deep link opens only the app it targets: rebuild the session layout
    // around it instead of leaving the default About window stacked behind.
    resetWindowManager(target.app);
    revealApp(target.app as AppId);
  }, [powerPhase, skipBoot, revealApp, resetWindowManager]);

  // Keep the URL in sync with in-app navigation via replaceState (no reload,
  // OS state untouched). The query describes the frontmost app plus the
  // project detail / focused feed post it is showing, so a detail view can be
  // copied straight from the address bar. A plain unlock never invents
  // ?app=about-me.
  const appLocation = useAppLocation();
  const activeAppIdForUrl = resolveActiveAppId({
    powerPhase,
    isMobile,
    mobileAppId: mobileSheet.activeAppId,
    focusedId: windowManagerState.focusedId,
    isWindowOpen: (appId) => windowManagerState.windows[appId]?.status === 'open',
  });
  const desiredUrlQuery = (() => {
    if (!activeAppIdForUrl) return '';
    if (activeAppIdForUrl === PROJECTS_APP_ID && appLocation.project) {
      return serializeDeepLink({ app: activeAppIdForUrl, project: appLocation.project });
    }
    if (activeAppIdForUrl === FEEDS_APP_ID && appLocation.post) {
      return serializeDeepLink({ app: activeAppIdForUrl, post: appLocation.post });
    }
    return serializeDeepLink({ app: activeAppIdForUrl });
  })();
  const urlSyncNavigatedRef = useRef(false);
  useEffect(() => {
    if (powerPhase !== 'desktop' || !activeAppIdForUrl) return;
    if (suppressUrlSyncRef.current) {
      suppressUrlSyncRef.current = false;
      return;
    }
    const current = parseDeepLink(window.location.search);
    const currentQuery = serializeDeepLink(
      current.app ? { app: current.app, project: current.project, post: current.post } : null,
    );
    if (desiredUrlQuery === currentQuery) {
      urlSyncNavigatedRef.current = true;
      return;
    }
    if (!urlSyncNavigatedRef.current && activeAppIdForUrl === DEFAULT_APP_ID && !current.app) {
      urlSyncNavigatedRef.current = true;
      return;
    }
    urlSyncNavigatedRef.current = true;
    window.history.replaceState(
      window.history.state,
      '',
      `${window.location.pathname}${desiredUrlQuery ? `?${desiredUrlQuery}` : ''}${window.location.hash}`,
    );
  }, [activeAppIdForUrl, desiredUrlQuery, powerPhase]);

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

  // Power-phase timers/transitions live in usePowerSequence (see above).

  // Activities overview controller (v3 ticket 07): open state, Super/Meta
  // and hot-corner triggers, preview derivation, and select wiring.
  const {
    overviewOpen,
    closeOverview,
    toggleOverview,
    onHotCornerEnter,
    overviewPreviews,
    selectOverviewPreview,
  } = useActivitiesOverview({
    powerPhase,
    isMobile,
    windowManagerState,
    dispatch,
    cancelFadeClose,
    recordLaunchOrigin,
  });

  // Fresh boot state (ticket 06 ruling): About Me only, centered, like first load.
  const resetToFreshBoot = useCallback(() => {
    bootFocusPendingRef.current = true;
    preLockFocusedIdRef.current = null;
    resetWindowManager();
    resetLaunchOriginsAndFadeClose();
    dispatchMobileSheet({ type: 'open', appId: DEFAULT_APP_ID });
    setAboutOpen(false);
    setSpotlightOpen(false);
    closeOverview();
  }, [resetWindowManager, resetLaunchOriginsAndFadeClose, closeOverview]);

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

  // Focus landing on entering `desktop` from `locked` (v2 code-review #11,
  // v4-02 lock, v4 code-review #11 re-lock rule): the FIRST unlock after
  // boot/power-on (consume-once `bootFocusPendingRef`) lands on the About
  // window's close button. A re-lock unlock instead returns focus to the
  // pre-lock focused window's close button if still open, else About's close
  // if open, else the dock button of the first open app (registry order),
  // else no landing. Fires exactly once per locked→desktop transition.
  const prevPowerPhaseRef = useRef<PowerPhase | null>(null);
  useEffect(() => {
    const prev = prevPowerPhaseRef.current;
    prevPowerPhaseRef.current = powerPhase;
    if (powerPhase !== 'desktop' || prev === 'desktop' || isMobile) return;
    const focusWindowClose = (appId: string): boolean => {
      const title = appById(appId)?.title;
      const winEl = document.querySelector(`[data-app-id="${appId}"]`);
      const btn = Array.from(winEl?.querySelectorAll<HTMLElement>('button') ?? []).find(
        (b) => b.getAttribute('aria-label') === fillTemplate(content.copy.shell.windowCloseLabel, { title: title ?? '' }),
      );
      if (!btn) return false;
      btn.focus();
      return true;
    };
    if (bootFocusPendingRef.current) {
      bootFocusPendingRef.current = false;
      focusWindowClose(DEFAULT_APP_ID);
      return;
    }
    const preLockId = preLockFocusedIdRef.current;
    if (preLockId && windowManagerState.windows[preLockId]?.status === 'open' && focusWindowClose(preLockId)) return;
    if (windowManagerState.windows[DEFAULT_APP_ID]?.status === 'open' && focusWindowClose(DEFAULT_APP_ID)) return;
    const firstOpen = APPS.find((a) => windowManagerState.windows[a.id]?.status === 'open');
    if (firstOpen) document.querySelector<HTMLElement>(`[data-dock-app="${firstOpen.id}"]`)?.focus();
  }, [powerPhase, isMobile, windowManagerState]);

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
      openProject={terminalOpenProject}
      closeSelf={terminalCloseSelf}
      apps={APPS.map((a) => ({ id: a.id, title: a.title }))}
      sessionStatus={terminalSessionStatus}
    >
    <div className="relative h-full w-full overflow-hidden text-neutral-900 dark:text-neutral-100">
      {/* v5 static wallpaper: the alpine landscape by day (light) or night
          (dark), selected by the same persisted theme as the glass palette.
          A plain background layer paints no box, so loading cannot shift
          layout, and there is no parallax/video/WebGL to disable under
          reduced motion or on low-powered devices. */}
      <div
        data-testid="desktop-wallpaper"
        data-wallpaper={wallpaperVariantForTheme(theme)}
        aria-hidden="true"
        className="os-wallpaper absolute inset-0 bg-neutral-200 dark:bg-neutral-900"
        style={{
          backgroundImage: `url(${wallpaperPathForTheme(theme, {
            day: content.identity.wallpaperDayPath,
            night: content.identity.wallpaperNightPath,
          })})`,
        }}
      />

      <motion.div
        initial="hidden"
        animate="show"
        variants={desktopContainerVariants}
        aria-hidden={locked || undefined}
        inert={locked || undefined}
        className={locked ? 'pointer-events-none' : undefined}
      >
        <motion.div variants={desktopItemVariants}>
          {isMobile ? (
            <MobileShell
              theme={theme}
              onToggleTheme={handleToggleTheme}
              activeApp={mobileActiveApp}
              onOpenApp={guardedOpenMobileApp}
              onCloseSheet={closeMobileSheet}
              renderAppContent={renderAppContent}
              islandEnabled={powerPhase === 'desktop'}
            />
          ) : (
            <MenuBar
              theme={theme}
              onToggleTheme={handleToggleTheme}
              onAbout={() => setAboutOpen(true)}
              onRestart={restart}
              onShutdown={handleShutdown}
              onLock={locked ? undefined : handleLock}
              onActivities={toggleOverview}
              activitiesOpen={overviewOpen}
              onOpenApp={terminalOpenApp}
              onSpotlight={() => setSpotlightOpen(true)}
              islandEnabled={powerPhase === 'desktop'}
              focusedAppTitle={
                windowManagerState.focusedId &&
                windowManagerState.windows[windowManagerState.focusedId]?.status === 'open'
                  ? appById(windowManagerState.focusedId)?.title
                  : undefined
              }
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
              onMouseEnter={onHotCornerEnter}
            />
            <motion.div variants={desktopItemVariants}>
              <DesktopIcons onOpenApp={guardedOpenApp} />
            </motion.div>

            {/* Recruiter quick view (v5-05): never inside the About Me
                window body. It floats beside About when the viewport can
                hold both; below 1280px it becomes a separate compact bar in
                the desktop area just above the dock, so it can neither cover
                the window corner nor push About's content around. It sits
                below the right-hand GitHub/LinkedIn column. Hidden on
                mobile, where the same widget stacks with the About sheet /
                home grid. */}
            <motion.div variants={desktopItemVariants}>
              {widgetBeside ? (
                <RecruiterWidget
                  onViewProjects={() => guardedOpenApp('projects')}
                  onContact={() => guardedOpenApp('contact')}
                  className="fixed right-4 top-[13.5rem] z-[2] max-h-[calc(100dvh-19rem)] w-72 overflow-y-auto"
                />
              ) : (
                <RecruiterWidget
                  layout="bar"
                  onViewProjects={() => guardedOpenApp('projects')}
                  onContact={() => guardedOpenApp('contact')}
                  className="fixed inset-x-4 bottom-[88px] z-[2]"
                />
              )}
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
                  onResize={(geometry) => dispatch({ type: 'resize', appId: app.id, geometry })}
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
            onOpenApp={isMobile ? guardedOpenMobileApp : guardedOpenApp}
            activeAppId={isMobile ? mobileSheet.activeAppId : undefined}
            onHome={isMobile ? closeMobileSheet : undefined}
          />
        </motion.div>
      </motion.div>

      {aboutOpen && !locked && <AboutDialog onClose={() => setAboutOpen(false)} />}

      {spotlightOpen && !locked && (
        <Spotlight
          apps={APPS}
          onSelect={(id, originPoint) => {
            if (isMobile) openMobileApp(id);
            else if (windowManagerState.windows[id]?.status === 'minimized') {
              // Minimized-restore travels from the dock icon.
              cancelFadeClose(id);
              recordLaunchOrigin(id, measureElementCenter(dockIconSelector(id)));
              dispatch({ type: 'open', appId: id });
            } else openApp(id, undefined, originPoint);
            setSpotlightOpen(false);
          }}
          onClose={() => setSpotlightOpen(false)}
        />
      )}

      {overviewOpen && !isMobile && !locked && (
        <ActivitiesOverview
          previews={overviewPreviews}
          onSelect={selectOverviewPreview}
          onClose={closeOverview}
        />
      )}

      {/* Lock overlay (v4-02): desktop stays mounted behind it. Unlock flips
          the phase to desktop immediately; the overlay then slides up/fades
          (`leaving`) and unmounts after the exit beat. Instant when
          motionDisabled (LockScreen renders a plain div, no leaving beat). */}
      {(locked || lockLeaving) && (
        <LockScreen
          motionDisabled={motionDisabled}
          leaving={lockLeaving && !locked}
          onUnlock={handleUnlock}
          onSkipToProjects={handleSkipToProjects}
        />
      )}

      {/* Reduced-motion / low-power visitors skip boot/shutdown logs entirely (powerPhase starts/ends at locked/off). */}
    </div>
    </TerminalProvider>
  );
}
