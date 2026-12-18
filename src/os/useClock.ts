import { useEffect, useState } from 'react';
import { fillTemplate } from './copyTemplate';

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

/**
 * Render the menu-bar clock from the content-owned template: `{weekday}`,
 * `{day}`, `{month}` and `{time}` are locale-formatted and substituted.
 * 24-hour time matches the design page ("Fri 18 Dec 16:04").
 */
export function formatClockText(now: Date, pattern: string): string {
  return fillTemplate(pattern, {
    weekday: now.toLocaleDateString(undefined, { weekday: 'short' }),
    day: String(now.getDate()),
    month: now.toLocaleDateString(undefined, { month: 'short' }),
    time: now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
  });
}
