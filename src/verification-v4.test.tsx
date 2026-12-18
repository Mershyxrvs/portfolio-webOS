import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within, act, renderHook } from '@testing-library/react';
import App from './App';
import { MenuBar } from './components/MenuBar';
import { IslandPanel } from './components/IslandPanel';
import { content } from './content/content';
import { resetWeatherCacheForTests } from './os/weather';
import { resetProjectDetailViewStateForTests } from './apps/ProjectsWindow';
import { clearFeedsScrollTargetForTests } from './apps/FeedsWindow';
import { useClock } from './os/useClock';
const githubConfirmTitle = () => content.copy.confirmPopover.titleVisit.replace('{label}', 'GitHub');

/**
 * v4 ticket 06 — verification & release gate (public UI seam).
 * Expanded smoke evidence per step, limited to behaviours NOT already pinned
 * by the v4-01..05 suites (lock-screen-v4, island-v4, IslandPanel, weather,
 * calendar, pocket-icons, content, TerminalWindow) plus gate probes those
 * suites miss: pill-clock duty cycle, low-power paths for lock/island/
 * pocket peek, weather abort-timeout, island click-throughs through the
 * real App shell, and an accessible-name sweep with every v4 surface open.
 * jsdom asserts behaviour/focus/names only — animation feel/glass pixels
 * are manual-only (see README manual-verification list).
 */

let reducedMotionFlag = true;
let mobileFlag = false;

function mockMatchMedia() {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true, writable: true, value: mobileFlag ? 375 : 1280,
  });
  Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: 800 });
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-color-scheme: dark')
        ? false
        : query.includes('prefers-reduced-motion')
          ? reducedMotionFlag
          : query.includes('max-width')
            ? mobileFlag
            : false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

function setLowPower() {
  Object.defineProperty(window.navigator, 'hardwareConcurrency', { configurable: true, value: 1 });
}

function stubFetchOk() {
  Object.defineProperty(globalThis, 'fetch', {
    configurable: true, writable: true,
    value: vi.fn(async () => ({
      ok: true,
      json: async () => ({
        current: { temperature_2m: 31, weather_code: 1 },
        daily: { temperature_2m_max: [34], temperature_2m_min: [26] },
      }),
    })),
  });
}

const scrolledTo = () => ((globalThis as unknown as { __scrolledTo?: Element[] }).__scrolledTo ?? []);

function stubScrollIntoView() {
  (globalThis as unknown as { __scrolledTo?: Element[] }).__scrolledTo = [];
  (Element.prototype as unknown as { scrollIntoView: unknown }).scrollIntoView = vi.fn(function (this: Element) {
    ((globalThis as unknown as { __scrolledTo?: Element[] }).__scrolledTo ??= []).push(this);
  });
}

async function renderApp() {
  mockMatchMedia();
  const utils = render(<App />);
  const splash = screen.queryByTestId('boot-splash');
  if (splash) fireEvent.click(splash);
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
  await waitFor(() => expect(screen.queryByTestId('lock-screen')).not.toBeInTheDocument(), { timeout: 3000 });
  return utils;
}

function dockButton(title: string) {
  return screen.getByRole('button', { name: new RegExp(`${title}.*dock`, 'i') });
}

function runTerminal(input: HTMLInputElement, line: string) {
  fireEvent.change(input, { target: { value: line } });
  fireEvent.keyDown(input, { key: 'Enter' });
  if (input.value === line) fireEvent.submit(input.closest('form') as HTMLFormElement);
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function unnamedControls(): string[] {
  const unnamed: string[] = [];
  for (const el of Array.from(document.querySelectorAll('button, a[href], input, textarea'))) {
    const name =
      el.getAttribute('aria-label')?.trim() ||
      (el as HTMLInputElement).labels?.[0]?.textContent?.trim() ||
      el.textContent?.trim();
    if (!name) unnamed.push(`${el.tagName.toLowerCase()} ${el.getAttribute('id') ?? ''} ${el.getAttribute('data-testid') ?? ''}`);
  }
  return unnamed;
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  document.documentElement.removeAttribute('data-low-power');
  reducedMotionFlag = true;
  mobileFlag = false;
  resetWeatherCacheForTests();
  resetProjectDetailViewStateForTests();
  clearFeedsScrollTargetForTests();
  stubScrollIntoView();
  stubFetchOk();
  mockMatchMedia();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  delete (window.navigator as unknown as { hardwareConcurrency?: number }).hardwareConcurrency;
  delete document.documentElement.dataset.lowPower;
  // @ts-expect-error cleanup stub
  delete globalThis.fetch;
  resetWeatherCacheForTests();
  resetProjectDetailViewStateForTests();
  clearFeedsScrollTargetForTests();
});

describe('v4 gate: boot log -> lock (mocked clock) -> Enter unlock -> About identity', () => {
  it('boot splash resolves to lock with live mocked time/date and Mershy identity; Enter unlocks with focus on About close; About shows grouped skills + languages + Bangkok', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 15, 9, 5, 30));
    reducedMotionFlag = false;
    mockMatchMedia();
    render(<App />);
    const splash = screen.getByTestId('boot-splash');
    expect(splash.textContent).toContain('[ OK ]');
    fireEvent.click(splash);
    const lock = screen.getByTestId('lock-screen');
    expect(lock).toBeInTheDocument();
    expect(screen.getByTestId('lock-clock').textContent).toBe('09:05');
    expect(screen.getByTestId('lock-date').textContent).toMatch(/January 15/);
    expect(lock.textContent).toContain(content.identity.name);
    expect(lock.textContent).toContain(content.identity.role);
    expect(lock.textContent).toContain(content.copy.shell.lockUnlockPill);

    // Clock/date assertions done under the mocked clock; restore real timers
    // so the unlock beat + focus waits poll normally.
    vi.useRealTimers();
    fireEvent.keyDown(lock, { key: 'Enter' });
    const about = await screen.findByRole('dialog', { name: /about me/i });
    await waitFor(() => expect(document.activeElement).toBe(within(about).getByRole('button', { name: /close about me window/i })));

    expect(within(about).getByText(content.identity.name)).toBeInTheDocument();
    expect(within(about).getByText(content.identity.role)).toBeInTheDocument();
    expect(within(about).getByText(content.identity.location)).toBeInTheDocument();
    for (const group of content.identity.skills) {
      expect(within(about).getByRole('heading', { name: group.heading, level: 5 })).toBeInTheDocument();
    }
    expect(content.identity.skills.map((g) => g.heading)).toEqual(
      ['Cloud', 'IaC & CI/CD', 'Containers & OS', 'Monitoring', 'Languages', 'Concepts'],
    );
    for (const lang of content.identity.languages) {
      expect(within(about).getByText(`${lang.name} (${lang.proficiency})`)).toBeInTheDocument();
    }
    expect(within(about).getByText('Terraform')).toBeInTheDocument();
  });
});

describe('v4 gate: Experience (flyqm, trophy certs, AWS in-progress, OCI, PDF)', () => {
  it('pocket-folder entry opens Experience with timeline bullets, both certs (no AWS verify), and a focusable PDF download link', async () => {
    await renderApp();
    fireEvent.click(screen.getByRole('button', { name: 'Open Experience' }));
    const exp = await screen.findByRole('dialog', { name: /experience/i });
    const job = content.experience.experience[0];
    expect(within(exp).getByText(job.role)).toBeInTheDocument();
    expect(within(exp).getByText(job.organization)).toBeInTheDocument();
    expect(within(exp).getByText(job.period)).toBeInTheDocument();
    for (const h of job.highlights) expect(within(exp).getByText(h)).toBeInTheDocument();
    const edu = content.experience.education[0];
    expect(within(exp).getByText(edu.institution)).toBeInTheDocument();
    expect(within(exp).getByText(new RegExp(escapeRe(edu.qualification)))).toBeInTheDocument();

    for (const cert of content.experience.certifications) {
      expect(within(exp).getByText(cert.title)).toBeInTheDocument();
      expect(within(exp).getByText(cert.issuer)).toBeInTheDocument();
    }
    // AWS in-progress pill, and no verify action for it (or any shipped cert).
    expect(within(exp).getByText(content.copy.experience.inProgressLabel)).toBeInTheDocument();
    expect(within(exp).queryByRole('link', { name: new RegExp(`verify.*aws`, 'i') })).not.toBeInTheDocument();
    expect(within(exp).queryByRole('link', { name: /verify credential/i })).not.toBeInTheDocument();
    expect(within(exp).getByText((_, el) => el?.tagName === 'P' && /Earned/.test(el.textContent ?? '') && /2025/.test(el.textContent ?? ''))).toBeInTheDocument();

    const pdf = within(exp).getByRole('link', { name: content.copy.experience.downloadPdf });
    expect(pdf).toHaveAttribute('href', content.identity.resumePath);
    expect(pdf).toHaveAttribute('download');
    pdf.focus();
    expect(document.activeElement).toBe(pdf);
    // Trophy chips: one gold trophy glyph svg per certification card.
    const articles = within(exp).getAllByRole('article');
    expect(articles).toHaveLength(2);
    for (const a of articles) expect(a.querySelector('svg')).not.toBeNull();
  });
});

describe('v4 gate: Projects detail architecture + dead-link popover trap + Back focus', () => {
  it('askmydoc detail shows architecture steps in content order; GitHub dead button pops unavailable variant, Tab trapped, Esc returns focus; Back returns focus to card', async () => {
    await renderApp();
    fireEvent.click(dockButton('Projects'));
    const dialog = await screen.findByRole('dialog', { name: /projects/i });
    const project = content.projects.find((p) => p.id === 'askmydoc')!;
    const card = within(dialog).getByRole('button', { name: new RegExp(`view project: ${escapeRe(project.title)}`, 'i') });
    card.focus();
    fireEvent.click(card);
    const back = await within(dialog).findByRole('button', { name: /back to projects/i });
    await waitFor(() => expect(document.activeElement).toBe(back));
    expect(within(dialog).getByRole('heading', { name: content.copy.projects.architectureHeading })).toBeInTheDocument();
    const bodyText = dialog.textContent ?? '';
    let lastIdx = -1;
    for (const step of project.architecture!) {
      const idx = bodyText.indexOf(step.title);
      expect(idx, step.title).toBeGreaterThan(lastIdx);
      lastIdx = idx;
    }

    const githubBtn = within(dialog).getByRole('button', { name: new RegExp(`github.*${escapeRe(project.title)}`, 'i') });
    fireEvent.click(githubBtn);
    const pop = content.copy.confirmPopover;
    expect(await screen.findByText(pop.unavailableTitle)).toBeInTheDocument();
    const ok = screen.getByRole('button', { name: pop.unavailableDismiss });
    expect(document.activeElement).toBe(ok);
    fireEvent.keyDown(ok, { key: 'Tab' });
    expect(document.activeElement).toBe(ok); // single-button trap wraps onto itself
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByText(pop.unavailableTitle)).not.toBeInTheDocument());
    expect(document.activeElement).toBe(githubBtn);

    back.focus();
    fireEvent.click(back);
    await waitFor(() => expect(document.activeElement).toBe(card));
  });
});

describe('v4 gate: island click-throughs through the real shell', () => {
  it('feed activity opens Feeds scrolled to the target post; project activity opens Projects at the card without opening detail', async () => {
    await renderApp();
    // Content is newest-first: the latest post is the FIRST stored entry.
    const latestPost = content.feedPosts[0];
    fireEvent.click(screen.getByRole('button', { name: /island/i }));
    expect(await screen.findByRole('dialog', { name: content.copy.island.panelLabel })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(escapeRe(latestPost.caption.slice(0, 24)), 'i') }));
    expect(await screen.findByRole('dialog', { name: /feeds/i })).toBeInTheDocument();
    await waitFor(() => expect(scrolledTo().some((el) => el.getAttribute('data-feed-post-id') === latestPost.id)).toBe(true));
    expect(screen.queryByRole('dialog', { name: content.copy.island.panelLabel })).not.toBeInTheDocument();

    const targetProject = content.projects[1];
    fireEvent.click(screen.getByRole('button', { name: /island/i }));
    await screen.findByRole('dialog', { name: content.copy.island.panelLabel });
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`project: ${escapeRe(targetProject.title)}`, 'i') }));
    const projects = await screen.findByRole('dialog', { name: /projects/i });
    await waitFor(() => expect(scrolledTo().some((el) => el.getAttribute('data-project-card-id') === targetProject.id)).toBe(true));
    expect(within(projects).queryByRole('button', { name: /back to projects/i })).not.toBeInTheDocument();
  });

  it('experience activity opens Experience', async () => {
    await renderApp();
    fireEvent.click(screen.getByRole('button', { name: /island/i }));
    await screen.findByRole('dialog', { name: content.copy.island.panelLabel });
    const job = content.experience.experience[0];
    fireEvent.click(screen.getByRole('button', { name: new RegExp(escapeRe(job.role), 'i') }));
    expect(await screen.findByRole('dialog', { name: /experience/i })).toBeInTheDocument();
  });
});

describe('v4 gate: weather failure paths (rejection + abort timeout)', () => {
  it('App island with rejecting fetch shows the placeholder with zero unhandled rejections', async () => {
    const unhandled: unknown[] = [];
    const onUnhandled = (e: PromiseRejectionEvent) => { unhandled.push(e.reason); };
    window.addEventListener('unhandledrejection', onUnhandled);
    try {
      Object.defineProperty(globalThis, 'fetch', {
        configurable: true, writable: true,
        value: vi.fn(async () => { throw new Error('offline'); }),
      });
      await renderApp();
      fireEvent.click(screen.getByRole('button', { name: /island/i }));
      expect(await screen.findByText(content.copy.island.weatherPlaceholderCondition)).toBeInTheDocument();
      expect(screen.getByText(content.copy.island.weatherPlaceholderTemp)).toBeInTheDocument();
      await act(async () => { await Promise.resolve(); });
      expect(unhandled).toEqual([]);
    } finally {
      window.removeEventListener('unhandledrejection', onUnhandled);
    }
  });

  it('hanging fetch is aborted at the timeout and resolves to the placeholder (no hang, no rejection leak)', async () => {
    vi.useFakeTimers();
    let seenSignal: AbortSignal | undefined;
    Object.defineProperty(globalThis, 'fetch', {
      configurable: true, writable: true,
      value: vi.fn((_url: string, init?: { signal?: AbortSignal }) => {
        seenSignal = init?.signal;
        return new Promise((_res, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('AbortError')));
        });
      }),
    });
    render(<IslandPanel now={new Date(2026, 1, 11, 12)} onOpenApp={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByRole('status', { name: content.copy.island.weatherLoading })).toBeInTheDocument();
    expect(seenSignal).toBeInstanceOf(AbortSignal);
    await act(async () => { vi.advanceTimersByTime(4000); });
    await act(async () => { await Promise.resolve(); });
    expect(seenSignal?.aborted).toBe(true);
    expect(screen.getByText(content.copy.island.weatherPlaceholderCondition)).toBeInTheDocument();
  });

  it('weather skeleton placeholders are present inside the named status region while loading and gone after ready', async () => {
    // Behavior by status region (no class-name assertions): while the fetch
    // is pending the weather status region is present in the panel; once
    // the fetch resolves it is gone and the ready weather shows. The pulse
    // animation itself is visual/manual-only (gated by motion settings).
    let resolveFetch: (v: { ok: boolean; json: () => Promise<unknown> }) => void = () => {};
    Object.defineProperty(globalThis, 'fetch', {
      configurable: true, writable: true,
      value: vi.fn(() => new Promise((res) => { resolveFetch = res as never; })),
    });
    render(<IslandPanel now={new Date(2026, 1, 11, 12)} onOpenApp={vi.fn()} onClose={vi.fn()} />);
    const panel = screen.getByRole('dialog', { name: content.copy.island.panelLabel });
    const status = within(panel).getByRole('status', { name: content.copy.island.weatherLoading });
    expect(status).toBeInTheDocument();
    expect(within(panel).queryByText(/31°/)).not.toBeInTheDocument();
    await act(async () => {
      resolveFetch({
        ok: true,
        json: async () => ({
          current: { temperature_2m: 31, weather_code: 1 },
          daily: { temperature_2m_max: [34], temperature_2m_min: [26] },
        }),
      });
    });
    expect(await within(panel).findByText('31°')).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: content.copy.island.weatherLoading })).not.toBeInTheDocument();
  });
});

describe('v4 gate: pocket folders (behavior only; peek visual is manual-only)', () => {
  function pointer(el: HTMLElement, type: 'pointerover' | 'pointerout', pointerType: string) {
    const ev = new MouseEvent(type, { bubbles: true, cancelable: true });
    Object.defineProperty(ev, 'pointerType', { value: pointerType });
    fireEvent(el, ev);
    if (type === 'pointerover') fireEvent.mouseEnter(el);
    else fireEvent.mouseLeave(el);
  }

  it('folder entries are named and open after mouse/touch hover dispatch (no stuck state)', async () => {
    reducedMotionFlag = false;
    await renderApp();
    const projects = screen.getByRole('button', { name: 'Open Projects' });
    const experience = screen.getByRole('button', { name: 'Open Experience' });
    pointer(projects as HTMLElement, 'pointerover', 'mouse');
    expect(screen.getByRole('button', { name: 'Open Projects' })).toBeInTheDocument();
    pointer(projects as HTMLElement, 'pointerout', 'mouse');
    pointer(projects as HTMLElement, 'pointerover', 'touch');
    fireEvent.click(projects);
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    fireEvent.click(experience);
    expect(await screen.findByRole('dialog', { name: /experience/i })).toBeInTheDocument();
  });

  it('low power: hover dispatched, folder still opens', async () => {
    setLowPower();
    reducedMotionFlag = false;
    await renderApp();
    const projects = screen.getByRole('button', { name: 'Open Projects' });
    pointer(projects as HTMLElement, 'pointerover', 'mouse');
    fireEvent.click(projects);
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
  });
});

describe('v4 gate: terminal banner, neofetch, open resume alias', () => {
  it('fresh session prints ASCII + identity lines and prompt; neofetch reprints; open resume lands on Experience', async () => {
    await renderApp();
    fireEvent.click(dockButton('Terminal'));
    const dialog = await screen.findByRole('dialog', { name: /terminal/i });
    const banner = within(dialog).getByTestId('terminal-banner');
    expect(banner.textContent).toBe(content.copy.terminal.asciiArt.join('\n'));
    expect(within(dialog).getByText(content.copy.terminal.prompt)).toBeInTheDocument();
    expect(within(dialog).getByText(/Host: Bangkok, Thailand/)).toBeInTheDocument();
    expect(within(dialog).getAllByText(/Uptime:/)).toHaveLength(1);

    const input = within(dialog).getByLabelText(content.copy.terminal.inputLabel) as HTMLInputElement;
    runTerminal(input, 'neofetch');
    expect(within(dialog).getAllByTestId('terminal-banner')).toHaveLength(2);
    expect(within(dialog).getAllByText(/Uptime:/)).toHaveLength(2);

    runTerminal(input, 'open resume');
    expect(await screen.findByRole('dialog', { name: /experience/i })).toBeInTheDocument();
  });
});

describe('v4 gate: accessible-name sweep with all v4 surfaces open', () => {
  it('every button/link/input is named with island + Experience + Feeds + Projects detail + Terminal open, then with the dock social popover open', async () => {
    await renderApp();
    fireEvent.click(dockButton('Experience'));
    await screen.findByRole('dialog', { name: /experience/i });
    fireEvent.click(dockButton('Feeds'));
    await screen.findByRole('dialog', { name: /feeds/i });
    fireEvent.click(dockButton('Projects'));
    const projects = await screen.findByRole('dialog', { name: /projects/i });
    fireEvent.click(within(projects).getByRole('button', { name: new RegExp(`view project: ${escapeRe(content.projects[0].title)}`, 'i') }));
    await within(projects).findByRole('button', { name: /back to projects/i });
    fireEvent.click(dockButton('Terminal'));
    await screen.findByRole('dialog', { name: /terminal/i });

    const pill = screen.getByRole('button', { name: /island/i });
    fireEvent.click(pill);
    expect(await screen.findByRole('dialog', { name: content.copy.island.panelLabel })).toBeInTheDocument();
    expect(unnamedControls()).toEqual([]);

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: content.copy.island.panelLabel })).not.toBeInTheDocument());
    expect(document.activeElement).toBe(pill);

    const trigger = screen.getByRole('button', { name: /github \(dock\)/i });
    fireEvent.click(trigger);
    expect(await screen.findByText(githubConfirmTitle())).toBeInTheDocument();
    expect(unnamedControls()).toEqual([]);
    // Popover Tab trap still holds with the island/windows behind it.
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    const visit = screen.getByRole('link', { name: content.copy.confirmPopover.visit });
    expect(document.activeElement).toBe(cancel);
    fireEvent.keyDown(cancel, { key: 'Tab' });
    expect(document.activeElement).toBe(visit);
    fireEvent.keyDown(visit, { key: 'Tab' });
    expect(document.activeElement).toBe(cancel);
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByText(githubConfirmTitle())).not.toBeInTheDocument());
    expect(document.activeElement).toBe(trigger);
  });
});

describe('v4 gate: reduced-motion / low-power end states', () => {
  it('low-power lock renders plain and unlocks instantly to the identical focus landing', async () => {
    setLowPower();
    reducedMotionFlag = false;
    mockMatchMedia();
    render(<App />);
    const lock = screen.getByTestId('lock-screen');
    fireEvent.click(lock);
    // No leaving beat under motion-disabled: gone synchronously.
    expect(screen.queryByTestId('lock-screen')).not.toBeInTheDocument();
    const about = await screen.findByRole('dialog', { name: /about me/i });
    await waitFor(() => expect(document.activeElement).toBe(within(about).getByRole('button', { name: /close about me window/i })));
  });

  it('low-power island mounts to its plain end state (panel + sections present immediately)', async () => {
    setLowPower();
    reducedMotionFlag = false;
    mockMatchMedia();
    render(
      <MenuBar theme="light" onToggleTheme={vi.fn()} onAbout={vi.fn()} onRestart={vi.fn()} onShutdown={vi.fn()} onOpenApp={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /island/i }));
    const dlg = await screen.findByRole('dialog', { name: content.copy.island.panelLabel });
    expect(within(dlg).getByRole('heading', { name: content.copy.island.calendarHeading })).toBeInTheDocument();
    expect(within(dlg).getByRole('heading', { name: content.copy.island.activitiesHeading })).toBeInTheDocument();
  });
});

describe('v4 code-review: menu-bar focused-app title', () => {
  // Deterministic rule: focused open window's title if any, else identity name.
  it('shows About Me initially, Projects when focused, and falls back when the focused window is minimized', async () => {
    await renderApp();
    const banner = screen.getByRole('banner');
    const focusedTitle = () => within(banner).getByTestId('focused-app-title').textContent;
    expect(focusedTitle()).toBe('About Me');
    fireEvent.click(dockButton('Projects'));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    expect(focusedTitle()).toBe('Projects');
    fireEvent.click(screen.getByRole('button', { name: /minimize projects window/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument());
    // Sensible fallback: frontmost still-open window (About Me).
    expect(focusedTitle()).toBe('About Me');
  });
});

describe('v4 gate: menu-bar clock duty cycle (perf construction)', () => {
  it('useClock (island pill) ticks at the next minute boundary, not every second', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 15, 9, 5, 30, 0));
    const { result } = renderHook(() => useClock());
    const t0 = result.current.getTime();
    act(() => { vi.advanceTimersByTime(1000); });
    expect(result.current.getTime()).toBe(t0);
    act(() => { vi.advanceTimersByTime(28_000); }); // 09:05:59 — still same minute
    expect(result.current.getTime()).toBe(t0);
    act(() => { vi.advanceTimersByTime(1000); }); // 09:06:00 boundary
    expect(result.current.getMinutes()).toBe(6);
  });
});

describe('v4 gate: shutdown -> power-on -> lock -> theme toggle chain', () => {
  it('menu Shut Down goes to the off screen; power-on returns through lock; unlock then theme toggle flips and persists', async () => {
    await renderApp();
    fireEvent.click(screen.getByRole('button', { name: content.copy.shell.osMenuLabel }));
    fireEvent.click(screen.getByRole('menuitem', { name: content.copy.shell.menuShutdownItem }));
    const powerOn = await screen.findByRole('button', { name: content.copy.shell.powerOnLabel });
    fireEvent.click(powerOn);
    expect(await screen.findByTestId('lock-screen')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('lock-screen'));
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByTestId('lock-screen')).not.toBeInTheDocument());

    const wasDark = document.documentElement.classList.contains('dark');
    fireEvent.click(screen.getByRole('button', { name: /toggle theme/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(!wasDark);
    expect(localStorage.getItem('pf-theme')).toBe(wasDark ? 'light' : 'dark');
  });
});

describe('v4 gate: mobile pass', () => {
  it('lock -> About sheet -> island near-full-width sheet (Esc focus return) -> terminal sheet banner -> grid folder apps by tap', async () => {
    mobileFlag = true;
    await renderApp();
    const aboutSheet = await screen.findByRole('dialog', { name: /about me/i });
    expect(screen.getByTestId('mobile-shell')).toBeInTheDocument();
    fireEvent.click(within(aboutSheet).getByRole('button', { name: /close about me/i }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    const grid = screen.getByTestId('mobile-home-grid');
    // Folder-kind apps are glyph tiles on the squircle mobile grid (per spec)
    // and open their sheets by tap.
    const pill = screen.getByRole('button', { name: /island/i });
    fireEvent.click(pill);
    const dlg = await screen.findByRole('dialog', { name: content.copy.island.panelLabel });
    expect(dlg.style.width).toBe('359px'); // 375 viewport - 16 margins
    expect(screen.getByRole('heading', { name: content.copy.island.weatherHeading })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: content.copy.island.panelLabel })).not.toBeInTheDocument());
    expect(document.activeElement).toBe(pill);

    fireEvent.click(within(grid).getByRole('button', { name: /open terminal/i }));
    const sheet = await screen.findByRole('dialog', { name: /terminal/i });
    expect(within(sheet).getByTestId('terminal-banner')).toBeInTheDocument();
    expect(within(sheet).getByText(content.copy.terminal.prompt)).toBeInTheDocument();
    fireEvent.click(within(sheet).getByRole('button', { name: /close terminal/i }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    fireEvent.click(within(screen.getByTestId('mobile-home-grid')).getByRole('button', { name: /open projects/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
  });
});

