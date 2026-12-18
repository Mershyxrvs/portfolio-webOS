import { ArrowRight, Download, Mail, MapPin } from 'lucide-react';
import {
  content,
  getCurrentlyLearning,
  getLatestProject,
  safeHref,
} from '../content/content';
import { fillTemplate } from '../os/copyTemplate';

interface Props {
  onViewProjects: () => void;
  onContact: () => void;
  /** Placement classes: fixed beside About on desktop, in-flow on mobile. */
  className?: string;
}

/**
 * Recruiter quick-view card (v5-05). It never replaces the About Me app: on
 * desktop it floats beside the default-open window, on mobile it stacks above
 * the About sheet / home grid. Every line is sourced from the content module,
 * and the three actions are real (open Projects, download the résumé, open
 * Contact) rather than decorative links.
 */
export function RecruiterWidget({ onViewProjects, onContact, className = '' }: Props) {
  const { identity } = content;
  const copy = content.copy.recruiterWidget;
  const currentlyLearning = getCurrentlyLearning(content);
  const latestProject = getLatestProject(content);
  const resumeHref = safeHref(identity.resumePath);

  return (
    <aside
      data-testid="recruiter-widget"
      aria-label={copy.label}
      className={`glass rounded-[var(--os-radius-lg)] p-4 text-neutral-900 shadow-[var(--os-shadow-2)] dark:text-neutral-100 ${className}`}
    >
      <div className="flex items-center gap-3">
        <img
          src={identity.avatarPath}
          alt={fillTemplate(copy.avatarAlt, { name: identity.name })}
          className="h-14 w-14 shrink-0 rounded-2xl object-cover ring-1 ring-white/70 dark:ring-white/25"
        />
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold leading-tight">{identity.name}</p>
          <p className="truncate text-sm font-medium text-indigo-700 dark:text-indigo-200">{identity.role}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-neutral-700 dark:text-neutral-200">
            <span className="inline-flex items-center gap-1">
              <MapPin aria-hidden="true" className="h-3 w-3" />
              {identity.location}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 font-medium text-emerald-800 ring-1 ring-emerald-600/30 dark:text-emerald-200 dark:ring-emerald-300/40">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {copy.openToWork}
            </span>
          </p>
        </div>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-neutral-700 dark:text-neutral-200">{identity.tagline}</p>

      <div role="group" aria-label={copy.actionsLabel} className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onViewProjects}
          className="inline-flex items-center gap-1 rounded-full bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 max-md:min-h-11 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          {copy.viewProjects}
          <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
        {resumeHref ? (
          <a
            href={resumeHref}
            download
            className="inline-flex items-center gap-1 rounded-full bg-white/60 px-3 py-1.5 text-xs font-semibold ring-1 ring-black/10 transition hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 max-md:min-h-11 dark:bg-white/10 dark:ring-white/20 dark:hover:bg-white/20"
          >
            <Download aria-hidden="true" className="h-3.5 w-3.5" />
            {copy.downloadResume}
          </a>
        ) : (
          <span aria-disabled="true" className="rounded-full bg-white/40 px-3 py-1.5 text-xs font-semibold opacity-60 ring-1 ring-black/10 dark:bg-white/5 dark:ring-white/15">
            {copy.downloadResume}
          </span>
        )}
        <button
          type="button"
          onClick={onContact}
          className="inline-flex items-center gap-1 rounded-full bg-white/60 px-3 py-1.5 text-xs font-semibold ring-1 ring-black/10 transition hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 max-md:min-h-11 dark:bg-white/10 dark:ring-white/20 dark:hover:bg-white/20"
        >
          <Mail aria-hidden="true" className="h-3.5 w-3.5" />
          {copy.contact}
        </button>
      </div>

      {(currentlyLearning || latestProject) && (
        <dl aria-label={copy.nowLabel} className="mt-3 flex flex-col gap-1.5 border-t border-black/10 pt-2.5 text-xs dark:border-white/15">
          {currentlyLearning && (
            <div className="flex min-w-0 items-baseline gap-1.5">
              <dt className="shrink-0 font-semibold uppercase tracking-wide opacity-60">{copy.currentlyLearningHeading}</dt>
              <dd className="min-w-0 truncate">{currentlyLearning.title}</dd>
            </div>
          )}
          {latestProject && (
            <div className="flex min-w-0 items-baseline gap-1.5">
              <dt className="shrink-0 font-semibold uppercase tracking-wide opacity-60">{copy.latestProjectHeading}</dt>
              <dd className="min-w-0 truncate">{latestProject.title}</dd>
            </div>
          )}
        </dl>
      )}
    </aside>
  );
}
