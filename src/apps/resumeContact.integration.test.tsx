import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within, waitFor } from '@testing-library/react';
import App from '../App';
import { content } from '../content/content';

function mockMatchMediaReducedMotion() {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

function mockMobileViewport() {
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 375 });
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-reduced-motion') || query.includes('max-width'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

function unlockLockIfPresent() {
  const lock = screen.queryByTestId('lock-screen');
  if (lock) fireEvent.click(lock);
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 1280 });
  mockMatchMediaReducedMotion();
});
afterEach(() => cleanup());

// v3 ticket 02 supersedes the v2 "Resume" desktop test: Experience is the
// single merged window (summary/timeline/education/certifications/skills+PDF).
describe('Experience & Contact windows in the desktop shell', () => {
  it('opening Experience from the desktop shows the merged document and Download Résumé link', async () => {
    render(<App />);
    unlockLockIfPresent();
    fireEvent.click(screen.getByRole('button', { name: /open experience/i }));
    const dialog = await screen.findByRole('dialog', { name: /experience/i });
    expect(within(dialog).getByText(content.experience.summary)).toBeInTheDocument();
    for (const cert of content.experience.certifications) {
      expect(within(dialog).getByRole('heading', { name: cert.title })).toBeInTheDocument();
    }
    const download = within(dialog).getByRole('link', { name: /download résumé/i });
    expect(download.getAttribute('href')).toBe(content.identity.resumePath);
    expect(download).toHaveAttribute('download');
  });

  it('registry surfaces show Experience; old Resume/Certifications entries appear nowhere', async () => {
    render(<App />);
    unlockLockIfPresent();
    expect(screen.getByRole('button', { name: /open experience/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^open resume$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^open certifications$/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /experience \(dock\)/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /resume \(dock\)/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /certifications \(dock\)/i })).not.toBeInTheDocument();
  });

  it('Spotlight finds Experience', async () => {
    render(<App />);
    unlockLockIfPresent();
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    const input = await screen.findByRole('combobox', { name: /search/i });
    fireEvent.change(input, { target: { value: 'experience' } });
    fireEvent.click(await screen.findByRole('option', { name: /experience/i }));
    expect(await screen.findByRole('dialog', { name: /experience/i })).toBeInTheDocument();
  });

  it('terminal `open resume` / `close certifications` alias to real Experience windows', async () => {
    render(<App />);
    unlockLockIfPresent();
    expect(await screen.findByRole('dialog', { name: /about me/i })).toBeInTheDocument();
    fireEvent.click(document.querySelector('[data-dock-app="terminal"]') as Element);
    const terminal = await screen.findByRole('dialog', { name: /terminal/i });
    const input = within(terminal).getByLabelText(content.copy.terminal.inputLabel) as HTMLInputElement;
    const run = (line: string) => {
      fireEvent.change(input, { target: { value: line } });
      fireEvent.submit(input.closest('form') as HTMLFormElement);
    };
    run('open resume');
    expect(await screen.findByRole('dialog', { name: /experience/i })).toBeInTheDocument();
    run('close certifications');
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: /experience/i })).not.toBeInTheDocument(),
    );
    run('open certifications');
    expect(await screen.findByRole('dialog', { name: /experience/i })).toBeInTheDocument();
    run('close resume');
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: /experience/i })).not.toBeInTheDocument(),
    );
    run('open experience');
    expect(await screen.findByRole('dialog', { name: /experience/i })).toBeInTheDocument();
  });

  it('mobile sheet opens Experience from the home grid', async () => {
    mockMobileViewport();
    render(<App />);
    unlockLockIfPresent();
    const initial = await screen.findByRole('dialog', { name: /about me/i });
    fireEvent.click(within(initial).getByRole('button', { name: /close about me/i }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const grid = screen.getByTestId('mobile-home-grid');
    expect(within(grid).queryByRole('button', { name: /open resume/i })).not.toBeInTheDocument();
    expect(within(grid).queryByRole('button', { name: /open certifications/i })).not.toBeInTheDocument();
    fireEvent.click(within(grid).getByRole('button', { name: /open experience/i }));
    const sheet = await screen.findByRole('dialog', { name: /experience/i });
    expect(within(sheet).getByText(content.experience.summary)).toBeInTheDocument();
    // v5-09: at phone width (and 200% zoom on desktop, which resolves to the
    // same narrow layout) every merged section and the résumé action remain
    // reachable.
    for (const heading of [
      content.copy.experience.experienceHeading,
      content.copy.experience.educationHeading,
      content.copy.experience.certificationsHeading,
      content.copy.experience.skillsHeading,
    ]) {
      expect(within(sheet).getByRole('region', { name: heading })).toBeInTheDocument();
    }
    expect(within(sheet).getByRole('link', { name: /download résumé/i })).toHaveAttribute(
      'href',
      content.identity.resumePath,
    );
  });

  it('opening Contact from the desktop shows shortcuts and the message form', async () => {
    render(<App />);
    unlockLockIfPresent();
    fireEvent.click(screen.getByRole('button', { name: /open contact/i }));
    const dialog = await screen.findByRole('dialog', { name: /contact/i });
    // Email is a direct link; GitHub/LinkedIn go through the external-link
    // confirmation (v5-10), so they are buttons, not links.
    const email = content.identity.socials.find((s) => s.id === 'email');
    if (email) expect(within(dialog).getByRole('link', { name: new RegExp(email.label, 'i') })).toBeInTheDocument();
    for (const s of content.identity.socials.filter((social) => social.id !== 'email')) {
      expect(within(dialog).getByRole('button', { name: new RegExp(s.label, 'i') })).toBeInTheDocument();
    }
    expect(within(dialog).getByLabelText(/^name$/i)).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/^email$/i)).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/^subject$/i)).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/^message$/i)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: /send message/i })).toBeInTheDocument();
  });
});
