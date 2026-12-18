import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import App from './App';
import { content, getCurrentlyLearning, getShowcaseLeadProject } from './content/content';

/**
 * v5 ticket 05 — recruiter widget + About default-open.
 *
 * Behavior only, through the public UI: About Me is the default surface after
 * unlock, the widget sits beside it (desktop) or stacks with it (mobile), it
 * reads its lines from content, and each of its three actions really works.
 */

function mockMatchMedia(opts: { mobile?: boolean } = {}) {
  const { mobile = false } = opts;
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: mobile ? 375 : 1280 });
  Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: 800 });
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
const currentlyLearning = getCurrentlyLearning(content);
const latestProject = getShowcaseLeadProject(content);

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
});

afterEach(() => cleanup());

describe('recruiter widget beside the default About Me (desktop)', () => {
  it('About Me opens by default after unlock with the widget beside it, sourced from content', async () => {
    await renderUnlocked();
    const widget = screen.getByTestId('recruiter-widget');
    // Beside, never replacing: both surfaces are mounted.
    expect(screen.getByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    expect(within(widget).getByText(content.identity.name)).toBeInTheDocument();
    expect(within(widget).getByText(content.identity.role)).toBeInTheDocument();
    expect(within(widget).getByText(content.identity.location)).toBeInTheDocument();
    expect(within(widget).getByText(content.identity.tagline)).toBeInTheDocument();
    expect(within(widget).getByText(copy.openToWork)).toBeInTheDocument();
    // Currently-learning and latest-project lines come from the content selectors.
    expect(currentlyLearning).not.toBeNull();
    expect(latestProject).not.toBeNull();
    expect(within(widget).getByText(currentlyLearning!.title)).toBeInTheDocument();
    expect(within(widget).getByText(latestProject!.title)).toBeInTheDocument();
  });

  it('View Projects, Download Résumé and Contact each perform their real action', async () => {
    await renderUnlocked();
    const widget = screen.getByTestId('recruiter-widget');

    fireEvent.click(within(widget).getByRole('button', { name: copy.viewProjects }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();

    const download = within(widget).getByRole('link', { name: copy.downloadResume });
    expect(download).toHaveAttribute('href', content.identity.resumePath);
    expect(download).toHaveAttribute('download');

    fireEvent.click(within(widget).getByRole('button', { name: copy.contact }));
    expect(await screen.findByRole('dialog', { name: /contact/i })).toBeInTheDocument();
  });

  it('the widget never replaces About Me: closing About leaves the widget usable', async () => {
    await renderUnlocked();
    fireEvent.click(screen.getByRole('button', { name: /close about me window/i }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /about me/i })).not.toBeInTheDocument());
    expect(screen.getByTestId('recruiter-widget')).toBeInTheDocument();
  });
});

describe('recruiter widget on mobile', () => {
  it('stacks with the default About Me sheet without losing any action', async () => {
    const sheet = await renderUnlocked({ mobile: true });
    const widget = within(sheet).getByTestId('recruiter-widget');
    expect(within(widget).getByRole('button', { name: copy.viewProjects })).toBeInTheDocument();
    expect(within(widget).getByRole('link', { name: copy.downloadResume })).toHaveAttribute(
      'href',
      content.identity.resumePath,
    );
    expect(within(widget).getByRole('button', { name: copy.contact })).toBeInTheDocument();
    expect(within(widget).getByText(currentlyLearning!.title)).toBeInTheDocument();
    expect(within(widget).getByText(latestProject!.title)).toBeInTheDocument();
  });

  it('widget actions open the target sheets on mobile', async () => {
    const sheet = await renderUnlocked({ mobile: true });
    fireEvent.click(within(sheet).getByRole('button', { name: copy.viewProjects }));
    expect(await screen.findByRole('dialog', { name: /projects/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /about me.*dock|dock.*about me/i }));
    const reopened = await screen.findByRole('dialog', { name: /about me/i });
    fireEvent.click(within(reopened).getByRole('button', { name: copy.contact }));
    expect(await screen.findByRole('dialog', { name: /contact/i })).toBeInTheDocument();
  });
});
