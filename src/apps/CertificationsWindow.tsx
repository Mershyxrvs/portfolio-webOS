import { content, type Certification } from '../content/content';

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

export function CertificationsWindow({
  certifications = content.certifications,
}: {
  certifications?: Certification[];
}) {
  const copy = content.copy.certifications;
  if (certifications.length === 0) {
    return (
      <p className="p-8 text-center text-sm text-neutral-600 dark:text-neutral-300">
        {copy.emptyState}
      </p>
    );
  }

  return (
    <div className="grid gap-4 p-5 sm:grid-cols-2">
      {certifications.map((cert) => (
        <article
          key={cert.id}
          className="flex min-w-0 flex-col gap-2 rounded-2xl bg-white/40 p-4 ring-1 ring-white/60 dark:bg-white/5 dark:ring-white/15"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">
            {cert.issuer}
          </p>
          <h3 className="text-base font-semibold leading-snug text-neutral-800 [overflow-wrap:anywhere] dark:text-neutral-100">
            {cert.title}
          </h3>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            {copy.earnedLabel}{' '}
            <time dateTime={cert.date}>{formatCertificationDate(cert.date)}</time>
          </p>
          {cert.credentialUrl && (
            <div className="mt-auto pt-2">
              <a
                href={cert.credentialUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={copy.verifyAriaLabel.replace('{title}', cert.title)}
                className="inline-flex items-center rounded-full bg-white/60 px-3 py-1 text-xs font-semibold ring-1 ring-black/10 transition hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-blue-500 dark:bg-white/10 dark:ring-white/20 dark:hover:bg-white/20"
              >
                {copy.verifyLink}
              </a>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
