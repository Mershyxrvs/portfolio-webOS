import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within, act } from '@testing-library/react';
import App from './App';
import { APPS } from './apps/registry';
import { content, type FeedPost } from './content/content';
import { FeedsWindow } from './apps/FeedsWindow';
import { resetProjectDetailViewStateForTests } from './apps/ProjectsWindow';
const githubConfirmTitle = () => content.copy.confirmPopover.titleVisit.replace('{label}', 'GitHub');

/**
 * v3 ticket 08 — verification & release gate additions (public UI seam).
 * Only the steps NOT already pinned by the v3-01..07 suites live here:
 * light-first-visit with an OS-dark preference, open-all-apps, the
 * popover Tab cycle, integrated dead-link popovers on shipped content,
 * feeds keyboard like/share + reload persistence + skeleton/burst
 * low-power gating, low-power desktop hover, and a compact mobile pass.
 * Per-step evidence for the remaining smoke steps lives in the named
 * suites cited in the ticket report (motion, dock-socials-v3, icons,
 * power-sequences, activities-overview, mobile-v2, accessibility);
 * jsdom asserts behaviour/focus/names only — animation feel is manual.
 */

let reducedMotionFlag = true;
let osDarkFlag = false;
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
        ? osDarkFlag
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

async function renderApp() {
  mockMatchMedia();
  const utils = render(<App />);
  const splash = screen.queryByTestId('boot-splash');
  if (splash) fireEvent.click(splash);
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
  return utils;
}

function dockButton(title: string) {
  return screen.getByRole('button', { name: new RegExp(`${title}.*dock`, 'i') });
}

function terminalInput(): HTMLInputElement {
  return screen.getByLabelText(content.copy.terminal.inputLabel) as HTMLInputElement;
}

function runTerminal(input: HTMLInputElement, line: string) {
  fireEvent.change(input, { target: { value: line } });
  fireEvent.keyDown(input, { key: 'Enter' });
  if (input.value === line) fireEvent.submit(input.closest('form') as HTMLFormElement);
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  document.documentElement.removeAttribute('data-low-power');
  reducedMotionFlag = true;
  osDarkFlag = false;
  mobileFlag = false;
  resetProjectDetailViewStateForTests();
  mockMatchMedia();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  delete (window.navigator as unknown as { hardwareConcurrency?: number }).hardwareConcurrency;
  delete (window.navigator as unknown as { share?: unknown }).share;
  delete (window.navigator as unknown as { clipboard?: unknown }).clipboard;
  document.documentElement.removeAttribute('data-low-power');
  resetProjectDetailViewStateForTests();
});

describe('ticket 08 gate: boot, light default, theme persistence', () => {
  it('boot log -> About auto-open in LIGHT theme on first visit even when the OS prefers dark; toggle persists and stored choice wins on remount', async () => {
    reducedMotionFlag = false; // motion allowed: the boot log actually plays
    osDarkFlag = true; // OS dark must NOT decide the first visit (v3)
    mockMatchMedia();
    render(<App />);
    expect(await screen.findByTestId('boot-splash')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('boot-splash'));
    // v4-02: boot now lands on locked; unlock to reach the desktop.
    fireEvent.click(screen.getByTestId('lock-screen'));
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: /toggle theme/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('pf-theme')).toBe('dark');

    // Remount (reload) with an OS-light preference: the stored dark wins.
    cleanup();
    reducedMotionFlag = true;
    osDarkFlag = false;
    await renderApp();
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });
});

describe('ticket 08 gate: every registered app opens and closes', () => {
  it('opens all six apps (incl. Terminal + Experience) from dock/desktop and closes each via its traffic light', async () => {
    await renderApp();
    // Registry is exactly six apps (content contract also pins this);
    // About Me auto-opens, the other five are opened one by one.
    expect(APPS.map((a) => a.id)).toEqual(['about-me', 'projects', 'feeds', 'experience', 'contact', 'terminal']);
    for (const app of APPS) {
      expect(screen.getByRole('button', { name: new RegExp(`open ${escapeRe(app.title)}`, 'i') })).toBeInTheDocument();
      expect(dockButton(app.title)).toBeInTheDocument();
    }
    for (const app of APPS.filter((a) => a.id !== 'about-me')) {
      fireEvent.click(dockButton(app.title));
      const dialog = await screen.findByRole('dialog', { name: new RegExp(escapeRe(app.title), 'i') });
      expect(dialog).toBeInTheDocument();
      fireEvent.click(within(dialog).getByRole('button', { name: new RegExp(`close ${escapeRe(app.title)} window`, 'i') }));
      await waitFor(() => expect(screen.queryByRole('dialog', { name: new RegExp(escapeRe(app.title), 'i') })).not.toBeInTheDocument());
    }
    // About Me (auto-opened at boot) closes the same way.
    const about = screen.getByRole('dialog', { name: /about me/i });
    fireEvent.click(within(about).getByRole('button', { name: /close about me window/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /about me/i })).not.toBeInTheDocument());
  });

  it('terminal `open resume` lands on Experience and `close certifications` closes it', async () => {
    await renderApp();
    fireEvent.click(dockButton('Terminal'));
    expect(await screen.findByRole('dialog', { name: /terminal/i })).toBeInTheDocument();
    const input = terminalInput();
    runTerminal(input, 'open resume');
    expect(await screen.findByRole('dialog', { name: /experience/i })).toBeInTheDocument();
    runTerminal(input, 'close certifications');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /experience/i })).not.toBeInTheDocument());
  });
});

describe('ticket 08 gate: social popover keyboard cycle', () => {
  it('Tab moves Cancel -> Visit -> wraps to Cancel; Shift+Tab wraps back; Esc returns focus to the dock trigger', async () => {
    await renderApp();
    const trigger = screen.getByRole('button', { name: /github \(dock\)/i });
    fireEvent.click(trigger);
    expect(await screen.findByText(githubConfirmTitle())).toBeInTheDocument();
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    const visit = screen.getByRole('link', { name: content.copy.confirmPopover.visit });
    expect(document.activeElement).toBe(cancel);

    fireEvent.keyDown(cancel, { key: 'Tab' });
    expect(document.activeElement).toBe(visit);
    fireEvent.keyDown(visit, { key: 'Tab' });
    expect(document.activeElement).toBe(cancel);
    fireEvent.keyDown(cancel, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(visit);

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByText(githubConfirmTitle())).not.toBeInTheDocument());
    expect(document.activeElement).toBe(trigger);
  });
});

describe('ticket 08 gate: project detail keyboard + dead-link popovers on shipped content', () => {
  it('card activation focuses Back; Back returns focus to the card; both dead-link buttons on shipped projects (v4-01: no URLs shipped) pop the unavailable variant with focus-safe dismiss', async () => {
    await renderApp();
    fireEvent.click(dockButton('Projects'));
    const dialog = await screen.findByRole('dialog', { name: /projects/i });
    const unavailable = content.copy.confirmPopover;

    const openCard = async (projectTitle: string) => {
      const card = within(dialog).getByRole('button', { name: new RegExp(`view project: ${escapeRe(projectTitle)}`, 'i') });
      card.focus();
      expect(document.activeElement).toBe(card);
      fireEvent.click(card);
      const back = await within(dialog).findByRole('button', { name: /back to projects/i });
      await waitFor(() => expect(document.activeElement).toBe(back));
      return { card, back };
    };

    // v4-01: Serverless URL Shortener ships with neither URL.
    const p1 = content.projects.find((p) => p.id === 'serverless-url-shortener')!;
    const first = await openCard(p1.title);
    expect(within(dialog).getByText(p1.overview!)).toBeInTheDocument();
    expect(within(dialog).getByRole('heading', { name: content.copy.projects.architectureHeading })).toBeInTheDocument();
    expect(within(dialog).getByText(p1.architecture![0].title)).toBeInTheDocument();
    const liveBtn = within(dialog).getByRole('button', { name: new RegExp(`view live.*${escapeRe(p1.title)}`, 'i') });
    fireEvent.click(liveBtn);
    expect(await screen.findByText(unavailable.unavailableTitle)).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: unavailable.unavailableDismiss }));
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByText(unavailable.unavailableTitle)).not.toBeInTheDocument());
    expect(document.activeElement).toBe(liveBtn);

    // Back by keyboard activation returns focus to the originating card.
    first.back.focus();
    fireEvent.click(first.back);
    await waitFor(() => expect(document.activeElement).toBe(first.card));

    // Portfolio site: also ships with neither URL (GitHub button dead-link).
    const p4 = content.projects.find((p) => p.id === 'portfolio-site')!;
    await openCard(p4.title);
    const githubBtn = within(dialog).getByRole('button', { name: new RegExp(`github.*${escapeRe(p4.title)}`, 'i') });
    fireEvent.click(githubBtn);
    expect(await screen.findByText(unavailable.unavailableTitle)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: unavailable.unavailableDismiss }));
    await waitFor(() => expect(screen.queryByText(unavailable.unavailableTitle)).not.toBeInTheDocument());
    expect(document.activeElement).toBe(githubBtn);
  });
});

describe('ticket 08 gate: accessible names across all v3 surfaces at once', () => {
  it('every button/link/input rendered with Experience PDF, project detail footer, feeds like/share and the social popover open has a non-empty accessible name; the PDF button is a focusable download link', async () => {
    await renderApp();
    fireEvent.click(dockButton('Experience'));
    const exp = await screen.findByRole('dialog', { name: /experience/i });
    const pdf = within(exp).getByRole('link', { name: content.copy.experience.downloadPdf });
    expect(pdf).toHaveAttribute('href', content.identity.resumePath);
    expect(pdf).toHaveAttribute('download');
    pdf.focus();
    expect(document.activeElement).toBe(pdf);

    fireEvent.click(dockButton('Feeds'));
    const feeds = await screen.findByRole('dialog', { name: /feeds/i });
    expect(within(feeds).getAllByRole('button', { name: /like|liked post:/i }).length).toBeGreaterThan(0);
    expect(within(feeds).getAllByRole('button', { name: /share post:/i }).length).toBeGreaterThan(0);

    fireEvent.click(dockButton('Projects'));
    const projects = await screen.findByRole('dialog', { name: /projects/i });
    // v4-01 supersedes the both-links gate: shipped projects have no URLs,
    // so the footer actions are named buttons (unavailable popover path).
    const shipped = content.projects[0];
    fireEvent.click(within(projects).getByRole('button', { name: new RegExp(`view project: ${escapeRe(shipped.title)}`, 'i') }));
    expect(within(projects).getByRole('button', { name: new RegExp(`view live.*${escapeRe(shipped.title)}`, 'i') })).toBeInTheDocument();
    expect(within(projects).getByRole('button', { name: new RegExp(`github.*${escapeRe(shipped.title)}`, 'i') })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /github \(dock\)/i }));
    expect(await screen.findByText(githubConfirmTitle())).toBeInTheDocument();

    const unnamed: string[] = [];
    for (const el of Array.from(document.querySelectorAll('button, a[href], input, textarea'))) {
      const name =
        el.getAttribute('aria-label')?.trim() ||
        (el as HTMLInputElement).labels?.[0]?.textContent?.trim() ||
        el.textContent?.trim();
      if (!name) unnamed.push(`${el.tagName.toLowerCase()} ${el.getAttribute('id') ?? ''}`);
    }
    expect(unnamed).toEqual([]);
  });
});

describe('ticket 08 gate: low-power disables desktop hover and keeps popover end-state identical', () => {
  it('low power (no reduced-motion): folder/entry hover is an identity transform, entry still opens, social popover still lands focus on Cancel and Esc returns it', async () => {
    setLowPower();
    reducedMotionFlag = false;
    await renderApp();
    const entry = screen.getByRole('button', { name: 'Open Projects' }) as HTMLElement;
    const over = new MouseEvent('pointerover', { bubbles: true, cancelable: true });
    Object.defineProperty(over, 'pointerType', { value: 'mouse' });
    fireEvent(entry, over);
    fireEvent.mouseEnter(entry);
    fireEvent.pointerDown(entry, { pointerType: 'mouse' });
    await new Promise((r) => setTimeout(r, 250));
    const t = entry.style.transform || '';
    const scale = t.match(/scale\(([\d.]+)\)/)?.[1];
    expect(scale === undefined || Math.abs(Number(scale) - 1) < 0.02, t).toBe(true);
    expect(t).not.toMatch(/translateY\(-[1-9]/);

    fireEvent.click(entry);
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();

    const trigger = screen.getByRole('button', { name: /github \(dock\)/i });
    fireEvent.click(trigger);
    expect(await screen.findByText(githubConfirmTitle())).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByText(githubConfirmTitle())).not.toBeInTheDocument());
    expect(document.activeElement).toBe(trigger);
  });
});

// --- Feeds component-level gate probes (keyboard + persistence + motion) ---

type IOCallback = (entries: Array<{ isIntersecting: boolean }>) => void;
let ioCallback: IOCallback | null = null;
class MockIntersectionObserver {
  constructor(cb: IOCallback) { ioCallback = cb; }
  observe() {}
  unobserve() {}
  disconnect() {}
}

function makePosts(n: number, prefix = 'gate'): FeedPost[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `${prefix}-${i + 1}`,
    imagePath: `/assets/feed-${(i % 3) + 1}.svg`,
    caption: `${prefix} fixture post ${i + 1}`,
    date: `2025-${String(12 - i).padStart(2, '0')}-15`,
    type: 'activities',
  }));
}

describe('ticket 08 gate: feeds keyboard like/share, reload persistence, skeleton + burst gating', () => {
  beforeEach(() => {
    ioCallback = null;
    Object.defineProperty(globalThis, 'IntersectionObserver', {
      configurable: true, writable: true, value: MockIntersectionObserver,
    });
  });

  it('focused like button toggles local state; focused share button copies link + toasts; like survives a remount (reload)', async () => {
    reducedMotionFlag = true;
    mockMatchMedia();
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    render(<FeedsWindow posts={makePosts(9)} />);

    const like = screen.getByRole('button', { name: /like post: gate fixture post 1/i });
    like.focus();
    expect(document.activeElement).toBe(like);
    fireEvent.click(like);
    expect(like).toHaveAttribute('aria-pressed', 'true');
    expect(like.textContent).toBe('Liked'); // local state only, no global count

    const shareBtn = screen.getByRole('button', { name: /share post: gate fixture post 1/i });
    shareBtn.focus();
    expect(document.activeElement).toBe(shareBtn);
    fireEvent.click(shareBtn);
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(`${window.location.origin}${window.location.pathname}?app=feeds&post=gate-1`));
    expect(await screen.findByText(content.copy.feeds.linkCopied)).toBeInTheDocument();

    // Reload = remount against the same localStorage.
    cleanup();
    mockMatchMedia();
    render(<FeedsWindow posts={makePosts(9)} />);
    const reliked = screen.getByRole('button', { name: /liked post: gate fixture post 1/i });
    expect(reliked).toHaveAttribute('aria-pressed', 'true');
    expect(reliked.textContent).toBe('Liked');
    // Per-post isolation: post 2 was never liked.
    expect(screen.getByRole('button', { name: /like post: gate fixture post 2/i })).toHaveAttribute('aria-pressed', 'false');
  });

  it('under reduced motion pagination appends instantly with no skeleton flash, and the stream loads to the end line', () => {
    reducedMotionFlag = true;
    mockMatchMedia();
    vi.useFakeTimers();
    render(<FeedsWindow posts={makePosts(9)} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
    act(() => ioCallback?.([{ isIntersecting: true }]));
    // Polish: local loads commit immediately, so the threshold-gated
    // skeleton never flashes (it only appears for genuinely slow loads).
    expect(screen.queryByRole('status', { name: content.copy.feeds.loadingPosts })).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(0));
    expect(screen.queryByRole('status', { name: content.copy.feeds.loadingPosts })).not.toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(8);
    act(() => ioCallback?.([{ isIntersecting: true }]));
    act(() => vi.advanceTimersByTime(0));
    expect(screen.getAllByRole('listitem')).toHaveLength(9);
    expect(screen.getByText(content.copy.feeds.endOfFeed)).toBeInTheDocument();
  });

  it('under low power (motion otherwise allowed) the double-tap heart burst is gated off but the post still likes', () => {
    setLowPower();
    reducedMotionFlag = false;
    mockMatchMedia();
    render(<FeedsWindow posts={makePosts(1, 'lpburst')} />);
    fireEvent.doubleClick(screen.getByRole('img', { name: /lpburst fixture post 1/i }));
    expect(screen.queryByRole('img', { name: new RegExp(`^${escapeRe(content.copy.feeds.heartBurstLabel)}$`, 'i') })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /liked post: lpburst fixture post 1/i })).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('ticket 08 gate: compact mobile pass', () => {
  it('fast boot -> About sheet -> grid -> terminal-in-sheet runs commands -> dock social popover clamped in viewport', async () => {
    mobileFlag = true;
    reducedMotionFlag = true;
    await renderApp();
    const aboutSheet = await screen.findByRole('dialog', { name: /about me/i });
    fireEvent.click(within(aboutSheet).getByRole('button', { name: /close about me/i }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    fireEvent.click(within(screen.getByTestId('mobile-home-grid')).getByRole('button', { name: /open terminal/i }));
    const sheet = await screen.findByRole('dialog', { name: /terminal/i });
    const input = within(sheet).getByLabelText(content.copy.terminal.inputLabel) as HTMLInputElement;
    input.focus();
    expect(document.activeElement).toBe(input);
    runTerminal(input, 'echo mobile-gate');
    expect(within(sheet).getByText('mobile-gate')).toBeInTheDocument();

    const trigger = screen.getByRole('button', { name: /github \(dock\)/i });
    fireEvent.click(trigger);
    expect(await screen.findByText(githubConfirmTitle())).toBeInTheDocument();
    const popover = screen.getByRole('dialog', { name: githubConfirmTitle() }) as HTMLElement;
    const left = parseFloat(popover.style.left || '0');
    expect(left).toBeGreaterThanOrEqual(8);
    expect(left).toBeLessThanOrEqual(375 - 8);
  });
});
