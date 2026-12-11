/**
 * Чиста логіка цілей: межі тижня, прогрес цілі, перенесення.
 *
 * Прогрес цілей і "скільки часу минуло" — дві незалежні величини (як ти й хотів):
 * goalsSummary рахує лише цілі, periodElapsed — лише час. Дашборд покаже обидві.
 */
import { addDays, getISOWeek, startOfISOWeek } from 'date-fns';
import type { Goal, ISODate, TaskCompletion } from '../data/types';
import { fromISODate, toISODate } from './dates';

/** Понеділок тижня, до якого належить дата. */
export const weekStartOf = (date: ISODate): ISODate => toISODate(startOfISOWeek(fromISODate(date)));

/** 7 дат тижня, Пн–Нд. */
export const weekDates = (start: ISODate): ISODate[] => Array.from({ length: 7 }, (_, i) => toISODate(addDays(fromISODate(start), i)));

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
 * Прогрес однієї цілі. `completions` — виконання повторюваних задач за її період
 * (функція сама відфільтрує потрібні дати й задачі).
 */
export function goalProgress(goal: Goal, completions: TaskCompletion[], periodDates: ISODate[]): GoalProgress {
  let done: number;
  let target: number;
  if (goal.kind === 'check') {
    done = goal.doneAt ? 1 : 0;
    target = 1;
  } else {
    target = Math.max(1, goal.target ?? 1);
    if (goal.kind === 'counter') done = goal.count;
    else {
      const ids = new Set(goal.templateTaskIds);
      const dates = new Set(periodDates);
      done = completions.filter((c) => ids.has(c.templateTaskId) && dates.has(c.date)).length;
    }
  }
  return { done, target, ratio: Math.min(1, done / target), achieved: done >= target };
}

/** Скільки цілей досягнуто. Перенесені далі цілі лишаються в своєму тижні як "не досягнуті" — для чесної статистики. */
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

/** Копія цілі на наступний тиждень: прогрес обнуляється, оригінал лишається в своєму тижні. */
export function carryGoal(goal: Goal, id: string, sort: number): Goal {
  return {
    ...goal,
    id,
    periodStart: toISODate(addDays(fromISODate(goal.periodStart), 7)),
    count: 0,
    doneAt: null,
    carriedFrom: goal.id,
    sort,
  };
}
