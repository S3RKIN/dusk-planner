/**
 * Розклад кроку проєкту → конкретні дати виконань.
 *
 * Варіант "фіксовані дати": дати визначаються правилом і не зсуваються.
 * Невиконана минула дата — прострочена; відмітити її можна й пізніше,
 * виконання запишеться саме на ту дату.
 *
 * Зміна правила посеред серії: виконання ДО нової дати старту лишаються
 * частиною серії (зараховані), а від дати старту генерується лише залишок.
 * Тож "3 з 12 зроблено, змінив дні" → 3 лишаються, генерується ще 9.
 */
import { addDays, format, getISODay, parseISO } from 'date-fns';
import type { ISODate, StepCompletion, StepSchedule, Weekday } from '../data/types';

/** Запобіжник від нескінченного циклу (напр. обрано 0 днів тижня). */
const MAX_SCAN_DAYS = 366 * 5;

export interface Series {
  /** Усі дати серії за зростанням (зокрема виконання до дати старту). */
  dates: ISODate[];
  /** Дати, у які виконано. */
  done: Set<ISODate>;
}

/** Дати від startDate, що підходять під дні тижня, поки не набрано `limit` або не пройдено endDate. */
function generate(s: StepSchedule, limit: number | null): ISODate[] {
  const out: ISODate[] = [];
  let d = parseISO(s.startDate);
  for (let i = 0; i < MAX_SCAN_DAYS; i++, d = addDays(d, 1)) {
    const iso = format(d, 'yyyy-MM-dd');
    if (s.endDate && iso > s.endDate) break;
    if (limit !== null && out.length >= limit) break;
    if (s.days === null || s.days.includes(getISODay(d) as Weekday)) out.push(iso);
  }
  return out;
}

/** completions — виконання саме цього кроку. */
export function buildSeries(s: StepSchedule, completions: StepCompletion[]): Series {
  const before = completions.map((c) => c.date).filter((d) => d < s.startDate);
  const limit = s.count !== null ? Math.max(0, s.count - before.length) : null;
  const generated = generate(s, s.endDate ? null : limit);
  const dates = [...new Set([...before, ...generated])].sort();
  const inSeries = new Set(dates);
  return { dates, done: new Set(completions.map((c) => c.date).filter((d) => inSeries.has(d))) };
}

export interface ScheduleStats {
  done: number;
  total: number;
  /** Найближча невиконана дата від сьогодні (включно) або null. */
  next: ISODate | null;
  last: ISODate | null;
  /** Минулі невиконані дати. */
  overdue: ISODate[];
}

export function scheduleStats(s: StepSchedule, completions: StepCompletion[], today: ISODate): ScheduleStats {
  const { dates, done } = buildSeries(s, completions);
  return {
    done: done.size,
    total: dates.length,
    next: dates.find((d) => d >= today && !done.has(d)) ?? null,
    last: dates[dates.length - 1] ?? null,
    overdue: dates.filter((d) => d < today && !done.has(d)),
  };
}
