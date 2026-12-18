import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import App from './App';
import { content } from './content/content';

/**
 * v5 parity 10 — minimal recruiter widget.
 *
 * Behavior only, through the public UI: the widget is a separate surface from
 * About (desktop) or stacks above it (mobile), it carries only the avatar,
 * name, full role, Bangkok + open-to-work and View Projects, and that action
 * really opens Projects.
 */

function mockMatchMedia(opts: { mobile?: boolean } = {}) {
  const { mobile = false } = opts;
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: mobile ? 375 : 1280 });
  Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: mobile ? 800 : 1080 });
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-reduced-motion') || (mobile && query.includes('max-width')),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

async function renderUnlocked(opts: { mobile?: boolean } = {}) {
  mockMatchMedia(opts);
  render(<App />);
  const splash = screen.queryByTestId('boot-splash');
  if (splash) fireEvent.click(splash);
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
  return screen.findByRole('dialog', { name: /about me/i });
}

const copy = content.copy.recruiterWidget;

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
});

afterEach(() => cleanup());

describe('recruiter widget beside the default About Me (desktop)', () => {
  it('About Me opens by default with the minimal widget, sourced from content', async () => {
    await renderUnlocked();
    const widget = screen.getByTestId('recruiter-widget');
    expect(screen.getByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    const w = within(widget);
    expect(w.getByRole('img', { name: /avatar/i })).toHaveAttribute('src', content.identity.avatar3dPath);
    expect(w.getByText(content.identity.name)).toBeInTheDocument();
    expect(w.getByText(content.identity.role)).toBeInTheDocument();
    expect(w.getByText(content.identity.location)).toBeInTheDocument();
    expect(w.getByText(copy.openToWork)).toBeInTheDocument();
    // Minimal: no pitch or now-block, no résumé/contact shortcuts.
    expect(w.queryByText(content.identity.tagline)).not.toBeInTheDocument();
    expect(w.queryByRole('link')).not.toBeInTheDocument();
    expect(w.queryByRole('button', { name: /contact|résumé|resume/i })).not.toBeInTheDocument();
  });

  it('View Projects performs its real action', async () => {
    await renderUnlocked();
    const widget = screen.getByTestId('recruiter-widget');
    fireEvent.click(within(widget).getByRole('button', { name: copy.viewProjects }));
    const projects = await screen.findByRole('dialog', { name: /projects/i });
    await waitFor(() => expect(projects.dataset.focused).toBe('true'));
  });

  it('the widget never replaces About Me: closing About leaves the widget usable', async () => {
    await renderUnlocked();
    fireEvent.click(screen.getByRole('button', { name: /close about me window/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /about me/i })).not.toBeInTheDocument());
    expect(screen.getByTestId('recruiter-widget')).toBeInTheDocument();
  });
});

describe('recruiter widget on mobile', () => {
  it('stacks with the default About Me sheet and keeps its one real action', async () => {
    const sheet = await renderUnlocked({ mobile: true });
    const widget = within(sheet).getByTestId('recruiter-widget');
    expect(within(widget).getByRole('img', { name: /avatar/i })).toHaveAttribute(
      'src',
      content.identity.avatar3dPath,
    );
    expect(within(widget).getByRole('button', { name: copy.viewProjects })).toBeInTheDocument();
    expect(within(widget).queryByRole('link')).not.toBeInTheDocument();
  });

  it('View Projects opens the Projects sheet and the dock returns to About', async () => {
    const sheet = await renderUnlocked({ mobile: true });
    fireEvent.click(within(sheet).getByRole('button', { name: copy.viewProjects }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /about me.*dock|dock.*about me/i }));
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
  });
});
