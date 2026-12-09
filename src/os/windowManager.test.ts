import { describe, expect, it } from 'vitest';
import {
  centeredGeometry,
  createInitialWindowState,
  frontmostId,
  windowReducer,
  DEFAULT_WINDOW_SIZE,
} from './windowManager';

const IDS = ['about-me', 'projects', 'feeds'];
const VP = { width: 1280, height: 800 };

describe('window manager initial state', () => {
  it('opens only the default app, centered, and leaves others closed', () => {
    const s = createInitialWindowState(IDS, { viewport: VP, defaultAppId: 'about-me' });
    expect(s.windows['about-me'].status).toBe('open');
    expect(s.windows['projects'].status).toBe('closed');
    expect(s.windows['feeds'].status).toBe('closed');
    expect(s.focusedId).toBe('about-me');
    const expected = centeredGeometry(VP, DEFAULT_WINDOW_SIZE);
    expect(s.windows['about-me'].geometry).toEqual(expected);
    expect(s.windows['about-me'].maximized).toBe(false);
  });

  it('centers geometry arithmetic', () => {
    expect(centeredGeometry({ width: 1000, height: 700 }, { width: 400, height: 300 })).toEqual({
      x: 300,
      y: 200,
      width: 400,
      height: 300,
    });
  });
});

describe('window manager transitions', () => {
  it('open brings a closed window to front; focusing another reorders z', () => {
    let s = createInitialWindowState(IDS, { viewport: VP, defaultAppId: 'about-me' });
    s = windowReducer(s, { type: 'open', appId: 'projects' });
    expect(frontmostId(s)).toBe('projects');
    expect(s.focusedId).toBe('projects');
    s = windowReducer(s, { type: 'focus', appId: 'about-me' });
    expect(frontmostId(s)).toBe('about-me');
    expect(s.windows['about-me'].zIndex).toBeGreaterThan(s.windows['projects'].zIndex);
    // both remain open
    expect(s.windows['projects'].status).toBe('open');
  });

  it('opening an already-open window focuses it without closing others', () => {
    let s = createInitialWindowState(IDS, { viewport: VP, defaultAppId: 'about-me' });
    s = windowReducer(s, { type: 'open', appId: 'projects' });
    s = windowReducer(s, { type: 'open', appId: 'about-me' });
    expect(s.windows['about-me'].status).toBe('open');
    expect(frontmostId(s)).toBe('about-me');
  });

  it('close closes and focus falls to next frontmost open window; reopening works', () => {
    let s = createInitialWindowState(IDS, { viewport: VP, defaultAppId: 'about-me' });
    s = windowReducer(s, { type: 'open', appId: 'projects' });
    s = windowReducer(s, { type: 'close', appId: 'projects' });
    expect(s.windows['projects'].status).toBe('closed');
    expect(s.focusedId).toBe('about-me');
    s = windowReducer(s, { type: 'open', appId: 'projects' });
    expect(s.windows['projects'].status).toBe('open');
    expect(frontmostId(s)).toBe('projects');
  });

  it('minimize then restore (and open-as-restore) preserves geometry', () => {
    let s = createInitialWindowState(IDS, { viewport: VP, defaultAppId: 'about-me' });
    s = windowReducer(s, { type: 'move', appId: 'about-me', x: 111, y: 222 });
    s = windowReducer(s, { type: 'minimize', appId: 'about-me' });
    expect(s.windows['about-me'].status).toBe('minimized');
    expect(s.focusedId).toBeNull();
    s = windowReducer(s, { type: 'restore', appId: 'about-me' });
    expect(s.windows['about-me'].status).toBe('open');
    expect(s.windows['about-me'].geometry).toMatchObject({ x: 111, y: 222 });
    expect(frontmostId(s)).toBe('about-me');
    // minimize again, open via dock also restores
    s = windowReducer(s, { type: 'minimize', appId: 'about-me' });
    s = windowReducer(s, { type: 'open', appId: 'about-me' });
    expect(s.windows['about-me'].status).toBe('open');
    expect(s.windows['about-me'].geometry).toMatchObject({ x: 111, y: 222 });
  });

  it('maximize stores restore geometry and unmaximize restores it exactly', () => {
    let s = createInitialWindowState(IDS, { viewport: VP, defaultAppId: 'about-me' });
    s = windowReducer(s, { type: 'move', appId: 'about-me', x: 50, y: 60 });
    const before = { ...s.windows['about-me'].geometry };
    s = windowReducer(s, { type: 'maximize', appId: 'about-me' });
    expect(s.windows['about-me'].maximized).toBe(true);
    expect(s.windows['about-me'].restoreGeometry).toEqual(before);
    // moving while maximized is a no-op for restore geometry
    s = windowReducer(s, { type: 'move', appId: 'about-me', x: 999, y: 999 });
    expect(s.windows['about-me'].restoreGeometry).toEqual(before);
    s = windowReducer(s, { type: 'unmaximize', appId: 'about-me' });
    expect(s.windows['about-me'].maximized).toBe(false);
    expect(s.windows['about-me'].geometry).toEqual(before);
    expect(s.windows['about-me'].restoreGeometry).toBeNull();
  });

  it('maximize while maximized / unmaximize while not maximized are no-ops', () => {
    let s = createInitialWindowState(IDS, { viewport: VP, defaultAppId: 'about-me' });
    const before = { ...s.windows['about-me'].geometry };
    s = windowReducer(s, { type: 'unmaximize', appId: 'about-me' });
    expect(s.windows['about-me'].geometry).toEqual(before);
    s = windowReducer(s, { type: 'maximize', appId: 'about-me' });
    s = windowReducer(s, { type: 'maximize', appId: 'about-me' });
    expect(s.windows['about-me'].restoreGeometry).toEqual(before);
  });

  it('close clears maximized state but keeps last geometry for reopen', () => {
    let s = createInitialWindowState(IDS, { viewport: VP, defaultAppId: 'about-me' });
    s = windowReducer(s, { type: 'move', appId: 'about-me', x: 77, y: 88 });
    s = windowReducer(s, { type: 'maximize', appId: 'about-me' });
    s = windowReducer(s, { type: 'close', appId: 'about-me' });
    expect(s.windows['about-me'].maximized).toBe(false);
    s = windowReducer(s, { type: 'open', appId: 'about-me' });
    expect(s.windows['about-me'].geometry).toMatchObject({ x: 77, y: 88 });
  });

  it('focus on a minimized window restores it to front', () => {
    let s = createInitialWindowState(IDS, { viewport: VP, defaultAppId: 'about-me' });
    s = windowReducer(s, { type: 'open', appId: 'projects' });
    s = windowReducer(s, { type: 'minimize', appId: 'projects' });
    s = windowReducer(s, { type: 'focus', appId: 'projects' });
    expect(s.windows['projects'].status).toBe('open');
    expect(frontmostId(s)).toBe('projects');
  });

  it('actions on closed windows (minimize/maximize/focus/move) are no-ops except open', () => {
    const s0 = createInitialWindowState(IDS, { viewport: VP, defaultAppId: 'about-me' });
    for (const a of [
      { type: 'minimize' as const, appId: 'projects' },
      { type: 'maximize' as const, appId: 'projects' },
      { type: 'focus' as const, appId: 'projects' },
      { type: 'restore' as const, appId: 'projects' },
    ]) {
      const s = windowReducer(s0, a);
      expect(s.windows['projects'].status).toBe('closed');
    }
    const s = windowReducer(s0, { type: 'move', appId: 'projects', x: 1, y: 2 });
    expect(s.windows['projects'].geometry.x).not.toBe(1);
  });

  it('unknown app ids are ignored', () => {
    const s0 = createInitialWindowState(IDS, { viewport: VP, defaultAppId: 'about-me' });
    const s = windowReducer(s0, { type: 'open', appId: 'nope' });
    expect(s.windows['nope']).toBeUndefined();
    expect(s).toBe(s0);
  });
});
