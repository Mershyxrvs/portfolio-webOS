import { content, type Project } from '../content/content';

const linkClass =
  'inline-flex items-center rounded-full bg-white/60 px-3 py-1 text-xs font-semibold ring-1 ring-black/10 transition hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-blue-500 dark:bg-white/10 dark:ring-white/20 dark:hover:bg-white/20';

export function ProjectsWindow({ projects = content.projects }: { projects?: Project[] }) {
  const copy = content.copy.projects;
  if (projects.length === 0) {
    return (
      <p className="p-8 text-center text-sm text-neutral-600 dark:text-neutral-300">
        {copy.emptyState}
      </p>
    );
  }

  return (
    <div className="grid gap-4 p-5 sm:grid-cols-2">
      {projects.map((project) => (
        <article
          key={project.id}
          className="flex min-w-0 flex-col overflow-hidden rounded-2xl bg-white/40 ring-1 ring-white/60 dark:bg-white/5 dark:ring-white/15"
        >
          {project.thumbnailPath ? (
            <img
              src={project.thumbnailPath}
              alt={copy.coverAlt.replace('{title}', project.title)}
              className="aspect-[16/10] w-full object-cover"
              loading="lazy"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex aspect-[16/10] w-full items-center justify-center bg-gradient-to-br from-sky-400 via-indigo-500 to-purple-500 text-3xl font-bold text-white/90"
            >
              {project.title.trim().charAt(0).toUpperCase() || '?'}
            </div>
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
            <h3 className="text-base font-semibold leading-snug text-neutral-800 dark:text-neutral-100">
              {project.title}
            </h3>
            <p className="text-sm leading-relaxed text-neutral-600 [overflow-wrap:anywhere] dark:text-neutral-300">
              {project.description}
            </p>
            {project.technologies.length > 0 && (
              <ul className="flex flex-wrap gap-1.5" aria-label={copy.technologiesLabel.replace('{title}', project.title)}>
                {project.technologies.map((tech) => (
                  <li
                    key={tech}
                    className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-xs font-medium ring-1 ring-indigo-500/25"
                  >
                    {tech}
                  </li>
                ))}
              </ul>
            )}
            {(project.githubUrl || project.liveUrl) && (
              <div className="mt-auto flex flex-wrap gap-2 pt-2">
                {project.githubUrl && (
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={copy.githubAriaLabel.replace('{title}', project.title)}
                    className={linkClass}
                  >
                    {copy.githubLink}
                  </a>
                )}
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={copy.liveDemoAriaLabel.replace('{title}', project.title)}
                    className={linkClass}
                  >
                    {copy.liveDemoLink}
                  </a>
                )}
              </div>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
