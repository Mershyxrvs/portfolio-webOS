import { useEffect, useRef, useState } from 'react';
import type { Theme } from '../os/theme';
import { content } from '../content/content';
import { Apple } from 'lucide-react';
import { ThemeToggleButton } from './ThemeToggleButton';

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
}

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

export function MenuBar({ theme, onToggleTheme, onAbout, onRestart, onShutdown, onLock, onActivities, activitiesOpen }: Props) {
  const now = useClock();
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
  const dateStr = now.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  const timeStr = now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

  const item = 'block w-full rounded-md px-3 py-1 text-left text-sm hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:bg-white/15';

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
    <header className="glass fixed inset-x-0 top-0 z-[90] flex h-9 items-center justify-between px-3 text-[13px] text-neutral-800 dark:text-neutral-100">
      <div ref={menuRef} className="relative flex items-center gap-3">
        <button
          ref={logoButtonRef}
          type="button"
          aria-label={content.copy.shell.appleMenuLabel}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
          className="rounded-md px-2 py-0.5 text-base leading-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
        >
          {/* Apple-style logo mark (lucide glyph; no trademarked artwork) */}
          <Apple aria-hidden="true" className="h-4 w-4" />
        </button>
        <span className="font-mono-os hidden sm:inline">{content.identity.name}</span>
        {onActivities && (
          <button
            type="button"
            aria-expanded={activitiesOpen ?? false}
            onClick={onActivities}
            className="rounded-md px-2 py-0.5 font-medium leading-none hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:hover:bg-white/15"
          >
            {content.copy.shell.activitiesButton}
          </button>
        )}
        {menuOpen && (
          <div className="glass absolute left-0 top-10 z-[95] w-52 rounded-xl p-1.5" role="menu" aria-label={content.copy.shell.appleMenuItemsLabel}>
            <button type="button" role="menuitem" className={item} onClick={() => selectItem(onAbout)}>
              {content.copy.shell.menuAboutItem}
            </button>
            <button type="button" role="menuitem" className={item} onClick={() => selectItem(onRestart)}>
              {content.copy.shell.menuRestartItem}
            </button>
            <button type="button" role="menuitem" className={item} onClick={() => selectItem(onShutdown)}>
              {content.copy.shell.menuShutdownItem}
            </button>
            {onLock && (
              <button type="button" role="menuitem" className={item} onClick={() => selectItem(onLock)}>
                {content.copy.shell.menuLockItem}
              </button>
            )}
          </div>
        )}
      </div>
      <div className="flex items-center gap-3">
        <ThemeToggleButton theme={theme} onToggleTheme={onToggleTheme} variant="compact" />
        <span data-testid="menu-clock" className="font-mono-os tabular-nums">
          {dateStr} · {timeStr}
        </span>
      </div>
    </header>
  );
}
