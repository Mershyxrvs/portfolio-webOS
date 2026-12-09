import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import App from './App';
import { APPS } from './apps/registry';
import { AppIcon } from './components/AppIcon';

/**
 * v2 ticket 05 — icon system.
 *
 * Behavior/DOM seam (per v1 testing decision, no CSS-class assertions on
 * tiles): every app renders a squircle tile (data-app-icon / data-icon-variant)
 * containing a lucide SVG glyph, the folder variant carries a squircle app
 * badge, Terminal's glyph tone is green while every other app's is white,
 * accessible names/hit targets on dock/desktop/Spotlight/mobile surfaces are
 * preserved, and no emoji pictographs appear in rendered text.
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

  it('tile variant: squircle tile with SVG glyph per app; green tone only for Terminal', () => {
    for (const app of APPS) {
      const { container } = render(<AppIcon app={app} className="h-12 w-12" />);
      const tile = container.querySelector(`[data-app-icon="${app.id}"][data-icon-variant="tile"]`);
      expect(tile, app.id).not.toBeNull();
      expect(tile!.querySelector('svg'), `${app.id} glyph is SVG`).not.toBeNull();
      expect(tile!.getAttribute('data-glyph-tone')).toBe(app.id === 'terminal' ? 'green' : 'white');
      cleanup();
    }
  });

  it('folder variant: blue glass folder with bottom-right squircle app badge', () => {
    for (const app of APPS) {
      const { container } = render(<AppIcon app={app} variant="folder" />);
      const folder = container.querySelector(`[data-app-icon="${app.id}"][data-icon-variant="folder"]`);
      expect(folder, app.id).not.toBeNull();
      const badge = folder!.querySelector('[data-app-badge="true"]');
      expect(badge, `${app.id} badge`).not.toBeNull();
      expect(badge!.querySelector('svg'), `${app.id} badge glyph is SVG`).not.toBeNull();
      expect(badge!.getAttribute('data-glyph-tone')).toBe(app.id === 'terminal' ? 'green' : 'white');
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
      expect(dock.querySelector(`[data-app-icon="${app.id}"][data-glyph-tone]`)).not.toBeNull();

      const desktop = screen.getByRole('button', { name: `Open ${app.title}` });
      expect(desktop.getAttribute('data-desktop-app')).toBe(app.id);
      const folder = desktop.querySelector(`[data-app-icon="${app.id}"][data-icon-variant="folder"]`);
      expect(folder).not.toBeNull();
      expect(folder!.querySelector('[data-app-badge="true"]')).not.toBeNull();
    }
    // Menu-bar clock renders in the mono OS font (pre-existing v1 class seam).
    expect(screen.getByTestId('menu-clock').classList.contains('font-mono-os')).toBe(true);
    // No emoji pictographs anywhere in rendered desktop text.
    expect(document.body.textContent ?? '').not.toMatch(/\p{Extended_Pictographic}/u);
  });

  it('Spotlight rows carry tile artwork and open the app', async () => {
    await renderDesktop();
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    const terminalOption = await screen.findByRole('option', { name: /terminal/i });
    expect(terminalOption.querySelector('[data-app-icon="terminal"][data-icon-variant="tile"]')).not.toBeNull();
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
      expect(btn.querySelector(`[data-app-icon="${app.id}"][data-icon-variant="tile"] svg`)).not.toBeNull();
    }
    // Mobile sheet title uses the mono font like desktop window titles.
    fireEvent.click(within(grid).getByRole('button', { name: /open terminal/i }));
    const sheet = await screen.findByRole('dialog', { name: /terminal/i });
    const heading = within(sheet).getByRole('heading', { name: /terminal/i });
    expect(heading.classList.contains('font-mono-os')).toBe(true);
  });
});
