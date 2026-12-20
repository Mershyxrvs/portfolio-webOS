import { Clock, Trophy } from 'lucide-react';
import { content, safeHref, type Certification } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';

/**
 * Content stores ISO YYYY-MM-DD (or a bare year when only the year is known);
 * display as e.g. "March 2024". Non-ISO values pass through unchanged.
 */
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

/**
 * The amber "In progress" pill, shared so About and Experience can never
 * show a different treatment for the same certification state.
 */
export function CertificationBadge({ label = content.copy.experience.inProgressLabel }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-dashed ring-amber-600/60 dark:text-amber-200 dark:ring-amber-300/50">
      <Clock aria-hidden="true" className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}

/**
 * One certification card, shared by the About identity card and the
 * Experience document. Honest by construction: an in-progress cert shows the
 * progress pill and never a verify link; an earned one shows its date and a
 * verify action only when a credential URL actually exists.
 */
export function CertificationCard({
  cert,
  className = '',
}: {
  cert: Certification;
  className?: string;
}) {
  const copy = content.copy.experience;
  const inProgress = cert.inProgress === true;
  const verifyHref = inProgress ? undefined : safeHref(cert.credentialUrl);

  return (
    <article
      className={`flex min-w-0 flex-col gap-2 rounded-2xl bg-white/55 p-4 ring-1 ring-black/10 dark:bg-white/5 dark:ring-white/15${
        inProgress ? ' border-2 border-dashed border-amber-500/70 dark:border-amber-300/60' : ''
      } ${className}`}
    >
      <div className="flex items-center gap-2.5">
        {/* Gold trophy chip leading every cert card; the dashed ring marks an
            in-progress certification. */}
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
        <p className="min-w-0 text-xs font-semibold uppercase tracking-wide text-amber-800 [overflow-wrap:anywhere] dark:text-amber-300">
          {cert.issuer}
        </p>
      </div>
      <h5 className="text-base font-semibold leading-snug text-neutral-800 [overflow-wrap:anywhere] dark:text-neutral-100">
        {cert.title}
      </h5>
      {inProgress ? (
        <p>
          <CertificationBadge />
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
      {verifyHref && (
        <div className="mt-auto pt-2">
          <a
            href={verifyHref}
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
}
