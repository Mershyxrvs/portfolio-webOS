import { useRef, useState } from 'react';
import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ConfirmPopover } from './components/ConfirmPopover';
import { FeedsWindow } from './apps/FeedsWindow';
import { content, type FeedPost } from './content/content';

/**
 * v3 code-review fix probes (items 9, 10, 11). Behavior-only: mocked
 * getBoundingClientRect for deterministic popover geometry, touchend
 * sequences for mobile double-tap. No class-name assertions.
 */

let reducedMotion = false;
function mockMatchMedia() {
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 1280 });
  Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: 800 });
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-reduced-motion') ? reducedMotion : false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

function rect(x: number, y: number, w: number, h: number) {
  return { x, y, width: w, height: h, left: x, top: y, right: x + w, bottom: y + h, toJSON: () => ({}) } as DOMRect;
}

let restoreRects: () => void = () => {};
function installRectMocks(anchor: { left: number; top: number; width?: number; height?: number }, popHeight: number) {
  const orig = HTMLElement.prototype.getBoundingClientRect;
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    if (this.id === 'anchor-btn') return rect(anchor.left, anchor.top, anchor.width ?? 100, anchor.height ?? 40);
    if (this.getAttribute?.('role') === 'dialog') return rect(0, 0, 280, popHeight);
    return orig.call(this);
  };
  restoreRects = () => { HTMLElement.prototype.getBoundingClientRect = orig; };
}

function PopoverHarness() {
  const anchorRef = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const copy = content.copy.confirmPopover;
  return (
    <div>
      <button type="button" id="anchor-btn" ref={anchorRef} onClick={() => setOpen(true)}>Dead link</button>
      {open && (
        <ConfirmPopover
          variant="unavailable"
          anchorRef={anchorRef}
          title={copy.unavailableTitle}
          body={copy.unavailableBody}
          dismissLabel={copy.unavailableDismiss}
          onDismiss={() => setOpen(false)}
        />
      )}
    </div>
  );
}

const VH = 800;
const MARGIN = 8;

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  reducedMotion = false;
  mockMatchMedia();
});
afterEach(() => { cleanup(); restoreRects(); vi.useRealTimers(); localStorage.clear(); });

describe('popover vertical clamp (item 9)', () => {
  it('anchor near top: final top stays >=8px from viewport top', async () => {
    const popHeight = 180;
    installRectMocks({ left: 700, top: 40 }, popHeight);
    render(<PopoverHarness />);
    fireEvent.click(screen.getByRole('button', { name: 'Dead link' }));
    const popover = await screen.findByRole('dialog', { name: content.copy.confirmPopover.unavailableTitle });
    const bottom = parseFloat((popover as HTMLElement).style.bottom || '0');
    const top = VH - bottom - popHeight;
    expect(top).toBeGreaterThanOrEqual(MARGIN);
    expect(top).toBe(MARGIN);
  });

  it('bottom-dock anchor: position unchanged (above anchor, top well below margin)', async () => {
    const popHeight = 120;
    installRectMocks({ left: 700, top: 720 }, popHeight);
    render(<PopoverHarness />);
    fireEvent.click(screen.getByRole('button', { name: 'Dead link' }));
    const popover = await screen.findByRole('dialog', { name: content.copy.confirmPopover.unavailableTitle }) as HTMLElement;
    // bottom = vh - anchorTop + 12 = 92; horizontal center 750, width 280 -> left 610.
    expect(parseFloat(popover.style.bottom)).toBe(92);
    expect(parseFloat(popover.style.left)).toBe(610);
  });
});

describe('popover first-frame position (item 11)', () => {
  it('post-effect position equals anchor-derived values (anchor not at 50%) and popover is visible', async () => {
    installRectMocks({ left: 200, top: 720, width: 80 }, 120);
    render(<PopoverHarness />);
    fireEvent.click(screen.getByRole('button', { name: 'Dead link' }));
    const popover = await screen.findByRole('dialog', { name: content.copy.confirmPopover.unavailableTitle }) as HTMLElement;
    // center = 200+40=240; width 280 -> left = 240-140 = 100. Not the 50% fallback (~500).
    expect(parseFloat(popover.style.left)).toBe(100);
    expect(popover.style.visibility).toBe('visible');
    // Focus still lands on the dismiss control after positioning.
    expect(document.activeElement).toBe(screen.getByRole('button', { name: content.copy.confirmPopover.unavailableDismiss }));
  });
});

function makePosts(n: number, prefix = 'tap', baseLikes = 20): FeedPost[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `${prefix}-${i + 1}`,
    imagePath: `/assets/feed-${(i % 3) + 1}.svg`,
    caption: `${prefix} fixture post ${i + 1}`,
    date: `2025-12-15`,
    likes: baseLikes + i,
  }));
}

describe('feeds mobile double-tap (item 10)', () => {
  it('single touchend does nothing; second tap <300ms likes + bursts, never unlikes', () => {
    render(<FeedsWindow posts={makePosts(2)} />);
    const img = screen.getByRole('img', { name: /tap fixture post 1/i });
    fireEvent.touchEnd(img);
    expect(screen.getByRole('button', { name: /like post: tap fixture post 1/i })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('img', { name: /^liked$/i })).not.toBeInTheDocument();

    fireEvent.touchEnd(screen.getByRole('img', { name: /tap fixture post 1/i }));
    expect(screen.getByRole('img', { name: /^liked$/i })).toBeInTheDocument();
    const liked = screen.getByRole('button', { name: /liked post: tap fixture post 1/i });
    expect(liked).toHaveAttribute('aria-pressed', 'true');
    expect(liked.textContent).toContain('21'); // base 20 + 1 max

    // Synthesized dblclick right after the touch pair must not double-toggle.
    fireEvent.doubleClick(screen.getByRole('img', { name: /tap fixture post 1/i }));
    const still = screen.getByRole('button', { name: /liked post: tap fixture post 1/i });
    expect(still).toHaveAttribute('aria-pressed', 'true');
    expect(still.textContent).toContain('21');
  });

  it('mouse double-click still likes once (idempotent, count +1 max)', () => {
    render(<FeedsWindow posts={makePosts(1, 'mouse', 5)} />);
    fireEvent.doubleClick(screen.getByRole('img', { name: /mouse fixture post 1/i }));
    const liked = screen.getByRole('button', { name: /liked post: mouse fixture post 1/i });
    expect(liked.textContent).toContain('6');
    fireEvent.doubleClick(screen.getByRole('img', { name: /mouse fixture post 1/i }));
    const still = screen.getByRole('button', { name: /liked post: mouse fixture post 1/i });
    expect(still).toHaveAttribute('aria-pressed', 'true');
    expect(still.textContent).toContain('6');
  });
});
