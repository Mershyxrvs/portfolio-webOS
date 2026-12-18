import { describe, expect, it } from 'vitest';
import { APP_IDS, APP_WINDOW_SIZES } from './registry';
import { createInitialWindowState, workArea } from '../os/windowManager';

const VIEWPORTS = [
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];

/**
 * v5 parity 01 sizing contract: every registry app declares a default and a
 * minimum, and every default opens inside the usable desktop area (below the
 * menu bar, above the dock) at the three target desktop viewports.
 */
describe('registry window sizing contract', () => {
  it('declares a default and minimum size for every registry app', () => {
    for (const id of APP_IDS) {
      const spec = APP_WINDOW_SIZES[id];
      expect(spec).toBeDefined();
      expect(spec.defaultSize.width).toBeGreaterThan(0);
      expect(spec.defaultSize.height).toBeGreaterThan(0);
      expect(spec.minSize.width).toBeLessThanOrEqual(spec.defaultSize.width);
      expect(spec.minSize.height).toBeLessThanOrEqual(spec.defaultSize.height);
    }
  });

  it('every app opens inside the work area at 1280x720, 1440x900 and 1920x1080', () => {
    for (const viewport of VIEWPORTS) {
      const area = workArea(viewport);
      for (const id of APP_IDS) {
        const state = createInitialWindowState([...APP_IDS], {
          viewport,
          defaultAppId: id,
          sizes: APP_WINDOW_SIZES,
        });
        const g = state.windows[id].geometry;
        expect(g.x, `${id} x at ${viewport.width}x${viewport.height}`).toBeGreaterThanOrEqual(0);
        expect(g.x + g.width, `${id} right at ${viewport.width}x${viewport.height}`).toBeLessThanOrEqual(
          viewport.width,
        );
        expect(g.y, `${id} y at ${viewport.width}x${viewport.height}`).toBeGreaterThanOrEqual(area.y);
        expect(
          g.y + g.height,
          `${id} bottom at ${viewport.width}x${viewport.height}`,
        ).toBeLessThanOrEqual(area.y + area.height);
      }
    }
  });
});
