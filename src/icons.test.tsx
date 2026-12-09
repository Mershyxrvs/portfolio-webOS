import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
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
function mockMatchMedia(opts: { mobile?: boolean } = {}) {
  const { mobile = false } = opts;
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
          ? true
          : query.includes('max-width')
            ? mobile
            : false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

async function renderDesktop() {
  mockMatchMedia();
  const utils = render(<App />);
  const splash = screen.queryByTestId('boot-splash');
  if (splash) fireEvent.click(splash);
  return utils;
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

  it('folder variant renders folder + badge SVG glyphs per app', () => {
    for (const app of APPS) {
      const { container } = render(<AppIcon app={app} variant="folder" />);
      // Folder glyph plus the bottom-right squircle badge glyph.
      expect(container.querySelectorAll('svg').length, `${app.id} folder+badge glyphs`).toBeGreaterThanOrEqual(2);
      cleanup();
    }
  });
});

describe('icon surfaces preserve names and hit targets', () => {
  it('dock + desktop: every app (incl. Terminal) reachable by accessible name with icon artwork', async () => {
    await renderDesktop();
    for (const app of APPS) {
      const dock = screen.getByRole('button', { name: `${app.title} (dock)` });
      expect(dock.getAttribute('data-dock-app')).toBe(app.id);
      expect(dock.querySelector('svg'), `${app.id} dock glyph`).not.toBeNull();

      const desktop = screen.getByRole('button', { name: `Open ${app.title}` });
      expect(desktop.getAttribute('data-desktop-app')).toBe(app.id);
      expect(desktop.querySelectorAll('svg').length, `${app.id} folder artwork`).toBeGreaterThanOrEqual(2);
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
});
