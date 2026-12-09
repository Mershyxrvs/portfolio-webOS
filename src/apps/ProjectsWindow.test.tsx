import { describe, expect, it, afterEach } from 'vitest';
import { render, screen, within, cleanup } from '@testing-library/react';
import { ProjectsWindow } from './ProjectsWindow';
import { content, type Project } from '../content/content';

afterEach(() => cleanup());

function cardFor(title: string): HTMLElement {
  const heading = screen.getByRole('heading', { name: title });
  const card = heading.closest('article');
  if (!card) throw new Error(`no card for ${title}`);
  return card;
}

describe('ProjectsWindow (content-driven cards)', () => {
  it('renders every content project as a card with cover, title, description, tech tags and links', () => {
    render(<ProjectsWindow />);

    for (const project of content.projects) {
      const card = cardFor(project.title);
      expect(within(card).getByText(project.description)).toBeInTheDocument();
      for (const tech of project.technologies) {
        expect(within(card).getByText(tech)).toBeInTheDocument();
      }
      const cover = within(card).getByRole('img', { name: new RegExp(`${project.title} cover`) });
      expect(cover).toHaveAttribute('src', project.thumbnailPath);
    }
    expect(screen.getAllByRole('article')).toHaveLength(content.projects.length);
  });

  it('links open in a new tab with noopener noreferrer; missing optional links are omitted entirely', () => {
    render(<ProjectsWindow />);

    const bothLinks = content.projects.find((p) => p.githubUrl && p.liveUrl);
    if (!bothLinks) throw new Error('fixture content needs a project with both links');
    const bothCard = cardFor(bothLinks.title);
    const github = within(bothCard).getByRole('link', { name: new RegExp(`github.*${bothLinks.title}`, 'i') });
    expect(github).toHaveAttribute('href', bothLinks.githubUrl);
    expect(github).toHaveAttribute('target', '_blank');
    expect(github).toHaveAttribute('rel', expect.stringContaining('noopener'));
    expect(github).toHaveAttribute('rel', expect.stringContaining('noreferrer'));
    const live = within(bothCard).getByRole('link', { name: new RegExp(`live demo.*${bothLinks.title}`, 'i') });
    expect(live).toHaveAttribute('href', bothLinks.liveUrl);
    expect(live).toHaveAttribute('target', '_blank');
    expect(live).toHaveAttribute('rel', expect.stringContaining('noopener'));
    expect(live).toHaveAttribute('rel', expect.stringContaining('noreferrer'));

    // GitHub-only project: no live-demo anchor (and no dead button) in its card.
    const githubOnly = content.projects.find((p) => p.githubUrl && !p.liveUrl);
    if (githubOnly) {
      const card = cardFor(githubOnly.title);
      expect(within(card).queryByRole('link', { name: /live demo/i })).not.toBeInTheDocument();
      expect(within(card).queryByRole('button')).not.toBeInTheDocument();
    }
    // Live-only project: no GitHub anchor in its card.
    const liveOnly = content.projects.find((p) => !p.githubUrl && p.liveUrl);
    if (liveOnly) {
      const card = cardFor(liveOnly.title);
      expect(within(card).queryByRole('link', { name: /github/i })).not.toBeInTheDocument();
      expect(within(card).getByRole('link', { name: new RegExp(`live demo.*${liveOnly.title}`, 'i') })).toBeInTheDocument();
    }
    expect(liveOnly ?? githubOnly).toBeTruthy();
  });

  it('fixture entry with no links and no thumbnail renders a card with no link row, and a new entry needs no code change', () => {
    const fixture: Project[] = [
      {
        id: 'fixture-bare',
        title: 'Bare Fixture Project',
        description: 'Has neither link and no cover file.',
        thumbnailPath: '',
        technologies: [],
      },
      {
        id: 'fixture-live',
        title: 'Live Only Fixture',
        description: 'Only a live demo.',
        thumbnailPath: '/assets/project-1.svg',
        technologies: ['React'],
        liveUrl: 'https://example.com/live-only',
      },
    ];
    render(<ProjectsWindow projects={fixture} />);

    const bare = cardFor('Bare Fixture Project');
    expect(within(bare).getByText('Has neither link and no cover file.')).toBeInTheDocument();
    expect(within(bare).queryByRole('link')).not.toBeInTheDocument();
    expect(within(bare).queryByRole('button')).not.toBeInTheDocument();
    expect(within(bare).queryByRole('img')).not.toBeInTheDocument();

    const live = cardFor('Live Only Fixture');
    expect(within(live).getByRole('link', { name: /live demo.*Live Only Fixture/i })).toHaveAttribute(
      'href',
      'https://example.com/live-only',
    );
    expect(screen.getAllByRole('article')).toHaveLength(2);
  });

  it('empty project list renders an empty state instead of crashing', () => {
    render(<ProjectsWindow projects={[]} />);
    expect(screen.getByText(/no projects/i)).toBeInTheDocument();
    expect(screen.queryAllByRole('article')).toHaveLength(0);
  });
});
