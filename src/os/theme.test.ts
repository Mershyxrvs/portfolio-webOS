import { describe, expect, it } from 'vitest';
import {
  resolveTheme,
  toggleTheme,
  THEME_STORAGE_KEY,
  parseStoredTheme,
  wallpaperPathForTheme,
  wallpaperVariantForTheme,
} from './theme';

describe('theme resolution', () => {
  it('defaults to light when nothing stored', () => {
    expect(resolveTheme(null)).toBe('light');
  });
  it('persisted explicit choice wins over the light default', () => {
    expect(resolveTheme('light')).toBe('light');
    expect(resolveTheme('dark')).toBe('dark');
  });
  it('invalid stored values fall back to the light default', () => {
    expect(resolveTheme('sepia')).toBe('light');
    expect(parseStoredTheme('bogus')).toBeNull();
    expect(parseStoredTheme('dark')).toBe('dark');
  });
  it('toggle flips', () => {
    expect(toggleTheme('light')).toBe('dark');
    expect(toggleTheme('dark')).toBe('light');
  });
  it('storage key is stable', () => {
    expect(THEME_STORAGE_KEY).toBe('pf-theme');
  });
});

describe('wallpaper follows the resolved theme (v5)', () => {
  const wallpapers = {
    day: '/assets/wallpaper-day.webp',
    night: '/assets/wallpaper-night.webp',
  };

  it('light theme selects the day artwork, dark theme the night artwork', () => {
    expect(wallpaperVariantForTheme('light')).toBe('day');
    expect(wallpaperVariantForTheme('dark')).toBe('night');
    expect(wallpaperPathForTheme('light', wallpapers)).toBe(wallpapers.day);
    expect(wallpaperPathForTheme('dark', wallpapers)).toBe(wallpapers.night);
  });
});
