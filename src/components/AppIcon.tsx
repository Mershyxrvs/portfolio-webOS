import type { ReactNode } from 'react';
import { Folder } from 'lucide-react';
import type { AppEntry } from '../apps/registry';

interface Props {
  app: AppEntry;
  /**
   * `folder`: mac-style blue glass folder with a small squircle app-badge
   * overlay at bottom-right (desktop folder entries). `tile`: squircle tile with the
   * app's registry gradient + white/green lucide glyph (dock / mobile home
   * grid / Spotlight / overview / desktop app entries) — sizing via
   * `className`. Corner radius, layered sheen and glass depth are owned
   * here so every surface matches.
   */
  variant?: 'folder' | 'tile';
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

export function AppIcon({ app, variant = 'tile', className = '', iconClassName = 'h-6 w-6' }: Props) {
  const Glyph = app.icon;
  const glyphTone = app.glyphTone ?? 'white';
  const toneClass = glyphTone === 'green' ? 'text-green-400' : 'text-white';
  if (variant === 'folder') {
    return (
      <span className="relative flex h-12 w-14 items-center justify-center">
        {/* Blue glass folder: tab + layered body with inner highlight. */}
        <span
          aria-hidden="true"
          className="absolute inset-0 overflow-hidden rounded-[10px] bg-gradient-to-br from-sky-300/90 via-blue-400/90 to-blue-600/90 shadow-[0_10px_24px_rgba(15,23,42,0.28),inset_0_1px_0_rgba(255,255,255,0.65),inset_0_-2px_4px_rgba(0,0,0,0.18)] ring-1 ring-white/60 backdrop-blur-sm"
        >
          <span className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/45 to-transparent" />
          <span className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/15 to-white/25" />
          <span className="absolute inset-x-[10%] top-[10%] h-[30%] rounded-full bg-white/30 blur-[2px]" />
        </span>
        {/* Folder tab protruding at the top-left of the body. */}
        <span
          aria-hidden="true"
          className="absolute -top-[5px] left-1 h-[10px] w-5 rounded-t-[6px] bg-gradient-to-b from-sky-200/90 to-sky-400/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] ring-1 ring-white/50"
        />
        <Folder aria-hidden="true" className="relative h-9 w-9 fill-sky-100/70 text-blue-50 drop-shadow" />
        {/* Bottom-right squircle app badge (registry gradient + glyph) */}
        <GlassSquircle
          gradient={app.gradient}
          className="absolute -bottom-1.5 -right-1.5 h-6 w-6"
        >
          <Glyph className={`relative h-3.5 w-3.5 ${toneClass}`} />
        </GlassSquircle>
      </span>
    );
  }
  return (
    <GlassSquircle gradient={app.gradient} className={className}>
      <Glyph className={`relative ${iconClassName} ${toneClass} drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]`} />
    </GlassSquircle>
  );
}
