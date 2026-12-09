import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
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

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
  mockMatchMediaReducedMotion();
});
afterEach(() => cleanup());

describe('Resume & Contact windows in the desktop shell', () => {
  it('opening Resume from the desktop shows the document and Download PDF link', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /open resume/i }));
    const dialog = await screen.findByRole('dialog', { name: /resume/i });
    expect(within(dialog).getByText(content.resume.summary)).toBeInTheDocument();
    const download = within(dialog).getByRole('link', { name: /download pdf/i });
    expect(download.getAttribute('href')).toBe(content.identity.resumePath);
    expect(download).toHaveAttribute('download');
  });

  it('opening Contact from the desktop shows shortcuts and the message form', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /open contact/i }));
    const dialog = await screen.findByRole('dialog', { name: /contact/i });
    for (const s of content.identity.socials) {
      expect(within(dialog).getByRole('link', { name: new RegExp(s.label, 'i') })).toBeInTheDocument();
    }
    expect(within(dialog).getByLabelText(/name/i)).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/message/i)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: /send message/i })).toBeInTheDocument();
  });
});
