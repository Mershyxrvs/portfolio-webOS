import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import App from './App';
import { content } from './content/content';

/**
 * v2 ticket 03 — Activities overview (public UI seam).
 * Keyboard activation of a native <button> is fireEvent.click (detail 0),
 * matching the accessibility suite's keyboard-activation convention.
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

function overview() {
  return screen.getByRole('dialog', { name: /activities/i });
}
function activitiesButton() {
  return screen.getByRole('button', { name: new RegExp(content.copy.shell.activitiesButton, 'i') });
}
async function openProjectsAndMinimize() {
  fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
  expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /minimize projects window/i }));
  await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument());
}

afterEach(() => cleanup());
beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  mockMatchMedia();
});

describe('overview open triggers', () => {
  it('opens via the menu-bar Activities button (labelled from content copy)', async () => {
    await renderDesktop();
    fireEvent.click(activitiesButton());
    expect(await screen.findByRole('dialog', { name: /activities/i })).toBeInTheDocument();
    expect(screen.getByTestId('activities-backdrop')).toBeInTheDocument();
  });

  it('opens via the Super/Meta key (keydown Meta), and Meta toggles it closed', async () => {
    await renderDesktop();
    fireEvent.keyDown(document, { key: 'Meta' });
    expect(await screen.findByRole('dialog', { name: /activities/i })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Meta' });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /activities/i })).not.toBeInTheDocument());
  });

  it('opens via the top-left hot corner (invisible hover zone), which does not cover the logo menu or desktop icons', async () => {
    await renderDesktop();
    const corner = screen.getByTestId('hot-corner');
    // Hover behavior only (10px corner geometry is manual-only in jsdom):
    // hovering the corner opens the overview, neighbours stay clickable.
    fireEvent.mouseEnter(corner);
    expect(await screen.findByRole('dialog', { name: /activities/i })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /activities/i })).not.toBeInTheDocument());

    // Neighbours still work: logo menu opens, desktop icon opens its app.
    fireEvent.click(screen.getByRole('button', { name: /mershy os menu/i }));
    expect(screen.getByRole('menuitem', { name: /about this portfolio/i })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
  });

  it('does not open on mobile viewport (no button, no hot corner, Meta gated)', async () => {
    mockMatchMedia({ mobile: true });
    render(<App />);
    // v4-02: unlock the initial lock screen to reach the mobile shell.
    fireEvent.click(screen.getByTestId('lock-screen'));
    // Mobile first load is the identity sheet (grid appears after closing it).
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /activities/i })).not.toBeInTheDocument();
    expect(screen.queryByTestId('hot-corner')).not.toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Meta' });
    expect(screen.queryByRole('dialog', { name: /activities/i })).not.toBeInTheDocument();
  });
});

describe('preview set correctness', () => {
  it('shows every open and minimized window exactly once; closed apps absent', async () => {
    await renderDesktop();
    await openProjectsAndMinimize();
    // About Me (open) + Projects (minimized), nothing else open.
    fireEvent.click(activitiesButton());
    const ov = overview();
    expect(within(ov).getByTestId('overview-preview-about-me')).toBeInTheDocument();
    expect(within(ov).getByTestId('overview-preview-projects')).toBeInTheDocument();
    expect(within(ov).getAllByTestId(/overview-preview-/)).toHaveLength(2);
    // v3-02: resume/certifications previews superseded by the single experience preview.
    for (const id of ['feeds', 'experience', 'contact']) {
      expect(within(ov).queryByTestId(`overview-preview-${id}`)).not.toBeInTheDocument();
    }
    // Stylized cards carry icon/title/mini-titlebar from registry+WM only —
    // no visible "Minimized" badge (ticket 03 card spec); minimized-ness is
    // proven behaviorally by the restore-on-select test below.
    const projects = within(ov).getByTestId('overview-preview-projects');
    expect(projects.textContent).toContain('Projects');
    expect(projects.textContent).toContain('~/projects');
    expect(projects.textContent).not.toContain('Minimized');
    expect(projects.querySelector('svg')).not.toBeNull();
    const about = within(ov).getByTestId('overview-preview-about-me');
    expect(about.textContent).toContain('About Me');
    expect(about.textContent).not.toContain('Minimized');
  });

  it('handles the single-window case (Projects closed)', async () => {
    await renderDesktop();
    fireEvent.click(screen.getByRole('button', { name: /close projects window/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument());
    fireEvent.click(activitiesButton());
    const ov = overview();
    expect(within(ov).getAllByTestId(/overview-preview-/)).toHaveLength(1);
    expect(within(ov).getByTestId('overview-preview-about-me')).toBeInTheDocument();
  });

  it('handles the zero-window case gracefully with an empty state', async () => {
    await renderDesktop();
    for (const name of [/close about me window/i, /close projects window/i]) {
      fireEvent.click(screen.getByRole('button', { name }));
    }
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    fireEvent.click(activitiesButton());
    const ov = overview();
    expect(within(ov).queryAllByTestId(/overview-preview-/)).toHaveLength(0);
    expect(within(ov).getByText(content.copy.shell.activitiesEmptyState)).toBeInTheDocument();
  });
});

describe('selecting a preview', () => {
  it('clicking a preview restores a minimized window, focuses it frontmost, and closes the overview', async () => {
    await renderDesktop();
    await openProjectsAndMinimize();
    fireEvent.click(activitiesButton());
    fireEvent.click(within(overview()).getByTestId('overview-preview-projects'));

    await waitFor(() => expect(screen.queryByRole('dialog', { name: /activities/i })).not.toBeInTheDocument());
    const win = await screen.findByRole('dialog', { name: /projects/i });
    expect(screen.getAllByRole('dialog', { name: /projects/i })).toHaveLength(1);
    expect(Number(win.style.zIndex)).toBeGreaterThan(
      Number(screen.getByRole('dialog', { name: /about me/i }).style.zIndex),
    );
    // Focus lands INSIDE the selected window (its close button), not back
    // on the Activities opener.
    await waitFor(() => expect(document.activeElement).toBe(within(win).getByRole('button', { name: /close projects window/i })));
  });

  it('Enter (keyboard activation) on a preview focuses that open window and closes the overview', async () => {
    await renderDesktop();
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    // Projects is frontmost now; selecting About Me must bring it forward.
    fireEvent.keyDown(document, { key: 'Meta' });
    const preview = within(overview()).getByTestId('overview-preview-about-me');
    preview.focus();
    expect(document.activeElement).toBe(preview);
    fireEvent.click(preview);

    await waitFor(() => expect(screen.queryByRole('dialog', { name: /activities/i })).not.toBeInTheDocument());
    const about = screen.getByRole('dialog', { name: /about me/i });
    expect(Number(about.style.zIndex)).toBeGreaterThan(
      Number(screen.getByRole('dialog', { name: /projects/i }).style.zIndex),
    );
    // Keyboard select also lands focus inside the selected window.
    await waitFor(() => expect(document.activeElement).toBe(within(about).getByRole('button', { name: /close about me window/i })));
  });
});

describe('closing without state change', () => {
  it('Esc closes with no window-state change (minimized stays minimized, focus unchanged)', async () => {
    await renderDesktop();
    await openProjectsAndMinimize();
    const aboutZ = screen.getByRole('dialog', { name: /about me/i }).style.zIndex;
    fireEvent.click(activitiesButton());
    expect(overview()).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /activities/i })).not.toBeInTheDocument());
    expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: /about me/i }).style.zIndex).toBe(aboutZ);
  });

  it('backdrop click closes with no window-state change', async () => {
    await renderDesktop();
    await openProjectsAndMinimize();
    fireEvent.click(activitiesButton());
    fireEvent.mouseDown(screen.getByTestId('activities-backdrop'));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /activities/i })).not.toBeInTheDocument());
    expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: /about me/i })).toBeInTheDocument();
  });
});

describe('keyboard focus management', () => {
  it('focus lands on the first preview on open and returns to the opener on Esc', async () => {
    await renderDesktop();
    const opener = activitiesButton();
    opener.focus();
    fireEvent.click(opener);
    const ov = overview();
    const first = within(ov).getByTestId('overview-preview-about-me');
    await waitFor(() => expect(document.activeElement).toBe(first));
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /activities/i })).not.toBeInTheDocument());
    expect(document.activeElement).toBe(opener);
  });

  it('focus lands on the container when there are no previews', async () => {
    await renderDesktop();
    for (const name of [/close about me window/i, /close projects window/i]) {
      fireEvent.click(screen.getByRole('button', { name }));
    }
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    fireEvent.click(activitiesButton());
    await waitFor(() => expect(document.activeElement).toBe(overview()));
  });
});

describe('reduced motion and power gating', () => {
  it('transitions are instant under reduced motion and animated otherwise', async () => {
    await renderDesktop(true);
    fireEvent.click(activitiesButton());
    expect(screen.getByTestId('activities-backdrop')).toHaveAttribute('data-motion-disabled', 'true');
    cleanup();

    await renderDesktop(false);
    fireEvent.click(activitiesButton());
    expect(screen.getByTestId('activities-backdrop')).toHaveAttribute('data-motion-disabled', 'false');
  });

  it('Meta during boot does not open (or queue) the overview', async () => {
    mockMatchMedia({ reducedMotion: false });
    render(<App />);
    expect(screen.getByTestId('boot-splash')).toBeInTheDocument();
    expect(screen.queryByTestId('hot-corner')).not.toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Meta' });
    expect(screen.queryByRole('dialog', { name: /activities/i })).not.toBeInTheDocument();
    // Meta also counts as "any key" for the boot skip; either way no overview queues.
    const splash = screen.queryByTestId('boot-splash');
    if (splash) fireEvent.click(splash);
    const lock = screen.queryByTestId('lock-screen');
    if (lock) fireEvent.click(lock);
    await waitFor(() => expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument());
    expect(screen.queryByRole('dialog', { name: /activities/i })).not.toBeInTheDocument();
  });

  it('Meta during shutdown does not open the overview', async () => {
    await renderDesktop(false);
    fireEvent.click(screen.getByRole('button', { name: /mershy os menu/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /shut down/i }));
    expect(screen.getByTestId('shutdown-log')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Meta' });
    expect(screen.queryByRole('dialog', { name: /activities/i })).not.toBeInTheDocument();
    expect(screen.queryByTestId('hot-corner')).not.toBeInTheDocument();
  });

  it('Meta while off does not open the overview', async () => {
    await renderDesktop(true);
    fireEvent.click(screen.getByRole('button', { name: /mershy os menu/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /shut down/i }));
    expect(await screen.findByRole('button', { name: /power on/i })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Meta' });
    expect(screen.queryByRole('dialog', { name: /activities/i })).not.toBeInTheDocument();
  });
});
