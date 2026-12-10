import { useEffect, useState } from 'react';

/**
 * Live clock shared by the menu-bar island pill and mobile header.
 * Both consumers render minute precision only ("Wed, Jan 15 · 9:05 AM"),
 * so state updates at the next minute boundary and then once per minute
 * (v4-06 perf: no per-second re-render of the shell for a minute display).
 */
export function useClock(): Date {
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

export function formatClockText(now: Date): string {
  const dateStr = now.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  const timeStr = now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  return `${dateStr} · ${timeStr}`;
}
