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

function unlockLockIfPresent() {
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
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
  it('on first load at phone width About Me is the initial sheet (identity first), closable to the grid', async () => {
    render(<App />);
    unlockLockIfPresent();
    // Identity immediately visible: About Me sheet is open on first load.
    const sheet = await screen.findByRole('dialog', { name: /about me/i });
    // v5-05: identity also appears in the stacked recruiter widget, so the
    // sheet can contain more than one instance.
    expect(within(sheet).getAllByText(content.identity.name).length).toBeGreaterThan(0);
    // Desktop presentation replaced: no menu-bar clock.
    expect(screen.queryByTestId('menu-clock')).not.toBeInTheDocument();
    // Closable to the grid like any sheet.
    fireEvent.click(within(sheet).getByRole('button', { name: /close about me/i }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const grid = homeGrid();
    for (const app of APPS) {
      expect(within(grid).getByRole('button', { name: new RegExp(`open ${app.title}`, 'i') })).toBeInTheDocument();
    }
  });

  it('mobile dock running dot reflects the active sheet only (About on fresh load, none for other apps)', async () => {
    render(<App />);
    unlockLockIfPresent();
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    expect(screen.getByTestId('dock-dot-about-me')).toBeInTheDocument();
    expect(screen.queryByTestId('dock-dot-projects')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /close about me sheet|close about me/i }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.queryByTestId('dock-dot-about-me')).not.toBeInTheDocument();
    expect(homeGrid()).toBeInTheDocument();
  });

  it('every app in the registry opens as a full-screen sheet and closes back to the grid', async () => {
    render(<App />);
    unlockLockIfPresent();
    // Close the initial About Me sheet to reach the grid first.
    fireEvent.click(within(await screen.findByRole('dialog', { name: /about me/i })).getByRole('button', { name: /close about me/i }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    for (const app of APPS) {
      fireEvent.click(within(homeGrid()).getByRole('button', { name: new RegExp(`open ${app.title}`, 'i') }));
      const sheet = await screen.findByRole('dialog', { name: new RegExp(app.title, 'i') });
      expect(sheet).toBeInTheDocument();
      // Sheet content is reachable: titled header + a closable control whose
      // activation returns to the grid (visual scroll styling is manual-only).
      // Level 2 = the sheet's titled header (v3-02: Experience content also has an "Experience" section heading; v5-07 adds "My Projects").
      expect(within(sheet).getAllByRole('heading', { name: new RegExp(app.title, 'i'), level: 2 }).length).toBeGreaterThan(0);
      const closeBtn = within(sheet).getByRole('button', { name: new RegExp(`close ${app.title}`, 'i') });
      closeBtn.focus();
      expect(document.activeElement).toBe(closeBtn);
      fireEvent.click(closeBtn);
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(homeGrid()).toBeInTheDocument();
    }
  });

  it('the About Me sheet reuses the same content as the desktop window', async () => {
    render(<App />);
    unlockLockIfPresent();
    const sheet = await screen.findByRole('dialog', { name: /about me/i });
    // v5-05: the recruiter widget stacks above About with the same identity.
    expect(within(sheet).getAllByText(content.identity.name).length).toBeGreaterThan(0);
    expect(within(sheet).getAllByText(content.identity.tagline).length).toBeGreaterThan(0);
  });

  it('bottom dock stays reachable with a sheet open: switching apps and going home from the dock', async () => {
    render(<App />);
    unlockLockIfPresent();
    fireEvent.click(within(await screen.findByRole('dialog', { name: /about me/i })).getByRole('button', { name: /close about me/i }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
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
    unlockLockIfPresent();
    // Close the initial About Me sheet to reach the home header toggle.
    fireEvent.click(within(await screen.findByRole('dialog', { name: /about me/i })).getByRole('button', { name: /close about me/i }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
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

  it('mobile paints the same day/night wallpaper as desktop (portrait crop, no mobile-only artwork)', async () => {
    render(<App />);
    unlockLockIfPresent();
    fireEvent.click(within(await screen.findByRole('dialog', { name: /about me/i })).getByRole('button', { name: /close about me/i }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    const wall = screen.getByTestId('desktop-wallpaper');
    expect(wall.dataset.wallpaper).toBe('day');
    expect(wall.style.backgroundImage).toContain(content.identity.wallpaperDayPath);
    // The crop is CSS on the shared layer; there is no mobile-only asset.
    expect(wall.className).toContain('os-wallpaper');

    fireEvent.click(screen.getByRole('button', { name: /toggle theme/i }));
    expect(screen.getByTestId('desktop-wallpaper').dataset.wallpaper).toBe('night');
    expect(screen.getByTestId('desktop-wallpaper').style.backgroundImage).toContain(
      content.identity.wallpaperNightPath,
    );
  });

  it('resize across the breakpoint preserves desktop window state underneath', async () => {
    mockViewport(1280);
    render(<App />);
    unlockLockIfPresent();
    // Desktop: open Projects (About Me is auto-open underneath).
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();

    // Cross to mobile: desktop windows are replaced (identity-first About
    // sheet shows), nothing closed underneath.
    resizeTo(375);
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument());
    fireEvent.click(within(screen.getByRole('dialog', { name: /about me/i })).getByRole('button', { name: /close about me/i }));
    await waitFor(() => expect(screen.queryByTestId('mobile-home-grid')).toBeInTheDocument());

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
