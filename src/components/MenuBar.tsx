import { useEffect, useRef, useState } from 'react';
import type { Theme } from '../os/theme';
import { content } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';
import { useClock, formatClockText } from '../os/useClock';
import { useIsland } from '../os/useIsland';
import { appById, type AppId } from '../apps/registry';
import { Search } from 'lucide-react';
import { ThemeToggleButton } from './ThemeToggleButton';
import { IslandPanel } from './IslandPanel';

interface Props {
  theme: Theme;
  onToggleTheme: () => void;
  onAbout: () => void;
  onRestart: () => void;
  onShutdown: () => void;
  /** Lock-screen re-entry (v4 ticket 02); omitted = no Lock item (non-desktop phases). */
  onLock?: () => void;
  /** Activities overview opener (v2 ticket 03); omitted = no button. */
  onActivities?: () => void;
  activitiesOpen?: boolean;
  /** Island app launcher (v4-04): opens an app via the existing WM seam. */
  onOpenApp?: (id: AppId) => void;
  /** Spotlight opener (v5-03 menu-bar control); omitted = no search button. */
  onSpotlight?: () => void;
  /** Island power-phase gate: only the desktop phase may open it. */
  islandEnabled?: boolean;
  /**
   * Focused-app title beside the logo (v4 code-review #8). Deterministic
   * rule: the focused open window's title when the WM reports one, else the
   * identity name (today's fallback). Omitted = identity name.
   */
  focusedAppTitle?: string;
}

/** Typographic app shortcuts shown after the brand (mockup order, no Terminal). */
const MENU_APP_IDS: AppId[] = ['about-me', 'projects', 'feeds', 'experience', 'contact'];

export function MenuBar({ theme, onToggleTheme, onAbout, onRestart, onShutdown, onLock, onActivities, activitiesOpen, onOpenApp, onSpotlight, islandEnabled = true, focusedAppTitle }: Props) {
  const now = useClock();
  const { islandOpen, closeIsland, toggleIsland, pillRef, panelRef } = useIsland({ enabled: islandEnabled });
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const logoButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        logoButtonRef.current?.focus();
      }
    }
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);
  const clockText = formatClockText(now);
  const copy = content.copy.shell;

  const item = 'block w-full rounded-md px-3 py-1 text-left text-sm hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:bg-white/15';
  const control = 'rounded-md px-2 py-0.5 leading-none hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:hover:bg-white/15';

  // Selecting a menu item unmounts it; move focus back to the logo button
  // first so keyboard users never lose their place to <body>. (The About
  // dialog then takes focus to its OK button, with the logo as its restore
  // target — see AboutDialog.)
  function selectItem(action: () => void) {
    setMenuOpen(false);
    logoButtonRef.current?.focus();
    action();
  }

  return (
    <header className="glass fixed inset-x-0 top-0 z-[90] flex h-9 items-center justify-between gap-3 px-3 text-[13px] text-neutral-800 dark:text-neutral-100">
      <div ref={menuRef} className="relative flex min-w-0 items-center gap-2.5">
        <button
          ref={logoButtonRef}
          type="button"
          aria-label={copy.osMenuLabel}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
          className="flex h-6 w-6 items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
        >
          {/* Original M mark for Mershy OS (no trademarked artwork). */}
          <span
            aria-hidden="true"
            className="flex h-5 w-5 items-center justify-center rounded-[7px] bg-gradient-to-br from-neutral-800 to-black text-[11px] font-black leading-none text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] dark:from-white dark:to-neutral-300 dark:text-neutral-900"
          >
            M
          </span>
        </button>
        <span className="shrink-0 font-semibold tracking-tight">{copy.osBrand}</span>
        <nav aria-label={copy.menuNavLabel} className="hidden items-center gap-0.5 md:flex">
          {MENU_APP_IDS.map((id) => {
            const app = appById(id);
            if (!app) return null;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onOpenApp?.(id)}
                className="rounded-md px-2 py-0.5 font-medium leading-none hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:hover:bg-white/15"
              >
                {app.menuLabel ?? app.title}
              </button>
            );
          })}
        </nav>
        <span
          data-testid="focused-app-title"
          className="font-mono-os hidden min-w-0 truncate text-[12px] lg:inline"
        >
          {focusedAppTitle ?? content.identity.name}
        </span>
        {menuOpen && (
          <div className="glass absolute left-0 top-10 z-[95] w-52 rounded-[var(--os-radius-md)] p-1.5" role="menu" aria-label={copy.osMenuItemsLabel}>
            <button type="button" role="menuitem" className={item} onClick={() => selectItem(onAbout)}>
              {copy.menuAboutItem}
            </button>
            <button type="button" role="menuitem" className={item} onClick={() => selectItem(onRestart)}>
              {copy.menuRestartItem}
            </button>
            <button type="button" role="menuitem" className={item} onClick={() => selectItem(onShutdown)}>
              {copy.menuShutdownItem}
            </button>
            {onLock && (
              <button type="button" role="menuitem" className={item} onClick={() => selectItem(onLock)}>
                {copy.menuLockItem}
              </button>
            )}
          </div>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {onSpotlight && (
          <button
            type="button"
            aria-label={copy.spotlightOpenLabel}
            onClick={onSpotlight}
            className={control}
          >
            <Search aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        )}
        {onActivities && (
          <button
            type="button"
            aria-expanded={activitiesOpen ?? false}
            onClick={onActivities}
            className={`${control} font-medium`}
          >
            {copy.activitiesButton}
          </button>
        )}
        <ThemeToggleButton theme={theme} onToggleTheme={onToggleTheme} variant="compact" />
        <button
          ref={(el) => { pillRef.current = el; }}
          type="button"
          data-testid="menu-clock"
          aria-label={fillTemplate(content.copy.island.pillLabel, { clock: clockText })}
          aria-expanded={islandOpen}
          onClick={toggleIsland}
          className="rounded-full px-2.5 py-0.5 font-mono-os tabular-nums leading-none hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-blue-500 dark:hover:bg-white/15"
        >
          {clockText}
        </button>
      </div>
      {islandOpen && onOpenApp && (
        <IslandPanel now={now} onOpenApp={onOpenApp} onClose={closeIsland} pillRef={pillRef} panelRef={panelRef} />
      )}
    </header>
  );
}
