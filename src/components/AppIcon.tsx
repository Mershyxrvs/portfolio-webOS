import type { ReactNode } from 'react';
import type { AppEntry } from '../apps/registry';

interface Props {
  app: AppEntry;
  /** Tile sizing classes; radius is squircle-fixed. */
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
 * surface — app tiles and the dock Home tile / socials — so a system tweak
 * lands everywhere at once. Registry data still supplies each app's
 * gradient/glyph; this owns only the shared treatment.
 */
export function GlassSquircle({ gradient, className = '', children }: GlassSquircleProps) {
  return (
    <span
      aria-hidden="true"
      className={`os-icon-depth relative flex items-center justify-center overflow-hidden rounded-[28%] bg-gradient-to-br ring-1 ring-white/50 ${gradient} ${className}`}
    >
      <SquircleSheen />
      {children}
    </span>
  );
}

/** One app tile: registry gradient body plus its glyph in white/green. */
export function AppIcon({ app, className = '', iconClassName = 'h-6 w-6' }: Props) {
  const Glyph = app.icon;
  const glyphTone = app.glyphTone ?? 'white';
  const toneClass = glyphTone === 'green' ? 'text-green-400' : 'text-white';
  return (
    <GlassSquircle gradient={app.gradient} className={className}>
      <Glyph className={`relative ${iconClassName} ${toneClass} drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]`} />
    </GlassSquircle>
  );
}
