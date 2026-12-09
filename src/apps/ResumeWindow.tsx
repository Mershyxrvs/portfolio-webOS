import { content } from '../content/content';

export function ResumeWindow() {
  const { identity, resume } = content;
  const copy = content.copy.resume;
  return (
    <div className="p-6 text-neutral-800 dark:text-neutral-100">
      <article className="mx-auto max-w-prose rounded-md bg-white/80 p-6 shadow-sm ring-1 ring-black/10 dark:bg-white/5 dark:ring-white/15 sm:p-8">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-black/10 pb-5 dark:border-white/15">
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

        <section aria-label={copy.summaryHeading} className="mt-6">
          <h4 className="text-sm font-semibold uppercase tracking-wide opacity-70">{copy.summaryHeading}</h4>
          <p className="mt-2 text-sm leading-relaxed">{resume.summary}</p>
        </section>

        {resume.experience.length > 0 && (
          <section aria-label={copy.experienceHeading} className="mt-6">
            <h4 className="text-sm font-semibold uppercase tracking-wide opacity-70">{copy.experienceHeading}</h4>
            <div className="mt-3 flex flex-col gap-4">
              {resume.experience.map((job) => (
                <div key={job.id}>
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

        {resume.education.length > 0 && (
          <section aria-label={copy.educationHeading} className="mt-6">
            <h4 className="text-sm font-semibold uppercase tracking-wide opacity-70">{copy.educationHeading}</h4>
            <div className="mt-3 flex flex-col gap-4">
              {resume.education.map((edu) => (
                <div key={edu.id}>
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

        <section aria-label={copy.skillsHeading} className="mt-6">
          <h4 className="text-sm font-semibold uppercase tracking-wide opacity-70">{copy.skillsHeading}</h4>
          <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={copy.skillsHeading}>
            {identity.skills.map((s) => (
              <li
                key={s}
                className="rounded-full bg-indigo-500/15 px-2.5 py-1 text-xs font-medium ring-1 ring-indigo-500/25"
              >
                {s}
              </li>
            ))}
          </ul>
        </section>
      </article>
    </div>
  );
}
