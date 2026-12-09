import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence } from 'framer-motion';
import { APPS, APP_IDS, appById, type AppEntry } from './apps/registry';
import { reduceMobileSheet, useIsMobileViewport, type MobileSheetState } from './os/mobile';
import { content } from './content/content';
import {
  createInitialWindowState,
  windowReducer,
  type WindowAction,
} from './os/windowManager';
import { persistTheme, readStoredTheme, resolveTheme, toggleTheme, type Theme } from './os/theme';
import { BootSplash } from './components/BootSplash';
import { MenuBar } from './components/MenuBar';
import { Dock } from './components/Dock';
import { DesktopIcons } from './components/DesktopIcons';
import { MobileShell } from './components/MobileShell';
import { WindowFrame } from './components/WindowFrame';
import { AboutDialog } from './components/AboutDialog';
import { Spotlight } from './components/Spotlight';
import { AboutMeWindow } from './apps/AboutMeWindow';
import { ResumeWindow } from './apps/ResumeWindow';
import { ContactWindow } from './apps/ContactWindow';
import { FeedsWindow } from './apps/FeedsWindow';
import { ProjectsWindow } from './apps/ProjectsWindow';
import { CertificationsWindow } from './apps/CertificationsWindow';
import { PlaceholderApp } from './apps/PlaceholderApp';

function systemPrefersDark(): boolean {
  try {
    return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {
    return false;
  }
}

function prefersReducedMotion(): boolean {
  try {
    return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

function viewport() {
  return {
    width: typeof window !== 'undefined' && window.innerWidth ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' && window.innerHeight ? window.innerHeight : 800,
  };
}

export default function App() {
  const reducedMotion = useMemo(prefersReducedMotion, []);
  const [theme, setTheme] = useState<Theme>(() =>
    resolveTheme(readStoredTheme(), systemPrefersDark()),
  );
  const [bootVisible, setBootVisible] = useState(() => !prefersReducedMotion());
  const [bootKey, setBootKey] = useState(0);
  const [shutdown, setShutdown] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const bootTimer = useRef<number | undefined>(undefined);

  const [wm, setWm] = useState(() =>
    createInitialWindowState(APP_IDS, { viewport: viewport(), defaultAppId: 'about-me' }),
  );

  const dispatch = useCallback((action: WindowAction) => {
    setWm((prev) => windowReducer(prev, action));
  }, []);
  const openApp = useCallback((id: string) => dispatch({ type: 'open', appId: id }), [dispatch]);

  // Mobile presentation state, independent of the desktop window manager:
  // crossing the breakpoint neither opens nor closes desktop windows.
  const isMobile = useIsMobileViewport();
  const [mobileSheet, dispatchMobileSheet] = useReducer(
    (state: MobileSheetState, action: Parameters<typeof reduceMobileSheet>[1]) =>
      reduceMobileSheet(state, action, APP_IDS),
    { activeAppId: null },
  );
  const mobileActiveApp: AppEntry | null = mobileSheet.activeAppId
    ? (appById(mobileSheet.activeAppId) ?? null)
    : null;
  const openMobileApp = useCallback(
    (id: string) => dispatchMobileSheet({ type: 'open', appId: id }),
    [],
  );
  const closeMobileSheet = useCallback(() => dispatchMobileSheet({ type: 'close' }), []);

  // Single content renderer shared by desktop windows and mobile sheets.
  const renderAppContent = useCallback((app: AppEntry): ReactNode =>
    app.id === 'about-me' ? (
      <AboutMeWindow />
    ) : app.id === 'projects' ? (
      <ProjectsWindow />
    ) : app.id === 'certifications' ? (
      <CertificationsWindow />
    ) : app.id === 'feeds' ? (
      <FeedsWindow />
    ) : app.id === 'resume' ? (
      <ResumeWindow />
    ) : app.id === 'contact' ? (
      <ContactWindow />
    ) : (
      <PlaceholderApp app={appById(app.id) ?? app} />
    ), []);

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

  // Boot splash: <1.2s, click-to-skip, once per load (Restart replays intentionally).
  useEffect(() => {
    if (!bootVisible) return;
    bootTimer.current = window.setTimeout(() => setBootVisible(false), 1100);
    return () => window.clearTimeout(bootTimer.current);
  }, [bootVisible, bootKey]);

  // Fresh boot state (ticket 06 ruling): About Me only, centered, like first load.
  const resetToFreshBoot = useCallback(() => {
    setWm(createInitialWindowState(APP_IDS, { viewport: viewport(), defaultAppId: 'about-me' }));
    setAboutOpen(false);
    setSpotlightOpen(false);
  }, []);

  // Cmd/Ctrl+K toggles Spotlight (not while shut down).
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (!shutdown) setSpotlightOpen((v) => !v);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shutdown]);

  const restart = useCallback(() => {
    setShutdown(false);
    resetToFreshBoot();
    setBootKey((k) => k + 1);
    if (!prefersReducedMotion()) setBootVisible(true);
  }, [resetToFreshBoot]);

  if (shutdown) {
    return (
      <button
        type="button"
        onClick={restart}
        className="flex h-full w-full flex-col items-center justify-center gap-4 bg-black text-white focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white"
        aria-label="Power on — restart portfolio"
      >
        <span className="text-6xl" aria-hidden="true">⏻</span>
        <span className="text-sm text-white/60">Click to power on</span>
      </button>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden text-neutral-900 dark:text-neutral-100">
      {/* Generated wallpaper: asset file, also a CSS gradient fallback underneath. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-[#5b8def] via-[#9b6dd6] to-[#f28bb4]"
        style={{ backgroundImage: `url(${content.identity.wallpaperPath})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
      />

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
        <>
          <MenuBar
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onAbout={() => setAboutOpen(true)}
            onRestart={restart}
            onShutdown={() => setShutdown(true)}
          />

          <DesktopIcons onOpenApp={openApp} />

          <AnimatePresence>
            {APPS.filter((app) => wm.windows[app.id]?.status === 'open').map((app) => {
              const win = wm.windows[app.id];
              return (
                <WindowFrame
                  key={app.id}
                  app={app}
                  win={win}
                  focused={wm.focusedId === app.id}
                  onClose={() => dispatch({ type: 'close', appId: app.id })}
                  onMinimize={() => dispatch({ type: 'minimize', appId: app.id })}
                  onToggleMaximize={() =>
                    dispatch({ type: win.maximized ? 'unmaximize' : 'maximize', appId: app.id })
                  }
                  onFocus={() => dispatch({ type: 'focus', appId: app.id })}
                  onMove={(x, y) => dispatch({ type: 'move', appId: app.id, x, y })}
                >
                  {renderAppContent(app)}
                </WindowFrame>
              );
            })}
          </AnimatePresence>
        </>
      )}

      {/* Dock stays above mobile sheets (z-[90]) so it is always reachable. */}
      <Dock
        wm={wm}
        onOpenApp={isMobile ? openMobileApp : openApp}
        activeAppId={isMobile ? mobileSheet.activeAppId : null}
        onHome={isMobile ? closeMobileSheet : undefined}
      />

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

      <AnimatePresence>
        {bootVisible && !reducedMotion && (
          <BootSplash key={bootKey} onSkip={() => setBootVisible(false)} />
        )}
      </AnimatePresence>
      {/* Reduced-motion visitors skip the boot splash entirely (no timer delay). */}
    </div>
  );
}
