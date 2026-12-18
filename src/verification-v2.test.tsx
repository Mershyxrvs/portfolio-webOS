import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import App from './App';
import { content } from './content/content';

/**
 * v2 ticket 07 — verification gate additions (public UI seam).
 * Consolidated keyboard-only pass over the v2 surfaces (overview
 * open/select/Esc, terminal typing/history/exit, power cycle), the
 * low-power-only gaps the gate exposed (boot/shutdown pacing, overview
 * and genie gating), and terminal screen-reader semantics. Per-step
 * smoke evidence for the rest of the v2 behaviour lives in the named
 * suites cited in the ticket report (motion, power-sequences,
 * activities-overview, TerminalWindow/terminalShell, icons, mobile-v2);
 * jsdom asserts behaviour/focus/names only — animation feel is manual.
 */
function mockMatchMedia(opts: { reducedMotion?: boolean; mobile?: boolean } = {}) {
  const { reducedMotion = true, mobile = false } = opts;
  Object.defineProperty(window, 'innerWidth', {
    configurable: true, writable: true, value: mobile ? 375 : 1280,
  });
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

async function renderDesktop(opts: { reducedMotion?: boolean; lowPower?: boolean } = {}) {
  mockMatchMedia({ reducedMotion: opts.reducedMotion ?? true });
  if (opts.lowPower) {
    Object.defineProperty(window.navigator, 'hardwareConcurrency', { configurable: true, value: 1 });
  }
  const utils = render(<App />);
  const splash = screen.queryByTestId('boot-splash');
  if (splash) fireEvent.click(splash);
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
  return utils;
}

function terminalInput(): HTMLInputElement {
  return screen.getByLabelText(content.copy.terminal.inputLabel) as HTMLInputElement;
}

function runTerminal(input: HTMLInputElement, line: string) {
  fireEvent.change(input, { target: { value: line } });
  fireEvent.keyDown(input, { key: 'Enter' });
  if (input.value === line) fireEvent.submit(input.closest('form') as HTMLFormElement);
}

function dockButton(title: string) {
  return screen.getByRole('button', { name: new RegExp(`${title}.*dock`, 'i') });
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  document.documentElement.removeAttribute('data-low-power');
  mockMatchMedia();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  delete (window.navigator as unknown as { hardwareConcurrency?: number }).hardwareConcurrency;
  document.documentElement.removeAttribute('data-low-power');
});

describe('ticket 07 keyboard-only pass: terminal typing, history, exit focus', () => {
  it('typing commands, history recall, real open/theme effects, then exit returns focus to the terminal dock button', async () => {
    await renderDesktop();
    const dock = dockButton('Terminal');
    dock.focus();
    fireEvent.click(dock);
    expect(await screen.findByRole('dialog', { name: /terminal/i })).toBeInTheDocument();

    const input = terminalInput();
    input.focus();
    expect(document.activeElement).toBe(input);
    runTerminal(input, 'echo gate-marker');
    expect(screen.getByText('gate-marker')).toBeInTheDocument();

    // History: ArrowUp recalls the last command.
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.value).toBe('echo gate-marker');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.value).toBe('');

    // Real seams from the keyboard-driven session.
    runTerminal(input, 'open projects');
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    runTerminal(input, 'theme dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    // exit closes the terminal; focus must land on its persistent dock
    // button (same target WindowFrame uses for keyboard close), not <body>.
    runTerminal(input, 'exit');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /terminal/i })).not.toBeInTheDocument());
    expect(document.activeElement).toBe(dockButton('Terminal'));
  });

  it('"close terminal" command also returns focus to the terminal dock button', async () => {
    await renderDesktop();
    fireEvent.click(dockButton('Terminal'));
    expect(await screen.findByRole('dialog', { name: /terminal/i })).toBeInTheDocument();
    const input = terminalInput();
    input.focus();
    runTerminal(input, 'close terminal');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /terminal/i })).not.toBeInTheDocument());
    expect(document.activeElement).toBe(dockButton('Terminal'));
  });
});

describe('ticket 07 keyboard-only pass: overview open/select/Esc focus', () => {
  it('Activities button opens with first preview focused; Esc returns focus to the opener', async () => {
    await renderDesktop();
    const opener = screen.getByRole('button', { name: new RegExp(content.copy.shell.activitiesButton, 'i') });
    expect(opener).toHaveAttribute('aria-expanded', 'false');
    opener.focus();
    fireEvent.click(opener);
    const ov = await screen.findByRole('dialog', { name: /activities/i });
    expect(opener).toHaveAttribute('aria-expanded', 'true');
    const preview = within(ov).getByRole('button', { name: /show about me window/i });
    // Preview carries the app's squircle tile artwork (v2-05 consistency).
    expect(preview.querySelector('svg')).not.toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(preview));

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /activities/i })).not.toBeInTheDocument());
    expect(document.activeElement).toBe(opener);
    expect(opener).toHaveAttribute('aria-expanded', 'false');
  });

  it('Enter on a preview selects it, closes the overview, and focus lands inside the selected window', async () => {
    await renderDesktop();
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();

    const opener = screen.getByRole('button', { name: new RegExp(content.copy.shell.activitiesButton, 'i') });
    opener.focus();
    fireEvent.click(opener);
    const ov = await screen.findByRole('dialog', { name: /activities/i });
    const preview = within(ov).getByRole('button', { name: /show projects window/i });
    preview.focus();
    fireEvent.click(preview); // Enter/Space activation on a native button

    await waitFor(() => expect(screen.queryByRole('dialog', { name: /activities/i })).not.toBeInTheDocument());
    // Selected window is frontmost (WM focus) …
    const projects = screen.getByRole('dialog', { name: /projects/i });
    expect(Number(projects.style.zIndex)).toBeGreaterThan(
      Number(screen.getByRole('dialog', { name: /about me/i }).style.zIndex),
    );
    // … and DOM focus lands inside the selected window (its close button),
    // never on <body> and not back on the Activities opener.
    await waitFor(() => expect(document.activeElement).toBe(within(projects).getByRole('button', { name: /close projects window/i })));
  });
});

describe('ticket 07 keyboard-only pass: shutdown/power-on focus', () => {
  it('the power button receives focus on the off screen and keyboard activation lands on the fresh desktop', async () => {
    await renderDesktop();
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /mershy os menu/i }));
    const shutdownItem = screen.getByRole('menuitem', { name: /shut down/i });
    shutdownItem.focus();
    fireEvent.click(shutdownItem);

    const power = await screen.findByRole('button', { name: content.copy.shell.powerOnLabel });
    await waitFor(() => expect(document.activeElement).toBe(power));

    fireEvent.click(power); // keyboard activation
    // v4-02: under reduced motion power-on lands instantly on locked.
    expect(screen.getByTestId('lock-screen')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('lock-screen'));
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument();
    // Fresh-boot chrome is keyboard-reachable again (logo button focusable).
    const logo = screen.getByRole('button', { name: /mershy os menu/i });
    logo.focus();
    expect(document.activeElement).toBe(logo);
  });
});

describe('ticket 07 low-power gaps: power pacing, overview, genie, bounce', () => {
  it('low power (motion allowed) skips boot and shutdown pacing to their end states', async () => {
    await renderDesktop({ reducedMotion: false, lowPower: true });
    // No boot log on a low-powered device even without reduced-motion.
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: /about me/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /mershy os menu/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /shut down/i }));
    expect(screen.queryByTestId('shutdown-log')).not.toBeInTheDocument();
    const power = await screen.findByRole('button', { name: content.copy.shell.powerOnLabel });
    expect(power).toBeInTheDocument();

    fireEvent.click(power);
    expect(screen.queryByTestId('boot-splash')).not.toBeInTheDocument();
    // v4-02: low-power end state for power-on is locked, not desktop.
    expect(screen.getByTestId('lock-screen')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('lock-screen'));
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
  });

  it('overview transitions are instant under low power', async () => {
    await renderDesktop({ reducedMotion: false, lowPower: true });
    fireEvent.click(screen.getByRole('button', { name: new RegExp(content.copy.shell.activitiesButton, 'i') }));
    expect(await screen.findByTestId('activities-backdrop')).toHaveAttribute('data-motion-disabled', 'true');
  });

  it('open-origin overshoot is off under low power (no initial icon-origin transform)', async () => {
    await renderDesktop({ reducedMotion: false, lowPower: true });
    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    const win = screen.getByRole('dialog', { name: /projects/i });
    const m = (win.style.transform || '').match(/scale\(([\d.]+)\)/);
    expect(m === null || Number(m[1]) >= 0.99, win.style.transform).toBe(true);
  });

  it('genie travel and launch bounce are off under low power (end state identical)', async () => {
    await renderDesktop({ reducedMotion: false, lowPower: true });
    fireEvent.click(dockButton('Projects'));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    expect(dockButton('Projects').querySelector('[data-launch-bounce]')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /minimize projects window/i }));
    // No travel transform segment: any still-mounted node is at identity.
    const stillMounted = screen.queryByRole('dialog', { name: /projects/i });
    if (stillMounted) {
      expect(stillMounted.style.transform).not.toMatch(/scale\(0\.[0-4]/);
    }
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument());
  });
});

describe('ticket 07 terminal screen-reader semantics', () => {
  it('input is labelled and the output region is a named polite live log', async () => {
    await renderDesktop();
    fireEvent.click(dockButton('Terminal'));
    const dialog = await screen.findByRole('dialog', { name: /terminal/i });

    const input = within(dialog).getByLabelText(content.copy.terminal.inputLabel);
    expect(input).toBeInTheDocument();

    const output = within(dialog).getByTestId('terminal-output');
    expect(output).toHaveAttribute('role', 'log');
    expect(output).toHaveAttribute('aria-live', 'polite');
    expect(output).toHaveAttribute('aria-atomic', 'false');
    expect(output).toHaveAttribute('aria-label', content.copy.terminal.outputLabel);

    runTerminal(input as HTMLInputElement, 'echo sr-marker');
    expect(within(output).getByText('sr-marker')).toBeInTheDocument();
  });
});
