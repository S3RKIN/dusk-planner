/**
 * Чиста логіка показників дашборда. Усе рахується з тих самих даних, що й список дня:
 * шаблонів, повторюваних задач і їхніх виконань — нічого додатково не зберігається.
 *
 * Шаблон дня береться так само, як у списку дня: ручний вибір на цю дату (entries),
 * інакше — за днем тижня.
 */
import { differenceInCalendarDays, endOfYear, startOfYear } from 'date-fns';
import type { DayEntry, DayTemplate, ISODate, MetricWindow, TaskCompletion, TemplateTask } from '../data/types';
import { fromISODate, shiftDate, toISODate } from './dates';
import { resolveTemplate, taskOccursOn } from './dayList';
import { periodDates, periodStartOf } from './goals';

export const yearStartOf = (date: ISODate): ISODate => toISODate(startOfYear(fromISODate(date)));
export const yearDays = (start: ISODate): number => differenceInCalendarDays(endOfYear(fromISODate(start)), fromISODate(start)) + 1;

/** Діапазон дат вікна: поточний період цілком або останні N днів до сьогодні включно. */
export function windowRange(w: MetricWindow, today: ISODate): { from: ISODate; to: ISODate } {
  if (w === 'last7' || w === 'last30' || w === 'last90') {
    const n = Number(w.slice(4));
    return { from: shiftDate(today, -(n - 1)), to: today };
  }
  if (w === 'year') {
    const from = yearStartOf(today);
    return { from, to: shiftDate(from, yearDays(from) - 1) };
  }
  const dates = periodDates(w, periodStartOf(w, today));
  return { from: dates[0], to: dates[dates.length - 1] };
}

/** Дати від from до to включно. */
export function datesBetween(from: ISODate, to: ISODate): ISODate[] {
  const out: ISODate[] = [];
  for (let d = from; d <= to; d = shiftDate(d, 1)) out.push(d);
  return out;
}

export interface PlanData {
  templates: DayTemplate[];
  templateTasks: TemplateTask[];
  completions: TaskCompletion[];
  /** Налаштування днів (ручний вибір шаблону). Необов'язково. */
  entries?: DayEntry[];
}

/** Map дата → налаштування дня; кешується на об'єкті PlanData, щоб не будувати на кожну дату. */
const entryCache = new WeakMap<DayEntry[], Map<ISODate, DayEntry>>();
function entryOf(date: ISODate, entries: DayEntry[] | undefined): DayEntry | undefined {
  if (!entries?.length) return undefined;
  let m = entryCache.get(entries);
  if (!m) {
    m = new Map(entries.map((e) => [e.date, e]));
    entryCache.set(entries, m);
  }
  return m.get(date);
}

/** Повторювані задачі, заплановані на дату (за шаблоном дня тижня). */
export function scheduledTasks(date: ISODate, d: PlanData): TemplateTask[] {
  const t = resolveTemplate(date, d.templates, entryOf(date, d.entries)).template;
  return t ? d.templateTasks.filter((x) => x.templateId === t.id && taskOccursOn(x, date)) : [];
}

/** Швидкий пошук "чи виконано задачу в дату". */
const doneKey = (id: string, date: ISODate) => `${id}@${date}`;
const doneSet = (cs: TaskCompletion[]) => new Set(cs.map((c) => doneKey(c.templateTaskId, c.date)));

export interface DayRatePoint {
  date: ISODate;
  done: number;
  total: number;
  /** null — у цей день не було запланованих задач (не рахується в середнє). */
  ratio: number | null;
}

/** Виконання повторюваних задач по днях і середнє за дні, коли щось було заплановано. */
export function dayRateSeries(from: ISODate, to: ISODate, d: PlanData): { points: DayRatePoint[]; average: number | null } {
  const done = doneSet(d.completions);
  const points = datesBetween(from, to).map((date) => {
    const tasks = scheduledTasks(date, d);
    const n = tasks.filter((t) => done.has(doneKey(t.id, date))).length;
    return { date, done: n, total: tasks.length, ratio: tasks.length ? n / tasks.length : null };
  });
  const counted = points.filter((p) => p.ratio !== null);
  const average = counted.length ? counted.reduce((s, p) => s + p.ratio!, 0) / counted.length : null;
  return { points, average };
}

/** Скільки разів виконано задачі taskIds у діапазоні. */
export function taskCount(taskIds: string[], from: ISODate, to: ISODate, completions: TaskCompletion[]): number {
  const ids = new Set(taskIds);
  return completions.filter((c) => ids.has(c.templateTaskId) && c.date >= from && c.date <= to).length;
}

/**
 * Серія: скільки запланованих днів поспіль (назад від сьогодні) задачу виконано.
 * Дні, коли задача не запланована, серію не переривають (Пн/Ср/Пт — вівторок не рахується).
 * Сьогоднішній ще не відмічений день теж не перериває: день іще не скінчився.
 */
export function streak(taskIds: string[], today: ISODate, d: PlanData, maxDays = 730): { current: number; best: number } {
  const ids = new Set(taskIds);
  const done = doneSet(d.completions);
  let current = 0;
  let best = 0;
  let run = 0;
  let currentFixed = false;
  for (let i = 0; i < maxDays; i++) {
    const date = shiftDate(today, -i);
    const planned = scheduledTasks(date, d).filter((t) => ids.has(t.id));
    if (!planned.length) continue;
    const ok = planned.some((t) => done.has(doneKey(t.id, date)));
    if (ok) {
      run++;
      best = Math.max(best, run);
    } else if (i === 0) {
      continue; // сьогодні ще можна встигнути
    } else {
      if (!currentFixed) {
        current = run;
        currentFixed = true;
      }
      run = 0;
    }
  }
  if (!currentFixed) current = run;
  return { current, best };
}
