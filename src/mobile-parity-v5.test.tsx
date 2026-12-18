import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from './App';
import { APPS, APP_IDS } from './apps/registry';
import { content } from './content/content';
import { resetProjectDetailViewStateForTests } from './apps/ProjectsWindow';
import { clearFeedsScrollTargetForTests } from './apps/FeedsWindow';

/**
 * v5 ticket 12 — mobile parity pass (public UI seam).
 *
 * Mobile is the same product responsively: the same registry, the same
 * content and the same features as desktop, laid out as one full-screen
 * sheet at a time with a bottom dock. These tests run the real shell at the
 * three common phone widths (360×640, 390×844, 430×932) and assert parity
 * behaviorally. Geometry that jsdom cannot measure (actual 44px hit areas,
 * portrait crop pixels, wrapping) is listed in the parity checklist doc.
 */

const PHONES = [
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
] as const;

let width = 375;
const mediaListeners = new Set<(e: { matches: boolean }) => void>();

function mockViewport(w: number, h: number) {
  width = w;
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: w });
  Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: h });
  mediaListeners.clear();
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
      addEventListener: (_t: string, cb: (e: { matches: boolean }) => void) => mediaListeners.add(cb),
      removeEventListener: (_t: string, cb: (e: { matches: boolean }) => void) => mediaListeners.delete(cb),
    }),
  });
}

async function unlockIntoShell() {
  const splash = screen.queryByTestId('boot-splash');
  if (splash) fireEvent.click(splash);
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
}

async function closeSheetToGrid() {
  const sheet = await screen.findByRole('dialog', { name: /about me/i });
  fireEvent.click(within(sheet).getByRole('button', { name: /close about me/i }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  return screen.getByTestId('mobile-home-grid');
}

async function openFromGrid(title: string) {
  const grid = screen.getByTestId('mobile-home-grid');
  fireEvent.click(within(grid).getByRole('button', { name: new RegExp(`open ${title}`, 'i') }));
  return screen.findByRole('dialog', { name: new RegExp(title, 'i') });
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  resetProjectDetailViewStateForTests();
  clearFeedsScrollTargetForTests();
});
afterEach(() => cleanup());

describe.each(PHONES)('mobile parity at $width×$height', (phone) => {
  beforeEach(() => mockViewport(phone.width, phone.height));

  it('lock screen is the entry, unlocks into the identity-first About sheet, and keeps the same day/night wallpaper', async () => {
    render(<App />);
    const lock = screen.getByTestId('lock-screen');
    expect(within(lock).getByTestId('lock-clock')).toBeInTheDocument();
    expect(within(lock).getByTestId('lock-date')).toBeInTheDocument();
    expect(
      within(lock).getByRole('button', { name: content.copy.shell.lockUnlockLabel }),
    ).toBeInTheDocument();
    expect(
      within(lock).getByRole('button', { name: content.copy.shell.lockSkipToProjects }),
    ).toBeInTheDocument();

    // Same alpine wallpaper as desktop; the portrait crop is CSS on this one
    // shared layer (no mobile-only artwork).
    const wall = screen.getByTestId('desktop-wallpaper');
    expect(wall.dataset.wallpaper).toBe('day');
    expect(wall.style.backgroundImage).toContain(content.identity.wallpaperDayPath);
    expect(wall.className).toContain('os-wallpaper');

    fireEvent.click(within(lock).getByRole('button', { name: content.copy.shell.lockUnlockLabel }));
    const sheet = await screen.findByRole('dialog', { name: /about me/i });
    expect(sheet).toHaveTextContent(content.identity.name);
    expect(screen.queryByTestId('menu-clock')).not.toBeInTheDocument();

    fireEvent.click(within(sheet).getByRole('button', { name: content.copy.shell.toggleThemeLabel }));
    const night = screen.getByTestId('desktop-wallpaper');
    expect(night.dataset.wallpaper).toBe('night');
    expect(night.style.backgroundImage).toContain(content.identity.wallpaperNightPath);
  });

  it('every registry app is reachable from the home grid and opens as exactly one sheet with a close path', async () => {
    render(<App />);
    await unlockIntoShell();
    await closeSheetToGrid();
    expect(within(screen.getByTestId('mobile-home-grid')).getAllByRole('button')).toHaveLength(APPS.length);

    for (const app of APPS) {
      // The grid unmounts while a sheet is open, so re-query it each round.
      const grid = screen.getByTestId('mobile-home-grid');
      fireEvent.click(within(grid).getByRole('button', { name: new RegExp(`open ${app.title}`, 'i') }));
      const sheets = await screen.findAllByRole('dialog');
      expect(sheets).toHaveLength(1);
      const sheet = sheets[0]!;
      expect(sheet).toHaveAccessibleName(new RegExp(app.title, 'i'));
      expect(
        within(sheet).getAllByRole('heading', { name: new RegExp(app.title, 'i'), level: 2 }).length,
      ).toBeGreaterThan(0);

      // No desktop window chrome on mobile: nothing draggable/resizable.
      expect(document.querySelector('[data-app-id]')).toBeNull();

      // Each app's real content renders in the sheet.
      assertAppContent(app.id, sheet);

      const close = within(sheet).getByRole('button', { name: new RegExp(`close ${app.title}`, 'i') });
      fireEvent.click(close);
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(screen.getByTestId('mobile-home-grid')).toBeInTheDocument();
    }
  });

  it('the dock switches apps (one sheet at a time) and its Home control returns to the grid', async () => {
    render(<App />);
    await unlockIntoShell();
    await closeSheetToGrid();
    const dock = screen.getByRole('navigation', { name: content.copy.shell.dockLabel });

    fireEvent.click(within(dock).getByRole('button', { name: /projects.*dock/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();

    fireEvent.click(within(dock).getByRole('button', { name: /contact.*dock/i }));
    expect(await screen.findByRole('dialog', { name: /contact/i })).toBeInTheDocument();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument();

    fireEvent.click(within(dock).getByRole('button', { name: content.copy.shell.dockHomeLabel }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByTestId('mobile-home-grid')).toBeInTheDocument();
  });

  it('Escape closes the active sheet back to the grid', async () => {
    render(<App />);
    await unlockIntoShell();
    await closeSheetToGrid();
    await openFromGrid('Feeds');
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByTestId('mobile-home-grid')).toBeInTheDocument();
  });

  it('demoexam detail opens inside the Projects sheet with every section and a back path', async () => {
    render(<App />);
    await unlockIntoShell();
    await closeSheetToGrid();
    const sheet = await openFromGrid('Projects');
    const demoexam = content.projects[0]!;
    expect(demoexam.id).toBe('demoexam');

    fireEvent.click(
      within(sheet).getByRole('button', {
        name: content.copy.projects.viewProjectLabel.replace('{title}', demoexam.title),
      }),
    );
    const detail = within(sheet).getByRole('region', {
      name: content.copy.projects.detailLabel.replace('{title}', demoexam.title),
    });
    for (const heading of [
      content.copy.projects.overviewHeading,
      content.copy.projects.architectureHeading,
      content.copy.projects.highlightsHeading,
      content.copy.projects.techStackHeading,
    ]) {
      expect(within(detail).getByRole('heading', { name: heading })).toBeInTheDocument();
    }
    expect(within(detail).getByText(demoexam.overview!)).toBeInTheDocument();

    fireEvent.click(within(detail).getByRole('button', { name: /back to projects/i }));
    expect(within(sheet).getAllByRole('article').length).toBe(content.projects.length);
  });

  it('mobile exposes the same features as desktop: the full registry, dock socials and no mobile-only apps', async () => {
    render(<App />);
    await unlockIntoShell();
    const grid = await closeSheetToGrid();

    const gridAppIds = within(grid)
      .getAllByRole('button')
      .map((btn) => btn.getAttribute('data-mobile-app'))
      .sort();
    expect(gridAppIds).toEqual([...APP_IDS].sort());

    const dock = screen.getByRole('navigation', { name: content.copy.shell.dockLabel });
    for (const app of APPS) {
      expect(within(dock).getByRole('button', { name: new RegExp(`${app.title}.*dock`, 'i') })).toBeInTheDocument();
    }
    for (const socialId of ['github', 'linkedin'] as const) {
      const social = content.identity.socials.find((s) => s.id === socialId)!;
      expect(within(dock).getByRole('button', { name: new RegExp(social.label, 'i') })).toBeInTheDocument();
    }

    // Desktop-only chrome (overview triggers) is absent, not replaced by a
    // mobile-only duplicate of anything.
    expect(screen.queryByRole('button', { name: /activities/i })).not.toBeInTheDocument();
    expect(screen.queryByTestId('hot-corner')).not.toBeInTheDocument();
  });
});

function assertAppContent(appId: string, sheet: HTMLElement) {
  switch (appId) {
    case 'about-me':
      expect(sheet).toHaveTextContent(content.identity.name);
      expect(sheet).toHaveTextContent(content.identity.tagline);
      expect(sheet).toHaveTextContent(content.identity.bio[0]!);
      return;
    case 'projects':
      expect(sheet).toHaveTextContent(content.copy.projects.subtitle);
      for (const label of Object.values(content.copy.projects).filter(
        (v): v is string => typeof v === 'string' && /^(All|AWS|DevOps|AI)$/.test(v),
      )) {
        expect(within(sheet).getByRole('button', { name: label })).toBeInTheDocument();
      }
      expect(sheet.querySelector('[data-project-card-id="demoexam"]')).not.toBeNull();
      return;
    case 'feeds':
      expect(within(sheet).getByRole('button', { name: content.copy.feeds.filters.all })).toBeInTheDocument();
      expect(sheet.querySelector(`[data-feed-post-id="${content.feedPosts[0]!.id}"]`)).not.toBeNull();
      return;
    case 'experience':
      expect(sheet).toHaveTextContent(content.experience.summary);
      expect(within(sheet).getByRole('link', { name: /download résumé/i })).toHaveAttribute(
        'href',
        content.identity.resumePath,
      );
      return;
    case 'contact':
      expect(sheet).toHaveTextContent(content.identity.email);
      for (const label of [/^name$/i, /^email$/i, /^subject$/i, /^message$/i]) {
        expect(within(sheet).getByLabelText(label)).toBeInTheDocument();
      }
      expect(
        within(sheet).getByRole('button', { name: content.copy.contact.sendButton }),
      ).toBeInTheDocument();
      return;
    case 'terminal':
      expect(within(sheet).getByLabelText(content.copy.terminal.inputLabel)).toBeInTheDocument();
      expect(sheet).toHaveTextContent(content.copy.terminal.prompt);
      return;
    default:
      throw new Error(`unexpected app ${appId}`);
  }
}
