import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { Camera, UserRound } from 'lucide-react';
import { InstagramGlyph } from './components/BrandIcons';
import App from './App';
import { APPS } from './apps/registry';
import { AppIcon } from './components/AppIcon';

/**
 * v2 ticket 05 — icon system.
 *
 * Behavior/data seam (no class-name or DOM-attribute assertions): gradient
 * and glyph tone are asserted on the registry entries themselves, tiles and
 * folder badges are proven by SVG glyph presence, and dock/desktop/
 * Spotlight/mobile surfaces are proven by accessible names + tap/click
 * activation. Squircle radius, glass sheen, mono-font rendering, and badge
 * position are manual-only in jsdom.
 */
function mockMatchMedia(opts: { mobile?: boolean; reducedMotion?: boolean } = {}) {
  const { mobile = false, reducedMotion = true } = opts;
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: mobile ? 375 : 1280,
  });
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

async function renderDesktop(opts: { reducedMotion?: boolean } = {}) {
  mockMatchMedia({ reducedMotion: opts.reducedMotion ?? true });
  const utils = render(<App />);
  const splash = screen.queryByTestId('boot-splash');
  if (splash) fireEvent.click(splash);
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
  return utils;
}

/** Inline-transform behavior read (never class names), as in motion.test. */
function parseTransform(el: HTMLElement) {
  const t = el.style.transform || '';
  const num = (re: RegExp) => { const m = t.match(re); return m ? Number(m[1]) : null; };
  return {
    raw: t,
    scale: num(/scale\(([\d.]+)\)/),
    translateY: num(/translateY\((-?[\d.]+)px\)/) ?? num(/translate\([\d.]+px,\s*(-?[\d.]+)px\)/),
  };
}

/** Dispatch a named pointer event carrying a pointerType (jsdom has no PointerEvent).
 *  Enter/leave ride on pointerover/out (React synthesizes enter/leave from
 *  those) and also fire the compat mouse events a real browser sends. */
function pointer(el: HTMLElement, type: 'pointerenter' | 'pointerdown' | 'pointerup' | 'pointerleave', pointerType: string) {
  const ev = new MouseEvent(type === 'pointerenter' ? 'pointerover' : type === 'pointerleave' ? 'pointerout' : type, { bubbles: true, cancelable: true });
  Object.defineProperty(ev, 'pointerType', { value: pointerType });
  fireEvent(el, ev);
  if (type === 'pointerenter') fireEvent.mouseEnter(el);
  if (type === 'pointerleave') fireEvent.mouseLeave(el);
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  mockMatchMedia();
});
afterEach(() => cleanup());

describe('registry icon map (v2-05)', () => {
  it('every app has a distinct gradient and a glyph component', () => {
    expect(new Set(APPS.map((a) => a.gradient)).size).toBe(APPS.length);
    for (const app of APPS) {
      expect(app.gradient.trim()).not.toBe('');
      expect(app.icon).toBeTruthy();
    }
    expect(APPS.map((a) => a.id)).toContain('terminal');
  });

  it('desktopKind data: folder only for Projects/Experience, app for the rest', () => {
    const expected: Record<string, string> = {
      'about-me': 'app',
      projects: 'folder',
      feeds: 'app',
      experience: 'folder',
      contact: 'app',
      terminal: 'app',
    };
    for (const app of APPS) {
      expect(app.desktopKind, app.id).toBe(expected[app.id]);
    }
  });

  it('Feeds glyph is the inline Instagram camera (v4-03 supersedes the lucide Camera glyph); Terminal keeps its near-black gradient', () => {
    const feeds = APPS.find((a) => a.id === 'feeds')!;
    expect(feeds.icon).toBe(InstagramGlyph);
    expect(feeds.icon).not.toBe(Camera);
    // About Me person silhouette is covered in pocket-icons.test.tsx; assert
    // the registry component identity here as the shared-data seam.
    expect(APPS.find((a) => a.id === 'about-me')!.icon).toBe(UserRound);
    const terminal = APPS.find((a) => a.id === 'terminal')!;
    expect(terminal.gradient).toMatch(/black/);
    expect(terminal.glyphTone).toBe('green');
  });

  it('glyph tone data: green only for Terminal, every other app white/default', () => {
    for (const app of APPS) {
      const tone = app.glyphTone ?? 'white';
      expect(tone, app.id).toBe(app.id === 'terminal' ? 'green' : 'white');
    }
  });

  it('tile variant renders an SVG glyph per app', () => {
    for (const app of APPS) {
      const { container } = render(<AppIcon app={app} className="h-12 w-12" />);
      const svgs = container.querySelectorAll('svg');
      expect(svgs.length, `${app.id} tile glyph is SVG`).toBeGreaterThanOrEqual(1);
      cleanup();
    }
  });

  it('folder variant renders the pocket-folder SVG per app (v4-03 supersedes folder+badge)', () => {
    for (const app of APPS) {
      const { container } = render(<AppIcon app={app} variant="folder" />);
      // One pocket-folder SVG (the trophy variant nests a second glyph svg).
      expect(container.querySelectorAll('svg').length, `${app.id} pocket folder`).toBeGreaterThanOrEqual(1);
      expect(container.querySelectorAll('rect').length, `${app.id} pocket panels`).toBeGreaterThanOrEqual(6);
      cleanup();
    }
  });
});

describe('icon surfaces preserve names and hit targets', () => {
  it('dock + desktop: every app (incl. Terminal) reachable by accessible name with icon artwork', async () => {
    await renderDesktop();
    for (const app of APPS) {
      const dock = screen.getByRole('button', { name: `${app.title} (dock)` });
      expect(dock.querySelector('svg'), `${app.id} dock glyph`).not.toBeNull();

      const desktop = screen.getByRole('button', { name: `Open ${app.title}` });
      // Entry kinds by structure: folder entries render the pocket folder
      // (panel/document rects; trophy variant carries a nested glyph svg);
      // app entries render the squircle tile directly (exactly 1 SVG glyph).
      // Presence/count only — no class assertions. v4-03 supersedes the
      // v3-05 folder+badge >=2-SVG expectation (code folder is 1 SVG).
      if (app.desktopKind === 'folder') {
        expect(desktop.querySelectorAll('rect').length, `${app.id} pocket artwork`).toBeGreaterThanOrEqual(6);
      } else {
        expect(desktop.querySelectorAll('svg').length, `${app.id} app tile artwork`).toBe(1);
      }
    }
    // Menu-bar clock renders its time text (mono font feel is manual-only).
    expect(screen.getByTestId('menu-clock').textContent?.trim()).toMatch(/\d/);
    // No emoji pictographs anywhere in rendered desktop text.
    expect(document.body.textContent ?? '').not.toMatch(/\p{Extended_Pictographic}/u);
  });

  it('Spotlight rows carry tile artwork and open the app', async () => {
    await renderDesktop();
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    const terminalOption = await screen.findByRole('option', { name: /terminal/i });
    expect(terminalOption.querySelector('svg')).not.toBeNull();
    fireEvent.click(terminalOption);
    expect(await screen.findByRole('dialog', { name: /terminal/i })).toBeInTheDocument();
  });

  it('mobile home grid buttons keep names and show tile artwork', async () => {
    mockMatchMedia({ mobile: true });
    render(<App />);
    // v4-02: unlock the initial lock screen first.
    fireEvent.click(screen.getByTestId('lock-screen'));
    const initialSheet = await screen.findByRole('dialog', { name: /about me/i });
    fireEvent.click(within(initialSheet).getByRole('button', { name: /close about me/i }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const grid = await screen.findByTestId('mobile-home-grid');
    for (const app of APPS) {
      const btn = within(grid).getByRole('button', { name: `Open ${app.title}` });
      expect(btn.querySelector('svg'), `${app.id} mobile tile glyph`).not.toBeNull();
    }
    // Mobile sheet heading carries the app title (font feel is manual-only).
    fireEvent.click(within(grid).getByRole('button', { name: /open terminal/i }));
    const sheet = await screen.findByRole('dialog', { name: /terminal/i });
    expect(within(sheet).getByRole('heading', { name: /terminal/i })).toBeInTheDocument();
  });

  it('Activities overview previews carry tile artwork per open app', async () => {
    await renderDesktop();
    fireEvent.click(screen.getByRole('button', { name: /open about me/i }));
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /activities/i }));
    const preview = await screen.findByTestId('overview-preview-about-me');
    expect(preview.querySelector('svg')).not.toBeNull();
  });
});

describe('desktop entry hover/press motion (v3-05)', () => {
  it('mouse hover lifts/scales the entry and press squashes it (inline transform behavior)', async () => {
    await renderDesktop({ reducedMotion: false });
    const entry = screen.getByRole('button', { name: 'Open Projects' }) as HTMLElement;
    pointer(entry, 'pointerenter', 'mouse');
    await waitFor(() => {
      const p = parseTransform(entry);
      expect(p.scale, p.raw).not.toBeNull();
      expect(p.scale!).toBeGreaterThan(1.02);
      expect(p.translateY, p.raw).not.toBeNull();
      expect(p.translateY!).toBeLessThan(0);
    }, { timeout: 2500 });
    pointer(entry, 'pointerdown', 'mouse');
    await waitFor(() => {
      const p = parseTransform(entry);
      expect(p.scale, p.raw).not.toBeNull();
      expect(p.scale!).toBeLessThan(0.99);
    }, { timeout: 2500 });
    pointer(entry, 'pointerup', 'mouse');
    pointer(entry, 'pointerleave', 'mouse');
    await waitFor(() => {
      const p = parseTransform(entry);
      expect(p.scale === null || Math.abs(p.scale - 1) < 0.03, p.raw).toBe(true);
    }, { timeout: 2500 });
  });

  it('touch pointer does not trigger hover lift', async () => {
    await renderDesktop({ reducedMotion: false });
    const entry = screen.getByRole('button', { name: 'Open Feeds' }) as HTMLElement;
    pointer(entry, 'pointerenter', 'touch');
    // Give any (incorrect) spring a chance to move it, then assert identity.
    await new Promise((r) => setTimeout(r, 350));
    const p = parseTransform(entry);
    expect(p.scale === null || Math.abs(p.scale - 1) < 0.02, p.raw).toBe(true);
    expect(p.translateY === null || Math.abs(p.translateY) < 0.5, p.raw).toBe(true);
  });

  it('reduced motion: hover/press are no-ops (identity transform) and the entry still opens', async () => {
    await renderDesktop({ reducedMotion: true });
    const entry = screen.getByRole('button', { name: 'Open Terminal' }) as HTMLElement;
    pointer(entry, 'pointerenter', 'mouse');
    pointer(entry, 'pointerdown', 'mouse');
    await new Promise((r) => setTimeout(r, 250));
    const p = parseTransform(entry);
    expect(p.scale === null || Math.abs(p.scale - 1) < 0.02, p.raw).toBe(true);
    expect(p.translateY === null || Math.abs(p.translateY) < 0.5, p.raw).toBe(true);
    fireEvent.click(entry);
    expect(await screen.findByRole('dialog', { name: /terminal/i })).toBeInTheDocument();
  });
});
