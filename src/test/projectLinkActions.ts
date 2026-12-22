import { within } from '@testing-library/react';
import { content } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';

/** Source/Live action kinds, in on-screen order (source first, then live). */
export type ProjectLinkKind = 'source' | 'live';
export const PROJECT_LINK_ORDER: ProjectLinkKind[] = ['source', 'live'];

const copy = content.copy.projects;

/** Per-kind copy: label, accessible names, and visible-text pattern. */
export const PROJECT_LINK_ACTIONS: Record<
  ProjectLinkKind,
  { label: string; brightName: (title: string) => string; unavailableName: (title: string) => string; textPattern: RegExp }
> = {
  source: {
    label: copy.viewSourceLink,
    brightName: (title) => fillTemplate(copy.viewSourceAriaLabel, { title }),
    unavailableName: (title) => fillTemplate(copy.viewSourceUnavailableAriaLabel, { title }),
    textPattern: /view source code/i,
  },
  live: {
    label: copy.viewLiveLink,
    brightName: (title) => fillTemplate(copy.viewLiveAriaLabel, { title }),
    unavailableName: (title) => fillTemplate(copy.viewLiveUnavailableAriaLabel, { title }),
    textPattern: /view live/i,
  },
};

/** The Source/Live button of `kind` for `title` inside `scope`. */
export function projectLinkButton(
  scope: HTMLElement,
  kind: ProjectLinkKind,
  title: string,
  unavailable = false,
): HTMLElement {
  const action = PROJECT_LINK_ACTIONS[kind];
  const name = unavailable ? action.unavailableName(title) : action.brightName(title);
  return within(scope).getByRole('button', { name });
}
