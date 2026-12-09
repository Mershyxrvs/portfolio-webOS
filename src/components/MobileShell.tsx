import { useEffect, useRef, type ReactNode } from 'react';
import { APPS, type AppEntry } from '../apps/registry';
import { content } from '../content/content';
import type { Theme } from '../os/theme';

interface Props {
  theme: Theme;
  onToggleTheme: () => void;
  /** App whose full-screen sheet is open, or null when on the home grid. */
  activeApp: AppEntry | null;
  onOpenApp: (id: string) => void;
  onCloseSheet: () => void;
  /** Same window-content rendering the desktop windows use. */
  renderAppContent: (app: AppEntry) => ReactNode;
}

function ThemeToggleButton({ theme, onToggleTheme }: { theme: Theme; onToggleTheme: () => void }) {
  return (
    <button
      type="button"
      aria-label="Toggle theme"
      onClick={onToggleTheme}
      title={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}
      className="glass flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
    >
      <span aria-hidden="true">{theme === 'dark' ? '☀️' : '🌙'}</span>
    </button>
  );
}

/**
 * Phone shell shown below the mobile breakpoint, rendered from the same app
 * registry as the desktop: home-screen icon grid, each app as a full-screen
 * scrollable sheet. No dragging/resizing. The bottom dock is rendered by the
 * caller above this shell (higher z-index) so it stays reachable over sheets.
 */
export function MobileShell({ theme, onToggleTheme, activeApp, onOpenApp, onCloseSheet, renderAppContent }: Props) {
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
        <section
          role="dialog"
          aria-label={activeApp.title}
          className="glass-window absolute inset-0 flex w-full max-w-full flex-col overflow-x-hidden"
        >
          <header className="flex shrink-0 items-center gap-2 px-3 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))]">
            <button
              ref={closeSheetRef}
              type="button"
              aria-label={`Close ${activeApp.title} sheet`}
              onClick={onCloseSheet}
              title="Back to home screen"
              className="flex h-10 shrink-0 items-center gap-0.5 rounded-full px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
            >
              <span aria-hidden="true">‹</span> Home
            </button>
            <h2 className="min-w-0 flex-1 truncate text-center text-base font-semibold">{activeApp.title}</h2>
            <ThemeToggleButton theme={theme} onToggleTheme={onToggleTheme} />
          </header>
          <div
            data-testid="mobile-sheet-scroll"
            className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto pb-32"
          >
            <div className="min-w-0">{renderAppContent(activeApp)}</div>
          </div>
        </section>
      ) : (
        <>
          <header className="flex shrink-0 items-center justify-between gap-2 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
            <span className="min-w-0 truncate rounded-full bg-black/45 px-2.5 py-1 font-mono-os text-sm font-medium text-white [text-shadow:0_1px_4px_rgba(0,0,0,0.6)]">
              {content.identity.name}
            </span>
            <ThemeToggleButton theme={theme} onToggleTheme={onToggleTheme} />
          </header>
          <main className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-4 pb-32 pt-6">
            <div
              data-testid="mobile-home-grid"
              className="mx-auto grid w-full max-w-md grid-cols-4 gap-x-2 gap-y-5"
              aria-label="Home screen apps"
            >
              {APPS.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  data-mobile-app={app.id}
                  aria-label={`Open ${app.title}`}
                  onClick={() => onOpenApp(app.id)}
                  className="flex min-w-0 flex-col items-center gap-1 rounded-xl p-1 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span
                    aria-hidden="true"
                    className={`flex aspect-square w-full max-w-14 items-center justify-center rounded-[14px] bg-gradient-to-br ${app.gradient} text-[26px] shadow-lg ring-1 ring-white/50`}
                  >
                    {app.glyph}
                  </span>
                  <span className="w-fit max-w-full break-words rounded bg-black/45 px-1 text-center text-[11px] font-medium leading-tight [text-shadow:0_1px_3px_rgba(0,0,0,0.7)]">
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
