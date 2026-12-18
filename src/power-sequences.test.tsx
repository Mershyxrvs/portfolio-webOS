import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, act, waitFor } from '@testing-library/react';
import App from './App';
import { content } from './content/content';
import { fillTemplate } from './os/copyTemplate';

/**
 * v2 ticket 02 — boot / shutdown / restart log sequences (public UI seam).
 * Timing literals are the spec budgets, independent of the implementation:
 * desktop boot ≤1.8s (impl budget 1600ms), mobile boot ~1s (1000ms),
 * shutdown ~1.4s (1400ms), black beat between shutdown-log and boot-log (400ms).
 */
const BOOT_MS = 1600;
const MOBILE_BOOT_MS = 1000;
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

function renderFakeTimers(opts?: { reducedMotion?: boolean; mobile?: boolean }) {
  vi.useFakeTimers();
  mockMatchMedia(opts);
  return render(<App />);
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function substitute(template: string): string {
  return fillTemplate(template, { name: content.identity.name, version: content.version });
}

function bootLineTexts(slot: HTMLElement): string[] {
  return Array.from(slot.querySelectorAll('[data-testid="boot-log-line"]')).map((el) => el.textContent ?? '');
}

function shutdownLineTexts(slot: HTMLElement): string[] {
  return Array.from(slot.querySelectorAll('[data-testid="shutdown-log-line"]')).map((el) => el.textContent ?? '');
}

const expectedBootLines = content.copy.shell.bootLines.map(substitute);
const expectedShutdownLines = content.copy.shell.shutdownLines.map(substitute);

function skipBootByClick() {
  fireEvent.click(screen.getByTestId('boot-splash'));
}

// v4-02 supersedes boot→desktop: boot completion/skip now lands on `locked`.
function unlockLock() {
  fireEvent.click(screen.getByTestId('lock-screen'));
}

function openLogoMenu() {
  fireEvent.click(screen.getByRole('button', { name: /mershy os menu/i }));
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

describe('boot log sequence', () => {
  it('shows ordered mono [ OK ] lines from the content module before the desktop mounts', () => {
    renderFakeTimers();
    const splash = screen.getByTestId('boot-splash');
    expect(splash).toBeInTheDocument();
    // Desktop (incl. the auto-opened About Me window) is not mounted yet.
    expect(screen.queryByRole('dialog', { name: /about me/i })).not.toBeInTheDocument();

    // Lines revealed progressively are always a prefix of the content lines, in order.
    advance(700);
    const shown = bootLineTexts(splash);
    expect(shown.length).toBeGreaterThanOrEqual(1);
    expect(shown.length).toBeLessThan(expectedBootLines.length);
    expect(shown).toEqual(expectedBootLines.slice(0, shown.length));
    for (const line of shown) expect(line.startsWith('[ OK ]')).toBe(true);
  });

  it('completes within the 1.6s desktop budget (≤1.8s spec) and lands on locked with the fresh desktop behind', () => {
    renderFakeTimers();
    expect(screen.getByTestId('boot-splash')).toBeInTheDocument();
    advance(BOOT_MS - 1);
    expect(screen.queryByTestId('boot-splash')).toBeInTheDocument();
    advance(1);
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();
    // v4-02: boot→locked (supersedes the old boot→desktop assertion).
    expect(screen.getByTestId('lock-screen')).toBeInTheDocument();
    expect(document.querySelector('[data-app-id="about-me"]')).not.toBeNull();
    expect(screen.queryByRole('dialog', { name: /about me/i })).not.toBeInTheDocument();
    unlockLock();
    expect(screen.getByRole('dialog', { name: /about me/i })).toBeInTheDocument();
  });

  it('uses the faster ~1s mobile boot budget below the breakpoint', () => {
    renderFakeTimers({ mobile: true });
    expect(screen.getByTestId('boot-splash')).toBeInTheDocument();
    advance(MOBILE_BOOT_MS - 1);
    expect(screen.queryByTestId('boot-splash')).toBeInTheDocument();
    advance(1);
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();
    // Mobile boot also lands on locked (identical full-screen lock).
    expect(screen.getByTestId('lock-screen')).toBeInTheDocument();
  });

  it('click skips boot to locked; unlock lands focus on the About window close button', () => {
    renderFakeTimers();
    skipBootByClick();
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();
    expect(screen.getByTestId('lock-screen')).toBeInTheDocument();
    unlockLock();
    expect(screen.getByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /close about me window/i }));
  });

  it('completing the boot log lands on locked; unlock lands focus on the About close button', () => {
    renderFakeTimers();
    advance(BOOT_MS);
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();
    expect(screen.getByTestId('lock-screen')).toBeInTheDocument();
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: content.copy.shell.lockUnlockLabel }),
    );
    unlockLock();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /close about me window/i }));
  });

  it('any key skips boot to locked (not straight to the desktop)', () => {
    renderFakeTimers();
    fireEvent.keyDown(document, { key: 'a' });
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();
    expect(screen.getByTestId('lock-screen')).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: /about me/i })).not.toBeInTheDocument();
  });

  it('key-skip does not swallow typing in form fields (listener is scoped)', () => {
    renderFakeTimers();
    const input = document.createElement('input');
    document.body.appendChild(input);
    fireEvent.keyDown(input, { key: 'a' });
    expect(screen.getByTestId('boot-splash')).toBeInTheDocument();
    input.remove();
    fireEvent.keyDown(document, { key: 'a' });
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();
    expect(screen.getByTestId('lock-screen')).toBeInTheDocument();
  });
});

describe('shutdown and power-on', () => {
  it('plays ordered stopping lines (~1.4s), then a black screen with a pulsing power button named from copy', () => {
    renderFakeTimers();
    skipBootByClick();
    unlockLock();
    openLogoMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: /shut down/i }));

    const log = screen.getByTestId('shutdown-log');
    expect(log).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /power on/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: /about me/i })).not.toBeInTheDocument();

    advance(700);
    const shown = shutdownLineTexts(log);
    expect(shown.length).toBeGreaterThanOrEqual(1);
    expect(shown.length).toBeLessThan(expectedShutdownLines.length);
    expect(shown).toEqual(expectedShutdownLines.slice(0, shown.length));

    advance(SHUTDOWN_MS - 700 - 1);
    expect(screen.queryByTestId('shutdown-log')).toBeInTheDocument();
    advance(1);

    expect(screen.queryByTestId('shutdown-log')).not.toBeInTheDocument();
    const power = screen.getByRole('button', { name: content.copy.shell.powerOnLabel });
    expect(power).toBeInTheDocument();
    // Power glyph artwork is present (pulse animation feel is manual-only).
    expect(power.querySelector('[data-testid="power-button-glyph"] svg')).not.toBeNull();
    expect(power.textContent).toContain(content.copy.shell.powerOnHint);
  });

  it('power-on replays the boot log, lands on locked, and unlocks to the fresh-boot home composition', () => {
    renderFakeTimers();
    skipBootByClick();
    unlockLock();
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    expect(screen.getByRole('dialog', { name: /projects/i })).toBeInTheDocument();

    openLogoMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: /shut down/i }));
    advance(SHUTDOWN_MS);
    fireEvent.click(screen.getByRole('button', { name: /power on/i }));

    expect(screen.getByTestId('boot-splash')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /power on/i })).not.toBeInTheDocument();
    advance(BOOT_MS);
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();
    // v4-02: power-on passes boot→locked; fresh desktop waits behind it.
    expect(screen.getByTestId('lock-screen')).toBeInTheDocument();
    expect(document.querySelector('[data-app-id="about-me"]')).not.toBeNull();
    expect(document.querySelector('[data-app-id="projects"]')).not.toBeNull();
    unlockLock();
    expect(screen.getByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    // Shutdown -> power-on -> unlock lands keyboard focus deterministically on the
    // fresh desktop's About window close button.
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /close about me window/i }));
  });
});

describe('restart power cycle', () => {
  it('runs shutdown log → black beat → single boot log → locked → fresh desktop', () => {
    renderFakeTimers();
    skipBootByClick();
    unlockLock();
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    expect(screen.getByRole('dialog', { name: /projects/i })).toBeInTheDocument();

    openLogoMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: /restart/i }));

    // Shutdown leg: no boot splash yet (no duplication).
    expect(screen.getByTestId('shutdown-log')).toBeInTheDocument();
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();

    advance(SHUTDOWN_MS);
    expect(screen.queryByTestId('shutdown-log')).not.toBeInTheDocument();
    expect(screen.queryByTestId('power-black-screen')).toBeInTheDocument();
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();

    advance(BLACK_BEAT_MS - 1);
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();
    advance(1);
    expect(screen.queryByTestId('power-black-screen')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('boot-splash')).toHaveLength(1);

    advance(BOOT_MS);
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();
    // v4-02: restart passes boot→locked with fresh state behind the lock.
    expect(screen.getByTestId('lock-screen')).toBeInTheDocument();
    expect(document.querySelector('[data-app-id="about-me"]')).not.toBeNull();
    expect(document.querySelector('[data-app-id="projects"]')).not.toBeNull();
    unlockLock();
    expect(screen.getByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: /projects/i })).toBeInTheDocument();
  });
});

describe('reduced motion', () => {
  it('boot is skipped instantly: no log, locked present immediately with desktop behind (v4-02)', () => {
    renderFakeTimers({ reducedMotion: true });
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();
    expect(screen.queryByText(expectedBootLines[0])).not.toBeInTheDocument();
    expect(screen.getByTestId('lock-screen')).toBeInTheDocument();
    expect(document.querySelector('[data-app-id="about-me"]')).not.toBeNull();
    unlockLock();
    expect(screen.getByRole('dialog', { name: /about me/i })).toBeInTheDocument();
  });

  it('shutdown and power-on are instant end states under reduced motion (power-on lands on locked)', () => {
    renderFakeTimers({ reducedMotion: true });
    unlockLock();
    openLogoMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: /shut down/i }));
    expect(screen.queryByTestId('shutdown-log')).not.toBeInTheDocument();
    const power = screen.getByRole('button', { name: content.copy.shell.powerOnLabel });
    expect(power).toBeInTheDocument();

    fireEvent.click(power);
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();
    // Instant locked (v4-02 keeps the lock stop; only animation is removed).
    expect(screen.getByTestId('lock-screen')).toBeInTheDocument();
    unlockLock();
    expect(screen.getByRole('dialog', { name: /about me/i })).toBeInTheDocument();
  });

  it('restart under reduced motion goes straight to a fresh locked screen (unlock → fresh desktop)', async () => {
    // Real timers here: the closing window's framer exit settles on real
    // animation frames (fake timers freeze rAF); the power sequence itself
    // introduces no timers/logs under reduced motion either way.
    mockMatchMedia({ reducedMotion: true });
    render(<App />);
    unlockLock();
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    openLogoMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: /restart/i }));
    expect(screen.queryByTestId('shutdown-log')).not.toBeInTheDocument();
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();
    expect(screen.queryByTestId('power-black-screen')).not.toBeInTheDocument();
    expect(screen.getByTestId('lock-screen')).toBeInTheDocument();
    unlockLock();
    expect(screen.getByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    // Fresh-boot state, asserted via the dock running dot (immediate state
    // reflection); the closing window's framer exit node can linger in jsdom
    // after fake-timer tests in this file — os-extras covers dialog removal
    // under real timers. The home composition reopens Projects.
    await waitFor(() => expect(screen.getByTestId('dock-dot-projects')).toBeInTheDocument());
  });
});
