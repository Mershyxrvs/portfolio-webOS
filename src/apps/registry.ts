export interface AppEntry {
  id: string;
  title: string;
  /** Short glyph shown in dock/desktop icons (emoji-free placeholder-safe). */
  glyph: string;
  /** Tailwind gradient classes for the icon tile. */
  gradient: string;
  windowPath: string;
}

export const APPS: AppEntry[] = [
  { id: 'about-me', title: 'About Me', glyph: '💁', gradient: 'from-indigo-400 to-pink-400', windowPath: '~/about-me' },
  { id: 'projects', title: 'Projects', glyph: '📁', gradient: 'from-sky-400 to-indigo-500', windowPath: '~/projects' },
  { id: 'feeds', title: 'Feeds', glyph: '🖼️', gradient: 'from-fuchsia-400 to-rose-400', windowPath: '~/feeds' },
  { id: 'certifications', title: 'Certifications', glyph: '🏅', gradient: 'from-amber-400 to-orange-500', windowPath: '~/certifications' },
  { id: 'resume', title: 'Resume', glyph: '📄', gradient: 'from-emerald-400 to-teal-500', windowPath: '~/resume' },
  { id: 'contact', title: 'Contact', glyph: '✉️', gradient: 'from-violet-400 to-purple-600', windowPath: '~/contact' },
];

export const APP_IDS: string[] = APPS.map((a) => a.id);

export function appById(id: string): AppEntry | undefined {
  return APPS.find((a) => a.id === id);
}
