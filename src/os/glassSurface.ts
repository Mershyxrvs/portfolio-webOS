/**
 * Glass legibility math (v5 parity 09).
 *
 * The window surface is a design contract: the colours live as CSS custom
 * properties in `index.css` (`--os-window-surface`, `--os-window-body-scrim`,
 * `--os-window-text`) and this module composites them over wallpaper samples
 * to answer the two questions that matter:
 *
 *  - is long body text still readable (>= 4.5:1) on the stronger scrim?
 *  - is text from a window behind unreadable (< 3:1) through the window in
 *    front, while the surface stays translucent enough to show the wallpaper?
 *
 * Pure colour math only: no DOM, no React, no CSS parsing beyond the handful
 * of custom properties the contract names.
 */

export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

/** Colour with no alpha component (an opaque backdrop). */
export type Rgb = Pick<Rgba, 'r' | 'g' | 'b'>;

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const FUNCTIONAL = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i;

/** Parse `#rgb`, `#rrggbb`, `rgb(...)` and `rgba(...)`; null for anything else. */
export function parseCssColor(value: string): Rgba | null {
  const text = value.trim();
  const hex = HEX.exec(text);
  if (hex) {
    const digits = hex[1];
    const full = digits.length === 3 ? digits.split('').map((d) => d + d).join('') : digits;
    return {
      r: parseInt(full.slice(0, 2), 16),
      g: parseInt(full.slice(2, 4), 16),
      b: parseInt(full.slice(4, 6), 16),
      a: 1,
    };
  }
  const fn = FUNCTIONAL.exec(text);
  if (fn) {
    return { r: Number(fn[1]), g: Number(fn[2]), b: Number(fn[3]), a: fn[4] === undefined ? 1 : Number(fn[4]) };
  }
  return null;
}

/** Source-over compositing of `fg` onto `bg` (bg may itself be translucent). */
export function compositeOver(fg: Rgba, bg: Rgba): Rgba {
  const a = fg.a + bg.a * (1 - fg.a);
  if (a === 0) return { r: 0, g: 0, b: 0, a: 0 };
  const mix = (f: number, b: number) => (f * fg.a + b * bg.a * (1 - fg.a)) / a;
  return { r: mix(fg.r, bg.r), g: mix(fg.g, bg.g), b: mix(fg.b, bg.b), a };
}

/** WCAG 2.x relative luminance (sRGB, 0..1). */
export function relativeLuminance(color: Rgb): number {
  const channel = (value: number) => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
}

/** WCAG contrast ratio between two colours (1..21). */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

export interface GlassTokens {
  /** Base window surface (title bar and body). */
  windowSurface: Rgba;
  /** Extra scrim painted behind the window body, where long text lives. */
  bodyScrim: Rgba;
  /** Representative body text colour for the theme. */
  bodyText: Rgba;
}

const TOKEN_NAMES = {
  windowSurface: '--os-window-surface',
  bodyScrim: '--os-window-body-scrim',
  bodyText: '--os-window-text',
} as const;

/**
 * Declarations inside the first rule whose selector text matches, brace-aware
 * so nested blocks (`@media`, `@supports`) are walked correctly. Shared by the
 * token reader here and the legibility test's fallback-rule checks.
 */
export function extractRuleBody(css: string, selector: string): string | null {
  let from = 0;
  while (from < css.length) {
    const index = css.indexOf(selector, from);
    if (index === -1) return null;
    const open = css.indexOf('{', index);
    if (open === -1) return null;
    // Reject a hit that is not a rule selector: between it and the next `{`
    // there must be no declaration terminator (e.g. `.dark` inside
    // `@custom-variant dark (&:where(.dark, .dark *));`).
    if (!/[;}]/.test(css.slice(index + selector.length, open))) {
      let depth = 0;
      for (let i = open; i < css.length; i++) {
        if (css[i] === '{') depth++;
        if (css[i] === '}') {
          depth--;
          if (depth === 0) return css.slice(open + 1, i);
        }
      }
      return null;
    }
    from = index + selector.length;
  }
  return null;
}

/** Declarations of the first top-level rule with this exact selector. */
function themeDeclarations(css: string, selector: string): string {
  const body = extractRuleBody(css, selector);
  if (body === null) throw new Error(`index.css is missing the ${selector} block`);
  return body;
}

function readToken(block: string, name: string, theme: string): Rgba {
  const match = new RegExp(`${name}\\s*:\\s*([^;]+);`).exec(block);
  const color = match ? parseCssColor(match[1]) : null;
  if (!color) throw new Error(`index.css is missing ${name} for the ${theme} theme`);
  return color;
}

/** Read the window-surface contract for one theme out of `index.css` text. */
export function extractGlassTokens(css: string, theme: 'light' | 'dark'): GlassTokens {
  const block = themeDeclarations(css, theme === 'light' ? ':root' : '.dark');
  return {
    windowSurface: readToken(block, TOKEN_NAMES.windowSurface, theme),
    bodyScrim: readToken(block, TOKEN_NAMES.bodyScrim, theme),
    bodyText: readToken(block, TOKEN_NAMES.bodyText, theme),
  };
}

/** The surface long body text actually sits on: scrim over window over wallpaper. */
export function effectiveBodySurface(tokens: GlassTokens, wallpaper: Rgba): Rgba {
  return compositeOver(tokens.bodyScrim, compositeOver(tokens.windowSurface, wallpaper));
}

/**
 * Contrast of text from a window behind, seen through this window's surface.
 * Uses only the base surface (the title-bar case) so it is the conservative
 * bound; the body scrim can only push it further toward the surface colour.
 */
export function ghostedTextContrast(tokens: GlassTokens, wallpaper: Rgba, backText: Rgba): number {
  const surrounding = compositeOver(tokens.windowSurface, wallpaper);
  const ghosted = compositeOver(tokens.windowSurface, backText);
  return contrastRatio(ghosted, surrounding);
}

/** WCAG AA for normal-size body text. */
export const MIN_BODY_TEXT_CONTRAST = 4.5;
/** Below WCAG's 3:1 large-text floor, a ghost is not readable text. */
export const MAX_GHOST_TEXT_CONTRAST = 3;
