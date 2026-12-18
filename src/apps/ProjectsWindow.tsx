import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { content, safeHref, type Project } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';
import { GithubGlyph } from '../components/BrandIcons';
import { ConfirmPopover } from '../components/ConfirmPopover';
import {
  createScrollTargetSeam,
  queryByDataId,
  SCROLL_TARGET_HIGHLIGHT_MS,
  scrollElementIntoViewCenter,
} from '../os/scrollTargetSeam';

const footerActionClass =
  'inline-flex items-center gap-1.5 rounded-full bg-white/60 px-4 py-2 text-sm font-semibold ring-1 ring-black/10 transition hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-blue-500 dark:bg-white/10 dark:ring-white/20 dark:hover:bg-white/20';

/**
 * Project-detail footer action: an anchor when `href` is present, otherwise
 * a button that calls `onUnavailable` (dead-link popover). The anchor ref
 * (for popover anchoring) is wired in both branches.
 */
function FooterAction({
  href,
  ariaLabel,
  label,
  icon,
  setAnchor,
  onUnavailable,
}: {
  href?: string;
  ariaLabel: string;
  label: string;
  icon: ReactNode;
  setAnchor: (el: HTMLElement | null) => void;
  onUnavailable: () => void;
}) {
  const safe = safeHref(href);
  if (safe) {
    return (
      <a
        ref={(el) => setAnchor(el)}
        href={safe}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={ariaLabel}
        className={footerActionClass}
      >
        {icon}
        {label}
      </a>
    );
  }
  return (
    <button
      type="button"
      ref={(el) => setAnchor(el)}
      onClick={onUnavailable}
      aria-label={ariaLabel}
      className={footerActionClass}
    >
      {icon}
      {label}
    </button>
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
  projectsCardTargetSeam.clear();
  projectsDetailTargetSeam.clear();
}

/**
 * Island card-target seam (v4 ticket 04): ask Projects to land on a
 * specific card (list view, scrolled + highlighted) without opening its
 * detail. Listeners let an already-mounted Projects window react.
 */
export interface ProjectsCardTarget { projectId: string; nonce: number }
const projectsCardTargetSeam = createScrollTargetSeam();

export function setProjectsCardTarget(projectId: string): void {
  projectsCardTargetSeam.set(projectId);
}

export function subscribeProjectsCardTarget(
  listener: (t: ProjectsCardTarget) => void,
): () => void {
  return projectsCardTargetSeam.subscribe((t) => listener({ projectId: t.id, nonce: t.nonce }));
}

export function currentProjectsCardTarget(): ProjectsCardTarget | null {
  const t = projectsCardTargetSeam.current();
  return t ? { projectId: t.id, nonce: t.nonce } : null;
}

/**
 * Deep-link detail seam (v5 ticket 06): open a specific project's detail
 * document from outside the window (e.g. `?app=projects&project=demoexam`).
 * Mirrors the card-target seam: a target set before mount is honored on
 * mount, and a nonce lets repeat targets to the same project re-fire.
 */
export interface ProjectsDetailTarget { projectId: string; nonce: number }
const projectsDetailTargetSeam = createScrollTargetSeam();

export function setProjectsDetailTarget(projectId: string): void {
  projectsDetailTargetSeam.set(projectId);
}

export function subscribeProjectsDetailTarget(
  listener: (t: ProjectsDetailTarget) => void,
): () => void {
  return projectsDetailTargetSeam.subscribe((t) => listener({ projectId: t.id, nonce: t.nonce }));
}

export function currentProjectsDetailTarget(): ProjectsDetailTarget | null {
  const t = projectsDetailTargetSeam.current();
  return t ? { projectId: t.id, nonce: t.nonce } : null;
}

function Cover({ project, large = false }: { project: Project; large?: boolean }) {
  const copy = content.copy.projects;
  if (project.thumbnailPath) {
    return (
      <img
        src={project.thumbnailPath}
        alt={fillTemplate(copy.coverAlt, { title: project.title })}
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
  const [cardTarget, setCardTarget] = useState<ProjectsCardTarget | null>(() => currentProjectsCardTarget());
  const [detailTarget, setDetailTarget] = useState<ProjectsDetailTarget | null>(() => currentProjectsDetailTarget());
  const [highlightedCardId, setHighlightedCardId] = useState<string | null>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  // Island card-target (v4-04): land on the card in list view (never open
  // its detail), scroll it into view and highlight briefly. A target
  // arriving while a detail is open first returns to the list.
  useEffect(() => subscribeProjectsCardTarget(setCardTarget), []);
  const handledCardTargetNonceRef = useRef(0);
  useEffect(() => {
    if (!cardTarget || handledCardTargetNonceRef.current === cardTarget.nonce) return;
    if (!projects.some((p) => p.id === cardTarget.projectId)) return;
    if (selectedProject) {
      rememberedView.selectedId = null;
      setSelectedId(null);
      return; // re-runs when the list is visible again
    }
    handledCardTargetNonceRef.current = cardTarget.nonce;
    const el = queryByDataId(listScrollRef.current, 'data-project-card-id', cardTarget.projectId);
    if (scrollElementIntoViewCenter(el)) {
      setHighlightedCardId(cardTarget.projectId);
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = setTimeout(() => setHighlightedCardId(null), SCROLL_TARGET_HIGHLIGHT_MS);
    }
  }, [cardTarget, selectedProject, projects]);

  // Deep-link detail target (v5-06): open the requested project's detail.
  // Consumed once (the seam is cleared) so a later remount does not replay it.
  useEffect(() => subscribeProjectsDetailTarget(setDetailTarget), []);
  const handledDetailTargetNonceRef = useRef(0);
  useEffect(() => {
    if (!detailTarget || handledDetailTargetNonceRef.current === detailTarget.nonce) return;
    handledDetailTargetNonceRef.current = detailTarget.nonce;
    projectsDetailTargetSeam.clear();
    const project = projects.find((p) => p.id === detailTarget.projectId);
    if (!project) return; // stale id: resolution already fell back to the list
    rememberedView.listScrollTop = listScrollRef.current?.scrollTop ?? rememberedView.listScrollTop;
    rememberedView.detailScrollTop = 0;
    rememberedView.selectedId = project.id;
    setUnavailableFor(null);
    setSelectedId(project.id);
  }, [detailTarget, projects]);

  useEffect(() => () => {
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
  }, []);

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
              data-project-card-id={project.id}
              onClick={() => openDetail(project)}
              className={`relative flex min-w-0 flex-col overflow-hidden rounded-2xl bg-white/40 ring-1 ring-white/60 dark:bg-white/5 dark:ring-white/15 ${highlightedCardId === project.id ? 'ring-2 ring-blue-500 dark:ring-blue-300' : ''}`}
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
                    label={fillTemplate(copy.technologiesLabel, { title: project.title })}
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
                aria-label={fillTemplate(copy.viewProjectLabel, { title: project.title })}
                className="absolute inset-0 z-10 cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-500"
              />
            </article>
          ))}
        </div>
      </div>

      {selectedProject && (
        <section
          aria-label={fillTemplate(copy.detailLabel, { title: selectedProject.title })}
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
                    label={fillTemplate(copy.technologiesLabel, { title: selectedProject.title })}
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
                    aria-label={fillTemplate(copy.architectureLabel, { title: selectedProject.title })}
                    className="relative flex flex-col"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute bottom-3 left-[11.5px] top-3 w-px bg-indigo-500/40"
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

            </div>
          </div>

          {/* Sticky footer: a fixed sibling below the scroll area, so the
              actions stay reachable at any scroll position (incl. sheets). */}
          <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-black/10 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] max-md:pb-[max(5.5rem,env(safe-area-inset-bottom))] dark:border-white/15">
            <FooterAction
              href={selectedProject.liveUrl}
              ariaLabel={fillTemplate(copy.viewLiveAriaLabel, { title: selectedProject.title })}
              label={copy.viewLiveLink}
              icon={<ExternalLink aria-hidden="true" className="h-4 w-4" />}
              setAnchor={(el) => { liveAnchorRef.current = el; }}
              onUnavailable={() => setUnavailableFor('live')}
            />
            <FooterAction
              href={selectedProject.githubUrl}
              ariaLabel={fillTemplate(copy.githubAriaLabel, { title: selectedProject.title })}
              label={copy.githubLink}
              icon={<GithubGlyph className="h-4 w-4" />}
              setAnchor={(el) => { githubAnchorRef.current = el; }}
              onUnavailable={() => setUnavailableFor('github')}
            />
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
