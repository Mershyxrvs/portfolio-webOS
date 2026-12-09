import { describe, expect, it, afterEach } from 'vitest';
import { render, screen, within, cleanup } from '@testing-library/react';
import { CertificationsWindow, formatCertificationDate } from './CertificationsWindow';
import { content, type Certification } from '../content/content';

afterEach(() => cleanup());

function cardFor(title: string): HTMLElement {
  const heading = screen.getByRole('heading', { name: title });
  const card = heading.closest('article');
  if (!card) throw new Error(`no card for ${title}`);
  return card;
}

describe('CertificationsWindow (content-driven cards)', () => {
  it('renders every content certification with issuer, title, formatted date and verify link', () => {
    render(<CertificationsWindow />);

    expect(screen.getAllByRole('article')).toHaveLength(content.certifications.length);
    for (const cert of content.certifications) {
      const card = cardFor(cert.title);
      expect(within(card).getByText(cert.issuer)).toBeInTheDocument();
      expect(within(card).getByText(formatCertificationDate(cert.date))).toBeInTheDocument();
      // ISO storage must not leak raw into the card for well-formed dates.
      if (cert.date !== formatCertificationDate(cert.date)) {
        expect(within(card).queryByText(cert.date)).not.toBeInTheDocument();
      }
    }
  });

  it('verify links open in a new tab with noopener noreferrer; a missing credentialUrl omits the link entirely', () => {
    render(<CertificationsWindow />);

    const withVerify = content.certifications.find((c) => c.credentialUrl);
    if (!withVerify) throw new Error('fixture content needs a cert with a credentialUrl');
    const verify = within(cardFor(withVerify.title)).getByRole('link', {
      name: new RegExp(`verify.*${withVerify.title}`, 'i'),
    });
    expect(verify).toHaveAttribute('href', withVerify.credentialUrl);
    expect(verify).toHaveAttribute('target', '_blank');
    expect(verify).toHaveAttribute('rel', expect.stringContaining('noopener'));
    expect(verify).toHaveAttribute('rel', expect.stringContaining('noreferrer'));

    const withoutVerify = content.certifications.find((c) => !c.credentialUrl);
    if (withoutVerify) {
      const card = cardFor(withoutVerify.title);
      expect(within(card).queryByRole('link')).not.toBeInTheDocument();
      expect(within(card).queryByRole('button')).not.toBeInTheDocument();
    }
  });

  it('formats ISO dates for display and falls back to the raw string for non-ISO values', () => {
    expect(formatCertificationDate('2024-03-14')).toMatch(/March/);
    expect(formatCertificationDate('2024-03-14')).toMatch(/2024/);
    expect(formatCertificationDate('2024')).toBe('2024');
  });

  it('fixture entry with no verify link renders without one; a new entry needs no code change', () => {
    const fixture: Certification[] = [
      {
        id: 'fixture-cert',
        title: 'Fixture Certificate',
        issuer: 'Fixture Issuer',
        date: '2025-01-20',
      },
    ];
    render(<CertificationsWindow certifications={fixture} />);

    const card = cardFor('Fixture Certificate');
    expect(within(card).getByText('Fixture Issuer')).toBeInTheDocument();
    expect(within(card).queryByRole('link')).not.toBeInTheDocument();
    expect(within(card).queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(1);
  });

  it('empty certification list renders an empty state instead of crashing', () => {
    render(<CertificationsWindow certifications={[]} />);
    expect(screen.getByText(/no certifications/i)).toBeInTheDocument();
    expect(screen.queryAllByRole('article')).toHaveLength(0);
  });
});
