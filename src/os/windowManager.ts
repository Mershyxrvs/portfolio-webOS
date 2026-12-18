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
  /** `viewport` = viewport size at drag time; when given, the move is clamped on-screen. */
  | { type: 'move'; appId: string; x: number; y: number; viewport?: { width: number; height: number } }
  /** Re-clamp every window's geometry to a new viewport size (window resize). */
  | { type: 'viewportResize'; viewport: { width: number; height: number } };

export const DEFAULT_WINDOW_SIZE = { width: 640, height: 520 };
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
const CASCADE_STEP = 36;

/** Center a window inside the work area (never under the menu bar or dock). */
export function centeredGeometry(
  viewport: { width: number; height: number },
  size: { width: number; height: number },
): WindowGeometry {
  const area = workArea(viewport);
  const width = Math.min(size.width, Math.max(280, viewport.width - 24));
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
): WindowGeometry {
  if (centered) return centeredGeometry(viewport, DEFAULT_WINDOW_SIZE);
  const base = centeredGeometry(viewport, DEFAULT_WINDOW_SIZE);
  const area = workArea(viewport);
  const x = Math.min(base.x + index * CASCADE_STEP, Math.max(0, viewport.width - DEFAULT_WINDOW_SIZE.width));
  const y = Math.min(
    base.y + index * CASCADE_STEP,
    Math.max(area.y, area.y + area.height - DEFAULT_WINDOW_SIZE.height),
  );
  return { ...base, x, y };
}

export function createInitialWindowState(
  appIds: string[],
  opts: {
    viewport: { width: number; height: number };
    defaultAppId?: string;
  },
): WindowManagerState {
  const windows: Record<string, WindowState> = {};
  let zCounter = 0;
  appIds.forEach((appId, i) => {
    const isDefault = appId === opts.defaultAppId;
    if (isDefault) zCounter += 1;
    windows[appId] = {
      appId,
      status: isDefault ? 'open' : 'closed',
      maximized: false,
      zIndex: isDefault ? zCounter : 0,
      geometry: defaultGeometry(opts.viewport, i, isDefault),
      restoreGeometry: null,
    };
  });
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
