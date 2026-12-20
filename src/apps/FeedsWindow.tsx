import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Bookmark, ChevronLeft, ChevronRight, Heart, Share2 } from 'lucide-react';
import { content, type FeedPost, type FeedPostType, type Identity } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';
import { useMotionDisabled } from '../os/motion';
import { serializeDeepLink } from '../os/deepLink';
import { setAppLocation } from '../os/appLocation';
import {
  createScrollTargetSeam,
  queryByDataId,
  SCROLL_TARGET_HIGHLIGHT_MS,
  scrollElementIntoViewCenter,
} from '../os/scrollTargetSeam';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Format an ISO YYYY-MM-DD content date for display; invalid values render as-is. */
export function formatFeedDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return iso;
  const [, y, mo, d] = m;
  const month = Number(mo);
  const day = Number(d);
  const parsed = new Date(Date.UTC(Number(y), month - 1, day));
  if (parsed.getUTCFullYear() !== Number(y) || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) {
    return iso;
  }
  return `${MONTHS[month - 1]} ${day}, ${y}`;
}

/** Posts per pagination batch (initial batch and each sentinel load). */
export const FEED_PAGE_SIZE = 4;
/**
 * Skeleton visibility threshold (polish): batches commit immediately
 * (local data, no artificial delay); the skeleton only appears if a load
 * somehow stays pending past this threshold, so fast loads never flash it.
 */
export const FEED_SKELETON_THRESHOLD_MS = 150;
export const FEED_TOAST_MS = 2000;
export const FEED_BURST_MS = 650;
/**
 * Stated aspect contract for a post cover (the design page's 16:9 frame).
 * Exported so the layout test asserts the contract value instead of a
 * Tailwind class name.
 */
export const FEED_COVER_ASPECT_RATIO = '16 / 9';
/**
 * Stated aspect contract for supplied image slides: the professional project
 * cards are portrait 4:5. Topic covers keep the 16:9 frame above.
 */
export const FEED_IMAGE_ASPECT_RATIO = '4 / 5';
const SCROLL_FALLBACK_THRESHOLD_PX = 120;
/** Two touch taps on the same post within this window count as a double-tap. */
export const DOUBLE_TAP_MS = 300;
/** Window in which a synthesized dblclick after a touch double-tap is deduped. */
const DOUBLE_ACTIVATE_DEDUPE_MS = 350;

/** Versioned localStorage key for the visitor's liked post ids. */
export const FEED_LIKES_STORAGE_KEY = 'pf-feeds-likes-v1';

/** v5-08 filter selection: All or one declared post type. */
export type FeedFilter = 'all' | FeedPostType;

/** Pure filter used by the window and its tests. */
export function filterFeedPosts(posts: readonly FeedPost[], filter: FeedFilter): FeedPost[] {
  return filter === 'all' ? [...posts] : posts.filter((p) => p.type === filter);
}

/**
 * One record per post type: the pill tone and the composed-cover gradient
 * live together so they cannot drift apart, and the filter list is derived
 * from the same keys instead of being hand-relisted.
 * (Literal classes so Tailwind keeps them.)
 */
const POST_TYPE_STYLES: Record<FeedPostType, { pill: string; cover: string }> = {
  activities: {
    pill: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    cover: 'from-sky-600 via-cyan-500 to-teal-400',
  },
  guides: {
    pill: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
    cover: 'from-violet-600 via-fuchsia-500 to-rose-400',
  },
  projects: {
    pill: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    cover: 'from-amber-600 via-orange-500 to-rose-500',
  },
};
const FEED_POST_TYPES = Object.keys(POST_TYPE_STYLES) as FeedPostType[];
const FEED_FILTERS: readonly FeedFilter[] = ['all', ...FEED_POST_TYPES];

function storageOrNull(): Pick<Storage, 'getItem' | 'setItem'> | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Liked post ids from storage; corrupted/absent/unavailable data degrades to unliked. */
export function readLikedPostIds(
  storage: Pick<Storage, 'getItem' | 'setItem'> | null = storageOrNull(),
): Set<string> {
  try {
    const raw = storage?.getItem(FEED_LIKES_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((v): v is string => typeof v === 'string'));
  } catch {
    return new Set();
  }
}

function persistLikedPostIds(
  ids: ReadonlySet<string>,
  storage: Pick<Storage, 'getItem' | 'setItem'> | null = storageOrNull(),
): void {
  try {
    storage?.setItem(FEED_LIKES_STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    /* private mode — likes simply stay session-only */
  }
}

/**
 * Session-scoped scroll memory (module state, resets on page reload).
 * Desktop windows stay mounted while minimized, so scroll is naturally
 * preserved there; this additionally covers the mobile sheet, which
 * unmounts the feed on close. Keyed by the post-id signature so a
 * different feed never inherits another feed's position.
 */
interface FeedsSessionState {
  key: string;
  scrollTop: number;
  visibleCount: number;
}
let feedsSessionState: FeedsSessionState | null = null;

/**
 * Island scroll-target seam (v4 ticket 04): an externally requested post
 * to scroll into view + briefly highlight on mount or while already
 * mounted. Module state + a tiny listener set so a launch to an
 * already-open Feeds window still lands; a nonce makes repeat targets
 * to the same post re-fire.
 */
export interface FeedsScrollTarget { postId: string; nonce: number }
const feedsScrollTargetSeam = createScrollTargetSeam();

export function setFeedsScrollTarget(postId: string): void {
  feedsScrollTargetSeam.set(postId);
}

/** Test seam: forget any pending target between renders. */
export function clearFeedsScrollTargetForTests(): void {
  feedsScrollTargetSeam.clear();
}

export function subscribeFeedsScrollTarget(
  listener: (t: FeedsScrollTarget) => void,
): () => void {
  return feedsScrollTargetSeam.subscribe((t) => listener({ postId: t.id, nonce: t.nonce }));
}

export function currentFeedsScrollTarget(): FeedsScrollTarget | null {
  const t = feedsScrollTargetSeam.current();
  return t ? { postId: t.id, nonce: t.nonce } : null;
}

function sessionKeyFor(posts: FeedPost[]): string {
  return posts.map((p) => p.id).join('|');
}

export interface FeedsWindowProps {
  posts?: FeedPost[];
  identity?: Identity;
}

/**
 * Cover for a post: a supplied real image when present, otherwise a composed
 * topic/architecture card built from content. Never a generic "Feed" tile.
 */
function PostCover({ post }: { post: FeedPost }) {
  const copy = content.copy.feeds;
  const typeLabel = copy.typeLabels[post.type];
  const { cover } = post;
  const title = cover.kind === 'topic' ? cover.title : typeLabel;
  const subtitle = cover.kind === 'topic' ? cover.subtitle : undefined;
  const aspectStyle = { aspectRatio: FEED_COVER_ASPECT_RATIO };
  const alt =
    post.caption.trim() ||
    (cover.kind === 'topic'
      ? `${cover.title}${cover.subtitle ? `, ${cover.subtitle}` : ''}`
      : typeLabel);
  // Multi-image carousel (v5-parity): the cover image plus any gallery slides.
  // Hooks run unconditionally before the topic-card early return.
  const slides = cover.kind === 'image' ? [cover.src, ...(post.gallery ?? [])] : [];
  const [slide, setSlide] = useState(0);
  const clampSlide = (next: number) => Math.max(0, Math.min(slides.length - 1, next));
  if (cover.kind === 'image') {
    const current = clampSlide(slide);
    const total = slides.length;
    const counter = (index: number) =>
      fillTemplate(copy.slideCounter, { current: String(index + 1), total: String(total) });
    return (
      <div
        role="group"
        aria-roledescription="carousel"
        aria-label={fillTemplate(copy.carouselLabel, { caption: alt })}
        className="relative w-full overflow-hidden bg-neutral-200 dark:bg-neutral-800"
        style={{ aspectRatio: FEED_IMAGE_ASPECT_RATIO }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            setSlide((i) => clampSlide(i - 1));
          }
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            setSlide((i) => clampSlide(i + 1));
          }
        }}
      >
        <img
          src={slides[current]}
          alt={
            total > 1
              ? fillTemplate(copy.slideAlt, {
                  caption: alt,
                  current: String(current + 1),
                  total: String(total),
                })
              : alt
          }
          draggable={false}
          loading="lazy"
          className="h-full w-full object-cover"
        />
        {total > 1 && (
          <>
            <button
              type="button"
              aria-label={copy.previousSlide}
              disabled={current === 0}
              onClick={(e) => {
                e.stopPropagation();
                setSlide(clampSlide(current - 1));
              }}
              className="absolute left-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm transition hover:bg-black/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-30 disabled:hover:bg-black/45"
            >
              <ChevronLeft aria-hidden="true" className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label={copy.nextSlide}
              disabled={current === total - 1}
              onClick={(e) => {
                e.stopPropagation();
                setSlide(clampSlide(current + 1));
              }}
              className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm transition hover:bg-black/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-30 disabled:hover:bg-black/45"
            >
              <ChevronRight aria-hidden="true" className="h-5 w-5" />
            </button>
            <span
              aria-live="polite"
              className="pointer-events-none absolute right-2 top-2 rounded-full bg-black/50 px-2 py-0.5 text-[11px] font-semibold text-white"
            >
              {counter(current)}
            </span>
            <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
              {slides.map((src, index) => (
                <button
                  key={`${src}-${index}`}
                  type="button"
                  aria-label={counter(index)}
                  aria-current={index === current ? 'true' : undefined}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSlide(index);
                  }}
                  className={`h-1.5 rounded-full transition-all focus-visible:outline-2 focus-visible:outline-white ${
                    index === current ? 'w-4 bg-white' : 'w-1.5 bg-white/60 hover:bg-white/85'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    );
  }
  return (
    <div
      role="img"
      aria-label={alt}
      style={aspectStyle}
      className={`relative flex w-full flex-col justify-end gap-1 overflow-hidden bg-gradient-to-br p-4 text-white ${POST_TYPE_STYLES[post.type].cover}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full border border-white/30"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-14 -left-8 h-36 w-36 rounded-full bg-white/15 blur-xl"
      />
      <span className="w-fit rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
        {typeLabel}
      </span>
      <span className="text-xl font-black leading-tight drop-shadow-sm">{title}</span>
      {subtitle && <span className="text-xs font-medium text-white/85">{subtitle}</span>}
    </div>
  );
}

export function FeedsWindow({ posts = content.feedPosts, identity = content.identity }: FeedsWindowProps) {
  const copy = content.copy.feeds;
  const motionDisabled = useMotionDisabled();
  const sessionKey = sessionKeyFor(posts);

  const [filter, setFilter] = useState<FeedFilter>('all');
  const [visibleCount, setVisibleCount] = useState<number>(() => {
    const saved = feedsSessionState?.key === sessionKey ? feedsSessionState.visibleCount : FEED_PAGE_SIZE;
    return Math.min(Math.max(saved, 0), posts.length);
  });
  const [loading, setLoading] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [likedIds, setLikedIds] = useState<ReadonlySet<string>>(() => readLikedPostIds());
  // Bookmarks are a session-only control: the spec persists likes (and theme)
  // only, so this deliberately does not touch storage.
  const [bookmarkedIds, setBookmarkedIds] = useState<ReadonlySet<string>>(() => new Set());
  const [burstPostId, setBurstPostId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [scrollTarget, setScrollTarget] = useState<FeedsScrollTarget | null>(() => currentFeedsScrollTarget());
  const [highlightedPostId, setHighlightedPostId] = useState<string | null>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const loadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skeletonTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const burstTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadingRef = useRef(false);
  const lastImageTapRef = useRef<{ postId: string; at: number } | null>(null);
  const lastDoubleActivateRef = useRef<{ postId: string; at: number } | null>(null);

  const filteredPosts = filterFeedPosts(posts, filter);
  const hasMore = visibleCount < filteredPosts.length;
  const visiblePosts = filteredPosts.slice(0, visibleCount);
  const exhausted = filteredPosts.length > 0 && visibleCount >= filteredPosts.length && !loading;
  const nextPost = hasMore ? filteredPosts[visibleCount] : undefined;

  const selectFilter = (next: FeedFilter) => {
    if (next === filter) return;
    setFilter(next);
    setVisibleCount(FEED_PAGE_SIZE);
    // The focused post no longer describes the view once a filter changes.
    setAppLocation({ post: undefined });
  };

  const loadMore = useCallback(() => {
    if (loadingRef.current || visibleCount >= filteredPosts.length) return;
    loadingRef.current = true;
    setLoading(true);
    // The skeleton is threshold-gated: reveal it only if this load is still
    // pending after FEED_SKELETON_THRESHOLD_MS. The batch itself commits on
    // the next macrotask (no artificial 300ms delay), so local loads never
    // flash the skeleton; the timer path remains for genuinely slow loads.
    if (skeletonTimerRef.current) clearTimeout(skeletonTimerRef.current);
    skeletonTimerRef.current = setTimeout(() => setShowSkeleton(true), FEED_SKELETON_THRESHOLD_MS);
    loadTimerRef.current = setTimeout(() => {
      if (skeletonTimerRef.current) clearTimeout(skeletonTimerRef.current);
      skeletonTimerRef.current = null;
      setShowSkeleton(false);
      setVisibleCount((count) => Math.min(filteredPosts.length, count + FEED_PAGE_SIZE));
      loadingRef.current = false;
      setLoading(false);
    }, 0);
  }, [visibleCount, filteredPosts.length]);

  // Sentinel-driven pagination; scroll-event fallback is handled in onScroll
  // for environments without IntersectionObserver.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) loadMore();
      },
      { root: scrollRef.current, rootMargin: `${SCROLL_FALLBACK_THRESHOLD_PX}px` },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore]);

  // Restore session scroll (mobile sheet remount within the same page session).
  useEffect(() => {
    const saved = feedsSessionState;
    if (saved?.key === sessionKey && scrollRef.current) {
      scrollRef.current.scrollTop = saved.scrollTop;
    }
    // Mount-only restore.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Island scroll-target (v4-04): follow targets set before mount or while
  // already mounted (launch to an open Feeds), then scroll + highlight.
  useEffect(() => subscribeFeedsScrollTarget(setScrollTarget), []);
  const handledTargetNonceRef = useRef(0);
  useEffect(() => {
    if (!scrollTarget || handledTargetNonceRef.current === scrollTarget.nonce) return;
    // A targeted post must be reachable even when a filter is active.
    if (filter !== 'all') {
      setFilter('all');
      return; // re-runs with the filter cleared
    }
    const idx = posts.findIndex((p) => p.id === scrollTarget.postId);
    if (idx === -1) return;
    if (idx >= visibleCount) {
      setVisibleCount(idx + 1);
      return; // re-runs once the batch renders the target
    }
    handledTargetNonceRef.current = scrollTarget.nonce;
    const el = queryByDataId(scrollRef.current, 'data-feed-post-id', scrollTarget.postId);
    if (scrollElementIntoViewCenter(el)) {
      setHighlightedPostId(scrollTarget.postId);
      // Publish the focused post so App can keep `post=` in the URL.
      setAppLocation({ post: scrollTarget.postId });
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = setTimeout(() => setHighlightedPostId(null), SCROLL_TARGET_HIGHLIGHT_MS);
    }
  }, [scrollTarget, visibleCount, posts, filter]);

  useEffect(
    () => () => {
      if (loadTimerRef.current) clearTimeout(loadTimerRef.current);
      if (skeletonTimerRef.current) clearTimeout(skeletonTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (burstTimerRef.current) clearTimeout(burstTimerRef.current);
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      // A closed feed no longer describes a focused post in the URL.
      setAppLocation({ post: undefined });
    },
    [],
  );

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    if (filter === 'all') {
      feedsSessionState = { key: sessionKey, scrollTop: el.scrollTop, visibleCount };
    }
    if (typeof IntersectionObserver !== 'undefined') return;
    // Fallback seam: near the bottom of the scroll region loads the next batch.
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - SCROLL_FALLBACK_THRESHOLD_PX) {
      loadMore();
    }
  };

  const setLiked = (postId: string, liked: boolean) => {
    setLikedIds((prev) => {
      if (prev.has(postId) === liked) return prev;
      const next = new Set(prev);
      if (liked) next.add(postId);
      else next.delete(postId);
      persistLikedPostIds(next);
      return next;
    });
  };

  const toggleBookmark = (postId: string) => {
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(postId)) next.delete(postId);
      else next.add(postId);
      return next;
    });
  };

  /** Double-click/double-tap: burst (motion permitting) and like, never unlike. */
  const handleImageDoubleActivate = (post: FeedPost) => {
    // Dedupe a dblclick synthesized right after a touch double-tap (same
    // post, within the dedupe window): like-if-unliked is idempotent, but
    // the burst must not restart/fire twice.
    const now = Date.now();
    const lastActivate = lastDoubleActivateRef.current;
    if (lastActivate?.postId === post.id && now - lastActivate.at < DOUBLE_ACTIVATE_DEDUPE_MS) return;
    lastDoubleActivateRef.current = { postId: post.id, at: now };
    if (!motionDisabled) {
      setBurstPostId(post.id);
      if (burstTimerRef.current) clearTimeout(burstTimerRef.current);
      burstTimerRef.current = setTimeout(() => setBurstPostId(null), FEED_BURST_MS);
    }
    if (!likedIds.has(post.id)) setLiked(post.id, true);
  };

  /** Mobile double-tap: two touchends on the same post <300ms apart. Single tap does nothing. */
  const handleImageTouchEnd = (post: FeedPost) => {
    const now = Date.now();
    const lastTap = lastImageTapRef.current;
    if (lastTap?.postId === post.id && now - lastTap.at >= 0 && now - lastTap.at < DOUBLE_TAP_MS) {
      lastImageTapRef.current = null;
      handleImageDoubleActivate(post);
    } else {
      lastImageTapRef.current = { postId: post.id, at: now };
    }
  };

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), FEED_TOAST_MS);
  };

  const handleShare = async (post: FeedPost) => {
    const url = `${window.location.origin}${window.location.pathname}?${serializeDeepLink({ app: 'feeds', post: post.id })}`;
    const shareData = {
      title: fillTemplate(copy.shareTitle, { name: identity.name }),
      text: post.caption.trim() || fillTemplate(copy.shareTextFallback, { date: formatFeedDate(post.date) }),
      url,
    };
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        // Visitor dismissed the share sheet — silent, no fallback, no toast.
        if (err instanceof Error && err.name === 'AbortError') return;
        // Any other failure falls through to the copy-link fallback.
      }
    }
    try {
      if (!navigator.clipboard?.writeText) throw new Error('clipboard unavailable');
      await navigator.clipboard.writeText(url);
      showToast(copy.linkCopied);
    } catch {
      showToast(copy.shareCopyFailed);
    }
  };

  const ariaSubject = (post: FeedPost) => post.caption.trim() || formatFeedDate(post.date);
  const skeletonCount = loading ? Math.min(FEED_PAGE_SIZE, filteredPosts.length - visibleCount) : 0;
  const filters = FEED_FILTERS;

  return (
    <div className="relative flex h-full flex-col text-neutral-800 dark:text-neutral-100">
      <div
        ref={scrollRef}
        role="region"
        aria-label={copy.feedPostsLabel}
        tabIndex={0}
        onScroll={handleScroll}
        className="flex h-full flex-col gap-4 overflow-y-auto p-5"
      >
        <header className="flex items-center gap-4">
          <img
            src={identity.avatar3dPath}
            alt={fillTemplate(copy.avatarAlt, { name: identity.name })}
            className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-white/60 dark:ring-white/20"
          />
          <div className="min-w-0">
            <h3 className="truncate text-lg font-bold leading-tight">{identity.name}</h3>
            <p className="text-sm font-medium text-indigo-600 dark:text-indigo-300">{identity.role}</p>
            <p className="mt-0.5 text-xs opacity-70">
              <strong className="font-semibold">{fillTemplate(copy.postsCount, { count: String(filteredPosts.length) })}</strong>
            </p>
            <p className="text-[11px] opacity-60">{copy.likesNote}</p>
          </div>
        </header>

        <div role="group" aria-label={copy.filterGroupLabel} className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => selectFilter(f)}
              className={`rounded-full px-3 py-1.5 text-sm font-semibold ring-1 transition active:scale-95 focus-visible:outline-2 focus-visible:outline-blue-500 max-md:min-h-11 max-md:min-w-11 ${
                filter === f
                  ? 'bg-neutral-900 text-white ring-neutral-900 dark:bg-white dark:text-neutral-900 dark:ring-white'
                  : 'bg-white/40 text-neutral-700 ring-black/10 hover:bg-white/60 dark:bg-white/10 dark:text-neutral-200 dark:ring-white/20'
              }`}
            >
              {copy.filters[f]}
            </button>
          ))}
        </div>

        {posts.length === 0 ? (
          <p className="py-8 text-center text-sm opacity-70">{copy.emptyState}</p>
        ) : filteredPosts.length === 0 ? (
          <p className="py-8 text-center text-sm opacity-70">{copy.emptyFilterState}</p>
        ) : (
          <>
            <ul className="flex flex-col gap-5" aria-label={copy.feedPostsLabel}>
              {visiblePosts.map((post) => {
                const liked = likedIds.has(post.id);
                const bookmarked = bookmarkedIds.has(post.id);
                const subject = ariaSubject(post);
                return (
                  <li key={post.id} className="min-w-0" data-feed-post-id={post.id}>
                    <article className={`overflow-hidden rounded-2xl bg-white/40 ring-1 ring-black/10 dark:bg-white/10 dark:ring-white/20 ${highlightedPostId === post.id ? 'ring-2 ring-blue-500 dark:ring-blue-300' : ''}`}>
                      <div className="flex items-center gap-2.5 px-3 pt-3">
                        <img
                          src={identity.avatar3dPath}
                          alt=""
                          className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-black/10 dark:ring-white/20"
                        />
                        <div className="min-w-0">
                          <span className="block truncate text-sm font-semibold leading-tight">{identity.name}</span>
                          <time dateTime={post.date} className="block text-[11px] text-neutral-600 dark:text-neutral-400">
                            {formatFeedDate(post.date)}
                          </time>
                        </div>
                        <span className={`ml-auto shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${POST_TYPE_STYLES[post.type].pill}`}>
                          {copy.typeLabels[post.type]}
                        </span>
                      </div>

                      {post.caption.trim() && (
                        <p className="whitespace-pre-wrap break-words px-3 pb-2 pt-2 text-sm leading-relaxed [overflow-wrap:anywhere]">
                          {post.caption}
                        </p>
                      )}

                      <div
                        className="relative cursor-pointer select-none"
                        onDoubleClick={() => handleImageDoubleActivate(post)}
                        onTouchEnd={() => handleImageTouchEnd(post)}
                      >
                        <PostCover post={post} />
                        {burstPostId === post.id && !motionDisabled && (
                          <motion.div
                            role="img"
                            aria-label={copy.heartBurstLabel}
                            initial={{ scale: 0.4, opacity: 0 }}
                            animate={{ scale: [0.4, 1.25, 1], opacity: [0, 1, 0] }}
                            transition={{ duration: FEED_BURST_MS / 1000, times: [0, 0.35, 1] }}
                            className="pointer-events-none absolute inset-0 flex items-center justify-center"
                          >
                            <Heart className="h-24 w-24 text-rose-500 drop-shadow-lg" fill="currentColor" aria-hidden="true" />
                          </motion.div>
                        )}
                      </div>

                      {post.tags && post.tags.length > 0 && (
                        <div role="group" aria-label={copy.tagsLabel} className="flex flex-wrap gap-1.5 px-3 pt-2">
                          {post.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full bg-black/5 px-2 py-0.5 text-[11px] font-medium text-neutral-700 dark:bg-white/10 dark:text-neutral-200"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-2 px-3 py-2">
                        <button
                          type="button"
                          aria-pressed={liked}
                          aria-label={fillTemplate(liked ? copy.likedLabel : copy.likeLabel, { caption: subject })}
                          onClick={() => setLiked(post.id, !liked)}
                          className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-sm font-medium ring-1 ring-transparent transition hover:ring-black/10 active:scale-95 focus-visible:outline-2 focus-visible:outline-blue-500 max-md:min-h-11 dark:hover:ring-white/20"
                        >
                          <Heart
                            className={liked ? 'h-5 w-5 text-rose-500' : 'h-5 w-5 text-neutral-600 dark:text-neutral-300'}
                            fill={liked ? 'currentColor' : 'none'}
                            aria-hidden="true"
                          />
                          <span>{liked ? copy.likedButton : copy.likeButton}</span>
                        </button>
                        <button
                          type="button"
                          aria-label={fillTemplate(copy.shareLabel, { caption: subject })}
                          onClick={() => void handleShare(post)}
                          className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-sm font-medium ring-1 ring-transparent transition hover:ring-black/10 active:scale-95 focus-visible:outline-2 focus-visible:outline-blue-500 max-md:min-h-11 dark:hover:ring-white/20"
                        >
                          <Share2 className="h-5 w-5" aria-hidden="true" />
                          <span>{copy.shareButton}</span>
                        </button>
                        <button
                          type="button"
                          aria-pressed={bookmarked}
                          aria-label={fillTemplate(bookmarked ? copy.bookmarkedLabel : copy.bookmarkLabel, { caption: subject })}
                          title={bookmarked ? copy.bookmarkedButton : copy.bookmarkButton}
                          onClick={() => toggleBookmark(post.id)}
                          className={`ml-auto rounded-full p-1.5 ring-1 ring-transparent transition hover:ring-black/10 active:scale-95 focus-visible:outline-2 focus-visible:outline-blue-500 max-md:min-h-11 max-md:min-w-11 dark:hover:ring-white/20 ${
                            bookmarked ? 'text-indigo-600 dark:text-indigo-300' : 'text-neutral-600 dark:text-neutral-300'
                          }`}
                        >
                          <Bookmark className="h-5 w-5" fill={bookmarked ? 'currentColor' : 'none'} aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>

            {loading && showSkeleton && (
              <div role="status" aria-label={copy.loadingPosts} className="flex flex-col gap-5">
                <span className="sr-only">{copy.loadingPosts}</span>
                {Array.from({ length: skeletonCount }, (_, i) => (
                  <div
                    key={i}
                    aria-hidden="true"
                    className={`overflow-hidden rounded-2xl bg-white/40 ring-1 ring-black/10 dark:bg-white/10 dark:ring-white/20 ${motionDisabled ? '' : 'animate-pulse'}`}
                  >
                    <div className="aspect-video w-full bg-neutral-300/50 dark:bg-neutral-600/40" />
                    <div className="space-y-2 p-3">
                      <div className="h-3 w-2/5 rounded bg-neutral-300/60 dark:bg-neutral-600/50" />
                      <div className="h-3 w-3/4 rounded bg-neutral-300/60 dark:bg-neutral-600/50" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {nextPost && !loading && (
              <button
                type="button"
                onClick={loadMore}
                aria-label={copy.loadMore}
                className="group relative block w-full shrink-0 overflow-hidden rounded-2xl border border-dashed border-black/15 bg-white/20 text-left transition hover:bg-white/35 focus-visible:outline-2 focus-visible:outline-blue-500 dark:border-white/20 dark:bg-white/5 dark:hover:bg-white/10"
              >
                <span aria-hidden="true" className="block max-h-24 overflow-hidden px-3 pt-3 opacity-60">
                  <span className="flex items-center gap-2 text-xs font-semibold">
                    <img src={identity.avatar3dPath} alt="" className="h-5 w-5 rounded-full object-cover" />
                    {identity.name}
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${POST_TYPE_STYLES[nextPost.type].pill}`}>
                      {copy.typeLabels[nextPost.type]}
                    </span>
                  </span>
                  <span className="mt-1 block truncate text-sm">{nextPost.caption}</span>
                </span>
                <span className="flex items-center justify-center pb-2 pt-1 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                  {copy.loadMore}
                </span>
              </button>
            )}

            {exhausted && (
              <p className="py-4 text-center text-xs font-medium text-neutral-500 dark:text-neutral-400">
                {copy.endOfFeed}
              </p>
            )}

            {hasMore && <div ref={sentinelRef} aria-hidden="true" className="h-px w-full" />}
          </>
        )}
      </div>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full bg-neutral-900/90 px-4 py-2 text-sm font-medium text-white shadow-lg dark:bg-white/90 dark:text-neutral-900"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
