/**
 * Pure calendar math for the island (v4 ticket 04), computed from an
 * injected `now` so tests can pin any date. Week starts on Monday
 * (stated choice). All dates returned are local-time at midnight.
 */

export interface CalendarDay {
  date: Date;
  inMonth: boolean;
  isToday: boolean;
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function addDays(d: Date, delta: number): Date {
  const next = startOfDay(d);
  next.setDate(next.getDate() + delta);
  return next;
}

export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** Monday..Sunday containing `now`. */
export function weekDays(now: Date): Date[] {
  const today = startOfDay(now);
  // getDay(): 0=Sun..6=Sat. Days since Monday:
  const sinceMonday = (today.getDay() + 6) % 7;
  const monday = addDays(today, -sinceMonday);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export function monthGrid(year: number, month: number, today: Date): CalendarDay[] {
  const first = new Date(year, month, 1);
  const sinceMonday = (first.getDay() + 6) % 7;
  const start = addDays(first, -sinceMonday);
  return Array.from({ length: 42 }, (_, i) => {
    const date = addDays(start, i);
    return {
      date,
      inMonth: date.getFullYear() === year && date.getMonth() === month,
      isToday: isSameDay(date, today),
    };
  });
}

/** Shift a (year, 0-based month) by delta months, crossing year bounds. */
export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const total = year * 12 + month + delta;
  return { year: Math.floor(total / 12), month: ((total % 12) + 12) % 12 };
}
