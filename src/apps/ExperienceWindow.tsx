import {
  Briefcase,
  Clock,
  Download,
  GraduationCap,
  Sparkles,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import { content, safeHref, type ExperienceContent, type SkillGroup } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';
import { SkillsGroups } from '../components/SkillsGroups';

/** Content stores ISO YYYY-MM-DD; display as e.g. "March 2024". Non-ISO values pass through. */
export function formatCertificationDate(date: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return date;
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}

interface Props {
  experience?: ExperienceContent;
  /** Defaults to grouped `identity.skills` (single source); overridable for empty-state rendering. */
  skills?: SkillGroup[];
}

function SectionHeading({ icon: Icon, children }: { icon: LucideIcon; children: string }) {
  return (
    <h4 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide opacity-80">
      <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
      {children}
    </h4>
  );
}

/**
 * Merged Resume + Certifications document (v3 ticket 02, repolished v5-09):
 * sticky header with the document title and Download Résumé, then one
 * scrolling document — summary, Work Experience timeline, Education,
 * Certifications and Skills. Every entry and date comes from content;
 * empty sections are omitted gracefully (certifications show their
 * empty-state copy). Certifications are honest: an in-progress one shows a
 * progress pill and never a verify link, an earned one shows its date and a
 * verify action only when a credential URL exists.
 */
export function ExperienceWindow({ experience = content.experience, skills = content.identity.skills }: Props) {
  const { identity } = content;
  const copy = content.copy.experience;

  return (
    <div className="min-w-0 text-neutral-800 dark:text-neutral-100">
      <header className="sticky top-0 z-10 border-b border-black/10 bg-white/80 px-5 py-4 backdrop-blur dark:border-white/15 dark:bg-neutral-900/80 sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
          <div className="flex min-w-0 items-start gap-3">
            <span
              aria-hidden="true"
              className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-[28%] bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-600 shadow-[0_6px_16px_rgba(146,64,14,0.35),inset_0_1px_0_rgba(255,255,255,0.65)] ring-1 ring-white/60 sm:flex"
            >
              <Trophy className="h-6 w-6 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]" />
            </span>
            <div className="min-w-0">
              <h3 className="text-xl font-bold leading-tight sm:text-2xl">{copy.title}</h3>
              <p className="mt-1 max-w-prose text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                {copy.subtitle}
              </p>
              <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-neutral-600 dark:text-neutral-300">
                <span className="font-semibold text-neutral-800 dark:text-neutral-100">{identity.name}</span>
                <span aria-hidden="true">·</span>
                <span>{identity.role}</span>
                <span aria-hidden="true">·</span>
                <span>{identity.location}</span>
              </p>
            </div>
          </div>
          <a
            href={safeHref(identity.resumePath)}
            download
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 max-md:min-h-11"
          >
            <Download aria-hidden="true" className="h-4 w-4" />
            {copy.downloadPdf}
          </a>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl min-w-0 gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          {experience.summary.trim() && (
            <section aria-label={copy.summaryHeading} className="min-w-0">
              <SectionHeading icon={Sparkles}>{copy.summaryHeading}</SectionHeading>
              <p className="mt-2 text-sm leading-relaxed text-neutral-700 [overflow-wrap:anywhere] dark:text-neutral-200">
                {experience.summary}
              </p>
            </section>
          )}

          {experience.experience.length > 0 && (
            <section aria-label={copy.experienceHeading} className="min-w-0">
              <SectionHeading icon={Briefcase}>{copy.experienceHeading}</SectionHeading>
              <div className="relative mt-3 flex flex-col gap-5 border-l-2 border-indigo-500/30 pl-6 dark:border-indigo-300/30">
                {experience.experience.map((job) => (
                  <div key={job.id} className="relative min-w-0">
                    <span
                      aria-hidden="true"
                      className="absolute -left-[30px] top-1.5 h-2.5 w-2.5 rounded-full bg-indigo-500 ring-2 ring-white dark:ring-neutral-900"
                    />
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <p className="text-sm font-semibold [overflow-wrap:anywhere]">{job.role}</p>
                      <p className="font-mono-os text-xs opacity-70">{job.period}</p>
                    </div>
                    <p className="text-sm [overflow-wrap:anywhere]">{job.organization}</p>
                    {job.location && <p className="text-xs opacity-70">{job.location}</p>}
                    {job.highlights.length > 0 && (
                      <ul className="mt-1.5 flex list-disc flex-col gap-1 pl-5 text-sm leading-relaxed">
                        {job.highlights.map((h) => (
                          <li key={h} className="[overflow-wrap:anywhere]">
                            {h}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {experience.education.length > 0 && (
            <section aria-label={copy.educationHeading} className="min-w-0">
              <SectionHeading icon={GraduationCap}>{copy.educationHeading}</SectionHeading>
              <div className="mt-3 flex flex-col gap-4">
                {experience.education.map((edu) => (
                  <div
                    key={edu.id}
                    className="min-w-0 rounded-2xl bg-white/60 p-4 ring-1 ring-black/10 dark:bg-white/5 dark:ring-white/15"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <p className="text-sm font-semibold [overflow-wrap:anywhere]">{edu.qualification}</p>
                      <p className="font-mono-os text-xs opacity-70">{edu.period}</p>
                    </div>
                    <p className="text-sm [overflow-wrap:anywhere]">{edu.institution}</p>
                    {edu.details && (
                      <p className="mt-1 text-sm leading-relaxed opacity-80 [overflow-wrap:anywhere]">{edu.details}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <section aria-label={copy.certificationsHeading} className="min-w-0">
            <SectionHeading icon={Trophy}>{copy.certificationsHeading}</SectionHeading>
            {experience.certifications.length === 0 ? (
              <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-300">{copy.certificationsEmptyState}</p>
            ) : (
              <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                {experience.certifications.map((cert) => {
                  const inProgress = cert.inProgress === true;
                  return (
                    <article
                      key={cert.id}
                      className={`flex min-w-0 flex-col gap-2 rounded-2xl bg-white/40 p-4 ring-1 ring-white/60 dark:bg-white/5 dark:ring-white/15${
                        inProgress ? ' border-2 border-dashed border-amber-500/70 dark:border-amber-300/60' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        {/* Gold trophy chip leading every cert card (v4-03); the
                            dashed ring marks an in-progress certification. */}
                        <span
                          aria-hidden="true"
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[28%] bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-600 shadow-[0_6px_16px_rgba(146,64,14,0.35),inset_0_1px_0_rgba(255,255,255,0.65)]${
                            inProgress
                              ? ' ring-2 ring-dashed ring-amber-600/80 ring-offset-2 ring-offset-white/40 dark:ring-amber-300/80 dark:ring-offset-neutral-900'
                              : ' ring-1 ring-white/60'
                          }`}
                        >
                          <Trophy className="h-5 w-5 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]" />
                        </span>
                        <p className="text-xs font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                          {cert.issuer}
                        </p>
                      </div>
                      <h5 className="text-base font-semibold leading-snug text-neutral-800 [overflow-wrap:anywhere] dark:text-neutral-100">
                        {cert.title}
                      </h5>
                      {inProgress ? (
                        <p>
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-dashed ring-amber-600/60 dark:text-amber-200 dark:ring-amber-300/50">
                            <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                            {copy.inProgressLabel}
                          </span>
                        </p>
                      ) : (
                        <p className="text-sm text-neutral-600 dark:text-neutral-300">
                          {copy.earnedLabel}
                          {cert.date && (
                            <>
                              {' '}
                              <time dateTime={cert.date}>{formatCertificationDate(cert.date)}</time>
                            </>
                          )}
                        </p>
                      )}
                      {/* Honest verify action: only for an earned cert that
                          actually has a credential URL. In-progress never links. */}
                      {!inProgress && safeHref(cert.credentialUrl) && (
                        <div className="mt-auto pt-2">
                          <a
                            href={safeHref(cert.credentialUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={fillTemplate(copy.verifyAriaLabel, { title: cert.title })}
                            className="inline-flex items-center rounded-full bg-white/60 px-3 py-1 text-xs font-semibold ring-1 ring-black/10 transition hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-blue-500 max-md:min-h-11 dark:bg-white/10 dark:ring-white/20 dark:hover:bg-white/20"
                          >
                            {copy.verifyLink}
                          </a>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {skills.some((g) => g.skills.length > 0) && (
          <section aria-label={copy.skillsHeading} className="min-w-0 lg:col-span-2">
            <SectionHeading icon={Sparkles}>{copy.skillsHeading}</SectionHeading>
            <SkillsGroups
              groups={skills}
              skillsHeading={copy.skillsHeading}
              groupLabelTemplate={copy.skillsGroupLabel}
            />
          </section>
        )}
      </div>
    </div>
  );
}
