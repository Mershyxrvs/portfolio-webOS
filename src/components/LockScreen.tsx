import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { content } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';

interface LockScreenProps {
  onUnlock: () => void;
  /** Reduced-motion/low-power: render without the slide-up/fade exit. */
  motionDisabled?: boolean;
  /** Unlock was triggered: slide up + fade out (App unmounts after the beat). */
  leaving?: boolean;
}

/** Live clock: updates at the next minute boundary, then every minute. */
function useMinuteClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let intervalId: number | undefined;
    const toNextMinute = 60_000 - (Date.now() % 60_000);
    const timeoutId = window.setTimeout(() => {
      setNow(new Date());
      intervalId = window.setInterval(() => setNow(new Date()), 60_000);
    }, toNextMinute);
    return () => {
      window.clearTimeout(timeoutId);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, []);
  return now;
}

function formatDateLine(now: Date): string {
  return fillTemplate(content.copy.shell.lockDatePattern, {
    weekday: now.toLocaleDateString(undefined, { weekday: 'long' }),
    month: now.toLocaleDateString(undefined, { month: 'long' }),
    day: now.toLocaleDateString(undefined, { day: 'numeric' }),
  });
}

/**
 * Full-screen lock overlay (v4 ticket 02), rendered over the already-mounted
 * desktop (heavy backdrop blur + dark veil). Click anywhere, Enter, or Space
 * unlocks. The layer is a single role="button" container: keyboard handling
 * lives on its keydown with preventDefault, so Space never also triggers a
 * native button activation (no double unlock) and never scrolls the page.
 * The slide-up/fade exit (~350ms) is driven by the `leaving` prop — App
 * flips the power phase to desktop immediately (desktop interactive at
 * once) and unmounts this overlay after the exit beat via timer, so exit
 * completion never depends on animation-frame scheduling. Under reduced
 * motion/low power this renders a plain div and unmounts instantly.
 */
export function LockScreen({ onUnlock, motionDisabled = false, leaving = false }: LockScreenProps) {
  const now = useMinuteClock();
  const rootRef = useRef<HTMLDivElement>(null);
  // Land keyboard focus on the lock layer on mount (autoFocus is unreliable
  // through framer-motion): Enter/Space then work without a prior click.
  useEffect(() => {
    rootRef.current?.focus();
  }, []);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      onUnlock();
    }
  }

  const inner = (
    <>
      <div className="flex flex-col items-center gap-1 text-center">
        <span data-testid="lock-date" className="text-lg font-medium text-white/85 sm:text-xl">
          {formatDateLine(now)}
        </span>
        <span
          data-testid="lock-clock"
          aria-hidden="true"
          className="text-7xl font-thin tabular-nums leading-none text-white sm:text-8xl"
        >
          {now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}
        </span>
      </div>

      <div className="absolute inset-x-0 bottom-10 flex flex-col items-center gap-3 sm:bottom-14">
        <span
          aria-hidden="true"
          className="flex h-16 w-16 items-center justify-center rounded-full bg-white/20 text-xl font-semibold text-white ring-1 ring-white/50 backdrop-blur-md"
        >
          {content.identity.avatarInitials}
        </span>
        <span className="text-lg font-medium text-white">{content.identity.name}</span>
        <span className="text-sm text-white/70">{content.identity.role}</span>
        <span className="mt-2 rounded-full bg-white/15 px-5 py-2 text-sm font-medium text-white ring-1 ring-white/40 backdrop-blur-md">
          {content.copy.shell.lockUnlockPill}
        </span>
        <span className="text-xs text-white/60">{content.copy.shell.lockHint}</span>
      </div>
    </>
  );

  const className =
    'fixed inset-0 z-[120] flex cursor-pointer flex-col items-center justify-center bg-neutral-950/40 backdrop-blur-xl focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white';

  if (motionDisabled) {
    return (
      <div
        ref={rootRef}
        data-testid="lock-screen"
        role="button"
        tabIndex={0}
        aria-label={content.copy.shell.lockUnlockLabel}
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
      ref={rootRef}
      data-testid="lock-screen"
      role="button"
      tabIndex={leaving ? -1 : 0}
      aria-hidden={leaving || undefined}
      aria-label={content.copy.shell.lockUnlockLabel}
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
