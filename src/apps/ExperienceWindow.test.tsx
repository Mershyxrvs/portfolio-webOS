import { describe, expect, it, afterEach } from 'vitest';
import { render, screen, within, cleanup } from '@testing-library/react';
import { ExperienceWindow } from './ExperienceWindow';
import { formatCertificationDate } from '../components/CertificationCard';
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
    expect(screen.getByRole('heading', { name: content.copy.experience.title })).toBeInTheDocument();
    expect(screen.getByText(content.copy.experience.subtitle)).toBeInTheDocument();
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
      // v4-01: earned certs show their date; the in-progress cert shows the
      // progress label instead (no date, no "Earned").
      if (cert.inProgress) {
        expect(within(card).getByText(content.copy.experience.inProgressLabel)).toBeInTheDocument();
        expect(within(card).queryByText(/earned/i)).not.toBeInTheDocument();
      } else {
        expect(within(card).getByText(formatCertificationDate(cert.date ?? ''))).toBeInTheDocument();
      }
    }
    // v4-01: skills render grouped (headings + chips) from the one source.
    const skillsSection = screen.getByRole('region', { name: /skills/i });
    for (const group of content.identity.skills) {
      expect(within(skillsSection).getAllByText(group.heading).length).toBeGreaterThan(0);
      for (const s of group.skills) {
        expect(within(skillsSection).getAllByText(s).length).toBeGreaterThan(0);
      }
    }
  });

  it('Download Résumé button reuses identity.resumePath with a download attribute', () => {
    render(<ExperienceWindow />);
    const link = screen.getByRole('link', { name: /download résumé/i });
    expect(link.getAttribute('href')).toBe(content.identity.resumePath);
    expect(link).toHaveAttribute('download');
  });

  // v5-parity 06: the header is the design page's title row.
  it('header shows the trophy tile, title and subtitle beside the Download Résumé action', () => {
    render(<ExperienceWindow />);
    const header = screen.getByRole('banner');
    expect(within(header).getByRole('heading', { name: content.copy.experience.title })).toBeInTheDocument();
    expect(within(header).getByText(content.copy.experience.subtitle)).toBeInTheDocument();
    expect(within(header).getByRole('link', { name: /download résumé/i })).toBeInTheDocument();
    expect(header.querySelector('svg'), 'trophy tile glyph').not.toBeNull();
  });

  // v5-parity 06: Work Experience + Education + Summary form the main column,
  // Certifications sits beside it, and Skills spans the footer. The CSS
  // collapses this grid to one column on a short window; the grouping is the
  // stable contract that makes that possible.
  it('groups work, education and summary in the main column, certifications beside it, and skills in the footer', () => {
    render(<ExperienceWindow />);
    const copy = content.copy.experience;
    const main = screen.getByTestId('experience-main-column');
    const side = screen.getByTestId('experience-side-column');

    for (const heading of [copy.experienceHeading, copy.educationHeading, copy.summaryHeading]) {
      expect(within(main).getByRole('region', { name: heading })).toBeInTheDocument();
    }
    expect(within(side).getByRole('region', { name: copy.certificationsHeading })).toBeInTheDocument();

    const skillsSection = screen.getByRole('region', { name: copy.skillsHeading });
    expect(main.contains(skillsSection)).toBe(false);
    expect(side.contains(skillsSection)).toBe(false);
  });

  // v5-09: one coherent document, not four separate apps.
  it('presents Work Experience, Education, Certifications and Skills as one merged document', () => {
    render(<ExperienceWindow />);
    for (const heading of [
      content.copy.experience.experienceHeading,
      content.copy.experience.educationHeading,
      content.copy.experience.certificationsHeading,
      content.copy.experience.skillsHeading,
    ]) {
      expect(screen.getByRole('region', { name: heading })).toBeInTheDocument();
    }
  });

  // v5-09: the mockups invent credentials and education years; content is truth.
  it('renders exactly the content certifications and education, never mockup-invented entries', () => {
    render(<ExperienceWindow />);
    for (const cert of content.experience.certifications) {
      expect(screen.getByRole('heading', { name: cert.title })).toBeInTheDocument();
    }
    expect(screen.queryByText(/Docker Certified Associate/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Certified Kubernetes Application Developer/i)).not.toBeInTheDocument();
    for (const edu of content.experience.education) {
      expect(screen.getByText(edu.institution)).toBeInTheDocument();
      expect(screen.getByText(edu.period)).toBeInTheDocument();
    }
    expect(screen.queryByText('2021 — 2025')).not.toBeInTheDocument();
  });

  // v5-09: readability at narrow widths / 200% zoom means no clipped text.
  it('never truncates document text', () => {
    const { container } = render(<ExperienceWindow />);
    expect(container.querySelector('.truncate, .line-clamp-1, .line-clamp-2, .line-clamp-3')).toBeNull();
  });

  // v4-01 supersedes the shipped-content verify assertion: neither shipped
  // cert carries a credentialUrl (AWS in-progress, OCI earned-no-URL), so
  // on shipped content no card renders a verify link. The link behavior
  // itself is pinned below with a fixture cert that has a credentialUrl.
  it('shipped certs render no verify links (v4-01: no credentialUrls shipped)', () => {
    render(<ExperienceWindow />);
    for (const cert of content.experience.certifications) {
      expect(cert.credentialUrl).toBeUndefined();
      expect(within(certCardFor(cert.title)).queryByRole('link')).not.toBeInTheDocument();
    }
  });

  it('a fixture cert with a credentialUrl renders a new-tab verify link', () => {
    const fixture: Certification[] = [
      { id: 'fixture-verify', title: 'Fixture Verify Cert', issuer: 'Fixture Issuer', date: '2025-01-20', credentialUrl: 'https://example.com/verify/fixture' },
    ];
    render(<ExperienceWindow experience={{ ...content.experience, certifications: fixture }} />);
    const verify = within(certCardFor('Fixture Verify Cert')).getByRole('link', {
      name: /verify.*Fixture Verify Cert/i,
    });
    expect(verify).toHaveAttribute('href', 'https://example.com/verify/fixture');
    expect(verify).toHaveAttribute('target', '_blank');
    expect(verify).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('an in-progress fixture cert shows the progress label and suppresses verify even with a URL', () => {
    const fixture: Certification[] = [
      { id: 'fixture-progress', title: 'Fixture Progress Cert', issuer: 'Fixture Issuer', inProgress: true, credentialUrl: 'https://example.com/verify/progress' },
    ];
    render(<ExperienceWindow experience={{ ...content.experience, certifications: fixture }} />);
    const card = certCardFor('Fixture Progress Cert');
    expect(within(card).getByText(content.copy.experience.inProgressLabel)).toBeInTheDocument();
    expect(within(card).queryByText(/earned/i)).not.toBeInTheDocument();
    expect(within(card).queryByRole('link')).not.toBeInTheDocument();
  });

  it('formats ISO dates for display and falls back to the raw string for non-ISO values', () => {
    expect(formatCertificationDate('2024-03-14')).toMatch(/March/);
    expect(formatCertificationDate('2024-03-14')).toMatch(/2024/);
    expect(formatCertificationDate('2024')).toBe('2024');
  });

  it('empty sections render gracefully: header + PDF remain, no cards, certifications empty state shown', () => {
    const empty: ExperienceContent = { summary: '', experience: [], education: [], certifications: [] };
    render(<ExperienceWindow experience={empty} skills={[]} />);
    expect(screen.getByRole('link', { name: /download résumé/i })).toBeInTheDocument();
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
