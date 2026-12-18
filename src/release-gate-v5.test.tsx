import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import App from './App';
import { APPS } from './apps/registry';
import { content } from './content/content';
import { resetProjectDetailViewStateForTests } from './apps/ProjectsWindow';
import { clearFeedsScrollTargetForTests } from './apps/FeedsWindow';

/**
 * v5 ticket 13 — release gate (public UI seam).
 *
 * Pins the gate checklist itself: the fresh-visit flow, the 30-second
 * recruiter test, the 200%-zoom presentation proxy, recruiter-widget
 * placement at desktop widths, alt text / accessible names across every app,
 * and an honest-content sweep. Pixels, glass feel and real animation pacing
 * stay manual-only (see the QA notes and README).
 */

function mockViewport(width = 1280, opts: { reducedMotion?: boolean } = {}) {
  const { reducedMotion = true } = opts;
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: 800 });
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-color-scheme: dark')
        ? false
        : query.includes('prefers-reduced-motion')
          ? reducedMotion
          : query.includes('max-width')
            ? width < 768
            : false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

async function renderApp(width = 1280, opts: { reducedMotion?: boolean } = {}) {
  mockViewport(width, opts);
  render(<App />);
  const splash = screen.queryByTestId('boot-splash');
  if (splash) fireEvent.click(splash);
  return screen.queryByTestId('lock-screen');
}

async function unlock(width = 1280) {
  const lock = await renderApp(width);
  if (lock) fireEvent.click(lock);
  return screen.findByRole('dialog', { name: /about me/i });
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  resetProjectDetailViewStateForTests();
  clearFeedsScrollTargetForTests();
});
afterEach(() => cleanup());

describe('fresh visit flow', () => {
  it('lands on the lock, Unlock opens the recruiter widget beside About, Skip opens Projects with demoexam first', async () => {
    await unlock();

    // Widget and About are both present after Unlock (the widget never
    // replaces the default window).
    expect(screen.getByTestId('recruiter-widget')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: /about me/i })).toBeInTheDocument();

    // Fresh visit again: Skip goes straight to Projects, flagship first.
    cleanup();
    const lock = await renderApp();
    fireEvent.click(
      within(lock!).getByRole('button', { name: content.copy.shell.lockSkipToProjects }),
    );
    const projects = await screen.findByRole('dialog', { name: /projects/i });
    await waitFor(() => expect(screen.queryByTestId('lock-screen')).not.toBeInTheDocument());
    const cards = projects.querySelectorAll('[data-project-card-id]');
    expect(cards.length).toBeGreaterThan(0);
    expect(cards[0].getAttribute('data-project-card-id')).toBe('demoexam');
  });
});

describe('30-second recruiter test', () => {
  it('shows name, role, location, best project, résumé and contact without hunting', async () => {
    const about = await unlock();
    const widget = screen.getByTestId('recruiter-widget');
    const w = within(widget);

    // Name, role and location are in the widget itself.
    expect(w.getByText(content.identity.name)).toBeInTheDocument();
    expect(w.getByText(content.identity.role)).toBeInTheDocument();
    expect(w.getByText(content.identity.location)).toBeInTheDocument();
    // A one-line pitch, then the three recruiter actions.
    expect(w.getByText(content.identity.tagline)).toBeInTheDocument();
    expect(w.getByRole('button', { name: content.copy.recruiterWidget.viewProjects })).toBeInTheDocument();
    expect(w.getByRole('link', { name: content.copy.recruiterWidget.downloadResume })).toHaveAttribute(
      'href',
      content.identity.resumePath,
    );
    expect(w.getByRole('button', { name: content.copy.recruiterWidget.contact })).toBeInTheDocument();

    // Best project: View Projects opens the list with demoexam first.
    fireEvent.click(w.getByRole('button', { name: content.copy.recruiterWidget.viewProjects }));
    const projects = await screen.findByRole('dialog', { name: /projects/i });
    const first = projects.querySelector('[data-project-card-id]');
    expect(first?.getAttribute('data-project-card-id')).toBe('demoexam');

    // Contact is one click from the widget as well.
    fireEvent.click(w.getByRole('button', { name: content.copy.recruiterWidget.contact }));
    expect(await screen.findByRole('dialog', { name: /contact/i })).toBeInTheDocument();

    // About stays open behind it: identity is never replaced by the widget.
    expect(about).toBeInTheDocument();
  });
});

describe('200% zoom proxy (viewport halved)', () => {
  it('at 640px wide the phone presentation takes over: no desktop windows or icon columns', async () => {
    await unlock(640);
    expect(screen.getByTestId('mobile-shell')).toBeInTheDocument();
    expect(document.querySelectorAll('[data-app-id]')).toHaveLength(0);
    expect(document.querySelector('[data-desktop-app]')).toBeNull();
    // The About sheet still carries the identity and the widget.
    const sheet = screen.getByRole('dialog', { name: /about me/i });
    expect(within(sheet).getByTestId('recruiter-widget')).toBeInTheDocument();
    expect(within(sheet).getAllByText(content.identity.name).length).toBeGreaterThan(0);
  });

  it('at 960px wide the desktop window stays inside the work area and the widget is a separate desktop card', async () => {
    const about = await unlock(960);
    const left = parseFloat(about.style.left);
    const width = parseFloat(about.style.width);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(left + width).toBeLessThanOrEqual(960);
    // Below 1280 the widget has no room beside the centered window; it is
    // still never injected into the About window body.
    const widget = screen.getByTestId('recruiter-widget');
    expect(about.contains(widget)).toBe(false);
    expect(widget.parentElement?.closest('[data-app-id]')).toBeNull();
  });
});

describe('recruiter widget placement', () => {
  it('floats beside About at 1280px and stays a separate card below 1280px, always exactly once', async () => {
    const about = await unlock(1280);
    expect(screen.getAllByTestId('recruiter-widget')).toHaveLength(1);
    expect(about.contains(screen.getByTestId('recruiter-widget'))).toBe(false);

    cleanup();
    const narrowAbout = await unlock(1024);
    expect(screen.getAllByTestId('recruiter-widget')).toHaveLength(1);
    expect(narrowAbout.contains(screen.getByTestId('recruiter-widget'))).toBe(false);
  });
});

describe('alt text and accessible names across every app', () => {
  it('every image has alt text and every icon-only/composed image has an accessible name', async () => {
    await unlock();
    for (const app of APPS) {
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`${app.title}.*dock`, 'i') }));
      await screen.findByRole('dialog', { name: new RegExp(app.title, 'i') });
    }

    const images = Array.from(document.querySelectorAll('img'));
    expect(images.length).toBeGreaterThan(0);
    for (const img of images) {
      expect(img.hasAttribute('alt'), `img alt: ${img.getAttribute('src')}`).toBe(true);
      const alt = img.getAttribute('alt') ?? '';
      expect(alt.toLowerCase(), `img alt is not a placeholder: ${img.getAttribute('src')}`).not.toMatch(
        /^(image|cover|placeholder|project|feed)$/,
      );
    }
    for (const el of Array.from(document.querySelectorAll('[role="img"]'))) {
      const name = el.getAttribute('aria-label')?.trim();
      expect(name, 'role=img has an aria-label').toBeTruthy();
    }

    const unnamed: string[] = [];
    for (const el of Array.from(document.querySelectorAll('button, a[href], input, textarea'))) {
      const name =
        el.getAttribute('aria-label')?.trim() ||
        (el as HTMLInputElement).labels?.[0]?.textContent?.trim() ||
        el.textContent?.trim();
      if (!name) unnamed.push(`${el.tagName.toLowerCase()} ${el.getAttribute('data-testid') ?? ''}`);
    }
    expect(unnamed).toEqual([]);
  });
});

describe('honest content gate', () => {
  it('has no placeholder identity, no dead link controls and a real URL for every social', () => {
    expect(content.identity.name).toBe('Mershy');
    for (const social of content.identity.socials) {
      expect(social.url).toMatch(/^(https:\/\/|mailto:)/);
    }
    for (const project of content.projects) {
      expect(['live', 'in-progress', 'case-study']).toContain(project.status);
      // Live is never claimed without a verified live URL.
      if (project.status === 'live') expect(project.liveUrl).toBeTruthy();
      expect(project.liveUrl ?? '').not.toBe('#');
      expect(project.githubUrl ?? '').not.toBe('#');
    }
    expect(content.projects[0].id).toBe('demoexam');
  });
});
