import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { AppEntry, AppId } from '../apps/registry';
import { content } from '../content/content';
import { elementCenter, type Point } from '../os/motion';
import { AppIcon } from './AppIcon';
import { useFocusTrap } from '../os/useFocusTrap';

interface Props {
  apps: AppEntry[];
  /** `originPoint` = this dialog's measured center at select time (launch origin). */
  onSelect: (appId: AppId, originPoint?: Point | null) => void;
  onClose: () => void;
}

/** Case-insensitive substring filter over app names (v1: apps only). */
export function filterApps(apps: AppEntry[], query: string): AppEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return apps;
  return apps.filter((a) => a.title.toLowerCase().includes(q));
}

export function Spotlight({ apps, onSelect, onClose }: Props) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, true);

  const results = useMemo(() => filterApps(apps, query), [apps, query]);
  const active = results.length > 0 ? Math.min(activeIndex, results.length - 1) : 0;

  useEffect(() => {
    // Remember who had focus so closing (Esc / select / Cmd+K) returns it
    // there instead of dropping focus to <body> when the input unmounts.
    const previouslyFocused = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    return () => {
      if (previouslyFocused?.isConnected) previouslyFocused.focus();
    };
  }, []);

  function select(index: number) {
    const app = results[index];
    if (!app) return;
    onSelect(app.id, elementCenter(dialogRef.current));
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (results.length > 0) setActiveIndex((i) => (i + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (results.length > 0) setActiveIndex((i) => (i - 1 + results.length) % results.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      select(active);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  }

  return (
    <div
      className="fixed inset-0 z-[110] flex items-start justify-center bg-black/25 p-4 pt-[12vh]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={content.copy.shell.spotlightSearchLabel}
        className="glass glass-scrim w-full max-w-md overflow-hidden rounded-[var(--os-radius-lg)]"
      >
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label={content.copy.shell.spotlightSearchAppsLabel}
          aria-expanded={results.length > 0}
          aria-controls="spotlight-listbox"
          aria-activedescendant={results[active] ? `spotlight-option-${results[active].id}` : undefined}
          placeholder={content.copy.shell.spotlightPlaceholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={onKeyDown}
          className="w-full bg-transparent px-4 py-3 text-base text-neutral-900 outline-none placeholder:text-neutral-600 dark:text-neutral-100 dark:placeholder:text-neutral-300"
        />
        {results.length > 0 ? (
          <ul id="spotlight-listbox" role="listbox" aria-label={content.copy.shell.spotlightAppsLabel} className="max-h-72 overflow-y-auto p-1.5">
            {results.map((app, i) => (
              <li key={app.id}>
                <button
                  type="button"
                  tabIndex={-1}
                  role="option"
                  id={`spotlight-option-${app.id}`}
                  aria-selected={i === active}
                  onMouseEnter={() => setActiveIndex(i)}
                  onClick={() => select(i)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                    i === active
                      ? 'bg-blue-500 text-white'
                      : 'text-neutral-900 dark:text-neutral-100'
                  }`}
                >
                  <AppIcon app={app} className="h-7 w-7 shrink-0" iconClassName="h-4 w-4" />
                  {app.title}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 py-3 text-sm text-neutral-600 dark:text-neutral-400">{content.copy.shell.spotlightNoResults}</p>
        )}
      </div>
    </div>
  );
}
