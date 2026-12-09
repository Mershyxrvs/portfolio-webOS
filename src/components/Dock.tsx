import { useEffect, useState } from 'react';
import { APPS } from '../apps/registry';
import { isRunning, type WindowManagerState } from '../os/windowManager';

interface Props {
  wm: WindowManagerState;
  onOpenApp: (id: string) => void;
  /** Mobile only: app whose sheet is open (shown as the active dock item). */
  activeAppId?: string | null;
  /** Mobile only: when set, a Home button returns to the home-screen grid. */
  onHome?: () => void;
}

/** Live `prefers-reduced-motion` read (same direct matchMedia pattern App uses). */
function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    try {
      return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  });
  useEffect(() => {
    let mql: MediaQueryList;
    try {
      mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    } catch {
      return;
    }
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mql.addEventListener?.('change', onChange);
    mql.addListener?.(onChange);
    return () => {
      mql.removeEventListener?.('change', onChange);
      mql.removeListener?.(onChange);
    };
  }, []);
  return reduced;
}

export function Dock({ wm, onOpenApp, activeAppId, onHome }: Props) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  // Reduced motion: no magnification grow (and no transition) at all.
  const reducedMotion = usePrefersReducedMotion();

  return (
    <nav
      aria-label="Dock"
      className="glass fixed bottom-3 left-1/2 z-[90] flex max-w-[calc(100vw-1rem)] -translate-x-1/2 items-end gap-2 rounded-[26px] px-3 pb-2 pt-2"
      onMouseLeave={() => setHoverIndex(null)}
    >
      {onHome && (
        <button
          type="button"
          aria-label="Home screen (dock)"
          onClick={onHome}
          className="relative flex flex-col items-center focus-visible:outline-2 focus-visible:outline-blue-500"
        >
          <span
            aria-hidden="true"
            className="flex h-12 w-12 items-center justify-center rounded-[13px] bg-gradient-to-br from-neutral-200/80 to-neutral-400/70 text-[22px] shadow-lg ring-1 ring-white/50 max-md:h-10 max-md:w-10 dark:from-neutral-600/80 dark:to-neutral-800/70"
          >
            ⌂
          </span>
        </button>
      )}
      {APPS.map((app, i) => {
        const distance = hoverIndex === null ? 99 : Math.abs(hoverIndex - i);
        const scale = reducedMotion ? 1 : distance === 0 ? 1.28 : distance === 1 ? 1.12 : 1;
        const running = isRunning(wm, app.id) || activeAppId === app.id;
        return (
          <button
            key={app.id}
            type="button"
            data-dock-app={app.id}
            aria-label={`${app.title} (dock)`}
            aria-current={activeAppId === app.id ? 'true' : undefined}
            onClick={() => onOpenApp(app.id)}
            onMouseEnter={() => setHoverIndex(i)}
            onFocus={() => setHoverIndex(i)}
            onBlur={() => setHoverIndex(null)}
            className="group relative flex flex-col items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
            style={{ transform: `scale(${scale})`, transformOrigin: 'bottom center', transition: reducedMotion ? 'none' : 'transform 140ms ease-out' }}
          >
            <span
              aria-hidden="true"
              className={`flex h-12 w-12 items-center justify-center rounded-[13px] bg-gradient-to-br ${app.gradient} text-[22px] shadow-lg ring-1 ring-white/50 max-md:h-10 max-md:w-10`}
            >
              {app.glyph}
            </span>
            {running && (
              <span
                data-testid={`dock-dot-${app.id}`}
                aria-hidden="true"
                className="absolute -bottom-1.5 h-1.5 w-1.5 rounded-full bg-neutral-800/80 dark:bg-white/90"
              />
            )}
          </button>
        );
      })}
    </nav>
  );
}
