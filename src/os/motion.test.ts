import { describe, expect, it } from 'vitest';
import {
  dockScaleForDistance,
  jelloForVelocity,
  originTransformFor,
} from './motion';

describe('jelloForVelocity (velocity-driven wobble)', () => {
  it('is identity when stationary or disabled', () => {
    expect(jelloForVelocity(0, 0)).toEqual({ skewX: 0, scaleX: 1, scaleY: 1 });
    expect(jelloForVelocity(900, 400, false)).toEqual({ skewX: 0, scaleX: 1, scaleY: 1 });
  });

  it('produces velocity-proportional skew/scale for a fast fling, clamped', () => {
    const fast = jelloForVelocity(1000, 0);
    expect(fast.skewX).toBeGreaterThan(2);
    expect(fast.skewX).toBeLessThanOrEqual(12);
    expect(fast.scaleX).toBeGreaterThan(1);
    const slow = jelloForVelocity(200, 0);
    expect(slow.skewX).toBeGreaterThan(0);
    expect(slow.skewX).toBeLessThan(fast.skewX);
    const huge = jelloForVelocity(100000, 100000);
    expect(Math.abs(huge.skewX)).toBeLessThanOrEqual(12);
    expect(huge.scaleX).toBeLessThanOrEqual(1.15);
    expect(huge.scaleY).toBeLessThanOrEqual(1.12);
  });
});

describe('dockScaleForDistance (continuous magnification)', () => {
  it('is max at the cursor and falls off continuously to 1', () => {
    expect(dockScaleForDistance(0)).toBeCloseTo(1.28, 5);
    const mid = dockScaleForDistance(60);
    expect(mid).toBeGreaterThan(1.05);
    expect(mid).toBeLessThan(1.28);
    expect(dockScaleForDistance(70)).toBeCloseTo(1.14, 3);
    expect(dockScaleForDistance(140)).toBeCloseTo(1, 5);
    expect(dockScaleForDistance(500)).toBe(1);
  });

  it('is 1 everywhere when disabled', () => {
    expect(dockScaleForDistance(0, false)).toBe(1);
  });
});

describe('originTransformFor (icon/dock-origin FLIP transform)', () => {
  const geom = { x: 320, y: 140, width: 640, height: 520 }; // center (640,400)

  it('translates/scales the window so it appears at the origin point', () => {
    const t = originTransformFor(geom, { x: 44, y: 174 });
    expect(t).not.toBeNull();
    expect(t!.x).toBeCloseTo(44 - 640);
    expect(t!.y).toBeCloseTo(174 - 400);
    expect(t!.scale).toBeGreaterThan(0);
    expect(t!.scale).toBeLessThan(0.3);
  });

  it('is null without a measured origin (caller falls back)', () => {
    expect(originTransformFor(geom, null)).toBeNull();
  });
});
