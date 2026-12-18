import { describe, expect, it } from 'vitest';
import {
  centeredGeometry,
  createInitialWindowState,
  frontmostId,
  windowReducer,
  clampWindowPosition,
  clampGeometryToViewport,
  workArea,
  MENU_BAR_HEIGHT,
  MIN_VISIBLE_WIDTH,
  TITLEBAR_HEIGHT,
  DOCK_CLEARANCE,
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

  it('centers geometry arithmetic inside the work area above the dock', () => {
    // Work area for 1000x700: top 36, bottom inset 88 -> height 576.
    // y = 36 + (576 - 300) / 2 = 174.
    expect(centeredGeometry({ width: 1000, height: 700 }, { width: 400, height: 300 })).toEqual({
      x: 300,
      y: 174,
      width: 400,
      height: 300,
    });
  });

  it('exposes the work area: below the menu bar and above the dock', () => {
    expect(workArea({ width: 1280, height: 800 })).toEqual({
      x: 0,
      y: MENU_BAR_HEIGHT,
      width: 1280,
      height: 800 - MENU_BAR_HEIGHT - DOCK_CLEARANCE,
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

describe('drag bounds clamping (window can never be lost off-screen)', () => {
  const geom = { x: 100, y: 100, width: 640, height: 520 };
  const viewport = { width: 1280, height: 800 };

  it('clamps a drag far right/bottom so the whole window stays above the dock', () => {
    const p = clampWindowPosition(geom, 99999, 99999, viewport);
    expect(p.x).toBe(viewport.width - MIN_VISIBLE_WIDTH);
    // Work area bottom = 800 - 88; the 520px window's top is 192.
    expect(p.y).toBe(viewport.height - DOCK_CLEARANCE - geom.height);
    expect(p.y + geom.height).toBeLessThanOrEqual(viewport.height - DOCK_CLEARANCE);
  });

  it('clamps a drag far left/up so the window cannot be lost off the left or under the menu bar', () => {
    const p = clampWindowPosition(geom, -99999, -99999, viewport);
    expect(p.x).toBe(-(geom.width - MIN_VISIBLE_WIDTH));
    expect(p.y).toBe(MENU_BAR_HEIGHT);
  });

  it('leaves in-bounds positions untouched', () => {
    expect(clampWindowPosition(geom, 200, 150, viewport)).toEqual({ x: 200, y: 150 });
  });

  it('move action with a viewport clamps geometry in the window-manager path', () => {
    let s = createInitialWindowState(IDS, { viewport: VP, defaultAppId: 'about-me' });
    s = windowReducer(s, { type: 'move', appId: 'about-me', x: 99999, y: 99999, viewport });
    const g = s.windows['about-me'].geometry;
    expect(g.x).toBe(viewport.width - MIN_VISIBLE_WIDTH);
    expect(g.y).toBe(viewport.height - DOCK_CLEARANCE - g.height);
    s = windowReducer(s, { type: 'move', appId: 'about-me', x: -99999, y: -99999, viewport });
    const g2 = s.windows['about-me'].geometry;
    expect(g2.x).toBe(-(g2.width - MIN_VISIBLE_WIDTH));
    expect(g2.y).toBe(MENU_BAR_HEIGHT);
  });

  it('reclamp on viewport shrink pulls geometry (and restore geometry) back on-screen and shrinks oversized windows', () => {
    let s = createInitialWindowState(IDS, { viewport: VP, defaultAppId: 'about-me' });
    s = windowReducer(s, { type: 'move', appId: 'about-me', x: 1100, y: 700, viewport: VP });
    s = windowReducer(s, { type: 'maximize', appId: 'about-me' });
    const small = { width: 800, height: 600 };
    s = windowReducer(s, { type: 'viewportResize', viewport: small });
    const restored = s.windows['about-me'].restoreGeometry;
    expect(restored).not.toBeNull();
    expect(restored!.x).toBeLessThanOrEqual(small.width - MIN_VISIBLE_WIDTH);
    expect(restored!.y).toBeLessThanOrEqual(small.height - TITLEBAR_HEIGHT);
    expect(restored!.y).toBeGreaterThanOrEqual(MENU_BAR_HEIGHT);
    expect(restored!.width).toBeLessThanOrEqual(small.width);
    // Pure helper agrees with the reducer outcome.
    expect(clampGeometryToViewport(restored!, small)).toEqual(restored);
  });
});
