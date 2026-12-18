import { describe, expect, it } from 'vitest';
import {
  centeredGeometry,
  createInitialWindowState,
  effectiveMinSize,
  frontmostId,
  resizeGeometry,
  windowReducer,
  clampWindowPosition,
  clampGeometryToViewport,
  workArea,
  homeGeometry,
  homeLayoutFitsSideBySide,
  HOME_LEFT_INSET,
  HOME_WIDGET_RESERVE,
  MENU_BAR_HEIGHT,
  MIN_VISIBLE_WIDTH,
  TITLEBAR_HEIGHT,
  DOCK_CLEARANCE,
  DEFAULT_WINDOW_SIZE,
  type HomeLayout,
  type WindowSizeSpec,
} from './windowManager';

const IDS = ['about-me', 'projects', 'feeds'];
const VP = { width: 1280, height: 800 };
const VIEWPORTS = [
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];
const SIZES: Record<string, WindowSizeSpec> = {
  'about-me': { defaultSize: { width: 640, height: 520 }, minSize: { width: 420, height: 340 } },
  projects: { defaultSize: { width: 1040, height: 640 }, minSize: { width: 600, height: 420 } },
};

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

describe('per-app default sizing (v5 parity 01)', () => {
  it('opens the default app at its declared size inside the work area at every target viewport', () => {
    for (const viewport of VIEWPORTS) {
      const s = createInitialWindowState(IDS, { viewport, defaultAppId: 'about-me', sizes: SIZES });
      const g = s.windows['about-me'].geometry;
      const area = workArea(viewport);
      expect(g.width).toBe(SIZES['about-me'].defaultSize.width);
      expect(g.height).toBe(SIZES['about-me'].defaultSize.height);
      expect(g.x).toBeGreaterThanOrEqual(0);
      expect(g.x + g.width).toBeLessThanOrEqual(viewport.width);
      expect(g.y).toBeGreaterThanOrEqual(area.y);
      expect(g.y + g.height).toBeLessThanOrEqual(area.y + area.height);
    }
  });

  it('shrinks a tall default to the work-area height at 1280x720', () => {
    const viewport = { width: 1280, height: 720 };
    const s = createInitialWindowState(IDS, { viewport, defaultAppId: 'projects', sizes: SIZES });
    const g = s.windows['projects'].geometry;
    expect(g.width).toBe(SIZES.projects.defaultSize.width);
    expect(g.height).toBe(workArea(viewport).height);
  });

  it('falls back to the shared default for an app with no declared size', () => {
    const s = createInitialWindowState(IDS, { viewport: VP, defaultAppId: 'feeds', sizes: SIZES });
    expect(s.windows['feeds'].geometry).toEqual(centeredGeometry(VP, DEFAULT_WINDOW_SIZE));
  });

  it('cascades non-default windows with a small offset without leaving the work area', () => {
    const s = createInitialWindowState(IDS, { viewport: VP, defaultAppId: 'about-me', sizes: SIZES });
    const about = s.windows['about-me'].geometry;
    const projects = s.windows['projects'].geometry;
    expect(projects.x).not.toBe(about.x);
    expect(projects.y).not.toBe(about.y);
    const area = workArea(VP);
    expect(projects.x).toBeGreaterThanOrEqual(0);
    expect(projects.x + projects.width).toBeLessThanOrEqual(VP.width);
    expect(projects.y + projects.height).toBeLessThanOrEqual(area.y + area.height);
  });

  it('effective minimum size never exceeds the work area', () => {
    const viewport = { width: 800, height: 600 };
    const area = workArea(viewport);
    expect(effectiveMinSize({ width: 900, height: 900 }, viewport)).toEqual({
      width: viewport.width,
      height: area.height,
    });
    expect(effectiveMinSize({ width: 400, height: 300 }, viewport)).toEqual({ width: 400, height: 300 });
  });
});

describe('home composition layout (v5 parity 10)', () => {
  const HOME: HomeLayout = { primaryId: 'about-me', secondaryId: 'projects' };
  const wide = { width: 1920, height: 1080 };
  const narrow = { width: 1280, height: 800 };

  it('places the two home windows side by side only when both default widths fit', () => {
    expect(homeLayoutFitsSideBySide(wide, SIZES, HOME)).toBe(true);
    expect(homeLayoutFitsSideBySide(narrow, SIZES, HOME)).toBe(false);
  });

  it('side by side: About sits left-aligned with the desktop inset, Projects to its right and lower', () => {
    const { primary, secondary } = homeGeometry(wide, SIZES, HOME);
    const area = workArea(wide);
    expect(primary.x).toBe(HOME_LEFT_INSET);
    expect(secondary.x).toBeGreaterThanOrEqual(primary.x + primary.width);
    expect(secondary.y).toBeGreaterThan(primary.y);
    for (const g of [primary, secondary]) {
      expect(g.y).toBeGreaterThanOrEqual(area.y);
      expect(g.y + g.height).toBeLessThanOrEqual(area.y + area.height);
      expect(g.x + g.width).toBeLessThanOrEqual(wide.width);
    }
  });

  it('below the threshold the windows cascade: Projects is offset and its title bar stays reachable', () => {
    const { primary, secondary } = homeGeometry(narrow, SIZES, HOME);
    expect(secondary.x).toBeGreaterThan(primary.x);
    expect(secondary.y).not.toBe(primary.y);
    // The cascade leaves the title bar outside the front window vertically,
    // so Projects can always be clicked/focused.
    expect(
      secondary.y + TITLEBAR_HEIGHT <= primary.y || secondary.y >= primary.y + TITLEBAR_HEIGHT,
    ).toBe(true);
    const area = workArea(narrow);
    expect(secondary.y + secondary.height).toBeLessThanOrEqual(area.y + area.height);
  });

  it('keeps the primary window below the widget reserve and above the dock at 1280x720', () => {
    const short = { width: 1280, height: 720 };
    const { primary } = homeGeometry(short, SIZES, HOME);
    const area = workArea(short);
    // The recruiter widget owns the top-left band; About's title bar must stay clear.
    expect(primary.y).toBeGreaterThanOrEqual(area.y + HOME_WIDGET_RESERVE);
    expect(primary.y + primary.height).toBeLessThanOrEqual(area.y + area.height);
  });

  it('createInitialWindowState opens both home apps with the primary focused in front', () => {
    const s = createInitialWindowState(IDS, {
      viewport: wide,
      defaultAppId: 'about-me',
      sizes: SIZES,
      homeLayout: HOME,
    });
    expect(s.windows['about-me'].status).toBe('open');
    expect(s.windows['projects'].status).toBe('open');
    expect(s.windows['feeds'].status).toBe('closed');
    expect(s.focusedId).toBe('about-me');
    expect(s.windows['about-me'].zIndex).toBeGreaterThan(s.windows['projects'].zIndex);
  });

  it('omitting the home layout keeps the single default window', () => {
    const s = createInitialWindowState(IDS, { viewport: wide, defaultAppId: 'about-me', sizes: SIZES });
    expect(s.windows['projects'].status).toBe('closed');
  });
});

describe('eight-way resize (v5 parity 01)', () => {
  const START = { x: 200, y: 150, width: 600, height: 400 };
  const MIN = { width: 400, height: 300 };

  it('grows from the south-east anchor keeping the top-left corner', () => {
    expect(resizeGeometry(START, 'se', 100, 50, MIN, VP)).toEqual({
      x: 200,
      y: 150,
      width: 700,
      height: 450,
    });
  });

  it('grows from the north-west moving the origin and keeping the bottom-right corner', () => {
    expect(resizeGeometry(START, 'nw', -100, -50, MIN, VP)).toEqual({
      x: 100,
      y: 100,
      width: 700,
      height: 450,
    });
  });

  it('resizes one edge at a time with the opposite edge fixed', () => {
    const west = resizeGeometry(START, 'w', 80, 0, MIN, VP);
    expect(west).toMatchObject({ x: 280, width: 520 });
    expect(west.x + west.width).toBe(START.x + START.width);
    const north = resizeGeometry(START, 'n', 0, 60, MIN, VP);
    expect(north).toMatchObject({ y: 210, height: 340 });
    expect(north.y + north.height).toBe(START.y + START.height);
  });

  it('never crosses the minimum size from any edge', () => {
    expect(resizeGeometry(START, 'se', -9999, -9999, MIN, VP)).toEqual({
      x: START.x,
      y: START.y,
      ...MIN,
    });
    const nw = resizeGeometry(START, 'nw', 9999, 9999, MIN, VP);
    expect(nw.width).toBe(MIN.width);
    expect(nw.height).toBe(MIN.height);
    expect(nw.x + nw.width).toBe(START.x + START.width);
    expect(nw.y + nw.height).toBe(START.y + START.height);
  });

  it('clamps the resized rectangle to the work area', () => {
    const viewport = { width: 1280, height: 720 };
    const area = workArea(viewport);
    const nw = resizeGeometry({ x: 10, y: 40, width: 600, height: 400 }, 'nw', -100, -100, MIN, viewport);
    expect(nw.x).toBe(0);
    expect(nw.y).toBe(area.y);
    const se = resizeGeometry({ x: 700, y: 300, width: 500, height: 300 }, 'se', 9999, 9999, MIN, viewport);
    expect(se.x + se.width).toBe(viewport.width);
    expect(se.y + se.height).toBe(area.y + area.height);
  });

  it('applies a resize to an open window and ignores maximized or closed ones', () => {
    let s = createInitialWindowState(IDS, { viewport: VP, defaultAppId: 'about-me', sizes: SIZES });
    const resized = { x: 10, y: 40, width: 500, height: 400 };
    s = windowReducer(s, { type: 'resize', appId: 'about-me', geometry: resized });
    expect(s.windows['about-me'].geometry).toEqual(resized);
    s = windowReducer(s, { type: 'maximize', appId: 'about-me' });
    s = windowReducer(s, {
      type: 'resize',
      appId: 'about-me',
      geometry: { x: 0, y: 0, width: 300, height: 200 },
    });
    expect(s.windows['about-me'].restoreGeometry).toEqual(resized);
    s = windowReducer(s, {
      type: 'resize',
      appId: 'projects',
      geometry: { x: 0, y: 0, width: 300, height: 200 },
    });
    expect(s.windows['projects'].status).toBe('closed');
  });

  it('maximize after a resize restores the resized geometry exactly', () => {
    let s = createInitialWindowState(IDS, { viewport: VP, defaultAppId: 'about-me', sizes: SIZES });
    const resized = { x: 120, y: 90, width: 700, height: 480 };
    s = windowReducer(s, { type: 'resize', appId: 'about-me', geometry: resized });
    s = windowReducer(s, { type: 'maximize', appId: 'about-me' });
    s = windowReducer(s, { type: 'unmaximize', appId: 'about-me' });
    expect(s.windows['about-me'].geometry).toEqual(resized);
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
