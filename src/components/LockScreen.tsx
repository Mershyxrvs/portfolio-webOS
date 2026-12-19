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
 * Full-screen lock surface (v4 ticket 02, repolished for lock parity).
 * The desktop subtree stays mounted underneath for state but is visually
 * hidden, so this overlay owns the whole first impression: the theme
 * wallpaper, the Mershy OS brand, the live date and 24-hour clock, the
 * identity block with Bangkok, the roles-only availability pill, Unlock,
 * Skip to projects, the motto and the decorative home indicator.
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

  const copy = content.copy.shell;
  // White over both wallpapers: a tight shadow plus a soft halo keeps the type
  // legible on the bright day clouds without darkening the artwork with a scrim.
  const textShadow =
    'drop-shadow-[0_1px_3px_rgba(0,0,0,0.7)] drop-shadow-[0_2px_14px_rgba(0,0,0,0.55)]';

  const inner = (
    <>
      <div className="flex w-full items-center gap-2 px-6 pt-5 text-sm font-semibold tracking-tight text-white sm:px-8">
        <span
          aria-hidden="true"
          className="flex h-5 w-5 items-center justify-center rounded-[7px] bg-white/20 ring-1 ring-white/40 backdrop-blur-md"
        >
          <svg viewBox="0 0 20 20" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 15V5l6 7 6-7v10" />
          </svg>
        </span>
        <span className={textShadow}>{copy.osBrand}</span>
      </div>

      <div className="flex w-full flex-1 flex-col items-center px-6 text-center">
        <div className="flex flex-col items-center gap-1 pt-[7vh] sm:gap-2 sm:pt-[6vh]">
          <span
            data-testid="lock-date"
            className={`text-lg font-medium text-white sm:text-2xl ${textShadow}`}
          >
            {formatDateLine(now)}
          </span>
          <span
            data-testid="lock-clock"
            aria-hidden="true"
            className={`text-[clamp(5rem,18vw,11rem)] font-thin leading-none tracking-tight text-white tabular-nums ${textShadow}`}
          >
            {now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}
          </span>
        </div>

        <div className="flex w-full max-w-md flex-1 flex-col items-center justify-end gap-3 pb-[5vh] sm:gap-4">
          <div className="flex flex-col items-center gap-1">
            <span className={`text-4xl font-semibold tracking-tight text-white sm:text-5xl ${textShadow}`}>
              {content.identity.name}
            </span>
            <span className={`text-sm text-white sm:text-base ${textShadow}`}>
              {fillTemplate(copy.lockRolePattern, {
                role: content.identity.role,
                location: content.identity.location,
              })}
            </span>
          </div>

          <span className="inline-flex items-center gap-2 rounded-full bg-black/25 px-4 py-1.5 text-sm font-medium text-white ring-1 ring-white/40 backdrop-blur-md">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
            {copy.lockAvailabilityPattern}
          </span>

          <div data-testid="lock-actions" className="mt-2 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              ref={unlockRef}
              type="button"
              aria-label={copy.lockUnlockLabel}
              className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-violet-500 via-violet-600 to-violet-800 px-7 text-base font-semibold text-white shadow-[0_10px_30px_-8px_rgba(109,40,217,0.9)] ring-1 ring-white/40 transition hover:from-violet-600 hover:to-violet-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-12 sm:w-auto"
            >
              <Lock aria-hidden="true" className="h-5 w-5" />
              {copy.lockUnlockPill}
            </button>
            <button
              type="button"
              data-lock-skip
              aria-label={copy.lockSkipToProjects}
              onClick={(e) => {
                e.stopPropagation();
                onSkipToProjects();
              }}
              className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-white/15 px-7 text-base font-semibold text-white ring-1 ring-white/50 backdrop-blur-md transition hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-12 sm:w-auto"
            >
              {copy.lockSkipToProjects}
              <ArrowRight aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex w-full flex-col items-center gap-5 px-6 pb-5 sm:px-8">
        <div className="flex w-full max-w-xl items-center gap-3 sm:gap-4">
          <span aria-hidden="true" className="h-px flex-1 bg-white/45" />
          <span className={`shrink-0 text-sm italic text-white ${textShadow}`}>{copy.lockMotto}</span>
          <span aria-hidden="true" className="h-px flex-1 bg-white/45" />
        </div>
        <span
          data-testid="lock-home-indicator"
          aria-hidden="true"
          className="h-1 w-28 rounded-full bg-white/70 sm:w-52"
        />
      </div>
    </>
  );

  const className =
    'fixed inset-0 z-[120] flex cursor-pointer flex-col items-center overflow-y-auto text-white';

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
