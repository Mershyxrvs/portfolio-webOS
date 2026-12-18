import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, act, waitFor, within } from '@testing-library/react';
import App from './App';
import { content } from './content/content';
import { resetProjectDetailViewStateForTests } from './apps/ProjectsWindow';

/**
 * v5 ticket 04 — redesigned lock screen (public UI / power-phase seam).
 *
 * The lock is the recruiter-ready first impression: large live clock/date,
 * Mershy identity, availability + location, the motto, Unlock, and a
 * Skip-to-projects fast path. Behavior only: the glass styling, tap-target
 * sizes and exact typography are visual/manual concerns.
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

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

const lockEl = () => screen.getByTestId('lock-screen');
const unlockButton = () => within(lockEl()).getByRole('button', { name: content.copy.shell.lockUnlockLabel });
const skipButton = () => within(lockEl()).getByRole('button', { name: content.copy.shell.lockSkipToProjects });
const availability = () =>
  content.copy.shell.lockAvailabilityPattern.replace('{location}', content.identity.location);

function openLogoMenu() {
  fireEvent.click(screen.getByRole('button', { name: /mershy os menu/i }));
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  resetProjectDetailViewStateForTests();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('lock surface content (v5-04)', () => {
  it('shows the live clock/date, identity, availability with location, motto, Unlock and Skip', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 15, 9, 5, 0));
    mockMatchMedia();
    render(<App />);
    const lock = lockEl();
    expect(within(lock).getByTestId('lock-clock').textContent).toBe('09:05');
    // 2026-01-15 is a Thursday (independent literal).
    expect(within(lock).getByTestId('lock-date').textContent).toBe('Thursday, January 15');
    expect(within(lock).getByText(content.identity.name)).toBeInTheDocument();
    expect(within(lock).getByText(content.identity.role)).toBeInTheDocument();
    expect(within(lock).getByText(availability())).toBeInTheDocument();
    expect(within(lock).getByText(content.copy.shell.lockMotto)).toBeInTheDocument();
    expect(unlockButton()).toBeInTheDocument();
    expect(skipButton()).toBeInTheDocument();
  });

  it('the clock ticks to the next minute while locked', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 15, 9, 5, 0));
    mockMatchMedia();
    render(<App />);
    expect(screen.getByTestId('lock-clock').textContent).toBe('09:05');
    advance(60_000);
    expect(screen.getByTestId('lock-clock').textContent).toBe('09:06');
  });
});

describe('lock actions (v5-04)', () => {
  it('Unlock enters the desktop with focus on the About close button', async () => {
    mockMatchMedia();
    render(<App />);
    fireEvent.click(unlockButton());
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /close about me window/i }));
    await waitFor(() => expect(screen.queryByTestId('lock-screen')).not.toBeInTheDocument());
  });

  it('Skip to projects opens Projects with demoexam as the first project', async () => {
    mockMatchMedia();
    render(<App />);
    fireEvent.click(skipButton());
    const projects = await screen.findByRole('dialog', { name: /projects/i });
    await waitFor(() => expect(screen.queryByTestId('lock-screen')).not.toBeInTheDocument());
    const cards = projects.querySelectorAll('[data-project-card-id]');
    expect(cards.length).toBeGreaterThan(0);
    expect(cards[0].getAttribute('data-project-card-id')).toBe('demoexam');
  });

  it('Skip from a re-lock returns to the Projects list with demoexam first, not the remembered detail', async () => {
    mockMatchMedia();
    render(<App />);
    fireEvent.click(unlockButton());
    await screen.findByRole('dialog', { name: /about me/i });
    fireEvent.click(screen.getByRole('button', { name: /projects.*dock/i }));
    const projects = await screen.findByRole('dialog', { name: /projects/i });
    const otherCard = projects.querySelector('[data-project-card-id="serverless-url-shortener"]') as HTMLElement;
    expect(otherCard).not.toBeNull();
    fireEvent.click(
      within(otherCard).getByRole('button', {
        name: content.copy.projects.viewProjectLabel.replace('{title}', 'Serverless URL Shortener'),
      }),
    );
    expect(await within(projects).findByRole('heading', { name: 'Serverless URL Shortener' })).toBeInTheDocument();

    openLogoMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: content.copy.shell.menuLockItem }));
    fireEvent.click(skipButton());

    await waitFor(() => {
      const cards = document.querySelectorAll('[data-project-card-id]');
      expect(cards.length).toBeGreaterThan(0);
      expect(cards[0].getAttribute('data-project-card-id')).toBe('demoexam');
    });
    expect(
      screen.queryByRole('region', {
        name: content.copy.projects.detailLabel.replace('{title}', 'Serverless URL Shortener'),
      }),
    ).not.toBeInTheDocument();
  });

  it('mobile Skip to projects opens the Projects sheet with demoexam first', async () => {
    mockMatchMedia({ mobile: true });
    render(<App />);
    fireEvent.click(skipButton());
    const sheet = await screen.findByRole('dialog', { name: /projects/i });
    const cards = sheet.querySelectorAll('[data-project-card-id]');
    expect(cards[0].getAttribute('data-project-card-id')).toBe('demoexam');
  });
});

describe('lock keyboard operation (v5-04)', () => {
  it('focuses Unlock on mount; Enter on it enters the desktop', async () => {
    mockMatchMedia();
    render(<App />);
    const unlock = unlockButton();
    expect(document.activeElement).toBe(unlock);
    fireEvent.keyDown(unlock, { key: 'Enter' });
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
  });

  it('Enter/Space on Skip skips to Projects instead of merely unlocking', async () => {
    mockMatchMedia();
    render(<App />);
    const skip = skipButton();
    skip.focus();
    fireEvent.keyDown(skip, { key: 'Enter' });
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    expect(screen.queryByTestId('lock-screen')).not.toBeInTheDocument();
  });

  it('Space on Skip also skips, and Escape returns focus to Unlock', async () => {
    mockMatchMedia();
    render(<App />);
    const skip = skipButton();
    skip.focus();
    fireEvent.keyDown(skip, { key: 'Escape' });
    expect(document.activeElement).toBe(unlockButton());
    fireEvent.keyDown(skip, { key: ' ' });
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
  });

  it('Space on Unlock unlocks exactly once (root activation is not doubled by the button)', async () => {
    mockMatchMedia();
    render(<App />);
    const unlock = unlockButton();
    unlock.focus();
    fireEvent.keyDown(unlock, { key: ' ' });
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
  });

  it('clicking anywhere on the lock layer still unlocks, and a non-unlock key does not', async () => {
    mockMatchMedia();
    render(<App />);
    fireEvent.keyDown(lockEl(), { key: 'a' });
    expect(lockEl()).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('lock-date'));
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
  });
});
