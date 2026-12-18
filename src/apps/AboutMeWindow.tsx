import { content, getCurrentlyLearning, getShowcaseLeadProject } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';
import { SocialLinkPill } from '../components/SocialLinkPill';
import { SkillsGroups } from '../components/SkillsGroups';

export function AboutMeWindow() {
  const { identity } = content;
  const copy = content.copy.aboutMe;
  const currentlyLearning = getCurrentlyLearning(content);
  const leadProject = getShowcaseLeadProject(content);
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
        <p className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-600/30 dark:text-emerald-200 dark:ring-emerald-300/40">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          {fillTemplate(copy.availabilityPattern, { location: identity.location })}
        </p>
        {identity.bio.map((para, i) => (
          <p key={i} className="mt-3 text-sm leading-relaxed">
            {para}
          </p>
        ))}
        {(currentlyLearning || leadProject) && (
          <section aria-label={copy.currentlyHeading} className="mt-4">
            <h4 className="text-xs font-semibold uppercase tracking-wide opacity-70">{copy.currentlyHeading}</h4>
            <dl className="mt-2 flex flex-col gap-1.5 text-sm">
              {currentlyLearning && (
                <div className="flex min-w-0 items-baseline gap-2">
                  <dt className="shrink-0 font-medium opacity-70">{copy.currentlyLearningLabel}</dt>
                  <dd className="min-w-0 truncate">
                    {currentlyLearning.title}
                    {currentlyLearning.inProgress && (
                      <span className="ml-2 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-dashed ring-amber-600/60 dark:text-amber-200 dark:ring-amber-300/50">
                        {copy.inProgressLabel}
                      </span>
                    )}
                  </dd>
                </div>
              )}
              {leadProject && (
                <div className="flex min-w-0 items-baseline gap-2">
                  <dt className="shrink-0 font-medium opacity-70">{copy.latestProjectLabel}</dt>
                  <dd className="min-w-0 truncate">{leadProject.title}</dd>
                </div>
              )}
            </dl>
          </section>
        )}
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
