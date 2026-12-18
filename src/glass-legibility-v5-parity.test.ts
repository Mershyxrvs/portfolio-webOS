import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  MAX_GHOST_TEXT_CONTRAST,
  MIN_BODY_TEXT_CONTRAST,
  compositeOver,
  contrastRatio,
  effectiveBodySurface,
  extractGlassTokens,
  ghostedTextContrast,
  parseCssColor,
  relativeLuminance,
} from './os/glassSurface';

/**
 * v5 parity 09: glass legibility over overlapping windows.
 *
 * The window surface is a design contract expressed as CSS custom properties,
 * so this seam reads the real `index.css` instead of duplicating its colours.
 * It then composites those surfaces over the worst-case wallpaper regions
 * (sampled from the shipped day/night artwork) and checks:
 *  - long body text keeps >= 4.5:1 contrast in both themes,
 *  - text from a window behind is not readable through the window in front,
 *  - the wallpaper still shows through (the panel is not flat opaque),
 *  - reduced-transparency / low-power fallbacks change no layout property.
 */

const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');

// Worst-case wallpaper samples from public/assets (1920x1080, resampled):
// day: darkest forest pixel rgb(13,29,11), brightest cloud rgb(255,255,254);
// night: darkest pixel rgb(3,11,5), brightest warm horizon rgb(238,202,166).
const DAY_DARKEST = { r: 13, g: 29, b: 11, a: 1 };
const DAY_BRIGHTEST = { r: 255, g: 255, b: 254, a: 1 };
const NIGHT_DARKEST = { r: 3, g: 11, b: 5, a: 1 };
const NIGHT_BRIGHTEST = { r: 238, g: 202, b: 166, a: 1 };

// Back-window text at each theme's extreme: a dark label behind light glass
// and a light label behind dark glass.
const LIGHT_BACK_TEXT = { r: 23, g: 23, b: 23, a: 1 };
const DARK_BACK_TEXT = { r: 245, g: 245, b: 245, a: 1 };

/** Return the declarations inside the first rule whose selector matches. */
function ruleBody(source: string, selector: string): string | null {
  const index = source.indexOf(selector);
  if (index === -1) return null;
  const open = source.indexOf('{', index);
  if (open === -1) return null;
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') {
      depth--;
      if (depth === 0) return source.slice(open + 1, i);
    }
  }
  return null;
}

describe('glass surface math', () => {
  it('parses the colour formats the tokens use', () => {
    expect(parseCssColor('rgba(255, 255, 255, 0.9)')).toEqual({ r: 255, g: 255, b: 255, a: 0.9 });
    expect(parseCssColor('#1f2937')).toEqual({ r: 31, g: 41, b: 55, a: 1 });
    expect(parseCssColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseCssColor('not-a-colour')).toBeNull();
  });

  it('composites a translucent layer over an opaque backdrop', () => {
    const half = compositeOver({ r: 255, g: 0, b: 0, a: 0.5 }, { r: 255, g: 255, b: 255, a: 1 });
    expect(half.r).toBe(255);
    expect(half.g).toBeCloseTo(127.5, 5);
    expect(half.b).toBeCloseTo(127.5, 5);
    expect(half.a).toBe(1);
  });

  it('computes WCAG relative luminance and contrast', () => {
    const black = { r: 0, g: 0, b: 0 };
    const white = { r: 255, g: 255, b: 255 };
    expect(relativeLuminance(black)).toBe(0);
    expect(relativeLuminance(white)).toBeCloseTo(1, 5);
    expect(contrastRatio(white, black)).toBeCloseTo(21, 1);
  });

  it('extracts light and dark tokens from css text', () => {
    const light = extractGlassTokens(css, 'light');
    const dark = extractGlassTokens(css, 'dark');
    expect(light.windowSurface.a).toBeGreaterThan(0);
    expect(dark.windowSurface.a).toBeGreaterThan(0);
    expect(light.bodyText).not.toEqual(dark.bodyText);
  });
});

describe('window body legibility (v5 parity 09)', () => {
  const light = extractGlassTokens(css, 'light');
  const dark = extractGlassTokens(css, 'dark');

  it.each([
    ['light over the darkest day region', light, DAY_DARKEST],
    ['light over the brightest day region', light, DAY_BRIGHTEST],
    ['dark over the darkest night region', dark, NIGHT_DARKEST],
    ['dark over the brightest night region', dark, NIGHT_BRIGHTEST],
  ])('long body text passes 4.5:1 in %s', (_label, tokens, wallpaper) => {
    const surface = effectiveBodySurface(tokens, wallpaper);
    expect(contrastRatio(tokens.bodyText, surface)).toBeGreaterThanOrEqual(MIN_BODY_TEXT_CONTRAST);
  });

  it.each([
    ['light theme, day wallpaper', light, DAY_BRIGHTEST, LIGHT_BACK_TEXT],
    ['dark theme, night wallpaper', dark, NIGHT_BRIGHTEST, DARK_BACK_TEXT],
  ])('text from a window behind is not readable through the front window (%s)', (_label, tokens, wallpaper, backText) => {
    expect(ghostedTextContrast(tokens, wallpaper, backText)).toBeLessThan(MAX_GHOST_TEXT_CONTRAST);
  });

  it.each([
    ['light', light],
    ['dark', dark],
  ])('the %s window surface stays translucent, so the wallpaper shows through', (_theme, tokens) => {
    expect(tokens.windowSurface.a).toBeLessThan(1);
    const overBright = compositeOver(tokens.windowSurface, { r: 255, g: 255, b: 255, a: 1 });
    const overDark = compositeOver(tokens.windowSurface, { r: 0, g: 0, b: 0, a: 1 });
    const maxChannelDelta = Math.max(
      Math.abs(overBright.r - overDark.r),
      Math.abs(overBright.g - overDark.g),
      Math.abs(overBright.b - overDark.b),
    );
    expect(maxChannelDelta).toBeGreaterThanOrEqual(12);
  });

  it('the window rules actually consume the tokens', () => {
    expect(css).toMatch(/background-color:\s*var\(--os-window-surface\)/);
    expect(css).toMatch(/\[data-window-body\][^{]*\{[^}]*var\(--os-window-body-scrim\)/s);
  });
});

describe('reduced-transparency and low-power fallbacks keep the layout', () => {
  const LAYOUT_PROPERTIES = [
    'display', 'position', 'width', 'height', 'min-width', 'min-height', 'max-width', 'max-height',
    'padding', 'margin', 'inset', 'top', 'right', 'bottom', 'left', 'flex', 'grid', 'gap',
    'overflow', 'border-radius', 'font-size', 'line-height', 'transform',
  ];

  function declarations(block: string): string[] {
    return Array.from(block.matchAll(/([a-z-]+)\s*:/gi), (m) => m[1].toLowerCase());
  }

  it.each([
    ['prefers-reduced-transparency', ruleBody(css, '@media (prefers-reduced-transparency: reduce)')!],
    ['low-power surfaces', ruleBody(css, '[data-low-power="true"] .glass {')!],
    ['low-power motion', ruleBody(css, '[data-low-power="true"] *')!],
  ])('the %s fallback only changes surface and motion, never layout', (_label, block) => {
    expect(block.length).toBeGreaterThan(0);
    const props = declarations(block);
    expect(props.length).toBeGreaterThan(0);
    for (const prop of props) {
      expect(LAYOUT_PROPERTIES, `layout property "${prop}" in fallback`).not.toContain(prop);
    }
  });
});
