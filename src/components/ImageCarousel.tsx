import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { content } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';

/**
 * Stated portrait aspect shared by every slide gallery (Feeds posts and the
 * Projects detail gallery), so owner slides are never cropped to landscape.
 */
export const SLIDE_ASPECT_RATIO = '4 / 5';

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
 * Shared image carousel (v5-parity review): the Feeds post cover and the
 * Projects detail gallery use the same keyboard-operable pager. Arrow keys,
 * previous/next buttons and dots all move the one slide state; the counter is
 * announced politely and each slide's alt carries its position.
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
  const slide = carouselSlide(index, images.length);
  const step = (delta: number) => setIndex((i) => carouselSlide(i + delta, images.length).index);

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
      className={`relative w-full overflow-hidden bg-neutral-200 dark:bg-neutral-800 ${className}`}
      style={{ aspectRatio }}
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
            className="absolute left-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm transition hover:bg-black/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-30 disabled:hover:bg-black/45"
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
            className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm transition hover:bg-black/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-30 disabled:hover:bg-black/45"
          >
            <ChevronRight aria-hidden="true" className="h-5 w-5" />
          </button>
          <span
            aria-live="polite"
            className="pointer-events-none absolute right-2 top-2 rounded-full bg-black/50 px-2 py-0.5 text-[11px] font-semibold text-white"
          >
            {slide.counter}
          </span>
          <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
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
