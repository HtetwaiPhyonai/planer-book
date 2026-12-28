export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function todayKey(): string {
  return toDateKey(new Date());
}

export function yearFromDateKey(key: string): number {
  return Number(key.slice(0, 4)) || new Date().getFullYear();
}

export function monthKeyFromDateKey(key: string): string {
  return key.slice(0, 7);
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInYear(year: number): number {
  return isLeapYear(year) ? 366 : 365;
}

export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function getDayOfYear(key: string): number {
  const dt = parseDateKey(key);
  const start = new Date(dt.getFullYear(), 0, 1, 12, 0, 0);
  const diffMs = dt.getTime() - start.getTime();
  return Math.floor(diffMs / 86400000) + 1;
}

export function shiftDateKey(key: string, deltaDays: number): string {
  const dt = parseDateKey(key);
  dt.setDate(dt.getDate() + deltaDays);
  return toDateKey(dt);
}

/**
 * ISO-8601 week key (Monday start), e.g., "2026-W53" or "2026-W01".
 */
export function getISOWeekKey(dateKey: string): string {
  const date = parseDateKey(dateKey);
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0);
  const dayNr = (target.getDay() + 6) % 7; // Mon=0 .. Sun=6
  target.setDate(target.getDate() - dayNr + 3); // Nearest Thursday
  const firstThursday = new Date(target.getFullYear(), 0, 4, 12, 0, 0);
  const firstDayNr = (firstThursday.getDay() + 6) % 7;
  firstThursday.setDate(firstThursday.getDate() - firstDayNr + 3);
  const weekNo = 1 + Math.round((target.getTime() - firstThursday.getTime()) / (7 * 86400000));
  return `${target.getFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/**
 * Returns the 7 YYYY-MM-DD keys (Monday -> Sunday) for the ISO week containing `dateKey`.
 */
export function getISOWeekDates(dateKey: string): string[] {
  const dt = parseDateKey(dateKey);
  const offsetFromMonday = (dt.getDay() + 6) % 7; // Mon=0 .. Sun=6
  const monday = new Date(dt);
  monday.setDate(dt.getDate() - offsetFromMonday);
  return Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    return toDateKey(d);
  });
}

export function getMondayOfISOWeek(weekKey: string): string {
  const match = /^(\d{4})-W(\d{2})$/.exec(weekKey);
  if (!match) return getISOWeekDates(todayKey())[0];
  const year = Number(match[1]);
  const week = Number(match[2]);
  const jan4 = new Date(year, 0, 4, 12, 0, 0);
  const dayNr = (jan4.getDay() + 6) % 7;
  const firstMonday = new Date(jan4);
  firstMonday.setDate(jan4.getDate() - dayNr);
  const target = new Date(firstMonday);
  target.setDate(firstMonday.getDate() + (week - 1) * 7);
  return toDateKey(target);
}

export function shiftWeekKey(weekKey: string, deltaWeeks: number): string {
  const monday = getMondayOfISOWeek(weekKey);
  return getISOWeekKey(shiftDateKey(monday, deltaWeeks * 7));
}

export function formatWeekRange(weekDates: string[]): string {
  if (weekDates.length < 7) return '';
  const start = parseDateKey(weekDates[0]);
  const end = parseDateKey(weekDates[6]);
  const sameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
  const sameYear = start.getFullYear() === end.getFullYear();

  const startStr = start.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
  const endStr = end.toLocaleDateString('en-US', {
    ...(sameMonth ? {} : { month: 'short' }),
    day: 'numeric',
    year: 'numeric',
  });
  return `${startStr} – ${endStr}`;
}

export function formatLongDate(key: string): string {
  return parseDateKey(key).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatMediumDate(key: string): string {
  return parseDateKey(key).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatShortDate(key: string): string {
  return parseDateKey(key).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatWeekdayShort(key: string): string {
  return parseDateKey(key).toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 3);
}

export function formatDayNumber(key: string): string {
  return String(parseDateKey(key).getDate()).padStart(2, '0');
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return new Date(year, monthIndex, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatMonthName(monthIndex: number): string {
  return new Date(2026, monthIndex, 1).toLocaleDateString('en-US', { month: 'long' });
}

export function toMonthKey(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

/**
 * Monday-start calendar cells for a single month (always 35 or 42 cells).
 */
export function getMonthCalendarCells(
  year: number,
  monthIndex: number,
  compact = false
): {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}[] {
  const firstDay = new Date(year, monthIndex, 1, 12, 0, 0);
  const offsetFromMonday = (firstDay.getDay() + 6) % 7; // Mon=0 .. Sun=6
  const totalDays = daysInMonth(year, monthIndex);
  const rawCount = offsetFromMonday + totalDays;
  const cellCount = compact ? (rawCount <= 35 ? 35 : 42) : 42;
  const gridStart = new Date(year, monthIndex, 1 - offsetFromMonday, 12, 0, 0);
  const cells: { dateKey: string; dayNumber: number; inCurrentMonth: boolean }[] = [];

  for (let i = 0; i < cellCount; i += 1) {
    const dt = new Date(gridStart);
    dt.setDate(gridStart.getDate() + i);
    cells.push({
      dateKey: toDateKey(dt),
      dayNumber: dt.getDate(),
      inCurrentMonth: dt.getMonth() === monthIndex,
    });
  }

  return cells;
}

export function relativeDayLabel(key: string): string {
  const t = todayKey();
  if (key === t) return 'Today';
  if (key === shiftDateKey(t, -1)) return 'Yesterday';
  if (key === shiftDateKey(t, 1)) return 'Tomorrow';
  return formatMediumDate(key);
}

export function getMonthDateBounds(year: number, monthIndex: number): { start: string; end: string } {
  const m = String(monthIndex + 1).padStart(2, '0');
  const endDay = String(daysInMonth(year, monthIndex)).padStart(2, '0');
  return {
    start: `${year}-${m}-01`,
    end: `${year}-${m}-${endDay}`,
  };
}

/**
 * Returns the next Monday strictly after `fromDateKey` (ISO Monday-start).
 */
export function getNextMondayKey(fromDateKey: string): string {
  const dt = parseDateKey(fromDateKey);
  const dow = dt.getDay(); // Sun=0, Mon=1, ..., Sat=6
  const daysUntilNextMonday = dow === 0 ? 1 : 8 - dow;
  return shiftDateKey(fromDateKey, daysUntilNextMonday);
}

