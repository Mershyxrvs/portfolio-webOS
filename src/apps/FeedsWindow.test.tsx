import { describe, expect, it, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { FeedsWindow } from './FeedsWindow';
import App from '../App';
import { content, type FeedPost } from '../content/content';

afterEach(() => cleanup());

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-color-scheme: dark')
        ? false
        : query.includes('prefers-reduced-motion')
          ? true
          : false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
});

const fixturePosts: FeedPost[] = [
  { id: 'p-one', imagePath: '/assets/feed-1.svg', caption: 'First fixture post caption', date: '2025-11-02' },
  { id: 'p-two', imagePath: '/assets/feed-2.svg', caption: 'Second fixture post caption', date: '2025-09-18' },
];

describe('Feeds window (slice 1: header + grid)', () => {
  it('shows profile header (avatar, identity, derived post count) from content', () => {
    render(<FeedsWindow posts={fixturePosts} />);
    const avatar = screen.getByRole('img', { name: new RegExp(content.identity.name) });
    expect(avatar).toHaveAttribute('src', content.identity.avatarPath);
    expect(screen.getByText(content.identity.name)).toBeInTheDocument();
    expect(screen.getByText(content.identity.role)).toBeInTheDocument();
    // Stats: posts count is derived, not invented followers/following.
    expect(screen.getByText(/2\s+posts/i)).toBeInTheDocument();
  });

  it('renders every feed entry with image, caption preview and date', () => {
    render(<FeedsWindow posts={fixturePosts} />);
    for (const post of fixturePosts) {
      expect(screen.getByText(post.caption)).toBeInTheDocument();
      const img = screen.getByRole('img', { name: new RegExp(post.caption.slice(0, 12)) }).closest('button');
      expect(img).not.toBeNull();
    }
    // ISO dates in data are formatted for display, machine value preserved in <time>.
    expect(screen.getByText('Nov 2, 2025')).toBeInTheDocument();
    expect(screen.getByText('Sep 18, 2025')).toBeInTheDocument();
    expect(document.querySelector('time[dateTime="2025-11-02"]')).not.toBeNull();
    // Default (no props) renders the real content entries.
    cleanup();
    render(<FeedsWindow />);
    for (const post of content.feedPosts) {
      expect(screen.getByText(post.caption)).toBeInTheDocument();
    }
    expect(screen.getByText(new RegExp(`${content.feedPosts.length}\\s+posts`, 'i'))).toBeInTheDocument();
  });
});

describe('Feeds window (slice 2: post detail)', () => {
  it('clicking a post opens detail with full caption/date/image; dismiss returns to grid with focus on the card', () => {
    render(<FeedsWindow posts={fixturePosts} />);
    const card = screen.getByRole('button', { name: /First fixture post caption/ });
    fireEvent.click(card);

    const detail = screen.getByRole('region', { name: /post detail/i });
    expect(within(detail).getByText('First fixture post caption')).toBeInTheDocument();
    expect(within(detail).getByText('Nov 2, 2025')).toBeInTheDocument();
    expect(within(detail).getByRole('img', { name: /First fixture post caption/ })).toHaveAttribute(
      'src',
      '/assets/feed-1.svg',
    );
    // Grid is replaced by detail.
    expect(screen.queryByText('Second fixture post caption')).not.toBeInTheDocument();

    fireEvent.click(within(detail).getByRole('button', { name: /back/i }));
    expect(screen.queryByRole('region', { name: /post detail/i })).not.toBeInTheDocument();
    expect(screen.getByText('Second fixture post caption')).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /First fixture post caption/ }));
  });
});

describe('Feeds window (slice 3: edge cases)', () => {
  it('empty feed renders header with 0 posts and an empty state, no crash', () => {
    render(<FeedsWindow posts={[]} />);
    expect(screen.getByText('0 posts')).toBeInTheDocument();
    expect(screen.getByText(/no posts yet/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /view post/i })).not.toBeInTheDocument();
  });

  it('empty caption and missing image render a gradient fallback and date-only detail', () => {
    const posts: FeedPost[] = [{ id: 'p-empty', imagePath: '', caption: '', date: '2025-01-05' }];
    render(<FeedsWindow posts={posts} />);
    expect(screen.getByText('Jan 5, 2025')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /feed post image/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /view post from Jan 5, 2025/i }));
    const detail = screen.getByRole('region', { name: /post detail/i });
    expect(within(detail).getByText('Jan 5, 2025')).toBeInTheDocument();
    expect(screen.queryByText(/no caption/i)).not.toBeInTheDocument();
  });

  it('very long caption renders in grid and in full in detail', () => {
    const longCaption = `Long update ${'with-an-unbroken-token-'.repeat(30)}${'word '.repeat(60)}end.`;
    const posts: FeedPost[] = [
      { id: 'p-long', imagePath: '/assets/feed-3.svg', caption: longCaption, date: '2025-06-15' },
    ];
    render(<FeedsWindow posts={posts} />);
    expect(screen.getByText(longCaption)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /view post/i }));
    const detail = screen.getByRole('region', { name: /post detail/i });
    expect(within(detail).getByText(longCaption)).toBeInTheDocument();
    expect(within(detail).getByText('Jun 15, 2025')).toBeInTheDocument();
  });
});

describe('Feeds window (slice 5: app wiring)', () => {
  it('opening Feeds from the desktop shows real content-module posts, not the placeholder', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /open feeds/i }));
    const dialog = await screen.findByRole('dialog', { name: /feeds/i });
    expect(within(dialog).getByText(content.identity.name)).toBeInTheDocument();
    expect(within(dialog).getByText(`${content.feedPosts.length} posts`)).toBeInTheDocument();
    for (const post of content.feedPosts) {
      expect(within(dialog).getByText(post.caption)).toBeInTheDocument();
    }
    expect(within(dialog).queryByText(/placeholder in the desktop shell/i)).not.toBeInTheDocument();
  });
});
