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
  /** Tailwind gradient classes for the squircle icon tile (v2-05 icon map). */
  gradient: string;
  /**
   * Glyph tone on the tile/badge. Defaults to white; Terminal opts into
   * green for its near-black `>_` treatment. One-entry registry tweak.
   */
  glyphTone?: 'white' | 'green';
  windowPath: string;
  /** Window (desktop) / sheet (mobile) content component for this app. */
  Window: ComponentType;
}

/**
 * Single app registry (code-review #1): desktop icons, dock, mobile home
 * screen, Spotlight, desktop windows and mobile sheets all render from here.
 * Adding an app touches this registry (+ its content component) only.
 */
// v2-05 icon map: one entry per app — tweak gradient/glyph/tone here only.
// About blue, Projects violet, Feeds pink/orange, Certifications gold/amber,
// Resume slate/doc, Contact green, Terminal near-black with green `>_`.
export const APPS: AppEntry[] = [
  { id: 'about-me', title: 'About Me', icon: User, gradient: 'from-blue-400 to-blue-600', windowPath: '~/about-me', Window: AboutMeWindow },
  { id: 'projects', title: 'Projects', icon: Briefcase, gradient: 'from-violet-400 to-purple-600', windowPath: '~/projects', Window: ProjectsWindow },
  { id: 'feeds', title: 'Feeds', icon: Camera, gradient: 'from-pink-400 to-orange-400', windowPath: '~/feeds', Window: FeedsWindow },
  { id: 'certifications', title: 'Certifications', icon: Award, gradient: 'from-amber-400 to-amber-600', windowPath: '~/certifications', Window: CertificationsWindow },
  { id: 'resume', title: 'Resume', icon: FileText, gradient: 'from-slate-400 to-slate-600', windowPath: '~/resume', Window: ResumeWindow },
  { id: 'contact', title: 'Contact', icon: Mail, gradient: 'from-green-400 to-emerald-600', windowPath: '~/contact', Window: ContactWindow },
  { id: 'terminal', title: 'Terminal', icon: Terminal, gradient: 'from-neutral-800 to-black', glyphTone: 'green', windowPath: '~/terminal', Window: TerminalWindow },
];

export const APP_IDS: AppId[] = APPS.map((a) => a.id);

export function appById(id: string): AppEntry | undefined {
  return APPS.find((a) => a.id === id);
}
