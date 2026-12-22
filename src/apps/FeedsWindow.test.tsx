import { describe, expect, it, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, within, act, waitFor } from '@testing-library/react';
import { FeedsWindow, FEED_COVER_ASPECT_RATIO, FEED_LIKES_STORAGE_KEY } from './FeedsWindow';
import { SLIDE_ASPECT_RATIO } from '../components/ImageCarousel';
import App from '../App';
import { content, type FeedPost, type FeedPostType } from '../content/content';

// v3-06 supersedes the v1 grid + post-detail UI: the stream renders batches
// of 4 with a sentinel, like/share actions and persisted likes. Seams used
// (all public UI): the scroll region, post images, Like/Share buttons, the
// IntersectionObserver callback captured by a mock, fake timers for the
// skeleton delay, and navigator.share / clipboard mocks.

let reducedMotion = true;

function mockMatchMedia() {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-color-scheme: dark')
        ? false
        : query.includes('prefers-reduced-motion')
          ? reducedMotion
          : false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

// IntersectionObserver mock: captures the latest callback so tests can fire
// the sentinel the way a browser would when it scrolls into view.
type IOCallback = (entries: Array<{ isIntersecting: boolean }>) => void;
let ioCallback: IOCallback | null = null;
class MockIntersectionObserver {
  constructor(cb: IOCallback) {
    ioCallback = cb;
  }
  observe() {}
  unobserve() {}
  disconnect() {}
}
function triggerSentinel() {
  if (!ioCallback) throw new Error('no IntersectionObserver registered');
  act(() => ioCallback?.([{ isIntersecting: true }]));
}

function makePosts(n: number, prefix = 'p'): FeedPost[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `${prefix}-${i + 1}`,
    cover: { kind: 'topic', title: `${prefix} cover ${i + 1}` },
    caption: `${prefix} fixture post ${i + 1}`,
    date: `2025-${String(12 - i).padStart(2, '0')}-15`,
    type: 'activities',
  }));
}

const scrollRegion = () => screen.getByRole('region', { name: /feed posts/i });
const postList = () => screen.queryAllByRole('listitem').length;

function stubNavigatorShare(impl: (data: unknown) => Promise<void>) {
  const share = vi.fn(impl);
  Object.defineProperty(navigator, 'share', { configurable: true, value: share });
  return share;
}
function stubClipboard(impl: (text: string) => Promise<void>) {
  const writeText = vi.fn(impl);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  return writeText;
}

beforeEach(() => {
  vi.useRealTimers();
  reducedMotion = true;
  localStorage.clear();
  document.documentElement.className = '';
  mockMatchMedia();
  ioCallback = null;
  Object.defineProperty(globalThis, 'IntersectionObserver', {
    configurable: true,
    writable: true,
    value: MockIntersectionObserver,
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  // @ts-expect-error test cleanup of stubbed navigator members
  delete navigator.share;
  // @ts-expect-error test cleanup of stubbed navigator members
  delete navigator.clipboard;
});

describe('Feeds stream (v3-06: header + first batch)', () => {
  it('shows profile header with post count derived from total content posts', () => {
    render(<FeedsWindow posts={makePosts(9)} />);
    const avatar = screen.getByRole('img', { name: new RegExp(content.identity.name) });
    expect(avatar).toHaveAttribute('src', content.identity.avatar3dPath);
    expect(screen.getAllByText(content.identity.name).length).toBeGreaterThan(0);
    expect(screen.getByText(content.identity.role)).toBeInTheDocument();
    expect(screen.getByText(/9\s+posts/i)).toBeInTheDocument();
  });

  it('renders only the first batch of 4 in content order, with dates, and no end line yet', () => {
    render(<FeedsWindow posts={makePosts(9)} />);
    expect(postList()).toBe(4);
    expect(screen.getByText('p fixture post 1')).toBeInTheDocument();
    expect(screen.getByText('p fixture post 4')).toBeInTheDocument();
    const list = screen.getByRole('list', { name: /feed posts/i });
    expect(within(list).queryByText('p fixture post 5')).not.toBeInTheDocument();
    expect(screen.getByText('Dec 15, 2025')).toBeInTheDocument();
    expect(document.querySelector('time[dateTime="2025-12-15"]')).not.toBeNull();
    expect(screen.queryByText(/all caught up/i)).not.toBeInTheDocument();
    // Default (no props) renders the first batch of the real content entries.
    cleanup();
    render(<FeedsWindow />);
    expect(postList()).toBe(4);
    expect(screen.getByText(content.feedPosts[0].caption)).toBeInTheDocument();
    expect(within(screen.getByRole('list', { name: /feed posts/i })).queryByText(content.feedPosts[4].caption)).not.toBeInTheDocument();
    expect(screen.getByText(new RegExp(`${content.feedPosts.length}\\s+posts`, 'i'))).toBeInTheDocument();
  });
});

describe('Feeds stream (v3-06: pagination)', () => {
  it('sentinel trigger loads +4 per batch until exhausted, then the end line (no skeleton flash for instant local loads)', () => {
    vi.useFakeTimers();
    render(<FeedsWindow posts={makePosts(9)} />);
    expect(postList()).toBe(4);

    triggerSentinel();
    // Polish: local data appends immediately; the skeleton is threshold-gated
    // (only shown if a load stays pending past the threshold), so no flash.
    expect(screen.queryByText(/loading more posts/i)).not.toBeInTheDocument();
    expect(postList()).toBe(4);

    act(() => vi.advanceTimersByTime(0));
    expect(postList()).toBe(8);
    expect(screen.queryByText(/loading more posts/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/all caught up/i)).not.toBeInTheDocument();

    triggerSentinel();
    expect(screen.queryByText(/loading more posts/i)).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(0));
    expect(postList()).toBe(9);
    expect(screen.getByText('p fixture post 9')).toBeInTheDocument();
    expect(screen.getByText(/all caught up/i)).toBeInTheDocument();

    // Further sentinel triggers are no-ops once exhausted.
    triggerSentinel();
    act(() => vi.advanceTimersByTime(600));
    expect(postList()).toBe(9);
  });

  it('falls back to scroll events when IntersectionObserver is unsupported', () => {
    vi.useFakeTimers();
    Object.defineProperty(globalThis, 'IntersectionObserver', {
      configurable: true,
      writable: true,
      value: undefined,
    });
    render(<FeedsWindow posts={makePosts(9)} />);
    expect(postList()).toBe(4);
    fireEvent.scroll(scrollRegion());
    expect(screen.queryByText(/loading more posts/i)).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(0));
    expect(postList()).toBe(8);
  });

  it('a feed with fewer than 4 posts renders all of them plus the end line', () => {
    render(<FeedsWindow posts={makePosts(2)} />);
    expect(postList()).toBe(2);
    expect(screen.getByText(/all caught up/i)).toBeInTheDocument();
    expect(screen.getByText(/2\s+posts/i)).toBeInTheDocument();
  });

  it('a single-post feed renders it with the end line', () => {
    render(<FeedsWindow posts={makePosts(1)} />);
    expect(postList()).toBe(1);
    expect(screen.getByText(/1\s+posts/i)).toBeInTheDocument();
    expect(screen.getByText(/all caught up/i)).toBeInTheDocument();
  });

  it('empty feed renders header, empty state, no end line, no crash', () => {
    render(<FeedsWindow posts={[]} />);
    expect(screen.getByText('0 posts')).toBeInTheDocument();
    expect(screen.getByText(/no posts yet/i)).toBeInTheDocument();
    expect(screen.queryByText(/all caught up/i)).not.toBeInTheDocument();
    expect(postList()).toBe(0);
  });
});

describe('Feeds stream (v3-06: like)', () => {
  it('heart button toggles local liked state with no fabricated count, isolated per post', () => {
    render(<FeedsWindow posts={makePosts(3, 'like')} />);
    const likeFirst = screen.getByRole('button', { name: /like post: like fixture post 1/i });
    const likeSecond = screen.getByRole('button', { name: /like post: like fixture post 2/i });
    expect(likeFirst).toHaveAttribute('aria-pressed', 'false');
    // v5-01: the heart reports the visitor's own state, never a global number.
    expect(likeFirst.textContent).toBe('Like');
    expect(likeSecond.textContent).toBe('Like');

    fireEvent.click(likeFirst);
    const likedFirst = screen.getByRole('button', { name: /liked post: like fixture post 1/i });
    expect(likedFirst).toHaveAttribute('aria-pressed', 'true');
    expect(likedFirst.textContent).toBe('Liked');
    // Isolation: the other post is untouched.
    expect(screen.getByRole('button', { name: /like post: like fixture post 2/i })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    fireEvent.click(screen.getByRole('button', { name: /liked post: like fixture post 1/i }));
    const backAgain = screen.getByRole('button', { name: /like post: like fixture post 1/i });
    expect(backAgain).toHaveAttribute('aria-pressed', 'false');
    expect(backAgain.textContent).toBe('Like');
  });

  it('likes persist across remount via localStorage', () => {
    render(<FeedsWindow posts={makePosts(2, 'persist')} />);
    fireEvent.click(screen.getByRole('button', { name: /like post: persist fixture post 2/i }));
    expect(JSON.parse(localStorage.getItem(FEED_LIKES_STORAGE_KEY) ?? 'null')).toEqual(['persist-2']);

    cleanup();
    render(<FeedsWindow posts={makePosts(2, 'persist')} />);
    const liked = screen.getByRole('button', { name: /liked post: persist fixture post 2/i });
    expect(liked).toHaveAttribute('aria-pressed', 'true');
    expect(liked.textContent).toBe('Liked');
    expect(screen.getByRole('button', { name: /like post: persist fixture post 1/i })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('corrupted or absent stored likes degrade to unliked', () => {
    localStorage.setItem(FEED_LIKES_STORAGE_KEY, 'not-json{{{');
    render(<FeedsWindow posts={makePosts(1, 'corrupt')} />);
    expect(screen.getByRole('button', { name: /like post: corrupt fixture post 1/i })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    cleanup();
    localStorage.setItem(FEED_LIKES_STORAGE_KEY, JSON.stringify({ liked: 'persist-2' }));
    render(<FeedsWindow posts={makePosts(1, 'corrupt')} />);
    expect(screen.getByRole('button', { name: /like post: corrupt fixture post 1/i })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('storage exceptions (private mode) degrade to unliked and do not crash', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    render(<FeedsWindow posts={makePosts(1, 'privmode')} />);
    expect(screen.getByRole('button', { name: /like post: privmode fixture post 1/i })).toBeInTheDocument();
    // Toggling still works in-memory even though persistence fails.
    fireEvent.click(screen.getByRole('button', { name: /like post: privmode fixture post 1/i }));
    expect(screen.getByRole('button', { name: /liked post: privmode fixture post 1/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('double-clicking the image bursts a heart and likes when unliked; a second double-click never unlikes', () => {
    reducedMotion = false;
    mockMatchMedia();
    vi.useFakeTimers();
    render(<FeedsWindow posts={makePosts(2, 'burst')} />);
    const img = screen.getByRole('img', { name: /burst fixture post 1/i });
    fireEvent.doubleClick(img);
    expect(screen.getByRole('img', { name: /^liked$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /liked post: burst fixture post 1/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    act(() => vi.advanceTimersByTime(700));
    expect(screen.queryByRole('img', { name: /^liked$/i })).not.toBeInTheDocument();

    fireEvent.doubleClick(screen.getByRole('img', { name: /burst fixture post 1/i }));
    const still = screen.getByRole('button', { name: /liked post: burst fixture post 1/i });
    expect(still).toHaveAttribute('aria-pressed', 'true');
    expect(still.textContent).toBe('Liked'); // never unliked, never double-counted
  });

  it('with reduced motion the burst is gated off but double-click still likes', () => {
    render(<FeedsWindow posts={makePosts(1, 'calm')} />);
    fireEvent.doubleClick(screen.getByRole('img', { name: /calm fixture post 1/i }));
    expect(screen.queryByRole('img', { name: /^liked$/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /liked post: calm fixture post 1/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});

describe('Feeds stream (v3-06: share)', () => {
  it('uses navigator.share with title/text/post-anchor url when available', async () => {
    const share = stubNavigatorShare(() => Promise.resolve());
    const writeText = stubClipboard(() => Promise.resolve());
    render(<FeedsWindow posts={makePosts(2, 'share')} />);
    fireEvent.click(screen.getByRole('button', { name: /share post: share fixture post 1/i }));
    await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
    expect(share).toHaveBeenCalledWith({
      title: `Post by ${content.identity.name}`,
      text: 'share fixture post 1',
      url: `${window.location.origin}${window.location.pathname}?app=feeds&post=share-1`,
    });
    expect(writeText).not.toHaveBeenCalled();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('share cancel (AbortError) is silent: no toast, no clipboard fallback', async () => {
    const abort = new Error('user cancelled');
    abort.name = 'AbortError';
    stubNavigatorShare(() => Promise.reject(abort));
    const writeText = stubClipboard(() => Promise.resolve());
    render(<FeedsWindow posts={makePosts(1, 'abort')} />);
    fireEvent.click(screen.getByRole('button', { name: /share post: abort fixture post 1/i }));
    await waitFor(() => expect(writeText).not.toHaveBeenCalled());
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('without navigator.share, copies the post anchor link and toasts "Link copied"', async () => {
    const writeText = stubClipboard(() => Promise.resolve());
    render(<FeedsWindow posts={makePosts(1, 'copy')} />);
    fireEvent.click(screen.getByRole('button', { name: /share post: copy fixture post 1/i }));
    const toast = await screen.findByRole('status');
    expect(toast).toHaveTextContent('Link copied');
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}${window.location.pathname}?app=feeds&post=copy-1`);
  });

  it('copy toast auto-dismisses after ~2s', async () => {
    stubClipboard(() => Promise.resolve());
    render(<FeedsWindow posts={makePosts(1, 'toast')} />);
    fireEvent.click(screen.getByRole('button', { name: /share post: toast fixture post 1/i }));
    expect(await screen.findByRole('status')).toHaveTextContent('Link copied');
    await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument(), { timeout: 4000 });
  });

  it('clipboard failure shows the copy-failed toast instead of crashing', async () => {
    stubClipboard(() => Promise.reject(new Error('denied')));
    render(<FeedsWindow posts={makePosts(1, 'failcopy')} />);
    fireEvent.click(screen.getByRole('button', { name: /share post: failcopy fixture post 1/i }));
    const toast = await screen.findByRole('status');
    expect(toast).toHaveTextContent('Could not copy the link');
  });
});

function makeTypedPosts(): FeedPost[] {
  const specs: Array<[FeedPostType, string]> = [
    ['activities', 'a1'],
    ['guides', 'g1'],
    ['projects', 'pr1'],
    ['activities', 'a2'],
    ['guides', 'g2'],
    ['projects', 'pr2'],
  ];
  return specs.map(([type, id], i) => ({
    id: `${type}-${id}`,
    cover: { kind: 'topic', title: `${type} cover ${id}` },
    caption: `${type} post ${id}`,
    date: `2026-01-0${i + 1}`,
    type,
  }));
}

const filterGroup = () => screen.getByRole('group', { name: /filter posts/i });
const feedList = () => screen.getByRole('list', { name: /feed posts/i });

describe('Feeds filters (v5-08)', () => {
  it('renders All / Activities / Guides / Projects with All selected, then filters to matching posts', () => {
    render(<FeedsWindow posts={makeTypedPosts()} />);
    expect(within(filterGroup()).getByRole('button', { name: /^all$/i })).toHaveAttribute('aria-pressed', 'true');
    for (const label of [/^activities$/i, /^guides$/i, /^projects$/i]) {
      expect(within(filterGroup()).getByRole('button', { name: label })).toHaveAttribute('aria-pressed', 'false');
    }

    fireEvent.click(within(filterGroup()).getByRole('button', { name: /^guides$/i }));
    expect(within(filterGroup()).getByRole('button', { name: /^guides$/i })).toHaveAttribute('aria-pressed', 'true');
    expect(within(filterGroup()).getByRole('button', { name: /^all$/i })).toHaveAttribute('aria-pressed', 'false');
    expect(within(feedList()).getAllByRole('listitem')).toHaveLength(2);
    expect(within(feedList()).getByText('guides post g1')).toBeInTheDocument();
    expect(within(feedList()).queryByText('activities post a1')).not.toBeInTheDocument();
    expect(screen.getByText('2 posts')).toBeInTheDocument();
  });

  it('an empty filter shows the empty-filter state, never the end-of-feed state', () => {
    render(<FeedsWindow posts={makePosts(3, 'onlyact')} />);
    fireEvent.click(within(filterGroup()).getByRole('button', { name: /^guides$/i }));
    expect(screen.getByText(/no posts in this filter yet/i)).toBeInTheDocument();
    expect(screen.queryByText(/all caught up/i)).not.toBeInTheDocument();
    expect(postList()).toBe(0);
    // Returning to All restores the stream.
    fireEvent.click(within(filterGroup()).getByRole('button', { name: /^all$/i }));
    expect(postList()).toBe(3);
  });
});

describe('Feeds bookmark + next-post peek (v5-08)', () => {
  it('bookmark toggles per post with an honest pressed state', () => {
    render(<FeedsWindow posts={makePosts(2, 'bm')} />);
    const bookmark = screen.getByRole('button', { name: /bookmark post: bm fixture post 1/i });
    expect(bookmark).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(bookmark);
    const saved = screen.getByRole('button', { name: /remove bookmark: bm fixture post 1/i });
    expect(saved).toHaveAttribute('aria-pressed', 'true');
    // Isolation: the second post is untouched.
    expect(screen.getByRole('button', { name: /bookmark post: bm fixture post 2/i })).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(saved);
    expect(screen.getByRole('button', { name: /bookmark post: bm fixture post 1/i })).toHaveAttribute('aria-pressed', 'false');
  });

  it('peeks the next post and lets keyboard users load the next batch', () => {
    vi.useFakeTimers();
    render(<FeedsWindow posts={makePosts(6, 'peek')} />);
    expect(postList()).toBe(4);
    expect(screen.getByText('peek fixture post 5')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /load more posts/i }));
    act(() => vi.advanceTimersByTime(0));
    expect(postList()).toBe(6);
    expect(screen.queryByRole('button', { name: /load more posts/i })).not.toBeInTheDocument();
    expect(screen.getByText(/all caught up/i)).toBeInTheDocument();
  });
});

describe('Feeds post-card layout (v5 parity)', () => {
  const cover = (name: RegExp) => screen.getByRole('img', { name });

  it('renders a post card with the author row, caption, 16:9 cover, tags and footer actions', () => {
    const posts: FeedPost[] = [
      {
        id: 'card-1',
        cover: { kind: 'topic', title: 'Terraform state locking', subtitle: 'remote backend' },
        caption: 'A card post',
        date: '2026-02-02',
        type: 'guides',
        tags: ['Terraform', 'S3'],
      },
    ];
    render(<FeedsWindow posts={posts} />);
    const item = within(feedList()).getAllByRole('listitem')[0];

    // Author row: 3D avatar, name, formatted date, type pill.
    expect(item.querySelector(`img[src="${content.identity.avatar3dPath}"]`)).not.toBeNull();
    expect(within(item).getByText(content.identity.name)).toBeInTheDocument();
    expect(within(item).getByText('Feb 2, 2026')).toBeInTheDocument();
    expect(within(item).getAllByText('Guide').length).toBeGreaterThan(0);

    // Caption, 16:9 cover, tag chips.
    expect(within(item).getByText('A card post')).toBeInTheDocument();
    expect(cover(/A card post/)).toHaveStyle({ aspectRatio: FEED_COVER_ASPECT_RATIO });
    expect(within(item).getByText('Terraform')).toBeInTheDocument();
    expect(within(item).getByText('S3')).toBeInTheDocument();

    // Footer: local Like, Share, bookmark, and no fabricated counts.
    expect(within(item).getByRole('button', { name: /like post: A card post/i })).toBeInTheDocument();
    expect(within(item).getByRole('button', { name: /share post: A card post/i })).toBeInTheDocument();
    expect(within(item).getByRole('button', { name: /bookmark post: A card post/i })).toBeInTheDocument();
    // Honest state labels, never a global like/comment count.
    expect(within(item).getByRole('button', { name: /like post: A card post/i }).textContent).toBe('Like');
  });

  it('keeps the portrait 4:5 aspect for a supplied image slide', () => {
    const posts: FeedPost[] = [
      {
        id: 'img-1',
        cover: { kind: 'image', src: '/assets/mershy-3d.jpg' },
        caption: 'Image post',
        date: '2026-01-01',
        type: 'activities',
      },
    ];
    render(<FeedsWindow posts={posts} />);
    const img = cover(/Image post/);
    expect(img).toHaveAttribute('src', '/assets/mershy-3d.jpg');
    expect(screen.getByRole('group', { name: /Post images: Image post/ })).toHaveStyle({
      aspectRatio: SLIDE_ASPECT_RATIO,
    });
  });

  it('pages through a multi-image post with next/previous, counter and dots', () => {
    const posts: FeedPost[] = [
      {
        id: 'gallery-1',
        cover: { kind: 'image', src: '/assets/feeds/demoexam/01-problem.webp' },
        gallery: ['/assets/feeds/demoexam/02-features.webp', '/assets/feeds/demoexam/03-architecture.webp'],
        caption: 'Gallery post',
        date: '2026-01-01',
        type: 'projects',
      },
    ];
    render(<FeedsWindow posts={posts} />);
    expect(cover(/Gallery post/)).toHaveAttribute('src', '/assets/feeds/demoexam/01-problem.webp');
    expect(screen.getByText('1 / 3')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous image' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Next image' }));
    expect(cover(/Gallery post/)).toHaveAttribute('src', '/assets/feeds/demoexam/02-features.webp');
    expect(screen.getByText('2 / 3')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '3 / 3' }));
    expect(cover(/Gallery post/)).toHaveAttribute('src', '/assets/feeds/demoexam/03-architecture.webp');
    expect(screen.getByText('3 / 3')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next image' })).toBeDisabled();
  });

  it('pages a multi-image post by swiping left and right on touch', () => {
    const posts: FeedPost[] = [
      {
        id: 'swipe-1',
        cover: { kind: 'image', src: '/assets/feeds/demoexam/01-problem.webp' },
        gallery: ['/assets/feeds/demoexam/02-features.webp', '/assets/feeds/demoexam/03-architecture.webp'],
        caption: 'Swipe post',
        date: '2026-01-01',
        type: 'projects',
      },
    ];
    render(<FeedsWindow posts={posts} />);
    const carousel = screen.getByRole('group', { name: /Post images: Swipe post/ });

    // Swipe left (finger moves left) pages forward.
    fireEvent.touchStart(carousel, { touches: [{ clientX: 200, clientY: 10 }] });
    fireEvent.touchEnd(carousel, { changedTouches: [{ clientX: 100, clientY: 12 }] });
    expect(cover(/Swipe post/)).toHaveAttribute('src', '/assets/feeds/demoexam/02-features.webp');
    expect(screen.getByText('2 / 3')).toBeInTheDocument();

    // A short, non-swipe touch does not page.
    fireEvent.touchStart(carousel, { touches: [{ clientX: 200, clientY: 10 }] });
    fireEvent.touchEnd(carousel, { changedTouches: [{ clientX: 190, clientY: 10 }] });
    expect(screen.getByText('2 / 3')).toBeInTheDocument();

    // Swipe right pages back.
    fireEvent.touchStart(carousel, { touches: [{ clientX: 100, clientY: 10 }] });
    fireEvent.touchEnd(carousel, { changedTouches: [{ clientX: 210, clientY: 12 }] });
    expect(cover(/Swipe post/)).toHaveAttribute('src', '/assets/feeds/demoexam/01-problem.webp');
    expect(screen.getByText('1 / 3')).toBeInTheDocument();
  });

  it('pages with ArrowLeft/ArrowRight while a carousel control has focus', () => {
    const posts: FeedPost[] = [
      {
        id: 'keys-1',
        cover: { kind: 'image', src: '/assets/feeds/demoexam/01-problem.webp' },
        gallery: ['/assets/feeds/demoexam/02-features.webp'],
        caption: 'Key post',
        date: '2026-01-01',
        type: 'projects',
      },
    ];
    render(<FeedsWindow posts={posts} />);
    const next = screen.getByRole('button', { name: 'Next image' });
    next.focus();
    fireEvent.keyDown(next, { key: 'ArrowRight' });
    expect(cover(/Key post/)).toHaveAttribute('src', '/assets/feeds/demoexam/02-features.webp');
    expect(screen.getByText('2 / 2')).toBeInTheDocument();

    const prev = screen.getByRole('button', { name: 'Previous image' });
    prev.focus();
    fireEvent.keyDown(prev, { key: 'ArrowLeft' });
    expect(cover(/Key post/)).toHaveAttribute('src', '/assets/feeds/demoexam/01-problem.webp');
    expect(screen.getByText('1 / 2')).toBeInTheDocument();
  });

  it('pages with ArrowLeft/ArrowRight when the carousel group itself is focused', () => {
    const posts: FeedPost[] = [
      {
        id: 'keys-group-1',
        cover: { kind: 'image', src: '/assets/feeds/demoexam/01-problem.webp' },
        gallery: ['/assets/feeds/demoexam/02-features.webp'],
        caption: 'Group key post',
        date: '2026-01-01',
        type: 'projects',
      },
    ];
    render(<FeedsWindow posts={posts} />);
    const carousel = screen.getByRole('group', { name: /Post images: Group key post/ });
    expect(carousel).toHaveAttribute('tabindex', '0');
    carousel.focus();
    expect(document.activeElement).toBe(carousel);
    fireEvent.keyDown(carousel, { key: 'ArrowRight' });
    expect(cover(/Group key post/)).toHaveAttribute('src', '/assets/feeds/demoexam/02-features.webp');
    expect(screen.getByText('2 / 2')).toBeInTheDocument();
    fireEvent.keyDown(carousel, { key: 'ArrowLeft' });
    expect(cover(/Group key post/)).toHaveAttribute('src', '/assets/feeds/demoexam/01-problem.webp');
    expect(screen.getByText('1 / 2')).toBeInTheDocument();
  });

  it('shows no counter, dots or arrows for a single-image post', () => {
    const posts: FeedPost[] = [
      {
        id: 'single-1',
        cover: { kind: 'image', src: '/assets/mershy-3d.jpg' },
        caption: 'Solo post',
        date: '2026-01-01',
        type: 'activities',
      },
    ];
    render(<FeedsWindow posts={posts} />);
    expect(cover(/Solo post/)).toHaveAttribute('src', '/assets/mershy-3d.jpg');
    expect(screen.queryByText('1 / 1')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Previous image' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Next image' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '1 / 1' })).not.toBeInTheDocument();
  });

  it('stays keyboard reachable: the scroll region is focusable and the peek is a focusable button', () => {
    render(<FeedsWindow posts={makePosts(6, 'keys')} />);
    expect(scrollRegion()).toHaveAttribute('tabindex', '0');
    const peek = screen.getByRole('button', { name: /load more posts/i });
    peek.focus();
    expect(peek).toHaveFocus();
    expect(screen.getByRole('button', { name: /like post: keys fixture post 1/i })).toBeInTheDocument();
  });
});

describe('Feeds content truth (v5-08)', () => {
  it('uses the supplied 3D avatar in the header', () => {
    render(<FeedsWindow posts={makePosts(1, 'av')} />);
    expect(screen.getByRole('img', { name: new RegExp(content.identity.name) })).toHaveAttribute(
      'src',
      content.identity.avatar3dPath,
    );
    expect(
      feedList().querySelectorAll(`img[src="${content.identity.avatar3dPath}"]`).length,
    ).toBeGreaterThan(0);
  });

  it('composes a real topic cover instead of a generic Feed placeholder', () => {
    const posts: FeedPost[] = [
      {
        id: 'cover-truth',
        caption: 'Terraform state locking',
        date: '2026-02-02',
        type: 'guides',
        cover: { kind: 'topic', title: 'Terraform state locking', subtitle: 'remote backend' },
      },
    ];
    render(<FeedsWindow posts={posts} />);
    expect(screen.getByRole('img', { name: /Terraform state locking/ })).toBeInTheDocument();
    expect(screen.getByText('remote backend')).toBeInTheDocument();
    expect(screen.queryByText('Feed')).not.toBeInTheDocument();
  });

  it('renders a supplied cover image as an image and falls back to the composed cover when absent', () => {
    const posts: FeedPost[] = [
      {
        id: 'cover-image',
        caption: 'Supplied cover',
        date: '2026-02-03',
        type: 'projects',
        cover: { kind: 'image', src: '/assets/mershy-3d.jpg' },
      },
      {
        id: 'cover-composed',
        caption: 'Composed cover',
        date: '2026-02-02',
        type: 'projects',
        cover: { kind: 'topic', title: 'Composed topic' },
      },
    ];
    render(<FeedsWindow posts={posts} />);

    const imagePost = screen.getByText('Supplied cover').closest('article');
    if (!imagePost) throw new Error('no article for the supplied-cover post');
    expect(imagePost.querySelector(`img[src="/assets/mershy-3d.jpg"]`)).not.toBeNull();
    expect(screen.getByRole('img', { name: 'Composed cover' })).toBeInTheDocument();
    expect(screen.getByText('Composed topic')).toBeInTheDocument();
  });

  it('renders the demoexam launch post first', () => {
    render(<FeedsWindow />);
    expect(content.feedPosts[0].id).toBe('project-demoexam');
    expect(within(feedList()).getAllByRole('listitem')[0]).toHaveTextContent(/demoexam/i);
  });
});

describe('Feeds stream (v3-06: edge cases + scroll preservation)', () => {
  it('empty caption and missing image render a composed topic cover, date, and named like/share actions', () => {
    const posts: FeedPost[] = [
      { id: 'edge-empty', cover: { kind: 'topic', title: 'Activity' }, caption: '', date: '2025-01-05', type: 'activities' },
    ];
    render(<FeedsWindow posts={posts} />);
    expect(screen.getByText('Jan 5, 2025')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /activity/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /like post: Jan 5, 2025/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /share post: Jan 5, 2025/i })).toBeInTheDocument();
    expect(screen.queryByText(/no caption/i)).not.toBeInTheDocument();
  });

  it('very long caption renders in full in the stream', () => {
    const longCaption = `Long update ${'with-an-unbroken-token-'.repeat(30)}${'word '.repeat(60)}end.`;
    const posts: FeedPost[] = [
      { id: 'edge-long', cover: { kind: 'image', src: '/assets/mershy-3d.jpg' }, caption: longCaption, date: '2025-06-15', type: 'activities' },
    ];
    render(<FeedsWindow posts={posts} />);
    expect(screen.getByText(longCaption)).toBeInTheDocument();
    expect(screen.getByText('Jun 15, 2025')).toBeInTheDocument();
  });

  it('scroll position and loaded batches survive a remount within the session (mobile sheet close/reopen)', () => {
    vi.useFakeTimers();
    const posts = makePosts(9, 'scrollposts');
    const { unmount } = render(<FeedsWindow posts={posts} />);
    triggerSentinel();
    act(() => vi.advanceTimersByTime(300));
    expect(postList()).toBe(8);
    const region = scrollRegion();
    region.scrollTop = 240;
    fireEvent.scroll(region);
    unmount();

    vi.useRealTimers();
    render(<FeedsWindow posts={posts} />);
    expect(postList()).toBe(8);
    expect(scrollRegion().scrollTop).toBe(240);
  });
});

function unlockLockIfPresent() {
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
}

describe('Feeds window (slice 5: app wiring)', () => {
  it('opening Feeds from the desktop shows the stream first batch of real content posts', async () => {
    render(<App />);
    unlockLockIfPresent();
    fireEvent.click(screen.getByRole('button', { name: /open feeds/i }));
    const dialog = await screen.findByRole('dialog', { name: /feeds/i });
    expect(within(dialog).getAllByText(content.identity.name).length).toBeGreaterThan(0);
    expect(within(dialog).getByText(`${content.feedPosts.length} posts`)).toBeInTheDocument();
    const list = within(dialog).getByRole('list', { name: /feed posts/i });
    for (const post of content.feedPosts.slice(0, 4)) {
      expect(within(list).getByText(post.caption)).toBeInTheDocument();
    }
    expect(within(list).queryByText(content.feedPosts[4].caption)).not.toBeInTheDocument();
    expect(within(dialog).queryByText(/placeholder in the desktop shell/i)).not.toBeInTheDocument();
  });

  it('scroll position is preserved across desktop minimize/restore', async () => {
    render(<App />);
    unlockLockIfPresent();
    fireEvent.click(screen.getByRole('button', { name: /open feeds/i }));
    const dialog = await screen.findByRole('dialog', { name: /feeds/i });
    const region = within(dialog).getByRole('region', { name: /feed posts/i });
    region.scrollTop = 120;
    fireEvent.scroll(region);
    expect(region.scrollTop).toBe(120);

    fireEvent.click(screen.getByRole('button', { name: /minimize feeds window/i }));
    fireEvent.click(screen.getByRole('button', { name: /feeds.*dock/i }));
    const restored = within(await screen.findByRole('dialog', { name: /feeds/i })).getByRole('region', {
      name: /feed posts/i,
    });
    expect(restored.scrollTop).toBe(120);
  });
});
