import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within, act } from '@testing-library/react';
import { useState } from 'react';
import App from '../App';
import { APPS } from './registry';
import { content } from '../content/content';
import { TerminalProvider } from './terminalContext';
import { TerminalWindow } from './TerminalWindow';
import type { Theme } from '../os/theme';

function mockMatchMedia(prefersDark = false, reducedMotion = true) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true, writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-color-scheme: dark') ? prefersDark
        : query.includes('prefers-reduced-motion') ? reducedMotion : false,
      media: query, addEventListener: () => {}, removeEventListener: () => {},
    }),
  });
}

function unlockLockIfPresent() {
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
}

async function renderDesktopApp() {
  const utils = render(<App />);
  unlockLockIfPresent();
  expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
  return utils;
}

function openTerminalViaDock() {
  const btn = document.querySelector('[data-dock-app="terminal"]');
  expect(btn).not.toBeNull();
  fireEvent.click(btn as Element);
}

function terminalInput(): HTMLInputElement {
  return screen.getByLabelText(content.copy.terminal.inputLabel) as HTMLInputElement;
}

function run(input: HTMLInputElement, line: string) {
  fireEvent.change(input, { target: { value: line } });
  fireEvent.keyDown(input, { key: 'Enter' });
  // form submit path is also exercised by real Enter in browsers; jsdom keyDown
  // does not submit, so dispatch submit explicitly when still holding text.
  if (input.value === line) fireEvent.submit(input.closest('form') as HTMLFormElement);
}

afterEach(() => cleanup());
beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  mockMatchMedia();
});

describe('terminal app (real App / window manager seam)', () => {
  // v3-02 supersedes the seventh-app assertion: six apps after the Experience merge.
  it('is registered as one of six apps reachable from dock and desktop', async () => {
    expect(APPS).toHaveLength(6);
    expect(APPS.map((a) => a.id)).toContain('terminal');
    await renderDesktopApp();
    expect(screen.getByRole('button', { name: /terminal.*dock/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /open terminal/i })).toBeInTheDocument();
  });

  // v4-05 supersedes the welcome-line assertion: a fresh session opens with
  // the ASCII banner + neofetch identity lines (prompt row stays pinned).
  it('opens from the dock with prompt and banner+neofetch; help/about/ls/cat/neofetch print content', async () => {
    await renderDesktopApp();
    openTerminalViaDock();
    const dialog = await screen.findByRole('dialog', { name: /terminal/i });
    expect(within(dialog).getAllByText(new RegExp(content.copy.terminal.prompt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).length).toBeGreaterThan(0);
    expect(content.copy.terminal.prompt).toBe('mershy@bangkok:~$');
    const input = terminalInput();
    const output = within(dialog).getByTestId('terminal-output');
    const art = content.copy.terminal.asciiArt;
    const outputTexts = Array.from(output.querySelectorAll(':scope > div')).map((c) => c.textContent);
    // Banner lines may be grouped in one <pre>; assert via banner element text + order.
    const banner = within(dialog).getByTestId('terminal-banner');
    expect(banner.textContent).toContain(art[0]);
    expect(output.textContent).toContain('mershy@bangkok');
    expect(output.textContent).toContain('OS: PortfolioOS web');
    void outputTexts;

    run(input, 'help');
    expect(within(dialog).getByText(/neofetch/)).toBeInTheDocument();
    run(input, 'about');
    expect(within(dialog).getAllByText(new RegExp(content.identity.tagline)).length).toBeGreaterThan(0);
    run(input, 'ls');
    expect(within(dialog).getByText(new RegExp(`Apps:.*projects`))).toBeInTheDocument();
    run(input, 'cat skills');
    expect(within(dialog).getAllByText(new RegExp(content.identity.skills[0]?.skills[0] as string)).length).toBeGreaterThan(0);
    run(input, 'neofetch');
    expect(within(dialog).getAllByText(/OS: PortfolioOS web/).length).toBeGreaterThanOrEqual(2);
    run(input, 'projects');
    expect(within(dialog).getAllByText(new RegExp(content.projects[0]?.title as string)).length).toBeGreaterThan(0);
    run(input, 'socials');
    expect(within(dialog).getAllByText(new RegExp(content.identity.socials[0]?.url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') as string)).length).toBeGreaterThan(0);
  });

  it('demoexam opens the flagship project detail', async () => {
    await renderDesktopApp();
    openTerminalViaDock();
    await screen.findByRole('dialog', { name: /terminal/i });
    run(terminalInput(), 'demoexam');
    const flagship = content.projects.find((p) => p.id === 'demoexam');
    expect(flagship).toBeDefined();
    expect(
      await screen.findByRole('region', { name: `${flagship?.title} project detail` }),
    ).toBeInTheDocument();
  });

  it('open/close dispatch real windows; invalid app names error', async () => {
    await renderDesktopApp();
    openTerminalViaDock();
    const dialog = await screen.findByRole('dialog', { name: /terminal/i });
    const input = terminalInput();
    run(input, 'open projects');
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    run(input, 'close projects');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument());
    run(input, 'open nope-app');
    expect(within(dialog).getAllByText(/nope-app/).length).toBeGreaterThan(0);
    expect(screen.queryByRole('dialog', { name: /nope/i })).not.toBeInTheDocument();
  });

  it('theme dark/light flips the real theme and persists it; bare theme reports state', async () => {
    await renderDesktopApp();
    openTerminalViaDock();
    await screen.findByRole('dialog', { name: /terminal/i });
    const input = terminalInput();
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    run(input, 'theme');
    expect(screen.getByText(/Theme: light/)).toBeInTheDocument();
    run(input, 'theme dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('pf-theme')).toBe('dark');
    run(input, 'theme light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem('pf-theme')).toBe('light');
  });

  it('echo, sudo easter egg, unknown command, clear, empty line', async () => {
    await renderDesktopApp();
    openTerminalViaDock();
    const dialog = await screen.findByRole('dialog', { name: /terminal/i });
    const input = terminalInput();
    run(input, 'echo hello-terminal');
    expect(within(dialog).getByText('hello-terminal')).toBeInTheDocument();
    run(input, 'sudo make me a sandwich');
    expect(within(dialog).getByText(new RegExp(content.copy.terminal.sudoLine.slice(0, 20)))).toBeInTheDocument();
    run(input, 'frobnicate');
    expect(within(dialog).getByText(/frobnicate.*not found|not found.*frobnicate/)).toBeInTheDocument();
    run(input, '');
    expect(terminalInput()).toBeInTheDocument();
    run(input, 'clear');
    expect(within(dialog).queryByText('hello-terminal')).not.toBeInTheDocument();
  });

  it('exit closes the terminal window itself', async () => {
    await renderDesktopApp();
    openTerminalViaDock();
    expect(await screen.findByRole('dialog', { name: /terminal/i })).toBeInTheDocument();
    run(terminalInput(), 'exit');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /terminal/i })).not.toBeInTheDocument());
  });

  it('output survives minimize/restore but a close/reopen starts fresh', async () => {
    await renderDesktopApp();
    openTerminalViaDock();
    const dialog = await screen.findByRole('dialog', { name: /terminal/i });
    run(terminalInput(), 'echo survive-marker-42');
    expect(within(dialog).getByText('survive-marker-42')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /minimize terminal window/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /terminal/i })).not.toBeInTheDocument());
    openTerminalViaDock();
    expect(await screen.findByText('survive-marker-42')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /close terminal window/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /terminal/i })).not.toBeInTheDocument());
    openTerminalViaDock();
    const reopened = await screen.findByRole('dialog', { name: /terminal/i });
    expect(within(reopened).queryByText('survive-marker-42')).not.toBeInTheDocument();
    // history also fresh: ↑ on empty history leaves input empty
    fireEvent.keyDown(terminalInput(), { key: 'ArrowUp' });
    expect(terminalInput().value).toBe('');
  });

  it('↑/↓ history navigation restores the in-progress draft past the newest entry', async () => {
    await renderDesktopApp();
    openTerminalViaDock();
    await screen.findByRole('dialog', { name: /terminal/i });
    const input = terminalInput();
    run(input, 'echo first-one');
    run(input, 'echo second-two');
    fireEvent.change(input, { target: { value: 'my-draft' } });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.value).toBe('echo second-two');
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.value).toBe('echo first-one');
    fireEvent.keyDown(input, { key: 'ArrowUp' }); // clamp at oldest
    expect(input.value).toBe('echo first-one');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.value).toBe('echo second-two');
    fireEvent.keyDown(input, { key: 'ArrowDown' }); // past newest -> draft
    expect(input.value).toBe('my-draft');
  });

  it('consecutive duplicate commands are stored once in history', async () => {
    await renderDesktopApp();
    openTerminalViaDock();
    const dialog = await screen.findByRole('dialog', { name: /terminal/i });
    const input = terminalInput();
    run(input, 'echo dup-check');
    run(input, 'echo dup-check');
    run(input, 'history');
    const output = within(dialog).getByTestId('terminal-output');
    const historyLines = Array.from(output.children).map((c) => c.textContent ?? '')
      .filter((l) => /^\d+\s+echo dup-check$/.test(l.trim()));
    expect(historyLines).toHaveLength(1);
  });

  it('Tab completes command names and app names deterministically', async () => {
    await renderDesktopApp();
    openTerminalViaDock();
    await screen.findByRole('dialog', { name: /terminal/i });
    const input = terminalInput();
    fireEvent.change(input, { target: { value: 'the' } });
    fireEvent.keyDown(input, { key: 'Tab' });
    expect(input.value).toBe('theme ');
    fireEvent.change(input, { target: { value: 'open proj' } });
    fireEvent.keyDown(input, { key: 'Tab' });
    expect(input.value).toBe('open projects');
    fireEvent.change(input, { target: { value: 'c' } });
    fireEvent.keyDown(input, { key: 'Tab' });
    expect(input.value).toBe('c');
  });

  it('is reachable from Spotlight', async () => {
    await renderDesktopApp();
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const box = await screen.findByPlaceholderText(content.copy.shell.spotlightPlaceholder);
    fireEvent.change(box, { target: { value: 'Terminal' } });
    fireEvent.click(screen.getByRole('option', { name: /terminal/i }));
    expect(await screen.findByRole('dialog', { name: /terminal/i })).toBeInTheDocument();
  });
});

describe('terminal banner & session (v4-05)', () => {
  function renderStandalone() {
    let setThemeImpl: (t: Theme) => void = () => {};
    function Harness() {
      const [theme, setThemeState] = useState<Theme>('light');
      setThemeImpl = (t) => setThemeState(t);
      return (
        <TerminalProvider
          theme={theme}
          setTheme={setThemeImpl}
          openApp={vi.fn()}
          closeApp={vi.fn()}
          closeSelf={vi.fn()}
          apps={APPS.map((a) => ({ id: a.id, title: a.title }))}
          sessionStatus="open"
        >
          <TerminalWindow />
        </TerminalProvider>
      );
    }
    return render(<Harness />);
  }

  it('fresh session prints banner inside the scroll container, then info, then prompt', () => {
    renderStandalone();
    const scroll = screen.getByTestId('terminal-scroll');
    const banner = within(scroll).getByTestId('terminal-banner');
    const art = content.copy.terminal.asciiArt;
    for (const row of art) expect(banner.textContent).toContain(row);
    // Behavior (not class names): banner text is in the output and the
    // terminal stays usable — the pinned prompt/input run a command.
    const standaloneInput = screen.getByLabelText(content.copy.terminal.inputLabel) as HTMLInputElement;
    run(standaloneInput, 'echo narrow-usable');
    expect(screen.getByText('narrow-usable')).toBeInTheDocument();
    const output = screen.getByTestId('terminal-output');
    expect(output.textContent).toContain('mershy@bangkok');
    expect(output.textContent).toContain('Uptime: 0s');
    // Banner precedes info lines in the output text.
    const bannerIdx = output.textContent?.indexOf(art[0] as string) ?? -1;
    const infoIdx = output.textContent?.indexOf('mershy@bangkok') ?? -1;
    expect(bannerIdx).toBeGreaterThanOrEqual(0);
    expect(bannerIdx).toBeLessThan(infoIdx);
    // Pinned prompt row shows the copy prompt.
    expect(screen.getByText('mershy@bangkok:~$')).toBeInTheDocument();
  });

  it('neofetch reprints banner+info with uptime recomputed from session start (mocked Date.now)', () => {
    let now = 10_000;
    const spy = vi.spyOn(Date, 'now').mockImplementation(() => now);
    try {
      renderStandalone();
      expect(screen.getAllByTestId('terminal-banner')).toHaveLength(1);
      now = 202_000; // +3m 12s
      const input = screen.getByLabelText(content.copy.terminal.inputLabel) as HTMLInputElement;
      run(input, 'neofetch');
      expect(screen.getAllByTestId('terminal-banner')).toHaveLength(2);
      expect(screen.getAllByText('Uptime: 3m 12s')).toHaveLength(1);
      now = 10_000 + 3_900_000; // +1h 5m
      run(input, 'neofetch');
      expect(screen.getByText('Uptime: 1h 5m')).toBeInTheDocument();
    } finally {
      spy.mockRestore();
    }
  });

  it('standalone render (no provider) also starts with the banner', () => {
    render(<TerminalWindow />);
    expect(screen.getByTestId('terminal-banner')).toBeInTheDocument();
    expect(screen.getByTestId('terminal-output').textContent).toContain('mershy@bangkok');
  });
});

describe('terminal in a mobile sheet (basics only; ticket 06 owns polish)', () => {
  it('renders in the sheet, runs commands, and exit closes the sheet', async () => {
    let width = 375;
    const listeners = new Set<(e: { matches: boolean }) => void>();
    Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: width });
    Object.defineProperty(window, 'matchMedia', {
      configurable: true, writable: true,
      value: (query: string) => ({
        matches: query.includes('prefers-color-scheme: dark') ? false
          : query.includes('prefers-reduced-motion') ? true
          : query.includes('max-width') ? width < 768 : false,
        media: query,
        addEventListener: (_t: string, cb: (e: { matches: boolean }) => void) => listeners.add(cb),
        removeEventListener: () => {},
      }),
    });
    render(<App />);
    unlockLockIfPresent();
    // Initial sheet is About Me; close it to reach the grid.
    const aboutDialog = await screen.findByRole('dialog', { name: /about me/i });
    fireEvent.click(within(aboutDialog).getByRole('button', { name: /close about me/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /about me/i })).not.toBeInTheDocument());
    const openBtn = within(await screen.findByTestId('mobile-home-grid')).getByRole('button', { name: /open terminal/i });
    fireEvent.click(openBtn);
    const input = await screen.findByLabelText(content.copy.terminal.inputLabel);
    // v4-05 narrow width (behavior, not class names): banner text renders
    // inside the scroll container, the pinned prompt is visible, and the
    // terminal stays usable at sheet width (echo below runs).
    const scroll = screen.getByTestId('terminal-scroll');
    const banner = within(scroll).getByTestId('terminal-banner');
    expect(banner.textContent).toContain(content.copy.terminal.asciiArt[0]);
    expect(screen.getByText(content.copy.terminal.prompt)).toBeInTheDocument();
    run(input as HTMLInputElement, 'echo mobile-marker');
    expect(await screen.findByText('mobile-marker')).toBeInTheDocument();
    run(input as HTMLInputElement, 'exit');
    await waitFor(() => expect(screen.queryByLabelText(content.copy.terminal.inputLabel)).not.toBeInTheDocument());
    void act;
  });
});

describe('terminal session seam (provider-held state across unmount)', () => {
  it('minimized unmount retains output; closed resets it', () => {
    const openApp = vi.fn(); const closeApp = vi.fn();
    let setThemeImpl: (t: Theme) => void = () => {};
    function Harness({ status, mounted }: { status: 'open' | 'minimized' | 'closed'; mounted: boolean }) {
      const [theme, setThemeState] = useState<Theme>('light');
      setThemeImpl = (t) => setThemeState(t);
      return (
        <TerminalProvider
          theme={theme}
          setTheme={setThemeImpl}
          openApp={openApp}
          closeApp={closeApp}
          closeSelf={vi.fn()}
          apps={APPS.map((a) => ({ id: a.id, title: a.title }))}
          sessionStatus={status}
        >
          {mounted ? <TerminalWindow /> : <div>unmounted</div>}
        </TerminalProvider>
      );
    }
    const utils = render(<Harness status="open" mounted />);
    const input = screen.getByLabelText(content.copy.terminal.inputLabel) as HTMLInputElement;
    run(input, 'echo kept-across-minimize');
    expect(screen.getByText('kept-across-minimize')).toBeInTheDocument();
    utils.rerender(<Harness status="minimized" mounted={false} />);
    utils.rerender(<Harness status="open" mounted />);
    expect(screen.getByText('kept-across-minimize')).toBeInTheDocument();
    // v4-05: minimize/restore does NOT reprint the banner (session persists).
    expect(screen.getAllByTestId('terminal-banner')).toHaveLength(1);
    utils.rerender(<Harness status="minimized" mounted={false} />);
    utils.rerender(<Harness status="closed" mounted={false} />);
    utils.rerender(<Harness status="open" mounted />);
    expect(screen.queryByText('kept-across-minimize')).not.toBeInTheDocument();
    // v4-05: close/reopen is a fresh session — exactly one fresh banner.
    expect(screen.getAllByTestId('terminal-banner')).toHaveLength(1);
    expect(screen.getByTestId('terminal-output').textContent).toContain('mershy@bangkok');
  });
});
