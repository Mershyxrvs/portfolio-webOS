import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within, act } from '@testing-library/react';
import App from './App';
import { APPS } from './apps/registry';
import { content } from './content/content';

/**
 * Controllable viewport: matchMedia("(max-width: 767px)") and window.innerWidth
 * both follow `width`, and changing width notifies listeners like a real resize.
 */
let width = 375;
const mqlListeners = new Set<(e: { matches: boolean }) => void>();

function setWidth(w: number) {
  width = w;
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: w,
  });
}

function resizeTo(w: number) {
  act(() => {
    setWidth(w);
    for (const cb of [...mqlListeners]) cb({ matches: w < 768 });
    window.dispatchEvent(new Event('resize'));
  });
}

function mockViewport(initialWidth: number) {
  setWidth(initialWidth);
  mqlListeners.clear();
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-color-scheme: dark')
        ? false
        : query.includes('prefers-reduced-motion')
          ? true
          : query.includes('max-width')
            ? width < 768
            : false,
      media: query,
      addEventListener: (_t: string, cb: (e: { matches: boolean }) => void) => mqlListeners.add(cb),
      removeEventListener: (_t: string, cb: (e: { matches: boolean }) => void) => mqlListeners.delete(cb),
    }),
  });
}

function homeGrid() {
  return screen.getByTestId('mobile-home-grid');
}

afterEach(() => cleanup());

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  mockViewport(375);
});

describe('mobile home-screen shell (public UI seam)', () => {
  it('at phone width shows a home-screen grid with every registry app, replacing the desktop', async () => {
    render(<App />);
    const grid = homeGrid();
    for (const app of APPS) {
      expect(within(grid).getByRole('button', { name: new RegExp(`open ${app.title}`, 'i') })).toBeInTheDocument();
    }
    // Desktop presentation replaced: no menu-bar clock, no auto-opened desktop window.
    expect(screen.queryByTestId('menu-clock')).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('every app in the registry opens as a full-screen sheet and closes back to the grid', async () => {
    render(<App />);
    for (const app of APPS) {
      fireEvent.click(within(homeGrid()).getByRole('button', { name: new RegExp(`open ${app.title}`, 'i') }));
      const sheet = await screen.findByRole('dialog', { name: new RegExp(app.title, 'i') });
      expect(sheet).toBeInTheDocument();
      // Sheet body is the scrollable region (no dragging needed to read content).
      expect(screen.getByTestId('mobile-sheet-scroll').className).toContain('overflow-y-auto');
      fireEvent.click(within(sheet).getByRole('button', { name: new RegExp(`close ${app.title}`, 'i') }));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(homeGrid()).toBeInTheDocument();
    }
  });

  it('the About Me sheet reuses the same content as the desktop window', async () => {
    render(<App />);
    fireEvent.click(within(homeGrid()).getByRole('button', { name: /open about me/i }));
    const sheet = await screen.findByRole('dialog', { name: /about me/i });
    expect(within(sheet).getByText(content.identity.name)).toBeInTheDocument();
    expect(within(sheet).getByText(content.identity.tagline)).toBeInTheDocument();
  });

  it('bottom dock stays reachable with a sheet open: switching apps and going home from the dock', async () => {
    render(<App />);
    fireEvent.click(within(homeGrid()).getByRole('button', { name: /open projects/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();

    // Dock overlays the sheet chrome: reachable while the sheet is open.
    fireEvent.click(screen.getByRole('button', { name: /contact.*dock|dock.*contact/i }));
    expect(await screen.findByRole('dialog', { name: /contact/i })).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /home screen.*dock|dock.*home/i }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(homeGrid()).toBeInTheDocument();
  });

  it('theme toggle is available without the menu bar (home header and sheet header) and persists', async () => {
    render(<App />);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: /toggle theme/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('pf-theme')).toBe('dark');

    fireEvent.click(within(homeGrid()).getByRole('button', { name: /open projects/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /toggle theme/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem('pf-theme')).toBe('light');
  });

  it('resize across the breakpoint preserves desktop window state underneath', async () => {
    mockViewport(1280);
    render(<App />);
    // Desktop: open Projects (About Me is auto-open underneath).
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();

    // Cross to mobile: desktop windows are replaced by the home grid, nothing closed.
    resizeTo(375);
    expect(await screen.findByTestId('mobile-home-grid')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument());

    // Mobile keeps its own sheet state.
    fireEvent.click(within(homeGrid()).getByRole('button', { name: /open contact/i }));
    expect(await screen.findByRole('dialog', { name: /contact/i })).toBeInTheDocument();

    // Back to desktop: Projects (and auto-opened About Me) restored exactly;
    // the mobile Contact sheet does not leak into the desktop.
    resizeTo(1280);
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: /contact/i })).not.toBeInTheDocument();

    // And the mobile sheet is still there when returning to phone width.
    resizeTo(375);
    expect(await screen.findByRole('dialog', { name: /contact/i })).toBeInTheDocument();
  });
});
