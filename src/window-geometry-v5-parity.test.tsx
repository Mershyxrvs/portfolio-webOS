import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';
import { DOCK_CLEARANCE, MENU_BAR_HEIGHT } from './os/windowManager';
import { APP_WINDOW_SIZES } from './apps/registry';
import { resetAppLocationForTests } from './os/appLocation';

/**
 * v5 parity 01 integration seam: deep-link landing, eight-way resize through
 * the window frame, session-only geometry, and work-area fit through the
 * public UI. The pure size/clamp math is covered in windowManager.test.ts and
 * the registry sizing contract in apps/windowSizes.test.ts.
 */

// jsdom ships no PointerEvent; without it fireEvent.pointerMove drops
// clientX/clientY and resize drags cannot be exercised. A MouseEvent subclass
// carries the coordinates and the pointer id the frame reads.
class PointerEventPolyfill extends MouseEvent {
  pointerId: number;
  constructor(type: string, init: MouseEventInit & { pointerId?: number } = {}) {
    super(type, init);
    this.pointerId = init.pointerId ?? 1;
  }
}
Object.defineProperty(window, 'PointerEvent', {
  configurable: true,
  writable: true,
  value: PointerEventPolyfill,
});

function mockViewport(width = 1280, height = 800) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: height });
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

function visit(search: string) {
  window.history.replaceState({}, '', `/${search}`);
}

async function renderDesktop() {
  render(<App />);
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
}

function windowRect(win: HTMLElement) {
  return {
    left: parseFloat(win.style.left),
    top: parseFloat(win.style.top),
    width: parseFloat(win.style.width),
    height: parseFloat(win.style.height),
  };
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  resetAppLocationForTests();
  mockViewport();
  visit('');
});

afterEach(() => {
  cleanup();
  visit('');
});

describe('deep-link landing (v5 parity 01)', () => {
  it('opens only the target app, not the default About window', async () => {
    visit('?app=contact');
    render(<App />);
    expect(await screen.findByRole('dialog', { name: /contact/i })).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: /about me/i })).not.toBeInTheDocument();
  });

  it('a normal entry still opens About', async () => {
    await renderDesktop();
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
  });
});

describe('window geometry and resizing (v5 parity 01)', () => {
  it('the window body is the in-window scroll container', async () => {
    await renderDesktop();
    const win = await screen.findByRole('dialog', { name: /about me/i });
    expect(win.querySelector('[data-window-body]')).not.toBeNull();
  });

  it('renders all eight resize grips', async () => {
    await renderDesktop();
    const win = await screen.findByRole('dialog', { name: /about me/i });
    for (const edge of ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']) {
      expect(win.querySelector(`[data-resize-edge="${edge}"]`), edge).not.toBeNull();
    }
  });

  it('resizing from the south-east corner grows the window', async () => {
    // Wide/tall enough that About is not already pinned to the work-area bottom.
    mockViewport(1920, 1080);
    await renderDesktop();
    const win = await screen.findByRole('dialog', { name: /about me/i });
    const before = windowRect(win);
    const handle = win.querySelector('[data-resize-edge="se"]') as HTMLElement;

    fireEvent.pointerDown(handle, { clientX: 400, clientY: 400, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientX: 500, clientY: 460, pointerId: 1 });
    fireEvent.pointerUp(handle, { pointerId: 1 });

    const after = windowRect(screen.getByRole('dialog', { name: /about me/i }));
    expect(after.width).toBe(before.width + 100);
    expect(after.height).toBe(before.height + 60);
    expect(after.left).toBe(before.left);
    expect(after.top).toBe(before.top);
  });

  it('resizing cannot cross the app minimum size', async () => {
    await renderDesktop();
    const win = await screen.findByRole('dialog', { name: /about me/i });
    const handle = win.querySelector('[data-resize-edge="se"]') as HTMLElement;

    fireEvent.pointerDown(handle, { clientX: 400, clientY: 400, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientX: -9999, clientY: -9999, pointerId: 1 });
    fireEvent.pointerUp(handle, { pointerId: 1 });

    const after = windowRect(screen.getByRole('dialog', { name: /about me/i }));
    const { minSize } = APP_WINDOW_SIZES['about-me'];
    expect(after.width).toBe(minSize.width);
    expect(after.height).toBe(minSize.height);
  });

  it('keeps window geometry for this session only: a remount resets it', async () => {
    const first = render(<App />);
    fireEvent.click(screen.getByTestId('lock-screen'));
    const win = await screen.findByRole('dialog', { name: /about me/i });
    const before = windowRect(win);
    const handle = win.querySelector('[data-resize-edge="se"]') as HTMLElement;
    fireEvent.pointerDown(handle, { clientX: 400, clientY: 400, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientX: 480, clientY: 440, pointerId: 1 });
    fireEvent.pointerUp(handle, { pointerId: 1 });
    expect(windowRect(screen.getByRole('dialog', { name: /about me/i })).width).toBe(before.width + 80);
    expect(Object.keys(localStorage).some((k) => /window|geometry/i.test(k))).toBe(false);

    first.unmount();
    visit('');
    render(<App />);
    fireEvent.click(screen.getByTestId('lock-screen'));
    const remounted = await screen.findByRole('dialog', { name: /about me/i });
    expect(windowRect(remounted)).toEqual(before);
  });

  it('no app window extends under the menu bar or dock at 1280x720, 1440x900 or 1920x1080', async () => {
    for (const [width, height] of [
      [1280, 720],
      [1440, 900],
      [1920, 1080],
    ]) {
      cleanup();
      visit('');
      mockViewport(width, height);
      await renderDesktop();
      fireEvent.click(screen.getByRole('button', { name: /open contact/i }));
      const win = await screen.findByRole('dialog', { name: /contact/i });
      const rect = windowRect(win);
      expect(rect.top, `${width}x${height}`).toBeGreaterThanOrEqual(MENU_BAR_HEIGHT);
      expect(rect.top + rect.height, `${width}x${height}`).toBeLessThanOrEqual(
        height - DOCK_CLEARANCE,
      );
      expect(rect.left).toBeGreaterThanOrEqual(0);
      expect(rect.left + rect.width).toBeLessThanOrEqual(width);
      await waitFor(() =>
        expect(screen.getByRole('dialog', { name: /contact/i })).toBeInTheDocument(),
      );
    }
  });
});
