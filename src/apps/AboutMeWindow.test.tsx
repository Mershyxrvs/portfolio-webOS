import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { AboutMeWindow } from './AboutMeWindow';
import { content, getCurrentlyLearning, getShowcaseLeadProject } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';

afterEach(() => cleanup());

describe('AboutMeWindow (v5 review: availability + currently block)', () => {
  it('shows the open-to-work state with the real location', () => {
    render(<AboutMeWindow />);
    const copy = content.copy.aboutMe;
    expect(
      screen.getByText(fillTemplate(copy.availabilityPattern, { location: content.identity.location })),
    ).toBeInTheDocument();
  });

  it('shows a content-driven Currently block with learning and the showcase lead project', () => {
    render(<AboutMeWindow />);
    const copy = content.copy.aboutMe;
    const learning = getCurrentlyLearning(content);
    const lead = getShowcaseLeadProject(content);
    expect(learning).not.toBeNull();
    expect(lead).not.toBeNull();

    expect(screen.getByRole('region', { name: copy.currentlyHeading })).toBeInTheDocument();
    expect(screen.getAllByText(learning!.title).length).toBeGreaterThan(0);
    expect(screen.getByText(lead!.title)).toBeInTheDocument();
    expect(screen.getAllByText(copy.inProgressLabel).length).toBeGreaterThan(0);
  });

  it('mirrors the resume document values for summary, experience, education and certifications', () => {
    render(<AboutMeWindow />);
    const { resume, experience } = content;

    expect(screen.getByText(resume.summary)).toBeInTheDocument();
    for (const entry of resume.experience) {
      expect(screen.getByText(entry.role)).toBeInTheDocument();
      expect(screen.getByText(new RegExp(entry.period.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))).toBeInTheDocument();
      expect(screen.getByText(new RegExp(entry.organization.split(' · ')[0]))).toBeInTheDocument();
    }
    for (const entry of resume.education) {
      expect(screen.getByText(entry.institution)).toBeInTheDocument();
      expect(screen.getByText(entry.qualification)).toBeInTheDocument();
    }
    for (const cert of experience.certifications) {
      expect(screen.getAllByText(cert.title).length).toBeGreaterThan(0);
    }
  });
});

describe('AboutMeWindow identity card (v5 parity)', () => {
  const { identity } = content;
  const copy = content.copy.aboutMe;

  it('shows the supplied 3D avatar from content, not an initials tile', () => {
    render(<AboutMeWindow />);
    const avatar = screen.getByRole('img', {
      name: fillTemplate(copy.avatarAlt, { name: identity.name }),
    });
    expect(avatar).toHaveAttribute('src', identity.avatar3dPath);
    expect(screen.queryByText(identity.avatarInitials)).not.toBeInTheDocument();
  });

  it('greets the visitor by name and renders the bio paragraphs', () => {
    render(<AboutMeWindow />);
    expect(
      screen.getByRole('heading', {
        name: fillTemplate(copy.greeting, { name: identity.name }),
      }),
    ).toBeInTheDocument();
    for (const paragraph of identity.bio) {
      expect(screen.getByText(paragraph)).toBeInTheDocument();
    }
    expect(screen.getByText(identity.location)).toBeInTheDocument();
  });

  it('offers a content-driven Download Résumé action', () => {
    render(<AboutMeWindow />);
    const link = screen.getByRole('link', { name: content.copy.resume.downloadPdf });
    expect(link).toHaveAttribute('href', identity.resumePath);
    expect(link).toHaveAttribute('download');
  });

  it('derives skill chips from the real content skill groups', () => {
    render(<AboutMeWindow />);
    for (const group of identity.skills) {
      expect(screen.getAllByText(group.heading).length).toBeGreaterThan(0);
      for (const skill of group.skills) {
        expect(screen.getAllByText(skill).length).toBeGreaterThan(0);
      }
    }
  });

  // final-fixes 02: the About window must respond to its own width at every
  // size — no viewport breakpoint classes anywhere in the rendered tree, and
  // at a narrow container the bento/Currently grids stay single-column bases.
  it('is fully container-driven with no viewport breakpoints, stacking at a narrow container width', () => {
    const { container } = render(
      <div style={{ width: '320px' }}>
        <AboutMeWindow />
      </div>,
    );
    const article = container.querySelector('article');
    expect(article?.className).toContain('@container');

    const viewportClass = /(^|\s)(max-)?(sm|md|lg|xl|2xl):/;
    for (const el of container.querySelectorAll('*')) {
      if (typeof el.className === 'string') {
        expect(el.className, `${el.tagName} uses no viewport breakpoint`).not.toMatch(viewportClass);
      }
    }

    // Bento base is single-column; the multi-column layout is container-gated.
    const bento = [...container.querySelectorAll('*')].find(
      (el) => typeof el.className === 'string' && el.className.includes('@3xl:grid-cols-12'),
    );
    expect(bento?.className).toContain('grid-cols-1');

    // Currently two-column layout is container-gated, not viewport-gated.
    const currently = screen.getByRole('region', { name: copy.currentlyHeading });
    const dl = currently.querySelector('dl');
    expect(dl?.className).toContain('@md:grid-cols-2');
    expect(dl?.className).not.toMatch(/(^|\s)(max-)?(sm|md|lg|xl|2xl):/);
  });

  it('shows truthful content-derived footer facts and no mockup-only claims', () => {
    render(<AboutMeWindow />);
    expect(
      screen.getByText(fillTemplate(copy.footerExperience, { experience: identity.handsOnExperience })),
    ).toBeInTheDocument();
    expect(
      screen.getByText(fillTemplate(copy.footerFocus, { focus: identity.focusArea })),
    ).toBeInTheDocument();
    expect(screen.queryByText(/5\+\s*years/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/nginx/i)).not.toBeInTheDocument();
  });
});
