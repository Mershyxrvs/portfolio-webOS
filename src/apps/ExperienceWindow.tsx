import { Clock, Trophy } from 'lucide-react';
import { content, type ExperienceContent, type SkillGroup } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';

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

/**
 * Merged Resume + Certifications document (v3 ticket 02): sticky header with
 * Download PDF, then a scrolling body — summary, experience timeline,
 * education cards, certifications grid, skills chips. Empty sections are
 * omitted gracefully (certifications show their empty-state copy).
 */
export function ExperienceWindow({ experience = content.experience, skills = content.identity.skills }: Props) {
  const { identity } = content;
  const copy = content.copy.experience;
  return (
    <div className="text-neutral-800 dark:text-neutral-100">
      <header className="sticky top-0 z-10 flex flex-wrap items-start justify-between gap-4 border-b border-black/10 bg-white/80 px-6 py-4 backdrop-blur dark:border-white/15 dark:bg-neutral-900/80 sm:px-8">
        <div>
          <h3 className="text-2xl font-bold leading-tight">{identity.name}</h3>
          <p className="text-base font-medium text-indigo-600 dark:text-indigo-300">{identity.role}</p>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">{identity.email}</p>
        </div>
        <a
          href={identity.resumePath}
          download
          className="rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-indigo-400"
        >
          {copy.downloadPdf}
        </a>
      </header>

      <div className="mx-auto max-w-prose p-6 sm:p-8">
        {experience.summary.trim() && (
          <section aria-label={copy.summaryHeading}>
            <h4 className="text-sm font-semibold uppercase tracking-wide opacity-70">{copy.summaryHeading}</h4>
            <p className="mt-2 text-sm leading-relaxed">{experience.summary}</p>
          </section>
        )}

        {experience.experience.length > 0 && (
          <section aria-label={copy.experienceHeading} className="mt-6">
            <h4 className="text-sm font-semibold uppercase tracking-wide opacity-70">{copy.experienceHeading}</h4>
            <div className="relative mt-3 flex flex-col gap-4 border-l-2 border-indigo-500/30 pl-6 dark:border-indigo-300/30">
              {experience.experience.map((job) => (
                <div key={job.id} className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[30px] top-1.5 h-2.5 w-2.5 rounded-full bg-indigo-500 ring-2 ring-white dark:ring-neutral-900"
                  />
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold">{job.role}</p>
                    <p className="font-mono-os text-xs opacity-70">{job.period}</p>
                  </div>
                  <p className="text-sm">{job.organization}</p>
                  {job.location && <p className="text-xs opacity-70">{job.location}</p>}
                  {job.highlights.length > 0 && (
                    <ul className="mt-1 list-disc pl-5 text-sm leading-relaxed">
                      {job.highlights.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {experience.education.length > 0 && (
          <section aria-label={copy.educationHeading} className="mt-6">
            <h4 className="text-sm font-semibold uppercase tracking-wide opacity-70">{copy.educationHeading}</h4>
            <div className="mt-3 flex flex-col gap-4">
              {experience.education.map((edu) => (
                <div
                  key={edu.id}
                  className="rounded-2xl bg-white/60 p-4 ring-1 ring-black/10 dark:bg-white/5 dark:ring-white/15"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold">{edu.institution}</p>
                    <p className="font-mono-os text-xs opacity-70">{edu.period}</p>
                  </div>
                  <p className="text-sm">{edu.qualification}</p>
                  {edu.details && <p className="mt-1 text-sm opacity-80">{edu.details}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        <section aria-label={copy.certificationsHeading} className="mt-6">
          <h4 className="text-sm font-semibold uppercase tracking-wide opacity-70">{copy.certificationsHeading}</h4>
          {experience.certifications.length === 0 ? (
            <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-300">{copy.certificationsEmptyState}</p>
          ) : (
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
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
                        inProgress ? ' ring-2 ring-dashed ring-amber-600/80 ring-offset-2 ring-offset-white/40 dark:ring-amber-300/80 dark:ring-offset-neutral-900' : ' ring-1 ring-white/60'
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
                  {!inProgress && cert.credentialUrl && (
                    <div className="mt-auto pt-2">
                      <a
                        href={cert.credentialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={fillTemplate(copy.verifyAriaLabel, { title: cert.title })}
                        className="inline-flex items-center rounded-full bg-white/60 px-3 py-1 text-xs font-semibold ring-1 ring-black/10 transition hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-blue-500 dark:bg-white/10 dark:ring-white/20 dark:hover:bg-white/20"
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

        {skills.some((g) => g.skills.length > 0) && (
          <section aria-label={copy.skillsHeading} className="mt-6">
            <h4 className="text-sm font-semibold uppercase tracking-wide opacity-70">{copy.skillsHeading}</h4>
            {skills
              .filter((g) => g.skills.length > 0)
              .map((group) => (
                <div key={group.heading} className="mt-3">
                  <h5 className="text-xs font-semibold opacity-80">{group.heading}</h5>
                  <ul className="mt-1.5 flex flex-wrap gap-1.5" aria-label={`${copy.skillsHeading}: ${group.heading}`}>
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
          </section>
        )}
      </div>
    </div>
  );
}
