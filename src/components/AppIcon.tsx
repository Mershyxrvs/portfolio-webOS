import { Folder } from 'lucide-react';
import type { AppEntry } from '../apps/registry';

interface Props {
  app: AppEntry;
  /**
   * `folder`: mac-style blue glass folder with a small squircle app-badge
   * overlay at bottom-right (desktop icons). `tile`: squircle tile with the
   * app's registry gradient + white/green lucide glyph (dock / mobile home
   * grid / Spotlight / overview) — sizing via `className`. Corner radius,
   * highlight and glass depth are owned here so every surface matches.
   */
  variant?: 'folder' | 'tile';
  /** Tile sizing classes (required for the `tile` variant); radius is squircle-fixed. */
  className?: string;
  iconClassName?: string;
}

/** Shared top highlight / glass depth clipped inside the squircle. */
function SquircleSheen() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/35 via-white/5 to-black/10"
    />
  );
}

export function AppIcon({ app, variant = 'tile', className = '', iconClassName = 'h-6 w-6' }: Props) {
  const Glyph = app.icon;
  const glyphTone = app.glyphTone ?? 'white';
  const toneClass = glyphTone === 'green' ? 'text-green-400' : 'text-white';
  if (variant === 'folder') {
    return (
      <span
        data-app-icon={app.id}
        data-icon-variant="folder"
        data-glyph-tone={glyphTone}
        className="relative flex h-12 w-14 items-center justify-center"
      >
        {/* Blue glass folder body */}
        <span
          aria-hidden="true"
          className="absolute inset-0 overflow-hidden rounded-[10px] bg-gradient-to-br from-sky-300/90 via-blue-400/90 to-blue-600/90 shadow-lg ring-1 ring-white/60 backdrop-blur-sm"
        >
          <span className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/45 to-transparent" />
        </span>
        <Folder aria-hidden="true" className="relative h-9 w-9 fill-sky-100/70 text-blue-50 drop-shadow" />
        {/* Bottom-right squircle app badge (registry gradient + glyph) */}
        <span
          aria-hidden="true"
          data-app-badge="true"
          data-glyph-tone={glyphTone}
          className={`absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center overflow-hidden rounded-[28%] bg-gradient-to-br shadow-md ring-2 ring-white/80 ${app.gradient}`}
        >
          <SquircleSheen />
          <Glyph className={`relative h-3.5 w-3.5 ${toneClass}`} />
        </span>
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      data-app-icon={app.id}
      data-icon-variant="tile"
      data-glyph-tone={glyphTone}
      className={`relative flex items-center justify-center overflow-hidden rounded-[28%] bg-gradient-to-br shadow-lg ring-1 ring-white/40 ${app.gradient} ${className}`}
    >
      <SquircleSheen />
      <Glyph className={`relative ${iconClassName} ${toneClass}`} />
    </span>
  );
}
