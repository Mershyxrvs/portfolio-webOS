export type Theme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'pf-theme';

export function parseStoredTheme(value: string | null): Theme | null {
  if (value === 'light' || value === 'dark') return value;
  return null;
}

export function resolveTheme(stored: string | null, systemPrefersDark: boolean): Theme {
  const parsed = parseStoredTheme(stored);
  if (parsed) return parsed;
  return systemPrefersDark ? 'dark' : 'light';
}

export function toggleTheme(theme: Theme): Theme {
  return theme === 'dark' ? 'light' : 'dark';
}

export function readStoredTheme(storage: Pick<Storage, 'getItem'> | null = (() => {
  try { return window.localStorage; } catch { return null; }
})()): Theme | null {
  try {
    return parseStoredTheme(storage?.getItem(THEME_STORAGE_KEY) ?? null);
  } catch {
    return null;
  }
}

export function persistTheme(theme: Theme, storage: Pick<Storage, 'setItem'> | null = (() => {
  try { return window.localStorage; } catch { return null; }
})()): void {
  try { storage?.setItem(THEME_STORAGE_KEY, theme); } catch { /* private mode */ }
}
