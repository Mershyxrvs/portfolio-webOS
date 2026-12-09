export interface SocialLink {
  id: string;
  label: string;
  url: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  thumbnailPath: string;
  technologies: string[];
  githubUrl?: string;
  liveUrl?: string;
}

export interface Certification {
  id: string;
  title: string;
  issuer: string;
  /** ISO calendar date (YYYY-MM-DD); formatted for display at render. */
  date: string;
  credentialUrl?: string;
}

export interface FeedPost {
  id: string;
  imagePath: string;
  caption: string;
  date: string;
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

export interface PortfolioContent {
  /** Portfolio version shown in the About dialog (additive, ticket 06). */
  version: string;
  identity: Identity;
  projects: Project[];
  certifications: Certification[];
  feedPosts: FeedPost[];
  resume: ResumeContent;
  /** Optional form-service endpoint (e.g. Formspree). Empty = mailto fallback. */
  contactFormEndpoint: string;
}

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
    },
    {
      id: 'project-task-board',
      title: 'Realtime Task Board',
      description: 'A collaborative kanban board with offline-first sync and keyboard-first navigation.',
      thumbnailPath: '/assets/project-2.svg',
      technologies: ['React', 'Node.js', 'WebSockets'],
      githubUrl: 'https://github.com/alex-morgan/task-board',
      liveUrl: 'https://example.com/task-board',
    },
    {
      id: 'project-design-system',
      title: 'Glass Design System',
      description: 'A small component library of frosted-glass surfaces, tokens, and spring-motion primitives.',
      thumbnailPath: '/assets/project-3.svg',
      technologies: ['TypeScript', 'Tailwind CSS', 'Storybook'],
      githubUrl: 'https://github.com/alex-morgan/glass-design-system',
    },
    {
      id: 'project-a11y-audit',
      title: 'Accessibility Audit Toolkit',
      description: 'A lightweight toolkit that scores pages against common accessibility checks and explains each fix in plain language.',
      thumbnailPath: '/assets/project-4.svg',
      technologies: ['TypeScript', 'Accessibility', 'CLI'],
      // No githubUrl: the card renders only the live-demo link (graceful omission).
      liveUrl: 'https://example.com/a11y-audit-toolkit',
    },
  ],
  certifications: [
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
  ],
  feedPosts: [
    {
      id: 'feed-workspace-refresh',
      imagePath: '/assets/feed-1.svg',
      caption: 'Refreshed the home workspace — new desk setup, same bottomless coffee.',
      date: '2025-11-02',
    },
    {
      id: 'feed-shipped-v2',
      imagePath: '/assets/feed-2.svg',
      caption: 'Shipped v2 of the task board: offline sync finally feels instant.',
      date: '2025-09-18',
    },
    {
      id: 'feed-conference',
      imagePath: '/assets/feed-3.svg',
      caption: 'Notes from a weekend web conference — the glassmorphism talks were a highlight.',
      date: '2025-07-27',
    },
  ],
  resume: {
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
  },
  contactFormEndpoint: '',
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
