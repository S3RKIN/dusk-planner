/**
 * Чиста логіка календаря.
 *
 * Сітка місяця — завжди 6 тижнів по 7 днів, від понеділка: так висота календаря
 * не стрибає між місяцями. Вміст кожного дня рахує та сама buildDayView, що й екран
 * "Сьогодні", тому календар показує рівно ті самі задачі, кроки й виконання.
 */
import { addDays, startOfISOWeek, startOfMonth } from 'date-fns';
import type { ISODate } from '../data/types';
import { buildDayView, type DayView } from './dayList';
import { fromISODate, toISODate } from './dates';

export const monthStartOf = (date: ISODate): ISODate => toISODate(startOfMonth(fromISODate(date)));

/** 42 дати сітки місяця (6 тижнів × 7 днів, від понеділка). */
export function monthGrid(month: ISODate): ISODate[] {
  const first = startOfISOWeek(startOfMonth(fromISODate(month)));
  return Array.from({ length: 42 }, (_, i) => toISODate(addDays(first, i)));
}

/** Попередній / наступний місяць (n = -1 / 1). */
export function shiftMonth(month: ISODate, n: number): ISODate {
  const d = fromISODate(month);
  return toISODate(new Date(d.getFullYear(), d.getMonth() + n, 1));
}

export interface CalendarDay {
  date: ISODate;
  inMonth: boolean;
  view: DayView;
  /** Пункти для показу в клітинці: спершу разові задачі й кроки, потім повторювані. */
  highlights: DayView['items'];
}

type ViewArgs = Omit<Parameters<typeof buildDayView>[0], 'date' | 'entry'> & {
  entries: { date: ISODate }[];
};

export function buildMonth(month: ISODate, args: ViewArgs): CalendarDay[] {
  const ym = month.slice(0, 7);
  const entries = new Map(args.entries.map((e) => [e.date, e]));
  return monthGrid(month).map((date) => {
    const view = buildDayView({ ...args, date, entry: entries.get(date) as Parameters<typeof buildDayView>[0]['entry'] });
    const rank = (k: string) => (k === 'recurring' ? 1 : 0);
    const highlights = [...view.items].sort((a, b) => rank(a.kind) - rank(b.kind));
    return { date, inMonth: date.slice(0, 7) === ym, view, highlights };
  });
}
