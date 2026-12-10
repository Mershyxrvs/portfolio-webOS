import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within, act } from '@testing-library/react';
import App from './App';
import { content } from './content/content';

/**
 * v2 ticket 06 — mobile adaptations (public UI seam).
 * Pre-existing (verified, locked here): ~1s mobile boot + tap-skip (02),
 * overview/hot-corner/Super absence on mobile (03), shell-state separation.
 * Gaps under test: sheet spring gating, terminal-in-sheet structure +
 * autoscroll + session crossing, mobile dock magnification/bounce gating.
 */

let width = 375;
const mqlListeners = new Set<(e: { matches: boolean }) => void>();

function setWidth(w: number) {
  width = w;
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: w });
}

function resizeTo(w: number) {
  act(() => {
    setWidth(w);
    for (const cb of [...mqlListeners]) cb({ matches: w < 768 });
    window.dispatchEvent(new Event('resize'));
  });
}

function mockViewport(initialWidth: number, opts: { reducedMotion?: boolean } = {}) {
  setWidth(initialWidth);
  mqlListeners.clear();
  const reducedMotion = opts.reducedMotion ?? false;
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
            ? width < 768
            : false,
      media: query,
      addEventListener: (_t: string, cb: (e: { matches: boolean }) => void) => mqlListeners.add(cb),
      removeEventListener: (_t: string, cb: (e: { matches: boolean }) => void) => mqlListeners.delete(cb),
    }),
  });
}

async function renderMobile(opts: { reducedMotion?: boolean } = {}) {
  mockViewport(375, opts);
  const utils = render(<App />);
  const splash = screen.queryByTestId('boot-splash');
  if (splash) fireEvent.click(splash); // tap-skip
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
  return utils;
}

async function closeAboutSheetToGrid() {
  const sheet = await screen.findByRole('dialog', { name: /about me/i });
  fireEvent.click(within(sheet).getByRole('button', { name: /close about me/i }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  return screen.getByTestId('mobile-home-grid');
}

async function openSheet(title: string) {
  await closeAboutSheetToGrid();
  fireEvent.click(within(screen.getByTestId('mobile-home-grid')).getByRole('button', { name: new RegExp(`open ${title}`, 'i') }));
  return screen.findByRole('dialog', { name: new RegExp(title, 'i') });
}

function terminalInput(): HTMLInputElement {
  return screen.getByLabelText(content.copy.terminal.inputLabel) as HTMLInputElement;
}

function run(input: HTMLInputElement, line: string) {
  fireEvent.change(input, { target: { value: line } });
  fireEvent.keyDown(input, { key: 'Enter' });
  if (input.value === line) fireEvent.submit(input.closest('form') as HTMLFormElement);
}

function dockScale(title: string): number {
  const btn = screen.getByRole('button', { name: new RegExp(`${title}.*dock`, 'i') });
  const m = (btn.style.transform || '').match(/scale\(([\d.]+)\)/);
  return m ? Number(m[1]) : 1;
}

afterEach(() => {
  cleanup();
  delete (window.navigator as unknown as { hardwareConcurrency?: number }).hardwareConcurrency;
  document.documentElement.removeAttribute('data-low-power');
});

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
});

describe('mobile boot (ticket 02 parametrization, verified)', () => {
  it('tap on the boot splash skips to the lock screen; unlock reveals the phone shell', async () => {
    mockViewport(375);
    render(<App />);
    expect(screen.getByTestId('boot-splash')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('boot-splash'));
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();
    // v4-02 supersedes boot→shell: identical full-screen lock on mobile.
    expect(screen.getByTestId('lock-screen')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('lock-screen'));
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
  });
});

describe('sheet transitions', () => {
  it('sheet is spring-animated (motion enabled) when motion is allowed', async () => {
    await renderMobile({ reducedMotion: false });
    const sheet = await screen.findByRole('dialog', { name: /about me/i });
    expect(sheet).toHaveAttribute('data-motion-disabled', 'false');
  });

  it('sheet transition is instant under reduced motion', async () => {
    await renderMobile({ reducedMotion: true });
    const sheet = await screen.findByRole('dialog', { name: /about me/i });
    expect(sheet).toHaveAttribute('data-motion-disabled', 'true');
  });

  it('sheet transition is instant under low power (identical gating)', async () => {
    Object.defineProperty(window.navigator, 'hardwareConcurrency', { configurable: true, value: 1 });
    await renderMobile({ reducedMotion: false });
    const sheet = await screen.findByRole('dialog', { name: /about me/i });
    expect(sheet).toHaveAttribute('data-motion-disabled', 'true');
  });
});

describe('terminal in a sheet', () => {
  it('input is focusable, commands run, output autoscrolls, prompt+input stay outside the scrolled output', async () => {
    await renderMobile({ reducedMotion: true });
    const sheet = await openSheet('terminal');
    const input = await within(sheet).findByLabelText(content.copy.terminal.inputLabel);
    const root = within(sheet).getByTestId('terminal');
    const scroll = within(sheet).getByTestId('terminal-scroll');

    // Prompt + input are NOT inside the scrolling output: they stay pinned
    // visible in the sheet while the soft keyboard is open.
    expect(scroll.contains(input)).toBe(false);
    expect(root.contains(input)).toBe(true);

    // Focusable/reachable: tapping the terminal focuses the input.
    fireEvent.pointerDown(root);
    expect(document.activeElement).toBe(input);

    // Fake a tall output so autoscroll is observable in jsdom.
    Object.defineProperty(scroll, 'scrollHeight', { configurable: true, value: 999 });
    run(input as HTMLInputElement, 'echo sheet-autoscroll-marker');
    expect(await within(sheet).findByText('sheet-autoscroll-marker')).toBeInTheDocument();
    expect(scroll.scrollTop).toBe(999);

    run(input as HTMLInputElement, 'echo second-marker');
    expect(await within(sheet).findByText('second-marker')).toBeInTheDocument();
    expect(scroll.scrollTop).toBe(999);
  });

  it('terminal session survives a breakpoint round-trip (sheet state + output preserved)', async () => {
    await renderMobile({ reducedMotion: true });
    await openSheet('terminal');
    run(terminalInput(), 'echo crossing-marker-06');
    expect(await screen.findByText('crossing-marker-06')).toBeInTheDocument();

    // To desktop: mobile sheet unmounts, desktop windows untouched.
    resizeTo(1280);
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByLabelText(content.copy.terminal.inputLabel)).not.toBeInTheDocument());

    // Back to mobile: the terminal sheet (and its session) is restored.
    resizeTo(375);
    expect(await screen.findByLabelText(content.copy.terminal.inputLabel)).toBeInTheDocument();
    expect(await screen.findByText('crossing-marker-06')).toBeInTheDocument();
  });
});

describe('no touch affordances on mobile', () => {
  it('no Activities button, hot corner, or Super-key overview on mobile layouts', async () => {
    await renderMobile({ reducedMotion: true });
    await closeAboutSheetToGrid();
    expect(screen.queryByRole('button', { name: /activities/i })).not.toBeInTheDocument();
    expect(screen.queryByTestId('hot-corner')).not.toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Meta' });
    expect(screen.queryByRole('dialog', { name: /activities/i })).not.toBeInTheDocument();
  });

  it('dock tiles are static on touch: no magnification on focus/move, no launch bounce, tap activation works', async () => {
    await renderMobile({ reducedMotion: false });
    await closeAboutSheetToGrid();
    const dock = screen.getByRole('navigation', { name: /dock/i });
    const btn = screen.getByRole('button', { name: /projects.*dock/i });

    fireEvent.mouseMove(dock, { clientX: 100 });
    fireEvent.focus(btn);
    expect(dockScale('Projects')).toBe(1);

    // Tap-scale feedback feel is manual-only in jsdom; activation is the
    // observable tap behavior asserted here.
    fireEvent.click(btn);
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    expect(btn.querySelector('[data-launch-bounce]')).toBeNull();
    // Tap must not leave a stuck magnified scale behind.
    expect(dockScale('Projects')).toBe(1);
  });
});

describe('breakpoint crossing with overview open', () => {
  it('overview closes when crossing to mobile and does not resurrect on return; windows preserved', async () => {
    mockViewport(1280, { reducedMotion: true });
    render(<App />);
    // v4-02: unlock the initial lock screen before exercising the overview.
    fireEvent.click(screen.getByTestId('lock-screen'));
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(content.copy.shell.activitiesButton, 'i') }));
    expect(await screen.findByRole('dialog', { name: /activities/i })).toBeInTheDocument();

    resizeTo(375);
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /activities/i })).not.toBeInTheDocument());
    expect(screen.queryByTestId('hot-corner')).not.toBeInTheDocument();

    resizeTo(1280);
    expect(screen.queryByRole('dialog', { name: /activities/i })).not.toBeInTheDocument();
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: /about me/i })).toBeInTheDocument();
  });
});
