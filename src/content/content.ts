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

export interface Project {
  id: string;
  title: string;
  description: string;
  thumbnailPath: string;
  technologies: string[];
  githubUrl?: string;
  liveUrl?: string;
  /** Detail-document fields (v3 ticket 04, additive). Missing/empty = section omitted. */
  overview?: string;
  highlights?: string[];
  architecture?: ProjectArchitectureStep[];
}

export interface Certification {
  id: string;
  title: string;
  issuer: string;
  /** ISO calendar date (YYYY-MM-DD); formatted for display at render. */
  date: string;
  credentialUrl?: string;
  /** True while the certification is still in progress (v4-03 rendering:
   *  progress pill, no verify action). Absent = earned. */
  inProgress?: boolean;
}

export interface FeedPost {
  id: string;
  imagePath: string;
  caption: string;
  date: string;
  /** Base like count from content; the viewer's own like adds 1 on top. */
  likes: number;
}

export interface Identity {
  name: string;
  role: string;
  tagline: string;
  bio: string[];
  avatarInitials: string;
  avatarPath: string;
  faviconPath: string;
  wallpaperPath: string;
  resumePath: string;
  email: string;
  skills: string[];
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
  downloadPdf: string;
  summaryHeading: string;
  experienceHeading: string;
  educationHeading: string;
  skillsHeading: string;
  certificationsHeading: string;
  certificationsEmptyState: string;
  earnedLabel: string;
  /** Pill label for a certification that is still in progress (v4-03). */
  inProgressLabel: string;
  verifyLink: string;
  verifyAriaLabel: string;
}

/**
 * Visible UI copy for every window/shell component (additive, code-review #2):
 * components render these strings instead of hard-coding sentences/labels.
 * `{placeholder}` tokens are substituted at render time.
 */
export interface UiCopy {
  aboutMe: { skillsHeading: string; toolsHeading: string; avatarAlt: string };
  projects: {
    emptyState: string;
    githubLink: string;
    liveDemoLink: string;
    coverAlt: string;
    technologiesLabel: string;
    githubAriaLabel: string;
    liveDemoAriaLabel: string;
    /** Project-detail document copy (v3 ticket 04). */
    backLabel: string;
    viewProjectLabel: string;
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
    shareLabel: string;
    shareButton: string;
    shareTitle: string;
    shareTextFallback: string;
    linkCopied: string;
    shareCopyFailed: string;
    heartBurstLabel: string;
    loadingPosts: string;
    endOfFeed: string;
  };
  contact: {
    heading: string;
    emailIntroPrefix: string;
    emailIntroSuffix: string;
    emailShortcutLabel: string;
    nameLabel: string;
    emailLabel: string;
    messageLabel: string;
    sendButton: string;
    sendingButton: string;
    mailtoStatus: string;
    successStatus: string;
    failureStatus: string;
    validation: { name: string; email: string; message: string };
  };
  terminal: {
    prompt: string;
    inputLabel: string;
    outputLabel: string;
    welcomeLine: string;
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
  };
  island: {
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
  };
  confirmPopover: {
    /** Confirm-visit title template; `{label}` = social/project label. */
    titleVisit: string;
    /** Confirm-visit body template; `{destination}` = destination URL/text. */
    bodyVisit: string;
    cancel: string;
    visit: string;
    unavailableTitle: string;
    unavailableBody: string;
    unavailableDismiss: string;
    /** Dock social accessible-name template; `{label}` = social label. */
    socialAriaLabel: string;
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
    appleMenuLabel: string;
    appleMenuItemsLabel: string;
    dockLabel: string;
    dockHomeLabel: string;
    /** Dock app accessible-name template; `{title}` = app title. */
    dockAppLabel: string;
    desktopIconsLabel: string;
    /** Open-app accessible-name template (desktop icons / mobile grid); `{title}` = app title. */
    openAppLabel: string;
    /** Window control accessible-name templates; `{title}` = app title. */
    windowCloseLabel: string;
    windowMinimizeLabel: string;
    windowMaximizeLabel: string;
    windowRestoreLabel: string;
    spotlightSearchLabel: string;
    spotlightSearchAppsLabel: string;
    spotlightAppsLabel: string;
    mobileHomeScreenLabel: string;
    /** Mobile sheet close accessible-name template; `{title}` = app title. */
    mobileCloseSheetLabel: string;
    closeAboutDialogLabel: string;
    toggleThemeLabel: string;
  };
}

export interface PortfolioContent {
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
const certificationsData: Certification[] = [
    {
      id: 'cert-aws-cloud-practitioner',
      title: 'AWS Certified Cloud Practitioner',
      issuer: 'Amazon Web Services',
      date: '2024-03-14',
      credentialUrl: 'https://example.com/credentials/aws-cloud-practitioner',
    },
    {
      id: 'cert-meta-frontend',
      title: 'Meta Front-End Developer Professional Certificate',
      issuer: 'Meta',
      date: '2023-09-22',
      credentialUrl: 'https://example.com/credentials/meta-frontend',
    },
    {
      id: 'cert-google-ux',
      title: 'Google UX Design Professional Certificate',
      issuer: 'Google',
      date: '2022-11-05',
      // No credentialUrl: the card renders without a verify link (graceful omission).
    },
  ];
const resumeData: ResumeContent = {
    summary:
      'Software engineer with six years of experience building interactive web products, design systems, and developer tooling — from playful browser experiences to realtime collaboration surfaces.',
    experience: [
      {
        id: 'exp-senior-software-engineer',
        role: 'Senior Software Engineer',
        organization: 'Example Studio',
        period: '2023 — Present',
        location: 'Remote',
        highlights: [
          'Led the front-end build of a macOS-style portfolio shell with draggable glass windows and a magnifying dock.',
          'Cut median page interaction latency by wiring code-splitting and virtualised lists into the design system.',
        ],
      },
      {
        id: 'exp-frontend-developer',
        role: 'Frontend Developer',
        organization: 'Example Labs',
        period: '2020 — 2023',
        location: 'Bangkok, Thailand',
        highlights: [
          'Shipped a realtime kanban board with offline-first sync and keyboard-first navigation.',
          'Built accessible component primitives (focus rings, reduced-motion support) adopted across three products.',
        ],
      },
    ],
    education: [
      {
        id: 'edu-bsc-computer-science',
        institution: 'Example University',
        qualification: 'B.Sc. Computer Science',
        period: '2016 — 2020',
        details: 'First-class honours; thesis on playful interaction patterns in web interfaces.',
      },
    ],
  };
const experienceData: ExperienceContent = { ...resumeData, certifications: certificationsData };

const certificationsCopy = {
      emptyState: 'No certifications yet. Add an entry to the content module and a card appears here.',
      earnedLabel: 'Earned',
      verifyLink: 'Verify credential',
      verifyAriaLabel: 'Verify {title} credential',
    };
const resumeCopy = {
      downloadPdf: 'Download PDF',
      summaryHeading: 'Summary',
      experienceHeading: 'Experience',
      educationHeading: 'Education',
      skillsHeading: 'Skills',
    };
const experienceCopy: ExperienceCopy = {
  downloadPdf: resumeCopy.downloadPdf,
  summaryHeading: resumeCopy.summaryHeading,
  experienceHeading: resumeCopy.experienceHeading,
  educationHeading: resumeCopy.educationHeading,
  skillsHeading: resumeCopy.skillsHeading,
  certificationsHeading: 'Certifications',
  certificationsEmptyState: certificationsCopy.emptyState,
  earnedLabel: certificationsCopy.earnedLabel,
  inProgressLabel: 'In progress',
  verifyLink: certificationsCopy.verifyLink,
  verifyAriaLabel: certificationsCopy.verifyAriaLabel,
};

/**
 * Single typed content source. Swap values / asset files at the fixed paths
 * below to personalise the site — no component code should hard-code copy.
 */
export const content: PortfolioContent = {
  version: '1.0.0',
  identity: {
    name: 'Alex Morgan',
    role: 'Software Engineer',
    tagline: 'Building playful, human-centred software for the web.',
    bio: [
      'Alex is a software engineer who enjoys turning fuzzy ideas into fast, friendly products. Recent work spans interactive web experiences, design systems, and developer tooling.',
      'This bio is realistic placeholder copy: replace it in src/content/content.ts with your real story, and swap the avatar at public/assets/avatar.svg for a photo.',
    ],
    avatarInitials: 'AM',
    avatarPath: '/assets/avatar.svg',
    faviconPath: '/assets/favicon.svg',
    wallpaperPath: '/assets/wallpaper.svg',
    resumePath: '/assets/resume.pdf',
    email: 'hello@alexmorgan.example',
    skills: ['TypeScript', 'React', 'Node.js', 'CSS architecture', 'Testing', 'Accessibility'],
    tools: ['Vite', 'Tailwind CSS', 'Framer Motion', 'Git', 'VS Code', 'Figma'],
    socials: [
      { id: 'github', label: 'GitHub', url: 'https://github.com/alex-morgan' },
      { id: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/in/alex-morgan' },
      { id: 'twitter', label: 'Twitter / X', url: 'https://x.com/alexmorgan_dev' },
      { id: 'email', label: 'Email', url: 'mailto:hello@alexmorgan.example' },
    ],
  },
  projects: [
    {
      id: 'project-desktop-os',
      title: 'Desktop OS Portfolio',
      description: 'A macOS-style portfolio with draggable glass windows, a magnifying dock, and a boot splash — this very site.',
      thumbnailPath: '/assets/project-1.svg',
      technologies: ['React', 'TypeScript', 'Framer Motion'],
      githubUrl: 'https://github.com/alex-morgan/desktop-os-portfolio',
      overview:
        'A macOS-style portfolio shell rendered entirely in the browser: draggable glass windows, a magnifying dock, a boot splash, and a working terminal. This very site is the demo — every window, shortcut, and animation runs on the stack below with no backend.',
      highlights: [
        'Draggable, focusable glass windows with genie minimize and fade close, managed by a small window-manager state machine.',
        'A motion-value driven dock whose magnification follows the cursor without re-rendering on pointermove.',
        'Reduced-motion and low-power paths that keep the identical layout with animation disabled.',
      ],
      architecture: [
        { title: 'Content module', description: 'All copy, project data, and asset paths live in one typed content module; components render from data only.', tech: 'TypeScript' },
        { title: 'Window manager', description: 'A reducer owns open/minimized/closed state, z-order, focus, and geometry for every app window.', tech: 'React' },
        { title: 'Motion layer', description: 'Shared springs and origin transforms drive launch, minimize travel, and dock magnification.', tech: 'Framer Motion' },
        { title: 'Static deploy', description: 'The shell builds to plain HTML, CSS, and JS served as static assets — no server required.' },
      ],
    },
    {
      id: 'project-task-board',
      title: 'Realtime Task Board',
      description: 'A collaborative kanban board with offline-first sync and keyboard-first navigation.',
      thumbnailPath: '/assets/project-2.svg',
      technologies: ['React', 'Node.js', 'WebSockets'],
      githubUrl: 'https://github.com/alex-morgan/task-board',
      liveUrl: 'https://example.com/task-board',
      overview:
        'A collaborative kanban board where several people can drag cards at the same time. Changes sync in realtime, the board keeps working offline and merges edits on reconnect, and every action is reachable from the keyboard.',
      highlights: [
        'Realtime multi-user editing with presence indicators and no refresh.',
        'Offline-first storage with a conflict-light merge when reconnecting.',
        'Keyboard-first navigation: move cards and columns without touching the mouse.',
      ],
      architecture: [
        { title: 'Client store', description: 'Board state lives in a local store that applies edits instantly and queues them for sync.', tech: 'React' },
        { title: 'Realtime channel', description: 'A websocket connection broadcasts card moves and column changes to every open client.', tech: 'WebSockets' },
        { title: 'Sync server', description: 'The server orders operations, persists the board, and replays missed events to reconnecting clients.', tech: 'Node.js' },
        { title: 'Offline queue', description: 'Edits made offline are replayed in order on reconnect; the UI never blocks on the network.' },
      ],
    },
    {
      id: 'project-design-system',
      title: 'Glass Design System',
      description: 'A small component library of frosted-glass surfaces, tokens, and spring-motion primitives.',
      thumbnailPath: '/assets/project-3.svg',
      technologies: ['TypeScript', 'Tailwind CSS', 'Storybook'],
      githubUrl: 'https://github.com/alex-morgan/glass-design-system',
      overview:
        'A small component library of frosted-glass surfaces, design tokens, and spring-motion primitives. It packages the visual language behind this portfolio so other pages can reuse the same depth, rings, and motion with a single import.',
      highlights: [
        'Token-driven glass surfaces that adapt to light and dark themes automatically.',
        'Spring-motion primitives with reduced-motion fallbacks built in.',
        'Every component documented and explorable in an interactive storybook.',
      ],
      architecture: [
        { title: 'Design tokens', description: 'Color, radius, ring, and shadow values are defined once as tokens and referenced by every component.', tech: 'Tailwind CSS' },
        { title: 'Component primitives', description: 'Glass panels, tiles, and popovers compose the tokens into accessible, theme-aware surfaces.', tech: 'React' },
        { title: 'Motion primitives', description: 'Spring presets and origin-transform helpers give launches and popovers a consistent feel.', tech: 'Framer Motion' },
        { title: 'Storybook', description: 'Each primitive ships with live examples so consumers can copy the exact composition.' },
      ],
    },
    {
      id: 'project-a11y-audit',
      title: 'Accessibility Audit Toolkit',
      description: 'A lightweight toolkit that scores pages against common accessibility checks and explains each fix in plain language.',
      thumbnailPath: '/assets/project-4.svg',
      technologies: ['TypeScript', 'Accessibility', 'CLI'],
      // No githubUrl: detail GitHub button shows the unavailable popover.
      liveUrl: 'https://example.com/a11y-audit-toolkit',
      overview:
        'A lightweight command-line toolkit that scores pages against common accessibility checks — contrast, focus order, labels, landmarks — and explains every finding in plain language with a suggested fix.',
      highlights: [
        'Scores pages against a dozen common accessibility checks in one run.',
        'Each finding is explained in plain language with a concrete fix.',
        'Runs as a fast CLI that fits into existing build scripts.',
      ],
      architecture: [
        { title: 'Page loader', description: 'Fetches and parses the target page into a lightweight document model.', tech: 'Node.js' },
        { title: 'Check engine', description: 'Each accessibility rule inspects the model and emits findings with severity and guidance.', tech: 'TypeScript' },
        { title: 'Reporter', description: 'Findings are grouped into a readable summary, with per-fix explanations for every issue.' },
      ],
    },
  ],
  certifications: certificationsData,
  feedPosts: [
    {
      id: 'feed-workspace-refresh',
      imagePath: '/assets/feed-1.svg',
      caption: 'Refreshed the home workspace — new desk setup, same bottomless coffee.',
      date: '2025-11-02',
      likes: 128,
    },
    {
      id: 'feed-shipped-v2',
      imagePath: '/assets/feed-2.svg',
      caption: 'Shipped v2 of the task board: offline sync finally feels instant.',
      date: '2025-09-18',
      likes: 84,
    },
    {
      id: 'feed-conference',
      imagePath: '/assets/feed-3.svg',
      caption: 'Notes from a weekend web conference — the glassmorphism talks were a highlight.',
      date: '2025-07-27',
      likes: 46,
    },
    {
      id: 'feed-weekend-trail',
      imagePath: '/assets/feed-4.svg',
      caption: 'Weekend trail reset — no screens above the tree line, just a notebook and cold air.',
      date: '2025-06-21',
      likes: 58,
    },
    {
      id: 'feed-studio-session',
      imagePath: '/assets/feed-5.svg',
      caption: 'Studio session sketching the next interface round. Paper first, pixels second.',
      date: '2025-05-17',
      likes: 91,
    },
    {
      id: 'feed-city-lights',
      imagePath: '/assets/feed-6.svg',
      caption: 'City lights from the evening walk home — the skyline makes a good palette study.',
      date: '2025-04-09',
      likes: 17,
    },
    {
      id: 'feed-workshop-day',
      imagePath: '/assets/feed-7.svg',
      caption: 'Led a hands-on workshop on accessible front-end patterns today. Great questions all round.',
      date: '2025-03-02',
      likes: 73,
    },
    {
      id: 'feed-morning-routine',
      imagePath: '/assets/feed-8.svg',
      caption: 'New morning routine: sketchbook, espresso, then ninety focused minutes before messages.',
      date: '2025-02-08',
      likes: 26,
    },
    {
      id: 'feed-year-kickoff',
      imagePath: '/assets/feed-9.svg',
      caption: 'Year kickoff: three goals pinned above the desk — ship, teach, and keep it playful.',
      date: '2025-01-12',
      likes: 0,
    },
  ],
  resume: resumeData,
  experience: experienceData,
  contactFormEndpoint: '',
  copy: {
    aboutMe: {
      skillsHeading: 'Skills',
      toolsHeading: 'Tools',
      avatarAlt: '{name} avatar',
    },
    projects: {
      emptyState: 'No projects yet. Add an entry to the content module and a card appears here.',
      githubLink: 'GitHub',
      liveDemoLink: 'Live demo',
      coverAlt: '{title} cover',
      technologiesLabel: '{title} technologies',
      githubAriaLabel: 'GitHub repository for {title}',
      liveDemoAriaLabel: 'Live demo for {title}',
      backLabel: '← Back to projects',
      viewProjectLabel: 'View project: {title}',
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
      shareLabel: 'Share post: {caption}',
      shareButton: 'Share',
      shareTitle: 'Post by {name}',
      shareTextFallback: 'Feed post from {date}',
      linkCopied: 'Link copied',
      shareCopyFailed: 'Could not copy the link',
      heartBurstLabel: 'Liked',
      loadingPosts: 'Loading more posts…',
      endOfFeed: "You're all caught up",
    },
    contact: {
      heading: 'Get in touch',
      emailIntroPrefix: 'Email me at',
      emailIntroSuffix: ', reach out via a social shortcut, or send a message below.',
      emailShortcutLabel: 'Email',
      nameLabel: 'Name',
      emailLabel: 'Email',
      messageLabel: 'Message',
      sendButton: 'Send message',
      sendingButton: 'Sending…',
      mailtoStatus:
        'Your mail app should open with the message addressed to {email} — just press send there to deliver it.',
      successStatus: "Message sent — thank you, I'll get back to you soon.",
      failureStatus: 'Could not send your message. Please try again — your text below is preserved.',
      validation: {
        name: 'Please enter your name.',
        email: 'Please enter a valid email address.',
        message: 'Please enter a message.',
      },
    },
    terminal: {
      prompt: 'visitor@portfolio:~$',
      inputLabel: 'Terminal input',
      outputLabel: 'Terminal output',
      welcomeLine: 'Welcome to the {name} portfolio terminal — type "help" for commands.',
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
        '{name} ({role})',
        'OS: PortfolioOS {version}',
        'Theme: {theme}',
        'Projects: {projects}',
        'Skills: {skills}',
        'Email: {email}',
      ],
    },
    island: {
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
    },
    confirmPopover: {
      titleVisit: 'Visit {label}?',
      bodyVisit: 'This opens {destination} in a new tab.',
      cancel: 'Cancel',
      visit: 'Visit',
      unavailableTitle: "Sorry, this link isn't available yet",
      unavailableBody: "This link isn't available yet — please check back later.",
      unavailableDismiss: 'OK',
      socialAriaLabel: '{label} (dock)',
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
      appleMenuLabel: 'Apple menu',
      appleMenuItemsLabel: 'Apple menu items',
      dockLabel: 'Dock',
      dockHomeLabel: 'Home screen (dock)',
      dockAppLabel: '{title} (dock)',
      desktopIconsLabel: 'Desktop icons',
      openAppLabel: 'Open {title}',
      windowCloseLabel: 'Close {title} window',
      windowMinimizeLabel: 'Minimize {title} window',
      windowMaximizeLabel: 'Maximize {title} window',
      windowRestoreLabel: 'Restore {title} window',
      spotlightSearchLabel: 'Spotlight search',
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

/** Every asset path referenced by the content, for contract checks. */
export function assetPaths(c: PortfolioContent = content): string[] {
  return [
    c.identity.avatarPath,
    c.identity.faviconPath,
    c.identity.wallpaperPath,
    c.identity.resumePath,
    ...c.projects.map((p) => p.thumbnailPath),
    ...c.feedPosts.map((f) => f.imagePath),
  ];
}
