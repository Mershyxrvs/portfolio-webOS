import { describe, expect, it, afterEach } from 'vitest';
import { render, screen, within, cleanup } from '@testing-library/react';
import { ExperienceWindow, formatCertificationDate } from './ExperienceWindow';
import { content, type Certification, type ExperienceContent } from '../content/content';

afterEach(() => cleanup());

function certCardFor(title: string): HTMLElement {
  const heading = screen.getByRole('heading', { name: title });
  const card = heading.closest('article');
  if (!card) throw new Error(`no card for ${title}`);
  return card;
}

describe('Experience window (merged Resume + Certifications, v3 ticket 02)', () => {
  it('renders summary, experience timeline, education, certifications and skills entirely from content', () => {
    render(<ExperienceWindow />);
    const exp = content.experience;
    expect(screen.getByText(exp.summary)).toBeInTheDocument();
    expect(screen.getByText(content.identity.name)).toBeInTheDocument();
    for (const job of exp.experience) {
      expect(screen.getByText(job.role)).toBeInTheDocument();
      expect(screen.getByText(job.organization)).toBeInTheDocument();
      expect(screen.getByText(job.period)).toBeInTheDocument();
      for (const h of job.highlights) expect(screen.getByText(h)).toBeInTheDocument();
    }
    for (const edu of exp.education) {
      expect(screen.getByText(edu.institution)).toBeInTheDocument();
      expect(screen.getByText(edu.qualification)).toBeInTheDocument();
      expect(screen.getByText(edu.period)).toBeInTheDocument();
    }
    expect(screen.getAllByRole('article')).toHaveLength(exp.certifications.length);
    for (const cert of exp.certifications) {
      const card = certCardFor(cert.title);
      expect(within(card).getByText(cert.issuer)).toBeInTheDocument();
      expect(within(card).getByText(formatCertificationDate(cert.date))).toBeInTheDocument();
    }
    const skills = screen.getByRole('list', { name: /skills/i });
    for (const s of content.identity.skills) {
      expect(within(skills).getByText(s)).toBeInTheDocument();
    }
  });

  it('Download PDF button reuses identity.resumePath with a download attribute', () => {
    render(<ExperienceWindow />);
    const link = screen.getByRole('link', { name: /download pdf/i });
    expect(link.getAttribute('href')).toBe(content.identity.resumePath);
    expect(link).toHaveAttribute('download');
  });

  it('verify links open in a new tab; a missing credentialUrl omits the link entirely', () => {
    render(<ExperienceWindow />);
    const withVerify = content.experience.certifications.find((c) => c.credentialUrl);
    if (!withVerify) throw new Error('fixture content needs a cert with a credentialUrl');
    const verify = within(certCardFor(withVerify.title)).getByRole('link', {
      name: new RegExp(`verify.*${withVerify.title}`, 'i'),
    });
    expect(verify).toHaveAttribute('href', withVerify.credentialUrl);
    expect(verify).toHaveAttribute('target', '_blank');
    expect(verify).toHaveAttribute('rel', expect.stringContaining('noopener'));
    const withoutVerify = content.experience.certifications.find((c) => !c.credentialUrl);
    if (withoutVerify) {
      expect(within(certCardFor(withoutVerify.title)).queryByRole('link')).not.toBeInTheDocument();
    }
  });

  it('formats ISO dates for display and falls back to the raw string for non-ISO values', () => {
    expect(formatCertificationDate('2024-03-14')).toMatch(/March/);
    expect(formatCertificationDate('2024-03-14')).toMatch(/2024/);
    expect(formatCertificationDate('2024')).toBe('2024');
  });

  it('empty sections render gracefully: header + PDF remain, no cards, certifications empty state shown', () => {
    const empty: ExperienceContent = { summary: '', experience: [], education: [], certifications: [] };
    render(<ExperienceWindow experience={empty} skills={[]} />);
    expect(screen.getByRole('link', { name: /download pdf/i })).toBeInTheDocument();
    expect(screen.queryAllByRole('article')).toHaveLength(0);
    expect(screen.getByText(/no certifications/i)).toBeInTheDocument();
  });

  it('every certification card leads with a gold trophy chip (trophy glyph svg)', () => {
    render(<ExperienceWindow />);
    for (const cert of content.experience.certifications) {
      const card = certCardFor(cert.title);
      expect(card.querySelector('svg'), `${cert.title} trophy chip`).not.toBeNull();
    }
  });

  it('in-progress fixture cert: "In progress" pill, trophy chip, and NO verify link even with a credentialUrl', () => {
    const fixture: Certification[] = [
      {
        id: 'fixture-in-progress',
        title: 'Fixture In Progress Cert',
        issuer: 'Fixture Issuer',
        date: '2026-01-01',
        credentialUrl: 'https://example.com/credentials/fixture-in-progress',
        inProgress: true,
      },
    ];
    const exp: ExperienceContent = { ...content.experience, certifications: fixture };
    render(<ExperienceWindow experience={exp} />);
    const card = certCardFor('Fixture In Progress Cert');
    expect(within(card).getByText('In progress')).toBeInTheDocument();
    expect(card.querySelector('svg')).not.toBeNull();
    expect(within(card).queryByRole('link')).not.toBeInTheDocument();
    expect(within(card).queryByText(/earned/i)).not.toBeInTheDocument();
  });

  it('earned fixture cert without credentialUrl: trophy chip, no pill, no verify link', () => {
    const fixture: Certification[] = [
      { id: 'fixture-earned', title: 'Fixture Earned Cert', issuer: 'Fixture Issuer', date: '2025-06-01' },
    ];
    const exp: ExperienceContent = { ...content.experience, certifications: fixture };
    render(<ExperienceWindow experience={exp} />);
    const card = certCardFor('Fixture Earned Cert');
    expect(card.querySelector('svg')).not.toBeNull();
    expect(within(card).queryByText('In progress')).not.toBeInTheDocument();
    expect(within(card).queryByRole('link')).not.toBeInTheDocument();
  });

  it('fixture certification with no verify link renders without one; a new entry needs no code change', () => {
    const fixture: Certification[] = [
      { id: 'fixture-cert', title: 'Fixture Certificate', issuer: 'Fixture Issuer', date: '2025-01-20' },
    ];
    const exp: ExperienceContent = { ...content.experience, certifications: fixture };
    render(<ExperienceWindow experience={exp} />);
    const card = certCardFor('Fixture Certificate');
    expect(within(card).getByText('Fixture Issuer')).toBeInTheDocument();
    expect(within(card).queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(1);
  });
});
