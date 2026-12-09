import type { ComponentType } from 'react';
import { Award, Briefcase, Camera, FileText, Mail, Terminal, User, type LucideIcon } from 'lucide-react';
import { AboutMeWindow } from './AboutMeWindow';
import { ProjectsWindow } from './ProjectsWindow';
import { CertificationsWindow } from './CertificationsWindow';
import { FeedsWindow } from './FeedsWindow';
import { ResumeWindow } from './ResumeWindow';
import { ContactWindow } from './ContactWindow';
import { TerminalWindow } from './TerminalWindow';

/** Closed set of the portfolio apps; adding an app extends this union. */
export type AppId = 'about-me' | 'projects' | 'feeds' | 'certifications' | 'resume' | 'contact' | 'terminal';

export interface AppEntry {
  id: AppId;
  title: string;
  /** Lucide app glyph rendered on glass tiles (dock/mobile/Spotlight) and as the folder badge. */
  icon: LucideIcon;
  /** Tailwind gradient classes for the glass icon tile. */
  gradient: string;
  windowPath: string;
  /** Window (desktop) / sheet (mobile) content component for this app. */
  Window: ComponentType;
}

/**
 * Single app registry (code-review #1): desktop icons, dock, mobile home
 * screen, Spotlight, desktop windows and mobile sheets all render from here.
 * Adding an app touches this registry (+ its content component) only.
 */
export const APPS: AppEntry[] = [
  { id: 'about-me', title: 'About Me', icon: User, gradient: 'from-indigo-400 to-pink-400', windowPath: '~/about-me', Window: AboutMeWindow },
  { id: 'projects', title: 'Projects', icon: Briefcase, gradient: 'from-sky-400 to-indigo-500', windowPath: '~/projects', Window: ProjectsWindow },
  { id: 'feeds', title: 'Feeds', icon: Camera, gradient: 'from-fuchsia-400 to-rose-400', windowPath: '~/feeds', Window: FeedsWindow },
  { id: 'certifications', title: 'Certifications', icon: Award, gradient: 'from-amber-400 to-orange-500', windowPath: '~/certifications', Window: CertificationsWindow },
  { id: 'resume', title: 'Resume', icon: FileText, gradient: 'from-emerald-400 to-teal-500', windowPath: '~/resume', Window: ResumeWindow },
  { id: 'contact', title: 'Contact', icon: Mail, gradient: 'from-violet-400 to-purple-600', windowPath: '~/contact', Window: ContactWindow },
  // Placeholder glyph/gradient; final Terminal icon design is owned by ticket 05.
  { id: 'terminal', title: 'Terminal', icon: Terminal, gradient: 'from-neutral-800 to-black', windowPath: '~/terminal', Window: TerminalWindow },
];

export const APP_IDS: AppId[] = APPS.map((a) => a.id);

export function appById(id: string): AppEntry | undefined {
  return APPS.find((a) => a.id === id);
}
