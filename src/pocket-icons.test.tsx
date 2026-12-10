import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { Camera, UserRound } from 'lucide-react';
import App from './App';
import { APPS, appById } from './apps/registry';
import { PocketFolder } from './components/PocketFolder';
import { InstagramGlyph } from './components/BrandIcons';

/**
 * v4 ticket 03 — pocket folder icons & recreated glyphs.
 *
 * Behavior/registry-data/SVG-presence seam only: registry glyph + variant
 * data, SVG structure (document cards, code motif text, trophy glyph svg),
 * accessible names, and inline-transform behavior on hover. Never class
 * names or test-only attributes. Visual depth/glass feel is manual-only.
 */
function mockMatchMedia(opts: { mobile?: boolean; reducedMotion?: boolean } = {}) {
  const { mobile = false, reducedMotion = true } = opts;
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: mobile ? 375 : 1280,
  });
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-color-scheme: dark')
        ? false
        : query.includes('prefers-reduced-motion')
          ? reducedMotion
          : query.includes('max-width')
            ? mobile
            : false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

async function renderDesktop(opts: { reducedMotion?: boolean } = {}) {
  mockMatchMedia({ reducedMotion: opts.reducedMotion ?? true });
  const utils = render(<App />);
  const splash = screen.queryByTestId('boot-splash');
  if (splash) fireEvent.click(splash);
  // v4-02: boot/reduced-motion lands on locked — unlock to reach the desktop.
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
  return utils;
}

function pointer(el: HTMLElement, type: 'pointerenter' | 'pointerdown' | 'pointerup' | 'pointerleave', pointerType: string) {
  const ev = new MouseEvent(type === 'pointerenter' ? 'pointerover' : type === 'pointerleave' ? 'pointerout' : type, { bubbles: true, cancelable: true });
  Object.defineProperty(ev, 'pointerType', { value: pointerType });
  fireEvent(el, ev);
  if (type === 'pointerenter') fireEvent.mouseEnter(el);
  if (type === 'pointerleave') fireEvent.mouseLeave(el);
}

/** Inline styles of the SVG document groups inside an element (behavior read). */
function docGroupTransforms(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll('svg g')).map((g) => (g as SVGGElement).style?.transform ?? '');
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  mockMatchMedia();
});
afterEach(() => cleanup());

describe('v4-03 registry glyphs & folder variants (data seam)', () => {
  it('About Me glyph is the person silhouette (UserRound) on the blue gradient', () => {
    const about = appById('about-me')!;
    expect(about.icon).toBe(UserRound);
    expect(about.gradient).toMatch(/blue/);
  });

  it('Feeds glyph is the inline Instagram camera (not lucide Camera) on pink-orange', () => {
    const feeds = appById('feeds')!;
    expect(feeds.icon).toBe(InstagramGlyph);
    expect(feeds.icon).not.toBe(Camera);
    expect(feeds.gradient).toMatch(/pink/);
    expect(feeds.gradient).toMatch(/orange/);
  });

  it('folderVariant is registry data: projects=code, experience=trophy, app entries none', () => {
    expect(appById('projects')!.folderVariant).toBe('code');
    expect(appById('experience')!.folderVariant).toBe('trophy');
    for (const app of APPS) {
      if (app.desktopKind !== 'folder') expect(app.folderVariant, app.id).toBeUndefined();
    }
  });
});

describe('PocketFolder component (SVG structure)', () => {
  it('code variant: documents peeking + code-lines front document with >_ motif, no trophy glyph', () => {
    const { container } = render(<PocketFolder variant="code" />);
    const svgs = container.querySelectorAll('svg');
    expect(svgs.length).toBe(1);
    // Back panel + documents + line details + front pocket: many rects.
    expect(container.querySelectorAll('rect').length).toBeGreaterThanOrEqual(8);
    expect(container.textContent).toContain('>_');
  });

  it('trophy variant: documents carry a nested trophy glyph svg and no code motif', () => {
    const { container } = render(<PocketFolder variant="trophy" />);
    expect(container.querySelectorAll('svg').length).toBeGreaterThanOrEqual(2);
    expect(container.querySelectorAll('rect').length).toBeGreaterThanOrEqual(6);
    expect(container.textContent).not.toContain('>_');
  });

  it('peeked documents translate up via inline transform; static by default', () => {
    const { container, rerender } = render(<PocketFolder variant="code" peeked={false} />);
    const before = docGroupTransforms(container);
    expect(before.some((t) => /translateY\(-/.test(t))).toBe(false);
    rerender(<PocketFolder variant="code" peeked />);
    const after = docGroupTransforms(container);
    expect(after.some((t) => /translateY\(-[1-9]/.test(t))).toBe(true);
  });
});

describe('desktop pocket folders (public UI seam)', () => {
  it('Projects renders code pocket, Experience renders trophy pocket, app entries keep 1-svg squircle tiles', async () => {
    await renderDesktop();
    const projects = screen.getByRole('button', { name: 'Open Projects' });
    expect(projects.textContent).toContain('Projects');
    expect(projects.querySelector('svg')?.textContent).toContain('>_');
    expect(projects.querySelectorAll('rect').length).toBeGreaterThanOrEqual(8);

    const experience = screen.getByRole('button', { name: 'Open Experience' });
    expect(experience.querySelectorAll('svg').length).toBeGreaterThanOrEqual(2);

    for (const app of APPS) {
      if (app.desktopKind === 'app') {
        const entry = screen.getByRole('button', { name: `Open ${app.title}` });
        expect(entry.querySelectorAll('svg').length, `${app.id} squircle tile`).toBe(1);
        expect(entry.querySelector('svg')).not.toBeNull();
      }
    }
    expect(document.body.textContent ?? '').not.toMatch(/\p{Extended_Pictographic}/u);
  });

  it('mouse hover peeks pocket documents up; touch hover does not', async () => {
    await renderDesktop({ reducedMotion: false });
    const entry = screen.getByRole('button', { name: 'Open Projects' }) as HTMLElement;
    pointer(entry, 'pointerenter', 'mouse');
    await waitFor(() => {
      expect(docGroupTransforms(entry).some((t) => /translateY\(-[1-9]/.test(t))).toBe(true);
    }, { timeout: 2500 });
    pointer(entry, 'pointerleave', 'mouse');

    cleanup();
    await renderDesktop({ reducedMotion: false });
    const touchEntry = screen.getByRole('button', { name: 'Open Experience' }) as HTMLElement;
    pointer(touchEntry, 'pointerenter', 'touch');
    await new Promise((r) => setTimeout(r, 350));
    expect(docGroupTransforms(touchEntry).some((t) => /translateY\(-/.test(t))).toBe(false);
  });

  it('reduced motion: hover never peeks documents and the folder still opens', async () => {
    await renderDesktop({ reducedMotion: true });
    const entry = screen.getByRole('button', { name: 'Open Projects' }) as HTMLElement;
    pointer(entry, 'pointerenter', 'mouse');
    await new Promise((r) => setTimeout(r, 250));
    expect(docGroupTransforms(entry).some((t) => /translateY\(-/.test(t))).toBe(false);
    fireEvent.click(entry);
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
  });
});
