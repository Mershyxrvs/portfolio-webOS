import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, within, cleanup } from '@testing-library/react';
import { ProjectsWindow, resetProjectDetailViewStateForTests } from './ProjectsWindow';
import { content } from '../content/content';

beforeEach(() => resetProjectDetailViewStateForTests());
afterEach(() => cleanup());

const copy = content.copy.projects;

/**
 * v5 parity ticket 04: the featured project is its own full-width card above
 * the remaining two-column grid, not just the first cell of that grid.
 */
describe('Projects parity layout (ticket 04)', () => {
  it('leads with demoexam as a featured card outside the remaining-project grid', () => {
    render(<ProjectsWindow />);
    const cards = screen.getAllByRole('article');
    const [featured, ...rest] = cards;

    expect(within(featured).getByRole('heading', { name: 'demoexam' })).toBeInTheDocument();
    expect(featured).toHaveAttribute('data-project-featured', 'true');
    expect(within(featured).getByText(copy.flagshipLabel)).toBeInTheDocument();
    expect(within(featured).getByText(copy.statusCaseStudy)).toBeInTheDocument();
    // Only the View project control: no live/GitHub action without a real URL.
    expect(within(featured).queryByRole('link')).not.toBeInTheDocument();
    expect(
      within(featured).getByRole('button', { name: copy.viewProjectLabel.replace('{title}', 'demoexam') }),
    ).toBeInTheDocument();

    const grid = rest[0].closest('[data-project-grid]');
    expect(grid).not.toBeNull();
    expect(grid).not.toContainElement(featured);
    expect(within(grid as HTMLElement).getAllByRole('article')).toHaveLength(rest.length);
  });
});
