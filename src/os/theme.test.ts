import { describe, expect, it } from 'vitest';
import { resolveTheme, toggleTheme, THEME_STORAGE_KEY, parseStoredTheme } from './theme';

describe('theme resolution', () => {
  it('defaults to system preference when nothing stored', () => {
    expect(resolveTheme(null, true)).toBe('dark');
    expect(resolveTheme(null, false)).toBe('light');
  });
  it('persisted explicit choice wins over system', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });
  it('invalid stored values fall back to system', () => {
    expect(resolveTheme('sepia', true)).toBe('dark');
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
