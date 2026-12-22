import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import App from './App';
import { content, flattenSkillGroups } from './content/content';
import { DOCK_CLEARANCE, MENU_BAR_HEIGHT } from './os/windowManager';
import { fillTemplate } from './os/copyTemplate';

function mockMatchMedia(prefersDark: boolean, reducedMotion = false) {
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

async function renderAndSkipBoot() {
  const utils = render(<App />);
  const boot = screen.queryByRole('button', { name: /skip|boot|click/i });
  if (boot) fireEvent.click(boot);
  else {
    const splash = screen.queryByTestId('boot-splash');
    if (splash) fireEvent.click(splash);
    const lock = screen.queryByTestId('lock-screen');
    if (lock) fireEvent.click(lock);
  }
  return utils;
}

afterEach(() => cleanup());

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  // Wide desktop: the recruiter widget floats beside About rather than
  // stacking inside it, so `within(aboutDialog)` identity assertions stay
  // unambiguous. The stacked layout is covered by the v5 release gate.
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 1280 });
  mockMatchMedia(false, true); // reduced motion => boot splash skipped immediately in tests unless overridden
});

describe('desktop shell (public UI seam)', () => {
  it('shows About Me content from the content module, auto-opened', async () => {
    await renderAndSkipBoot();
    const dialog = await screen.findByRole('dialog', { name: /about me/i });
    expect(
      within(dialog).getByText(fillTemplate(content.copy.aboutMe.greeting, { name: content.identity.name })),
    ).toBeInTheDocument();
    expect(within(dialog).getByText(content.identity.tagline)).toBeInTheDocument();
    expect(within(dialog).getByText(content.identity.role)).toBeInTheDocument();
    for (const s of content.identity.socials) {
      expect(screen.getByRole('link', { name: new RegExp(s.label) })).toBeInTheDocument();
    }
    // v4-01: grouped skills with group headings, location line, languages.
    for (const group of content.identity.skills) {
      expect(screen.getAllByText(group.heading).length).toBeGreaterThan(0);
    }
    for (const skill of flattenSkillGroups(content.identity.skills)) {
      expect(screen.getAllByText(skill).length).toBeGreaterThan(0);
    }
    expect(within(dialog).getByText(content.identity.location)).toBeInTheDocument();
    for (const lang of content.identity.languages) {
      expect(within(dialog).getByText(new RegExp(lang.name))).toBeInTheDocument();
      expect(within(dialog).getByText(new RegExp(lang.proficiency))).toBeInTheDocument();
    }
  });

  it('sets page title and favicon from content module', async () => {
    await renderAndSkipBoot();
    expect(document.title).toContain(content.identity.name);
    const icon = document.querySelector('link[rel="icon"]') as HTMLLinkElement | null;
    expect(icon?.getAttribute('href')).toBe(content.identity.faviconPath);
  });

  it('menu bar shows a live clock', async () => {
    await renderAndSkipBoot();
    expect(screen.getByTestId('menu-clock').textContent?.trim().length).toBeGreaterThan(0);
  });

  it('clicking a desktop icon opens that window; window controls close/minimize/maximize it', async () => {
    await renderAndSkipBoot();
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();

    // maximize then restore: maximized fills the work area between the menu
    // bar and the dock (v5-03: the dock never covers window content)
    fireEvent.click(screen.getByRole('button', { name: /maximize projects window/i }));
    const maximizedWin = screen.getByRole('dialog', { name: /projects/i });
    expect(maximizedWin.dataset.maximized).toBe('true');
    expect(maximizedWin.style.left).toBe('0px');
    expect(maximizedWin.style.top).toBe(`${MENU_BAR_HEIGHT}px`);
    expect(maximizedWin.style.width).toBe('100%');
    expect(maximizedWin.style.height).toBe(`calc(100% - ${MENU_BAR_HEIGHT + DOCK_CLEARANCE}px)`);
    fireEvent.click(screen.getByRole('button', { name: /restore projects window/i }));
    expect(screen.getByRole('dialog', { name: /projects/i }).dataset.maximized).toBe('false');

    // minimize hides window but dock dot remains running; dock click restores
    fireEvent.click(screen.getByRole('button', { name: /minimize projects window/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /projects.*dock|dock.*projects/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();

    // close
    fireEvent.click(screen.getByRole('button', { name: /close projects window/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument());
  });

  it('window controls are keyboard-focusable buttons with accessible names', async () => {
    await renderAndSkipBoot();
    const close = screen.getByRole('button', { name: /close about me window/i });
    expect(close.tagName).toBe('BUTTON');
    close.focus();
    expect(document.activeElement).toBe(close);
  });

  it('window controls sit on the right in minimize/maximize-restore/close order, title centered, drag and double-click preserved', async () => {
    await renderAndSkipBoot();
    const dialog = await screen.findByRole('dialog', { name: /about me/i });
    const heading = within(dialog).getByRole('heading', { level: 2 });
    const titleBar = heading.parentElement as HTMLElement;
    const controlLabels = () =>
      within(titleBar)
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label'));

    // DOM order (tab order) is minimize -> maximize -> close, and the
    // controls follow the centered title in the title bar (right side,
    // nothing on the left) rather than leading it.
    expect(controlLabels()).toEqual([
      expect.stringMatching(/minimize about me window/i),
      expect.stringMatching(/maximize about me window/i),
      expect.stringMatching(/close about me window/i),
    ]);
    const firstControl = within(titleBar).getAllByRole('button')[0];
    expect(
      heading.compareDocumentPosition(firstControl) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(firstControl.parentElement?.className).toContain('ml-auto');
    // Close (far right) keeps a red hover treatment.
    expect(within(titleBar).getAllByRole('button')[2].className).toMatch(/hover:bg-\[#e81123\]/);

    // Pressing a control never starts a title-bar drag.
    const leftBefore = dialog.style.left;
    fireEvent.pointerDown(firstControl, { clientX: 10, clientY: 10 });
    fireEvent.pointerMove(titleBar, { clientX: 200, clientY: 120 });
    fireEvent.pointerUp(titleBar);
    expect(screen.getByRole('dialog', { name: /about me/i }).style.left).toBe(leftBefore);

    // Maximize swaps the middle control to its restore label, order kept.
    fireEvent.click(within(titleBar).getByRole('button', { name: /maximize about me window/i }));
    expect(screen.getByRole('dialog', { name: /about me/i }).dataset.maximized).toBe('true');
    expect(controlLabels()).toEqual([
      expect.stringMatching(/minimize about me window/i),
      expect.stringMatching(/restore about me window/i),
      expect.stringMatching(/close about me window/i),
    ]);

    // Double-clicking the title bar toggles maximize/restore.
    fireEvent.doubleClick(titleBar);
    expect(screen.getByRole('dialog', { name: /about me/i }).dataset.maximized).toBe('false');
    fireEvent.doubleClick(titleBar);
    expect(screen.getByRole('dialog', { name: /about me/i }).dataset.maximized).toBe('true');
  });

  it('other windows stack: opening a second window brings it to front', async () => {
    await renderAndSkipBoot();
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    const projectsWin = await screen.findByRole('dialog', { name: /projects/i });
    const aboutWin = screen.getByRole('dialog', { name: /about me/i });
    expect(Number(projectsWin.style.zIndex)).toBeGreaterThan(Number(aboutWin.style.zIndex));
    fireEvent.pointerDown(aboutWin);
    // after pointer interaction about should be frontmost (z increased)
    expect(Number(screen.getByRole('dialog', { name: /about me/i }).style.zIndex)).toBeGreaterThan(
      Number(projectsWin.style.zIndex),
    );
  });

  it('theme toggle defaults to light (v3), toggles, and persists explicit choice', async () => {
    await renderAndSkipBoot();
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: /dark mode|switch to dark|toggle.*theme|theme/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('pf-theme')).toBe('dark');
  });

  it('persisted theme wins over the light default on reload', async () => {
    localStorage.setItem('pf-theme', 'dark');
    mockMatchMedia(false, true);
    await renderAndSkipBoot();
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('one theme toggle switches glass and wallpaper together: day by default, night after toggle (v5)', async () => {
    await renderAndSkipBoot();
    const dayWall = screen.getByTestId('desktop-wallpaper');
    expect(dayWall.dataset.wallpaper).toBe('day');
    expect(dayWall.style.backgroundImage).toContain(content.identity.wallpaperDayPath);

    fireEvent.click(screen.getByRole('button', { name: /dark mode|switch to dark|toggle.*theme|theme/i }));

    const nightWall = screen.getByTestId('desktop-wallpaper');
    expect(nightWall.dataset.wallpaper).toBe('night');
    expect(nightWall.style.backgroundImage).toContain(content.identity.wallpaperNightPath);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('pf-theme')).toBe('dark');
  });

  it('a persisted dark theme restores the night wallpaper on reload (v5)', async () => {
    localStorage.setItem('pf-theme', 'dark');
    mockMatchMedia(false, true);
    await renderAndSkipBoot();
    const wall = screen.getByTestId('desktop-wallpaper');
    expect(wall.dataset.wallpaper).toBe('night');
    expect(wall.style.backgroundImage).toContain(content.identity.wallpaperNightPath);
  });

  it('wallpaper paints as a background layer and stays static under reduced motion / low power (v5)', async () => {
    // beforeEach already forces prefers-reduced-motion: true.
    await renderAndSkipBoot();
    const wall = screen.getByTestId('desktop-wallpaper');
    expect(wall.tagName).toBe('DIV');
    expect(wall.querySelector('img')).toBeNull();
    expect(wall.style.backgroundImage).not.toBe('');
    // No parallax/video/WebGL layers this round.
    expect(document.querySelector('video, canvas')).toBeNull();
  });

  it('boot splash is click-skippable and disappears', async () => {
    mockMatchMedia(false, false);
    render(<App />);
    const splash = await screen.findByTestId('boot-splash');
    fireEvent.click(splash);
    await waitFor(() => expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument());
  });
});
