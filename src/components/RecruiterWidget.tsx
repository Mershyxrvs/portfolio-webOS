import type { CSSProperties } from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { content } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';

interface Props {
  onViewProjects: () => void;
  /** Placement classes: fixed top-left on desktop, in-flow on mobile. */
  className?: string;
  /** Placement style (left/top) shared with the home window layout. */
  style?: CSSProperties;
  /**
   * `card` (default) is the design page's minimal quick view. `bar` is the
   * same five facts in one compact row, used on short viewports so the
   * widget never covers About's title bar.
   */
  layout?: 'card' | 'bar';
}

/**
 * Recruiter quick view (v5 parity 10): the minimal identity card. It carries
 * only the supplied 3D avatar, name, full (never truncated) role, Bangkok +
 * open-to-work, and View Projects. Résumé and Contact stay reachable from
 * About, Experience and the Contact app, so nothing is lost by keeping the
 * widget minimal. Every value comes from the content module.
 */
export function RecruiterWidget({ onViewProjects, className = '', style, layout = 'card' }: Props) {
  const { identity } = content;
  const copy = content.copy.recruiterWidget;
  const bar = layout === 'bar';

  const availability = (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 font-medium text-emerald-800 ring-1 ring-emerald-600/30 dark:text-emerald-200 dark:ring-emerald-300/40">
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
      {copy.openToWork}
    </span>
  );

  const location = (
    <span className="inline-flex items-center gap-1">
      <MapPin aria-hidden="true" className="h-3 w-3 shrink-0" />
      {identity.location}
    </span>
  );

  const viewProjects = (
    <button
      type="button"
      onClick={onViewProjects}
      className={`inline-flex items-center justify-center gap-1 rounded-full bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 max-md:min-h-11 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 ${bar ? 'ml-auto shrink-0' : 'w-full'}`}
    >
      {copy.viewProjects}
      <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
    </button>
  );

  const avatar = (
    <img
      src={identity.avatar3dPath}
      alt={fillTemplate(copy.avatarAlt, { name: identity.name })}
      className={`shrink-0 object-cover ring-1 ring-white/70 dark:ring-white/25 ${
        bar ? 'h-9 w-9 rounded-xl' : 'h-14 w-14 rounded-2xl'
      }`}
    />
  );

  if (bar) {
    return (
      <aside
        data-testid="recruiter-widget"
        data-layout="bar"
        aria-label={copy.label}
        style={style}
        className={`glass flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-[var(--os-radius-lg)] px-3 py-2 text-neutral-900 shadow-[var(--os-shadow-2)] dark:text-neutral-100 ${className}`}
      >
        {avatar}
        <div className="min-w-0">
          <p className="break-words text-sm font-semibold leading-tight">{identity.name}</p>
          <p className="break-words text-xs font-medium text-indigo-700 dark:text-indigo-200">{identity.role}</p>
        </div>
        <span className="flex flex-wrap items-center gap-2 text-xs text-neutral-700 dark:text-neutral-200">
          {location}
          {availability}
        </span>
        {viewProjects}
      </aside>
    );
  }

  return (
    <aside
      data-testid="recruiter-widget"
      data-layout="card"
      aria-label={copy.label}
      style={style}
      className={`glass flex flex-col gap-3 rounded-[var(--os-radius-lg)] p-4 text-neutral-900 shadow-[var(--os-shadow-2)] dark:text-neutral-100 ${className}`}
    >
      <div className="flex items-center gap-3">
        {avatar}
        <div className="min-w-0">
          <p className="break-words text-lg font-semibold leading-tight">{identity.name}</p>
          <p className="break-words text-sm font-medium text-indigo-700 dark:text-indigo-200">{identity.role}</p>
        </div>
      </div>

      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-700 dark:text-neutral-200">
        {location}
        {availability}
      </p>

      {viewProjects}
    </aside>
  );
}
