import { addDays, format, getISODay, parseISO } from 'date-fns';
import { uk } from 'date-fns/locale';
import type { ISODate, Weekday } from '../data/types';

export const toISODate = (d: Date): ISODate => format(d, 'yyyy-MM-dd');
export const todayISO = (): ISODate => toISODate(new Date());

/** parseISO('2026-12-11') дає локальну північ — саме те, що треба для календарних дат. */
export const fromISODate = (s: ISODate): Date => parseISO(s);

export const weekdayOf = (s: ISODate): Weekday => getISODay(fromISODate(s)) as Weekday;

export const shiftDate = (s: ISODate, days: number): ISODate =>
  toISODate(addDays(fromISODate(s), days));

/** "п'ятниця, 11 грудня" */
export const formatLong = (s: ISODate): string =>
  format(fromISODate(s), 'EEEE, d MMMM', { locale: uk });

export const WEEKDAYS: { value: Weekday; short: string }[] = [
  { value: 1, short: 'Пн' },
  { value: 2, short: 'Вт' },
  { value: 3, short: 'Ср' },
  { value: 4, short: 'Чт' },
  { value: 5, short: 'Пт' },
  { value: 6, short: 'Сб' },
  { value: 7, short: 'Нд' },
];

/** [1,2,3,4,5] → "Пн–Пт", [6,7] → "Сб, Нд", усі → "щодня". */
export function describeDays(days: Weekday[] | null): string {
  if (!days || days.length === 7) return 'щодня';
  if (days.length === 0) return 'ніколи';
  const sorted = [...days].sort((a, b) => a - b);
  const isRange = sorted.length >= 3 && sorted.every((d, i) => i === 0 || d === sorted[i - 1] + 1);
  const name = (d: Weekday) => WEEKDAYS[d - 1].short;
  return isRange ? `${name(sorted[0])}–${name(sorted[sorted.length - 1])}` : sorted.map(name).join(', ');
}

/**
 * Чи це повна "людська" дата для плану. Поле type="date" під час набору року
 * видає проміжні значення на кшталт '0002-01-22' — їх не можна зберігати.
 */
export const isPlanDate = (s: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(s) && +s.slice(0, 4) >= 2000 && +s.slice(0, 4) <= 2100;
