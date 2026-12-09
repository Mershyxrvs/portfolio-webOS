import { useState } from 'react';
import { APPS } from '../apps/registry';
import { isRunning, type WindowManagerState } from '../os/windowManager';

interface Props {
  wm: WindowManagerState;
  onOpenApp: (id: string) => void;
}

export function Dock({ wm, onOpenApp }: Props) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  return (
    <nav
      aria-label="Dock"
      className="glass fixed bottom-3 left-1/2 z-[90] flex -translate-x-1/2 items-end gap-2 rounded-[26px] px-3 pb-2 pt-2"
      onMouseLeave={() => setHoverIndex(null)}
    >
      {APPS.map((app, i) => {
        const distance = hoverIndex === null ? 99 : Math.abs(hoverIndex - i);
        const scale = distance === 0 ? 1.28 : distance === 1 ? 1.12 : 1;
        const running = isRunning(wm, app.id);
        return (
          <button
            key={app.id}
            type="button"
            aria-label={`${app.title} (dock)`}
            onClick={() => onOpenApp(app.id)}
            onMouseEnter={() => setHoverIndex(i)}
            onFocus={() => setHoverIndex(i)}
            onBlur={() => setHoverIndex(null)}
            className="group relative flex flex-col items-center focus-visible:outline-2 focus-visible:outline-blue-500"
            style={{ transform: `scale(${scale})`, transformOrigin: 'bottom center', transition: 'transform 140ms ease-out' }}
          >
            <span
              aria-hidden="true"
              className={`flex h-12 w-12 items-center justify-center rounded-[13px] bg-gradient-to-br ${app.gradient} text-[22px] shadow-lg ring-1 ring-white/50`}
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
