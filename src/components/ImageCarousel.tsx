import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { content } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';

/**
 * Stated portrait aspect shared by every slide gallery (Feeds posts, the
 * Projects card cover and the Projects detail gallery), so owner slides are
 * never cropped to landscape.
 */
export const SLIDE_ASPECT_RATIO = '4 / 5';

/** Horizontal travel (px) a touch swipe needs before it pages a slide. */
export const SWIPE_THRESHOLD_PX = 40;

/**
 * Arrow visibility (window-media 02): hidden until the carousel is hovered
 * or focus is inside it on pointer devices, always visible on touch/coarse
 * pointers where there is no hover. Dots and the counter are always shown.
 */
const arrowVisibilityClass =
  'opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 [@media(pointer:coarse)]:opacity-100';

/**
 * One slide's derived state (v5-parity review): the clamped index, the total
 * and the pre-filled counter label travel together instead of as loose
 * `current` / `total` / `counter` values.
 */
interface CarouselSlide {
  index: number;
  total: number;
  /** Pre-filled "{current} / {total}" label for this slide. */
  counter: string;
}

/** Clamp an index into `[0, total)` and derive the slide's counter label. */
function carouselSlide(index: number, total: number): CarouselSlide {
  const safeTotal = Math.max(1, total);
  const clamped = Math.max(0, Math.min(safeTotal - 1, index));
  return {
    index: clamped,
    total: safeTotal,
    counter: fillTemplate(content.copy.carousel.counter, {
      current: String(clamped + 1),
      total: String(safeTotal),
    }),
  };
}

export interface ImageCarouselProps {
  /** Slide image sources, in order (the cover/thumbnail is the first). */
  images: string[];
  /** Accessible name of the carousel group. */
  label: string;
  /** Base alt text / caption for each slide. */
  caption: string;
  /** Stated aspect contract for the frame (e.g. '4 / 5'); defaults to 16:9. */
  aspectRatio?: string;
  /** Extra frame classes (rounding, margins); behavior never depends on them. */
  className?: string;
}

/**
 * Shared image carousel (v5-parity review; window-media 02): the Feeds post
 * cover, the Projects card cover and the Projects detail gallery all use
 * this one pager — counter badge, dots, arrows, horizontal touch swipe and
 * ArrowLeft/ArrowRight while the carousel or a control inside it has focus.
 * Bounds clamp with disabled arrows at the ends; the counter is announced
 * politely and each slide's alt carries its position. A single image renders
 * as a plain image with no counter, dots or arrows (window-media 02).
 */
export function ImageCarousel({
  images,
  label,
  caption,
  aspectRatio = '16 / 9',
  className = '',
}: ImageCarouselProps) {
  const copy = content.copy.carousel;
  const [index, setIndex] = useState(0);
  const touchStartXRef = useRef<number | null>(null);
  const slide = carouselSlide(index, images.length);
  const step = (delta: number) => setIndex((i) => carouselSlide(i + delta, images.length).index);

  const touchClientX = (touches: ArrayLike<{ clientX: number }> | null | undefined) =>
    touches && touches.length > 0 ? touches[0].clientX : null;

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = touchClientX(e.touches);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const startX = touchStartXRef.current;
    touchStartXRef.current = null;
    const endX = touchClientX(e.changedTouches) ?? touchClientX(e.touches);
    if (startX === null || endX === null) return;
    const deltaX = endX - startX;
    if (Math.abs(deltaX) < SWIPE_THRESHOLD_PX) return;
    // A real swipe pages once and never reaches ancestors that listen for
    // taps (Feeds double-tap like, card activation).
    e.stopPropagation();
    step(deltaX < 0 ? 1 : -1);
  };

  if (images.length === 0) return null;

  const slideAlt = (position: CarouselSlide) =>
    position.total > 1
      ? fillTemplate(copy.slideAlt, {
          caption,
          current: String(position.index + 1),
          total: String(position.total),
        })
      : caption;

  return (
    <div
      role="group"
      aria-roledescription={copy.roleDescription}
      aria-label={label}
      className={`group relative w-full touch-pan-y overflow-hidden bg-neutral-200 dark:bg-neutral-800 ${className}`}
      style={{ aspectRatio }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={() => {
        touchStartXRef.current = null;
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          step(-1);
        }
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          step(1);
        }
      }}
    >
      <img
        src={images[slide.index]}
        alt={slideAlt(slide)}
        draggable={false}
        loading="lazy"
        className="h-full w-full object-cover"
      />
      {slide.total > 1 && (
        <>
          <button
            type="button"
            aria-label={copy.previousSlide}
            disabled={slide.index === 0}
            onClick={(e) => {
              e.stopPropagation();
              step(-1);
            }}
            className={`absolute left-2 top-1/2 z-10 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm transition hover:bg-black/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-30 disabled:hover:bg-black/45 ${arrowVisibilityClass}`}
          >
            <ChevronLeft aria-hidden="true" className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label={copy.nextSlide}
            disabled={slide.index === slide.total - 1}
            onClick={(e) => {
              e.stopPropagation();
              step(1);
            }}
            className={`absolute right-2 top-1/2 z-10 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm transition hover:bg-black/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-30 disabled:hover:bg-black/45 ${arrowVisibilityClass}`}
          >
            <ChevronRight aria-hidden="true" className="h-5 w-5" />
          </button>
          <span
            aria-live="polite"
            className="pointer-events-none absolute right-2 top-2 rounded-full bg-black/50 px-2 py-0.5 text-[11px] font-semibold text-white"
          >
            {slide.counter}
          </span>
          <div className="absolute inset-x-0 bottom-2 z-10 flex justify-center gap-1.5">
            {images.map((src, dotIndex) => {
              const dot = carouselSlide(dotIndex, images.length);
              const active = dotIndex === slide.index;
              return (
                <button
                  key={`${src}-${dotIndex}`}
                  type="button"
                  aria-label={dot.counter}
                  aria-current={active ? 'true' : undefined}
                  onClick={(e) => {
                    e.stopPropagation();
                    setIndex(dot.index);
                  }}
                  className={`h-1.5 rounded-full transition-all focus-visible:outline-2 focus-visible:outline-white ${
                    active ? 'w-4 bg-white' : 'w-1.5 bg-white/60 hover:bg-white/85'
                  }`}
                />
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
