import { describe, expect, it } from 'vitest';
import { isSameDay, monthGrid, shiftMonth, weekDays } from './calendar';

// Week starts Monday (stated choice). All dates local-time constructed.
const d = (y: number, m: number, day: number) => new Date(y, m - 1, day);

describe('calendar pure math (injected now)', () => {
  it('weekDays returns Mon..Sun of the week containing now', () => {
    // 2026-02-11 is a Wednesday.
    const week = weekDays(d(2026, 2, 11));
    expect(week).toHaveLength(7);
    expect(isSameDay(week[0], d(2026, 2, 9))).toBe(true); // Monday
    expect(isSameDay(week[6], d(2026, 2, 15))).toBe(true); // Sunday
    expect(week[0].getDay()).toBe(1);
    expect(week[6].getDay()).toBe(0);
  });

  it('weekDays across a month boundary (Sun Mar 1 2026 belongs to week starting Mon Feb 23)', () => {
    const week = weekDays(d(2026, 3, 1));
    expect(isSameDay(week[0], d(2026, 2, 23))).toBe(true);
    expect(isSameDay(week[6], d(2026, 3, 1))).toBe(true);
  });

  it('weekDays for a Monday start-of-week is itself', () => {
    const week = weekDays(d(2026, 2, 9));
    expect(isSameDay(week[0], d(2026, 2, 9))).toBe(true);
  });

  it('monthGrid Feb 2026 (non-leap): 42 cells, first cell Mon Jan 26, in-month Feb 1..28 only', () => {
    const grid = monthGrid(2026, 1, d(2026, 2, 11));
    expect(grid).toHaveLength(42);
    expect(isSameDay(grid[0].date, d(2026, 1, 26))).toBe(true);
    expect(grid[0].inMonth).toBe(false);
    const inMonth = grid.filter((c) => c.inMonth);
    expect(inMonth).toHaveLength(28);
    expect(isSameDay(inMonth[0].date, d(2026, 2, 1))).toBe(true);
    expect(isSameDay(inMonth[inMonth.length - 1].date, d(2026, 2, 28))).toBe(true);
    const todayCells = grid.filter((c) => c.isToday);
    expect(todayCells).toHaveLength(1);
    expect(isSameDay(todayCells[0].date, d(2026, 2, 11))).toBe(true);
  });

  it('monthGrid Feb 2024 leap year has 29 in-month days incl Feb 29', () => {
    const grid = monthGrid(2024, 1, d(2024, 2, 29));
    const inMonth = grid.filter((c) => c.inMonth);
    expect(inMonth).toHaveLength(29);
    expect(isSameDay(inMonth[inMonth.length - 1].date, d(2024, 2, 29))).toBe(true);
    expect(grid.some((c) => c.isToday && isSameDay(c.date, d(2024, 2, 29)))).toBe(true);
  });

  it('monthGrid Dec 2025 spans into Jan 2026 out-of-month cells', () => {
    const grid = monthGrid(2025, 11, d(2025, 12, 25));
    expect(grid.filter((c) => c.inMonth)).toHaveLength(31);
    expect(grid.some((c) => !c.inMonth && isSameDay(c.date, d(2026, 1, 1)))).toBe(true);
  });

  it('shiftMonth crosses year boundaries both ways', () => {
    expect(shiftMonth(2026, 0, -1)).toEqual({ year: 2025, month: 11 });
    expect(shiftMonth(2025, 11, 1)).toEqual({ year: 2026, month: 0 });
    expect(shiftMonth(2026, 1, 1)).toEqual({ year: 2026, month: 2 });
    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2026, month: 0 });
  });
});
