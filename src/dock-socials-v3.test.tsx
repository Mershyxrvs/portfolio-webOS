import { useRef, useState } from 'react';
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import App from './App';
import { content } from './content/content';
import { ConfirmPopover } from './components/ConfirmPopover';

/**
 * v3 ticket 01 — dock cursor physics + social confirmation popover.
 * Behavior only: inline transform scale, animation style, focus, link
 * target/href, and rendered copy (no class-name assertions).
 */

const APP_ORDER = ['about-me', 'projects', 'feeds', 'certifications', 'resume', 'contact', 'terminal'];
let rectCallsOnDockItems = 0;

function mockMatchMedia(opts: { reducedMotion?: boolean; mobile?: boolean } = {}) {
  const { reducedMotion = false, mobile = false } = opts;
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: mobile ? 375 : 1280 });
  Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: 800 });
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-color-scheme: dark') ? false
        : query.includes('prefers-reduced-motion') ? reducedMotion
        : query.includes('max-width') ? mobile : false,
      media: query, addEventListener: () => {}, removeEventListener: () => {},
    }),
  });
}

function rect(x: number, y: number, w = 48, h = 48) {
  return { x, y, width: w, height: h, left: x, top: y, right: x + w, bottom: y + h, toJSON: () => ({}) } as DOMRect;
}

function mockRects() {
  rectCallsOnDockItems = 0;
  const orig = HTMLElement.prototype.getBoundingClientRect;
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    const dock = this.closest?.('[data-dock-app]');
    if (dock) {
      if (this.hasAttribute?.('data-dock-app')) rectCallsOnDockItems++;
      const i = APP_ORDER.indexOf(dock.getAttribute('data-dock-app') ?? '');
      return rect(400 + i * 56, 720);
    }
    const social = this.closest?.('[data-dock-social]');
    if (social) {
      if (this.hasAttribute?.('data-dock-social')) rectCallsOnDockItems++;
      const id = social.getAttribute('data-dock-social');
      // Desktop: github center 800, linkedin 856. Mobile widths handled by
      // same centers being clamped in popover positioning (375 viewport).
      return rect(id === 'github' ? 776 : 832, 720, 48, 48);
    }
    return orig.call(this);
  };
  return () => { HTMLElement.prototype.getBoundingClientRect = orig; };
}

let restoreRects: () => void = () => {};

async function renderDesktop(opts: { reducedMotion?: boolean } = {}) {
  mockMatchMedia({ reducedMotion: opts.reducedMotion ?? false });
  restoreRects = mockRects();
  const utils = render(<App />);
  const splash = screen.queryByTestId('boot-splash');
  if (splash) fireEvent.click(splash);
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
  return utils;
}

async function renderMobile() {
  mockMatchMedia({ mobile: true });
  restoreRects = mockRects();
  const utils = render(<App />);
  const splash = screen.queryByTestId('boot-splash');
  if (splash) fireEvent.click(splash);
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
  return utils;
}

function scaleOf(el: HTMLElement): number {
  const m = (el.style.transform || '').match(/scale\(([\d.]+)\)/);
  return m ? Number(m[1]) : 1;
}
function dockScale(title: string) {
  return scaleOf(screen.getByRole('button', { name: new RegExp(`${title}.*dock`, 'i') }) as HTMLElement);
}
const github = () => content.identity.socials.find((s) => s.id === 'github')!;
const linkedin = () => content.identity.socials.find((s) => s.id === 'linkedin')!;
const confirmTitle = (label: string) => content.copy.confirmPopover.titleVisit.replace('{label}', label);

afterEach(() => { cleanup(); restoreRects(); document.documentElement.removeAttribute('data-low-power'); delete (window.navigator as any).hardwareConcurrency; });
beforeEach(() => { localStorage.clear(); document.documentElement.className = ''; mockMatchMedia(); });

describe('dock magnification via motion values', () => {
  it('magnifies by cursor distance (spring settles near max over the hovered icon) and settles on leave', async () => {
    await renderDesktop();
    const dock = screen.getByRole('navigation', { name: /dock/i });
    fireEvent.mouseEnter(dock, { clientX: 480 });
    fireEvent.mouseMove(dock, { clientX: 480 });
    await waitFor(() => expect(dockScale('Projects')).toBeGreaterThan(1.2), { timeout: 2500 });
    expect(dockScale('Projects')).toBeLessThanOrEqual(1.29);
    const about = dockScale('About Me');
    const feeds = dockScale('Feeds');
    expect(about).toBeGreaterThan(1.05); expect(about).toBeLessThan(1.28);
    expect(feeds).toBeGreaterThan(1.05); expect(feeds).toBeLessThan(1.28);
    expect(dockScale('Terminal')).toBeLessThan(1.05);
    // Halfway between Projects (480) and Feeds (536): equal mid scales.
    fireEvent.mouseMove(dock, { clientX: 508 });
    await waitFor(() => {
      expect(dockScale('Projects')).toBeGreaterThan(1.05);
      expect(dockScale('Projects')).toBeLessThan(1.28);
      expect(Math.abs(dockScale('Projects') - dockScale('Feeds'))).toBeLessThan(0.05);
    }, { timeout: 2500 });
    fireEvent.mouseLeave(dock);
    await waitFor(() => expect(dockScale('Projects')).toBeLessThan(1.05), { timeout: 2500 });
  });

  it('measures dock centers once per hover session, not per mousemove', async () => {
    await renderDesktop();
    const dock = screen.getByRole('navigation', { name: /dock/i });
    fireEvent.mouseEnter(dock, { clientX: 480 });
    fireEvent.mouseMove(dock, { clientX: 480 });
    await waitFor(() => expect(dockScale('Projects')).toBeGreaterThan(1.15), { timeout: 2500 });
    const afterFirst = rectCallsOnDockItems;
    expect(afterFirst).toBeGreaterThan(0);
    fireEvent.mouseMove(dock, { clientX: 500 });
    fireEvent.mouseMove(dock, { clientX: 520 });
    fireEvent.mouseMove(dock, { clientX: 540 });
    expect(rectCallsOnDockItems).toBe(afterFirst);
  });

  it('focus magnification follows the focused icon center', async () => {
    await renderDesktop();
    fireEvent.focus(screen.getByRole('button', { name: /feeds.*dock/i }));
    await waitFor(() => expect(dockScale('Feeds')).toBeGreaterThan(1.2), { timeout: 2500 });
  });

  it('no magnification under reduced motion or low power', async () => {
    await renderDesktop({ reducedMotion: true });
    const dock = screen.getByRole('navigation', { name: /dock/i });
    fireEvent.mouseMove(dock, { clientX: 480 });
    expect(dockScale('Projects')).toBe(1);
    cleanup();
    Object.defineProperty(window.navigator, 'hardwareConcurrency', { configurable: true, value: 1 });
    restoreRects();
    await renderDesktop();
    fireEvent.mouseMove(screen.getByRole('navigation', { name: /dock/i }), { clientX: 480 });
    expect(dockScale('Projects')).toBe(1);
  });
});

describe('dock launch bounce gating', () => {
  it('bounces on a real open transition, not on re-clicking the open app', async () => {
    await renderDesktop();
    const animName = () => {
      const btn = screen.getByRole('button', { name: /projects.*dock/i }) as HTMLElement;
      const el = btn.querySelector<HTMLElement>('[data-launch-bounce]');
      return el?.style.animation ?? '';
    };
    fireEvent.click(screen.getByRole('button', { name: /projects.*dock/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    expect(animName()).toContain('dockLaunchBounce');
    await waitFor(() => expect(animName()).not.toContain('dockLaunchBounce'), { timeout: 3000 });
    fireEvent.click(screen.getByRole('button', { name: /projects.*dock/i }));
    expect(screen.getByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    expect(animName()).not.toContain('dockLaunchBounce');
  });

  it('bounces when restoring a minimized app from the dock', async () => {
    await renderDesktop();
    fireEvent.click(screen.getByRole('button', { name: /projects.*dock/i }));
    await screen.findByRole('dialog', { name: /projects/i });
    fireEvent.click(screen.getByRole('button', { name: /minimize projects window/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /projects/i })).not.toBeInTheDocument(), { timeout: 3000 });
    fireEvent.click(screen.getByRole('button', { name: /projects.*dock/i }));
    const btn = screen.getByRole('button', { name: /projects.*dock/i }) as HTMLElement;
    expect(btn.querySelector<HTMLElement>('[data-launch-bounce]')?.style.animation ?? '').toContain('dockLaunchBounce');
  });
});

describe('dock socials + confirmation popover', () => {
  it('renders GitHub and LinkedIn dock icons with accessible names after the apps', async () => {
    await renderDesktop();
    expect(screen.getByRole('button', { name: /github \(dock\)/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /linkedin \(dock\)/i })).toBeInTheDocument();
    const githubBtn = screen.getByRole('button', { name: /github \(dock\)/i });
    const terminalBtn = screen.getByRole('button', { name: /terminal.*dock/i });
    // Divider sits between the app group and the socials.
    const dock = screen.getByRole('navigation', { name: /dock/i });
    const order = Array.from(dock.querySelectorAll('button')).map((b) => b.getAttribute('aria-label'));
    expect(order.indexOf(terminalBtn.getAttribute('aria-label'))).toBeLessThan(order.indexOf(githubBtn.getAttribute('aria-label')));
    expect(dock.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  it('opens confirmation popover: destination text, Cancel focused first, Open link opens new tab with content URL', async () => {
    await renderDesktop();
    const trigger = screen.getByRole('button', { name: /github \(dock\)/i });
    fireEvent.click(trigger);
    expect(await screen.findByText(confirmTitle(github().label))).toBeInTheDocument();
    expect(screen.getByText(new RegExp(github().url.replace(/\//g, '\\/')))).toBeInTheDocument();
    const cancel = screen.getByRole('button', { name: content.copy.confirmPopover.cancel });
    expect(document.activeElement).toBe(cancel);
    const visit = screen.getByRole('link', { name: content.copy.confirmPopover.visit }) as HTMLAnchorElement;
    expect(visit.href).toBe(github().url);
    expect(visit.target).toBe('_blank');
    expect(visit.rel).toContain('noopener');
  });

  it('Cancel dismisses and returns focus to the trigger; no navigation happened', async () => {
    await renderDesktop();
    const trigger = screen.getByRole('button', { name: /linkedin \(dock\)/i });
    fireEvent.click(trigger);
    expect(await screen.findByText(confirmTitle(linkedin().label))).toBeInTheDocument();
    expect(screen.getByText(new RegExp(linkedin().url.replace(/\//g, '\\/')))).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByText(confirmTitle(linkedin().label))).not.toBeInTheDocument());
    expect(document.activeElement).toBe(trigger);
  });

  it('Esc dismisses and returns focus to the trigger', async () => {
    await renderDesktop();
    const trigger = screen.getByRole('button', { name: /github \(dock\)/i });
    fireEvent.click(trigger);
    expect(await screen.findByText(confirmTitle(github().label))).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByText(confirmTitle(github().label))).not.toBeInTheDocument());
    expect(document.activeElement).toBe(trigger);
  });

  it('outside click dismisses and returns focus to the trigger', async () => {
    await renderDesktop();
    const trigger = screen.getByRole('button', { name: /github \(dock\)/i });
    fireEvent.click(trigger);
    expect(await screen.findByText(confirmTitle(github().label))).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    await waitFor(() => expect(screen.queryByText(confirmTitle(github().label))).not.toBeInTheDocument());
    expect(document.activeElement).toBe(trigger);
  });

  it('popover appears without animation gating issues under reduced motion (still focus-Cancel)', async () => {
    await renderDesktop({ reducedMotion: true });
    const trigger = screen.getByRole('button', { name: /github \(dock\)/i });
    fireEvent.click(trigger);
    expect(await screen.findByText(confirmTitle(github().label))).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByText(confirmTitle(github().label))).not.toBeInTheDocument());
    expect(document.activeElement).toBe(trigger);
  });
});

describe('unavailable popover variant (shared component, for ticket 04)', () => {
  function Harness() {
    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const [open, setOpen] = useState(false);
    const copy = content.copy.confirmPopover;
    return (
      <div>
        <button type="button" ref={triggerRef} onClick={() => setOpen(true)}>Dead project link</button>
        {open && (
          <ConfirmPopover
            variant="unavailable"
            anchorRef={triggerRef}
            title={copy.unavailableTitle}
            body={copy.unavailableBody}
            dismissLabel={copy.unavailableDismiss}
            onDismiss={() => setOpen(false)}
          />
        )}
      </div>
    );
  }
  it('renders sorry copy, lands focus on dismiss, Esc returns focus to trigger', async () => {
    mockMatchMedia(); restoreRects = mockRects();
    render(<Harness />);
    const trigger = screen.getByRole('button', { name: 'Dead project link' });
    fireEvent.click(trigger);
    const copy = content.copy.confirmPopover;
    expect(await screen.findByText(copy.unavailableTitle)).toBeInTheDocument();
    expect(screen.getByText(copy.unavailableBody)).toBeInTheDocument();
    const dismissBtn = screen.getByRole('button', { name: copy.unavailableDismiss });
    expect(document.activeElement).toBe(dismissBtn);
    expect(screen.queryByRole('link', { name: content.copy.confirmPopover.visit })).not.toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByText(copy.unavailableTitle)).not.toBeInTheDocument());
    expect(document.activeElement).toBe(trigger);
  });
});

describe('mobile socials', () => {
  it('socials tappable -> popover clamped in viewport; dock tiles stay static (no magnification/bounce)', async () => {
    await renderMobile();
    const trigger = await screen.findByRole('button', { name: /github \(dock\)/i });
    fireEvent.click(trigger);
    expect(await screen.findByText(confirmTitle(github().label))).toBeInTheDocument();
    const popover = screen.getByRole('dialog', { name: confirmTitle(github().label) }) as HTMLElement;
    const left = parseFloat(popover.style.left || '0');
    expect(left).toBeGreaterThanOrEqual(8);
    expect(left).toBeLessThanOrEqual(375 - 8);
    // No magnification on touch dock.
    const dock = screen.getByRole('navigation', { name: /dock/i });
    fireEvent.mouseMove(dock, { clientX: 480 });
    expect(dockScale('Projects')).toBe(1);
    // App tap still opens, without bounce.
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByText(confirmTitle(github().label))).not.toBeInTheDocument());
    const projectsBtn = screen.getByRole('button', { name: /projects.*dock/i }) as HTMLElement;
    fireEvent.click(projectsBtn);
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    expect(projectsBtn.querySelector('[data-launch-bounce]')).toBeNull();
  });
});
