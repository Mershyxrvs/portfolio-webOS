import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import App from './App';
import { content } from './content/content';
import { APPS } from './apps/registry';

function mockMatchMedia(prefersDark: boolean, reducedMotion = true) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-color-scheme: dark')
        ? prefersDark
        : query.includes('prefers-reduced-motion')
          ? reducedMotion
          : false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

async function renderApp(reducedMotion = true) {
  mockMatchMedia(false, reducedMotion);
  const utils = render(<App />);
  const splash = screen.queryByTestId('boot-splash');
  if (splash) fireEvent.click(splash);
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
  return utils;
}

function openLogoMenu() {
  fireEvent.click(screen.getByRole('button', { name: /mershy os menu/i }));
}

afterEach(() => cleanup());
beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  mockMatchMedia(false, true);
});

describe('logo menu & About dialog (public UI seam)', () => {
  it('content module carries a non-empty version for the About dialog', () => {
    expect(content.version.trim().length).toBeGreaterThan(0);
  });

  it('logo menu opens with About / Restart / Shutdown items', async () => {
    await renderApp();
    openLogoMenu();
    expect(screen.getByRole('menuitem', { name: /about this portfolio/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /restart/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /shut down/i })).toBeInTheDocument();
  });

  it('About dialog shows owner identity and version from the content module, and closes the menu on selection', async () => {
    await renderApp();
    openLogoMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: /about this portfolio/i }));
    const dialog = await screen.findByRole('dialog', { name: /about this portfolio/i });
    expect(within(dialog).getByText(content.identity.name)).toBeInTheDocument();
    expect(within(dialog).getByText(new RegExp(content.identity.role))).toBeInTheDocument();
    expect(within(dialog).getByText(new RegExp(content.version.replace(/\./g, '\\.')))).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /about this portfolio/i })).not.toBeInTheDocument();
    // Modal dialog, not a registry app: no extra dock/desktop entry beyond the six apps (v3-02 merge).
    expect(APPS).toHaveLength(6);
    expect(APPS.some((a) => /about this portfolio/i.test(a.title))).toBe(false);
  });

  it('logo menu closes on outside click and on Escape', async () => {
    await renderApp();
    openLogoMenu();
    expect(screen.getByRole('menuitem', { name: /about this portfolio/i })).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    await waitFor(() =>
      expect(screen.queryByRole('menuitem', { name: /about this portfolio/i })).not.toBeInTheDocument(),
    );

    openLogoMenu();
    expect(screen.getByRole('menuitem', { name: /about this portfolio/i })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() =>
      expect(screen.queryByRole('menuitem', { name: /about this portfolio/i })).not.toBeInTheDocument(),
    );
  });

  it('About dialog closes on Escape and on its close button', async () => {
    await renderApp();
    openLogoMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: /about this portfolio/i }));
    expect(await screen.findByRole('dialog', { name: /about this portfolio/i })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: /about this portfolio/i })).not.toBeInTheDocument(),
    );

    openLogoMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: /about this portfolio/i }));
    fireEvent.click(await screen.findByRole('button', { name: /close about dialog/i }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: /about this portfolio/i })).not.toBeInTheDocument(),
    );
  });

  it('Restart resets to a fresh boot state (About Me only)', async () => {
    await renderApp();
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();

    openLogoMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: /restart/i }));

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument(),
    );
    // v4-02: reduced-motion restart lands on locked; unlock → fresh desktop.
    expect(screen.getByTestId('lock-screen')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('lock-screen'));
    expect(screen.getByRole('dialog', { name: /about me/i })).toBeInTheDocument();
  });

  it('Restart plays shutdown log, black beat, then boot log when motion is allowed, then returns to a fresh desktop', async () => {
    await renderApp(false);
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();

    openLogoMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: /restart/i }));

    // v2 ticket 02 supersedes the v1 "splash immediately" expectation:
    // the shutdown log plays first, then a black beat, then the boot log.
    expect(await screen.findByTestId('shutdown-log')).toBeInTheDocument();
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();
    const splash = await screen.findByTestId('boot-splash', {}, { timeout: 4000 });
    fireEvent.click(splash);
    await waitFor(() => expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument());
    // v4-02: boot lands on locked before the fresh desktop.
    expect(screen.getByTestId('lock-screen')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('lock-screen'));
    expect(screen.getByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    // v2 motion: the pre-reset Projects window exits through AnimatePresence
    // (spring fade), so poll for it instead of assuming instant unmount.
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument());
  });

  it('Shutdown shows a fake shutdown screen; power-on returns to a fresh boot state', async () => {
    await renderApp();
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();

    openLogoMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: /shut down/i }));

    const power = await screen.findByRole('button', { name: /power on/i });
    expect(power).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: /about me/i })).not.toBeInTheDocument();

    fireEvent.click(power);
    await waitFor(() => expect(screen.queryByRole('button', { name: /power on/i })).not.toBeInTheDocument());
    // v4-02: reduced-motion power-on lands on locked; unlock → fresh desktop.
    expect(screen.getByTestId('lock-screen')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('lock-screen'));
    expect(screen.getByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument();
  });
});

describe('Spotlight search (public UI seam)', () => {
  function openSpotlight() {
    fireEvent.keyDown(document, { key: 'k', metaKey: true });
  }
  function searchInput() {
    return screen.getByRole('combobox', { name: /search/i }) as HTMLInputElement;
  }

  it('Cmd+K and Ctrl+K open Spotlight listing every app; second Cmd+K closes it', async () => {
    await renderApp();
    openSpotlight();
    expect(await screen.findByRole('dialog', { name: /spotlight/i })).toBeInTheDocument();
    for (const app of APPS) {
      expect(screen.getByRole('option', { name: new RegExp(app.title, 'i') })).toBeInTheDocument();
    }
    fireEvent.keyDown(document, { key: 'k', metaKey: true });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /spotlight/i })).not.toBeInTheDocument());

    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    expect(await screen.findByRole('dialog', { name: /spotlight/i })).toBeInTheDocument();
  });

  it('filters apps by name case-insensitively', async () => {
    await renderApp();
    openSpotlight();
    const input = searchInput();
    // v3-02: searching the old Certifications name superseded — Experience matches 'exp'.
    fireEvent.change(input, { target: { value: 'EXP' } });
    expect(screen.getByRole('option', { name: /experience/i })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /certifications/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /^projects$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /about me/i })).not.toBeInTheDocument();
  });

  it('arrow keys move the active result (wrapping) and Enter opens it and closes search', async () => {
    await renderApp();
    openSpotlight();
    const input = searchInput();
    // First result (About Me) is active initially.
    expect(screen.getByRole('option', { name: /about me/i })).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(screen.getByRole('option', { name: /^projects$/i })).toHaveAttribute('aria-selected', 'true');
    // Wrap backwards past the first goes to the last app (Terminal, v2 ticket 04).
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    const last = screen.getByRole('option', { name: /terminal/i });
    expect(last).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(await screen.findByRole('dialog', { name: /terminal/i })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /spotlight/i })).not.toBeInTheDocument());
  });

  it('selecting a result focuses/restores an existing minimized window instead of duplicating it', async () => {
    await renderApp();
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /minimize projects window/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument());

    openSpotlight();
    fireEvent.change(searchInput(), { target: { value: 'proj' } });
    fireEvent.keyDown(searchInput(), { key: 'Enter' });

    const win = await screen.findByRole('dialog', { name: /projects/i });
    expect(win).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: /spotlight/i })).not.toBeInTheDocument();
    // Exactly one Projects window, brought to front.
    expect(screen.getAllByRole('dialog', { name: /projects/i })).toHaveLength(1);
    expect(Number(win.style.zIndex)).toBeGreaterThan(
      Number(screen.getByRole('dialog', { name: /about me/i }).style.zIndex),
    );
  });

  it('clicking a result opens that app and closes search', async () => {
    await renderApp();
    openSpotlight();
    // v3-02: 'resume' app superseded by Experience in Spotlight.
    fireEvent.change(searchInput(), { target: { value: 'experience' } });
    fireEvent.click(screen.getByRole('option', { name: /experience/i }));
    expect(await screen.findByRole('dialog', { name: /experience/i })).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: /spotlight/i })).not.toBeInTheDocument();
  });

  it('Esc closes Spotlight without opening anything', async () => {
    await renderApp();
    openSpotlight();
    fireEvent.change(searchInput(), { target: { value: 'exp' } });
    fireEvent.keyDown(searchInput(), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /spotlight/i })).not.toBeInTheDocument());
    expect(screen.queryByRole('dialog', { name: /experience/i })).not.toBeInTheDocument();
  });

  it('shows a no-results state and Enter is a no-op there', async () => {
    await renderApp();
    openSpotlight();
    const input = searchInput();
    fireEvent.change(input, { target: { value: 'zzzznope' } });
    expect(screen.getByText(/no results/i)).toBeInTheDocument();
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.getByRole('dialog', { name: /spotlight/i })).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument();
  });
});
