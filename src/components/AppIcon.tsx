import type { ReactNode } from 'react';
import type { AppEntry } from '../apps/registry';
import { PocketFolder } from './PocketFolder';

interface Props {
  app: AppEntry;
  /**
   * `folder`: the v4 frosted-blue pocket folder (desktop folder entries;
   * front-document variant from registry `folderVariant`). `tile`: squircle
   * tile with the app's registry gradient + white/green glyph (dock / mobile
   * home grid / Spotlight / overview / desktop app entries) — sizing via
   * `className`. Corner radius, layered sheen and glass depth are owned
   * here so every surface matches.
   */
  variant?: 'folder' | 'tile';
  /** Folder variant only: documents peek up (caller owns motion/pointer gating). */
  peeked?: boolean;
  /** Tile sizing classes (required for the `tile` variant); radius is squircle-fixed. */
  className?: string;
  iconClassName?: string;
}

/**
 * Layered glass depth clipped inside a tile: top inner highlight, a soft
 * diagonal sheen band, and a bottom inner shade. Purely decorative.
 */
function SquircleSheen() {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/45 via-white/10 to-black/15"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/15 to-white/30"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[8%] top-[6%] h-[38%] rounded-full bg-white/35 blur-[2px]"
      />
    </>
  );
}

interface GlassSquircleProps {
  /** Registry (or brand) gradient classes for the tile body. */
  gradient: string;
  className?: string;
  children: ReactNode;
}

/**
 * Shared deep-glass squircle shell (v3-05): layered gradient body, inner
 * highlight/sheen, ring + inset/outer shadow depth. Used by every icon
 * surface — app tiles, folder badges, dock socials and the dock Home tile —
 * so a system tweak lands everywhere at once. Registry data still supplies
 * each app's gradient/glyph; this owns only the shared treatment.
 */
export function GlassSquircle({ gradient, className = '', children }: GlassSquircleProps) {
  return (
    <span
      aria-hidden="true"
      className={`relative flex items-center justify-center overflow-hidden rounded-[28%] bg-gradient-to-br shadow-[0_10px_24px_rgba(15,23,42,0.28),inset_0_1px_0_rgba(255,255,255,0.6),inset_0_-2px_4px_rgba(0,0,0,0.22)] ring-1 ring-white/50 ${gradient} ${className}`}
    >
      <SquircleSheen />
      {children}
    </span>
  );
}

export function AppIcon({ app, variant = 'tile', className = '', iconClassName = 'h-6 w-6', peeked = false }: Props) {
  const Glyph = app.icon;
  const glyphTone = app.glyphTone ?? 'white';
  const toneClass = glyphTone === 'green' ? 'text-green-400' : 'text-white';
  if (variant === 'folder') {
    // Pocket folder keeps the previous folder tile footprint (h-12 w-14);
    // the variant (code/trophy) is registry data, defaulting to code.
    return <PocketFolder variant={app.folderVariant ?? 'code'} peeked={peeked} />;
  }
  return (
    <GlassSquircle gradient={app.gradient} className={className}>
      <Glyph className={`relative ${iconClassName} ${toneClass} drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]`} />
    </GlassSquircle>
  );
}
