import { useEffect, useRef, useState } from 'react';
import { content, type FeedPost, type Identity } from '../content/content';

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

export interface FeedsWindowProps {
  posts?: FeedPost[];
  identity?: Identity;
}

function PostImage({ post, large = false }: { post: FeedPost; large?: boolean }) {
  const copy = content.copy.feeds;
  const alt = post.caption.trim() ? post.caption : copy.imageAltFallback;
  if (!post.imagePath) {
    // Self-generated gradient/pattern fallback — no external stock imagery.
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-gradient-to-br from-indigo-400 via-fuchsia-400 to-rose-400 font-bold text-white ${large ? 'aspect-[4/3] w-full text-2xl' : 'aspect-square w-full text-lg'}`}
      >
        {copy.imageFallbackText}
      </div>
    );
  }
  return (
    <img
      src={post.imagePath}
      alt={alt}
      className={large ? 'aspect-[4/3] w-full object-cover' : 'aspect-square w-full object-cover'}
    />
  );
}

export function FeedsWindow({ posts = content.feedPosts, identity = content.identity }: FeedsWindowProps) {
  const copy = content.copy.feeds;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const cardRefs = useRef(new Map<string, HTMLButtonElement | null>());
  const focusCardId = useRef<string | null>(null);

  const selected = posts.find((p) => p.id === selectedId) ?? null;

  // Return focus to the originating card after dismissing detail.
  useEffect(() => {
    if (selected || !focusCardId.current) return;
    cardRefs.current.get(focusCardId.current)?.focus();
    focusCardId.current = null;
  }, [selected]);

  const dismissDetail = (id: string) => {
    focusCardId.current = id;
    setSelectedId(null);
  };

  if (selected) {
    return (
      <section
        aria-label={copy.postDetailLabel}
        className="flex h-full flex-col gap-4 overflow-y-auto p-5 text-neutral-800 dark:text-neutral-100"
      >
        <button
          type="button"
          onClick={() => dismissDetail(selected.id)}
          className="self-start rounded-full bg-white/50 px-3 py-1.5 text-sm font-medium ring-1 ring-black/10 hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-blue-500 dark:bg-white/10 dark:ring-white/20 dark:hover:bg-white/20"
        >
          {copy.backToAllPosts}
        </button>
        <PostImage post={selected} large />
        {selected.caption.trim() && (
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed [overflow-wrap:anywhere]">
            {selected.caption}
          </p>
        )}
        <time dateTime={selected.date} className="text-xs text-neutral-600 dark:text-neutral-400">
          {formatFeedDate(selected.date)}
        </time>
      </section>
    );
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-5 text-neutral-800 dark:text-neutral-100">
      <header className="flex items-center gap-4">
        <img
          src={identity.avatarPath}
          alt={copy.avatarAlt.replace('{name}', identity.name)}
          className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-white/60 dark:ring-white/20"
        />
        <div className="min-w-0">
          <h3 className="truncate text-lg font-bold leading-tight">{identity.name}</h3>
          <p className="text-sm font-medium text-indigo-600 dark:text-indigo-300">{identity.role}</p>
          <p className="mt-0.5 text-xs opacity-70">
            <strong className="font-semibold">{copy.postsCount.replace('{count}', String(posts.length))}</strong>
          </p>
        </div>
      </header>

      {posts.length === 0 ? (
        <p className="py-8 text-center text-sm opacity-70">{copy.emptyState}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3" aria-label={copy.feedPostsLabel}>
          {posts.map((post) => (
            <li key={post.id} className="min-w-0">
              <button
                type="button"
                ref={(el) => {
                  cardRefs.current.set(post.id, el);
                }}
                onClick={() => setSelectedId(post.id)}
                aria-label={post.caption.trim() ? copy.viewPostLabel.replace('{caption}', post.caption) : copy.viewPostDateLabel.replace('{date}', formatFeedDate(post.date))}
                className="block w-full overflow-hidden rounded-xl bg-white/40 text-left ring-1 ring-black/10 focus-visible:outline-2 focus-visible:outline-blue-500 dark:bg-white/10 dark:ring-white/20"
              >
                <PostImage post={post} />
                <span className="block p-2.5">
                  {post.caption.trim() && (
                    <span className="line-clamp-2 block break-words text-xs leading-snug">{post.caption}</span>
                  )}
                  <time dateTime={post.date} className="mt-1 block text-[11px] text-neutral-600 dark:text-neutral-400">
                    {formatFeedDate(post.date)}
                  </time>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
