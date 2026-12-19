import type { ComponentType } from 'react';
import { Code2, Send, Terminal, Trophy, UserRound } from 'lucide-react';
import { InstagramGlyph } from '../components/BrandIcons';
import type { WindowSize, WindowSizeSpec } from '../os/windowManager';
import { AboutMeWindow } from './AboutMeWindow';
import { ProjectsWindow } from './ProjectsWindow';
import { FeedsWindow } from './FeedsWindow';
import { ExperienceWindow } from './ExperienceWindow';
import { ContactWindow } from './ContactWindow';
import { TerminalWindow } from './TerminalWindow';

// NOTE (P2 attempt, reverted): React.lazy per-window code-splitting was
// tried and rolled back — 21 integration tests assert window content
// synchronously after the frame mounts, before a lazy chunk resolves.
// Revisit with test-seam updates (findBy* on content) as a follow-up.

/** Closed set of the portfolio apps; adding an app extends this union. */
export type AppId = 'about-me' | 'projects' | 'feeds' | 'experience' | 'contact' | 'terminal';

export interface AppEntry {
  id: AppId;
  title: string;
  /**
   * App glyph rendered on glass tiles (dock/mobile/Spotlight/overview).
   * Lucide glyphs, except Feeds: lucide-react ships no Instagram brand
   * export, so it uses the inline `InstagramGlyph` (BrandIcons) instead.
   */
  icon: ComponentType<{ className?: string }>;
  /** Tailwind gradient classes for the squircle icon tile (v2-05 icon map). */
  gradient: string;
  /**
   * Glyph tone on the tile/badge. Defaults to white; Terminal opts into
   * green for its near-black `>_` treatment. One-entry registry tweak.
   */
  glyphTone?: 'white' | 'green';
  windowPath: string;
  /** Desktop window default size (px), chosen from this app's content. */
  defaultSize: WindowSize;
  /** Desktop window minimum size (px) enforced while resizing. */
  minSize: WindowSize;
  /** Window (desktop) / sheet (mobile) content component for this app. */
  Window: ComponentType;
}

/**
 * Single app registry (code-review #1): desktop icons, dock, mobile home
 * screen, Spotlight, desktop windows and mobile sheets all render from here.
 * Adding an app touches this registry (+ its content component) only.
 */
// v2-05 icon map: one entry per app — tweak gradient/glyph/tone here only.
// About blue with a person silhouette (UserRound, v4-03), Projects violet,
// Feeds pink/orange with the Instagram camera glyph (v4-03), Experience
// gold/amber (merged Resume+Certifications, v3-02), Contact green, Terminal
// near-black with green `>_`. Every surface renders the same squircle tile.
// v5-parity 01 sizing: About stays compact; the document apps open large
// enough for their layouts (clamped by the window manager to the work area);
// Terminal is medium. Minimums keep a resized window usable without
// collapsing a layout past the point where its controls are reachable.
export const APPS: AppEntry[] = [
  { id: 'about-me', title: 'About Me', icon: UserRound, gradient: 'from-blue-400 to-blue-600', windowPath: '~/about-me', defaultSize: { width: 640, height: 520 }, minSize: { width: 420, height: 340 }, Window: AboutMeWindow },
  { id: 'projects', title: 'Projects', icon: Code2, gradient: 'from-violet-400 to-purple-600', windowPath: '~/projects', defaultSize: { width: 1040, height: 640 }, minSize: { width: 600, height: 420 }, Window: ProjectsWindow },
  // Feeds asks for the full work-area height (clamped per viewport): the tall
  // 16:9 stream needs it for the next-post peek to clear the fold at 1920x1080.
  { id: 'feeds', title: 'Feeds', icon: InstagramGlyph, gradient: 'from-pink-400 to-orange-400', windowPath: '~/feeds', defaultSize: { width: 1000, height: 960 }, minSize: { width: 560, height: 420 }, Window: FeedsWindow },
  { id: 'experience', title: 'Experience', icon: Trophy, gradient: 'from-amber-400 to-amber-600', windowPath: '~/experience', defaultSize: { width: 980, height: 620 }, minSize: { width: 540, height: 400 }, Window: ExperienceWindow },
  { id: 'contact', title: 'Contact', icon: Send, gradient: 'from-green-400 to-emerald-600', windowPath: '~/contact', defaultSize: { width: 980, height: 640 }, minSize: { width: 560, height: 420 }, Window: ContactWindow },
  { id: 'terminal', title: 'Terminal', icon: Terminal, gradient: 'from-neutral-800 to-black', glyphTone: 'green', windowPath: '~/terminal', defaultSize: { width: 760, height: 500 }, minSize: { width: 420, height: 300 }, Window: TerminalWindow },
];

export const APP_IDS: AppId[] = APPS.map((a) => a.id);

/** Registry-owned window sizing, passed to the window manager. */
export const APP_WINDOW_SIZES: Record<string, WindowSizeSpec> = Object.fromEntries(
  APPS.map((a) => [a.id, { defaultSize: a.defaultSize, minSize: a.minSize }]),
);

export function appById(id: string): AppEntry | undefined {
  return APPS.find((a) => a.id === id);
}
