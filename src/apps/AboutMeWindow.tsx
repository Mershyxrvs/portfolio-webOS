import type { ReactNode } from 'react';
import {
  Award,
  Briefcase,
  Code2,
  Download,
  GraduationCap,
  MapPin,
  Sparkles,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import {
  content,
  getCurrentlyLearning,
  getShowcaseLeadProject,
  safeHref,
} from '../content/content';
import { fillTemplate } from '../os/copyTemplate';
import { SocialLinkPill } from '../components/SocialLinkPill';
import { SkillsGroups } from '../components/SkillsGroups';

/** One bento tile: a titled region with a readable surface and consistent spacing. */
function BentoCard({
  title,
  icon: Icon,
  className = '',
  children,
}: {
  title: string;
  icon?: LucideIcon;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className={`flex min-w-0 flex-col gap-3 rounded-2xl bg-white/70 p-4 shadow-sm ring-1 ring-black/10 backdrop-blur-md dark:bg-neutral-900/60 dark:ring-white/15 sm:p-5 ${className}`}
    >
      <h4 className="flex items-center gap-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
        {Icon && <Icon aria-hidden="true" className="h-4 w-4 text-indigo-600 dark:text-indigo-300" />}
        {title}
      </h4>
      {children}
    </section>
  );
}

function ChipList({ items, label }: { items: string[]; label?: string }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label={label}>
      {items.map((item) => (
        <li
          key={item}
          className="rounded-full bg-white/60 px-2.5 py-1 text-xs font-medium text-neutral-700 ring-1 ring-black/10 dark:bg-white/10 dark:text-neutral-200 dark:ring-white/20"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

/**
 * About Me identity card (v5 polish): a bento grid whose every value comes
 * from the same content sources as the Experience/resume document, so the
 * two pages can never disagree. Nothing here is mockup-only copy.
 */
export function AboutMeWindow() {
  const { identity, resume, experience } = content;
  const copy = content.copy.aboutMe;
  const resumeCopy = content.copy.resume;
  const experienceCopy = content.copy.experience;
  const currentlyLearning = getCurrentlyLearning(content);
  const leadProject = getShowcaseLeadProject(content);
  const avatarAlt = fillTemplate(copy.avatarAlt, { name: identity.name });
  const greeting = fillTemplate(copy.greeting, { name: identity.name });

  return (
    <article className="flex min-h-full flex-col text-neutral-800 dark:text-neutral-100">
      <div className="grid flex-1 grid-cols-1 gap-3 p-4 sm:gap-4 sm:p-6 lg:grid-cols-12">
        {/* Hero: identity, availability, actions. */}
        <section
          aria-label={greeting}
          className="flex min-w-0 flex-col gap-4 rounded-2xl bg-gradient-to-br from-indigo-100/80 via-white/65 to-sky-100/70 p-4 shadow-sm ring-1 ring-black/10 backdrop-blur-md dark:from-indigo-500/15 dark:via-neutral-900/60 dark:to-sky-500/10 dark:ring-white/15 sm:p-5 lg:col-span-7 md:flex-row md:items-start"
        >
          <img
            src={identity.avatar3dPath}
            alt={avatarAlt}
            className="h-28 w-28 shrink-0 rounded-3xl object-cover shadow-lg ring-1 ring-white/60 dark:ring-white/25 sm:h-32 sm:w-32"
          />
          <div className="min-w-0 flex-1">
            <h3 className="text-2xl font-bold leading-tight sm:text-3xl">{greeting}</h3>
            <p className="mt-1 text-base font-medium text-indigo-700 dark:text-indigo-300">{identity.role}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-neutral-700 dark:text-neutral-300">
              <span className="inline-flex items-center gap-1">
                <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
                {identity.location}
              </span>
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-600/30 dark:text-emerald-200 dark:ring-emerald-300/40">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {fillTemplate(copy.availabilityPattern, { location: identity.location })}
              </span>
            </div>
            <p className="mt-2 text-sm italic text-neutral-700 dark:text-neutral-300">{identity.tagline}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {identity.socials.map((social) => (
                <SocialLinkPill
                  key={social.id}
                  link={social}
                  className="inline-flex items-center px-3 py-1 text-xs max-md:min-h-11"
                />
              ))}
              <a
                href={safeHref(identity.resumePath)}
                download
                className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 max-md:min-h-11"
              >
                <Download aria-hidden="true" className="h-3.5 w-3.5" />
                {resumeCopy.downloadPdf}
              </a>
            </div>
          </div>
        </section>

        {/* Summary: the same text as the resume document. */}
        <BentoCard title={resumeCopy.summaryHeading} icon={Sparkles} className="lg:col-span-5">
          <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">{resume.summary}</p>
        </BentoCard>

        {/* Work experience snapshot, same entries and values as the resume. */}
        <BentoCard title={resumeCopy.experienceHeading} icon={Briefcase} className="lg:col-span-6">
          <ul className="flex flex-col gap-4">
            {resume.experience.map((entry) => (
              <li key={entry.id} className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <p className="font-semibold text-neutral-900 dark:text-neutral-100">{entry.role}</p>
                  <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-600/20 dark:text-indigo-200 dark:ring-indigo-300/30">
                    {entry.period}
                  </span>
                </div>
                <p className="text-sm text-neutral-700 dark:text-neutral-300">
                  {entry.organization}
                  {entry.location ? ` · ${entry.location}` : ''}
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-sm leading-relaxed text-neutral-700 marker:text-indigo-500 dark:text-neutral-300">
                  {entry.highlights.map((highlight) => (
                    <li key={highlight}>{highlight}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </BentoCard>

        {/* Education. */}
        <BentoCard title={resumeCopy.educationHeading} icon={GraduationCap} className="lg:col-span-3">
          <ul className="flex flex-col gap-3">
            {resume.education.map((entry) => (
              <li key={entry.id} className="min-w-0">
                <p className="font-semibold text-neutral-900 dark:text-neutral-100">{entry.institution}</p>
                <p className="text-sm text-neutral-700 dark:text-neutral-300">{entry.qualification}</p>
                <p className="mt-1 text-xs font-medium text-neutral-600 dark:text-neutral-400">{entry.period}</p>
                {entry.details && (
                  <p className="mt-1 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">{entry.details}</p>
                )}
              </li>
            ))}
          </ul>
        </BentoCard>

        {/* Certifications: same honest in-progress/earned treatment as Experience. */}
        <BentoCard title={experienceCopy.certificationsHeading} icon={Trophy} className="lg:col-span-3">
          {experience.certifications.length === 0 ? (
            <p className="text-sm text-neutral-700 dark:text-neutral-300">{experienceCopy.certificationsEmptyState}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {experience.certifications.map((cert) => {
                const inProgress = cert.inProgress === true;
                const verifyHref = inProgress ? undefined : safeHref(cert.credentialUrl);
                return (
                  <li
                    key={cert.id}
                    className={`min-w-0 rounded-xl bg-white/55 p-3 ring-1 ring-black/10 dark:bg-white/5 dark:ring-white/15 ${
                      inProgress ? 'border-2 border-dashed border-amber-500/70 dark:border-amber-300/60' : ''
                    }`}
                  >
                    <p className="text-sm font-semibold leading-snug text-neutral-900 dark:text-neutral-100">{cert.title}</p>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400">{cert.issuer}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {inProgress ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-dashed ring-amber-600/60 dark:text-amber-200 dark:ring-amber-300/50">
                          <Award aria-hidden="true" className="h-3 w-3" />
                          {experienceCopy.inProgressLabel}
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                          {experienceCopy.earnedLabel}
                          {cert.date ? ` · ${cert.date}` : ''}
                        </span>
                      )}
                      {verifyHref && (
                        <a
                          href={verifyHref}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="text-[11px] font-semibold text-indigo-700 underline-offset-2 hover:underline dark:text-indigo-300"
                        >
                          {experienceCopy.verifyLink}
                        </a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </BentoCard>

        {/* Skills: the same grouped source the resume uses. */}
        <BentoCard title={copy.skillsHeading} icon={Code2} className="lg:col-span-8">
          <SkillsGroups
            groups={identity.skills}
            skillsHeading={copy.skillsHeading}
            groupLabelTemplate={copy.skillsGroupLabel}
          />
        </BentoCard>

        {/* Languages. */}
        <BentoCard title={copy.languagesHeading} icon={MapPin} className="lg:col-span-4">
          {identity.languages.length === 0 ? (
            <p className="text-sm text-neutral-700 dark:text-neutral-300">—</p>
          ) : (
            <ChipList
              label={copy.languagesHeading}
              items={identity.languages.map((lang) => `${lang.name} (${lang.proficiency})`)}
            />
          )}
        </BentoCard>

        {/* Currently: learning + latest project, full width. */}
        <BentoCard title={copy.currentlyHeading} icon={Sparkles} className="lg:col-span-12">
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            {currentlyLearning && (
              <div className="min-w-0">
                <dt className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                  {copy.currentlyLearningLabel}
                </dt>
                <dd className="mt-1 flex flex-wrap items-center gap-2 font-medium">
                  {currentlyLearning.title}
                  {currentlyLearning.inProgress && (
                    <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-dashed ring-amber-600/60 dark:text-amber-200 dark:ring-amber-300/50">
                      {copy.inProgressLabel}
                    </span>
                  )}
                </dd>
              </div>
            )}
            {leadProject && (
              <div className="min-w-0">
                <dt className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                  {copy.latestProjectLabel}
                </dt>
                <dd className="mt-1 font-medium">{leadProject.title}</dd>
              </div>
            )}
          </dl>
        </BentoCard>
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
