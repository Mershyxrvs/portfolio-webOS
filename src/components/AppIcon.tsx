import { Folder } from 'lucide-react';
import type { AppEntry } from '../apps/registry';

interface Props {
  app: AppEntry;
  /**
   * `folder`: mac-style blue glass folder with a small app-badge glyph overlay
   * (desktop icons). `tile`: lucide app glyph on a glass gradient tile
   * (dock / mobile home grid / Spotlight) — sizing via `className`.
   */
  variant?: 'folder' | 'tile';
  /** Tile sizing/rounding classes (required for the `tile` variant). */
  className?: string;
  iconClassName?: string;
}

export function AppIcon({ app, variant = 'tile', className = '', iconClassName = 'h-6 w-6' }: Props) {
  const Glyph = app.icon;
  if (variant === 'folder') {
    return (
      <span className="relative flex h-12 w-14 items-center justify-center">
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-lg bg-gradient-to-br from-sky-300/90 via-blue-400/90 to-blue-600/90 shadow-lg ring-1 ring-white/50 backdrop-blur-sm"
        />
        <Folder aria-hidden="true" className="relative h-8 w-8 fill-sky-100/80 text-blue-50 drop-shadow" />
        <span
          aria-hidden="true"
          className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-white/90 shadow ring-1 ring-white/70"
        >
          <Glyph className="h-3 w-3 text-blue-700" />
        </span>
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`flex items-center justify-center bg-gradient-to-br text-white shadow-lg ring-1 ring-white/50 ${app.gradient} ${className}`}
    >
      <Glyph className={iconClassName} />
    </span>
  );
}
