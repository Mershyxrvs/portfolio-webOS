import { useEffect, useRef, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { APPS, type AppEntry, type AppId } from '../apps/registry';
import { useMotionDisabled } from '../os/motion';
import { content } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';
import type { Theme } from '../os/theme';
import { ChevronLeft } from 'lucide-react';
import { ThemeToggleButton } from './ThemeToggleButton';
import { AppIcon } from './AppIcon';
import { RecruiterWidget } from './RecruiterWidget';
import { useClock, formatClockText } from '../os/useClock';
import { useIsland } from '../os/useIsland';
import { IslandPanel } from './IslandPanel';

interface Props {
  theme: Theme;
  onToggleTheme: () => void;
  /** App whose full-screen sheet is open, or null when on the home grid. */
  activeApp: AppEntry | null;
  onOpenApp: (id: AppId) => void;
  onCloseSheet: () => void;
  /** Same window-content rendering the desktop windows use. */
  renderAppContent: (app: AppEntry) => ReactNode;
  /** Island power-phase gate (v4-04): only the desktop phase may open it. */
  islandEnabled?: boolean;
}

/**
 * Phone shell shown below the mobile breakpoint, rendered from the same app
 * registry as the desktop: home-screen icon grid, each app as a full-screen
 * scrollable sheet. No dragging/resizing. The bottom dock is rendered by the
 * caller above this shell (higher z-index) so it stays reachable over sheets.
 */
export function MobileShell({ theme, onToggleTheme, activeApp, onOpenApp, onCloseSheet, renderAppContent, islandEnabled = true }: Props) {
  const now = useClock();
  const { islandOpen, closeIsland, toggleIsland, pillRef, panelRef } = useIsland({ enabled: islandEnabled });
  // v2 ticket 06: spring slide/fade sheet entrance, gated identically to
  // desktop motion (reduced-motion OR low-power => instant end state).
  const motionDisabled = useMotionDisabled();
  const closeSheetRef = useRef<HTMLButtonElement>(null);
  const previousActiveAppId = useRef<string | null>(null);

  // Focus management for keyboard users: opening a sheet focuses its close
  // control; closing it returns focus to the originating home-grid button
  // (the grid unmounts while a sheet is open, so restore after it remounts).
  useEffect(() => {
    if (activeApp) {
      closeSheetRef.current?.focus();
    } else if (previousActiveAppId.current) {
      document
        .querySelector<HTMLElement>(`[data-mobile-app="${previousActiveAppId.current}"]`)
        ?.focus();
    }
    previousActiveAppId.current = activeApp?.id ?? null;
  }, [activeApp]);

  useEffect(() => {
    if (!activeApp) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseSheet();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeApp, onCloseSheet]);

  return (
    <div
      data-testid="mobile-shell"
      className="fixed inset-0 z-[60] flex w-full max-w-full flex-col overflow-x-hidden"
    >
      {activeApp ? (
        <motion.section
          key={activeApp.id}
          role="dialog"
          aria-label={activeApp.title}
          data-motion-disabled={motionDisabled ? 'true' : 'false'}
          initial={motionDisabled ? { opacity: 1 } : { opacity: 0, x: 48 }}
          animate={{ opacity: 1, x: 0 }}
          transition={motionDisabled ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 26 }}
          className="glass-window absolute inset-0 flex w-full max-w-full flex-col overflow-x-hidden"
        >
          <header className="flex shrink-0 items-center gap-2 px-3 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))]">
            <button
              ref={closeSheetRef}
              type="button"
              aria-label={fillTemplate(content.copy.shell.mobileCloseSheetLabel, { title: activeApp.title })}
              onClick={onCloseSheet}
              title={content.copy.shell.mobileBackToHomeTitle}
              className="flex min-h-11 shrink-0 items-center gap-0.5 rounded-full px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
            >
              <ChevronLeft aria-hidden="true" className="h-4 w-4" /> {content.copy.shell.mobileHomeButton}
            </button>
            <h2 className="font-mono-os min-w-0 flex-1 truncate text-center text-base font-semibold">{activeApp.title}</h2>
            <ThemeToggleButton theme={theme} onToggleTheme={onToggleTheme} />
          </header>
          <div
            data-testid="mobile-sheet-scroll"
            className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto pb-32"
          >
            {/* Recruiter quick view (v5-05) stacks above About on mobile:
                same card as desktop, all three actions kept. */}
            {activeApp.id === 'about-me' && (
              <RecruiterWidget
                onViewProjects={() => onOpenApp('projects')}
                onContact={() => onOpenApp('contact')}
                className="mx-3 mt-1"
              />
            )}
            {/* h-full gives sheet apps (terminal/feeds) a bounded height so
                their internal scroll areas work and the terminal prompt row
                stays visible above the soft keyboard; longer natural-height
                apps overflow this wrapper and the sheet scroll still applies. */}
            <div className="h-full min-w-0">{renderAppContent(activeApp)}</div>
          </div>
        </motion.section>
      ) : (
        <>
          <header className="flex shrink-0 items-center justify-between gap-2 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
            <span className="min-w-0 truncate rounded-full bg-black/60 px-2.5 py-1 font-mono-os text-sm font-medium text-white [text-shadow:0_1px_4px_rgba(0,0,0,0.6)]">
              {content.identity.name}
            </span>
            <div className="flex shrink-0 items-center gap-2">
              <button
                ref={(el) => { pillRef.current = el; }}
                type="button"
                aria-label={fillTemplate(content.copy.island.pillLabel, { clock: formatClockText(now, content.copy.shell.clockFormat) })}
                aria-expanded={islandOpen}
                onClick={toggleIsland}
                className="min-h-11 rounded-full bg-black/60 px-3 font-mono-os text-sm font-medium tabular-nums text-white focus-visible:outline-2 focus-visible:outline-white"
              >
                {formatClockText(now, content.copy.shell.clockFormat)}
              </button>
              <ThemeToggleButton theme={theme} onToggleTheme={onToggleTheme} />
            </div>
          </header>
          {islandOpen && (
            <IslandPanel now={now} onOpenApp={onOpenApp} onClose={closeIsland} pillRef={pillRef} panelRef={panelRef} />
          )}
          <main className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-4 pb-32 pt-6">
            <RecruiterWidget
              onViewProjects={() => onOpenApp('projects')}
              onContact={() => onOpenApp('contact')}
              className="mx-auto mb-5 w-full max-w-md"
            />
            <div
              data-testid="mobile-home-grid"
              className="mx-auto grid w-full max-w-md grid-cols-4 gap-x-2 gap-y-5"
              aria-label={content.copy.shell.mobileHomeScreenLabel}
            >
              {APPS.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  data-mobile-app={app.id}
                  aria-label={fillTemplate(content.copy.shell.openAppLabel, { title: app.title })}
                  onClick={() => onOpenApp(app.id)}
                  className="flex min-w-0 flex-col items-center gap-1 rounded-xl p-1 text-white transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <AppIcon
                    app={app}
                    className="aspect-square w-full max-w-14"
                    iconClassName="h-7 w-7"
                  />
                  <span className="w-fit max-w-full break-words rounded bg-black/60 px-1 text-center text-[11px] font-medium leading-tight [text-shadow:0_1px_3px_rgba(0,0,0,0.7)]">
                    {app.title}
                  </span>
                </button>
              ))}
            </div>
          </main>
        </>
      )}
    </div>
  );
}
