import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { content, type Project } from '../content/content';
import { ConfirmPopover } from '../components/ConfirmPopover';

const footerActionClass =
  'inline-flex items-center gap-1.5 rounded-full bg-white/60 px-4 py-2 text-sm font-semibold ring-1 ring-black/10 transition hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-blue-500 dark:bg-white/10 dark:ring-white/20 dark:hover:bg-white/20';

/**
 * Inline GitHub brand glyph (lucide-react no longer ships brand icons —
 * same rationale as the Dock's social glyphs). Decorative; the button/link
 * accessible name carries the meaning.
 */
function GithubGlyph({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.56 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

/**
 * Remembered detail view (v3 ticket 04). The desktop shell unmounts a
 * window while it is minimized (only `status==='open'` windows render),
 * so local state alone would lose the open document on minimize/restore.
 * The selected project + scroll offsets are therefore kept at module
 * scope and restored on remount; the list itself stays mounted (hidden)
 * while a detail is open so Back preserves its scroll container.
 */
interface RememberedView {
  selectedId: string | null;
  listScrollTop: number;
  detailScrollTop: number;
}

let rememberedView: RememberedView = { selectedId: null, listScrollTop: 0, detailScrollTop: 0 };

/** Test seam: clear the module-remembered view between renders. */
export function resetProjectDetailViewStateForTests(): void {
  rememberedView = { selectedId: null, listScrollTop: 0, detailScrollTop: 0 };
}

function Cover({ project, large = false }: { project: Project; large?: boolean }) {
  const copy = content.copy.projects;
  if (project.thumbnailPath) {
    return (
      <img
        src={project.thumbnailPath}
        alt={copy.coverAlt.replace('{title}', project.title)}
        className={large ? 'aspect-[16/8] w-full rounded-xl object-cover' : 'aspect-[16/10] w-full object-cover'}
        loading="lazy"
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      className={`flex w-full items-center justify-center bg-gradient-to-br from-sky-400 via-indigo-500 to-purple-500 font-bold text-white/90 ${
        large ? 'aspect-[16/8] rounded-xl text-5xl' : 'aspect-[16/10] text-3xl'
      }`}
    >
      {project.title.trim().charAt(0).toUpperCase() || '?'}
    </div>
  );
}

function TechChips({ technologies, label }: { technologies: string[]; label?: string }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label={label}>
      {technologies.map((tech) => (
        <li
          key={tech}
          className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-xs font-medium ring-1 ring-indigo-500/25"
        >
          {tech}
        </li>
      ))}
    </ul>
  );
}

export function ProjectsWindow({ projects = content.projects }: { projects?: Project[] }) {
  const copy = content.copy.projects;
  const popoverCopy = content.copy.confirmPopover;

  const [selectedId, setSelectedId] = useState<string | null>(() =>
    rememberedView.selectedId && projects.some((p) => p.id === rememberedView.selectedId) ? rememberedView.selectedId : null,
  );
  const [unavailableFor, setUnavailableFor] = useState<'live' | 'github' | null>(null);

  const listScrollRef = useRef<HTMLDivElement | null>(null);
  const detailScrollRef = useRef<HTMLDivElement | null>(null);
  const backButtonRef = useRef<HTMLButtonElement | null>(null);
  const liveAnchorRef = useRef<HTMLElement | null>(null);
  const githubAnchorRef = useRef<HTMLElement | null>(null);
  const cardButtonRefs = useRef(new Map<string, HTMLButtonElement | null>());
  const focusCardId = useRef<string | null>(null);
  const prevSelectedIdRef = useRef<string | null>(selectedId);

  const selectedProject = projects.find((p) => p.id === selectedId) ?? null;

  const openDetail = (project: Project) => {
    rememberedView.listScrollTop = listScrollRef.current?.scrollTop ?? rememberedView.listScrollTop;
    rememberedView.detailScrollTop = 0;
    rememberedView.selectedId = project.id;
    setUnavailableFor(null);
    setSelectedId(project.id);
  };

  const dismissDetail = () => {
    if (selectedProject) focusCardId.current = selectedProject.id;
    rememberedView.selectedId = null;
    setUnavailableFor(null);
    setSelectedId(null);
  };

  // Restore scroll positions whenever a view becomes visible (list after
  // Back or a minimize remount; detail on open or a minimize remount).
  useLayoutEffect(() => {
    if (!selectedProject && listScrollRef.current) {
      listScrollRef.current.scrollTop = rememberedView.listScrollTop;
    }
    // Only the selection drives this restore.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  useLayoutEffect(() => {
    if (selectedProject && detailScrollRef.current) {
      detailScrollRef.current.scrollTop = rememberedView.detailScrollTop;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  // Focus the Back control when drilling in (not on a minimize remount).
  useEffect(() => {
    const prev = prevSelectedIdRef.current;
    prevSelectedIdRef.current = selectedId;
    if (prev === null && selectedId !== null) backButtonRef.current?.focus();
  }, [selectedId]);

  // Return focus to the originating card after Back (Feeds precedent).
  useEffect(() => {
    if (selectedProject || !focusCardId.current) return;
    cardButtonRefs.current.get(focusCardId.current)?.focus();
    focusCardId.current = null;
  }, [selectedProject]);

  if (projects.length === 0) {
    return (
      <p className="p-8 text-center text-sm text-neutral-600 dark:text-neutral-300">
        {copy.emptyState}
      </p>
    );
  }

  const overview = selectedProject?.overview?.trim();
  const highlights = (selectedProject?.highlights ?? []).filter((h) => h.trim());
  const architecture = (selectedProject?.architecture ?? []).filter((s) => s.title.trim() && s.description.trim());
  const technologies = selectedProject?.technologies ?? [];

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* List stays mounted (hidden) while a detail is open, so its scroll
          container and card focus targets survive the drill-in. */}
      <div
        ref={listScrollRef}
        hidden={selectedProject !== null}
        onScroll={(e) => {
          rememberedView.listScrollTop = e.currentTarget.scrollTop;
        }}
        className="min-h-0 flex-1 overflow-y-auto"
      >
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          {projects.map((project) => (
            <article
              key={project.id}
              onClick={() => openDetail(project)}
              className="relative flex min-w-0 flex-col overflow-hidden rounded-2xl bg-white/40 ring-1 ring-white/60 dark:bg-white/5 dark:ring-white/15"
            >
              <Cover project={project} />
              <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
                <h3 className="text-base font-semibold leading-snug text-neutral-800 dark:text-neutral-100">
                  {project.title}
                </h3>
                <p className="text-sm leading-relaxed text-neutral-600 [overflow-wrap:anywhere] dark:text-neutral-300">
                  {project.description}
                </p>
                {project.technologies.length > 0 && (
                  <TechChips
                    technologies={project.technologies}
                    label={copy.technologiesLabel.replace('{title}', project.title)}
                  />
                )}
              </div>
              {/* Stretched whole-card control: the card is the click target
                  and this button is its keyboard/screen-reader target. */}
              <button
                type="button"
                ref={(el) => {
                  cardButtonRefs.current.set(project.id, el);
                }}
                onClick={() => openDetail(project)}
                aria-label={copy.viewProjectLabel.replace('{title}', project.title)}
                className="absolute inset-0 z-10 cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-500"
              />
            </article>
          ))}
        </div>
      </div>

      {selectedProject && (
        <section
          aria-label={copy.detailLabel.replace('{title}', selectedProject.title)}
          className="flex min-h-0 flex-1 flex-col text-neutral-800 dark:text-neutral-100"
        >
          <div
            ref={detailScrollRef}
            onScroll={(e) => {
              rememberedView.detailScrollTop = e.currentTarget.scrollTop;
            }}
            className="min-h-0 flex-1 overflow-y-auto"
          >
            <div className="flex flex-col gap-5 p-5">
              <button
                type="button"
                ref={backButtonRef}
                onClick={dismissDetail}
                className="self-start rounded-full bg-white/50 px-3 py-1.5 text-sm font-medium ring-1 ring-black/10 hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-blue-500 dark:bg-white/10 dark:ring-white/20 dark:hover:bg-white/20"
              >
                <span className="inline-flex items-center gap-1">
                  <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                  {copy.backLabel.replace(/^←\s*/, '')}
                </span>
              </button>

              <Cover project={selectedProject} large />

              <div className="flex min-w-0 flex-col gap-2">
                <h2 className="text-xl font-bold leading-tight">{selectedProject.title}</h2>
                <p className="text-sm leading-relaxed text-neutral-600 [overflow-wrap:anywhere] dark:text-neutral-300">
                  {selectedProject.description}
                </p>
                {technologies.length > 0 && (
                  <TechChips
                    technologies={technologies}
                    label={copy.technologiesLabel.replace('{title}', selectedProject.title)}
                  />
                )}
              </div>

              {overview && (
                <section className="flex flex-col gap-2">
                  <h3 className="text-base font-semibold">{copy.overviewHeading}</h3>
                  <p className="text-sm leading-relaxed [overflow-wrap:anywhere]">{overview}</p>
                </section>
              )}

              {architecture.length > 0 && (
                <section className="flex flex-col gap-2">
                  <h3 className="text-base font-semibold">{copy.architectureHeading}</h3>
                  <ol
                    aria-label={copy.architectureLabel.replace('{title}', selectedProject.title)}
                    className="relative flex flex-col"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute bottom-3 left-[11px] top-3 w-px bg-indigo-500/40"
                    />
                    {architecture.map((step, i) => (
                      <li key={`${step.title}-${i}`} className="relative pb-6 pl-10 last:pb-2">
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-0 flex h-6 w-6 items-center justify-center rounded-full bg-indigo-500/20 ring-1 ring-indigo-500/50"
                        >
                          <span className="h-2 w-2 rounded-full bg-indigo-500" />
                        </span>
                        <h4 className="text-sm font-semibold leading-snug">{step.title}</h4>
                        <p className="mt-1 text-sm leading-relaxed text-neutral-600 [overflow-wrap:anywhere] dark:text-neutral-300">
                          {step.description}
                        </p>
                        {step.tech?.trim() && (
                          <span className="mt-2 inline-block rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-xs font-medium ring-1 ring-indigo-500/25">
                            {step.tech}
                          </span>
                        )}
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              {highlights.length > 0 && (
                <section className="flex flex-col gap-2">
                  <h3 className="text-base font-semibold">{copy.highlightsHeading}</h3>
                  <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-relaxed">
                    {highlights.map((highlight) => (
                      <li key={highlight} className="[overflow-wrap:anywhere]">
                        {highlight}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {technologies.length > 0 && (
                <section className="flex flex-col gap-2">
                  <h3 className="text-base font-semibold">{copy.techStackHeading}</h3>
                  <TechChips technologies={technologies} />
                </section>
              )}
            </div>
          </div>

          {/* Sticky footer: a fixed sibling below the scroll area, so the
              actions stay reachable at any scroll position (incl. sheets). */}
          <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-black/10 px-5 py-3 dark:border-white/15">
            {selectedProject.liveUrl ? (
              <a
                ref={(el) => {
                  liveAnchorRef.current = el;
                }}
                href={selectedProject.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={copy.viewLiveAriaLabel.replace('{title}', selectedProject.title)}
                className={footerActionClass}
              >
                <ExternalLink aria-hidden="true" className="h-4 w-4" />
                {copy.viewLiveLink}
              </a>
            ) : (
              <button
                type="button"
                ref={(el) => {
                  liveAnchorRef.current = el;
                }}
                onClick={() => setUnavailableFor('live')}
                aria-label={copy.viewLiveAriaLabel.replace('{title}', selectedProject.title)}
                className={footerActionClass}
              >
                <ExternalLink aria-hidden="true" className="h-4 w-4" />
                {copy.viewLiveLink}
              </button>
            )}
            {selectedProject.githubUrl ? (
              <a
                ref={(el) => {
                  githubAnchorRef.current = el;
                }}
                href={selectedProject.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={copy.githubAriaLabel.replace('{title}', selectedProject.title)}
                className={footerActionClass}
              >
                <GithubGlyph className="h-4 w-4" />
                {copy.githubLink}
              </a>
            ) : (
              <button
                type="button"
                ref={(el) => {
                  githubAnchorRef.current = el;
                }}
                onClick={() => setUnavailableFor('github')}
                aria-label={copy.githubAriaLabel.replace('{title}', selectedProject.title)}
                className={footerActionClass}
              >
                <GithubGlyph className="h-4 w-4" />
                {copy.githubLink}
              </button>
            )}
          </footer>

          {unavailableFor && (
            <ConfirmPopover
              variant="unavailable"
              anchorRef={unavailableFor === 'live' ? liveAnchorRef : githubAnchorRef}
              title={popoverCopy.unavailableTitle}
              body={popoverCopy.unavailableBody}
              dismissLabel={popoverCopy.unavailableDismiss}
              onDismiss={() => setUnavailableFor(null)}
            />
          )}
        </section>
      )}
    </div>
  );
}
