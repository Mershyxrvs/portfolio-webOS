import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from './App';
import { content } from './content/content';
import { MENU_BAR_HEIGHT } from './os/windowManager';
import { resetAppLocationForTests } from './os/appLocation';

/**
 * v5 parity 10 integration seam: the desktop home composition, the minimal
 * recruiter widget, the cascade fallback, mobile's single sheet, and the 3D
 * avatar on identity surfaces. Geometry assertions only cover the stated
 * contract (left alignment, side-by-side vs cascade, work-area fit); pixel
 * proportions remain a manual visual check.
 */

function mockViewport(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: height });
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-reduced-motion') || (width < 768 && query.includes('max-width')),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

function visit(search = '') {
  window.history.replaceState({}, '', `/${search}`);
}

async function renderDesktop(width: number, height: number) {
  mockViewport(width, height);
  visit();
  render(<App />);
  const splash = screen.queryByTestId('boot-splash');
  if (splash) fireEvent.click(splash);
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
}

function rect(win: HTMLElement) {
  return {
    left: parseFloat(win.style.left),
    top: parseFloat(win.style.top),
    width: parseFloat(win.style.width),
    height: parseFloat(win.style.height),
  };
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  resetAppLocationForTests();
});

afterEach(() => {
  cleanup();
  visit();
});

describe('desktop home composition (v5 parity 10)', () => {
  it('opens About focused in front and Projects open to the right at wide desktop', async () => {
    await renderDesktop(1920, 1080);
    const about = await screen.findByRole('dialog', { name: /about me/i });
    const projects = await screen.findByRole('dialog', { name: /projects/i });

    expect(about.dataset.focused).toBe('true');
    expect(projects.dataset.focused).toBe('false');
    expect(Number(about.style.zIndex)).toBeGreaterThan(Number(projects.style.zIndex));

    const a = rect(about);
    const p = rect(projects);
    expect(p.left).toBeGreaterThanOrEqual(a.left + a.width);
    expect(p.top).toBeGreaterThan(a.top);
  });

  it('cascades below the side-by-side threshold and keeps Projects focusable', async () => {
    await renderDesktop(1280, 800);
    const about = await screen.findByRole('dialog', { name: /about me/i });
    const projects = await screen.findByRole('dialog', { name: /projects/i });

    const a = rect(about);
    const p = rect(projects);
    expect(p.left).toBeGreaterThan(a.left);
    expect(p.top).not.toBe(a.top);

    // Reachable, not buried: the dock tile focuses the cascaded window.
    fireEvent.click(screen.getByRole('button', { name: /projects.*dock/i }));
    await waitFor(() =>
      expect(screen.getByRole('dialog', { name: /projects/i }).dataset.focused).toBe('true'),
    );
  });
});

describe('minimal recruiter widget (v5 parity 10)', () => {
  it('shows the 3D avatar, untruncated role, Bangkok + open-to-work and View Projects only', async () => {
    await renderDesktop(1920, 1080);
    const widget = screen.getByTestId('recruiter-widget');
    const w = within(widget);
    const copy = content.copy.recruiterWidget;

    expect(w.getByRole('img', { name: /avatar/i })).toHaveAttribute(
      'src',
      content.identity.avatar3dPath,
    );
    expect(w.getByText(content.identity.name)).toBeInTheDocument();
    // The full role string is in the DOM (getByText is exact): no truncation
    // marker or shortened label. Visual clamping is a CSS concern covered by
    // the manual-only checklist.
    expect(w.getByText(content.identity.role)).toBeInTheDocument();
    expect(w.getByText(content.identity.location)).toBeInTheDocument();
    expect(w.getByText(copy.openToWork)).toBeInTheDocument();
    expect(w.getByRole('button', { name: copy.viewProjects })).toBeInTheDocument();
    // Minimal: no résumé/contact shortcuts in the widget.
    expect(w.queryByRole('link')).not.toBeInTheDocument();
    expect(w.queryByRole('button', { name: /résumé|resume|contact/i })).not.toBeInTheDocument();
    expect(w.queryByText(content.identity.tagline)).not.toBeInTheDocument();
  });

  it('sits top-left under the menu bar, left-aligned with About and clear of the icon column', async () => {
    await renderDesktop(1920, 1080);
    const widget = screen.getByTestId('recruiter-widget');
    const about = await screen.findByRole('dialog', { name: /about me/i });
    const widgetLeft = parseFloat(widget.style.left);
    expect(widgetLeft).toBe(parseFloat(about.style.left));
    // Right of the 76px icon column (12px inset + tile + label padding).
    expect(widgetLeft).toBeGreaterThanOrEqual(100);
    expect(parseFloat(widget.style.top)).toBeGreaterThanOrEqual(MENU_BAR_HEIGHT);
    expect(parseFloat(widget.style.top)).toBeLessThan(rect(about).top);
  });
});

describe('mobile home stays one sheet (v5 parity 10)', () => {
  it('keeps About as the single active sheet and reaches Projects from the dock', async () => {
    mockViewport(375, 800);
    visit();
    render(<App />);
    const splash = screen.queryByTestId('boot-splash');
    if (splash) fireEvent.click(splash);
    const lock = screen.queryByTestId('lock-screen');
    if (lock) fireEvent.click(lock);

    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: /projects.*dock/i }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
  });
});

describe('3D avatar identity surfaces (v5 parity 10)', () => {
  it('About and the widget use the 3D avatar; the lock screen stays identity-text-only', async () => {
    mockViewport(1920, 1080);
    visit();
    render(<App />);
    const splash = screen.queryByTestId('boot-splash');
    if (splash) fireEvent.click(splash);
    const lock = screen.getByTestId('lock-screen');
    expect(within(lock).queryByRole('img')).not.toBeInTheDocument();
    fireEvent.click(lock);

    const about = await screen.findByRole('dialog', { name: /about me/i });
    expect(within(about).getByRole('img', { name: /avatar/i })).toHaveAttribute(
      'src',
      content.identity.avatar3dPath,
    );
    const widget = screen.getByTestId('recruiter-widget');
    expect(within(widget).getByRole('img', { name: /avatar/i })).toHaveAttribute(
      'src',
      content.identity.avatar3dPath,
    );
  });
});
