import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import App from './App';

/**
 * v2 ticket 01 — motion system, exercised through the public UI seam:
 * pointer drags on a titlebar, dock mouse movement, and icon/dock clicks.
 * Assertions read the rendered element's inline `transform`/`animation`
 * style (behavior), never class names.
 */

function mockMatchMedia(opts: { reducedMotion?: boolean; mobile?: boolean } = {}) {
  const { reducedMotion = false, mobile = false } = opts;
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: mobile ? 375 : 1280 });
  Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: 800 });
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-color-scheme: dark')
        ? false
        : query.includes('prefers-reduced-motion')
          ? reducedMotion
          : query.includes('max-width')
            ? mobile
            : false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

// Fake layout: desktop icons stacked at left, dock icons along the bottom,
// so origin/genie measurement has real rects to read in jsdom.
// v3-02: six apps — Experience replaces certifications+resume in the dock/desktop order.
const APP_ORDER = ['about-me', 'projects', 'feeds', 'experience', 'contact', 'terminal'];

function mockRects() {
  const orig = HTMLElement.prototype.getBoundingClientRect;
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    const desktop = this.closest?.('[data-desktop-app]');
    if (desktop) {
      const i = APP_ORDER.indexOf(desktop.getAttribute('data-desktop-app') ?? '');
      return { x: 20, y: 60 + i * 90, width: 48, height: 48, left: 20, top: 60 + i * 90, right: 68, bottom: 108 + i * 90, toJSON: () => ({}) } as DOMRect;
    }
    const dock = this.closest?.('[data-dock-app]');
    if (dock) {
      const i = APP_ORDER.indexOf(dock.getAttribute('data-dock-app') ?? '');
      const left = 400 + i * 56;
      return { x: left, y: 720, width: 48, height: 48, left, top: 720, right: left + 48, bottom: 768, toJSON: () => ({}) } as DOMRect;
    }
    // Spotlight dialog: center (640,150) — above the window center (~640,400).
    if (this.getAttribute?.('aria-label') === 'Spotlight search' && this.getAttribute?.('role') === 'dialog') {
      return { x: 440, y: 100, width: 400, height: 100, left: 440, top: 100, right: 840, bottom: 200, toJSON: () => ({}) } as DOMRect;
    }
    // Terminal window: center (880,300) — right of the window center (~640,400).
    if (this.getAttribute?.('data-app-id') === 'terminal') {
      return { x: 760, y: 180, width: 240, height: 240, left: 760, top: 180, right: 1000, bottom: 420, toJSON: () => ({}) } as DOMRect;
    }
    return orig.call(this);
  };
  return () => { HTMLElement.prototype.getBoundingClientRect = orig; };
}

let restoreRects: () => void = () => {};

function parseTransform(el: HTMLElement) {
  const t = el.style.transform || '';
  const num = (re: RegExp) => { const m = t.match(re); return m ? Number(m[1]) : null; };
  const op = Number(el.style.opacity);
  return {
    raw: t,
    opacity: el.style.opacity !== '' && Number.isFinite(op) ? op : null,
    skewX: num(/skewX\((-?[\d.]+)deg\)/),
    scaleX: num(/scaleX\(([\d.]+)\)/),
    scale: num(/(?:^|\s)scale\(([\d.]+)\)/),
    translateX: num(/translateX\((-?[\d.]+)px\)/) ?? num(/translate\((-?[\d.]+)px/),
    translateY: num(/translateY\((-?[\d.]+)px\)/) ?? num(/translate\([\d.]+px,\s*(-?[\d.]+)px\)/),
  };
}

async function renderDesktop(opts: { reducedMotion?: boolean; lowPower?: boolean } = {}) {
  mockMatchMedia({ reducedMotion: opts.reducedMotion ?? false });
  restoreRects = mockRects();
  if (opts.lowPower) {
    Object.defineProperty(window.navigator, 'hardwareConcurrency', { configurable: true, value: 1 });
  }
  const utils = render(<App />);
  const splash = screen.queryByTestId('boot-splash');
  if (splash) fireEvent.click(splash);
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
  return utils;
}

function dialog(title: RegExp) {
  return screen.getByRole('dialog', { name: title });
}

/**
 * v5 parity 10: Projects is part of the home composition. Tests that measure
 * a launch animation from a closed app close it first.
 */
async function closeHomeProjects() {
  if (!screen.queryByRole('dialog', { name: /projects/i })) return;
  fireEvent.click(screen.getByRole('button', { name: /close projects window/i }));
  await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument(), {
    timeout: 2500,
  });
}

// jsdom has no PointerEvent constructor and TL's pointer events drop
// clientX, so dispatch MouseEvent instances named pointerdown/move/up
// (React keys off the event type; real browsers send real PointerEvents).
function pointer(el: HTMLElement, type: 'pointerdown' | 'pointermove' | 'pointerup', x: number, y: number) {
  fireEvent(el, new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y }));
}

afterEach(() => { cleanup(); restoreRects(); delete (window.navigator as any).hardwareConcurrency; document.documentElement.removeAttribute('data-low-power'); });
beforeEach(() => { localStorage.clear(); document.documentElement.className = ''; mockMatchMedia(); });

describe('jello drag wobble', () => {
  it('applies velocity skew/scale during a fast drag and settles after release', async () => {
    await renderDesktop();
    const win = await screen.findByRole('dialog', { name: /about me/i });
    const titlebar = win.querySelector('div') as HTMLElement;
    pointer(titlebar, 'pointerdown', 600, 200);
    pointer(titlebar, 'pointermove', 700, 205);
    pointer(titlebar, 'pointermove', 830, 210);
    await waitFor(() => {
      const p = parseTransform(dialog(/about me/i));
      const wobbled = (p.skewX !== null && Math.abs(p.skewX) > 0.5) || (p.scaleX !== null && Math.abs(p.scaleX - 1) > 0.005);
      expect(wobbled, `expected wobble in transform: ${p.raw}`).toBe(true);
    }, { timeout: 1500 });
    pointer(titlebar, 'pointerup', 830, 210);
    await waitFor(() => {
      const p = parseTransform(dialog(/about me/i));
      const settled = (p.skewX === null || Math.abs(p.skewX) < 0.5) && (p.scaleX === null || Math.abs(p.scaleX - 1) < 0.02);
      expect(settled, `expected settled transform, got: ${p.raw}`).toBe(true);
    }, { timeout: 2500 });
  });

  it('decays back to identity while still holding after a fling (no pointerup)', async () => {
    await renderDesktop();
    const win = await screen.findByRole('dialog', { name: /about me/i });
    const titlebar = win.querySelector('div') as HTMLElement;
    pointer(titlebar, 'pointerdown', 600, 200);
    pointer(titlebar, 'pointermove', 700, 205);
    pointer(titlebar, 'pointermove', 830, 210);
    await waitFor(() => {
      const p = parseTransform(dialog(/about me/i));
      const wobbled = (p.skewX !== null && Math.abs(p.skewX) > 0.5) || (p.scaleX !== null && Math.abs(p.scaleX - 1) > 0.005);
      expect(wobbled, `expected wobble in transform: ${p.raw}`).toBe(true);
    }, { timeout: 1500 });
    // Hold still mid-drag (no move events, no pointerup): wobble must decay
    // to identity on its own while the drag is still active.
    await waitFor(() => {
      const p = parseTransform(dialog(/about me/i));
      const settled = (p.skewX === null || Math.abs(p.skewX) < 0.5) && (p.scaleX === null || Math.abs(p.scaleX - 1) < 0.02);
      expect(settled, `expected decayed-to-identity transform while holding, got: ${p.raw}`).toBe(true);
    }, { timeout: 2500 });
    expect(screen.getByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    pointer(titlebar, 'pointerup', 830, 210);
  });

  it('does not wobble on a stationary hold', async () => {
    await renderDesktop();
    const win = await screen.findByRole('dialog', { name: /about me/i });
    const titlebar = win.querySelector('div') as HTMLElement;
    pointer(titlebar, 'pointerdown', 600, 200);
    pointer(titlebar, 'pointermove', 601, 200);
    pointer(titlebar, 'pointermove', 601, 200);
    const p = parseTransform(dialog(/about me/i));
    expect(p.skewX === null || Math.abs(p.skewX) < 0.5, `stationary transform: ${p.raw}`).toBe(true);
    expect(p.scaleX === null || Math.abs(p.scaleX - 1) < 0.02).toBe(true);
    pointer(titlebar, 'pointerup', 601, 200);
  });

  it('no wobble under reduced motion', async () => {
    await renderDesktop({ reducedMotion: true });
    const win = await screen.findByRole('dialog', { name: /about me/i });
    const titlebar = win.querySelector('div') as HTMLElement;
    pointer(titlebar, 'pointerdown', 600, 200);
    pointer(titlebar, 'pointermove', 760, 210);
    const p = parseTransform(dialog(/about me/i));
    expect(p.skewX === null || Math.abs(p.skewX) < 0.5, `reduced transform: ${p.raw}`).toBe(true);
    pointer(titlebar, 'pointerup', 760, 210);
  });

  it('no wobble under low power', async () => {
    await renderDesktop({ lowPower: true });
    const win = await screen.findByRole('dialog', { name: /about me/i });
    const titlebar = win.querySelector('div') as HTMLElement;
    pointer(titlebar, 'pointerdown', 600, 200);
    pointer(titlebar, 'pointermove', 760, 210);
    const p = parseTransform(dialog(/about me/i));
    expect(p.skewX === null || Math.abs(p.skewX) < 0.5, `low-power transform: ${p.raw}`).toBe(true);
    pointer(titlebar, 'pointerup', 760, 210);
  });
});

describe('origin-aware open/close + genie-lite minimize/restore', () => {
  it('opens from its desktop icon (initial transform offset toward the icon)', async () => {
    await renderDesktop();
    await closeHomeProjects();
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    const win = await screen.findByRole('dialog', { name: /projects/i });
    const p = parseTransform(win);
    // Desktop icon center (44, ~174+90=… projects index1 => y 150+24=174); window center ~(640,400): far up-left.
    expect(p.translateX, p.raw).not.toBeNull();
    expect(p.translateX!).toBeLessThan(-300);
    expect(p.translateY!).toBeLessThan(-100);
    expect(p.scale).not.toBeNull();
    expect(p.scale!).toBeLessThan(0.5);
  });

  it('minimizes toward its dock icon, then restores from the dock', async () => {
    await renderDesktop();
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    await screen.findByRole('dialog', { name: /projects/i });
    fireEvent.click(screen.getByRole('button', { name: /minimize projects window/i }));
    // Dock icon center ~(480,744): window must travel down (positive Y) and shrink.
    await waitFor(() => {
      const p = parseTransform(dialog(/projects/i));
      const traveling = p.translateY !== null && p.translateY > 150 && p.scale !== null && p.scale < 0.6;
      expect(traveling, `expected genie travel in transform: ${p.raw}`).toBe(true);
    }, { timeout: 1500 });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument(), { timeout: 2500 });

    fireEvent.click(screen.getByRole('button', { name: /projects.*dock/i }));
    const restored = await screen.findByRole('dialog', { name: /projects/i });
    const rp = parseTransform(restored);
    expect(rp.translateY, rp.raw).not.toBeNull();
    expect(rp.translateY!).toBeGreaterThan(150);
  });

  it('close fades and scales down in place (no travel to an icon) before unmounting', async () => {
    await renderDesktop();
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    await screen.findByRole('dialog', { name: /projects/i });
    fireEvent.click(screen.getByRole('button', { name: /close projects window/i }));
    // v3 supersedes genie-on-close: the window stays at its spot, fading
    // toward opacity 0 with a slight scale-down (~0.96), never translating
    // toward the desktop/dock icon.
    await waitFor(() => {
      const p = parseTransform(dialog(/projects/i));
      const fading = (p.opacity !== null && p.opacity < 0.95)
        || (p.scale !== null && p.scale < 0.995);
      expect(fading, `expected fade/scale-down in progress, got opacity=${p.opacity} transform: ${p.raw}`).toBe(true);
      const tx = p.translateX ?? 0; const ty = p.translateY ?? 0;
      expect(Math.abs(tx) < 50 && Math.abs(ty) < 50, `expected no travel, got tx=${tx} ty=${ty}: ${p.raw}`).toBe(true);
    }, { timeout: 1500, interval: 5 });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument(), { timeout: 2500 });
  });

  it('reopening during the close fade cancels the pending close', async () => {
    await renderDesktop();
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    await screen.findByRole('dialog', { name: /projects/i });
    fireEvent.click(screen.getByRole('button', { name: /close projects window/i }));
    // Reopen via the dock immediately, while the ~200ms fade is still
    // pending: the closing window must not be resurrected-then-killed.
    fireEvent.click(screen.getByRole('button', { name: /projects.*dock/i }));
    // Wait well past the fade duration; the window must still be open.
    await new Promise((r) => setTimeout(r, 700));
    expect(screen.getByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    // And the cancel is real, not a broken close: a fresh close still works.
    fireEvent.click(screen.getByRole('button', { name: /close projects window/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument(), { timeout: 2500 });
  });

  it('close is instant under low power (no fade phase)', async () => {
    await renderDesktop({ lowPower: true });
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    await screen.findByRole('dialog', { name: /projects/i });
    fireEvent.click(screen.getByRole('button', { name: /close projects window/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument(), { timeout: 1000 });
  });

  it('close is instant under reduced motion (no fade phase)', async () => {
    await renderDesktop({ reducedMotion: true });
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    await screen.findByRole('dialog', { name: /projects/i });
    fireEvent.click(screen.getByRole('button', { name: /close projects window/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument(), { timeout: 1000 });
  });

  it('open/minimize transforms are absent (instant end-state) under reduced motion', async () => {
    await renderDesktop({ reducedMotion: true });
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    const win = await screen.findByRole('dialog', { name: /projects/i });
    const p = parseTransform(win);
    expect(p.scale === null || p.scale >= 0.99, p.raw).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /minimize projects window/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument(), { timeout: 1000 });
  });
});

describe('origin-aware launch from Spotlight and Terminal', () => {
  it('Spotlight select launches the window from the Spotlight dialog center', async () => {
    await renderDesktop();
    await closeHomeProjects();
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    const option = await screen.findByRole('option', { name: /projects/i });
    fireEvent.click(option);
    const win = await screen.findByRole('dialog', { name: /projects/i });
    const p = parseTransform(win);
    // Spotlight center (640,~150) vs window center (~640,400): grow from above.
    expect(p.translateY, p.raw).not.toBeNull();
    expect(p.translateY!).toBeLessThan(-100);
    expect(p.scale, p.raw).not.toBeNull();
    expect(p.scale!).toBeLessThan(0.5);
  });

  it('Spotlight select of a minimized app restores from its dock icon', async () => {
    await renderDesktop();
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    await screen.findByRole('dialog', { name: /projects/i });
    fireEvent.click(screen.getByRole('button', { name: /minimize projects window/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument(), { timeout: 2500 });
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    fireEvent.click(await screen.findByRole('option', { name: /projects/i }));
    const win = await screen.findByRole('dialog', { name: /projects/i });
    const p = parseTransform(win);
    // Dock icon center ~(480,744): restore grows from below.
    expect(p.translateY, p.raw).not.toBeNull();
    expect(p.translateY!).toBeGreaterThan(150);
  });

  it('terminal `open` launches from the terminal window center; terminal `close` fades out in place', async () => {
    const { content } = await import('./content/content');
    await renderDesktop();
    await closeHomeProjects();
    fireEvent.click(screen.getByRole('button', { name: /terminal.*dock/i }));
    await screen.findByRole('dialog', { name: /terminal/i });
    const input = screen.getByLabelText(content.copy.terminal.inputLabel) as HTMLInputElement;
    const run = (line: string) => {
      fireEvent.change(input, { target: { value: line } });
      fireEvent.keyDown(input, { key: 'Enter' });
      if (input.value === line) fireEvent.submit(input.closest('form') as HTMLFormElement);
    };
    run('open projects');
    const win = await screen.findByRole('dialog', { name: /projects/i });
    const p = parseTransform(win);
    // Terminal center (880,300) vs Projects window center (~640,400): from the right.
    expect(p.translateX, p.raw).not.toBeNull();
    expect(p.translateX!).toBeGreaterThan(100);
    expect(p.scale, p.raw).not.toBeNull();
    expect(p.scale!).toBeLessThan(0.5);

    // Let the open animation settle, then close via the terminal: the window
    // fades/scales down in place (v3) instead of travelling to the dock.
    await waitFor(() => {
      const q = parseTransform(dialog(/projects/i));
      expect(q.scale === null || q.scale >= 0.99, q.raw).toBe(true);
    }, { timeout: 2500 });
    run('close projects');
    await waitFor(() => {
      const q = parseTransform(dialog(/projects/i));
      const fading = (q.opacity !== null && q.opacity < 0.95)
        || (q.scale !== null && q.scale < 0.995);
      expect(fading, `expected fade-close in progress, got opacity=${q.opacity}: ${q.raw}`).toBe(true);
      const tx = q.translateX ?? 0; const ty = q.translateY ?? 0;
      expect(Math.abs(tx) < 50 && Math.abs(ty) < 50, `expected no travel toward dock, got tx=${tx} ty=${ty}: ${q.raw}`).toBe(true);
    }, { timeout: 1500, interval: 5 });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument(), { timeout: 2500 });
  });

  it('terminal `exit` fades the terminal window out in place before unmounting', async () => {
    const { content } = await import('./content/content');
    await renderDesktop();
    fireEvent.click(screen.getByRole('button', { name: /terminal.*dock/i }));
    await screen.findByRole('dialog', { name: /terminal/i });
    const input = screen.getByLabelText(content.copy.terminal.inputLabel) as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'exit' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    if (input.value === 'exit') fireEvent.submit(input.closest('form') as HTMLFormElement);
    await waitFor(() => {
      const q = parseTransform(dialog(/terminal/i));
      const fading = (q.opacity !== null && q.opacity < 0.95)
        || (q.scale !== null && q.scale < 0.995);
      expect(fading, `expected fade-close in progress, got opacity=${q.opacity}: ${q.raw}`).toBe(true);
      const tx = q.translateX ?? 0; const ty = q.translateY ?? 0;
      expect(Math.abs(tx) < 50 && Math.abs(ty) < 50, `expected no travel toward dock, got tx=${tx} ty=${ty}: ${q.raw}`).toBe(true);
    }, { timeout: 1500, interval: 5 });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /terminal/i })).not.toBeInTheDocument(), { timeout: 2500 });
  });
});

describe('continuous dock magnification', () => {
  function dockScale(title: string) {
    const btn = screen.getByRole('button', { name: new RegExp(`${title}.*dock`, 'i') });
    const m = (btn.style.transform || '').match(/scale\(([\d.]+)\)/);
    // v3: spring motion values render scale 1 as `transform: none`.
    return m ? Number(m[1]) : 1;
  }

  // v3 supersedes the v2 synchronous-setState assertions: magnification is
  // now spring-smoothed motion values, so scale settles asynchronously.
  it('scales multiple neighbours smoothly by cursor distance and settles on leave', async () => {
    await renderDesktop();
    const dock = screen.getByRole('navigation', { name: /dock/i });
    // Projects dock center = 400 + 1*56 + 24 = 480 (mocked rects).
    fireEvent.mouseMove(dock, { clientX: 480 });
    await waitFor(() => expect(dockScale('Projects')).toBeCloseTo(1.28, 2), { timeout: 2500 });
    const about = dockScale('About Me');
    const feeds = dockScale('Feeds');
    expect(about).toBeGreaterThan(1.05);
    expect(about).toBeLessThan(1.28);
    expect(feeds).toBeGreaterThan(1.05);
    expect(feeds).toBeLessThan(1.28);
    // v3-02: Experience (index 3, formerly Resume at 4) is within falloff of
    // Projects but below its neighbours; Terminal is the far unscaled app.
    expect(dockScale('Experience')).toBeGreaterThan(1);
    expect(dockScale('Experience')).toBeLessThan(feeds);
    expect(dockScale('Terminal')).toBeLessThan(1.05);
    // Halfway between Projects and Feeds: both neighbours equal & mid-scale.
    fireEvent.mouseMove(dock, { clientX: 508 });
    await waitFor(() => {
      expect(Math.abs(dockScale('Projects') - dockScale('Feeds'))).toBeLessThan(0.05);
      expect(dockScale('Projects')).toBeGreaterThan(1.05);
      expect(dockScale('Projects')).toBeLessThan(1.28);
    }, { timeout: 2500 });
    fireEvent.mouseLeave(dock);
    await waitFor(() => expect(dockScale('Projects')).toBeLessThan(1.05), { timeout: 2500 });
  });

  it('no magnification under reduced motion or low power', async () => {
    await renderDesktop({ reducedMotion: true });
    const dock = screen.getByRole('navigation', { name: /dock/i });
    fireEvent.mouseMove(dock, { clientX: 480 });
    expect(dockScale('Projects')).toBe(1);
    cleanup();
    await renderDesktop({ lowPower: true });
    const dock2 = screen.getByRole('navigation', { name: /dock/i });
    fireEvent.mouseMove(dock2, { clientX: 480 });
    expect(dockScale('Projects')).toBe(1);
  });
});

describe('dock launch bounce', () => {
  it('bounces the dock icon when an app is opened from the dock', async () => {
    await renderDesktop();
    await closeHomeProjects();
    fireEvent.click(screen.getByRole('button', { name: /projects.*dock/i }));
    const btn = screen.getByRole('button', { name: /projects.*dock/i });
    const bouncing = btn.querySelector<HTMLElement>('[data-launch-bounce]');
    expect(bouncing, 'expected a bouncing dock icon element').not.toBeNull();
    expect(bouncing!.style.animation).toContain('dockLaunchBounce');
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
  });

  it('does not bounce when re-clicking an already-open app from the dock (focus only)', async () => {
    await renderDesktop();
    fireEvent.click(screen.getByRole('button', { name: /projects.*dock/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    // Wait out the first bounce, then re-click the already-open app.
    await waitFor(() => expect(screen.getByRole('button', { name: /projects.*dock/i }).querySelector('[data-launch-bounce]')).toBeNull(), { timeout: 2500 });
    fireEvent.click(screen.getByRole('button', { name: /projects.*dock/i }));
    const btn = screen.getByRole('button', { name: /projects.*dock/i });
    expect(btn.querySelector('[data-launch-bounce]')).toBeNull();
    expect(screen.getByRole('dialog', { name: /projects/i })).toBeInTheDocument();
  });

  it('bounces when restoring a minimized app from the dock', async () => {
    await renderDesktop();
    fireEvent.click(screen.getByRole('button', { name: /projects.*dock/i }));
    await screen.findByRole('dialog', { name: /projects/i });
    fireEvent.click(screen.getByRole('button', { name: /minimize projects window/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument(), { timeout: 2500 });
    fireEvent.click(screen.getByRole('button', { name: /projects.*dock/i }));
    const btn = screen.getByRole('button', { name: /projects.*dock/i });
    expect(btn.querySelector('[data-launch-bounce]'), 'expected bounce on minimized restore').not.toBeNull();
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
  });

  it('no launch bounce under reduced motion', async () => {
    await renderDesktop({ reducedMotion: true });
    fireEvent.click(screen.getByRole('button', { name: /projects.*dock/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    const btn = screen.getByRole('button', { name: /projects.*dock/i });
    const bouncing = btn.querySelector<HTMLElement>('[data-launch-bounce]');
    expect(bouncing?.style.animation ?? '').not.toContain('dockLaunchBounce');
  });
});
