import { content } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';
import { SocialLinkPill } from '../components/SocialLinkPill';
import { SkillsGroups } from '../components/SkillsGroups';

export function AboutMeWindow() {
  const { identity } = content;
  const copy = content.copy.aboutMe;
  return (
    <div className="flex flex-col gap-5 p-4 text-neutral-800 dark:text-neutral-100 sm:flex-row sm:p-6">
      <div className="flex shrink-0 flex-col items-center gap-3">
        <img
          src={identity.avatarPath}
          alt={fillTemplate(copy.avatarAlt, { name: identity.name })}
          className="h-24 w-24 rounded-3xl object-cover shadow-lg ring-1 ring-white/60"
        />
        <span aria-hidden="true" className="font-mono-os text-lg font-bold">
          {identity.avatarInitials}
        </span>
        <div className="flex flex-wrap justify-center gap-2">
          {identity.socials.map((s) => (
            <SocialLinkPill
              key={s.id}
              link={s}
              className="inline-flex items-center px-3 py-1 text-xs max-md:min-h-11"
            />
          ))}
        </div>
      </div>
      <div className="min-w-0">
        <h3 className="text-2xl font-bold leading-tight">{identity.name}</h3>
        <p className="text-base font-medium text-indigo-600 dark:text-indigo-300">{identity.role}</p>
        <p className="mt-1 text-sm italic text-neutral-600 dark:text-neutral-300">{identity.tagline}</p>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">{identity.location}</p>
        {identity.bio.map((para, i) => (
          <p key={i} className="mt-3 text-sm leading-relaxed">
            {para}
          </p>
        ))}
        <h4 className="mt-5 text-xs font-semibold uppercase tracking-wide opacity-70">{copy.skillsHeading}</h4>
        <SkillsGroups
          groups={identity.skills}
          skillsHeading={copy.skillsHeading}
          groupLabelTemplate={copy.skillsGroupLabel}
        />
        {identity.languages.length > 0 && (
          <>
            <h4 className="mt-4 text-xs font-semibold uppercase tracking-wide opacity-70">{copy.languagesHeading}</h4>
            <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={copy.languagesHeading}>
              {identity.languages.map((lang) => (
                <li key={lang.name} className="rounded-full bg-white/50 px-2.5 py-1 text-xs font-medium ring-1 ring-black/10 dark:bg-white/10 dark:ring-white/20">
                  {`${lang.name} (${lang.proficiency})`}
                </li>
              ))}
            </ul>
          </>
        )}
        {identity.tools.length > 0 && (
          <>
            <h4 className="mt-4 text-xs font-semibold uppercase tracking-wide opacity-70">{copy.toolsHeading}</h4>
            <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={copy.toolsHeading}>
              {identity.tools.map((t) => (
                <li key={t} className="rounded-full bg-white/50 px-2.5 py-1 text-xs font-medium ring-1 ring-black/10 dark:bg-white/10 dark:ring-white/20">
                  {t}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
