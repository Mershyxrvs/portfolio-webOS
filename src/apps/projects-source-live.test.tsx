import { describe, expect, it, afterEach, beforeEach } from 'vitest';
import { render, screen, within, fireEvent, cleanup } from '@testing-library/react';
import { ProjectsWindow, resetProjectDetailViewStateForTests } from './ProjectsWindow';
import { content, type Project } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';
import { PROJECT_LINK_ACTIONS, projectLinkButton, type ProjectLinkKind } from '../test/projectLinkActions';

beforeEach(() => resetProjectDetailViewStateForTests());
afterEach(() => cleanup());

const copy = content.copy.projects;
const copyCancel = content.copy.confirmPopover.cancel;
const copyVisit = content.copy.confirmPopover.visit;

function base(overrides: Partial<Project> = {}): Project {
  return {
    id: 'fixture-source-live',
    title: 'Source Live Fixture',
    description: 'Fixture for source/live brightness.',
    thumbnailPath: '/assets/project-demoexam.svg',
    technologies: ['TypeScript'],
    status: 'in-progress',
    categories: ['devops'],
    ...overrides,
  };
}

function cardFor(title: string): HTMLElement {
  const card = screen.getByRole('heading', { name: title }).closest('article');
  if (!card) throw new Error(`no card for ${title}`);
  return card;
}

function detailSection(title: string): HTMLElement {
  return screen.getByRole('region', { name: fillTemplate(copy.detailLabel, { title }) });
}

function openDetail(title: string) {
  fireEvent.click(screen.getByRole('button', { name: fillTemplate(copy.viewProjectLabel, { title }) }));
  return detailSection(title);
}

function assertBright(scope: HTMLElement, kind: ProjectLinkKind, title: string) {
  const btn = projectLinkButton(scope, kind, title);
  expect(btn).toBeEnabled();
  expect(btn).not.toHaveAttribute('aria-disabled', 'true');
  expect(btn.className).not.toContain('opacity-50');
  expect(btn.querySelector('svg')).not.toBeNull();
  expect(btn.textContent).toMatch(PROJECT_LINK_ACTIONS[kind].textPattern);
  return btn;
}

function assertDimDisabled(scope: HTMLElement, kind: ProjectLinkKind, title: string) {
  const btn = projectLinkButton(scope, kind, title, true);
  expect(btn).toBeDisabled();
  expect(btn.className).toContain('opacity-50');
  // Never a dead link.
  expect(within(scope).queryByRole('link', { name: PROJECT_LINK_ACTIONS[kind].textPattern })).not.toBeInTheDocument();
  // Clicking does nothing: no confirmation dialog.
  fireEvent.click(btn);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  return btn;
}

describe('window-media 04: Source/Live brightness actions', () => {
  it('card with both URLs: bright solid actions confirm then open destinations in a new tab; View project still opens detail', () => {
    const p = base({
      githubUrl: 'https://github.com/example/bright',
      liveUrl: 'https://example.com/bright',
      status: 'live',
    });
    render(<ProjectsWindow projects={[p]} />);
    const card = cardFor(p.title);

    // Badge agreement: Live + bright View live.
    expect(within(card).getByText(copy.statusLive)).toBeInTheDocument();
    expect(card).toHaveAttribute('data-project-card-id', p.id);
    const liveBtn = assertBright(card, 'live', p.title);
    const sourceBtn = assertBright(card, 'source', p.title);

    for (const [btn, url, kindLabel] of [
      [liveBtn, p.liveUrl!, 'view live'],
      [sourceBtn, p.githubUrl!, 'view source code'],
    ] as const) {
      fireEvent.click(btn);
      const dialog = screen.getByRole('dialog', { name: new RegExp(`open ${p.title} ${kindLabel}`, 'i') });
      const link = within(dialog).getByRole('link', { name: copyVisit });
      expect(link).toHaveAttribute('href', url);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
      expect(link).toHaveAttribute('rel', expect.stringContaining('noreferrer'));
      fireEvent.click(within(dialog).getByRole('button', { name: copyCancel }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    }

    // View project (detail open) still works from the card.
    const detail = openDetail(p.title);
    assertBright(detail, 'live', p.title);
    assertBright(detail, 'source', p.title);

    // Detail Back still works.
    fireEvent.click(within(detail).getByRole('button', { name: /back to projects/i }));
    expect(screen.queryByRole('region', { name: fillTemplate(copy.detailLabel, { title: p.title }) })).not.toBeInTheDocument();
    expect(cardFor(p.title)).toBeInTheDocument();
  });

  it('card and detail with no URLs: both actions dimmed/disabled with unavailable names, never links; badge never Live', () => {
    const p = base({ status: 'live' }); // declares live but no liveUrl -> must degrade
    render(<ProjectsWindow projects={[p]} />);
    const card = cardFor(p.title);

    expect(within(card).queryByText(copy.statusLive)).not.toBeInTheDocument();
    // Declared live without a URL demotes to In progress, never Case study.
    expect(within(card).getByText(copy.statusInProgress)).toBeInTheDocument();
    expect(within(card).queryByText(copy.statusCaseStudy)).not.toBeInTheDocument();
    assertDimDisabled(card, 'live', p.title);
    assertDimDisabled(card, 'source', p.title);

    const detail = openDetail(p.title);
    assertDimDisabled(detail, 'live', p.title);
    assertDimDisabled(detail, 'source', p.title);
    fireEvent.click(within(detail).getByRole('button', { name: /back to projects/i }));
    expect(cardFor(p.title)).toBeInTheDocument();
  });

  it('mixed availability: only live URL -> live bright + Live badge, source dim; only github -> source bright, live dim + no Live badge', () => {
    const liveOnly = base({
      id: 'fixture-live-only-wm04',
      title: 'Live Only WM04',
      liveUrl: 'https://example.com/only-live',
      status: 'live',
    });
    render(<ProjectsWindow projects={[liveOnly]} />);
    let card = cardFor(liveOnly.title);
    expect(within(card).getByText(copy.statusLive)).toBeInTheDocument();
    assertBright(card, 'live', liveOnly.title);
    assertDimDisabled(card, 'source', liveOnly.title);
    cleanup();

    resetProjectDetailViewStateForTests();
    const sourceOnly = base({
      id: 'fixture-source-only-wm04',
      title: 'Source Only WM04',
      githubUrl: 'https://github.com/example/only-source',
      status: 'in-progress',
    });
    render(<ProjectsWindow projects={[sourceOnly]} />);
    card = cardFor(sourceOnly.title);
    expect(within(card).queryByText(copy.statusLive)).not.toBeInTheDocument();
    assertBright(card, 'source', sourceOnly.title);
    assertDimDisabled(card, 'live', sourceOnly.title);

    const detail = openDetail(sourceOnly.title);
    assertBright(detail, 'source', sourceOnly.title);
    assertDimDisabled(detail, 'live', sourceOnly.title);
    // Bright source in detail confirms to the real destination.
    fireEvent.click(assertBright(detail, 'source', sourceOnly.title));
    const dialog = screen.getByRole('dialog', { name: new RegExp(`open ${sourceOnly.title} view source code`, 'i') });
    expect(within(dialog).getByRole('link', { name: copyVisit })).toHaveAttribute('href', sourceOnly.githubUrl);
    fireEvent.click(within(dialog).getByRole('button', { name: copyCancel }));
  });

  it('well-formed liveUrl promotes badge to Live and brightens View live even when declared in-progress', () => {
    const p = base({
      title: 'Promoted Live Fixture',
      liveUrl: 'https://example.com/promoted',
      status: 'in-progress',
    });
    render(<ProjectsWindow projects={[p]} />);
    const card = cardFor(p.title);
    expect(within(card).getByText(copy.statusLive)).toBeInTheDocument();
    expect(within(card).queryByText(copy.statusInProgress)).not.toBeInTheDocument();
    assertBright(card, 'live', p.title);
    assertDimDisabled(card, 'source', p.title);

    const detail = openDetail(p.title);
    expect(within(detail).getByText(copy.statusLive)).toBeInTheDocument();
    assertBright(detail, 'live', p.title);
    assertDimDisabled(detail, 'source', p.title);
  });

  it('renders View source code before View live on cards and detail', () => {
    const p = base({
      title: 'Order Fixture',
      githubUrl: 'https://github.com/example/order',
      liveUrl: 'https://example.com/order',
      status: 'live',
    });
    render(<ProjectsWindow projects={[p]} />);
    const card = cardFor(p.title);
    const cardSource = assertBright(card, 'source', p.title);
    const cardLive = assertBright(card, 'live', p.title);
    expect(cardSource.compareDocumentPosition(cardLive) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    const detail = openDetail(p.title);
    const detailSource = assertBright(detail, 'source', p.title);
    const detailLive = assertBright(detail, 'live', p.title);
    expect(detailSource.compareDocumentPosition(detailLive) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('malformed URL is treated as absent (dim/disabled) via safeHref', () => {
    const p = base({
      title: 'Malformed URL Fixture',
      liveUrl: 'javascript:alert(1)',
      githubUrl: '   ',
      status: 'live',
    });
    render(<ProjectsWindow projects={[p]} />);
    const card = cardFor(p.title);
    assertDimDisabled(card, 'live', p.title);
    assertDimDisabled(card, 'source', p.title);
    expect(within(card).queryByText(copy.statusLive)).not.toBeInTheDocument();
  });

  it('every shipped project card shows both actions (dimmed when no URL is supplied in content)', () => {
    render(<ProjectsWindow />);
    for (const project of content.projects) {
      const card = cardFor(project.title);
      const live = within(card).getByRole('button', { name: /view live/i });
      const source = within(card).getByRole('button', { name: /view source code/i });
      if (project.liveUrl) {
        expect(live).toBeEnabled();
        expect(within(card).getByText(copy.statusLive)).toBeInTheDocument();
      } else {
        expect(live).toBeDisabled();
        expect(live).toHaveAccessibleName(/unavailable/i);
        expect(within(card).queryByText(copy.statusLive)).not.toBeInTheDocument();
      }
      if (project.githubUrl) {
        expect(source).toBeEnabled();
      } else {
        expect(source).toBeDisabled();
        expect(source).toHaveAccessibleName(/unavailable/i);
      }
      expect(within(card).queryByRole('link', { name: /view live|view source code/i })).not.toBeInTheDocument();
    }
  });
});
