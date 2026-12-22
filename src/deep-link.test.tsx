import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';
import { content } from './content/content';
import { resetProjectDetailViewStateForTests } from './apps/ProjectsWindow';
import { clearFeedsScrollTargetForTests } from './apps/FeedsWindow';
import { resetAppLocationForTests } from './os/appLocation';

/**
 * v5 ticket 06 integration seam: a deep link opens the target app/item
 * without the lock screen, and in-app navigation keeps the URL in sync
 * without a reload. The pure parse/serialize/fallback logic is covered in
 * src/os/deepLink.test.ts; this file only checks the thin shell wiring.
 */

function mockMatchMedia({ mobile = false }: { mobile?: boolean } = {}) {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: mobile ? 375 : 1280,
  });
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-reduced-motion') || (mobile && query.includes('max-width')),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

function visit(search: string) {
  window.history.replaceState({}, '', `/${search}`);
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  mockMatchMedia();
  resetProjectDetailViewStateForTests();
  clearFeedsScrollTargetForTests();
  resetAppLocationForTests();
});

afterEach(() => {
  cleanup();
  visit('');
});

describe('deep-link router (shell integration)', () => {
  it('a projects link opens Projects on the named project without the lock screen', async () => {
    const project = content.projects[0];
    visit(`?app=projects&project=${project.id}`);
    render(<App />);
    expect(
      await screen.findByRole('region', { name: `${project.title} project detail` }),
    ).toBeInTheDocument();
    expect(screen.queryByTestId('lock-screen')).not.toBeInTheDocument();
    // The deep link focuses the opened detail so keyboard users land there.
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('button', { name: /back to projects/i })),
    );
  });

  it('a feeds link opens Feeds at the named post, loading past the first batch', async () => {
    // Index past FEED_PAGE_SIZE proves the router targeted the post: only the
    // scroll-target seam expands the initial batch to include it.
    const target = content.feedPosts[5];
    visit(`?app=feeds&post=${target.id}`);
    render(<App />);
    expect(await screen.findByRole('region', { name: content.copy.feeds.feedPostsLabel })).toBeInTheDocument();
    await waitFor(() =>
      expect(document.querySelector(`[data-feed-post-id="${target.id}"]`)).not.toBeNull(),
    );
  });

  it('a generic app link opens that app default view', async () => {
    visit('?app=contact');
    render(<App />);
    expect(await screen.findByRole('dialog', { name: /contact/i })).toBeInTheDocument();
  });

  it('on mobile the same link opens the target app sheet', async () => {
    mockMatchMedia({ mobile: true });
    const project = content.projects[0];
    visit(`?app=projects&project=${project.id}`);
    render(<App />);
    expect(
      await screen.findByRole('region', { name: `${project.title} project detail` }),
    ).toBeInTheDocument();
    expect(screen.queryByTestId('lock-screen')).not.toBeInTheDocument();
  });

  it('a stale project id falls back to the Projects list', async () => {
    visit('?app=projects&project=no-such-project');
    render(<App />);
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /project detail/ })).not.toBeInTheDocument();
  });

  it('deep links to the deleted shortener ids fall back to their app defaults (wm-03)', async () => {
    visit('?app=projects&project=serverless-url-shortener');
    render(<App />);
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /project detail/ })).not.toBeInTheDocument();
    expect(screen.queryByText('Serverless URL Shortener')).not.toBeInTheDocument();
  });

  it('a deep link to the deleted shortener feed post falls back to the Feeds list (wm-03)', async () => {
    visit('?app=feeds&post=project-serverless-url-shortener');
    render(<App />);
    expect(await screen.findByRole('region', { name: content.copy.feeds.feedPostsLabel })).toBeInTheDocument();
    expect(document.querySelector('[data-feed-post-id="project-serverless-url-shortener"]')).toBeNull();
  });

  it('an unknown app falls back to the normal lock-screen entry', async () => {
    visit('?app=no-such-app');
    render(<App />);
    expect(await screen.findByTestId('lock-screen')).toBeInTheDocument();
  });

  it('opening a project detail puts project= in the URL, and Back removes it', async () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('lock-screen'));
    await waitFor(() => expect(screen.queryByTestId('lock-screen')).not.toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    await screen.findByRole('dialog', { name: /projects/i });
    const project = content.projects[0];
    fireEvent.click(screen.getByRole('button', { name: content.copy.projects.viewProjectLabel.replace('{title}', project.title) }));
    await waitFor(() => expect(window.location.search).toBe(`?app=projects&project=${project.id}`));

    fireEvent.click(screen.getByRole('button', { name: /back to projects/i }));
    await waitFor(() => expect(window.location.search).toBe('?app=projects'));
  });

  it('opening a feed post from the island puts post= in the URL', async () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('lock-screen'));
    await waitFor(() => expect(screen.queryByTestId('lock-screen')).not.toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: /island/i }));
    await screen.findByRole('dialog', { name: content.copy.island.panelLabel });
    const post = content.feedPosts[0];
    fireEvent.click(screen.getByRole('button', { name: new RegExp(post.caption.trim().slice(0, 24), 'i') }));
    await waitFor(() => expect(window.location.search).toBe(`?app=feeds&post=${post.id}`));
  });

  it('opening apps from the desktop updates the URL without a reload', async () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('lock-screen'));
    await waitFor(() => expect(screen.queryByTestId('lock-screen')).not.toBeInTheDocument());
    const historyLength = window.history.length;

    fireEvent.click(screen.getByRole('button', { name: /open projects/i }));
    await waitFor(() => expect(window.location.search).toBe('?app=projects'));

    fireEvent.click(screen.getByRole('button', { name: /open feeds/i }));
    await waitFor(() => expect(window.location.search).toBe('?app=feeds'));

    expect(window.history.length).toBe(historyLength);
  });
});
