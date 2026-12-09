import { content } from '../content/content';

export function AboutMeWindow() {
  const { identity } = content;
  return (
    <div className="flex flex-col gap-5 p-6 text-neutral-800 dark:text-neutral-100 sm:flex-row">
      <div className="flex shrink-0 flex-col items-center gap-3">
        <img
          src={identity.avatarPath}
          alt={`${identity.name} avatar`}
          className="h-24 w-24 rounded-3xl object-cover shadow-lg ring-1 ring-white/60"
        />
        <span aria-hidden="true" className="font-mono-os text-lg font-bold">
          {identity.avatarInitials}
        </span>
        <div className="flex flex-wrap justify-center gap-2">
          {identity.socials.map((s) => (
            <a
              key={s.id}
              href={s.url}
              target={s.url.startsWith('http') ? '_blank' : undefined}
              rel={s.url.startsWith('http') ? 'noreferrer' : undefined}
              className="rounded-full bg-white/50 px-3 py-1 text-xs font-medium ring-1 ring-black/10 hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-blue-500 dark:bg-white/10 dark:ring-white/20 dark:hover:bg-white/20"
            >
              {s.label}
            </a>
          ))}
        </div>
      </div>
      <div className="min-w-0">
        <h3 className="text-2xl font-bold leading-tight">{identity.name}</h3>
        <p className="text-base font-medium text-indigo-600 dark:text-indigo-300">{identity.role}</p>
        <p className="mt-1 text-sm italic text-neutral-600 dark:text-neutral-300">{identity.tagline}</p>
        {identity.bio.map((para, i) => (
          <p key={i} className="mt-3 text-sm leading-relaxed">
            {para}
          </p>
        ))}
        <h4 className="mt-5 text-xs font-semibold uppercase tracking-wide opacity-70">Skills</h4>
        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Skills">
          {identity.skills.map((s) => (
            <li key={s} className="rounded-full bg-indigo-500/15 px-2.5 py-1 text-xs font-medium ring-1 ring-indigo-500/25">
              {s}
            </li>
          ))}
        </ul>
        <h4 className="mt-4 text-xs font-semibold uppercase tracking-wide opacity-70">Tools</h4>
        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Tools">
          {identity.tools.map((t) => (
            <li key={t} className="rounded-full bg-white/50 px-2.5 py-1 text-xs font-medium ring-1 ring-black/10 dark:bg-white/10 dark:ring-white/20">
              {t}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
