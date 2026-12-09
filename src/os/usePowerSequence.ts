import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BOOT_DURATION_MS,
  MOBILE_BOOT_DURATION_MS,
  SHUTDOWN_DURATION_MS,
  BLACK_BEAT_MS,
} from '../components/BootSplash';

/**
 * Power phases (v2 ticket 02): boot log → desktop → shutdown log → black
 * beat (restart only) → boot log/off. Reduced motion / low power jumps
 * straight to the phase's end state (desktop/off) with no timers.
 * Extracted from App.tsx (v2 code-review #4); App only maps these phases
 * to content and wires Restart/Shutdown/Power-on to fresh-boot resets.
 */
export type PowerPhase = 'boot' | 'desktop' | 'shutdown' | 'black' | 'off';

export function usePowerSequence(motionDisabled: boolean, isMobile: boolean) {
  const [powerPhase, setPowerPhase] = useState<PowerPhase>(() => (motionDisabled ? 'desktop' : 'boot'));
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
  useEffect(() => {
    if (powerPhase !== 'boot') return;
    const id = window.setTimeout(() => setPowerPhase('desktop'), bootDurationMs);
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

  const skipBoot = useCallback(() => setPowerPhase('desktop'), []);

  /** Restart phase leg (caller resets windows first): shutdown → black → boot. */
  const beginRestart = useCallback(() => {
    if (motionDisabledRef.current) {
      setPowerPhase('desktop');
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

  /** Power-on leg (caller resets windows first): boot log, or instant desktop. */
  const beginPowerOn = useCallback(() => {
    if (motionDisabledRef.current) setPowerPhase('desktop');
    else startBoot();
  }, [startBoot]);

  return {
    powerPhase,
    bootCycle,
    bootDurationMs,
    skipBoot,
    startBoot,
    beginRestart,
    beginShutdown,
    beginPowerOn,
  };
}
