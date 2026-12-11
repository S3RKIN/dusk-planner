/**
 * Чиста логіка цілей: межі періодів (тиждень, місяць, квартал), прогрес, перенесення.
 *
 * Прогрес цілей і "скільки часу минуло" — дві незалежні величини (як ти й хотів):
 * goalsSummary рахує лише цілі, periodElapsed — лише час. Дашборд покаже обидві.
 *
 * Ланцюжок рівнів: квартал → місяць → тиждень. Тиждень належить тому місяцю,
 * в якому його четвер (так рахують номери тижнів за ISO): тиждень 29 грудня – 4 січня — січневий.
 */
import { addDays, addMonths, addWeeks, eachDayOfInterval, endOfMonth, endOfQuarter, getISOWeek, startOfISOWeek, startOfMonth, startOfQuarter } from 'date-fns';
import type { Goal, GoalPeriod, ISODate, TaskCompletion } from '../data/types';
import { fromISODate, toISODate } from './dates';

/** Перший день періоду, до якого належить дата. */
export function periodStartOf(period: GoalPeriod, date: ISODate): ISODate {
  const d = fromISODate(date);
  if (period === 'week') return toISODate(startOfISOWeek(d));
  if (period === 'month') return toISODate(startOfMonth(d));
  return toISODate(startOfQuarter(d));
}

/** Усі дати періоду. */
export function periodDates(period: GoalPeriod, start: ISODate): ISODate[] {
  const d = fromISODate(start);
  const end = period === 'week' ? addDays(d, 6) : period === 'month' ? endOfMonth(d) : endOfQuarter(d);
  return eachDayOfInterval({ start: d, end }).map(toISODate);
}

/** Початок періоду через n періодів (n може бути від'ємним). */
export function shiftPeriod(period: GoalPeriod, start: ISODate, n: number): ISODate {
  const d = fromISODate(start);
  return toISODate(period === 'week' ? addWeeks(d, n) : addMonths(d, period === 'month' ? n : 3 * n));
}

/** Рівень нижче: квартал → місяць → тиждень. */
export const childPeriod = (p: GoalPeriod): GoalPeriod | null => (p === 'quarter' ? 'month' : p === 'month' ? 'week' : null);
/** Рівень вище: тиждень → місяць → квартал. */
export const parentPeriod = (p: GoalPeriod): GoalPeriod | null => (p === 'week' ? 'month' : p === 'month' ? 'quarter' : null);

/** Початок періоду вищого рівня, до якого належить цей (для тижня — за четвергом). */
export function parentPeriodStart(period: GoalPeriod, start: ISODate): ISODate | null {
  const parent = parentPeriod(period);
  if (!parent) return null;
  const anchor = period === 'week' ? toISODate(addDays(fromISODate(start), 3)) : start;
  return periodStartOf(parent, anchor);
}

/** Періоди нижчого рівня всередині цього: тижні місяця (за четвергом) або місяці кварталу. */
export function subPeriods(period: GoalPeriod, start: ISODate): ISODate[] {
  const child = childPeriod(period);
  if (!child) return [];
  const out: ISODate[] = [];
  const end = periodDates(period, start).at(-1)!;
  for (let s = periodStartOf(child, start); s <= end; s = shiftPeriod(child, s, 1)) {
    if (parentPeriodStart(child, s) === start) out.push(s);
  }
  return out;
}

// ── сумісні короткі імена для тижня ──
export const weekStartOf = (date: ISODate): ISODate => periodStartOf('week', date);
export const weekDates = (start: ISODate): ISODate[] => periodDates('week', start);
/** Номер тижня за ISO (як у календарях: тиждень 50). */
export const weekNumber = (start: ISODate): number => getISOWeek(fromISODate(start));

export interface GoalProgress {
  done: number;
  target: number;
  /** 0..1, обрізано до 1 (перевиконання не дає >100%). */
  ratio: number;
  achieved: boolean;
}

/**
 * Прогрес цілі. `completions` — виконання повторюваних задач (функція сама відбере дати періоду цілі).
 * `all` — усі цілі: потрібні для типу linked, який рахує досягнуті прив'язані цілі (рекурсивно:
 * квартал рахує місяці, а ті — свої тижні).
 */
export function goalProgress(goal: Goal, completions: TaskCompletion[], all: Goal[] = []): GoalProgress {
  let done: number;
  let target: number;
  if (goal.kind === 'check') {
    done = goal.doneAt ? 1 : 0;
    target = 1;
  } else if (goal.kind === 'linked') {
    const children = all.filter((g) => g.parentId === goal.id);
    done = children.filter((c) => goalProgress(c, completions, all).achieved).length;
    target = children.length;
    // без прив'язаних цілей нічого рахувати: 0 з 0, не досягнуто
    return { done, target, ratio: target ? done / target : 0, achieved: target > 0 && done >= target };
  } else {
    target = Math.max(1, goal.target ?? 1);
    if (goal.kind === 'counter') done = goal.count;
    else {
      const ids = new Set(goal.templateTaskIds);
      const dates = new Set(periodDates(goal.period, goal.periodStart));
      done = completions.filter((c) => ids.has(c.templateTaskId) && dates.has(c.date)).length;
    }
  }
  return { done, target, ratio: Math.min(1, done / target), achieved: done >= target };
}

/** Скільки цілей досягнуто. Перенесені далі цілі лишаються в своєму періоді як "не досягнуті" — для чесної статистики. */
export function goalsSummary(progress: GoalProgress[]): { achieved: number; total: number; ratio: number } {
  const achieved = progress.filter((p) => p.achieved).length;
  return { achieved, total: progress.length, ratio: progress.length ? achieved / progress.length : 0 };
}

/** Частка періоду [start, start+days), що минула на момент `now` (0..1). */
export function periodElapsed(start: ISODate, days: number, now: Date = new Date()): number {
  const from = fromISODate(start).getTime();
  const r = (now.getTime() - from) / (days * 86_400_000);
  return Math.min(1, Math.max(0, r));
}

/**
 * Копія цілі на наступний період: прогрес обнуляється, оригінал лишається в своєму.
 * Прив'язка до цілі вищого рівня зберігається, лише якщо наступний період усе ще належить їй.
 */
export function carryGoal(goal: Goal, id: string, sort: number): Goal {
  const periodStart = shiftPeriod(goal.period, goal.periodStart, 1);
  const sameParent = parentPeriodStart(goal.period, periodStart) === parentPeriodStart(goal.period, goal.periodStart);
  return {
    ...goal,
    id,
    periodStart,
    count: 0,
    doneAt: null,
    carriedFrom: goal.id,
    parentId: sameParent ? goal.parentId : null,
    sort,
  };
}
