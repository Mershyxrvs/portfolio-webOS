import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, within, fireEvent, cleanup } from '@testing-library/react';
import { ProjectsWindow, resetProjectDetailViewStateForTests } from './ProjectsWindow';
import { content, type Project } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';

beforeEach(() => resetProjectDetailViewStateForTests());
afterEach(() => cleanup());

const copy = content.copy.projects;

function cards(): HTMLElement[] {
  return screen.getAllByRole('article');
}

function cardFor(title: string): HTMLElement {
  const heading = screen.getByRole('heading', { name: title });
  const card = heading.closest('article');
  if (!card) throw new Error(`no card for ${title}`);
  return card;
}

function openControlFor(title: string): HTMLElement {
  return screen.getByRole('button', { name: fillTemplate(copy.viewProjectLabel, { title }) });
}

function filterChip(name: string): HTMLElement {
  return within(screen.getByRole('group', { name: copy.filtersLabel })).getByRole('button', { name });
}

function statusLabel(project: Project): string {
  switch (project.status) {
    case 'live':
      return copy.statusLive;
    case 'in-progress':
      return copy.statusInProgress;
    default:
      return copy.statusCaseStudy;
  }
}

describe('Projects v5 (ticket 07)', () => {
  it('renders the header, a real project count, and the All/AWS/DevOps/AI filter chips', () => {
    render(<ProjectsWindow />);

    expect(screen.getByRole('heading', { name: copy.heading })).toBeInTheDocument();
    expect(screen.getByText(fillTemplate(copy.projectsCount, { count: String(content.projects.length) }))).toBeInTheDocument();
    for (const label of [copy.filterAll, copy.filterAws, copy.filterDevops, copy.filterAi]) {
      expect(filterChip(label)).toBeInTheDocument();
    }
    // All is the default selection.
    expect(filterChip(copy.filterAll)).toHaveAttribute('aria-pressed', 'true');
  });

  it('filter chips narrow the list to the projects that declare the category', () => {
    render(<ProjectsWindow />);

    fireEvent.click(filterChip(copy.filterAws));
    const awsTitles = content.projects.filter((p) => p.categories.includes('aws')).map((p) => p.title);
    expect(cards()).toHaveLength(awsTitles.length);
    for (const title of awsTitles) expect(cardFor(title)).toBeInTheDocument();
    expect(filterChip(copy.filterAws)).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(filterChip(copy.filterAi));
    const aiTitles = content.projects.filter((p) => p.categories.includes('ai')).map((p) => p.title);
    expect(cards()).toHaveLength(aiTitles.length);
    for (const title of aiTitles) expect(cardFor(title)).toBeInTheDocument();

    fireEvent.click(filterChip(copy.filterAll));
    expect(cards()).toHaveLength(content.projects.length);
  });

  it('shows a helpful empty state when no project matches the selected filter', () => {
    const devopsOnly: Project = {
      id: 'fixture-devops-only',
      title: 'DevOps Only Fixture',
      description: 'Only belongs to DevOps.',
      technologies: ['Docker'],
      status: 'in-progress',
      categories: ['devops'],
    };
    render(<ProjectsWindow projects={[devopsOnly]} />);

    fireEvent.click(filterChip(copy.filterAi));
    expect(screen.getByText(copy.filterEmpty)).toBeInTheDocument();
    expect(screen.queryAllByRole('article')).toHaveLength(0);

    fireEvent.click(filterChip(copy.filterDevops));
    expect(cardFor(devopsOnly.title)).toBeInTheDocument();
  });

  it('leads with demoexam as the flagship: flagship styling, architecture cover, Case study badge, no dead links', () => {
    render(<ProjectsWindow />);

    const first = cards()[0];
    expect(within(first).getByRole('heading', { name: 'demoexam' })).toBeInTheDocument();
    expect(within(first).getByText(copy.flagshipLabel)).toBeInTheDocument();
    expect(within(first).getByText(copy.statusCaseStudy)).toBeInTheDocument();
    expect(within(first).queryByText(copy.statusLive)).not.toBeInTheDocument();
    // No invented or dead live/GitHub control on the card.
    expect(within(first).queryByRole('link')).not.toBeInTheDocument();
    // A real cover, not a generic placeholder.
    expect(within(first).getByRole('img', { name: /demoexam/i })).toBeInTheDocument();
    expect(within(first).queryByText(/^Project$/)).not.toBeInTheDocument();
  });

  it('gives every project an honest status badge, never Live without a verified live URL', () => {
    render(<ProjectsWindow />);

    for (const project of content.projects) {
      const card = cardFor(project.title);
      expect(within(card).getByText(statusLabel(project))).toBeInTheDocument();
      if (!project.liveUrl) {
        expect(within(card).queryByText(copy.statusLive), `${project.id} must not claim Live`).not.toBeInTheDocument();
      }
    }
  });

  it('renders architecture/topic covers for projects without a screenshot instead of a gradient placeholder', () => {
    render(<ProjectsWindow />);

    for (const project of content.projects) {
      const card = cardFor(project.title);
      const cover = within(card).getByRole('img', { name: new RegExp(project.title, 'i') });
      expect(cover).toBeInTheDocument();
      if (project.thumbnailPath) {
        expect(cover.tagName).toBe('IMG');
        expect(cover).toHaveAttribute('src', project.thumbnailPath);
      } else {
        // Composed from the project's own architecture/topic data.
        expect(cover.getAttribute('aria-label')).toMatch(/architecture cover|topic cover/i);
      }
    }
  });

  it('detail view shows overview, architecture, highlights and tech stack, with a working back action', () => {
    render(<ProjectsWindow />);
    const project = content.projects[0];

    fireEvent.click(openControlFor(project.title));
    const detail = screen.getByRole('region', {
      name: fillTemplate(copy.detailLabel, { title: project.title }),
    });

    expect(within(detail).getByRole('heading', { name: copy.overviewHeading })).toBeInTheDocument();
    expect(within(detail).getByText(project.overview!)).toBeInTheDocument();
    expect(within(detail).getByRole('heading', { name: copy.architectureHeading })).toBeInTheDocument();
    expect(within(detail).getByRole('heading', { name: copy.highlightsHeading })).toBeInTheDocument();
    expect(within(detail).getByRole('heading', { name: copy.techStackHeading })).toBeInTheDocument();
    for (const tech of project.technologies) {
      expect(within(detail).getAllByText(tech).length).toBeGreaterThan(0);
    }

    fireEvent.click(within(detail).getByRole('button', { name: /back to projects/i }));
    expect(screen.queryByRole('region', { name: fillTemplate(copy.detailLabel, { title: project.title }) })).not.toBeInTheDocument();
    expect(cards()).toHaveLength(content.projects.length);
  });

  it('pages a project detail gallery with the shared carousel, keeping the card cover first', () => {
    render(<ProjectsWindow />);
    const project = content.projects[0];
    expect(project.gallery?.length).toBeGreaterThan(0);

    const card = cardFor(project.title);
    expect(within(card).getByRole('img', { name: new RegExp(project.title, 'i') })).toHaveAttribute(
      'src',
      project.thumbnailPath,
    );

    fireEvent.click(openControlFor(project.title));
    const detail = screen.getByRole('region', { name: fillTemplate(copy.detailLabel, { title: project.title }) });
    const carousel = within(detail).getByRole('group', {
      name: fillTemplate(copy.galleryLabel, { title: project.title }),
    });
    const slides = [project.thumbnailPath!, ...project.gallery!];
    expect(within(carousel).getByRole('img')).toHaveAttribute('src', slides[0]);
    expect(within(carousel).getByText(`1 / ${slides.length}`)).toBeInTheDocument();
    expect(within(carousel).getByRole('button', { name: 'Previous image' })).toBeDisabled();

    fireEvent.click(within(carousel).getByRole('button', { name: 'Next image' }));
    expect(within(carousel).getByRole('img')).toHaveAttribute('src', slides[1]);

    fireEvent.click(within(carousel).getByRole('button', { name: `${slides.length} / ${slides.length}` }));
    expect(within(carousel).getByRole('img')).toHaveAttribute('src', slides[slides.length - 1]);
    expect(within(carousel).getByRole('button', { name: 'Next image' })).toBeDisabled();
  });

  it('keeps the single cover on a project detail without a gallery', () => {
    const noGallery: Project = {
      ...content.projects[0],
      id: 'fixture-no-gallery',
      title: 'No Gallery Fixture',
      gallery: undefined,
      flagship: false,
    };
    render(<ProjectsWindow projects={[noGallery]} />);
    fireEvent.click(openControlFor(noGallery.title));
    const detail = screen.getByRole('region', { name: fillTemplate(copy.detailLabel, { title: noGallery.title }) });
    expect(
      within(detail).queryByRole('group', { name: fillTemplate(copy.galleryLabel, { title: noGallery.title }) }),
    ).not.toBeInTheDocument();
    expect(within(detail).getByRole('img', { name: /No Gallery Fixture.*cover/i })).toBeInTheDocument();
  });

  it('shows bright Source/Live actions on every card (featured and grid), dimmed when no URL exists', () => {
    const flagshipWithLinks: Project = {
      id: 'fixture-featured-both-links',
      title: 'Featured Both Links Fixture',
      description: 'Flagship with both URLs: the featured card carries the actions.',
      technologies: ['TypeScript'],
      liveUrl: 'https://example.com/card-live',
      githubUrl: 'https://github.com/example/card-repo',
      status: 'live',
      categories: ['devops'],
      flagship: true,
    };
    const gridWithLinks: Project = {
      id: 'fixture-grid-both-links',
      title: 'Grid Both Links Fixture',
      description: 'Has both URLs, so its grid card actions are bright too.',
      technologies: ['TypeScript'],
      liveUrl: 'https://example.com/grid-live',
      githubUrl: 'https://github.com/example/grid-repo',
      status: 'live',
      categories: ['devops'],
    };
    const gridWithoutLinks: Project = {
      id: 'fixture-grid-no-links',
      title: 'Grid No Links Fixture',
      description: 'Has no URLs, so its card actions are dimmed and disabled.',
      technologies: ['TypeScript'],
      status: 'case-study',
      categories: ['devops'],
    };
    render(<ProjectsWindow projects={[flagshipWithLinks, gridWithLinks, gridWithoutLinks]} />);

    const featured = cardFor(flagshipWithLinks.title);
    expect(featured).toHaveAttribute('data-project-featured', 'true');
    expect(
      within(featured).getByRole('button', { name: fillTemplate(copy.viewLiveAriaLabel, { title: flagshipWithLinks.title }) }),
    ).toBeEnabled();
    expect(
      within(featured).getByRole('button', { name: fillTemplate(copy.viewSourceAriaLabel, { title: flagshipWithLinks.title }) }),
    ).toBeEnabled();

    // Grid card with both URLs: bright actions too (window-media 04).
    const gridCard = cardFor(gridWithLinks.title);
    expect(gridCard).not.toHaveAttribute('data-project-featured');
    expect(within(gridCard).getByRole('button', { name: fillTemplate(copy.viewLiveAriaLabel, { title: gridWithLinks.title }) })).toBeEnabled();
    expect(within(gridCard).getByRole('button', { name: fillTemplate(copy.viewSourceAriaLabel, { title: gridWithLinks.title }) })).toBeEnabled();
    expect(openControlFor(gridWithLinks.title)).toBeInTheDocument();

    // Grid card without URLs: both actions dimmed/disabled, never links.
    const noLinksCard = cardFor(gridWithoutLinks.title);
    expect(within(noLinksCard).getByRole('button', { name: fillTemplate(copy.viewLiveUnavailableAriaLabel, { title: gridWithoutLinks.title }) })).toBeDisabled();
    expect(within(noLinksCard).getByRole('button', { name: fillTemplate(copy.viewSourceUnavailableAriaLabel, { title: gridWithoutLinks.title }) })).toBeDisabled();
    expect(within(noLinksCard).queryByRole('link', { name: /view live|view source code/i })).not.toBeInTheDocument();
    expect(openControlFor(gridWithoutLinks.title)).toBeInTheDocument();
  });

  it('never labels a project Live without a verified live URL', () => {
    const overclaimed: Project = {
      id: 'fixture-overclaimed-live',
      title: 'Overclaimed Live Fixture',
      description: 'Declares Live but supplies no live URL.',
      technologies: ['TypeScript'],
      status: 'live',
      categories: ['devops'],
    };
    render(<ProjectsWindow projects={[overclaimed]} />);

    const card = cardFor(overclaimed.title);
    // Declared Live without a URL demotes to In progress, never Case study.
    expect(within(card).getByText(copy.statusInProgress)).toBeInTheDocument();
    expect(within(card).queryByText(copy.statusCaseStudy)).not.toBeInTheDocument();
    expect(within(card).queryByText(copy.statusLive)).not.toBeInTheDocument();
  });

  it("demoexam's detail ends as an honest case study: Source/Live actions dimmed/disabled when no URL exists", () => {
    render(<ProjectsWindow />);
    fireEvent.click(openControlFor('demoexam'));
    const detail = screen.getByRole('region', { name: fillTemplate(copy.detailLabel, { title: 'demoexam' }) });

    expect(within(detail).queryByRole('link', { name: /live|source code/i })).not.toBeInTheDocument();
    expect(within(detail).getByRole('button', { name: fillTemplate(copy.viewLiveUnavailableAriaLabel, { title: 'demoexam' }) })).toBeDisabled();
    expect(within(detail).getByRole('button', { name: fillTemplate(copy.viewSourceUnavailableAriaLabel, { title: 'demoexam' }) })).toBeDisabled();
    expect(within(detail).queryByRole('dialog')).not.toBeInTheDocument();
  });
});
