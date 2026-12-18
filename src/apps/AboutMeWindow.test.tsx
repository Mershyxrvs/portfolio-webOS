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
    expect(screen.getByText(learning!.title)).toBeInTheDocument();
    expect(screen.getByText(lead!.title)).toBeInTheDocument();
    expect(screen.getByText(copy.inProgressLabel)).toBeInTheDocument();
  });
});
