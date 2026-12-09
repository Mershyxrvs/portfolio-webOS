import { useEffect, useId, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { useMotionDisabled } from '../os/motion';

/**
 * Shared anchored confirmation popover (v3 ticket 01). Two variants:
 * - `confirm-visit`: title + destination body, Cancel-first focus, Visit
 *   opens `visitUrl` in a new tab.
 * - `unavailable`: "Sorry..." title/body with a single dismiss action
 *   (consumed by dead project links in v3 ticket 04).
 * Anchored above the trigger with spring scale-in from the trigger origin,
 * viewport-clamped; Esc/outside dismiss returns focus to the trigger.
 * Animation is off (identical end state) under reduced motion / low power.
 */
export type ConfirmPopoverProps =
  | {
      variant: 'confirm-visit';
      anchorRef: RefObject<HTMLElement | null>;
      title: string;
      body: string;
      cancelLabel: string;
      visitLabel: string;
      visitUrl: string;
      onDismiss: () => void;
    }
  | {
      variant: 'unavailable';
      anchorRef: RefObject<HTMLElement | null>;
      title: string;
      body: string;
      dismissLabel: string;
      onDismiss: () => void;
    };

interface AnchorPosition {
  left: number;
  bottom: number;
  originX: number;
}

const POPOVER_MAX_WIDTH = 280;
const VIEWPORT_MARGIN = 8;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function ConfirmPopover(props: ConfirmPopoverProps) {
  const { anchorRef, title, body, onDismiss } = props;
  const motionDisabled = useMotionDisabled();
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const primaryRef = useRef<HTMLButtonElement | null>(null);
  const dismissedRef = useRef(false);
  const [position, setPosition] = useState<AnchorPosition | null>(null);
  const bodyId = useId();

  /** Dismiss; optionally return focus to the trigger (Esc/outside/Cancel). */
  function dismiss(returnFocus: boolean) {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    onDismiss();
    if (returnFocus) anchorRef.current?.focus?.();
  }

  // Position once on mount: above the trigger, clamped inside the viewport
  // on both axes (mobile: above the bottom dock, still clamped on both
  // sides; near the top, shifted down so its top stays >= margin).
  useEffect(() => {
    const anchor = anchorRef.current;
    const popEl = popoverRef.current;
    const rect = popEl?.getBoundingClientRect();
    const vw = window.innerWidth || POPOVER_MAX_WIDTH;
    const vh = window.innerHeight || 800;
    const measuredWidth = rect && rect.width > 0 ? rect.width : Math.min(POPOVER_MAX_WIDTH, vw - VIEWPORT_MARGIN * 2);
    const width = Math.min(measuredWidth, vw - VIEWPORT_MARGIN * 2);
    const height = rect && rect.height > 0 ? rect.height : (popEl?.offsetHeight ?? 0);
    let centerX = vw / 2;
    let bottom = 96;
    if (anchor) {
      const r = anchor.getBoundingClientRect();
      if (r.width > 0 || r.left > 0) {
        centerX = r.left + r.width / 2;
        bottom = Math.max(VIEWPORT_MARGIN, vh - r.top + 12);
      }
    }
    // Vertical clamp: popover top = vh - bottom - height must stay
    // >= VIEWPORT_MARGIN; shift down (reduce bottom) to enforce it.
    // A popover taller than the viewport lands with top === margin.
    if (height > 0 && vh - bottom - height < VIEWPORT_MARGIN) {
      bottom = vh - VIEWPORT_MARGIN - height;
    }
    const left = clamp(centerX - width / 2, VIEWPORT_MARGIN, Math.max(VIEWPORT_MARGIN, vw - width - VIEWPORT_MARGIN));
    setPosition({ left, bottom, originX: clamp(centerX - left, 8, Math.max(8, width - 8)) });
  }, [anchorRef]);

  // Initial focus (Cancel / dismiss) only once positioned + visible.
  useEffect(() => {
    if (position) primaryRef.current?.focus();
  }, [position]);

  // Esc + outside dismissal (both return focus to the trigger).
  // Tab cycles within the popover (v3-08 gate): without containment, Tab
  // from the last control escapes behind the still-open dialog.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') { dismiss(true); return; }
      if (e.key === 'Tab') {
        const root = popoverRef.current;
        if (!root) return;
        const focusables = Array.from(
          root.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'),
        );
        if (focusables.length === 0) return;
        e.preventDefault();
        const index = focusables.indexOf(document.activeElement as HTMLElement);
        const next = e.shiftKey
          ? focusables[index <= 0 ? focusables.length - 1 : index - 1]
          : focusables[index < 0 || index === focusables.length - 1 ? 0 : index + 1];
        next?.focus();
      }
    }
    function onPointerDown(e: Event) {
      const target = e.target as Node | null;
      if (!target) return;
      if (popoverRef.current?.contains(target)) return;
      if (anchorRef.current?.contains(target)) return; // trigger toggles itself
      dismiss(true);
    }
    document.addEventListener('keydown', onKeyDown);
    // Single pointerdown-capture registration (no duplicate mousedown):
    // pointer events cover mouse+touch in all supported browsers.
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown, true);
    };
    // dismiss/onDismiss are stable enough for this mount-lifetime listener.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchorRef]);

  const style: React.CSSProperties = {
    position: 'fixed',
    left: position ? `${position.left}px` : '50%',
    bottom: position ? `${position.bottom}px` : '96px',
    transformOrigin: position ? `${position.originX}px 100%` : '50% 100%',
    // Invisible until the measure effect has positioned it (no first-frame
    // unanchored flash at the 50% fallback).
    visibility: position ? 'visible' : 'hidden',
    zIndex: 120,
  };

  const content = (
    <motion.div
      ref={popoverRef}
      role="dialog"
      aria-label={title}
      aria-describedby={bodyId}
      className="glass w-[min(280px,calc(100vw-16px))] rounded-2xl p-4 text-neutral-900 shadow-xl dark:text-neutral-100"
      style={style}
      initial={motionDisabled ? false : { opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30, mass: 0.8 }}
    >
      <h2 className="text-sm font-semibold">{title}</h2>
      <p id={bodyId} className="mt-1 break-words text-sm opacity-80">{body}</p>
      {props.variant === 'confirm-visit' ? (
        <div className="mt-3 flex justify-end gap-2">
          <button
            type="button"
            ref={primaryRef}
            onClick={() => dismiss(true)}
            className="rounded-full bg-white/60 px-4 py-1.5 text-sm font-medium ring-1 ring-black/10 transition hover:bg-white/90 active:scale-95 focus-visible:outline-2 focus-visible:outline-blue-500 dark:bg-white/10 dark:ring-white/20 dark:hover:bg-white/20"
          >
            {props.cancelLabel}
          </button>
          <a
            href={props.visitUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => dismiss(false)}
            className="rounded-full bg-blue-600 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-blue-500 active:scale-95 focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            {props.visitLabel}
          </a>
        </div>
      ) : (
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            ref={primaryRef}
            onClick={() => dismiss(true)}
            className="rounded-full bg-blue-600 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-blue-500 active:scale-95 focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            {props.dismissLabel}
          </button>
        </div>
      )}
    </motion.div>
  );

  return createPortal(content, document.body);
}
