import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Lock } from 'lucide-react';
import { content } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';
import { useClock } from '../os/useClock';

interface LockScreenProps {
  onUnlock: () => void;
  /** Recruiter fast path: leave the lock straight into Projects. */
  onSkipToProjects: () => void;
  /** Reduced-motion/low-power: render without the slide-up/fade exit. */
  motionDisabled?: boolean;
  /** Unlock was triggered: slide up + fade out (App unmounts after the beat). */
  leaving?: boolean;
}

function formatDateLine(now: Date): string {
  return fillTemplate(content.copy.shell.lockDatePattern, {
    weekday: now.toLocaleDateString(undefined, { weekday: 'long' }),
    month: now.toLocaleDateString(undefined, { month: 'long' }),
    day: now.toLocaleDateString(undefined, { day: 'numeric' }),
  });
}

/**
 * Full-screen lock overlay (v4 ticket 02, repolished in v5 ticket 04),
 * rendered over the already-mounted desktop. It is the recruiter-ready
 * first impression: large live clock/date, Mershy identity, availability
 * with location, the motto, an explicit Unlock action, and a Skip-to-
 * projects fast path.
 *
 * The layer still unlocks on a click anywhere (the v4 affordance) and on
 * Enter/Space while it or Unlock holds focus. Skip owns Enter/Space when it
 * is focused so the global unlock key can never steal its activation.
 * Escape returns focus to Unlock. The exit beat is driven by the `leaving`
 * prop; under reduced motion/low power this renders a plain div and
 * unmounts instantly (no movement, no lingering node).
 */
export function LockScreen({
  onUnlock,
  onSkipToProjects,
  motionDisabled = false,
  leaving = false,
}: LockScreenProps) {
  const now = useClock();
  const unlockRef = useRef<HTMLButtonElement>(null);

  // Land keyboard focus on the primary action on mount (autoFocus is
  // unreliable through framer-motion): Enter/Space then work immediately.
  useEffect(() => {
    unlockRef.current?.focus();
  }, []);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      unlockRef.current?.focus();
      return;
    }
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      if ((e.target as HTMLElement | null)?.closest('[data-lock-skip]')) {
        onSkipToProjects();
        return;
      }
      onUnlock();
    }
  }

  const inner = (
    <>
      <div className="flex flex-col items-center gap-1 pt-[9vh] text-center sm:gap-2">
        <span
          data-testid="lock-date"
          className="text-lg font-medium text-white drop-shadow-[0_1px_8px_rgba(0,0,0,0.45)] sm:text-2xl"
        >
          {formatDateLine(now)}
        </span>
        <span
          data-testid="lock-clock"
          aria-hidden="true"
          className="text-[clamp(4rem,15vw,9rem)] font-thin leading-none tracking-tight text-white tabular-nums drop-shadow-[0_2px_18px_rgba(0,0,0,0.40)]"
        >
          {now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}
        </span>
      </div>

      <div className="flex w-full max-w-md flex-col items-center gap-3 pb-[6vh] text-center sm:gap-4">
        <span
          aria-hidden="true"
          className="flex h-16 w-16 items-center justify-center rounded-full bg-black/30 text-xl font-semibold text-white ring-1 ring-white/40 backdrop-blur-md"
        >
          {content.identity.avatarInitials}
        </span>
        <div className="flex flex-col items-center gap-1">
          <span className="text-3xl font-semibold tracking-tight text-white drop-shadow-[0_1px_10px_rgba(0,0,0,0.45)] sm:text-4xl">
            {content.identity.name}
          </span>
          <span className="text-sm text-white sm:text-base">{content.identity.role}</span>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-black/35 px-4 py-1.5 text-sm font-medium text-white ring-1 ring-white/30 backdrop-blur-md">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
          {fillTemplate(content.copy.shell.lockAvailabilityPattern, { location: content.identity.location })}
        </span>

        <div className="mt-2 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            ref={unlockRef}
            type="button"
            aria-label={content.copy.shell.lockUnlockLabel}
            className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-violet-600 to-violet-800 px-7 text-base font-semibold text-white shadow-[0_10px_30px_-8px_rgba(109,40,217,0.85)] ring-1 ring-white/30 transition hover:from-violet-700 hover:to-violet-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-12 sm:w-auto"
          >
            <Lock aria-hidden="true" className="h-5 w-5" />
            {content.copy.shell.lockUnlockPill}
          </button>
          <button
            type="button"
            data-lock-skip
            aria-label={content.copy.shell.lockSkipToProjects}
            onClick={(e) => {
              e.stopPropagation();
              onSkipToProjects();
            }}
            className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-white/80 px-7 text-base font-semibold text-neutral-900 ring-1 ring-white/60 backdrop-blur-md transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 sm:min-h-12 sm:w-auto"
          >
            {content.copy.shell.lockSkipToProjects}
            <ArrowRight aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-1 pt-1">
          <span className="text-sm italic text-white">{content.copy.shell.lockMotto}</span>
          <span className="text-xs text-white/90">{content.copy.shell.lockHint}</span>
        </div>
      </div>
    </>
  );

  // Contrast (v5-13 QA): the day wallpaper has near-white cloud regions
  // (measured sRGB 1.0). White text needs at least ~55% black behind it to
  // reach 4.5:1 there, so the scrim stays >= 60% across the whole overlay
  // and the small copy below uses full-opacity white rather than /60-/85.
  const className =
    'fixed inset-0 z-[120] flex cursor-pointer flex-col items-center justify-between overflow-y-auto bg-gradient-to-b from-black/60 via-black/60 to-black/70 px-6 text-white backdrop-blur-[2px]';

  if (motionDisabled) {
    return (
      <div
        data-testid="lock-screen"
        onClick={onUnlock}
        onKeyDown={handleKeyDown}
        className={className}
      >
        {inner}
      </div>
    );
  }

  return (
    <motion.div
      data-testid="lock-screen"
      aria-hidden={leaving || undefined}
      onClick={onUnlock}
      onKeyDown={handleKeyDown}
      className={`${className} ${leaving ? 'pointer-events-none' : ''}`}
      initial={{ opacity: 0 }}
      animate={leaving ? { y: '-100%', opacity: 0 } : { y: 0, opacity: 1 }}
      transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
    >
      {inner}
    </motion.div>
  );
}
