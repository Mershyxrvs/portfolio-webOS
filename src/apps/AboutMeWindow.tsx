import { Briefcase, Code2, Download, MapPin } from 'lucide-react';
import { content, getCurrentlyLearning, getShowcaseLeadProject, safeHref } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';
import { SocialLinkPill } from '../components/SocialLinkPill';
import { SkillsGroups } from '../components/SkillsGroups';

/**
 * About Me identity card (v5 parity): the supplied 3D avatar, greeting, bio,
 * real skill chips, open-to-work + location, the Currently block, and a
 * truthful footer. Every value comes from the content module; nothing here is
 * mockup-only copy.
 */
export function AboutMeWindow() {
  const { identity } = content;
  const copy = content.copy.aboutMe;
  const currentlyLearning = getCurrentlyLearning(content);
  const leadProject = getShowcaseLeadProject(content);
  const avatarAlt = fillTemplate(copy.avatarAlt, { name: identity.name });
  const greeting = fillTemplate(copy.greeting, { name: identity.name });

  return (
    <article className="flex min-h-full flex-col text-neutral-800 dark:text-neutral-100">
      <div className="flex flex-1 flex-col gap-5 p-4 sm:p-6 md:flex-row md:items-start md:gap-6">
        <div className="flex shrink-0 flex-col items-center gap-3 md:w-40 lg:w-48">
          <img
            src={identity.avatar3dPath}
            alt={avatarAlt}
            className="h-32 w-32 rounded-3xl object-cover shadow-lg ring-1 ring-white/60 sm:h-40 sm:w-40 md:h-40 md:w-40 lg:h-48 lg:w-48 dark:ring-white/25"
          />
          <div className="flex max-w-full flex-wrap justify-center gap-2">
            {identity.socials.map((s) => (
              <SocialLinkPill
                key={s.id}
                link={s}
                className="inline-flex items-center px-3 py-1 text-xs max-md:min-h-11"
              />
            ))}
          </div>
          <a
            href={safeHref(identity.resumePath)}
            download
            className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 max-md:min-h-11"
          >
            <Download aria-hidden="true" className="h-3.5 w-3.5" />
            {content.copy.resume.downloadPdf}
          </a>
        </div>

        <div className="min-w-0 flex-1 break-words">
          <h3 className="text-2xl font-bold leading-tight sm:text-3xl">{greeting}</h3>
          <p className="text-base font-medium text-indigo-600 dark:text-indigo-300">{identity.role}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-neutral-600 dark:text-neutral-300">
            <span className="inline-flex items-center gap-1">
              <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
              {identity.location}
            </span>
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-600/30 dark:text-emerald-200 dark:ring-emerald-300/40">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {fillTemplate(copy.availabilityPattern, { location: identity.location })}
            </span>
          </div>
          <p className="mt-1 text-sm italic text-neutral-600 dark:text-neutral-300">{identity.tagline}</p>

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
                  <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2">
                    <dt className="shrink-0 font-medium opacity-70">{copy.currentlyLearningLabel}</dt>
                    <dd className="min-w-0">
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
                  <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2">
                    <dt className="shrink-0 font-medium opacity-70">{copy.latestProjectLabel}</dt>
                    <dd className="min-w-0">{leadProject.title}</dd>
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

      <footer className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-black/10 px-4 py-3 text-xs font-medium text-neutral-700 dark:border-white/15 dark:text-neutral-200 sm:px-6">
        <span className="inline-flex items-center gap-1.5">
          <Briefcase aria-hidden="true" className="h-3.5 w-3.5" />
          {fillTemplate(copy.footerExperience, { experience: identity.handsOnExperience })}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Code2 aria-hidden="true" className="h-3.5 w-3.5" />
          {fillTemplate(copy.footerFocus, { focus: identity.focusArea })}
        </span>
      </footer>
    </article>
  );
}
