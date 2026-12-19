export interface WindowGeometry {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type WindowStatus = 'closed' | 'open' | 'minimized';

export interface WindowState {
  appId: string;
  status: WindowStatus;
  maximized: boolean;
  zIndex: number;
  geometry: WindowGeometry;
  restoreGeometry: WindowGeometry | null;
}

export interface WindowManagerState {
  windows: Record<string, WindowState>;
  zCounter: number;
  focusedId: string | null;
}

export type WindowAction =
  | { type: 'open'; appId: string }
  | { type: 'close'; appId: string }
  | { type: 'minimize'; appId: string }
  | { type: 'restore'; appId: string }
  | { type: 'maximize'; appId: string }
  | { type: 'unmaximize'; appId: string }
  | { type: 'focus'; appId: string }
  /** Free resize (v5 parity 01): geometry is already clamped by resizeGeometry. */
  | { type: 'resize'; appId: string; geometry: WindowGeometry }
  /** `viewport` = viewport size at drag time; when given, the move is clamped on-screen. */
  | { type: 'move'; appId: string; x: number; y: number; viewport?: { width: number; height: number } }
  /** Re-clamp every window's geometry to a new viewport size (window resize). */
  | { type: 'viewportResize'; viewport: { width: number; height: number } };

export interface WindowSize {
  width: number;
  height: number;
}

/** Per-app desktop sizing (v5 parity 01): declared by the app registry. */
export interface WindowSizeSpec {
  defaultSize: WindowSize;
  minSize: WindowSize;
}

export const DEFAULT_WINDOW_SIZE = { width: 640, height: 520 };
/** Fallback minimum for an app that declares none. */
export const DEFAULT_MIN_WINDOW_SIZE = { width: 360, height: 280 };

/** The edges and corners a window can be resized from. */
export type ResizeEdge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

/** Declared size for an app, falling back to the shared defaults. */
export function windowSizeFor(
  sizes: Record<string, WindowSizeSpec> | undefined,
  appId: string,
): WindowSizeSpec {
  return sizes?.[appId] ?? { defaultSize: DEFAULT_WINDOW_SIZE, minSize: DEFAULT_MIN_WINDOW_SIZE };
}
/** Menu bar height (px): windows never slide under it. */
export const MENU_BAR_HEIGHT = 36;
/** Title-bar height (px): kept fully on-screen at the bottom edge too. */
export const TITLEBAR_HEIGHT = 44;
/** At least this many px of window width always stay reachable on left/right. */
export const MIN_VISIBLE_WIDTH = 120;
/**
 * Vertical space reserved for the bottom dock (v5-03): dock content plus its
 * bottom margin and a breathing gap. Windows never extend into it, so the
 * dock can never cover window content (Contact's Send button, a maximized
 * Projects window).
 */
export const DOCK_CLEARANCE = 88;

/** Usable desktop rectangle: below the menu bar, above the dock. */
export function workArea(viewport: { width: number; height: number }): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  return {
    x: 0,
    y: MENU_BAR_HEIGHT,
    width: viewport.width,
    height: Math.max(160, viewport.height - MENU_BAR_HEIGHT - DOCK_CLEARANCE),
  };
}

/**
 * Clamp a drag position so the window can never be lost off-screen or slide
 * under the dock: the whole window stays inside the work area when it fits,
 * otherwise its title bar stays reachable, and at least MIN_VISIBLE_WIDTH px
 * stays on-screen horizontally on both edges.
 */
export function clampWindowPosition(
  geometry: { width: number; height: number },
  x: number,
  y: number,
  viewport: { width: number; height: number },
): { x: number; y: number } {
  const visibleWidth = Math.min(MIN_VISIBLE_WIDTH, Math.max(1, geometry.width));
  const minX = visibleWidth - geometry.width;
  const maxX = Math.max(minX, viewport.width - visibleWidth);
  const area = workArea(viewport);
  const maxY =
    geometry.height <= area.height
      ? area.y + area.height - geometry.height
      : Math.max(area.y, area.y + area.height - TITLEBAR_HEIGHT);
  return {
    x: Math.min(maxX, Math.max(minX, x)),
    y: Math.min(maxY, Math.max(area.y, y)),
  };
}

/** Shrink oversized geometry to fit the work area, then clamp its position. */
export function clampGeometryToViewport(
  geometry: WindowGeometry,
  viewport: { width: number; height: number },
): WindowGeometry {
  const area = workArea(viewport);
  const width = Math.min(geometry.width, Math.max(MIN_VISIBLE_WIDTH, viewport.width));
  const height = Math.min(geometry.height, area.height);
  const { x, y } = clampWindowPosition({ width, height }, geometry.x, geometry.y, viewport);
  return { x, y, width, height };
}

/** An app minimum can never exceed the work area it must fit inside. */
export function effectiveMinSize(
  minSize: WindowSize,
  viewport: { width: number; height: number },
): WindowSize {
  const area = workArea(viewport);
  return {
    width: Math.min(minSize.width, area.width),
    height: Math.min(minSize.height, area.height),
  };
}

/**
 * Pure eight-way resize math. `start` is the geometry when the drag began and
 * dx/dy are the pointer delta since then. The dragged edges move; the opposite
 * edges stay fixed. The result never crosses the app minimum and never leaves
 * the work area (menu bar top, dock bottom).
 */
export function resizeGeometry(
  start: WindowGeometry,
  edge: ResizeEdge,
  dx: number,
  dy: number,
  minSize: WindowSize,
  viewport: { width: number; height: number },
): WindowGeometry {
  const area = workArea(viewport);
  const min = effectiveMinSize(minSize, viewport);
  const maxRight = area.x + area.width;
  const maxBottom = area.y + area.height;

  let left = start.x;
  let top = start.y;
  let right = start.x + start.width;
  let bottom = start.y + start.height;

  if (edge.includes('e')) {
    right = Math.max(left + min.width, Math.min(maxRight, start.x + start.width + dx));
  }
  if (edge.includes('w')) {
    left = Math.min(right - min.width, Math.max(area.x, start.x + dx));
  }
  if (edge.includes('s')) {
    bottom = Math.max(top + min.height, Math.min(maxBottom, start.y + start.height + dy));
  }
  if (edge.includes('n')) {
    top = Math.min(bottom - min.height, Math.max(area.y, start.y + dy));
  }

  return { x: left, y: top, width: right - left, height: bottom - top };
}

const CASCADE_STEP = 36;

/**
 * Home composition (v5 parity 10): the desktop lands on a designed pair of
 * windows. The primary (About) opens focused in front, left-aligned with the
 * recruiter widget; the secondary (Projects) opens beside it when both
 * default widths fit, otherwise it cascades down-right so its title bar stays
 * reachable. All values are pure layout constants the App and tests share.
 */
export interface HomeLayout {
  primaryId: string;
  secondaryId: string;
}

/**
 * Left inset that clears the desktop icon column: 12px column inset + the
 * 76px desktop entry (a 56px squircle inside a 76px labelled column) + 24px
 * breathing room before the window/widget edge.
 */
export const HOME_LEFT_INSET = 112;
/** Vertical space kept free for the recruiter widget above the primary window. */
export const HOME_WIDGET_RESERVE = 212;
/** Gap between the side-by-side home windows. */
export const HOME_WINDOW_GAP = 24;
/** Projects sits lower than About in the design page. */
export const HOME_SECONDARY_OFFSET_Y = 96;
/**
 * Below this viewport height the recruiter widget uses its compact row so it
 * never covers the primary window's title bar. Part of the home geometry
 * contract, so it lives here with the other layout constants.
 */
export const RECRUITER_WIDGET_CARD_MIN_HEIGHT = 900;

/** True when both home windows fit side by side at their default widths. */
export function homeLayoutFitsSideBySide(
  viewport: { width: number; height: number },
  sizes: Record<string, WindowSizeSpec> | undefined,
  layout: HomeLayout,
): boolean {
  const area = workArea(viewport);
  const primary = windowSizeFor(sizes, layout.primaryId).defaultSize;
  const secondary = windowSizeFor(sizes, layout.secondaryId).defaultSize;
  return HOME_LEFT_INSET + primary.width + HOME_WINDOW_GAP + secondary.width <= area.x + area.width;
}

/**
 * Designed geometry for the two home windows: side by side at wide desktops,
 * a reachable cascade below that threshold. Both rectangles are clamped into
 * the work area exactly like any other window.
 */
export function homeGeometry(
  viewport: { width: number; height: number },
  sizes: Record<string, WindowSizeSpec> | undefined,
  layout: HomeLayout,
): { primary: WindowGeometry; secondary: WindowGeometry } {
  const area = workArea(viewport);
  const primarySize = windowSizeFor(sizes, layout.primaryId).defaultSize;
  const secondarySize = windowSizeFor(sizes, layout.secondaryId).defaultSize;
  const primaryTop = area.y + HOME_WIDGET_RESERVE;
  // On short viewports (1280x720) the widget reserve plus the default height
  // would not fit above the dock, and clamping alone would slide the window up
  // under the widget's title-bar band. Shrink the primary instead so it stays
  // between the widget and the dock.
  const primary = clampGeometryToViewport(
    {
      x: HOME_LEFT_INSET,
      y: primaryTop,
      width: primarySize.width,
      height: Math.min(
        primarySize.height,
        Math.max(TITLEBAR_HEIGHT, area.y + area.height - primaryTop),
      ),
    },
    viewport,
  );
  const sideBySide = homeLayoutFitsSideBySide(viewport, sizes, layout);
  const secondary = clampGeometryToViewport(
    {
      x: primary.x + (sideBySide ? primary.width + HOME_WINDOW_GAP : CASCADE_STEP),
      y: primary.y + (sideBySide ? HOME_SECONDARY_OFFSET_Y : CASCADE_STEP),
      width: secondarySize.width,
      height: secondarySize.height,
    },
    viewport,
  );
  return { primary, secondary };
}

/** Center a window inside the work area (never under the menu bar or dock). */
export function centeredGeometry(
  viewport: { width: number; height: number },
  size: { width: number; height: number },
): WindowGeometry {
  const area = workArea(viewport);
  const width = Math.min(size.width, Math.max(MIN_VISIBLE_WIDTH, area.width - 24));
  const height = Math.min(size.height, area.height);
  return {
    x: Math.max(0, Math.round((viewport.width - width) / 2)),
    y: area.y + Math.max(0, Math.round((area.height - height) / 2)),
    width,
    height,
  };
}

function defaultGeometry(
  viewport: { width: number; height: number },
  index: number,
  centered: boolean,
  size: WindowSize,
): WindowGeometry {
  if (centered) return centeredGeometry(viewport, size);
  const base = centeredGeometry(viewport, size);
  return clampGeometryToViewport(
    { ...base, x: base.x + index * CASCADE_STEP, y: base.y + index * CASCADE_STEP },
    viewport,
  );
}

export function createInitialWindowState(
  appIds: string[],
  opts: {
    viewport: { width: number; height: number };
    defaultAppId?: string;
    /** Per-app default/minimum sizes (the app registry owns the values). */
    sizes?: Record<string, WindowSizeSpec>;
    /**
     * Designed home pair (v5 parity 10). When supplied, both apps open with
     * the primary focused in front. Omit it for deep-link landings, which
     * open only their target app.
     */
    homeLayout?: HomeLayout;
  },
): WindowManagerState {
  const windows: Record<string, WindowState> = {};
  let zCounter = 0;
  appIds.forEach((appId, i) => {
    const isDefault = appId === opts.defaultAppId;
    if (isDefault) zCounter += 1;
    const { defaultSize } = windowSizeFor(opts.sizes, appId);
    windows[appId] = {
      appId,
      status: isDefault ? 'open' : 'closed',
      maximized: false,
      zIndex: isDefault ? zCounter : 0,
      geometry: defaultGeometry(opts.viewport, i, isDefault, defaultSize),
      restoreGeometry: null,
    };
  });
  const layout = opts.homeLayout;
  if (layout && windows[layout.primaryId] && windows[layout.secondaryId]) {
    const { primary, secondary } = homeGeometry(opts.viewport, opts.sizes, layout);
    zCounter += 1;
    windows[layout.primaryId] = {
      ...windows[layout.primaryId],
      status: 'open',
      geometry: primary,
      zIndex: zCounter,
    };
    windows[layout.secondaryId] = {
      ...windows[layout.secondaryId],
      status: 'open',
      geometry: secondary,
      zIndex: zCounter - 1,
    };
    zCounter += 1;
    return { windows, zCounter, focusedId: layout.primaryId };
  }
  return {
    windows,
    zCounter,
    focusedId: opts.defaultAppId && windows[opts.defaultAppId] ? opts.defaultAppId : null,
  };
}

export function frontmostId(state: WindowManagerState): string | null {
  let best: WindowState | null = null;
  for (const w of Object.values(state.windows)) {
    if (w.status !== 'open') continue;
    if (!best || w.zIndex > best.zIndex) best = w;
  }
  return best ? best.appId : null;
}

export function isRunning(state: WindowManagerState, appId: string): boolean {
  const w = state.windows[appId];
  return !!w && w.status !== 'closed';
}

function withWindow(
  state: WindowManagerState,
  appId: string,
  patch: Partial<WindowState>,
  nextCounter?: number,
): WindowManagerState {
  const windows = { ...state.windows, [appId]: { ...state.windows[appId], ...patch } };
  const next: WindowManagerState = {
    windows,
    zCounter: nextCounter ?? state.zCounter,
    focusedId: state.focusedId,
  };
  next.focusedId = patch.status === 'closed' || patch.status === 'minimized'
    ? frontmostId(next)
    : (patch.zIndex !== undefined ? appId : state.focusedId);
  // If this patch made the window frontmost open, focus it; recompute safely otherwise.
  if (windows[appId].status === 'open' && patch.zIndex !== undefined && patch.zIndex >= state.zCounter) {
    next.focusedId = appId;
  }
  return next;
}

function bringToFront(state: WindowManagerState, appId: string, patch: Partial<WindowState>): WindowManagerState {
  const z = state.zCounter + 1;
  const next = withWindow(state, appId, { ...patch, zIndex: z }, z);
  next.focusedId = appId;
  return next;
}

export function windowReducer(state: WindowManagerState, action: WindowAction): WindowManagerState {
  if (action.type === 'viewportResize') {
    const windows: Record<string, WindowState> = {};
    for (const [id, w] of Object.entries(state.windows)) {
      windows[id] = {
        ...w,
        geometry: clampGeometryToViewport(w.geometry, action.viewport),
        restoreGeometry: w.restoreGeometry
          ? clampGeometryToViewport(w.restoreGeometry, action.viewport)
          : null,
      };
    }
    return { ...state, windows };
  }
  const win = state.windows[action.appId];
  if (!win) return state;

  switch (action.type) {
    case 'open': {
      if (win.status === 'open') return bringToFront(state, action.appId, {});
      return bringToFront(state, action.appId, { status: 'open' });
    }
    case 'focus': {
      if (win.status === 'closed') return state;
      if (win.status === 'minimized') return bringToFront(state, action.appId, { status: 'open' });
      if (frontmostId(state) === action.appId) return state;
      return bringToFront(state, action.appId, {});
    }
    case 'restore': {
      if (win.status !== 'minimized') return state;
      return bringToFront(state, action.appId, { status: 'open' });
    }
    case 'close': {
      if (win.status === 'closed') return state;
      const next = withWindow(state, action.appId, {
        status: 'closed',
        maximized: false,
        restoreGeometry: null,
      });
      next.focusedId = frontmostId(next);
      return next;
    }
    case 'minimize': {
      if (win.status !== 'open') return state;
      const next = withWindow(state, action.appId, { status: 'minimized' });
      next.focusedId = frontmostId(next);
      return next;
    }
    case 'maximize': {
      if (win.status !== 'open' || win.maximized) return state;
      return bringToFront(state, action.appId, {
        maximized: true,
        restoreGeometry: { ...win.geometry },
      });
    }
    case 'unmaximize': {
      if (win.status !== 'open' || !win.maximized) return state;
      return bringToFront(state, action.appId, {
        maximized: false,
        geometry: win.restoreGeometry ? { ...win.restoreGeometry } : win.geometry,
        restoreGeometry: null,
      });
    }
    case 'resize': {
      // Maximized geometry is the work area; the restore rectangle is kept.
      if (win.status !== 'open' || win.maximized) return state;
      return {
        ...state,
        windows: {
          ...state.windows,
          [action.appId]: { ...win, geometry: { ...action.geometry } },
        },
      };
    }
    case 'move': {
      if (win.status !== 'open' || win.maximized) return state;
      const { x, y } = action.viewport
        ? clampWindowPosition(win.geometry, action.x, action.y, action.viewport)
        : { x: action.x, y: Math.max(MENU_BAR_HEIGHT, action.y) };
      return {
        ...state,
        windows: {
          ...state.windows,
          [action.appId]: { ...win, geometry: { ...win.geometry, x, y } },
        },
      };
    }
    // 'viewportResize' is handled before the per-window lookup above.
    default:
      return state;
  }
}
