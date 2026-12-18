import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Heart, Share2 } from 'lucide-react';
import { content, type FeedPost, type Identity } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';
import { useMotionDisabled } from '../os/motion';
import { serializeDeepLink } from '../os/deepLink';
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
const SCROLL_FALLBACK_THRESHOLD_PX = 120;
/** Two touch taps on the same post within this window count as a double-tap. */
export const DOUBLE_TAP_MS = 300;
/** Window in which a synthesized dblclick after a touch double-tap is deduped. */
const DOUBLE_ACTIVATE_DEDUPE_MS = 350;

/** Versioned localStorage key for the visitor's liked post ids. */
export const FEED_LIKES_STORAGE_KEY = 'pf-feeds-likes-v1';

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

function PostImage({ post }: { post: FeedPost }) {
  const copy = content.copy.feeds;
  const alt = post.caption.trim() ? post.caption : copy.imageAltFallback;
  if (!post.imagePath) {
    // Self-generated gradient/pattern fallback — no external stock imagery.
    return (
      <div
        role="img"
        aria-label={alt}
        className="flex aspect-[4/3] w-full items-center justify-center bg-gradient-to-br from-indigo-400 via-fuchsia-400 to-rose-400 text-2xl font-bold text-white"
      >
        {copy.imageFallbackText}
      </div>
    );
  }
  return <img src={post.imagePath} alt={alt} draggable={false} className="aspect-[4/3] w-full object-cover" />;
}

export function FeedsWindow({ posts = content.feedPosts, identity = content.identity }: FeedsWindowProps) {
  const copy = content.copy.feeds;
  const motionDisabled = useMotionDisabled();
  const sessionKey = sessionKeyFor(posts);

  const [visibleCount, setVisibleCount] = useState<number>(() => {
    const saved = feedsSessionState?.key === sessionKey ? feedsSessionState.visibleCount : FEED_PAGE_SIZE;
    return Math.min(Math.max(saved, 0), posts.length);
  });
  const [loading, setLoading] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [likedIds, setLikedIds] = useState<ReadonlySet<string>>(() => readLikedPostIds());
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

  const hasMore = visibleCount < posts.length;
  const visiblePosts = posts.slice(0, visibleCount);
  const exhausted = posts.length > 0 && visibleCount >= posts.length && !loading;

  const loadMore = useCallback(() => {
    if (loadingRef.current || visibleCount >= posts.length) return;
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
      setVisibleCount((count) => Math.min(posts.length, count + FEED_PAGE_SIZE));
      loadingRef.current = false;
      setLoading(false);
    }, 0);
  }, [visibleCount, posts.length]);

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
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = setTimeout(() => setHighlightedPostId(null), SCROLL_TARGET_HIGHLIGHT_MS);
    }
  }, [scrollTarget, visibleCount, posts]);

  useEffect(
    () => () => {
      if (loadTimerRef.current) clearTimeout(loadTimerRef.current);
      if (skeletonTimerRef.current) clearTimeout(skeletonTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (burstTimerRef.current) clearTimeout(burstTimerRef.current);
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    },
    [],
  );

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    feedsSessionState = { key: sessionKey, scrollTop: el.scrollTop, visibleCount };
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
  const skeletonCount = loading ? Math.min(FEED_PAGE_SIZE, posts.length - visibleCount) : 0;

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
            src={identity.avatarPath}
            alt={fillTemplate(copy.avatarAlt, { name: identity.name })}
            className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-white/60 dark:ring-white/20"
          />
          <div className="min-w-0">
            <h3 className="truncate text-lg font-bold leading-tight">{identity.name}</h3>
            <p className="text-sm font-medium text-indigo-600 dark:text-indigo-300">{identity.role}</p>
            <p className="mt-0.5 text-xs opacity-70">
              <strong className="font-semibold">{fillTemplate(copy.postsCount, { count: String(posts.length) })}</strong>
            </p>
          </div>
        </header>

        {posts.length === 0 ? (
          <p className="py-8 text-center text-sm opacity-70">{copy.emptyState}</p>
        ) : (
          <>
            <ul className="flex flex-col gap-5" aria-label={copy.feedPostsLabel}>
              {visiblePosts.map((post) => {
                const liked = likedIds.has(post.id);
                const subject = ariaSubject(post);
                return (
                  <li key={post.id} className="min-w-0" data-feed-post-id={post.id}>
                    <article className={`overflow-hidden rounded-2xl bg-white/40 ring-1 ring-black/10 dark:bg-white/10 dark:ring-white/20 ${highlightedPostId === post.id ? 'ring-2 ring-blue-500 dark:ring-blue-300' : ''}`}>
                      <div className="relative cursor-pointer select-none" onDoubleClick={() => handleImageDoubleActivate(post)} onTouchEnd={() => handleImageTouchEnd(post)}>
                        <PostImage post={post} />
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
                      <div className="flex items-center gap-2 px-3 pt-2.5">
                        <button
                          type="button"
                          aria-pressed={liked}
                          aria-label={fillTemplate(liked ? copy.likedLabel : copy.likeLabel, { caption: subject })}
                          onClick={() => setLiked(post.id, !liked)}
                          className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-sm font-medium ring-1 ring-transparent transition hover:ring-black/10 active:scale-95 focus-visible:outline-2 focus-visible:outline-blue-500 dark:hover:ring-white/20"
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
                          className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-sm font-medium ring-1 ring-transparent transition hover:ring-black/10 active:scale-95 focus-visible:outline-2 focus-visible:outline-blue-500 dark:hover:ring-white/20"
                        >
                          <Share2 className="h-5 w-5" aria-hidden="true" />
                          <span>{copy.shareButton}</span>
                        </button>
                        <time dateTime={post.date} className="ml-auto text-[11px] text-neutral-600 dark:text-neutral-400">
                          {formatFeedDate(post.date)}
                        </time>
                      </div>
                      {post.caption.trim() && (
                        <p className="whitespace-pre-wrap break-words px-3 pb-3 pt-1 text-sm leading-relaxed [overflow-wrap:anywhere]">
                          {post.caption}
                        </p>
                      )}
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
                    <div className="aspect-[4/3] w-full bg-neutral-300/50 dark:bg-neutral-600/40" />
                    <div className="space-y-2 p-3">
                      <div className="h-3 w-2/5 rounded bg-neutral-300/60 dark:bg-neutral-600/50" />
                      <div className="h-3 w-3/4 rounded bg-neutral-300/60 dark:bg-neutral-600/50" />
                    </div>
                  </div>
                ))}
              </div>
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
