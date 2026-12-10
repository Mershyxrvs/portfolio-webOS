import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import App from '../App';
import { content } from '../content/content';
import { resetProjectDetailViewStateForTests } from './ProjectsWindow';

/**
 * v3 ticket 04 — project detail inside the window manager (public UI seam):
 * minimize/restore and maximize preserve the open document; the mobile
 * sheet renders the detail with its sticky footer actions reachable.
 */

function mockMatchMedia(opts: { mobile?: boolean } = {}) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: opts.mobile ? 375 : 1280 });
  Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: 800 });
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-color-scheme: dark')
        ? false
        : query.includes('prefers-reduced-motion')
          ? true
          : query.includes('max-width')
            ? !!opts.mobile
            : false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

async function renderDesktop() {
  mockMatchMedia();
  render(<App />);
  const splash = screen.queryByTestId('boot-splash');
  if (splash) fireEvent.click(splash);
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
  return screen.findByRole('dialog', { name: /about me/i });
}

async function renderMobile() {
  mockMatchMedia({ mobile: true });
  render(<App />);
  const splash = screen.queryByTestId('boot-splash');
  if (splash) fireEvent.click(splash);
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
  return screen.findByRole('dialog', { name: /about me/i });
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  resetProjectDetailViewStateForTests();
});
afterEach(() => cleanup());

describe('project detail in the desktop shell', () => {
  it('minimize/restore and maximize preserve the open detail document; Back returns to the list', async () => {
    await renderDesktop();
    const project = content.projects[1]; // v4-01: detail fields, no URLs shipped

    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    const dialog = await screen.findByRole('dialog', { name: /projects/i });
    fireEvent.click(within(dialog).getByRole('button', { name: new RegExp(`view project: ${project.title}`, 'i') }));
    expect(within(dialog).getByRole('heading', { name: content.copy.projects.overviewHeading })).toBeInTheDocument();
    expect(within(dialog).getByText(project.overview!)).toBeInTheDocument();

    // Maximize from the detail view keeps the document.
    fireEvent.click(screen.getByRole('button', { name: /maximize projects window/i }));
    expect(screen.getByRole('dialog', { name: /projects/i }).dataset.maximized).toBe('true');
    expect(within(screen.getByRole('dialog', { name: /projects/i })).getByText(project.overview!)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /restore projects window/i }));
    expect(screen.getByRole('dialog', { name: /projects/i }).dataset.maximized).toBe('false');

    // Minimize (window unmounts in this shell) then restore from the dock:
    // the detail document is still open.
    fireEvent.click(screen.getByRole('button', { name: /minimize projects window/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /projects.*dock|dock.*projects/i }));
    const restored = await screen.findByRole('dialog', { name: /projects/i });
    expect(within(restored).getByText(project.overview!)).toBeInTheDocument();
    expect(within(restored).getByRole('button', { name: /back to projects/i })).toBeInTheDocument();

    // Back returns to the card list.
    fireEvent.click(within(restored).getByRole('button', { name: /back to projects/i }));
    expect(within(restored).getAllByRole('article')).toHaveLength(content.projects.length);
  });
});

describe('project detail in the mobile sheet', () => {
  it('opens the detail document inside the sheet with footer actions reachable', async () => {
    const aboutSheet = await renderMobile();
    // Close the auto-opened About sheet back to the home grid.
    fireEvent.click(within(aboutSheet).getByRole('button', { name: /close about me/i }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    fireEvent.click(within(screen.getByTestId('mobile-home-grid')).getByRole('button', { name: /open projects/i }));
    const sheet = await screen.findByRole('dialog', { name: /projects/i });

    const project = content.projects[1];
    fireEvent.click(within(sheet).getByRole('button', { name: new RegExp(`view project: ${project.title}`, 'i') }));

    // Detail document + sticky footer actions are inside the sheet.
    expect(within(sheet).getByText(project.overview!)).toBeInTheDocument();
    expect(within(sheet).getByRole('heading', { name: content.copy.projects.architectureHeading })).toBeInTheDocument();
    // v4-01 supersedes the both-links assertion: no shipped project has URLs,
    // so both footer actions render as unavailable-popover buttons.
    expect(project.githubUrl).toBeUndefined();
    expect(project.liveUrl).toBeUndefined();
    const liveBtn = within(sheet).getByRole('button', { name: new RegExp(`view live.*${project.title}`, 'i') });
    fireEvent.click(liveBtn);
    expect(await screen.findByText(content.copy.confirmPopover.unavailableTitle)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: content.copy.confirmPopover.unavailableDismiss }));
    expect(within(sheet).getByRole('button', { name: new RegExp(`github.*${project.title}`, 'i') })).toBeInTheDocument();

    // Back to the list inside the sheet.
    fireEvent.click(within(sheet).getByRole('button', { name: /back to projects/i }));
    expect(within(sheet).getAllByRole('article').length).toBeGreaterThan(0);
  });
});
