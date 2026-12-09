import { describe, expect, it } from 'vitest';
import {
  MOBILE_BREAKPOINT_PX,
  isMobileWidth,
  presentationForWidth,
  reduceMobileSheet,
  type MobileSheetState,
} from './mobile';

const IDS = ['about-me', 'projects', 'feeds'];
const closed: MobileSheetState = { activeAppId: null };

describe('mobile breakpoint/presentation logic', () => {
  it('uses a 768px breakpoint: below is mobile, at/above is desktop', () => {
    expect(MOBILE_BREAKPOINT_PX).toBe(768);
    expect(isMobileWidth(375)).toBe(true);
    expect(isMobileWidth(767)).toBe(true);
    expect(isMobileWidth(768)).toBe(false);
    expect(isMobileWidth(1280)).toBe(false);
    expect(presentationForWidth(360)).toBe('mobile');
    expect(presentationForWidth(767)).toBe('mobile');
    expect(presentationForWidth(768)).toBe('desktop');
    expect(presentationForWidth(1024)).toBe('desktop');
  });
});

describe('mobile sheet state (separate from desktop window-manager state)', () => {
  it('opens a sheet for a known registry app', () => {
    expect(reduceMobileSheet(closed, { type: 'open', appId: 'projects' }, IDS)).toEqual({
      activeAppId: 'projects',
    });
  });

  it('switches the active sheet when another app is opened', () => {
    const s: MobileSheetState = { activeAppId: 'projects' };
    expect(reduceMobileSheet(s, { type: 'open', appId: 'feeds' }, IDS)).toEqual({
      activeAppId: 'feeds',
    });
  });

  it('closing a sheet returns to the home grid (no active app)', () => {
    const s: MobileSheetState = { activeAppId: 'projects' };
    expect(reduceMobileSheet(s, { type: 'close' }, IDS)).toEqual({ activeAppId: null });
  });

  it('ignores opening an app id that is not in the registry', () => {
    expect(reduceMobileSheet(closed, { type: 'open', appId: 'not-an-app' }, IDS)).toEqual(closed);
    const s: MobileSheetState = { activeAppId: 'feeds' };
    expect(reduceMobileSheet(s, { type: 'open', appId: 'not-an-app' }, IDS)).toEqual(s);
  });

  it('closing when already on the grid is a no-op', () => {
    expect(reduceMobileSheet(closed, { type: 'close' }, IDS)).toEqual(closed);
  });
});
