import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MenuBar } from './components/MenuBar';
import { MobileShell } from './components/MobileShell';
import { FeedsWindow, setFeedsScrollTarget, clearFeedsScrollTargetForTests } from './apps/FeedsWindow';
import {
  ProjectsWindow,
  resetProjectDetailViewStateForTests,
  setProjectsCardTarget,
} from './apps/ProjectsWindow';
import { content } from './content/content';
import { resetWeatherCacheForTests } from './os/weather';

let reducedMotion = true;
let innerWidth = 1280;

function mockEnvironment() {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true, writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-color-scheme: dark') ? false
        : query.includes('prefers-reduced-motion') ? reducedMotion
        : query.includes('max-width') ? innerWidth < 768
        : false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: innerWidth });
  Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: 800 });
  // jsdom has no scrollIntoView: stub it and record targets.
  (Element.prototype as unknown as { scrollIntoView: unknown }).scrollIntoView = vi.fn(function (this: Element) {
    ((globalThis as unknown as { __scrolledTo?: Element[] }).__scrolledTo ??= []).push(this);
  });
}

function stubFetchOk() {
  Object.defineProperty(globalThis, 'fetch', {
    configurable: true, writable: true,
    value: vi.fn(async () => ({
      ok: true,
      json: async () => ({
        current: { temperature_2m: 30, weather_code: 0 },
        daily: { temperature_2m_max: [33], temperature_2m_min: [26] },
      }),
    })),
  });
}

const scrolledTo = () => ((globalThis as unknown as { __scrolledTo?: Element[] }).__scrolledTo ?? []);

function renderMenuBar(overrides: Partial<Parameters<typeof MenuBar>[0]> = {}) {
  const onOpenApp = vi.fn();
  render(
    <MenuBar
      theme="light"
      onToggleTheme={vi.fn()}
      onAbout={vi.fn()}
      onRestart={vi.fn()}
      onShutdown={vi.fn()}
      onOpenApp={onOpenApp}
      {...overrides}
    />,
  );
  return onOpenApp;
}

const pill = () => screen.getByRole('button', { name: /island/i });
const panel = () => screen.queryByRole('dialog', { name: content.copy.island.panelLabel });

beforeEach(() => {
  reducedMotion = true;
  innerWidth = 1280;
  localStorage.clear();
  document.documentElement.className = '';
  delete document.documentElement.dataset.lowPower;
  (globalThis as unknown as { __scrolledTo?: Element[] }).__scrolledTo = [];
  resetWeatherCacheForTests();
  resetProjectDetailViewStateForTests();
  clearFeedsScrollTargetForTests();
  mockEnvironment();
  stubFetchOk();
  // jsdom rects are all zero; give the pill a plausible rect for anchoring math.
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    if (this.dataset?.testid === 'menu-clock' || this.getAttribute('aria-expanded') !== null && /island/i.test(this.getAttribute('aria-label') ?? '')) {
      return { x: 1100, y: 4, left: 1100, top: 4, right: 1240, bottom: 32, width: 140, height: 28, toJSON: () => ({}) } as DOMRect;
    }
    return { x: 0, y: 0, left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON: () => ({}) } as DOMRect;
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  delete document.documentElement.dataset.lowPower;
  // @ts-expect-error cleanup stub
  delete globalThis.fetch;
});

describe('island pill trigger (MenuBar)', () => {
  it('clock is a pill button: accessible name includes clock text + island label, aria-expanded toggling', async () => {
    renderMenuBar();
    const p = pill();
    expect(p.textContent).toMatch(/\d/); // clock text present
    expect(p).toHaveAttribute('aria-expanded', 'false');
    expect(panel()).not.toBeInTheDocument();
    fireEvent.click(p);
    expect(await screen.findByRole('dialog', { name: content.copy.island.panelLabel })).toBeInTheDocument();
    expect(p).toHaveAttribute('aria-expanded', 'true');
    // Pill toggle closes.
    fireEvent.click(p);
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
    expect(p).toHaveAttribute('aria-expanded', 'false');
  });

  it('focus moves into the panel on open and returns to the pill on Esc close', async () => {
    renderMenuBar();
    const p = pill();
    p.focus();
    fireEvent.click(p);
    const dlg = await screen.findByRole('dialog', { name: content.copy.island.panelLabel });
    await waitFor(() => expect(dlg.contains(document.activeElement)).toBe(true));
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
    expect(document.activeElement).toBe(p);
  });

  it('outside pointerdown closes and returns focus to the pill', async () => {
    renderMenuBar();
    const p = pill();
    fireEvent.click(p);
    await screen.findByRole('dialog', { name: content.copy.island.panelLabel });
    fireEvent.pointerDown(document.body);
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
    expect(document.activeElement).toBe(p);
  });

  it('reduced motion: panel appears instantly (motion-disabled end state, no spring)', async () => {
    reducedMotion = true;
    mockEnvironment();
    renderMenuBar();
    fireEvent.click(pill());
    const dlg = await screen.findByRole('dialog', { name: content.copy.island.panelLabel });
    expect(dlg).toHaveAttribute('data-motion-disabled', 'true');
  });

  it('non-reduced motion: panel still mounts with motion enabled', async () => {
    reducedMotion = false;
    mockEnvironment();
    renderMenuBar();
    fireEvent.click(pill());
    const dlg = await screen.findByRole('dialog', { name: content.copy.island.panelLabel });
    expect(dlg).toHaveAttribute('data-motion-disabled', 'false');
  });

  it('activity launch closes the island (project row) and dispatches the app open', async () => {
    const onOpenApp = renderMenuBar();
    fireEvent.click(pill());
    await screen.findByRole('dialog', { name: content.copy.island.panelLabel });
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`project: ${content.projects[0].title}`, 'i') }));
    await waitFor(() => expect(panel()).not.toBeInTheDocument());
    expect(onOpenApp).toHaveBeenCalledWith('projects');
  });

  it('blocked when islandEnabled is false (non-desktop power phase gating): pill does not open', async () => {
    renderMenuBar({ islandEnabled: false });
    fireEvent.click(pill());
    expect(panel()).not.toBeInTheDocument();
    expect(pill()).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('mobile island reachability (MobileShell home header)', () => {
  it('pill on the mobile home header opens a reachable panel', async () => {
    innerWidth = 375;
    mockEnvironment();
    const onOpenApp = vi.fn();
    render(
      <MobileShell
        theme="light"
        onToggleTheme={vi.fn()}
        activeApp={null}
        onOpenApp={onOpenApp}
        onCloseSheet={vi.fn()}
        renderAppContent={() => null}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /island/i }));
    const dlg = await screen.findByRole('dialog', { name: content.copy.island.panelLabel });
    expect(dlg).toBeInTheDocument();
    // Modules stack and are reachable by tap on mobile.
    expect(screen.getByRole('heading', { name: content.copy.island.calendarHeading })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: content.copy.island.activitiesHeading })).toBeInTheDocument();
  });
});

describe('Feeds scroll-target seam', () => {
  it('setFeedsScrollTarget expands the feed to the target post and scrolls it into view on mount', async () => {
    const posts = content.feedPosts;
    const target = posts[posts.length - 1]; // beyond the first batch of 4
    setFeedsScrollTarget(target.id);
    render(<FeedsWindow posts={posts} />);
    // Target rendered despite pagination (batch expanded to include it).
    expect(await screen.findByText(target.caption)).toBeInTheDocument();
    await waitFor(() => expect(scrolledTo().length).toBeGreaterThan(0));
    const el = scrolledTo()[scrolledTo().length - 1];
    expect(el.getAttribute('data-feed-post-id')).toBe(target.id);
  });

  it('target arriving while mounted (island launch to an already-open Feeds) scrolls + highlights', async () => {
    Object.defineProperty(globalThis, 'IntersectionObserver', {
      configurable: true, writable: true,
      value: class { observe() {} unobserve() {} disconnect() {} },
    });
    render(<FeedsWindow posts={[...content.feedPosts]} />);
    const target = content.feedPosts[1];
    setFeedsScrollTarget(target.id);
    await waitFor(() => expect(scrolledTo().some((el) => el.getAttribute('data-feed-post-id') === target.id)).toBe(true));
  });

  it('clearing the target for tests stops stale scrolling', () => {
    clearFeedsScrollTargetForTests();
    render(<FeedsWindow posts={[...content.feedPosts]} />);
    expect(scrolledTo()).toHaveLength(0);
  });
});

describe('Projects card-target seam', () => {
  it('setProjectsCardTarget scrolls the card into view WITHOUT opening its detail', async () => {
    const target = content.projects[1];
    setProjectsCardTarget(target.id);
    render(<ProjectsWindow />);
    await waitFor(() => expect(scrolledTo().some((el) => el.getAttribute('data-project-card-id') === target.id)).toBe(true));
    // List still shows (no detail auto-opened).
    expect(screen.getByRole('heading', { name: target.title, level: 3 })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: new RegExp(target.title, 'i') })).not.toBeInTheDocument();
  });

  it('target while a detail is open returns to the list at the target card (detail not auto-opened)', async () => {
    render(<ProjectsWindow />);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`view project: ${content.projects[0].title}`, 'i') }));
    expect(screen.getByRole('button', { name: /back to projects/i })).toBeInTheDocument();
    setProjectsCardTarget(content.projects[2].id);
    await waitFor(() => expect(screen.queryByRole('button', { name: /back to projects/i })).not.toBeInTheDocument());
    await waitFor(() => expect(scrolledTo().some((el) => el.getAttribute('data-project-card-id') === content.projects[2].id)).toBe(true));
  });
});
