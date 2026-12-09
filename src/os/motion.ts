import { useEffect, useState } from 'react';
import { currentDeviceIsLowPower } from './lowPower';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

/**
 * v2 motion helpers (ticket 01). All effects are transform-only and are
 * disabled wholesale under reduced-motion or on low-powered devices,
 * with identical end-state layout.
 */

export function isLowPowerNow(): boolean {
  try {
    if (document.documentElement.dataset.lowPower === 'true') return true;
  } catch {
    /* non-DOM environment */
  }
  return currentDeviceIsLowPower();
}

/** True when every non-essential motion effect must be off. */
export function useMotionDisabled(): boolean {
  const reduced = usePrefersReducedMotion();
  const [lowPower, setLowPower] = useState<boolean>(isLowPowerNow);
  useEffect(() => {
    setLowPower(isLowPowerNow());
    let observer: MutationObserver | undefined;
    try {
      observer = new MutationObserver(() => setLowPower(isLowPowerNow()));
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-low-power'] });
    } catch {
      /* MutationObserver unavailable */
    }
    return () => observer?.disconnect();
  }, []);
  return reduced || lowPower;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export interface JelloTransform {
  skewX: number;
  scaleX: number;
  scaleY: number;
}

export const IDENTITY_JELLO: JelloTransform = { skewX: 0, scaleX: 1, scaleY: 1 };

/** Px/s below which a drag counts as stationary (no wobble). */
export const JELLO_MIN_VELOCITY = 60;

/**
 * Velocity-proportional skew/scale for dragging. Horizontal velocity shears
 * the window and stretches it along the motion; vertical velocity stretches
 * it vertically. Clamped so a fling stays subtle-professional.
 */
export function jelloForVelocity(vx: number, vy: number, enabled = true): JelloTransform {
  if (!enabled || !Number.isFinite(vx) || !Number.isFinite(vy)) return { ...IDENTITY_JELLO };
  if (Math.hypot(vx, vy) < JELLO_MIN_VELOCITY) return { ...IDENTITY_JELLO };
  return {
    skewX: clamp(vx * 0.012, -12, 12),
    scaleX: 1 + clamp(Math.abs(vx) * 0.00012, 0, 0.15),
    scaleY: 1 + clamp(Math.abs(vy) * 0.00009, 0, 0.12) - clamp(Math.abs(vx) * 0.00004, 0, 0.05),
  };
}

/** Dock magnification range (px either side of the cursor). */
export const DOCK_MAGNIFICATION_RANGE = 140;
export const DOCK_MAGNIFICATION_MAX = 1.28;

/** Continuous (cosine-falloff) dock scale for a cursor distance in px. */
export function dockScaleForDistance(distancePx: number, enabled = true): number {
  if (!enabled || !Number.isFinite(distancePx) || distancePx >= DOCK_MAGNIFICATION_RANGE) return 1;
  const falloff = 0.5 + 0.5 * Math.cos((Math.PI * Math.max(0, distancePx)) / DOCK_MAGNIFICATION_RANGE);
  return Number((1 + (DOCK_MAGNIFICATION_MAX - 1) * falloff).toFixed(4));
}

export interface Point {
  x: number;
  y: number;
}

export interface RectLike {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface OriginTransform {
  x: number;
  y: number;
  scale: number;
}

/**
 * FLIP-style transform that places `rect` (the window, at its committed
 * geometry) over `point` (an icon center), shrunk to icon size. Returns
 * null when there is no measured origin — callers fall back to a plain
 * scale/fade at the window's current spot.
 */
export function originTransformFor(rect: RectLike, point: Point | null): OriginTransform | null {
  if (!point || rect.width <= 0 || rect.height <= 0) return null;
  const centerX = rect.x + rect.width / 2;
  const centerY = rect.y + rect.height / 2;
  return {
    x: Number((point.x - centerX).toFixed(2)),
    y: Number((point.y - centerY).toFixed(2)),
    scale: clamp(56 / rect.width, 0.07, 0.3),
  };
}

/** Center of an element's bounding rect, or null when unmeasured (zero rect). */
export function elementCenter(el: Element | null | undefined): Point | null {
  if (!el) return null;
  try {
    const r = el.getBoundingClientRect();
    if (!r || r.width <= 0 || r.height <= 0) return null;
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  } catch {
    return null;
  }
}

/**
 * Consolidated measurement helper (v3 ticket 01): centers of a batch of
 * elements in one pass. Callers measure once per hover session / resize
 * and feed the results into motion values — never per pointermove.
 */
export function elementCenters(
  elements: Iterable<Element | null | undefined>,
): (Point | null)[] {
  return Array.from(elements, (el) => elementCenter(el));
}

/** Query `selector` and return its center (null when absent/unmeasured). */
export function elementCenterBySelector(selector: string): Point | null {
  try {
    return elementCenter(document.querySelector(selector));
  } catch {
    return null;
  }
}

/** Selector for an app's dock button (functional measure/focus hook). */
export function dockIconSelector(id: string): string {
  return `[data-dock-app="${id}"]`;
}

/** Selector for an app's desktop icon button (functional measure hook). */
export function desktopIconSelector(id: string): string {
  return `[data-desktop-app="${id}"]`;
}

/** Measure the center of the element matched by `selector` (null when absent/unmeasured). */
export function measureElementCenter(selector: string): Point | null {
  return elementCenterBySelector(selector);
}
