import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BOOT_DURATION_MS,
  MOBILE_BOOT_DURATION_MS,
  SHUTDOWN_DURATION_MS,
  BLACK_BEAT_MS,
} from '../components/BootSplash';

/**
 * Power phases (v2 ticket 02, v4 ticket 02 adds `locked`): boot log →
 * locked (desktop mounted behind the lock overlay) → desktop → shutdown
 * log → black beat (restart only) → boot log/off. The logo menu can also
 * re-enter `locked` from `desktop` (and unlock back) without touching any
 * window/sheet state. Reduced motion / low power jumps straight to the
 * phase's end state (locked/off — the lock stop is kept, only its
 * animation vanishes) with no boot/shutdown timers.
 * Extracted from App.tsx (v2 code-review #4); App only maps these phases
 * to content and wires Restart/Shutdown/Power-on to fresh-boot resets.
 */
export type PowerPhase = 'boot' | 'locked' | 'desktop' | 'shutdown' | 'black' | 'off';

export function usePowerSequence(motionDisabled: boolean, isMobile: boolean) {
  const [powerPhase, setPowerPhase] = useState<PowerPhase>(() => (motionDisabled ? 'locked' : 'boot'));
  const powerPhaseRef = useRef<PowerPhase>(powerPhase);
  useEffect(() => {
    powerPhaseRef.current = powerPhase;
  }, [powerPhase]);
  const [bootCycle, setBootCycle] = useState(0);
  const [afterShutdown, setAfterShutdown] = useState<'off' | 'boot'>('off');
  const [bootDurationMs, setBootDurationMs] = useState(() =>
    isMobile ? MOBILE_BOOT_DURATION_MS : BOOT_DURATION_MS,
  );
  const isMobileRef = useRef(isMobile);
  useEffect(() => {
    isMobileRef.current = isMobile;
  }, [isMobile]);
  const motionDisabledRef = useRef(motionDisabled);
  useEffect(() => {
    motionDisabledRef.current = motionDisabled;
  }, [motionDisabled]);

  const startBoot = useCallback(() => {
    setBootDurationMs(isMobileRef.current ? MOBILE_BOOT_DURATION_MS : BOOT_DURATION_MS);
    setBootCycle((c) => c + 1);
    setPowerPhase('boot');
  }, []);

  // Boot log: ≤1.8s desktop / ~1s mobile (captured at boot start), click/any-key skip.
  // Completion or skip lands on `locked` (v4-02), never straight on desktop.
  useEffect(() => {
    if (powerPhase !== 'boot') return;
    const id = window.setTimeout(() => setPowerPhase('locked'), bootDurationMs);
    return () => window.clearTimeout(id);
  }, [powerPhase, bootCycle, bootDurationMs]);

  // Shutdown log (~1.4s, not skippable) → off, or → black beat when restarting.
  useEffect(() => {
    if (powerPhase !== 'shutdown') return;
    const id = window.setTimeout(() => {
      setPowerPhase(afterShutdown === 'boot' ? 'black' : 'off');
    }, SHUTDOWN_DURATION_MS);
    return () => window.clearTimeout(id);
  }, [powerPhase, afterShutdown]);

  // Brief black beat between the shutdown log and boot log on Restart.
  useEffect(() => {
    if (powerPhase !== 'black') return;
    const id = window.setTimeout(startBoot, BLACK_BEAT_MS);
    return () => window.clearTimeout(id);
  }, [powerPhase, startBoot]);

  // Phase-scoped so a boot-skip key/click can never leak into an unlock:
  // only fires while still in `boot` (BootSplash also unmounts on exit).
  const skipBoot = useCallback(() => {
    if (powerPhaseRef.current === 'boot') setPowerPhase('locked');
  }, []);

  /** Enter the lock screen from `desktop` (logo menu); window state untouched. */
  const lock = useCallback(() => {
    if (powerPhaseRef.current === 'desktop') setPowerPhase('locked');
  }, []);

  /** Leave the lock screen for `desktop`; no-op outside `locked`. */
  const unlock = useCallback(() => {
    if (powerPhaseRef.current === 'locked') setPowerPhase('desktop');
  }, []);

  /** Restart phase leg (caller resets windows first): shutdown → black → boot → locked. */
  const beginRestart = useCallback(() => {
    if (motionDisabledRef.current) {
      setPowerPhase('locked');
    } else {
      setAfterShutdown('boot');
      setPowerPhase('shutdown');
    }
  }, []);

  /** Shutdown leg: shutdown log → off (instant off under disabled motion). */
  const beginShutdown = useCallback(() => {
    setAfterShutdown('off');
    setPowerPhase(motionDisabledRef.current ? 'off' : 'shutdown');
  }, []);

  /** Power-on leg (caller resets windows first): boot log → locked, or instant locked. */
  const beginPowerOn = useCallback(() => {
    if (motionDisabledRef.current) setPowerPhase('locked');
    else startBoot();
  }, [startBoot]);

  return {
    powerPhase,
    bootCycle,
    bootDurationMs,
    skipBoot,
    startBoot,
    lock,
    unlock,
    beginRestart,
    beginShutdown,
    beginPowerOn,
  };
}
