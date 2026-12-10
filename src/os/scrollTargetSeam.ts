/**
 * Shared island scroll-target seam (v4 code-review): Feeds and Projects each
 * keep a tiny module-scoped "scroll this item into view + highlight" target
 * (`{id, nonce}` + listeners). One factory owns that mechanism; consumers
 * adapt the generic `{id, nonce}` shape to their exported target types and
 * keep their historical setter APIs (`setFeedsScrollTarget`,
 * `setProjectsCardTarget`) and semantics (repeat targets to the same item
 * re-fire via the nonce; targets set before mount are honored on mount).
 */
export interface ScrollTarget {
  id: string;
  nonce: number;
}

export interface ScrollTargetSeam {
  set(id: string): void;
  subscribe(listener: (target: ScrollTarget) => void): () => void;
  current(): ScrollTarget | null;
  /** Forget the pending target (test seam; listeners stay subscribed). */
  clear(): void;
}

/** Highlight duration after a scroll target lands (shared by Feeds/Projects). */
export const SCROLL_TARGET_HIGHLIGHT_MS = 2200;

export function createScrollTargetSeam(): ScrollTargetSeam {
  let target: ScrollTarget | null = null;
  const listeners = new Set<(t: ScrollTarget) => void>();
  return {
    set(id: string) {
      target = { id, nonce: (target?.nonce ?? 0) + 1 };
      for (const listener of [...listeners]) listener(target);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    current() {
      return target;
    },
    clear() {
      target = null;
    },
  };
}

/** Scroll an element into view (jsdom/older engines: best-effort). */
export function scrollElementIntoViewCenter(el: Element | null | undefined): boolean {
  if (!el) return false;
  try {
    el.scrollIntoView?.({ block: 'center' });
  } catch {
    /* jsdom/older engines */
  }
  return true;
}
