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
  | { type: 'move'; appId: string; x: number; y: number };

export const DEFAULT_WINDOW_SIZE = { width: 640, height: 520 };
const CASCADE_STEP = 36;

export function centeredGeometry(
  viewport: { width: number; height: number },
  size: { width: number; height: number },
): WindowGeometry {
  const width = Math.min(size.width, Math.max(280, viewport.width - 24));
  const height = Math.min(size.height, Math.max(280, viewport.height - 120));
  return {
    x: Math.max(0, Math.round((viewport.width - width) / 2)),
    y: Math.max(0, Math.round((viewport.height - height) / 2)),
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
  const x = Math.min(base.x + index * CASCADE_STEP, Math.max(0, viewport.width - DEFAULT_WINDOW_SIZE.width));
  const y = Math.min(base.y + index * CASCADE_STEP, Math.max(0, viewport.height - DEFAULT_WINDOW_SIZE.height));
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
      return {
        ...state,
        windows: {
          ...state.windows,
          [action.appId]: { ...win, geometry: { ...win.geometry, x: action.x, y: action.y } },
        },
      };
    }
    default:
      return state;
  }
}
