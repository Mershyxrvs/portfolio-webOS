import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { content } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';

/** Power-sequence budgets (v2 ticket 02): desktop boot ≤1.8s, mobile ~1s. */
export const BOOT_DURATION_MS = 1600;
export const MOBILE_BOOT_DURATION_MS = 1000;
export const SHUTDOWN_DURATION_MS = 1400;
export const BLACK_BEAT_MS = 400;

function substitute(line: string): string {
  return fillTemplate(line, { name: content.identity.name, version: content.version });
}

/** Reveals 1..lineCount lines evenly across durationMs (first line immediate). */
function useVisibleLineCount(lineCount: number, durationMs: number): number {
  const [visibleCount, setVisibleCount] = useState(1);
  useEffect(() => {
    if (lineCount <= 1) return;
    const stepMs = Math.max(1, Math.round(durationMs / lineCount));
    const id = window.setInterval(() => {
      setVisibleCount((c) => {
        if (c >= lineCount) {
          window.clearInterval(id);
          return c;
        }
        return c + 1;
      });
    }, stepMs);
    return () => window.clearInterval(id);
  }, [lineCount, durationMs]);
  return Math.min(visibleCount, lineCount);
}

function isFormFieldTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el || typeof el.closest !== 'function') return false;
  return Boolean(el.closest('input, textarea, select, [contenteditable]'));
}

interface BootSplashProps {
  lines: string[];
  durationMs: number;
  onSkip: () => void;
}

/**
 * Linux-style boot log: black screen, mono `[ OK ]` lines revealed in order.
 * Click or any key skips — except keys aimed at form fields, so typing in an
 * input is never swallowed by this listener (the desktop is unmounted during
 * boot, but the guard keeps the listener safe in any mount context).
 */
export function BootSplash({ lines, durationMs, onSkip }: BootSplashProps) {
  const visibleCount = useVisibleLineCount(lines.length, durationMs);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (isFormFieldTarget(e.target)) return;
      onSkip();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onSkip]);

  return (
    <motion.button
      type="button"
      data-testid="boot-splash"
      aria-label={content.copy.shell.bootSkipLabel}
      onClick={onSkip}
      className="font-mono-os fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center gap-8 bg-black text-white focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.15 }}
    >
      {/* Reserve the full log height up front so revealed lines don't shift
          the centered block / skip hint as the log grows. */}
      <span
        style={{ minHeight: `${lines.length * 24}px` }}
        className="block w-[min(90vw,34rem)] text-left text-[13px] leading-6 text-white/85 sm:text-sm"
      >
        {lines.slice(0, visibleCount).map((line, i) => (
          <span key={i} data-testid="boot-log-line" className="block">
            {substitute(line)}
          </span>
        ))}
      </span>
      <span className="text-sm text-white/50">{content.copy.shell.bootSkipHint}</span>
    </motion.button>
  );
}

interface ShutdownLogProps {
  lines: string[];
  durationMs: number;
}

/** Reverse-style stopping log shown before the black power-off screen. Not skippable. */
export function ShutdownLog({ lines, durationMs }: ShutdownLogProps) {
  const visibleCount = useVisibleLineCount(lines.length, durationMs);

  return (
    <motion.div
      data-testid="shutdown-log"
      role="log"
      aria-label={content.copy.shell.shutdownLabel}
      className="font-mono-os fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black text-white"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.15 }}
    >
      <ul
        style={{ minHeight: `${lines.length * 24}px` }}
        className="w-[min(90vw,34rem)] text-left text-[13px] leading-6 text-white/85 sm:text-sm"
      >
        {lines.slice(0, visibleCount).map((line, i) => (
          <li key={i} data-testid="shutdown-log-line">
            {substitute(line)}
          </li>
        ))}
      </ul>
    </motion.div>
  );
}
