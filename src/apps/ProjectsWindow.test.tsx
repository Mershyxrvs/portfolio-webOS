import { describe, expect, it, afterEach, beforeEach } from 'vitest';
import { render, screen, within, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { ProjectsWindow, resetProjectDetailViewStateForTests } from './ProjectsWindow';
import { content, type Project } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';

beforeEach(() => resetProjectDetailViewStateForTests());
afterEach(() => cleanup());

const copy = content.copy.projects;
const copyCancel = content.copy.confirmPopover.cancel;
const copyVisit = content.copy.confirmPopover.visit;

function cardFor(title: string): HTMLElement {
  const heading = screen.getByRole('heading', { name: title });
  const card = heading.closest('article');
  if (!card) throw new Error(`no card for ${title}`);
  return card;
}

/** The list card's whole-card open control. */
function openControlFor(title: string): HTMLElement {
  return screen.getByRole('button', { name: fillTemplate(copy.viewProjectLabel, { title }) });
}

function openDetail(title: string) {
  fireEvent.click(openControlFor(title));
  return screen.getByRole('button', { name: /back to projects/i });
}

function detailSection(title: string): HTMLElement {
  return screen.getByRole('region', { name: fillTemplate(copy.detailLabel, { title }) });
}

/** Scroll container wrapping the card grid (article -> grid -> scroller). */
function listScrollerFor(title: string): HTMLElement {
  const card = cardFor(title);
  const scroller = card.parentElement?.parentElement;
  if (!scroller) throw new Error('no list scroller');
  return scroller;
}

describe('ProjectsWindow (content-driven cards + detail drill-in, v3-04)', () => {
  it('renders every content project as a clean card with confirm-gated Source/Live buttons and no direct external links', () => {
    render(<ProjectsWindow />);

    for (const project of content.projects) {
      const card = cardFor(project.title);
      expect(within(card).getByText(project.description)).toBeInTheDocument();
      for (const tech of project.technologies) {
        expect(within(card).getByText(tech)).toBeInTheDocument();
      }
      const cover = within(card).getByRole('img', { name: new RegExp(`${project.title}.*cover`, 'i') });
      if (project.thumbnailPath) {
        expect(cover).toHaveAttribute('src', project.thumbnailPath);
      } else {
        expect(cover.getAttribute('aria-label')).toMatch(/architecture cover|topic cover/i);
      }
      // Window-media 04: card-level Source/Live are buttons (confirm-gated,
      // never direct links); shipped projects have no URLs so both are
      // dimmed/disabled with unavailable names.
      expect(within(card).getByRole('button', { name: new RegExp(`view live unavailable.*${project.title}`, 'i') })).toBeDisabled();
      expect(within(card).getByRole('button', { name: new RegExp(`view source code unavailable.*${project.title}`, 'i') })).toBeDisabled();
      expect(within(card).queryByRole('link')).not.toBeInTheDocument();
      expect(within(card).getByRole('button', { name: fillTemplate(copy.viewProjectLabel, { title: project.title }) })).toBeInTheDocument();
    }
    expect(screen.getAllByRole('article')).toHaveLength(content.projects.length);
  });

  it('clicking anywhere on a card drills into its detail document: overview, architecture in order, highlights, tech stack', () => {
    render(<ProjectsWindow />);
    const project = content.projects[0];

    // One control per card: the button's stretched hit area covers the whole
    // article in a browser, and this is the single keyboard-reachable control.
    fireEvent.click(openControlFor(project.title));

    const detail = detailSection(project.title);
    // Detail banner: a gallery carousel when the project has one (the first
    // image stays the card cover), otherwise the single cover.
    if (project.gallery?.length) {
      const gallery = within(detail).getByRole('group', {
        name: fillTemplate(copy.galleryLabel, { title: project.title }),
      });
      expect(within(gallery).getByRole('img')).toHaveAttribute('src', project.thumbnailPath);
      // Portrait 4:5 like feed slides — owner slides are never cropped to landscape.
      expect(gallery).toHaveStyle({ aspectRatio: '4 / 5' });
      fireEvent.click(within(gallery).getByRole('button', { name: 'Next image' }));
      expect(within(gallery).getByRole('img')).toHaveAttribute('src', project.gallery[0]);
    } else {
      expect(within(detail).getByRole('img', { name: new RegExp(`${project.title}.*cover`, 'i') })).toBeInTheDocument();
    }
    expect(within(detail).getByRole('heading', { name: project.title, level: 2 })).toBeInTheDocument();
    expect(within(detail).getByText(project.description)).toBeInTheDocument();
    // Overview.
    expect(within(detail).getByRole('heading', { name: copy.overviewHeading })).toBeInTheDocument();
    expect(within(detail).getByText(project.overview!)).toBeInTheDocument();
    // Architecture: every step title/description/tech in content order.
    expect(within(detail).getByRole('heading', { name: copy.architectureHeading })).toBeInTheDocument();
    const flow = within(detail).getByRole('list', { name: fillTemplate(copy.architectureLabel, { title: project.title }) });
    const stepTitles = project.architecture!.map((s) => s.title);
    const renderedSteps = within(flow).getAllByRole('listitem');
    expect(renderedSteps).toHaveLength(stepTitles.length);
    renderedSteps.forEach((li, i) => {
      expect(li).toHaveTextContent(stepTitles[i]);
      expect(li).toHaveTextContent(project.architecture![i].description);
      if (project.architecture![i].tech) {
        expect(li).toHaveTextContent(project.architecture![i].tech!);
      }
    });
    // Order check via positions in the flow's text.
    const flowText = flow.textContent ?? '';
    const positions = stepTitles.map((t) => flowText.indexOf(t));
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    // Highlights bullets.
    expect(within(detail).getByRole('heading', { name: copy.highlightsHeading })).toBeInTheDocument();
    for (const h of project.highlights!) {
      expect(within(detail).getByText(h)).toBeInTheDocument();
    }
    // Tech chips render in the explicit Tech stack section (v5-07).
    expect(within(detail).getByRole('heading', { name: copy.techStackHeading })).toBeInTheDocument();
    for (const tech of project.technologies) {
      expect(within(detail).getAllByText(tech).length).toBeGreaterThan(0);
    }
    // Back control present and focused on entry.
    const back = within(detail).getByRole('button', { name: /back to projects/i });
    expect(document.activeElement).toBe(back);
  });

  it('Back returns to the list with list scroll position preserved and focus back on the card', async () => {
    render(<ProjectsWindow />);
    const project = content.projects[1];
    const scroller = listScrollerFor(project.title);
    scroller.scrollTop = 240;
    fireEvent.scroll(scroller);

    openDetail(project.title);
    expect(detailSection(project.title)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /back to projects/i }));
    await waitFor(() => expect(screen.queryByRole('region', { name: fillTemplate(copy.detailLabel, { title: project.title }) })).not.toBeInTheDocument());
    expect(screen.getAllByRole('article')).toHaveLength(content.projects.length);
    expect(listScrollerFor(project.title).scrollTop).toBe(240);
    expect(document.activeElement).toBe(openControlFor(project.title));
  });

  // v4-01: no shipped project carries URLs, so link rendering is pinned
  // with a fixture project instead of searching shipped content.
  it('footer View Live + GitHub confirm first, then open their URLs in a new tab (noopener noreferrer) with project-titled names and glyphs', () => {
    const bothLinks: Project = {
      id: 'fixture-both-links', title: 'Both Links Fixture', description: 'Fixture with both URLs.',
      thumbnailPath: '/assets/project-demoexam.svg', technologies: ['TypeScript'],
      githubUrl: 'https://github.com/example/both-links', liveUrl: 'https://example.com/both-links',
      status: 'live', categories: ['devops'],
    };
    render(<ProjectsWindow projects={[bothLinks]} />);
    openDetail(bothLinks.title);
    const detail = detailSection(bothLinks.title);

    const assertConfirmedLink = (triggerName: RegExp, url: string, dialogName: RegExp) => {
      const trigger = within(detail).getByRole('button', { name: triggerName });
      expect(trigger.querySelector('svg')).not.toBeNull();
      fireEvent.click(trigger);
      const dialog = screen.getByRole('dialog', { name: dialogName });
      expect(within(dialog).getByRole('button', { name: copyCancel })).toBe(document.activeElement);
      const link = within(dialog).getByRole('link', { name: copyVisit });
      expect(link).toHaveAttribute('href', url);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
      expect(link).toHaveAttribute('rel', expect.stringContaining('noreferrer'));
      fireEvent.click(within(dialog).getByRole('button', { name: copyCancel }));
      expect(screen.queryByRole('dialog', { name: dialogName })).not.toBeInTheDocument();
    };

    assertConfirmedLink(
      new RegExp(`view live.*${bothLinks.title}`, 'i'),
      bothLinks.liveUrl!,
      new RegExp(`open ${bothLinks.title} view live`, 'i'),
    );
    assertConfirmedLink(
      new RegExp(`view source code.*${bothLinks.title}`, 'i'),
      bothLinks.githubUrl!,
      new RegExp(`open ${bothLinks.title} view source code`, 'i'),
    );
  });

  it('missing live URL: View Live is dimmed/disabled with an unavailable name; the source action still confirms and opens', () => {
    const githubOnly: Project = {
      id: 'fixture-github-only', title: 'GitHub Only Fixture', description: 'Fixture with github only.',
      thumbnailPath: '/assets/project-demoexam.svg', technologies: ['TypeScript'],
      githubUrl: 'https://github.com/example/github-only',
      status: 'in-progress', categories: ['aws'],
    };
    render(<ProjectsWindow projects={[githubOnly]} />);
    openDetail(githubOnly.title);
    const detail = detailSection(githubOnly.title);

    const liveBtn = within(detail).getByRole('button', { name: new RegExp(`view live unavailable.*${githubOnly.title}`, 'i') });
    expect(liveBtn).toBeDisabled();
    fireEvent.click(liveBtn);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(within(detail).queryByRole('link', { name: /view live/i })).not.toBeInTheDocument();
    // Source side exists and still goes through the shared confirmation.
    fireEvent.click(within(detail).getByRole('button', { name: new RegExp(`view source code.*${githubOnly.title}`, 'i') }));
    const dialog = screen.getByRole('dialog', { name: new RegExp(`open ${githubOnly.title} view source code`, 'i') });
    expect(within(dialog).getByRole('link', { name: copyVisit })).toHaveAttribute('href', githubOnly.githubUrl);
    fireEvent.click(within(dialog).getByRole('button', { name: copyCancel }));

    fireEvent.click(screen.getByRole('button', { name: /back to projects/i }));
  });

  it('missing github URL: View source code is dimmed/disabled; the existing live control still confirms and opens', () => {
    const liveOnly: Project = {
      id: 'fixture-live-only', title: 'Live Only Fixture', description: 'Fixture with live only.',
      thumbnailPath: '/assets/project-demoexam.svg', technologies: ['TypeScript'],
      liveUrl: 'https://example.com/live-only',
      status: 'live', categories: ['devops'],
    };
    render(<ProjectsWindow projects={[liveOnly]} />);
    openDetail(liveOnly.title);
    const detail = detailSection(liveOnly.title);

    fireEvent.click(within(detail).getByRole('button', { name: new RegExp(`view live.*${liveOnly.title}`, 'i') }));
    const dialog = screen.getByRole('dialog', { name: new RegExp(`open ${liveOnly.title} view live`, 'i') });
    expect(within(dialog).getByRole('link', { name: copyVisit })).toHaveAttribute('href', liveOnly.liveUrl);
    fireEvent.click(within(dialog).getByRole('button', { name: copyCancel }));
    expect(within(detail).getByRole('button', { name: new RegExp(`view source code unavailable.*${liveOnly.title}`, 'i') })).toBeDisabled();
    expect(within(detail).queryByRole('link', { name: /view source code/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /back to projects/i }));
  });

  it('a project with missing/empty detail fields renders its document without those sections (gradient cover, dimmed footer buttons)', async () => {
    const fixture: Project[] = [
      {
        id: 'fixture-bare',
        title: 'Bare Fixture Project',
        description: 'Has neither link and no cover file.',
        thumbnailPath: '',
        technologies: [],
        status: 'case-study',
        categories: ['devops'],
        // no overview / highlights / architecture at all
      },
      {
        id: 'fixture-empty-detail',
        title: 'Empty Detail Fixture',
        description: 'Detail fields present but empty.',
        thumbnailPath: '/assets/project-demoexam.svg',
        technologies: ['React'],
        overview: '',
        highlights: [],
        architecture: [],
        liveUrl: 'https://example.com/empty-detail',
        status: 'live',
        categories: ['aws'],
      },
    ];
    render(<ProjectsWindow projects={fixture} />);

    const bareCard = cardFor('Bare Fixture Project');
    // No supplied image, but a composed topic cover from the project's own title.
    expect(bareCard.querySelector('img')).toBeNull();
    expect(within(bareCard).getByRole('img', { name: /Bare Fixture Project topic cover/i })).toBeInTheDocument();
    expect(within(bareCard).queryByRole('link')).not.toBeInTheDocument();

    openDetail('Bare Fixture Project');
    let detail = detailSection('Bare Fixture Project');
    expect(detail.querySelector('img')).toBeNull();
    expect(within(detail).getByRole('img', { name: /Bare Fixture Project topic cover/i })).toBeInTheDocument();
    expect(within(detail).queryByRole('heading', { name: copy.overviewHeading })).not.toBeInTheDocument();
    expect(within(detail).queryByRole('heading', { name: copy.highlightsHeading })).not.toBeInTheDocument();
    expect(within(detail).queryByRole('heading', { name: copy.architectureHeading })).not.toBeInTheDocument();
    expect(within(detail).queryByRole('heading', { name: copy.techStackHeading })).not.toBeInTheDocument();
    // No dead-link controls: both footer actions render dimmed/disabled.
    expect(within(detail).getByRole('button', { name: /view live unavailable.*Bare Fixture Project/i })).toBeDisabled();
    expect(within(detail).getByRole('button', { name: /view source code unavailable.*Bare Fixture Project/i })).toBeDisabled();
    expect(within(detail).queryByRole('link', { name: /view live|view source code/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /back to projects/i }));

    openDetail('Empty Detail Fixture');
    detail = detailSection('Empty Detail Fixture');
    expect(within(detail).queryByRole('heading', { name: copy.overviewHeading })).not.toBeInTheDocument();
    expect(within(detail).queryByRole('heading', { name: copy.highlightsHeading })).not.toBeInTheDocument();
    expect(within(detail).queryByRole('heading', { name: copy.architectureHeading })).not.toBeInTheDocument();
    // Technologies are still present, so the Tech stack section renders.
    expect(within(detail).getByRole('heading', { name: copy.techStackHeading })).toBeInTheDocument();
    fireEvent.click(within(detail).getByRole('button', { name: /view live.*Empty Detail Fixture/i }));
    const liveDialog = screen.getByRole('dialog', { name: /open Empty Detail Fixture view live/i });
    expect(within(liveDialog).getByRole('link', { name: copyVisit })).toHaveAttribute('href', 'https://example.com/empty-detail');
    fireEvent.click(within(liveDialog).getByRole('button', { name: copyCancel }));
    expect(within(detail).getByRole('button', { name: /view source code unavailable.*Empty Detail Fixture/i })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /back to projects/i }));
    expect(screen.getAllByRole('article')).toHaveLength(2);
  });

  it('uses the shared carousel as the card cover for a multi-photo project, without opening the detail on paging', () => {
    render(<ProjectsWindow />);
    const project = content.projects[0];
    const slides = [project.thumbnailPath!, ...(project.gallery ?? [])];
    expect(slides.length).toBeGreaterThan(1);

    const card = cardFor(project.title);
    const carousel = within(card).getByRole('group', {
      name: fillTemplate(copy.galleryLabel, { title: project.title }),
    });
    expect(carousel).toHaveStyle({ aspectRatio: '4 / 5' });
    expect(within(carousel).getByRole('img')).toHaveAttribute('src', slides[0]);
    expect(within(carousel).getByText(`1 / ${slides.length}`)).toBeInTheDocument();
    expect(within(carousel).getByRole('button', { name: 'Previous image' })).toBeDisabled();

    fireEvent.click(within(carousel).getByRole('button', { name: 'Next image' }));
    expect(within(carousel).getByRole('img')).toHaveAttribute('src', slides[1]);
    expect(within(carousel).getByText(`2 / ${slides.length}`)).toBeInTheDocument();
    // Paging the card carousel must not open the detail.
    expect(screen.queryByRole('region', { name: fillTemplate(copy.detailLabel, { title: project.title }) })).not.toBeInTheDocument();

    fireEvent.click(within(carousel).getByRole('button', { name: `${slides.length} / ${slides.length}` }));
    expect(within(carousel).getByRole('img')).toHaveAttribute('src', slides[slides.length - 1]);
    expect(within(carousel).getByRole('button', { name: 'Next image' })).toBeDisabled();
    expect(screen.queryByRole('region', { name: fillTemplate(copy.detailLabel, { title: project.title }) })).not.toBeInTheDocument();

    // The card's own open control still opens the detail.
    fireEvent.click(openControlFor(project.title));
    expect(detailSection(project.title)).toBeInTheDocument();
  });

  it('shows no counter, dots or arrows on a single-photo project card', () => {
    const single: Project = {
      ...content.projects[0],
      id: 'fixture-single-photo',
      title: 'Single Photo Fixture',
      gallery: undefined,
      flagship: false,
    };
    render(<ProjectsWindow projects={[single]} />);
    const card = cardFor(single.title);
    expect(within(card).getByRole('img')).toHaveAttribute('src', single.thumbnailPath);
    expect(within(card).queryByText('1 / 1')).not.toBeInTheDocument();
    expect(within(card).queryByRole('button', { name: 'Previous image' })).not.toBeInTheDocument();
    expect(within(card).queryByRole('button', { name: 'Next image' })).not.toBeInTheDocument();
  });

  it('empty project list renders an empty state instead of crashing', () => {
    render(<ProjectsWindow projects={[]} />);
    expect(screen.getByText(/no projects/i)).toBeInTheDocument();
    expect(screen.queryAllByRole('article')).toHaveLength(0);
  });
});
