import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Cloud,
  ExternalLink,
  Globe,
  Infinity as InfinityIcon,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  content,
  resolveProjectStatus,
  safeHref,
  type Project,
  type ProjectCategory,
  type ProjectStatus,
} from '../content/content';
import { fillTemplate } from '../os/copyTemplate';
import { setAppLocation } from '../os/appLocation';
import { GithubGlyph } from '../components/BrandIcons';
import { ConfirmPopover } from '../components/ConfirmPopover';
import { ImageCarousel, SLIDE_ASPECT_RATIO } from '../components/ImageCarousel';
import {
  createScrollTargetSeam,
  queryByDataId,
  SCROLL_TARGET_HIGHLIGHT_MS,
  scrollElementIntoViewCenter,
} from '../os/scrollTargetSeam';

const footerActionBaseClass =
  'relative z-10 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold ring-1 transition focus-visible:outline-2 focus-visible:outline-blue-500 max-md:min-h-11';
/** Bright/solid when the URL exists; dimmed/disabled when it does not (window-media 04). */
const footerActionBrightClass = `${footerActionBaseClass} bg-indigo-600 text-white ring-indigo-600 hover:bg-indigo-500 dark:bg-indigo-500 dark:ring-indigo-500 dark:hover:bg-indigo-400`;
const footerActionDimClass = `${footerActionBaseClass} cursor-not-allowed bg-white/40 text-neutral-400 ring-black/10 opacity-50 dark:bg-white/5 dark:text-neutral-500 dark:ring-white/15`;

type ProjectFilter = 'all' | ProjectCategory;

/** One record per status: badge classes and dot colour can never drift apart. */
const STATUS_STYLES: Record<ProjectStatus, { badge: string; dot: string }> = {
  live: {
    badge: 'bg-emerald-500/15 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300',
    dot: 'bg-emerald-500',
  },
  'in-progress': {
    badge: 'bg-sky-500/15 text-sky-700 ring-sky-500/30 dark:text-sky-300',
    dot: 'bg-sky-500',
  },
  'case-study': {
    badge: 'bg-amber-500/15 text-amber-700 ring-amber-500/30 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
};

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

/**
 * Cover honesty (v5-07): a supplied image when one exists, otherwise a
 * composed card built from the project's own architecture steps or its
 * technology topics. Never a generic gradient "Project" placeholder.
 */
/** Shared chip surface for composed covers (architecture steps and topics). */
const coverChipClass =
  'bg-white/75 text-neutral-800 ring-black/10 dark:bg-neutral-900/70 dark:text-neutral-100 dark:ring-white/15';

/**
 * One shape for every composed cover: the frame, centering layout and inset
 * ring live here; each branch only supplies its gradient tone and contents.
 */
function CoverShell({
  frame,
  label,
  tone,
  children,
}: {
  frame: string;
  label: string;
  tone: string;
  children: ReactNode;
}) {
  return (
    <div
      role="img"
      aria-label={label}
      className={`${frame} flex flex-wrap content-center items-center justify-center gap-1.5 bg-gradient-to-br p-3 ring-1 ring-inset ${tone}`}
    >
      {children}
    </div>
  );
}

/** The project's shared slide array: cover thumbnail first, then gallery. */
function projectSlides(project: Project): string[] {
  return [...(project.thumbnailPath ? [project.thumbnailPath] : []), ...(project.gallery ?? [])];
}

function Cover({ project, large = false }: { project: Project; large?: boolean }) {
  const copy = content.copy.projects;
  const frame = large ? 'aspect-[16/8] w-full rounded-xl' : 'aspect-[16/10] w-full';
  const slides = projectSlides(project);

  // Card cover (window-media 02): the one shared carousel is the cover, on
  // the same 4:5 slide contract as Feeds and the detail gallery, so slides
  // are never cropped to the old landscape card frame. A single-photo set
  // renders as a plain image (the carousel hides its controls). `z-10`
  // keeps the carousel above the card's stretched open-button overlay so
  // its controls and swipes receive their own events; the controls also
  // stopPropagation, and the stretched button still opens the detail.
  if (!large && slides.length > 0) {
    return (
      <ImageCarousel
        images={slides}
        label={fillTemplate(copy.galleryLabel, { title: project.title })}
        caption={fillTemplate(copy.coverAlt, { title: project.title })}
        aspectRatio={SLIDE_ASPECT_RATIO}
        className="z-10"
      />
    );
  }

  if (project.thumbnailPath) {
    return (
      <img
        src={project.thumbnailPath}
        alt={fillTemplate(copy.coverAlt, { title: project.title })}
        className={`${frame} object-cover object-top`}
        loading="lazy"
      />
    );
  }

  const steps = (project.architecture ?? []).filter((s) => s.title.trim());
  if (steps.length > 0) {
    const shown = steps.slice(0, 4);
    return (
      <CoverShell
        frame={frame}
        label={fillTemplate(copy.architectureCoverAlt, { title: project.title })}
        tone="from-indigo-500/10 via-sky-500/10 to-emerald-500/10 ring-indigo-500/20 dark:from-indigo-400/10 dark:via-sky-400/10 dark:to-emerald-400/10"
      >
        {shown.map((step, i) => (
          <span key={`${step.title}-${i}`} className="flex items-center gap-1.5">
            <span className={`max-w-[8.5rem] truncate rounded-lg px-2 py-1 text-[11px] font-semibold ring-1 ${coverChipClass}`}>
              {step.title}
            </span>
            {i < shown.length - 1 && (
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-indigo-500/70" />
            )}
          </span>
        ))}
      </CoverShell>
    );
  }

  const topics = project.technologies.slice(0, 4);
  return (
    <CoverShell
      frame={frame}
      label={fillTemplate(copy.topicCoverAlt, { title: project.title })}
      tone="from-violet-500/10 via-sky-500/10 to-amber-500/10 ring-violet-500/20"
    >
      {topics.length > 0 ? (
        topics.map((topic) => (
          <span key={topic} className={`rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ${coverChipClass}`}>
            {topic}
          </span>
        ))
      ) : (
        <span className="text-sm font-semibold text-neutral-700 dark:text-neutral-200">
          {project.title}
        </span>
      )}
    </CoverShell>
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

function StatusBadge({ status, className = '' }: { status: ProjectStatus; className?: string }) {
  const copy = content.copy.projects;
  const label =
    status === 'live' ? copy.statusLive : status === 'in-progress' ? copy.statusInProgress : copy.statusCaseStudy;
  const style = STATUS_STYLES[status];
  return (
    <span
      data-project-status={status}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${style.badge} ${className}`}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {label}
    </span>
  );
}

/**
 * One project card, used both for the full-width featured project and for
 * every project in the remaining grid. The featured variant is the design
 * page's lead card: horizontal on a wide window, Flagship badge, and the
 * status badge pushed to the far edge. `View project` is always the open
 * control; Source/Live actions render on every card, bright when the
 * project supplies a well-formed URL and dimmed/disabled otherwise, so
 * demoexam stays an honest Case study with no dead action.
 */
function ProjectCard({
  project,
  featured,
  highlighted,
  registerButton,
  onOpen,
  onOpenLink,
}: {
  project: Project;
  featured: boolean;
  highlighted: boolean;
  registerButton: (el: HTMLButtonElement | null) => void;
  onOpen: (project: Project) => void;
  onOpenLink: (anchor: HTMLButtonElement, link: { href: string; label: string }) => void;
}) {
  const copy = content.copy.projects;
  const liveHref = safeHref(project.liveUrl);
  const githubHref = safeHref(project.githubUrl);
  return (
    <article
      data-project-card-id={project.id}
      data-project-featured={featured ? 'true' : undefined}
      className={`group relative flex min-w-0 flex-col overflow-hidden rounded-2xl ring-1 transition ${
        featured
          ? 'bg-gradient-to-br from-indigo-100/70 via-white/50 to-sky-100/60 shadow-[4px_4px_0_0_rgba(79,70,229,0.30)] ring-indigo-400/50 dark:from-indigo-500/15 dark:via-white/5 dark:to-sky-500/10 dark:ring-indigo-300/30'
          : 'bg-white/40 ring-white/60 dark:bg-white/5 dark:ring-white/15'
      } ${highlighted ? 'ring-2 ring-blue-500 dark:ring-blue-300' : ''}`}
    >
      {/* Cover on top, text below (window-media 02): the 4:5 carousel cover
          needs the full card width without cropping. */}
      <Cover project={project} />
      <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {featured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-xs font-bold text-white">
              <Star aria-hidden="true" className="h-3 w-3 fill-current" />
              {copy.flagshipLabel}
            </span>
          )}
          <StatusBadge status={resolveProjectStatus(project)} className={featured ? 'ml-auto' : undefined} />
        </div>
        <h3
          className={`flex items-center gap-1.5 font-semibold leading-snug text-neutral-800 dark:text-neutral-100 ${
            featured ? 'text-lg @2xl:text-xl' : 'text-base'
          }`}
        >
          {project.title}
          {safeHref(project.liveUrl) && (
            <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 text-neutral-500 dark:text-neutral-400" />
          )}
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
        {/* One open control per card: the button's stretched ::after covers
            the whole article, so a pointer click anywhere opens the detail
            while keyboard users reach exactly one named open control (no
            second onClick on the article itself). Source/Live actions sit
            above that overlay on every card (window-media 04): bright and
            confirm-gated when a well-formed URL exists, dimmed/disabled
            with an unavailable accessible name when it does not. */}
        <div className="mt-auto flex flex-wrap items-center justify-end gap-2">
          <FooterAction
            ariaLabel={fillTemplate(copy.viewLiveAriaLabel, { title: project.title })}
            unavailableAriaLabel={fillTemplate(copy.viewLiveUnavailableAriaLabel, { title: project.title })}
            label={copy.viewLiveLink}
            icon={<Globe aria-hidden="true" className="h-4 w-4" />}
            href={liveHref}
            onOpen={(anchor) => onOpenLink(anchor, { href: liveHref!, label: `${project.title} ${copy.viewLiveLink}` })}
          />
          <FooterAction
            ariaLabel={fillTemplate(copy.viewSourceAriaLabel, { title: project.title })}
            unavailableAriaLabel={fillTemplate(copy.viewSourceUnavailableAriaLabel, { title: project.title })}
            label={copy.viewSourceLink}
            icon={<GithubGlyph className="h-4 w-4" />}
            href={githubHref}
            onOpen={(anchor) => onOpenLink(anchor, { href: githubHref!, label: `${project.title} ${copy.viewSourceLink}` })}
          />
          <button
            type="button"
            ref={registerButton}
            onClick={() => onOpen(project)}
            aria-label={fillTemplate(copy.viewProjectLabel, { title: project.title })}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1 transition after:absolute after:inset-0 after:content-[''] focus-visible:outline-2 focus-visible:outline-blue-500 max-md:min-h-11 ${
              featured
                ? 'bg-indigo-600 text-white ring-indigo-600 hover:bg-indigo-500'
                : 'bg-white/60 text-indigo-700 ring-indigo-500/25 hover:bg-white dark:bg-white/10 dark:text-indigo-200 dark:ring-white/20 dark:hover:bg-white/20'
            }`}
          >
            {copy.viewProjectButton}
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}

/**
 * Source/Live action (window-media 04): with a well-formed URL it is a
 * bright/solid button that opens the shared ConfirmPopover; without one it
 * is a dimmed, natively disabled button whose accessible name conveys
 * unavailability — never a dead link, never clickable.
 */
function FooterAction({
  ariaLabel,
  unavailableAriaLabel,
  label,
  icon,
  href,
  onOpen,
}: {
  ariaLabel: string;
  unavailableAriaLabel: string;
  label: string;
  icon: ReactNode;
  href: string | undefined;
  onOpen: (anchor: HTMLButtonElement) => void;
}) {
  if (!href) {
    return (
      <button type="button" disabled aria-label={unavailableAriaLabel} className={footerActionDimClass}>
        {icon}
        {label}
      </button>
    );
  }
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={ariaLabel}
      onClick={(e) => onOpen(e.currentTarget)}
      className={footerActionBrightClass}
    >
      {icon}
      {label}
    </button>
  );
}

export function ProjectsWindow({ projects = content.projects }: { projects?: Project[] }) {
  const copy = content.copy.projects;

  const [filter, setFilter] = useState<ProjectFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    rememberedView.selectedId && projects.some((p) => p.id === rememberedView.selectedId) ? rememberedView.selectedId : null,
  );
  const [cardTarget, setCardTarget] = useState<ProjectsCardTarget | null>(() => currentProjectsCardTarget());
  const [detailTarget, setDetailTarget] = useState<ProjectsDetailTarget | null>(() => currentProjectsDetailTarget());
  const [highlightedCardId, setHighlightedCardId] = useState<string | null>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Project live/GitHub links keep the shell-wide confirmation: a footer
  // button opens ConfirmPopover instead of navigating immediately.
  const [pendingLink, setPendingLink] = useState<{ href: string; label: string } | null>(null);
  const pendingLinkAnchorRef = useRef<HTMLElement | null>(null);

  const listScrollRef = useRef<HTMLDivElement | null>(null);
  const detailScrollRef = useRef<HTMLDivElement | null>(null);
  const backButtonRef = useRef<HTMLButtonElement | null>(null);
  const cardButtonRefs = useRef(new Map<string, HTMLButtonElement | null>());
  const focusCardId = useRef<string | null>(null);
  const prevSelectedIdRef = useRef<string | null>(selectedId);

  const selectedProject = projects.find((p) => p.id === selectedId) ?? null;
  const visibleProjects = filter === 'all' ? projects : projects.filter((p) => p.categories.includes(filter));
  // The featured card is its own full-width block above the grid (parity 04).
  // It is the flagship when that project survives the active filter; a filter
  // that excludes it simply leaves the remaining grid, never a promoted
  // non-flagship project.
  const featuredProject = visibleProjects.find((p) => p.flagship) ?? null;
  const gridProjects = featuredProject
    ? visibleProjects.filter((p) => p.id !== featuredProject.id)
    : visibleProjects;

  const openDetail = (project: Project) => {
    rememberedView.listScrollTop = listScrollRef.current?.scrollTop ?? rememberedView.listScrollTop;
    rememberedView.detailScrollTop = 0;
    rememberedView.selectedId = project.id;
    setSelectedId(project.id);
  };

  const dismissDetail = () => {
    if (selectedProject) focusCardId.current = selectedProject.id;
    rememberedView.selectedId = null;
    setSelectedId(null);
  };

  // Card and detail links share one confirmation popover.
  const openLink = (anchor: HTMLButtonElement, link: { href: string; label: string }) => {
    pendingLinkAnchorRef.current = anchor;
    setPendingLink(link);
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
  // arriving while a detail is open first returns to the list, and an
  // active filter is cleared so the target cannot be hidden.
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
    if (filter !== 'all') {
      setFilter('all');
      return; // re-runs once every card is visible again
    }
    handledCardTargetNonceRef.current = cardTarget.nonce;
    const el = queryByDataId(listScrollRef.current, 'data-project-card-id', cardTarget.projectId);
    if (scrollElementIntoViewCenter(el)) {
      setHighlightedCardId(cardTarget.projectId);
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = setTimeout(() => setHighlightedCardId(null), SCROLL_TARGET_HIGHLIGHT_MS);
    }
  }, [cardTarget, selectedProject, projects, filter]);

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
    setFilter('all');
    setSelectedId(project.id);
  }, [detailTarget, projects]);

  useEffect(() => () => {
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
  }, []);

  // A pending link confirmation belongs to one detail document only.
  useEffect(() => {
    setPendingLink(null);
  }, [selectedId]);

  // Publish the visible detail (or the list) so App can keep `project=` in
  // the address bar in sync with in-app navigation.
  useEffect(() => {
    setAppLocation({ project: selectedId ?? undefined });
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
  const liveHref = safeHref(selectedProject?.liveUrl);
  const githubHref = safeHref(selectedProject?.githubUrl);

  const filterEntries: { id: ProjectFilter; label: string; icon: ReactNode }[] = [
    { id: 'all', label: copy.filterAll, icon: null },
    { id: 'aws', label: copy.filterAws, icon: <Cloud aria-hidden="true" className="h-3.5 w-3.5" /> },
    { id: 'devops', label: copy.filterDevops, icon: <InfinityIcon aria-hidden="true" className="h-3.5 w-3.5" /> },
    { id: 'ai', label: copy.filterAi, icon: <Sparkles aria-hidden="true" className="h-3.5 w-3.5" /> },
  ];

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
        className="min-h-0 flex-1 overflow-y-auto [container-type:inline-size]"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-neutral-800 dark:text-neutral-100">{copy.heading}</h2>
            <p className="mt-1 max-w-prose text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
              {copy.subtitle}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-white/60 px-3 py-1 text-xs font-semibold text-neutral-700 ring-1 ring-black/10 dark:bg-white/10 dark:text-neutral-200 dark:ring-white/20">
            {fillTemplate(copy.projectsCount, { count: String(projects.length) })}
          </span>
        </div>

        <div
          role="group"
          aria-label={copy.filtersLabel}
          className="flex flex-wrap gap-2 px-5 pt-4"
        >
          {filterEntries.map((entry) => {
            const active = filter === entry.id;
            return (
              <button
                key={entry.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(entry.id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition focus-visible:outline-2 focus-visible:outline-blue-500 max-md:min-h-11 max-md:min-w-11 ${
                  active
                    ? 'bg-indigo-600 text-white ring-indigo-600'
                    : 'bg-white/50 text-neutral-700 ring-black/10 hover:bg-white/80 dark:bg-white/10 dark:text-neutral-200 dark:ring-white/20 dark:hover:bg-white/20'
                }`}
              >
                {entry.icon}
                {entry.label}
              </button>
            );
          })}
        </div>

        {visibleProjects.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-neutral-600 dark:text-neutral-300">
            {copy.filterEmpty}
          </p>
        ) : (
          <>
            {featuredProject && (
              <div className="px-5 pt-4 pb-5">
                <ProjectCard
                  project={featuredProject}
                  featured
                  highlighted={highlightedCardId === featuredProject.id}
                  registerButton={(el) => {
                    cardButtonRefs.current.set(featuredProject.id, el);
                  }}
                  onOpen={openDetail}
                  onOpenLink={openLink}
                />
              </div>
            )}
            {gridProjects.length > 0 && (
              <div
                data-project-grid
                className={`grid gap-4 px-5 pb-5 @lg:grid-cols-2 ${featuredProject ? '' : 'pt-4'}`}
              >
                {gridProjects.map((project) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    featured={false}
                    highlighted={highlightedCardId === project.id}
                    registerButton={(el) => {
                      cardButtonRefs.current.set(project.id, el);
                    }}
                    onOpen={openDetail}
                    onOpenLink={openLink}
                  />
                ))}
              </div>
            )}
          </>
        )}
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
                className="self-start rounded-full bg-white/50 px-3 py-1.5 text-sm font-medium ring-1 ring-black/10 hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-blue-500 max-md:min-h-11 dark:bg-white/10 dark:ring-white/20 dark:hover:bg-white/20"
              >
                <span className="inline-flex items-center gap-1">
                  <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                  {copy.backLabel.replace(/^←\s*/, '')}
                </span>
              </button>

              {projectSlides(selectedProject).length > 1 ? (
                <ImageCarousel
                  images={projectSlides(selectedProject)}
                  label={fillTemplate(copy.galleryLabel, { title: selectedProject.title })}
                  caption={selectedProject.title}
                  aspectRatio={SLIDE_ASPECT_RATIO}
                  className="rounded-xl"
                />
              ) : (
                <Cover project={selectedProject} large />
              )}

              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {selectedProject.flagship && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-xs font-bold text-white">
                      <Star aria-hidden="true" className="h-3 w-3 fill-current" />
                      {copy.flagshipLabel}
                    </span>
                  )}
                  <StatusBadge status={resolveProjectStatus(selectedProject)} />
                </div>
                <h2 className="text-xl font-bold leading-tight">{selectedProject.title}</h2>
                <p className="text-sm leading-relaxed text-neutral-600 [overflow-wrap:anywhere] dark:text-neutral-300">
                  {selectedProject.description}
                </p>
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

              {technologies.length > 0 && (
                <section className="flex flex-col gap-2">
                  <h3 className="text-base font-semibold">{copy.techStackHeading}</h3>
                  <TechChips
                    technologies={technologies}
                    label={fillTemplate(copy.technologiesLabel, { title: selectedProject.title })}
                  />
                </section>
              )}
            </div>
          </div>

          {/* Sticky footer (window-media 04): both Source/Live actions always
              render — bright/confirm-gated with a well-formed URL, dimmed
              and disabled without one — so availability is honest at a
              glance and matches the status badge (Live ⇔ bright View live). */}
          <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-black/10 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] max-md:pb-[max(5.5rem,env(safe-area-inset-bottom))] dark:border-white/15">
            <FooterAction
              ariaLabel={fillTemplate(copy.viewLiveAriaLabel, { title: selectedProject.title })}
              unavailableAriaLabel={fillTemplate(copy.viewLiveUnavailableAriaLabel, { title: selectedProject.title })}
              label={copy.viewLiveLink}
              icon={<Globe aria-hidden="true" className="h-4 w-4" />}
              href={liveHref}
              onOpen={(anchor) =>
                openLink(anchor, { href: liveHref!, label: `${selectedProject.title} ${copy.viewLiveLink}` })
              }
            />
            <FooterAction
              ariaLabel={fillTemplate(copy.viewSourceAriaLabel, { title: selectedProject.title })}
              unavailableAriaLabel={fillTemplate(copy.viewSourceUnavailableAriaLabel, { title: selectedProject.title })}
              label={copy.viewSourceLink}
              icon={<GithubGlyph className="h-4 w-4" />}
              href={githubHref}
              onOpen={(anchor) =>
                openLink(anchor, { href: githubHref!, label: `${selectedProject.title} ${copy.viewSourceLink}` })
              }
            />
          </footer>
        </section>
      )}

      {/* Shared by card and detail actions, so a link opened from the list
          confirms too. */}
      {pendingLink && (
        <ConfirmPopover
          anchorRef={pendingLinkAnchorRef}
          title={fillTemplate(content.copy.confirmPopover.titleVisit, { label: pendingLink.label })}
          body={fillTemplate(content.copy.confirmPopover.bodyVisit, { destination: pendingLink.href })}
          cancelLabel={content.copy.confirmPopover.cancel}
          visitLabel={content.copy.confirmPopover.visit}
          visitUrl={pendingLink.href}
          onDismiss={() => setPendingLink(null)}
        />
      )}
    </div>
  );
}
