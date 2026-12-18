import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import App from './App';
import { content } from './content/content';
import { DOCK_CLEARANCE } from './os/windowManager';

/**
 * v5 ticket 03 — Liquid Glass shell chrome.
 *
 * Behavior only, through the public UI: menu-bar branding and typographic
 * app shortcuts, the retained menu controls, desktop/dock GitHub+LinkedIn
 * confirmation, and the dock-clearance layout guarantees. Glass clarity,
 * contrast and the shared radius/shadow scale are visual/manual concerns.
 */

function mockMatchMedia(opts: { reducedMotion?: boolean; mobile?: boolean } = {}) {
  const { reducedMotion = true, mobile = false } = opts;
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: mobile ? 375 : 1280 });
  Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: 800 });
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

async function renderDesktop(opts: { reducedMotion?: boolean } = {}) {
  mockMatchMedia({ reducedMotion: opts.reducedMotion ?? true });
  render(<App />);
  const splash = screen.queryByTestId('boot-splash');
  if (splash) fireEvent.click(splash);
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
  return screen.getByRole('banner');
}

const github = () => content.identity.socials.find((s) => s.id === 'github')!;
const linkedin = () => content.identity.socials.find((s) => s.id === 'linkedin')!;

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  mockMatchMedia();
});
afterEach(() => cleanup());

describe('menu bar: branding and typographic app shortcuts (v5-03)', () => {
  it('shows the Mershy OS brand and About/Projects/Feeds/Experience/Contact shortcuts that open their apps', async () => {
    const banner = await renderDesktop();
    expect(within(banner).getByText(content.copy.shell.osBrand)).toBeInTheDocument();
    const nav = within(banner).getByRole('navigation', { name: content.copy.shell.menuNavLabel });
    const targets: Array<[string, RegExp]> = [
      ['About', /about me/i],
      ['Projects', /projects/i],
      ['Feeds', /feeds/i],
      ['Experience', /experience/i],
      ['Contact', /contact/i],
    ];
    for (const [label, dialogName] of targets) {
      fireEvent.click(within(nav).getByRole('button', { name: label }));
      expect(await screen.findByRole('dialog', { name: dialogName })).toBeInTheDocument();
    }
  });

  it('keeps the logo menu, island clock, theme toggle, Spotlight and Activities controls working', async () => {
    const banner = await renderDesktop();
    // Logo menu opens and closes back to the logo button.
    const logo = within(banner).getByRole('button', { name: content.copy.shell.osMenuLabel });
    fireEvent.click(logo);
    expect(screen.getByRole('menuitem', { name: content.copy.shell.menuAboutItem })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    expect(document.activeElement).toBe(logo);

    // Island clock pill.
    expect(within(banner).getByTestId('menu-clock').textContent?.trim().length).toBeGreaterThan(0);

    // Theme toggle still flips and persists.
    fireEvent.click(within(banner).getByRole('button', { name: content.copy.shell.toggleThemeLabel }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('pf-theme')).toBe('dark');

    // Spotlight opens from the menu bar.
    fireEvent.click(within(banner).getByRole('button', { name: content.copy.shell.spotlightOpenLabel }));
    const spotlight = await screen.findByRole('dialog', { name: content.copy.shell.spotlightSearchLabel });
    expect(within(spotlight).getByRole('combobox')).toBeInTheDocument();
    fireEvent.keyDown(within(spotlight).getByRole('combobox'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: content.copy.shell.spotlightSearchLabel })).not.toBeInTheDocument());

    // Activities overview opens from the menu bar.
    fireEvent.click(within(banner).getByRole('button', { name: content.copy.shell.activitiesButton }));
    expect(await screen.findByRole('dialog', { name: /activities/i })).toBeInTheDocument();
  });
});

describe('GitHub / LinkedIn confirmation on desktop and dock (v5-03)', () => {
  it('desktop icons open a confirmation: Cancel stays put, Open link visits the real profile', async () => {
    await renderDesktop();
    for (const social of [github(), linkedin()]) {
      const trigger = screen.getByRole('button', {
        name: content.copy.confirmPopover.desktopSocialAriaLabel.replace('{label}', social.label),
      });
      fireEvent.click(trigger);
      expect(await screen.findByText(content.copy.confirmPopover.titleVisit.replace('{label}', social.label))).toBeInTheDocument();
      const cancel = screen.getByRole('button', { name: content.copy.confirmPopover.cancel });
      expect(document.activeElement).toBe(cancel);
      fireEvent.click(cancel);
      await waitFor(() =>
        expect(screen.queryByText(content.copy.confirmPopover.titleVisit.replace('{label}', social.label))).not.toBeInTheDocument(),
      );
      expect(document.activeElement).toBe(trigger);

      fireEvent.click(trigger);
      const open = await screen.findByRole('link', { name: content.copy.confirmPopover.visit });
      expect(open).toHaveAttribute('href', social.url);
      expect(open).toHaveAttribute('target', '_blank');
      fireEvent.click(open);
      await waitFor(() => expect(screen.queryByRole('dialog', { name: /open/i })).not.toBeInTheDocument());
    }
  });

  it('dock icons use the same confirmation and the same real URLs', async () => {
    await renderDesktop();
    for (const social of [github(), linkedin()]) {
      fireEvent.click(screen.getByRole('button', { name: `${social.label} (dock)` }));
      const open = await screen.findByRole('link', { name: content.copy.confirmPopover.visit });
      expect(open).toHaveAttribute('href', social.url);
      fireEvent.keyDown(document, { key: 'Escape' });
      await waitFor(() => expect(screen.queryByRole('link', { name: content.copy.confirmPopover.visit })).not.toBeInTheDocument());
    }
  });
});

describe('dock clearance (v5-03)', () => {
  it('a maximized window fills only the work area above the dock', async () => {
    await renderDesktop();
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    fireEvent.click(screen.getByRole('button', { name: /maximize projects window/i }));
    const win = screen.getByRole('dialog', { name: /projects/i });
    expect(win.dataset.maximized).toBe('true');
    expect(win.style.height).toBe(`calc(100% - ${36 + DOCK_CLEARANCE}px)`);
  });

  it('the Contact window sits entirely above the dock (the Send button can never be covered)', async () => {
    await renderDesktop();
    fireEvent.click(screen.getByRole('button', { name: /open contact/i }));
    const win = await screen.findByRole('dialog', { name: /contact/i });
    const top = parseFloat(win.style.top);
    const height = parseFloat(win.style.height);
    expect(Number.isFinite(top) && Number.isFinite(height)).toBe(true);
    expect(top + height).toBeLessThanOrEqual(window.innerHeight - DOCK_CLEARANCE);
    expect(within(win).getByRole('button', { name: content.copy.contact.sendButton })).toBeInTheDocument();
  });
});
