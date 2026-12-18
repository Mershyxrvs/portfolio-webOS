export type Theme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'pf-theme';

export function parseStoredTheme(value: string | null): Theme | null {
  if (value === 'light' || value === 'dark') return value;
  return null;
}

export function resolveTheme(stored: string | null): Theme {
  // v3: a stored explicit choice wins; otherwise light by default,
  // regardless of the OS dark preference.
  return parseStoredTheme(stored) ?? 'light';
}

export function toggleTheme(theme: Theme): Theme {
  return theme === 'dark' ? 'light' : 'dark';
}

/** v5: the static wallpaper variant that belongs to a resolved theme. */
export type WallpaperVariant = 'day' | 'night';

export function wallpaperVariantForTheme(theme: Theme): WallpaperVariant {
  return theme === 'dark' ? 'night' : 'day';
}

/**
 * v5: extend theme resolution to the wallpaper. Light = the alpine day
 * artwork, dark = the same landscape at night; one toggle drives both.
 */
export function wallpaperPathForTheme(
  theme: Theme,
  wallpapers: Record<WallpaperVariant, string>,
): string {
  return wallpapers[wallpaperVariantForTheme(theme)];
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
