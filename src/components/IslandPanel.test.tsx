import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { IslandPanel } from './IslandPanel';
import { content } from '../content/content';
import { resetWeatherCacheForTests } from '../os/weather';
import { resetProjectDetailViewStateForTests, currentProjectsCardTarget } from '../apps/ProjectsWindow';
import { clearFeedsScrollTargetForTests } from '../apps/FeedsWindow';

const copy = content.copy.island;
// Wed Feb 11 2026 (local noon to avoid TZ edges)
const NOW = new Date(2026, 1, 11, 12, 0, 0);

function stubFetchOk() {
  const fn = vi.fn(async () => ({
    ok: true,
    json: async () => ({
      current: { temperature_2m: 31.4, weather_code: 2 },
      daily: { temperature_2m_max: [34.2], temperature_2m_min: [25.8] },
    }),
  }));
  Object.defineProperty(globalThis, 'fetch', { configurable: true, writable: true, value: fn });
  return fn;
}

beforeEach(() => {
  resetWeatherCacheForTests();
  resetProjectDetailViewStateForTests();
  clearFeedsScrollTargetForTests();
});
afterEach(() => {
  cleanup();
  resetWeatherCacheForTests();
  // @ts-expect-error cleanup stub
  delete globalThis.fetch;
  vi.restoreAllMocks();
});

describe('IslandPanel calendar', () => {
  it('week strip shows Mon..Sun of current week, today marked, clicking a day shows its full date line', () => {
    stubFetchOk();
    render(<IslandPanel now={NOW} onOpenApp={vi.fn()} onClose={vi.fn()} />);
    // Weekday letters + day numbers for Feb 9..15 2026 present as day buttons.
    for (const dayNum of [9, 10, 11, 12, 13, 14, 15]) {
      expect(screen.getByRole('button', { name: new RegExp(`february ${dayNum}, 2026`, 'i') })).toBeInTheDocument();
    }
    // Today (Wed Feb 11) is the initially selected day: full-date line shown.
    expect(screen.getByText(/wednesday, february 11, 2026/i)).toBeInTheDocument();
    // Clicking another day updates the selected-day line.
    fireEvent.click(screen.getByRole('button', { name: /february 13, 2026/i }));
    expect(screen.getByText(/friday, february 13, 2026/i)).toBeInTheDocument();
  });

  it('expands to month grid with heading, prev/next navigation across month+year bounds, today kept', () => {
    stubFetchOk();
    render(<IslandPanel now={NOW} onOpenApp={vi.fn()} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: copy.expandCalendarLabel }));
    expect(screen.getByRole('heading', { name: /february 2026/i })).toBeInTheDocument();
    // Out-of-month leading day (Mon Jan 26 2026) visible in grid.
    expect(screen.getByRole('button', { name: /january 26, 2026/i })).toBeInTheDocument();
    // Previous month -> January 2026; next twice -> March 2026.
    fireEvent.click(screen.getByRole('button', { name: copy.previousMonthLabel }));
    expect(screen.getByRole('heading', { name: /january 2026/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: copy.nextMonthLabel }));
    fireEvent.click(screen.getByRole('button', { name: copy.nextMonthLabel }));
    expect(screen.getByRole('heading', { name: /march 2026/i })).toBeInTheDocument();
    // Back to February: today (11) present again.
    fireEvent.click(screen.getByRole('button', { name: copy.previousMonthLabel }));
    expect(screen.getByRole('button', { name: /february 11, 2026/i })).toBeInTheDocument();
    // Collapse returns to week strip.
    fireEvent.click(screen.getByRole('button', { name: copy.collapseCalendarLabel }));
    expect(screen.queryByRole('heading', { name: /february 2026/i })).not.toBeInTheDocument();
  });
});

describe('IslandPanel weather', () => {
  it('success: shows fetched temp, condition label and hi/lo', async () => {
    stubFetchOk();
    render(<IslandPanel now={NOW} onOpenApp={vi.fn()} onClose={vi.fn()} />);
    expect(await screen.findByText(/31\.4°/)).toBeInTheDocument();
    expect(screen.getByText(copy.weatherCodes.partlyCloudy)).toBeInTheDocument();
    expect(screen.getByText(/34\.2°/)).toBeInTheDocument();
    expect(screen.getByText(/25\.8°/)).toBeInTheDocument();
  });

  it('error: shows content placeholder temp/condition/hi-lo and never throws', async () => {
    Object.defineProperty(globalThis, 'fetch', {
      configurable: true, writable: true,
      value: vi.fn(async () => { throw new Error('offline'); }),
    });
    render(<IslandPanel now={NOW} onOpenApp={vi.fn()} onClose={vi.fn()} />);
    expect(await screen.findByText(copy.weatherPlaceholderCondition)).toBeInTheDocument();
    expect(screen.getByText(copy.weatherPlaceholderTemp)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(copy.weatherPlaceholderHigh))).toBeInTheDocument();
    expect(screen.getByText(new RegExp(copy.weatherPlaceholderLow))).toBeInTheDocument();
  });

  it('pending fetch shows the loading status (skeleton seam)', () => {
    Object.defineProperty(globalThis, 'fetch', {
      configurable: true, writable: true,
      value: vi.fn(() => new Promise(() => {})),
    });
    render(<IslandPanel now={NOW} onOpenApp={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByRole('status', { name: copy.weatherLoading })).toBeInTheDocument();
  });

  it('cache: remount after success does not refetch within the session', async () => {
    const fetchFn = stubFetchOk();
    const first = render(<IslandPanel now={NOW} onOpenApp={vi.fn()} onClose={vi.fn()} />);
    await screen.findByText(/31\.4°/);
    first.unmount();
    render(<IslandPanel now={NOW} onOpenApp={vi.fn()} onClose={vi.fn()} />);
    expect(await screen.findByText(/31\.4°/)).toBeInTheDocument();
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
});

describe('IslandPanel activities', () => {
  it('renders the FIRST 3 stored feed posts (newest-first) in order, first experience, and ALL projects', () => {
    stubFetchOk();
    render(<IslandPanel now={NOW} onOpenApp={vi.fn()} onClose={vi.fn()} />);
    // Content stores posts newest-first: latest = first stored entries.
    const expectedPosts = content.feedPosts.slice(0, 3);
    const feedRows = screen.getAllByRole('button', { name: /feed post:/i });
    expect(feedRows).toHaveLength(3);
    // First activity row is the newest post (first stored).
    expect(feedRows[0].textContent).toContain(expectedPosts[0].caption.slice(0, 20));
    for (const post of expectedPosts) {
      const escaped = post.caption.slice(0, 20).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      expect(screen.getByRole('button', { name: new RegExp(`^Feed post: ${escaped}`, 'i') })).toBeInTheDocument();
    }
    // The 4th stored post is beyond the latest-3 window: not an activity row.
    const fourth = content.feedPosts[3].caption.slice(0, 20).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    expect(screen.queryByRole('button', { name: new RegExp(`^Feed post: ${fourth}`, 'i') })).not.toBeInTheDocument();
    const exp = content.experience.experience[0];
    expect(screen.getByRole('button', { name: new RegExp(`${exp.role}`, 'i') })).toBeInTheDocument();
    expect(screen.getByText(new RegExp(exp.organization, 'i'))).toBeInTheDocument();
    // ALL projects are activities now (panel scrolls if needed).
    for (const p of content.projects) {
      expect(screen.getByRole('button', { name: new RegExp(`project: ${p.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i') })).toBeInTheDocument();
    }
    expect(screen.getAllByRole('button', { name: /project:/i })).toHaveLength(content.projects.length);
  });

  it('feed row click: closes island first, then opens Feeds (target seam exercised in island-v4 integration)', async () => {
    stubFetchOk();
    const onOpenApp = vi.fn();
    const onClose = vi.fn();
    render(<IslandPanel now={NOW} onOpenApp={onOpenApp} onClose={onClose} />);
    const post = content.feedPosts[0];
    fireEvent.click(screen.getByRole('button', { name: new RegExp(post.caption.slice(0, 24).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }));
    expect(onClose).toHaveBeenCalled();
    expect(onClose.mock.invocationCallOrder[0]).toBeLessThan(onOpenApp.mock.invocationCallOrder[0]);
    await waitFor(() => expect(onOpenApp).toHaveBeenCalledWith('feeds'));
  });

  it('project row click: closes then opens Projects', () => {
    stubFetchOk();
    const onOpenApp = vi.fn();
    const onClose = vi.fn();
    render(<IslandPanel now={NOW} onOpenApp={onOpenApp} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(content.projects[1].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }));
    expect(onClose).toHaveBeenCalled();
    expect(onOpenApp).toHaveBeenCalledWith('projects');
  });

  it('experience row click: closes then opens Experience', () => {
    stubFetchOk();
    const onOpenApp = vi.fn();
    const onClose = vi.fn();
    render(<IslandPanel now={NOW} onOpenApp={onOpenApp} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(content.experience.experience[0].role, 'i') }));
    expect(onClose).toHaveBeenCalled();
    expect(onOpenApp).toHaveBeenCalledWith('experience');
  });
});

describe('IslandPanel now rows', () => {
  it('shows currently learning (first in-progress certification) and the latest project from content', () => {
    stubFetchOk();
    render(<IslandPanel now={NOW} onOpenApp={vi.fn()} onClose={vi.fn()} />);
    const cert = content.experience.certifications.find((c) => c.inProgress);
    expect(cert).toBeDefined();
    expect(screen.getByText(copy.currentlyLearningHeading)).toBeInTheDocument();
    expect(screen.getByText(cert?.title as string)).toBeInTheDocument();
    expect(screen.getByText(copy.latestProjectHeading)).toBeInTheDocument();
    expect(screen.getAllByText(content.projects[0].title).length).toBeGreaterThan(0);
  });

  it('currently-learning row closes the island then opens Experience', () => {
    stubFetchOk();
    const onOpenApp = vi.fn();
    const onClose = vi.fn();
    render(<IslandPanel now={NOW} onOpenApp={onOpenApp} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(copy.currentlyLearningHeading, 'i') }));
    expect(onClose).toHaveBeenCalled();
    expect(onClose.mock.invocationCallOrder[0]).toBeLessThan(onOpenApp.mock.invocationCallOrder[0]);
    expect(onOpenApp).toHaveBeenCalledWith('experience');
  });

  it('latest-project row closes the island, targets that project card, then opens Projects', () => {
    stubFetchOk();
    const onOpenApp = vi.fn();
    const onClose = vi.fn();
    render(<IslandPanel now={NOW} onOpenApp={onOpenApp} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(copy.latestProjectHeading, 'i') }));
    expect(onClose).toHaveBeenCalled();
    expect(onOpenApp).toHaveBeenCalledWith('projects');
    expect(currentProjectsCardTarget()?.projectId).toBe(content.projects[0].id);
  });
});
