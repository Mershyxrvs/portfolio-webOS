import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, act, waitFor, within } from '@testing-library/react';
import App from './App';
import { content } from './content/content';

/**
 * v4 ticket 02 — lock screen (public UI / power-phase seam).
 * Boot complete or skip lands on locked (desktop mounted behind), unlock by
 * click/Enter/Space lands on desktop with the pre-existing post-boot focus
 * spot (About window close button), and the logo-menu Lock item re-locks
 * preserving window/terminal state.
 */
const BOOT_MS = 1600;
const SHUTDOWN_MS = 1400;
const BLACK_BEAT_MS = 400;

function mockMatchMedia(opts: { reducedMotion?: boolean; mobile?: boolean } = {}) {
  const { reducedMotion = false, mobile = false } = opts;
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

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function lockEl() {
  return screen.getByTestId('lock-screen');
}

function unlockByClickLock() {
  fireEvent.click(lockEl());
}

async function getToDesktop() {
  const splash = screen.queryByTestId('boot-splash');
  if (splash) fireEvent.click(splash);
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
  await waitFor(() => expect(screen.queryByTestId('lock-screen')).not.toBeInTheDocument(), { timeout: 3000 });
}

function openLogoMenu() {
  fireEvent.click(screen.getByRole('button', { name: /mershy os menu/i }));
}

function runTerminal(input: HTMLInputElement, line: string) {
  fireEvent.change(input, { target: { value: line } });
  fireEvent.keyDown(input, { key: 'Enter' });
  if (input.value === line) fireEvent.submit(input.closest('form') as HTMLFormElement);
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  document.body.innerHTML = '';
});

describe('boot → locked phase sequence', () => {
  it('completing boot lands on the lock screen with the desktop mounted behind it', () => {
    vi.useFakeTimers();
    mockMatchMedia();
    render(<App />);
    expect(screen.getByTestId('boot-splash')).toBeInTheDocument();
    advance(BOOT_MS);
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();
    expect(lockEl()).toBeInTheDocument();
    // Desktop subtree (fresh-boot About window) is mounted behind the lock…
    const aboutWin = document.querySelector('[data-app-id="about-me"]');
    expect(aboutWin).not.toBeNull();
    // …but inert to assistive tech while locked.
    expect(aboutWin?.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(screen.queryByRole('dialog', { name: /about me/i })).not.toBeInTheDocument();
    // Focus is on the lock affordance, not the desktop landing spot yet.
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: content.copy.shell.lockUnlockLabel }),
    );
  });

  it('skipping boot by click lands on locked, not directly on the desktop', () => {
    vi.useFakeTimers();
    mockMatchMedia();
    render(<App />);
    fireEvent.click(screen.getByTestId('boot-splash'));
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();
    expect(lockEl()).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: /about me/i })).not.toBeInTheDocument();
  });

  it('the boot-skip Enter key does not leak through and unlock (phase-scoped)', () => {
    mockMatchMedia();
    render(<App />);
    fireEvent.keyDown(document, { key: 'Enter' });
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();
    // The same Enter press must not also unlock: we are locked, waiting.
    expect(lockEl()).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: /about me/i })).not.toBeInTheDocument();
  });

  it('a non-unlock key while locked does not unlock', async () => {
    mockMatchMedia({ reducedMotion: true });
    render(<App />);
    expect(lockEl()).toBeInTheDocument();
    fireEvent.keyDown(lockEl(), { key: 'a' });
    expect(lockEl()).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /about me/i })).not.toBeInTheDocument());
  });
});

describe('lock clock and date', () => {
  it('shows the real mocked time as HH:MM and the real date above it, updating per minute', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 15, 9, 5, 0));
    mockMatchMedia();
    render(<App />);
    fireEvent.click(screen.getByTestId('boot-splash'));
    expect(screen.getByTestId('lock-clock').textContent).toBe('09:05');
    // 2026-01-15 is a Thursday (independent literal).
    expect(screen.getByTestId('lock-date').textContent).toBe('Thursday, January 15');
    advance(60_000);
    expect(screen.getByTestId('lock-clock').textContent).toBe('09:06');
    expect(screen.getByTestId('lock-date').textContent).toBe('Thursday, January 15');
  });

  it('shows the identity block without an avatar or keyboard hint', () => {
    mockMatchMedia({ reducedMotion: true });
    render(<App />);
    const lock = lockEl();
    expect(within(lock).getByText(content.identity.name)).toBeInTheDocument();
    expect(within(lock).getByText(content.identity.role, { exact: false })).toBeInTheDocument();
    expect(within(lock).getByText(content.copy.shell.lockUnlockPill)).toBeInTheDocument();
    // The design has no avatar circle and no keyboard hint text.
    expect(within(lock).queryByText(content.identity.avatarInitials, { exact: true })).not.toBeInTheDocument();
    expect(lock.textContent).not.toContain('press Enter or Space');
  });
});

describe('unlock triggers and focus landing', () => {
  it('clicking anywhere on the lock layer unlocks and lands focus on the About close button', async () => {
    mockMatchMedia();
    render(<App />);
    fireEvent.click(screen.getByTestId('boot-splash'));
    // Click the date line (not the pill) — the whole layer unlocks.
    fireEvent.click(screen.getByTestId('lock-date'));
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /close about me window/i }));
    await waitFor(() => expect(screen.queryByTestId('lock-screen')).not.toBeInTheDocument(), { timeout: 3000 });
  });

  it('Enter unlocks and lands focus on the About close button', async () => {
    mockMatchMedia({ reducedMotion: true });
    render(<App />);
    const lock = lockEl();
    lock.focus();
    fireEvent.keyDown(lock, { key: 'Enter' });
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /close about me window/i }));
  });

  it('Space unlocks exactly once (no double activation of the focused pill)', async () => {
    mockMatchMedia({ reducedMotion: true });
    render(<App />);
    const lock = lockEl();
    lock.focus();
    fireEvent.keyDown(lock, { key: ' ' });
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /close about me window/i }));
    // A second Space on the now-desktop must not re-lock or error.
    fireEvent.keyDown(document, { key: ' ' });
    expect(screen.queryByTestId('lock-screen')).not.toBeInTheDocument();
  });
});

describe('Lock menu item re-locks preserving state', () => {
  it('open windows and terminal session survive a lock/unlock round-trip', async () => {
    mockMatchMedia({ reducedMotion: true });
    render(<App />);
    unlockByClickLock();

    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /terminal.*dock/i }));
    const terminal = await screen.findByRole('dialog', { name: /terminal/i });
    const input = within(terminal).getByLabelText(content.copy.terminal.inputLabel) as HTMLInputElement;
    runTerminal(input, 'echo hello-lock');
    expect(within(terminal).getAllByText(/hello-lock/).length).toBeGreaterThan(0);

    openLogoMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: content.copy.shell.menuLockItem }));
    expect(lockEl()).toBeInTheDocument();
    // Windows still mounted behind the lock.
    expect(document.querySelector('[data-app-id="projects"]')).not.toBeNull();

    unlockByClickLock();
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    const terminalAfter = await screen.findByRole('dialog', { name: /terminal/i });
    expect(within(terminalAfter).getAllByText(/hello-lock/).length).toBeGreaterThan(0);
  });

  it('Lock menu item is present in the logo menu on the desktop', async () => {
    mockMatchMedia({ reducedMotion: true });
    render(<App />);
    unlockByClickLock();
    openLogoMenu();
    expect(screen.getByRole('menuitem', { name: content.copy.shell.menuLockItem })).toBeInTheDocument();
  });
});

describe('restart and power-on land on locked', () => {
  it('restart cycle shutdown → black → boot lands on locked with fresh-boot state behind', () => {
    vi.useFakeTimers();
    mockMatchMedia();
    render(<App />);
    fireEvent.click(screen.getByTestId('boot-splash'));
    unlockByClickLock();
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    expect(screen.getByRole('dialog', { name: /projects/i })).toBeInTheDocument();

    openLogoMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: /restart/i }));
    advance(SHUTDOWN_MS);
    expect(screen.getByTestId('power-black-screen')).toBeInTheDocument();
    advance(BLACK_BEAT_MS);
    expect(screen.getByTestId('boot-splash')).toBeInTheDocument();
    advance(BOOT_MS);
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();
    expect(lockEl()).toBeInTheDocument();
    expect(document.querySelector('[data-app-id="about-me"]')).not.toBeNull();
    // v5 parity 10: the fresh home composition is About focused + Projects open.
    expect(document.querySelector('[data-app-id="projects"]')).not.toBeNull();

    unlockByClickLock();
    expect(screen.getByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: /projects/i })).toBeInTheDocument();
  });

  it('power-on from off passes through boot to locked, then unlocks to the fresh desktop', () => {
    vi.useFakeTimers();
    mockMatchMedia();
    render(<App />);
    fireEvent.click(screen.getByTestId('boot-splash'));
    unlockByClickLock();
    openLogoMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: /shut down/i }));
    advance(SHUTDOWN_MS);
    fireEvent.click(screen.getByRole('button', { name: /power on/i }));
    expect(screen.getByTestId('boot-splash')).toBeInTheDocument();
    advance(BOOT_MS);
    expect(lockEl()).toBeInTheDocument();
    unlockByClickLock();
    expect(screen.getByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /close about me window/i }));
  });
});

describe('interactions blocked while locked', () => {
  it('dock click, Cmd+K spotlight, Meta overview and hot corner are all no-ops while locked', () => {
    mockMatchMedia({ reducedMotion: true });
    render(<App />);
    expect(lockEl()).toBeInTheDocument();

    // Use an app that is not part of the home composition, so a successful
    // click would be observable as a newly opened window behind the lock.
    const dockFeeds = document.querySelector('[data-dock-app="feeds"]');
    expect(dockFeeds).not.toBeNull();
    fireEvent.click(dockFeeds as Element);
    expect(screen.queryByRole('dialog', { name: /feeds/i, hidden: true })).not.toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'k', metaKey: true });
    expect(screen.queryByLabelText(content.copy.shell.spotlightSearchLabel)).not.toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Meta' });
    expect(screen.queryByRole('dialog', { name: /activities/i, hidden: true })).not.toBeInTheDocument();

    const corner = document.querySelector('[data-testid="hot-corner"]');
    if (corner) fireEvent.mouseEnter(corner);
    expect(screen.queryByRole('dialog', { name: /activities/i, hidden: true })).not.toBeInTheDocument();

    // Still locked after the attempts; explicit unlock still works.
    expect(lockEl()).toBeInTheDocument();
    unlockByClickLock();
    expect(screen.getByRole('dialog', { name: /about me/i })).toBeInTheDocument();
  });
});

describe('reduced motion / mobile', () => {
  it('reduced motion lands on locked immediately and unlock is instant with identical focus', async () => {
    mockMatchMedia({ reducedMotion: true });
    render(<App />);
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();
    expect(lockEl()).toBeInTheDocument();
    fireEvent.click(lockEl());
    // Instant: no exit-animation lingering node.
    expect(screen.queryByTestId('lock-screen')).not.toBeInTheDocument();
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /close about me window/i }));
  });

  it('mobile renders the identical full-screen lock, About sheet preserved beneath', async () => {
    mockMatchMedia({ mobile: true });
    render(<App />);
    fireEvent.click(screen.getByTestId('boot-splash'));
    const lock = lockEl();
    expect(within(lock).getByText(content.identity.name)).toBeInTheDocument();
    fireEvent.click(lock);
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByTestId('lock-screen')).not.toBeInTheDocument(), { timeout: 3000 });
  });
});

describe('re-lock focus landing (v4 code-review)', () => {
  // Rule: first unlock after boot/power-on lands on About close (consume-once);
  // a re-lock unlock returns focus to the pre-lock focused window's close
  // button if still open, else About close if open, else the dock button of
  // the first open app (registry order), else no landing.
  it('lock from focused Terminal -> unlock focuses Terminal close, NOT About', async () => {
    mockMatchMedia({ reducedMotion: true });
    render(<App />);
    unlockByClickLock();
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /terminal.*dock/i }));
    expect(await screen.findByRole('dialog', { name: /terminal/i })).toBeInTheDocument();
    openLogoMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: content.copy.shell.menuLockItem }));
    expect(lockEl()).toBeInTheDocument();
    unlockByClickLock();
    const terminal = await screen.findByRole('dialog', { name: /terminal/i });
    await waitFor(() =>
      expect(document.activeElement).toBe(within(terminal).getByRole('button', { name: /close terminal window/i })),
    );
    expect(document.activeElement).not.toBe(screen.getByRole('button', { name: /close about me window/i }));
  });

  it('About closed before re-lock: unlock still returns to the pre-lock focused Terminal', async () => {
    mockMatchMedia({ reducedMotion: true });
    render(<App />);
    unlockByClickLock();
    const about = await screen.findByRole('dialog', { name: /about me/i });
    fireEvent.click(within(about).getByRole('button', { name: /close about me window/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /about me/i })).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /terminal.*dock/i }));
    const terminal = await screen.findByRole('dialog', { name: /terminal/i });
    openLogoMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: content.copy.shell.menuLockItem }));
    unlockByClickLock();
    expect(await screen.findByRole('dialog', { name: /terminal/i })).toBeInTheDocument();
    await waitFor(() =>
      expect(document.activeElement).toBe(within(terminal).getByRole('button', { name: /close terminal window/i })),
    );
  });

  it('no window focused/open at re-lock (About closed, nothing open): unlock lands nowhere harmful', async () => {
    mockMatchMedia({ reducedMotion: true });
    render(<App />);
    unlockByClickLock();
    const about = await screen.findByRole('dialog', { name: /about me/i });
    fireEvent.click(within(about).getByRole('button', { name: /close about me window/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /about me/i })).not.toBeInTheDocument());
    // Projects is part of the home composition too; close it so nothing is open.
    fireEvent.click(screen.getByRole('button', { name: /close projects window/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument());
    openLogoMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: content.copy.shell.menuLockItem }));
    expect(lockEl()).toBeInTheDocument();
    unlockByClickLock();
    await waitFor(() => expect(screen.queryByTestId('lock-screen')).not.toBeInTheDocument());
    // Fallback chain exhausted (no focused open window, About closed, no open
    // app for a dock button): focus is not stranded on a nonexistent close.
    expect(document.activeElement).toBe(document.body);
  });
});

describe('desktop helper seam sanity', () => {
  it('skip-boot-then-unlock helper reaches a usable desktop', async () => {
    mockMatchMedia();
    render(<App />);
    await getToDesktop();
    expect(screen.getByRole('dialog', { name: /about me/i })).toBeInTheDocument();
  });
});
