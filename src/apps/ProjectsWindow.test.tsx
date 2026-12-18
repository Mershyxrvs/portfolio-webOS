import { describe, expect, it, afterEach, beforeEach } from 'vitest';
import { render, screen, within, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { ProjectsWindow, resetProjectDetailViewStateForTests } from './ProjectsWindow';
import { content, type Project } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';

beforeEach(() => resetProjectDetailViewStateForTests());
afterEach(() => cleanup());

const copy = content.copy.projects;
const unavailable = content.copy.confirmPopover;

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
  it('renders every content project as a clean card with NO direct external buttons (detail owns them)', () => {
    render(<ProjectsWindow />);

    for (const project of content.projects) {
      const card = cardFor(project.title);
      expect(within(card).getByText(project.description)).toBeInTheDocument();
      for (const tech of project.technologies) {
        expect(within(card).getByText(tech)).toBeInTheDocument();
      }
      const cover = within(card).getByRole('img', { name: new RegExp(`${project.title} cover`) });
      expect(cover).toHaveAttribute('src', project.thumbnailPath);
      // v3 Q8 ruling: card-level GitHub/live buttons are gone from cards.
      expect(within(card).queryByRole('link')).not.toBeInTheDocument();
      expect(within(card).getByRole('button', { name: fillTemplate(copy.viewProjectLabel, { title: project.title }) })).toBeInTheDocument();
    }
    expect(screen.getAllByRole('article')).toHaveLength(content.projects.length);
  });

  it('clicking anywhere on a card drills into its detail document: overview, architecture in order, highlights, tech stack', () => {
    render(<ProjectsWindow />);
    const project = content.projects[0];

    // Click the card heading (not just the stretched control) — whole card is the target.
    fireEvent.click(within(cardFor(project.title)).getByRole('heading', { name: project.title }));

    const detail = detailSection(project.title);
    // Cover banner + title/description/tags.
    expect(within(detail).getByRole('img', { name: new RegExp(`${project.title} cover`) })).toHaveAttribute('src', project.thumbnailPath);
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
    // Tech chips render once (under the title); the duplicate bottom
    // "Tech stack" section was removed as redundant (polish pass).
    expect(within(detail).queryByRole('heading', { name: copy.techStackHeading })).not.toBeInTheDocument();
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
  it('footer View Live + GitHub open their URLs in a new tab (noopener noreferrer) with project-titled accessible names and glyphs', () => {
    const bothLinks: Project = {
      id: 'fixture-both-links', title: 'Both Links Fixture', description: 'Fixture with both URLs.',
      thumbnailPath: '/assets/project-1.svg', technologies: ['TypeScript'],
      githubUrl: 'https://github.com/example/both-links', liveUrl: 'https://example.com/both-links',
      status: 'live', categories: ['devops'],
    };
    render(<ProjectsWindow projects={[bothLinks]} />);
    openDetail(bothLinks.title);
    const detail = detailSection(bothLinks.title);

    const live = within(detail).getByRole('link', { name: new RegExp(`view live.*${bothLinks.title}`, 'i') });
    expect(live).toHaveAttribute('href', bothLinks.liveUrl);
    expect(live).toHaveAttribute('target', '_blank');
    expect(live).toHaveAttribute('rel', expect.stringContaining('noopener'));
    expect(live).toHaveAttribute('rel', expect.stringContaining('noreferrer'));
    expect(live.querySelector('svg')).not.toBeNull();

    const github = within(detail).getByRole('link', { name: new RegExp(`github.*${bothLinks.title}`, 'i') });
    expect(github).toHaveAttribute('href', bothLinks.githubUrl);
    expect(github).toHaveAttribute('target', '_blank');
    expect(github).toHaveAttribute('rel', expect.stringContaining('noopener'));
    expect(github).toHaveAttribute('rel', expect.stringContaining('noreferrer'));
    expect(github.querySelector('svg')).not.toBeNull();
  });

  it('missing live URL: View Live button is always rendered and shows the unavailable popover (focus-safe, Esc returns focus)', async () => {
    const githubOnly: Project = {
      id: 'fixture-github-only', title: 'GitHub Only Fixture', description: 'Fixture with github only.',
      thumbnailPath: '/assets/project-1.svg', technologies: ['TypeScript'],
      githubUrl: 'https://github.com/example/github-only',
      status: 'in-progress', categories: ['aws'],
    };
    render(<ProjectsWindow projects={[githubOnly]} />);
    openDetail(githubOnly.title);
    const detail = detailSection(githubOnly.title);

    const liveBtn = within(detail).getByRole('button', { name: new RegExp(`view live.*${githubOnly.title}`, 'i') });
    expect(within(detail).queryByRole('link', { name: /view live/i })).not.toBeInTheDocument();
    // GitHub side is a real link here.
    expect(within(detail).getByRole('link', { name: new RegExp(`github.*${githubOnly.title}`, 'i') })).toHaveAttribute('href', githubOnly.githubUrl);

    fireEvent.click(liveBtn);
    expect(await screen.findByText(unavailable.unavailableTitle)).toBeInTheDocument();
    expect(screen.getByText(unavailable.unavailableBody)).toBeInTheDocument();
    const dismiss = screen.getByRole('button', { name: unavailable.unavailableDismiss });
    expect(document.activeElement).toBe(dismiss);

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByText(unavailable.unavailableTitle)).not.toBeInTheDocument());
    expect(document.activeElement).toBe(liveBtn);

    fireEvent.click(screen.getByRole('button', { name: /back to projects/i }));
  });

  it('missing github URL: GitHub button shows the unavailable popover, dismissed by its OK button', async () => {
    const liveOnly: Project = {
      id: 'fixture-live-only', title: 'Live Only Fixture', description: 'Fixture with live only.',
      thumbnailPath: '/assets/project-1.svg', technologies: ['TypeScript'],
      liveUrl: 'https://example.com/live-only',
      status: 'live', categories: ['devops'],
    };
    render(<ProjectsWindow projects={[liveOnly]} />);
    openDetail(liveOnly.title);
    const detail = detailSection(liveOnly.title);

    expect(within(detail).getByRole('link', { name: new RegExp(`view live.*${liveOnly.title}`, 'i') })).toHaveAttribute('href', liveOnly.liveUrl);
    const githubBtn = within(detail).getByRole('button', { name: new RegExp(`github.*${liveOnly.title}`, 'i') });
    expect(within(detail).queryByRole('link', { name: /github/i })).not.toBeInTheDocument();

    fireEvent.click(githubBtn);
    expect(await screen.findByText(unavailable.unavailableTitle)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: unavailable.unavailableDismiss }));
    await waitFor(() => expect(screen.queryByText(unavailable.unavailableTitle)).not.toBeInTheDocument());
    expect(document.activeElement).toBe(githubBtn);

    // Reopen and dismiss via outside click.
    fireEvent.click(githubBtn);
    expect(await screen.findByText(unavailable.unavailableTitle)).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    await waitFor(() => expect(screen.queryByText(unavailable.unavailableTitle)).not.toBeInTheDocument());
    expect(document.activeElement).toBe(githubBtn);

    fireEvent.click(screen.getByRole('button', { name: /back to projects/i }));
  });

  it('a project with missing/empty detail fields renders its document without those sections (gradient cover, both footer buttons)', async () => {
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
        thumbnailPath: '/assets/project-1.svg',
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
    expect(within(bareCard).queryByRole('img')).not.toBeInTheDocument();
    expect(within(bareCard).queryByRole('link')).not.toBeInTheDocument();

    openDetail('Bare Fixture Project');
    let detail = detailSection('Bare Fixture Project');
    expect(within(detail).queryByRole('img')).not.toBeInTheDocument();
    expect(within(detail).queryByRole('heading', { name: copy.overviewHeading })).not.toBeInTheDocument();
    expect(within(detail).queryByRole('heading', { name: copy.highlightsHeading })).not.toBeInTheDocument();
    expect(within(detail).queryByRole('heading', { name: copy.architectureHeading })).not.toBeInTheDocument();
    expect(within(detail).queryByRole('heading', { name: copy.techStackHeading })).not.toBeInTheDocument();
    // Both footer buttons always rendered; missing URLs pop the unavailable variant.
    const liveBtn = within(detail).getByRole('button', { name: /view live.*Bare Fixture Project/i });
    const githubBtn = within(detail).getByRole('button', { name: /github.*Bare Fixture Project/i });
    fireEvent.click(liveBtn);
    expect(await screen.findByText(unavailable.unavailableTitle)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: unavailable.unavailableDismiss }));
    fireEvent.click(githubBtn);
    expect(await screen.findByText(unavailable.unavailableTitle)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: unavailable.unavailableDismiss }));
    fireEvent.click(screen.getByRole('button', { name: /back to projects/i }));

    openDetail('Empty Detail Fixture');
    detail = detailSection('Empty Detail Fixture');
    expect(within(detail).queryByRole('heading', { name: copy.overviewHeading })).not.toBeInTheDocument();
    expect(within(detail).queryByRole('heading', { name: copy.highlightsHeading })).not.toBeInTheDocument();
    expect(within(detail).queryByRole('heading', { name: copy.architectureHeading })).not.toBeInTheDocument();
    expect(within(detail).queryByRole('heading', { name: copy.techStackHeading })).not.toBeInTheDocument();
    expect(within(detail).getByRole('link', { name: /view live.*Empty Detail Fixture/i })).toHaveAttribute('href', 'https://example.com/empty-detail');
    expect(within(detail).getByRole('button', { name: /github.*Empty Detail Fixture/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /back to projects/i }));
    expect(screen.getAllByRole('article')).toHaveLength(2);
  });

  it('empty project list renders an empty state instead of crashing', () => {
    render(<ProjectsWindow projects={[]} />);
    expect(screen.getByText(/no projects/i)).toBeInTheDocument();
    expect(screen.queryAllByRole('article')).toHaveLength(0);
  });
});
