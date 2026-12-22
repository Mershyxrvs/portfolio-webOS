import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, screen, within, cleanup } from '@testing-library/react';
import { ProjectsWindow, resetProjectDetailViewStateForTests } from './ProjectsWindow';
import { content } from '../content/content';

beforeEach(() => resetProjectDetailViewStateForTests());
afterEach(() => cleanup());

const copy = content.copy.projects;
const casesGrid = () => {
  const el = document.querySelector('[data-project-grid]');
  if (!el) throw new Error('project grid not found');
  return el as HTMLElement;
};

/**
 * Uniform project cards (owner request): demoexam no longer gets a larger
 * full-width featured card — every project renders as the same sized card
 * in one grid, and demoexam keeps only its Flagship badge.
 */
describe('Projects uniform layout', () => {
  it('renders all projects as same-sized cards in one grid, demoexam first with its Flagship badge', () => {
    render(<ProjectsWindow />);
    const cards = screen.getAllByRole('article');
    expect(cards).toHaveLength(content.projects.length);

    const grid = casesGrid();
    for (const card of cards) {
      expect(grid).toContainElement(card);
      expect(card).not.toHaveAttribute('data-project-featured');
      // Uniform base card styling (featured variant classes are gone).
      expect(card.className).toContain('h-full');
      expect(card.className).not.toContain('text-lg');
    }

    const [first, ...rest] = cards;
    expect(within(first).getByRole('heading', { name: 'demoexam' })).toBeInTheDocument();
    expect(within(first).getByText(copy.flagshipLabel)).toBeInTheDocument();
    expect(within(first).getByText(copy.statusLive)).toBeInTheDocument();
    for (const card of rest) {
      expect(within(card).queryByText(copy.flagshipLabel)).not.toBeInTheDocument();
    }
  });
});
