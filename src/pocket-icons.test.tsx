import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { Camera, UserRound } from 'lucide-react';
import App from './App';
import { APPS, appById } from './apps/registry';
import { InstagramGlyph } from './components/BrandIcons';

/**
 * v4 ticket 03 pocket folders + recreated glyphs — v4 code-review rewrite.
 * Behavior/registry-data seam only: accessible names, registry
 * `folderVariant` data, and hover-dispatch behavior (the entry stays
 * named/usable and opens after hover). No class-name, SVG-structure
 * (rect/svg counts, motif text), or transform-value assertions: the peek
 * lift/stagger visual itself is manual-only (see README manual list).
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

function pointer(el: HTMLElement, type: 'pointerenter' | 'pointerleave', pointerType: string) {
  const ev = new MouseEvent(type === 'pointerenter' ? 'pointerover' : 'pointerout', { bubbles: true, cancelable: true });
  Object.defineProperty(ev, 'pointerType', { value: pointerType });
  fireEvent(el, ev);
  if (type === 'pointerenter') fireEvent.mouseEnter(el);
  else fireEvent.mouseLeave(el);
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

describe('desktop pocket folders (public UI seam)', () => {
  it('every desktop entry is present by accessible name and folder entries open their apps', async () => {
    await renderDesktop();
    for (const app of APPS) {
      expect(screen.getByRole('button', { name: `Open ${app.title}` }), app.id).toBeInTheDocument();
    }
    fireEvent.click(screen.getByRole('button', { name: 'Open Projects' }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Open Experience' }));
    expect(await screen.findByRole('dialog', { name: /experience/i })).toBeInTheDocument();
    expect(document.body.textContent ?? '').not.toMatch(/\p{Extended_Pictographic}/u);
  });

  // Hover dispatch behavior only: mouse/touch hover must leave the entry
  // named and able to open. The peek visual (lift/stagger) is manual-only.
  it('mouse hover dispatched on Projects: entry still opens (peek visual is manual-only)', async () => {
    await renderDesktop({ reducedMotion: false });
    const entry = screen.getByRole('button', { name: 'Open Projects' }) as HTMLElement;
    pointer(entry, 'pointerenter', 'mouse');
    expect(screen.getByRole('button', { name: 'Open Projects' })).toBeInTheDocument();
    pointer(entry, 'pointerleave', 'mouse');
    fireEvent.click(entry);
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
  });

  it('touch hover dispatched on Experience: entry still opens (no stuck hover state)', async () => {
    await renderDesktop({ reducedMotion: false });
    const entry = screen.getByRole('button', { name: 'Open Experience' }) as HTMLElement;
    pointer(entry, 'pointerenter', 'touch');
    expect(screen.getByRole('button', { name: 'Open Experience' })).toBeInTheDocument();
    fireEvent.click(entry);
    expect(await screen.findByRole('dialog', { name: /experience/i })).toBeInTheDocument();
  });

  it('reduced motion: hover dispatched, folder still opens', async () => {
    await renderDesktop({ reducedMotion: true });
    const entry = screen.getByRole('button', { name: 'Open Projects' }) as HTMLElement;
    pointer(entry, 'pointerenter', 'mouse');
    fireEvent.click(entry);
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
  });
});
