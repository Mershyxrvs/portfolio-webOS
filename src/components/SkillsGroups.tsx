import type { SkillGroup } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';

interface Props {
  groups: SkillGroup[];
  skillsHeading: string;
  /** Content-copy template with `{skillsHeading}`/`{heading}` (filled here). */
  groupLabelTemplate: string;
}

/**
 * Grouped-skills rendering shared by About Me and Experience (v4 code-review):
 * one implementation for both windows. Empty groups are omitted.
 */
export function SkillsGroups({ groups, skillsHeading, groupLabelTemplate }: Props) {
  return (
    <>
      {groups
        .filter((g) => g.skills.length > 0)
        .map((group) => (
          <div key={group.heading} className="mt-3">
            <h5 className="text-xs font-semibold opacity-80">{group.heading}</h5>
            <ul
              className="mt-1.5 flex flex-wrap gap-1.5"
              aria-label={fillTemplate(groupLabelTemplate, { skillsHeading, heading: group.heading })}
            >
              {group.skills.map((s) => (
                <li
                  key={s}
                  className="rounded-full bg-indigo-500/15 px-2.5 py-1 text-xs font-medium ring-1 ring-indigo-500/25"
                >
                  {s}
                </li>
              ))}
            </ul>
          </div>
        ))}
    </>
  );
}
