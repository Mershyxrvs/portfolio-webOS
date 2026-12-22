export interface SocialLink {
  id: string;
  label: string;
  url: string;
}

/** One connected step in a project's architecture flow (v3 ticket 04). */
export interface ProjectArchitectureStep {
  title: string;
  description: string;
  /** Optional tech chip shown on this step. */
  tech?: string;
}

/** Honest project state (v5-01): never "Live" without a verified live URL. */
export type ProjectStatus = 'live' | 'in-progress' | 'case-study';
/** Filter-chip categories (v5-01): All / AWS / DevOps / AI. */
export type ProjectCategory = 'aws' | 'devops' | 'ai';

export interface Project {
  id: string;
  title: string;
  description: string;
  /**
   * Supplied screenshot/cover asset (v5-07). Optional: projects without one
   * render a composed architecture/topic cover from their own data instead
   * of a generic gradient placeholder.
   */
  thumbnailPath?: string;
  /**
   * Additional gallery images after the thumbnail for the shared carousel
   * (v5-parity; window-media 02). Shared with the matching feed post — one
   * slide array per project slug, used by the Feeds post, the Projects card
   * cover and the Projects detail gallery alike.
   */
  gallery?: string[];
  technologies: string[];
  githubUrl?: string;
  liveUrl?: string;
  /** Declared honestly in content (v5-01); rendered as a badge. */
  status: ProjectStatus;
  /** Declared per project (v5-01); the Projects filter chips match these. */
  categories: ProjectCategory[];
  /** The lead project, styled and ordered first in Projects (v5-07). */
  flagship?: boolean;
  /** Detail-document fields (v3 ticket 04, additive). Missing/empty = section omitted. */
  overview?: string;
  highlights?: string[];
  architecture?: ProjectArchitectureStep[];
}

export interface Certification {
  id: string;
  title: string;
  issuer: string;
  /**
   * ISO calendar date (YYYY-MM-DD) or bare year (YYYY) when only the year is
   * known; formatted for display at render. Omitted for in-progress certs.
   */
  date?: string;
  credentialUrl?: string;
  /** True while the certification is still in progress (v4-01 data; v4-03
   *  rendering: progress pill, no verify action). Absent = earned. */
  inProgress?: boolean;
}

/** One grouped skills category (v4-01). About + Experience render these groups. */
export interface SkillGroup {
  heading: string;
  skills: string[];
}

/** One spoken language with its proficiency label (v4-01, rendered in About). */
export interface Language {
  name: string;
  proficiency: string;
}

/** Feed filter type (v5-01): All / Activities / Guides / Projects. */
export type FeedPostType = 'activities' | 'guides' | 'projects';

/**
 * One cover representation per post (v5-08): either a supplied image or an
 * honest composed topic card (never a generic "Feed" placeholder).
 */
export type FeedCover =
  | { kind: 'image'; src: string }
  | { kind: 'topic'; title: string; subtitle?: string };

export interface FeedPost {
  id: string;
  /** The first cover representation: image or composed topic card. */
  cover: FeedCover;
  /**
   * Additional image slides after the cover, for a multi-image post
   * carousel. Only meaningful when `cover.kind === 'image'`. For project
   * posts this is the same array as the project's detail gallery.
   */
  gallery?: string[];
  caption: string;
  date: string;
  /** Declared post type (v5-01); drives the Feeds filter chips and tag. */
  type: FeedPostType;
  /** Real technology/topic tags shown under the cover. */
  tags?: string[];
  // No global like count: likes are per-visitor and localStorage-only.
}

export interface Identity {
  name: string;
  role: string;
  tagline: string;
  /** v4-01 additive: location line shown in About. */
  location: string;
  /**
   * v5 parity: the owner's real hands-on tenure and focus area, shown as
   * About's footer facts. Kept as structured content (never parsed out of
   * the bio prose) so the footer cannot drift from the truth.
   */
  handsOnExperience: string;
  focusArea: string;
  bio: string[];
  avatarInitials: string;
  avatarPath: string;
  /** v5-08: the supplied 3D avatar used by Feeds (the flat avatar stays for other apps). */
  avatar3dPath: string;
  faviconPath: string;
  /** v5: final static alpine wallpaper; the resolved theme picks day or night. */
  wallpaperDayPath: string;
  wallpaperNightPath: string;
  resumePath: string;
  email: string;
  /** v4-01: grouped skills (single source; About + Experience + terminal reuse). */
  skills: SkillGroup[];
  /** v4-01 additive: spoken languages rendered in About. */
  languages: Language[];
  tools: string[];
  socials: SocialLink[];
}

export interface ResumeExperience {
  id: string;
  role: string;
  organization: string;
  /** Single display string, e.g. "2023 — Present". */
  period: string;
  location?: string;
  highlights: string[];
}

export interface ResumeEducation {
  id: string;
  institution: string;
  qualification: string;
  /** Single display string, e.g. "2016 — 2020". */
  period: string;
  details?: string;
}

export interface ResumeContent {
  summary: string;
  experience: ResumeExperience[];
  education: ResumeEducation[];
  // Skills and the PDF asset path are intentionally NOT duplicated here:
  // they live on `identity.skills` / `identity.resumePath` (single source).
}

/**
 * v3 ticket 02: merged Experience document data. Additive migration — the
 * existing resume fields keep their names and the certifications list keeps
 * its shape, grouped under `experience`. `content.resume` /
 * `content.certifications` remain as aliases referencing these same arrays.
 */
export interface ExperienceContent extends ResumeContent {
  certifications: Certification[];
}

export interface ExperienceCopy {
  /** Window-document title (v5-09): one merged Experience + Certifications document. */
  title: string;
  /** One-line document subtitle shown under the title. */
  subtitle: string;
  downloadPdf: string;
  summaryHeading: string;
  experienceHeading: string;
  educationHeading: string;
  skillsHeading: string;
  /** Skills-group aria-label template; `{skillsHeading}`/`{heading}` filled at render. */
  skillsGroupLabel: string;
  certificationsHeading: string;
  certificationsEmptyState: string;
  earnedLabel: string;
  /** Pill label shown instead of Earned/date for in-progress certifications (v4-01 data, v4-03 rendering). */
  inProgressLabel: string;
  verifyLink: string;
  verifyAriaLabel: string;
}

/**
 * Visible UI copy for every window/shell component (additive, code-review #2):
 * components render these strings instead of hard-coding sentences/labels.
 * `{placeholder}` tokens are substituted at render time.
 */
export interface RecruiterWidgetCopy {
  /** Card aria-label (a landmark beside the About Me window). */
  label: string;
  openToWork: string;
  viewProjects: string;
  avatarAlt: string;
}

export interface UiCopy {
  aboutMe: {
    /** Identity-card greeting; `{name}` filled from identity at render. */
    greeting: string;
    skillsHeading: string;
    /** Skills-group aria-label template; `{skillsHeading}`/`{heading}` filled at render. */
    skillsGroupLabel: string;
    toolsHeading: string;
    languagesHeading: string;
    avatarAlt: string;
    /** Open-to-work pill; `{location}` filled from identity at render. */
    availabilityPattern: string;
    /** Footer fact templates; `{experience}`/`{focus}` filled from identity. */
    footerExperience: string;
    footerFocus: string;
    /** "Currently" block: what I am learning and the lead project. */
    currentlyHeading: string;
    currentlyLearningLabel: string;
    latestProjectLabel: string;
    inProgressLabel: string;
  };
  /** Recruiter quick-view widget shown beside the default About Me (v5-05). */
  recruiterWidget: RecruiterWidgetCopy;
  /** Shared image-carousel controls (Feeds post covers and Projects galleries). */
  carousel: {
    /** aria-roledescription for the carousel container. */
    roleDescription: string;
    previousSlide: string;
    nextSlide: string;
    /** Counter template; `{current}`/`{total}` substituted at render. */
    counter: string;
    /** Slide image alt template; `{caption}`/`{current}`/`{total}` substituted. */
    slideAlt: string;
  };
  projects: {
    heading: string;
    subtitle: string;
    /** Total-count pill template; `{count}` filled at render. */
    projectsCount: string;
    filtersLabel: string;
    filterAll: string;
    filterAws: string;
    filterDevops: string;
    filterAi: string;
    /** Shown when the selected filter matches no project. */
    filterEmpty: string;
    flagshipLabel: string;
    statusLive: string;
    statusInProgress: string;
    statusCaseStudy: string;
    emptyState: string;
    githubLink: string;
    liveDemoLink: string;
    coverAlt: string;
    /** Detail-page gallery group name; `{title}` = project title. */
    galleryLabel: string;
    /** Composed cover aria-label templates for projects without a screenshot. */
    architectureCoverAlt: string;
    topicCoverAlt: string;
    technologiesLabel: string;
    githubAriaLabel: string;
    liveDemoAriaLabel: string;
    /** Project-detail document copy (v3 ticket 04). */
    backLabel: string;
    viewProjectLabel: string;
    viewProjectButton: string;
    detailLabel: string;
    overviewHeading: string;
    highlightsHeading: string;
    architectureHeading: string;
    architectureLabel: string;
    techStackHeading: string;
    viewLiveLink: string;
    viewLiveAriaLabel: string;
  };
  certifications: {
    emptyState: string;
    earnedLabel: string;
    inProgressLabel: string;
    verifyLink: string;
    verifyAriaLabel: string;
  };
  resume: {
    downloadPdf: string;
    summaryHeading: string;
    experienceHeading: string;
    educationHeading: string;
    skillsHeading: string;
  };
  experience: ExperienceCopy;
  feeds: {
    feedPostsLabel: string;
    emptyState: string;
    postsCount: string;
    imageAltFallback: string;
    imageFallbackText: string;
    avatarAlt: string;
    /** `{caption}` = caption, or the formatted date when the caption is empty. */
    likeLabel: string;
    likedLabel: string;
    /** Visible heart-button text (v5-01): local state only, never a count. */
    likeButton: string;
    likedButton: string;
    shareLabel: string;
    shareButton: string;
    shareTitle: string;
    shareTextFallback: string;
    linkCopied: string;
    shareCopyFailed: string;
    heartBurstLabel: string;
    loadingPosts: string;
    endOfFeed: string;
    /** Multi-image post carousel (v5-parity): group accessible name. */
    carouselLabel: string;
    /** v5-08 filter chips + post controls. */
    filterGroupLabel: string;
    filters: { all: string; activities: string; guides: string; projects: string };
    typeLabels: { activities: string; guides: string; projects: string };
    emptyFilterState: string;
    tagsLabel: string;
    bookmarkLabel: string;
    bookmarkedLabel: string;
    bookmarkButton: string;
    bookmarkedButton: string;
    nextPostLabel: string;
    loadMore: string;
    likesNote: string;
  };
  contact: {
    heading: string;
    /** Landmark name of the left profile pane (v5 parity split layout). */
    profileLabel: string;
    avatarAlt: string;
    openToWork: string;
    /** Short focus line under the role, e.g. the disciplines the owner works in. */
    focus: string;
    /** Availability line at the foot of the profile pane. */
    availability: string;
    shortcutsLabel: string;
    shortcutHint: string;
    emailShortcutLabel: string;
    nameLabel: string;
    namePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    subjectLabel: string;
    subjectPlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    counter: string;
    counterLabel: string;
    sendButton: string;
    sendingButton: string;
    mailtoStatus: string;
    successStatus: string;
    failureStatus: string;
    validation: { name: string; email: string; subject: string; message: string };
  };
  terminal: {
    prompt: string;
    inputLabel: string;
    outputLabel: string;
    asciiArt: string[];
    helpLines: string[];
    readmeLines: string[];
    sudoLine: string;
    exitLine: string;
    unknownLine: string;
    historyEmptyLine: string;
    lsFilesLine: string;
    lsAppsLine: string;
    emailLine: string;
    skillsLine: string;
    toolsLine: string;
    techLine: string;
    openedLine: string;
    closedLine: string;
    usageOpenLine: string;
    usageCloseLine: string;
    unknownAppLine: string;
    usageCatLine: string;
    catUnknownLine: string;
    themeStateLine: string;
    themeChangedLine: string;
    themeUsageLine: string;
    neofetchLines: string[];
    /** `demoexam` opened the flagship project detail; `{project}` = title. */
    demoexamOpenedLine: string;
  };
  island: {
    /** BCP-47 locale for island Intl date formatting (content-owned, not code). */
    dateLocale: string;
    pillLabel: string;
    panelLabel: string;
    calendarHeading: string;
    expandCalendarLabel: string;
    collapseCalendarLabel: string;
    previousMonthLabel: string;
    nextMonthLabel: string;
    weatherHeading: string;
    weatherLoading: string;
    weatherPlaceholderTemp: string;
    weatherPlaceholderCondition: string;
    weatherPlaceholderHigh: string;
    weatherPlaceholderLow: string;
    weatherHigh: string;
    weatherLow: string;
    weatherCodes: {
      clear: string;
      partlyCloudy: string;
      overcast: string;
      fog: string;
      drizzle: string;
      rain: string;
      rainShowers: string;
      snow: string;
      thunderstorm: string;
      unknown: string;
    };
    activitiesHeading: string;
    activityFeedLabel: string;
    activityProjectLabel: string;
    activityExperienceLabel: string;
    /** "Now" rows (v5-11): currently learning + latest project. */
    nowHeading: string;
    currentlyLearningHeading: string;
    latestProjectHeading: string;
    currentlyLearningAria: string;
    latestProjectAria: string;
    inProgressLabel: string;
  };
  confirmPopover: {
    /** Confirm-visit title template; `{label}` = social/project label. */
    titleVisit: string;
    /** Confirm-visit body template; `{destination}` = destination URL/text. */
    bodyVisit: string;
    cancel: string;
    visit: string;
    /** Dock social accessible-name template; `{label}` = social label. */
    socialAriaLabel: string;
    /** Desktop social accessible-name template; `{label}` = social label. */
    desktopSocialAriaLabel: string;
  };
  shell: {
    bootSkipHint: string;
    bootSkipLabel: string;
    bootLines: string[];
    shutdownLines: string[];
    shutdownLabel: string;
    powerOnLabel: string;
    powerOnHint: string;
    menuAboutItem: string;
    menuRestartItem: string;
    menuShutdownItem: string;
    menuLockItem: string;
    lockUnlockLabel: string;
    /** Role line on the lock; `{role}`/`{location}` substituted from identity at render. */
    lockRolePattern: string;
    /** Availability pill on the lock (roles only, no location). */
    lockAvailabilityPattern: string;
    /** The personal motto under the lock identity. */
    lockMotto: string;
    /** Date-line pattern; `{weekday}`/`{month}`/`{day}` substituted at render. */
    lockDatePattern: string;
    switchToLight: string;
    switchToDark: string;
    aboutDialogHeading: string;
    versionLabel: string;
    okButton: string;
    spotlightPlaceholder: string;
    spotlightNoResults: string;
    activitiesButton: string;
    activitiesEmptyState: string;
    activitiesPreviewLabel: string;
    mobileHomeButton: string;
    mobileBackToHomeTitle: string;
    /** Product brand shown at the left of the menu bar. */
    osBrand: string;
    osMenuLabel: string;
    osMenuItemsLabel: string;
    /**
     * Menu-bar clock template: `{weekday}`, `{day}`, `{month}` and `{time}`
     * are substituted at render (design page: "Fri 18 Dec 16:04").
     */
    clockFormat: string;
    dockLabel: string;
    dockHomeLabel: string;
    /** Dock app accessible-name template; `{title}` = app title. */
    dockAppLabel: string;
    desktopIconsLabel: string;
    /** Accessible name of the right-hand desktop GitHub/LinkedIn column. */
    desktopSocialsLabel: string;
    /** Open-app accessible-name template (desktop icons / mobile grid); `{title}` = app title. */
    openAppLabel: string;
    /** Window control accessible-name templates; `{title}` = app title. */
    windowCloseLabel: string;
    windowMinimizeLabel: string;
    windowMaximizeLabel: string;
    windowRestoreLabel: string;
    spotlightSearchLabel: string;
    /** Menu-bar Spotlight opener (distinct from the search dialog's name). */
    spotlightOpenLabel: string;
    spotlightSearchAppsLabel: string;
    spotlightAppsLabel: string;
    mobileHomeScreenLabel: string;
    /** Mobile sheet close accessible-name template; `{title}` = app title. */
    mobileCloseSheetLabel: string;
    closeAboutDialogLabel: string;
    toggleThemeLabel: string;
  };
}

/** Island weather endpoint config (v4 code-review: content-owned, builds URL in weather.ts). */
export interface WeatherConfig {
  endpointBase: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export interface PortfolioContent {
  /** Island weather config: coordinates + endpoint base (no code constants). */
  weather: WeatherConfig;
  /** Portfolio version shown in the About dialog (additive, ticket 06). */
  version: string;
  identity: Identity;
  projects: Project[];
  certifications: Certification[];
  feedPosts: FeedPost[];
  resume: ResumeContent;
  /** Merged Resume + Certifications document (v3-02); aliases above reference the same data. */
  experience: ExperienceContent;
  /** Optional form-service endpoint (e.g. Formspree). Empty = mailto fallback. */
  contactFormEndpoint: string;
  /** All visible component copy (single source; see UiCopy). */
  copy: UiCopy;
}

// Shared data literals (v3-02 additive migration): `resume`/`certifications`
// and the merged `experience` group reference these same objects.
// v4-01: real owner data. One bio text is the single source for both the
// About bio paragraph and the résumé summary.
// The résumé SUMMARY paragraph verbatim (public/assets/resume.pdf), shared by
// the About bio and the Experience summary so the two can never drift.
const ownerBio =
  'ICT graduate with 1.5 years of hands-on cloud and DevOps practice and a 4-month DevOps internship on a production flight-ticket booking platform. Experienced with Linux, AWS, CI/CD pipelines, Docker containerization, and monitoring with Prometheus and Grafana. Deployed my sightread app to Kubernetes (kind) with Helm and Argo CD GitOps — dev and prod from one chart, with auto-sync, self-heal, and rollback by git revert. Comfortable across the stack I automate: FastAPI, React, PostgreSQL, Redis, and Bash/Python scripting. Based in Bangkok.';

const certificationsData: Certification[] = [
    {
      id: 'cert-aws-solutions-architect-associate',
      title: 'AWS Certified Solutions Architect – Associate',
      issuer: 'Amazon Web Services',
      // Owner confirmed they are studying SAA: in progress, no date or verify link yet.
      inProgress: true,
    },
    {
      id: 'cert-oci-generative-ai-foundation',
      title: 'Oracle Cloud Infrastructure (OCI) Generative AI Foundation',
      issuer: 'Oracle',
      date: '2025',
      // Earned 2025; no credentialUrl supplied — card omits the verify link gracefully.
    },
    {
      id: 'cert-apisec-api-security-fundamentals',
      title: 'API Security Fundamentals',
      issuer: 'APIsec University',
      date: '2025',
      // Earned 2025; no credentialUrl supplied — card omits the verify link gracefully.
    },
  ];
const resumeData: ResumeContent = {
    summary: ownerBio,
    experience: [
      {
        id: 'exp-devops-intern-infinity-digital',
        role: 'DevOps Engineer Intern',
        organization: 'InfinityDigital LLC · airqm.com',
        period: 'Jan 2026 – Apr 2026',
        highlights: [
          'Operated CI/CD pipelines delivering changes to a booking platform built with FastAPI, React, Redis and PostgreSQL running in Docker containers.',
          'Containerized services and managed configuration across environments with Docker and Docker Compose.',
          'Built monitoring and dashboards with Prometheus and Grafana, tracking service health and API response metrics for the booking flow.',
          'Collaborated with developers on releases, troubleshooting and rollback of deployed versions.',
        ],
      },
    ],
    education: [
      {
        id: 'edu-bsc-ict-rangsit',
        institution: 'Rangsit University',
        qualification: 'B.Sc. Information and Communication Technology (ICT)',
        period: '2026',
      },
    ],
  };
const experienceData: ExperienceContent = { ...resumeData, certifications: certificationsData };

const certificationsCopy = {
      emptyState: 'No certifications yet. Add an entry to the content module and a card appears here.',
      earnedLabel: 'Earned',
      inProgressLabel: 'In progress',
      verifyLink: 'Verify credential',
      verifyAriaLabel: 'Verify {title} credential',
    };
const resumeCopy = {
      downloadPdf: 'Download Résumé',
      summaryHeading: 'Summary',
      experienceHeading: 'Work Experience',
      educationHeading: 'Education',
      skillsHeading: 'Skills',
    };
const experienceCopy: ExperienceCopy = {
  title: 'Experience and Certifications',
  subtitle: 'My professional journey, education and continuous learning in DevOps & Cloud.',
  downloadPdf: resumeCopy.downloadPdf,
  summaryHeading: resumeCopy.summaryHeading,
  experienceHeading: resumeCopy.experienceHeading,
  educationHeading: resumeCopy.educationHeading,
  skillsHeading: resumeCopy.skillsHeading,
  skillsGroupLabel: '{skillsHeading}: {heading}',
  certificationsHeading: 'Certifications',
  certificationsEmptyState: certificationsCopy.emptyState,
  earnedLabel: certificationsCopy.earnedLabel,
  inProgressLabel: certificationsCopy.inProgressLabel,
  verifyLink: certificationsCopy.verifyLink,
  verifyAriaLabel: certificationsCopy.verifyAriaLabel,
};

/**
 * One shared slide list per project slug (final-fixes 01): each project's
 * photos are declared exactly once here, keyed by project id, and both its
 * Projects entry (`thumbnailPath` + `gallery`) and its feed post
 * (`cover.src` + `gallery`) reference these same arrays, so the two
 * surfaces always agree in order. The gallery is every slide after the
 * cover/thumbnail, derived once per slug into `projectGalleries` so a
 * project and its feed post share the identical gallery array reference.
 * Adding a project touches only this record.
 * Note: `/assets/feeds/trimly/` holds the Serverless URL Shortener slides
 * (its `serverless-url-shortener` entries below) — the directory keeps its
 * original name; the Trimly project itself has no photo set.
 */
const projectSlides: Record<string, string[]> = {
  demoexam: [
    '/assets/feeds/demoexam/01-problem.webp',
    '/assets/feeds/demoexam/02-features.webp',
    '/assets/feeds/demoexam/03-architecture.webp',
    '/assets/feeds/demoexam/04-security.webp',
    '/assets/feeds/demoexam/05-cicd.webp',
    '/assets/feeds/demoexam/06-lessons.webp',
  ],
  'serverless-url-shortener': [
    '/assets/feeds/trimly/01-problem.webp',
    '/assets/feeds/trimly/02-architecture.webp',
    '/assets/feeds/trimly/03-features.webp',
    '/assets/feeds/trimly/04-security.webp',
    '/assets/feeds/trimly/05-observability.webp',
    '/assets/feeds/trimly/06-lessons.webp',
  ],
  'news-aggregator': [
    '/assets/feeds/news-aggregator/01-problem.webp',
    '/assets/feeds/news-aggregator/02-architecture.webp',
    '/assets/feeds/news-aggregator/03-features.webp',
    '/assets/feeds/news-aggregator/04-decisions.webp',
    '/assets/feeds/news-aggregator/05-pipeline.webp',
    '/assets/feeds/news-aggregator/06-lessons.webp',
  ],
  askmydoc: [
    '/assets/feeds/askmydoc/01-problem.webp',
    '/assets/feeds/askmydoc/02-architecture.webp',
    '/assets/feeds/askmydoc/03-features.webp',
    '/assets/feeds/askmydoc/04-decisions.webp',
    '/assets/feeds/askmydoc/05-privacy.webp',
    '/assets/feeds/askmydoc/06-lessons.webp',
  ],
  'portfolio-site': [
    '/assets/feeds/mershy-os/01-problem.webp',
    '/assets/feeds/mershy-os/02-projects.webp',
    '/assets/feeds/mershy-os/03-feeds.webp',
    '/assets/feeds/mershy-os/04-architecture.webp',
    '/assets/feeds/mershy-os/05-mobile.webp',
    '/assets/feeds/mershy-os/06-lessons.webp',
  ],
};
const projectGalleries: Record<string, string[]> = Object.fromEntries(
  Object.entries(projectSlides).map(([slug, slides]) => [slug, slides.slice(1)]),
);

/**
 * Single typed content source. Swap values / asset files at the fixed paths
 * below to personalise the site — no component code should hard-code copy.
 */
export const content: PortfolioContent = {
  version: '1.0.0',
  weather: {
    endpointBase: 'https://api.open-meteo.com/v1/forecast',
    latitude: 13.7563,
    longitude: 100.5018,
    timezone: 'Asia/Bangkok',
  },
  identity: {
    name: 'Mershy',
    role: 'Junior DevOps / Cloud Engineer',
    tagline: 'Building serverless and containerized systems with Terraform, Docker, and CI/CD.',
    location: 'Bangkok',
    handsOnExperience: '1.5 years',
    focusArea: 'DevOps & Cloud',
    bio: [ownerBio],
    avatarInitials: 'M',
    avatarPath: '/assets/avatar.svg',
    avatar3dPath: '/assets/mershy-3d.jpg',
    faviconPath: '/assets/favicon.svg',
    wallpaperDayPath: '/assets/wallpaper-day.webp',
    wallpaperNightPath: '/assets/wallpaper-night.webp',
    resumePath: '/assets/resume.pdf',
    email: 'soymershy101@gmail.com',
    skills: [
      {
        heading: 'Cloud',
        skills: [
          'AWS S3', 'AWS Lambda', 'API Gateway', 'DynamoDB', 'Cognito', 'IAM',
          'CloudFront', 'Route53', 'CloudWatch', 'floci (AWS local lab)',
        ],
      },
      { heading: 'IaC & CI/CD', skills: ['Terraform', 'GitHub Actions', 'AWS CodePipeline', 'AWS CodeBuild', 'AWS CodeDeploy', 'GHCR', 'Trivy'] },
      { heading: 'Kubernetes & GitOps', skills: ['Kubernetes (kind)', 'Helm', 'Argo CD', 'Deployment / Service / Ingress'] },
      { heading: 'Containers & OS', skills: ['Docker', 'Docker Compose', 'Linux', 'Bash'] },
      { heading: 'Monitoring', skills: ['Prometheus', 'Grafana', 'CloudWatch'] },
      { heading: 'Application stack & databases', skills: ['FastAPI', 'React', 'PostgreSQL', 'Redis'] },
      { heading: 'Languages', skills: ['Python', 'TypeScript/JavaScript', 'SQL'] },
      { heading: 'Concepts', skills: ['Serverless architecture', 'Networking basics', 'Git', 'Git workflows', 'Least-privilege IAM security'] },
    ],
    languages: [
      { name: 'Myanmar', proficiency: 'native' },
      { name: 'English', proficiency: 'proficient' },
      { name: 'Japanese', proficiency: 'N4' },
    ],
    // v4-01: no separate tools list shipped — skills groups above are the
    // single source; the legacy tools section renders only when non-empty.
    tools: [],
    // v5-01: real profiles. No Twitter/X entry ships without a real handle.
    socials: [
      { id: 'github', label: 'GitHub', url: 'https://github.com/Mershyxrvs' },
      { id: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/in/kaung-khant-thaw-694134339' },
      { id: 'email', label: 'Email', url: 'mailto:soymershy101@gmail.com' },
    ],
  },
  projects: [
    {
      id: 'demoexam',
      title: 'demoexam',
      description:
        'AWS mock exam platform. 143-question bank, Mock/Practice modes, category results, Docker + GitHub Actions + Caddy. Neo-brutalist redesign.',
      thumbnailPath: projectSlides.demoexam[0],
      gallery: projectGalleries.demoexam,
      technologies: ['Vanilla JS', 'Express', 'PostgreSQL', 'Docker', 'GitHub Actions', 'Caddy'],
      // Flagship Case study this round: no invented live/GitHub URLs and no
      // screenshot. Real links and a screenshot arrive later via content.
      flagship: true,
      status: 'case-study',
      categories: ['devops'],
      overview:
        'demoexam is a web app for practising AWS certification exams under real time pressure. It serves timed mock exams with shuffled question sets, saves progress so a sitting can resume after a refresh, breaks results down by exam category, and gives admins a question-bank UI for maintaining the content.',
      highlights: [
        'Timed exam sessions with a countdown and a clear submit path.',
        'Shuffled questions on every attempt, so repeated practice never memorises order.',
        'Autosave and resume: in-progress answers survive a refresh or reconnect.',
        'Results broken down by category to show where knowledge is weakest.',
        'Admin question-bank UI for creating and editing exam questions.',
      ],
      architecture: [
        { title: 'Browser client', description: 'A Vanilla JS front end runs the timed exam, shuffles questions, autosaves answers, and renders the category breakdown.', tech: 'Vanilla JS' },
        { title: 'API server', description: 'An Express service handles exam sessions, answer autosave/resume, scoring, and the admin question-bank endpoints.', tech: 'Express' },
        { title: 'Data store', description: 'PostgreSQL holds the question bank, exam attempts, saved answers, and per-category results.', tech: 'PostgreSQL' },
        { title: 'Admin surface', description: 'An authenticated admin UI edits the question bank that drives the mock exams.', tech: 'Express · Vanilla JS' },
        { title: 'Delivery', description: 'The app ships as a Docker container, built and deployed by GitHub Actions, and served behind Caddy.', tech: 'Docker · GitHub Actions · Caddy' },
      ],
    },
    {
      id: 'trimly',
      title: 'Trimly URL Shortener',
      description: 'Full-stack URL shortener. React + Vite + Supabase, Docker, Caddy HTTPS, GitHub Actions CI to GHCR.',
      technologies: ['React', 'Vite', 'Supabase', 'Docker', 'Caddy', 'GitHub Actions', 'GHCR'],
      status: 'case-study',
      categories: ['devops'],
      // No photo set of its own yet and no supplied URLs: composed cover, honest case study.
      overview:
        'Trimly is a full-stack short-link service with QR codes and click analytics. Supabase provides the data layer with row-level security policies, the React + Vite client is containerized with Docker and served over HTTPS by Caddy, and GitHub Actions builds and publishes the image to GHCR.',
      highlights: [
        'Full-stack short-link service with QR codes and click analytics.',
        'Row-level security policies in Supabase protect the data.',
        'Containerized with Docker and served over HTTPS with Caddy.',
        'GitHub Actions builds and publishes the image to GHCR.',
      ],
      architecture: [
        { title: 'Client', description: 'A React + Vite frontend creates short links and shows QR codes and click analytics.', tech: 'React · Vite' },
        { title: 'Data & security', description: 'Supabase stores links and analytics, with row-level security policies enforcing access.', tech: 'Supabase' },
        { title: 'Packaging', description: 'The app is containerized with Docker for reproducible runs.', tech: 'Docker' },
        { title: 'Delivery', description: 'Caddy serves the app over HTTPS, and GitHub Actions builds and publishes the image to GHCR.', tech: 'Caddy · GitHub Actions · GHCR' },
      ],
    },
    {
      id: 'serverless-url-shortener',
      title: 'Serverless URL Shortener',
      description: 'A serverless URL shortener on AWS — API Gateway, Lambda, and DynamoDB — with all infrastructure managed in Terraform and reproducible locally on floci.',
      thumbnailPath: projectSlides['serverless-url-shortener'][0],
      gallery: projectGalleries['serverless-url-shortener'],
      technologies: ['AWS API Gateway', 'AWS Lambda', 'DynamoDB', 'Terraform', 'S3', 'CloudFront', 'Cognito', 'floci', 'Docker', 'CI/CD'],
      status: 'in-progress',
      categories: ['aws', 'devops'],
      // No githubUrl/liveUrl supplied yet: the detail footer renders no link controls (honest case study).
      overview:
        'A serverless URL shortener built end-to-end on AWS: API Gateway (REST and HTTP v2) fronts Lambda functions backed by DynamoDB with Streams, with S3, CloudFront, and Route53 serving the edge. Cognito handles auth, and the whole stack — security, delivery pipeline, and observability included — is defined in Terraform and runs reproducibly in a local floci lab.',
      highlights: [
        'Least-privilege IAM/STS access throughout, with KMS encryption and secrets in Secrets Manager / SSM Parameter Store.',
        'WAFv2 protects the APIs; CloudWatch Logs, Metrics, and RUM keep the service observable.',
        'Delivery via ECR images built and shipped with CodeBuild, CodeDeploy, and CodePipeline; ACM manages certificates.',
        'Fully Terraform-managed infrastructure, reproducible locally on floci (AWS local lab) with no cloud account needed.',
      ],
      architecture: [
        { title: 'Edge & routing', description: 'Route53 and CloudFront serve traffic into API Gateway, exposed as both REST and HTTP v2 APIs.', tech: 'CloudFront · Route53' },
        { title: 'Compute & data', description: 'Lambda functions create and resolve short links against DynamoDB, which uses Streams to propagate changes.', tech: 'Lambda · DynamoDB' },
        { title: 'Identity & security', description: 'Cognito authenticates users; IAM/STS policies follow least privilege, backed by KMS, Secrets Manager/SSM, and WAFv2.', tech: 'Cognito · IAM · WAFv2' },
        { title: 'Delivery pipeline', description: 'Container images land in ECR and roll out through CodeBuild, CodeDeploy, and CodePipeline, with ACM-issued certificates.', tech: 'ECR · CodePipeline' },
        { title: 'Observability', description: 'CloudWatch Logs and Metrics, plus RUM, track requests and errors across the shortener.', tech: 'CloudWatch' },
        { title: 'Infrastructure as code', description: 'Every resource above is declared in Terraform and applied against floci locally, so the lab rebuilds from scratch anywhere.', tech: 'Terraform · floci' },
      ],
    },
    {
      id: 'news-aggregator',
      title: 'News Aggregator',
      description: 'Scheduled news ingestion pipeline with storage and frontend.',
      thumbnailPath: projectSlides['news-aggregator'][0],
      gallery: projectGalleries['news-aggregator'],
      technologies: ['AWS API Gateway', 'AWS Lambda', 'RSS', 'Terraform', 'CloudWatch', 'floci', 'Python', 'Automation'],
      status: 'in-progress',
      categories: ['aws', 'devops'],
      // No githubUrl/liveUrl supplied yet: the detail footer renders no link controls (honest case study).
      overview:
        'A serverless news aggregator that pulls articles from RSS feeds through API Gateway and Lambda functions and presents them in a styled frontend. CloudWatch provides observability over the ingestion flow, and the infrastructure is declared in Terraform so the whole system runs on floci locally.',
      highlights: [
        'RSS ingestion triggered through API Gateway into Lambda — no always-on server to babysit.',
        'Ingested articles rendered in a styled frontend for quick scanning.',
        'CloudWatch observability over ingestion health and failures.',
        'Terraform-managed stack that reproduces locally on floci.',
      ],
      architecture: [
        { title: 'Feed sources', description: 'External RSS feeds are the article sources the aggregator polls.', tech: 'RSS' },
        { title: 'API entry', description: 'API Gateway fronts the ingestion endpoints and dispatches each fetch.', tech: 'API Gateway' },
        { title: 'Ingestion functions', description: 'Lambda functions fetch and collect feed items for the frontend.', tech: 'Lambda' },
        { title: 'Styled frontend', description: 'Collected articles are presented in a clean, styled reading view.', tech: 'Frontend' },
        { title: 'Observability & IaC', description: 'CloudWatch logs and metrics watch the flow; Terraform defines everything so floci can rebuild it locally.', tech: 'CloudWatch · Terraform · floci' },
      ],
    },
    {
      id: 'askmydoc',
      title: 'askmydoc',
      description: 'RAG document Q&A. Upload, embeddings, retrieval, grounded answers.',
      thumbnailPath: projectSlides.askmydoc[0],
      gallery: projectGalleries.askmydoc,
      technologies: ['Next.js', 'FastAPI', 'TypeScript', 'Tailwind CSS', 'shadcn/ui', 'TanStack Query', 'LangChain', 'FAISS/pgvector', 'AWS Bedrock', 'S3', 'Docker', 'AI', 'RAG', 'LLM'],
      status: 'in-progress',
      categories: ['ai', 'aws'],
      // No githubUrl/liveUrl supplied yet: the detail footer renders no link controls (honest case study).
      overview:
        'askmydoc is a retrieval-augmented generation app for asking questions over your own PDFs. Uploaded documents are stored in S3, embedded with AWS Bedrock Titan embeddings, and indexed for retrieval (FAISS/pgvector via LangChain); answers are generated with Claude on Bedrock and returned with citations so responses stay grounded in the source material rather than hallucinated. The Next.js frontend talks to a FastAPI backend, and the whole system is packaged with Docker.',
      highlights: [
        'Cited, hallucination-resistant answers: responses are grounded in retrieved document passages.',
        'Bedrock-powered pipeline — Titan embeddings for indexing, Claude for answer generation.',
        'Modern frontend: Next.js App Router, TypeScript, Tailwind, shadcn/ui, and TanStack Query.',
        'FastAPI backend (Python 3.11), with the full stack packaged in Docker for reproducible runs.',
      ],
      architecture: [
        { title: 'Upload & storage', description: 'Users upload PDFs, which are persisted to S3 for later processing and retrieval.', tech: 'S3' },
        { title: 'Indexing', description: 'Documents are chunked and embedded with Bedrock Titan embeddings, then indexed with FAISS/pgvector through LangChain.', tech: 'Bedrock · LangChain' },
        { title: 'Retrieval & answering', description: 'Relevant passages are retrieved and Claude on Bedrock composes a cited answer from them.', tech: 'AWS Bedrock (Claude)' },
        { title: 'Backend service', description: 'A FastAPI service (Python 3.11) exposes the upload, indexing, and Q&A endpoints.', tech: 'FastAPI' },
        { title: 'Frontend', description: 'Next.js App Router UI in TypeScript with Tailwind, shadcn/ui, and TanStack Query for server state.', tech: 'Next.js · TypeScript' },
        { title: 'Packaging', description: 'Services are containerized with Docker so the stack runs the same locally as anywhere.', tech: 'Docker' },
      ],
    },
    {
      id: 'portfolio-site',
      title: 'Mershy OS',
      description: 'Portfolio as an operating system. Liquid Glass, live wallpaper, Projects, Feeds, Terminal, Island.',
      thumbnailPath: projectSlides['portfolio-site'][0],
      gallery: projectGalleries['portfolio-site'],
      technologies: ['React', 'TypeScript', 'Tailwind CSS', 'Docker', 'GitHub Actions', 'Portfolio'],
      status: 'in-progress',
      categories: ['devops'],
      // No githubUrl/liveUrl supplied yet: the detail footer renders no link controls (honest case study).
      overview:
        'This portfolio site doubles as a DevOps practice project: a React + TypeScript + Tailwind app styled as a desktop OS, containerized with Docker, and deployed through a GitHub Actions CI/CD pipeline.',
      highlights: [
        'Built with React, TypeScript, and Tailwind CSS as an interactive desktop-OS experience.',
        'Containerized with Docker for consistent, reproducible builds and runs.',
        'GitHub Actions CI/CD pipeline handles build and deployment.',
      ],
      architecture: [
        { title: 'App shell', description: 'A React + TypeScript + Tailwind single-page app presenting the portfolio as a desktop OS.', tech: 'React · TypeScript · Tailwind CSS' },
        { title: 'Container image', description: 'The app is packaged into a Docker container so builds and runs are environment-independent.', tech: 'Docker' },
        { title: 'CI/CD pipeline', description: 'GitHub Actions builds, checks, and deploys the site on every change.', tech: 'GitHub Actions' },
      ],
    },
  ],
  certifications: certificationsData,
  feedPosts: [
    {
      id: 'project-demoexam',
      cover: { kind: 'image', src: projectSlides.demoexam[0] },
      gallery: projectGalleries.demoexam,
      caption:
        'demoexam: AWS mock exam platform. 143-question bank, Mock/Practice modes, category results, Docker + GitHub Actions + Caddy. Neo-brutalist redesign.',
      date: '2026-12-20',
      type: 'projects',
      tags: ['AWS', 'DevOps', 'Docker', 'PostgreSQL'],
    },
    {
      id: 'project-trimly',
      cover: { kind: 'topic', title: 'Trimly URL Shortener', subtitle: 'React · Supabase · Docker' },
      caption:
        'Trimly: Full-stack URL shortener. React + Vite + Supabase, Docker, Caddy HTTPS, GitHub Actions CI to GHCR.',
      date: '2026-12-20',
      type: 'projects',
      tags: ['React', 'Vite', 'Supabase', 'Docker', 'Caddy', 'GitHub Actions'],
    },
    {
      id: 'project-serverless-url-shortener',
      cover: { kind: 'image', src: projectSlides['serverless-url-shortener'][0] },
      gallery: projectGalleries['serverless-url-shortener'],
      caption:
        'Serverless URL Shortener: AWS short-link service with API Gateway, Lambda, DynamoDB Streams, Cognito, Terraform and a floci local lab.',
      date: '2026-12-20',
      type: 'projects',
      tags: ['AWS', 'API Gateway', 'Lambda', 'DynamoDB', 'Terraform'],
    },
    {
      id: 'project-news-aggregator',
      cover: { kind: 'image', src: projectSlides['news-aggregator'][0] },
      gallery: projectGalleries['news-aggregator'],
      caption: 'News Aggregator: Scheduled news ingestion pipeline with storage and frontend.',
      date: '2026-12-20',
      type: 'projects',
      tags: ['Python', 'AWS', 'Automation'],
    },
    {
      id: 'project-askmydoc',
      cover: { kind: 'image', src: projectSlides.askmydoc[0] },
      gallery: projectGalleries.askmydoc,
      caption: 'askmydoc: RAG document Q&A. Upload, embeddings, retrieval, grounded answers.',
      date: '2026-12-20',
      type: 'projects',
      tags: ['AI', 'RAG', 'LLM'],
    },
    {
      id: 'project-mershy-os',
      cover: { kind: 'image', src: projectSlides['portfolio-site'][0] },
      gallery: projectGalleries['portfolio-site'],
      caption:
        'Mershy OS: Portfolio as an operating system. Liquid Glass, live wallpaper, Projects, Feeds, Terminal, Island.',
      date: '2026-12-20',
      type: 'projects',
      tags: ['React', 'TypeScript', 'Portfolio'],
    },
    {
      id: 'guide-terraform-docker-k8s',
      cover: { kind: 'image', src: '/assets/feeds/guides/01-terraform-docker-k8s.webp' },
      caption: 'Guides: Terraform state locking, Docker multi-stage builds, Kubernetes GitOps lab.',
      date: '2026-12-20',
      type: 'guides',
      tags: ['Terraform', 'Docker', 'Kubernetes'],
    },
  ],
  resume: resumeData,
  experience: experienceData,
  contactFormEndpoint: '',
  copy: {
    aboutMe: {
      greeting: "Hi, I'm {name}",
      skillsHeading: 'Skills',
      skillsGroupLabel: '{skillsHeading}: {heading}',
      toolsHeading: 'Tools',
      languagesHeading: 'Languages',
      avatarAlt: '{name} avatar',
      availabilityPattern: 'Open to Junior DevOps roles · {location}',
      footerExperience: '{experience} hands-on experience',
      footerFocus: 'Focus: {focus}',
      currentlyHeading: 'Currently',
      currentlyLearningLabel: 'Learning',
      latestProjectLabel: 'Latest project',
      inProgressLabel: 'In progress',
    },
    recruiterWidget: {
      label: 'Recruiter quick view',
      openToWork: 'Open to Junior DevOps roles',
      viewProjects: 'View Projects',
      avatarAlt: '{name} avatar',
    },
    carousel: {
      roleDescription: 'carousel',
      previousSlide: 'Previous image',
      nextSlide: 'Next image',
      counter: '{current} / {total}',
      slideAlt: '{caption} — image {current} of {total}',
    },
    projects: {
      heading: 'My Projects',
      subtitle: 'Selected work in DevOps, cloud, and full-stack — built, containerized, and deployed.',
      projectsCount: '{count} projects',
      filtersLabel: 'Filter projects',
      filterAll: 'All',
      filterAws: 'AWS',
      filterDevops: 'DevOps',
      filterAi: 'AI',
      filterEmpty: 'No projects in this category yet. Try another filter.',
      flagshipLabel: 'Flagship',
      statusLive: 'Live',
      statusInProgress: 'In progress',
      statusCaseStudy: 'Case study',
      emptyState: 'No projects yet. Add an entry to the content module and a card appears here.',
      githubLink: 'GitHub',
      liveDemoLink: 'Live demo',
      coverAlt: '{title} cover',
      galleryLabel: '{title} images',
      architectureCoverAlt: '{title} architecture cover',
      topicCoverAlt: '{title} topic cover',
      technologiesLabel: '{title} technologies',
      githubAriaLabel: 'GitHub repository for {title}',
      liveDemoAriaLabel: 'Live demo for {title}',
      backLabel: '← Back to projects',
      viewProjectLabel: 'View project: {title}',
      viewProjectButton: 'View project',
      detailLabel: '{title} project detail',
      overviewHeading: 'Overview',
      highlightsHeading: 'Highlights',
      architectureHeading: 'Architecture',
      architectureLabel: '{title} architecture',
      techStackHeading: 'Tech stack',
      viewLiveLink: 'View Live',
      viewLiveAriaLabel: 'View live site for {title}',
    },
    certifications: certificationsCopy,
    resume: resumeCopy,
    experience: experienceCopy,
    feeds: {
      feedPostsLabel: 'Feed posts',
      emptyState: 'No posts yet.',
      postsCount: '{count} posts',
      imageAltFallback: 'Feed post image',
      imageFallbackText: 'Feed',
      avatarAlt: '{name} avatar',
      likeLabel: 'Like post: {caption}',
      likedLabel: 'Liked post: {caption}',
      likeButton: 'Like',
      likedButton: 'Liked',
      shareLabel: 'Share post: {caption}',
      shareButton: 'Share',
      shareTitle: 'Post by {name}',
      shareTextFallback: 'Feed post from {date}',
      linkCopied: 'Link copied',
      shareCopyFailed: 'Could not copy the link',
      heartBurstLabel: 'Liked',
      loadingPosts: 'Loading more posts…',
      endOfFeed: "You're all caught up",
      carouselLabel: 'Post images: {caption}',
      filterGroupLabel: 'Filter posts',
      filters: { all: 'All', activities: 'Activities', guides: 'Guides', projects: 'Projects' },
      typeLabels: { activities: 'Activity', guides: 'Guide', projects: 'Project' },
      emptyFilterState: 'No posts in this filter yet.',
      tagsLabel: 'Tags',
      bookmarkLabel: 'Bookmark post: {caption}',
      bookmarkedLabel: 'Remove bookmark: {caption}',
      bookmarkButton: 'Bookmark',
      bookmarkedButton: 'Bookmarked',
      nextPostLabel: 'Up next: {caption}',
      loadMore: 'Load more posts',
      likesNote: 'Likes stay on this device.',
    },
    contact: {
      heading: 'Send a message',
      profileLabel: 'Profile and contact details',
      avatarAlt: '{name} avatar',
      openToWork: 'Open to work',
      focus: 'DevOps & Cloud',
      availability: 'Available for new opportunities',
      shortcutsLabel: 'Direct links',
      /** External shortcuts are buttons: the shared popover asks first. */
      shortcutHint: 'Opens after confirmation',
      emailShortcutLabel: 'Email',
      nameLabel: 'Name',
      namePlaceholder: 'Your name',
      emailLabel: 'Email',
      emailPlaceholder: 'you@example.com',
      subjectLabel: 'Subject',
      subjectPlaceholder: 'How can I help?',
      messageLabel: 'Message',
      messagePlaceholder: 'Tell me about your project, opportunity, or just say hello…',
      /** `{count}` / `{max}` are numbers; used for both counter hints. */
      counter: '{count} / {max}',
      counterLabel: '{field}: {count} of {max} characters',
      sendButton: 'Send message',
      sendingButton: 'Sending…',
      mailtoStatus:
        'Your mail app should open with the message addressed to {email} — just press send there to deliver it.',
      successStatus: "Message sent — thank you, I'll get back to you soon.",
      failureStatus: 'Could not send your message. Please try again — your text below is preserved.',
      validation: {
        name: 'Please enter your name.',
        email: 'Please enter a valid email address.',
        subject: 'Please keep the subject under {max} characters.',
        message: 'Please enter a message.',
      },
    },
    terminal: {
      prompt: 'mershy@bangkok:~$',
      inputLabel: 'Terminal input',
      outputLabel: 'Terminal output',
      // v4-05: fresh sessions print this banner + neofetchLines (replacing
      // the old welcomeLine); all strings live here, never in shell code.
      asciiArt: [
        '█...█ █████ ████. .████ █...█ █...█',
        '██.██ █.... █...█ █.... █...█ █...█',
        '█.█.█ ████. ████. .███. █████ .█.█.',
        '█...█ █.... █.█.. ....█ █...█ ..█..',
        '█...█ █████ █..█. ████. █...█ ..█..',
      ],
      helpLines: [
        'Available commands:',
        '  help                 show this help',
        '  about                about {name}',
        '  open <app>           open an app window',
        '  close <app>          close an app window',
        '  open resume|certifications   aliases for experience',
        '  ls                   list fake files and apps',
        '  cat about|skills|readme   print a file',
        '  projects             list projects',
        '  demoexam             open the demoexam project detail',
        '  socials              list social links',
        '  theme [dark|light]   report or set the theme',
        '  neofetch             portfolio readout',
        '  echo <text>          print text',
        '  history              command history',
        '  clear                clear the terminal',
        '  exit                 close the terminal',
        '  sudo                 try it',
      ],
      readmeLines: [
        'Portfolio README',
        'This is a simulated terminal running entirely in your browser.',
        'Try: about, projects, ls, cat skills, neofetch.',
        'No real commands are executed and no files are accessed.',
      ],
      sudoLine: 'Nice try — this visitor has no sudo privileges here. Permission denied (politely).',
      exitLine: 'logout',
      unknownLine: '{cmd}: command not found. Type "help" for available commands.',
      historyEmptyLine: '(no commands yet)',
      lsFilesLine: 'Files: {files}',
      lsAppsLine: 'Apps: {apps}',
      emailLine: 'Email: {email}',
      skillsLine: 'Skills: {skills}',
      toolsLine: 'Tools: {tools}',
      techLine: 'Tech: {tech}',
      openedLine: 'Opened {app}.',
      closedLine: 'Closed {app}.',
      usageOpenLine: 'Usage: open <app> — available apps: {apps}',
      usageCloseLine: 'Usage: close <app> — available apps: {apps}',
      unknownAppLine: ' (unknown app: {app})',
      usageCatLine: 'Usage: cat <file> — try: about, skills, readme (or type "help")',
      catUnknownLine: 'cat: {file}: no such file. Try: about, skills, readme',
      themeStateLine: 'Theme: {theme}',
      themeChangedLine: 'Theme set to {theme}.',
      themeUsageLine: 'Usage: theme [dark|light] — current theme: {theme}',
      neofetchLines: [
        '{userHost}',
        'OS: PortfolioOS web',
        'Host: {location}, Thailand',
        'Kernel: liquid-glass',
        'Shell: mershy-sh',
        'DE: Liquid Glass + wobbly motion',
        'Uptime: {uptime}',
        'Stack: Terraform · AWS · Docker · CI/CD',
        'Role: {role}',
      ],
      demoexamOpenedLine: 'Opened {project} project detail.',
    },
    island: {
      dateLocale: 'en',
      pillLabel: '{clock} — Island',
      panelLabel: 'Island',
      calendarHeading: 'Calendar',
      expandCalendarLabel: 'Show month view',
      collapseCalendarLabel: 'Show week view',
      previousMonthLabel: 'Previous month',
      nextMonthLabel: 'Next month',
      weatherHeading: 'Bangkok weather',
      weatherLoading: 'Loading Bangkok weather…',
      weatherPlaceholderTemp: '32°',
      weatherPlaceholderCondition: 'Partly cloudy',
      weatherPlaceholderHigh: '34°',
      weatherPlaceholderLow: '26°',
      weatherHigh: 'H {temp}',
      weatherLow: 'L {temp}',
      weatherCodes: {
        clear: 'Clear sky',
        partlyCloudy: 'Partly cloudy',
        overcast: 'Overcast',
        fog: 'Foggy',
        drizzle: 'Drizzle',
        rain: 'Rainy',
        rainShowers: 'Rain showers',
        snow: 'Snowy',
        thunderstorm: 'Thunderstorms',
        unknown: 'Unknown conditions',
      },
      activitiesHeading: 'Activities',
      activityFeedLabel: 'Feed post: {title}',
      activityProjectLabel: 'Project: {title}',
      activityExperienceLabel: 'Experience: {title}',
      nowHeading: 'Now',
      currentlyLearningHeading: 'Currently learning',
      latestProjectHeading: 'Latest project',
      currentlyLearningAria: 'Currently learning {title}',
      latestProjectAria: 'Latest project {title}',
      inProgressLabel: 'In progress',
    },
    confirmPopover: {
      titleVisit: 'Open {label}?',
      bodyVisit: 'This opens {destination} in a new tab.',
      cancel: 'Cancel',
      visit: 'Open link',
      socialAriaLabel: '{label} (dock)',
      desktopSocialAriaLabel: '{label} (desktop)',
    },
    shell: {
      bootSkipHint: 'Click or press any key to skip',
      bootSkipLabel: 'Skip boot sequence',
      bootLines: [
        '[ OK ] Portfolio kernel {version} starting',
        '[ OK ] Mounted content for {name}',
        '[ OK ] Started window manager',
        '[ OK ] Restoring About Me window',
        '[ OK ] Reached desktop target',
      ],
      shutdownLines: [
        '[ OK ] Stopping window manager',
        '[ OK ] Closing open windows',
        '[ OK ] Unmounting portfolio content',
        '[ OK ] Powering off',
      ],
      shutdownLabel: 'Shutting down',
      powerOnLabel: 'Power on — restart portfolio',
      powerOnHint: 'Click to power on',
      menuAboutItem: 'About This Portfolio',
      menuRestartItem: 'Restart…',
      menuShutdownItem: 'Shut Down…',
      menuLockItem: 'Lock',
      lockUnlockLabel: 'Unlock',
      lockRolePattern: '{role} · 📍 {location}',
      lockAvailabilityPattern: 'Open to Junior DevOps roles',
      lockMotto: 'Build anyway.',
      lockDatePattern: '{weekday}, {month} {day}',
      switchToLight: 'Switch to light',
      switchToDark: 'Switch to dark',
      aboutDialogHeading: 'About This Portfolio',
      versionLabel: 'Version {version}',
      okButton: 'OK',
      spotlightPlaceholder: 'Search apps…',
      spotlightNoResults: 'No results',
      activitiesButton: 'Activities',
      activitiesEmptyState: 'No open windows',
      activitiesPreviewLabel: 'Show {title} window',
      mobileHomeButton: 'Home',
      mobileBackToHomeTitle: 'Back to home screen',
      osBrand: 'Mershy OS',
      osMenuLabel: 'Mershy OS menu',
      osMenuItemsLabel: 'Mershy OS menu items',
      clockFormat: '{weekday} {day} {month} {time}',
      dockLabel: 'Dock',
      dockHomeLabel: 'Home screen (dock)',
      dockAppLabel: '{title} (dock)',
      desktopIconsLabel: 'Desktop icons',
      desktopSocialsLabel: 'Desktop social links',
      openAppLabel: 'Open {title}',
      windowCloseLabel: 'Close {title} window',
      windowMinimizeLabel: 'Minimize {title} window',
      windowMaximizeLabel: 'Maximize {title} window',
      windowRestoreLabel: 'Restore {title} window',
      spotlightSearchLabel: 'Spotlight search',
      spotlightOpenLabel: 'Open Spotlight',
      spotlightSearchAppsLabel: 'Search apps',
      spotlightAppsLabel: 'Apps',
      mobileHomeScreenLabel: 'Home screen apps',
      mobileCloseSheetLabel: 'Close {title} sheet',
      closeAboutDialogLabel: 'Close About dialog',
      toggleThemeLabel: 'Toggle theme',
    },
  },
};

export function isWellFormedUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' || url.protocol === 'mailto:';
  } catch {
    return false;
  }
}

/**
 * Render-time href guard (P1 hardening): returns the trimmed URL only when
 * it is an absolute http/https/mailto URL or a root-relative path (never
 * protocol-relative `//…`, never `javascript:`/`data:`). Undefined means
 * "do not render this as a link" — callers fall back to a button/disabled
 * state. Content stays the source of truth; this is defence in depth if a
 * future CMS/hostile edit supplies a dangerous scheme.
 */
export function safeHref(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  return isWellFormedUrl(trimmed) ? trimmed : undefined;
}

/**
 * Honest status for display (v5-parity): a project is only ever shown as Live
 * when it actually supplies a well-formed live URL. A declared `live` status
 * with no URL degrades to Case study, so the badge can never overclaim.
 */
export function resolveProjectStatus(project: Pick<Project, 'status' | 'liveUrl'>): ProjectStatus {
  return project.status === 'live' && !safeHref(project.liveUrl) ? 'case-study' : project.status;
}

/** Flattened, de-duplicated skill names across all groups (terminal/count consumers). */
export function flattenSkillGroups(groups: SkillGroup[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const g of groups) {
    for (const s of g.skills) {
      if (!seen.has(s)) {
        seen.add(s);
        out.push(s);
      }
    }
  }
  return out;
}

/**
 * Latest feed posts (v4 code-review): content stores posts newest-first,
 * so the latest N are the FIRST N stored entries, in stored order.
 */
export function getLatestFeedPosts(c: PortfolioContent, n: number): FeedPost[] {
  return c.feedPosts.slice(0, Math.max(0, n));
}

/** One island activity row derivation (typed; panel renders, never derives). */
export type IslandActivity =
  | { kind: 'feed'; appId: 'feeds'; post: FeedPost }
  | { kind: 'experience'; appId: 'experience'; entry: ResumeExperience }
  | { kind: 'project'; appId: 'projects'; project: Project };

/**
 * What Mershy is currently learning (v5-11): the first certification still in
 * progress, derived from content so the Island and recruiter widget never
 * invent a learning topic. Null when no certification is in progress.
 */
export function getCurrentlyLearning(c: PortfolioContent): Certification | null {
  return c.experience.certifications.find((cert) => cert.inProgress) ?? null;
}

/**
 * The lead project in showcase order (v5-11): `content.projects` is an
 * ordered showcase list with the flagship first, so this is deliberately
 * the FIRST entry, not a date-derived "latest". Null when no projects exist.
 * Callers label it from copy; the derivation itself stays honest.
 */
export function getShowcaseLeadProject(c: PortfolioContent): Project | null {
  return c.projects[0] ?? null;
}

/**
 * Island activities in display order: latest 3 feed posts (newest-first),
 * the first experience entry (when present), then ALL projects. The panel
 * consumes this output only — no content deep-indexing in the component.
 */
export function getIslandActivities(c: PortfolioContent): IslandActivity[] {
  const activities: IslandActivity[] = getLatestFeedPosts(c, 3).map((post) => ({
    kind: 'feed' as const,
    appId: 'feeds' as const,
    post,
  }));
  const entry = c.experience.experience[0];
  if (entry) activities.push({ kind: 'experience', appId: 'experience', entry });
  for (const project of c.projects) {
    activities.push({ kind: 'project', appId: 'projects', project });
  }
  return activities;
}

/** Every asset path referenced by the content, for contract checks. */
export function assetPaths(c: PortfolioContent = content): string[] {
  // De-duplicated: shared project/feed slides (and any other repeated path)
  // appear exactly once, in first-reference order.
  return [
    ...new Set([
      c.identity.avatarPath,
      c.identity.avatar3dPath,
      c.identity.faviconPath,
      c.identity.wallpaperDayPath,
      c.identity.wallpaperNightPath,
      c.identity.resumePath,
      ...c.projects.flatMap((p) => [
        ...(p.thumbnailPath ? [p.thumbnailPath] : []),
        ...(p.gallery ?? []),
      ]),
      ...c.feedPosts.flatMap((f) => [
        ...(f.cover.kind === 'image' ? [f.cover.src] : []),
        ...(f.gallery ?? []),
      ]),
    ]),
  ];
}
