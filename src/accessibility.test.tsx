import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import App from './App';
import { APPS } from './apps/registry';

/**
 * Ticket 07 — accessibility / reduced-motion / grace.
 *
 * Keyboard activation of a native <button> dispatches a click event with
 * detail 0, exactly what a real Enter/Space press produces, so the flows
 * below drive the same public UI a keyboard-only user drives: focus the
 * control, activate it, assert the visible outcome and where focus lands.
 * (No @testing-library/user-event in this repo; fireEvent.click is the
 * keyboard-activation equivalent for native buttons.)
 */
function mockMatchMedia(opts: { reducedMotion?: boolean; mobile?: boolean } = {}) {
  const { reducedMotion = true, mobile = false } = opts;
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

async function renderDesktop(reducedMotion = true) {
  mockMatchMedia({ reducedMotion });
  const utils = render(<App />);
  const splash = screen.queryByTestId('boot-splash');
  if (splash) fireEvent.click(splash);
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
  return utils;
}

function dockButton(title: string) {
  return screen.getByRole('button', { name: new RegExp(`${title}.*dock`, 'i') });
}

afterEach(() => cleanup());
beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  mockMatchMedia();
});

describe('keyboard-only smoke pass (desktop)', () => {
  it('open -> minimize (focus lands on dock) -> restore -> maximize -> restore -> close (focus on dock) -> theme -> Spotlight', async () => {
    await renderDesktop();

    // Open Projects from its desktop icon, keyboard-focused.
    const openProjects = screen.getByRole('button', { name: /open projects/i });
    openProjects.focus();
    expect(document.activeElement).toBe(openProjects);
    fireEvent.click(openProjects); // Enter/Space activation
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();

    // Minimize via the traffic light: window gone, focus NOT lost to <body> —
    // it lands on the app's dock button so Enter restores it immediately.
    const minimize = screen.getByRole('button', { name: /minimize projects window/i });
    minimize.focus();
    fireEvent.click(minimize);
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument());
    expect(document.activeElement).toBe(dockButton('Projects'));

    // Restore from the dock.
    fireEvent.click(dockButton('Projects'));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();

    // Maximize, then restore size — focus stays on the toggle throughout.
    const maximize = screen.getByRole('button', { name: /maximize projects window/i });
    maximize.focus();
    fireEvent.click(maximize);
    expect(screen.getByRole('dialog', { name: /projects/i }).dataset.maximized).toBe('true');
    const restoreSize = screen.getByRole('button', { name: /restore projects window/i });
    restoreSize.focus();
    fireEvent.click(restoreSize);
    expect(screen.getByRole('dialog', { name: /projects/i }).dataset.maximized).toBe('false');
    expect(document.activeElement).toBe(restoreSize);

    // Close: focus returns to the dock button, not <body>.
    const close = screen.getByRole('button', { name: /close projects window/i });
    close.focus();
    fireEvent.click(close);
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument());
    expect(document.activeElement).toBe(dockButton('Projects'));

    // Theme toggle by keyboard, focus retained on the toggle.
    const themeToggle = screen.getByRole('button', { name: /toggle theme/i });
    themeToggle.focus();
    fireEvent.click(themeToggle);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.activeElement).toBe(themeToggle);
    fireEvent.click(themeToggle);
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    // Spotlight by keyboard: Ctrl+K, type, arrow, Enter opens Experience (v3-02, supersedes Certifications).
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    const input = await screen.findByRole('combobox', { name: /search/i });
    expect(document.activeElement).toBe(input);
    fireEvent.change(input, { target: { value: 'exp' } });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(await screen.findByRole('dialog', { name: /experience/i })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /spotlight/i })).not.toBeInTheDocument());
  });

  it('Spotlight Escape returns focus to the element that had it before opening', async () => {
    await renderDesktop();
    const dockProjects = dockButton('Projects');
    dockProjects.focus();
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    const input = await screen.findByRole('combobox', { name: /search/i });
    expect(document.activeElement).toBe(input);
    fireEvent.keyDown(input, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /spotlight/i })).not.toBeInTheDocument());
    expect(document.activeElement).toBe(dockProjects);
  });

  it('About dialog: OK is focused on open, and closing returns focus to the logo menu button', async () => {
    await renderDesktop();
    const logo = screen.getByRole('button', { name: /mershy os menu/i });
    logo.focus();
    fireEvent.click(logo);
    fireEvent.click(screen.getByRole('menuitem', { name: /about this portfolio/i }));
    const ok = await screen.findByRole('button', { name: /close about dialog/i });
    expect(document.activeElement).toBe(ok);
    fireEvent.click(ok);
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /about this portfolio/i })).not.toBeInTheDocument());
    expect(document.activeElement).toBe(logo);
  });
});

describe('accessible names and visible focus on interactive chrome', () => {
  it('every rendered button/link/input has a non-empty accessible name', async () => {
    await renderDesktop();
    // Open Contact too, so labelled form fields are part of the sweep.
    fireEvent.click(screen.getByRole('button', { name: /open contact/i }));
    expect(await screen.findByRole('dialog', { name: /contact/i })).toBeInTheDocument();

    const unnamed: string[] = [];
    for (const el of Array.from(document.querySelectorAll('button, a[href], input, textarea'))) {
      const name =
        el.getAttribute('aria-label')?.trim() ||
        (el as HTMLInputElement).labels?.[0]?.textContent?.trim() ||
        el.textContent?.trim();
      if (!name) unnamed.push(`${el.tagName.toLowerCase()} ${el.getAttribute('id') ?? ''}`);
    }
    expect(unnamed).toEqual([]);
    // Form fields are labelled, not just named by placeholder.
    expect(screen.getByLabelText(/^name$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^email$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^subject$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^message$/i)).toBeInTheDocument();
  });

  it('interactive chrome is focusable and focus lands on it (visual focus ring is manual-only in jsdom)', async () => {
    await renderDesktop();
    const chrome: HTMLElement[] = [
      screen.getByRole('button', { name: /mershy os menu/i }),
      screen.getByRole('button', { name: /toggle theme/i }),
      screen.getByRole('button', { name: /close about me window/i }),
      screen.getByRole('button', { name: /minimize about me window/i }),
      screen.getByRole('button', { name: /maximize about me window/i }),
      dockButton('Projects'),
      screen.getByRole('button', { name: /open projects/i }),
    ];
    // Logo-menu items once the menu is open.
    fireEvent.click(screen.getByRole('button', { name: /mershy os menu/i }));
    chrome.push(screen.getByRole('menuitem', { name: /restart/i }));

    for (const el of chrome) {
      el.focus();
      expect(document.activeElement, el.getAttribute('aria-label') || el.textContent || el.tagName).toBe(el);
    }

    // Shutdown power-on button too: focusable, and activating it reboots.
    fireEvent.click(screen.getByRole('menuitem', { name: /shut down/i }));
    const power = await screen.findByRole('button', { name: /power on/i });
    power.focus();
    expect(document.activeElement).toBe(power);
  });

  it('mobile: grid buttons are named/focusable, opening a sheet focuses its close control and closing returns focus to the grid', async () => {
    mockMatchMedia({ mobile: true });
    render(<App />);
    // v4-02: initial locked screen — unlock to reach the mobile shell.
    fireEvent.click(screen.getByTestId('lock-screen'));
    // First load is the identity-first About Me sheet; close it to reach the grid.
    const initialSheet = await screen.findByRole('dialog', { name: /about me/i });
    fireEvent.click(within(initialSheet).getByRole('button', { name: /close about me/i }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const grid = await screen.findByTestId('mobile-home-grid');
    for (const app of APPS) {
      expect(within(grid).getByRole('button', { name: new RegExp(`open ${app.title}`, 'i') })).toBeInTheDocument();
    }
    expect(screen.getByRole('button', { name: /toggle theme/i })).toBeInTheDocument();

    const openFeeds = within(grid).getByRole('button', { name: /open feeds/i });
    openFeeds.focus();
    fireEvent.click(openFeeds);
    const sheetClose = await screen.findByRole('button', { name: /close feeds sheet/i });
    expect(document.activeElement).toBe(sheetClose);

    fireEvent.click(sheetClose);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    // Re-query: the grid remounts on close, so the earlier `grid` node is stale.
    expect(document.activeElement).toBe(
      within(await screen.findByTestId('mobile-home-grid')).getByRole('button', { name: /open feeds/i }),
    );
  });
});

describe('prefers-reduced-motion', () => {
  it('suppresses the boot splash entirely and the site stays functional', async () => {
    mockMatchMedia({ reducedMotion: true });
    render(<App />);
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();
    // v4-02: reduced motion keeps the lock stop (instant unlock, no boot log).
    expect(screen.getByTestId('lock-screen')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('lock-screen'));
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
  });

  it('shows the boot splash when motion is allowed, skippable by click', async () => {
    mockMatchMedia({ reducedMotion: false });
    render(<App />);
    const splash = await screen.findByTestId('boot-splash');
    fireEvent.click(splash);
    await waitFor(() => expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument());
  });

  it('disables dock magnification under reduced motion, keeps it otherwise', async () => {
    await renderDesktop(true);
    const reducedDockBtn = dockButton('Projects');
    fireEvent.focus(reducedDockBtn);
    expect(reducedDockBtn.style.transform).not.toContain('1.28');

    cleanup();
    await renderDesktop(false);
    const allowedDockBtn = dockButton('Projects');
    fireEvent.focus(allowedDockBtn);
    // v3: magnification is spring-smoothed motion values (async settle).
    await waitFor(() => expect(allowedDockBtn.style.transform).toContain('scale(1.28)'), { timeout: 2500 });
  });

  it('Restart under reduced motion goes straight to a fresh locked screen, no splash', async () => {
    await renderDesktop(true);
    fireEvent.click(screen.getByRole('button', { name: /mershy os menu/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /restart/i }));
    expect(screen.getByTestId('lock-screen')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('lock-screen'));
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();
  });
});
