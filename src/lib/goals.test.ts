import { describe, expect, it } from 'vitest';
import type { Goal } from '../data/types';
import { carryGoal, goalProgress, goalsSummary, periodElapsed, weekDates, weekNumber, weekStartOf } from './goals';

const WEEK = '2026-12-07'; // понеділок
const dates = weekDates(WEEK);
const goal = (patch: Partial<Goal>): Goal => ({
  id: 'g', period: 'week', periodStart: WEEK, title: 'g', kind: 'check', target: null, count: 0,
  templateTaskIds: [], doneAt: null, parentId: null, carriedFrom: null, sort: 0, ...patch,
});

describe('goals', () => {
  it('межі тижня: понеділок, 7 днів, номер тижня', () => {
    expect(weekStartOf('2026-12-11')).toBe(WEEK); // п'ятниця
    expect(weekStartOf('2026-12-13')).toBe(WEEK); // неділя — ще той самий тиждень
    expect(weekStartOf('2026-12-14')).toBe('2026-12-14');
    expect(dates).toEqual(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13']);
    expect(weekNumber(WEEK)).toBe(50);
  });

  it('check і counter', () => {
    expect(goalProgress(goal({}), [], dates).achieved).toBe(false);
    expect(goalProgress(goal({ doneAt: 'x' }), [], dates).achieved).toBe(true);
    const c = goalProgress(goal({ kind: 'counter', target: 4, count: 3 }), [], dates);
    expect([c.done, c.target, c.ratio, c.achieved]).toEqual([3, 4, 0.75, false]);
    expect(goalProgress(goal({ kind: 'counter', target: 4, count: 6 }), [], dates).ratio).toBe(1); // перевиконання — 100%
  });

  it('recurring рахує виконання обраних задач лише в межах тижня', () => {
    const g = goal({ kind: 'recurring', target: 5, templateTaskIds: ['wd', 'we'] });
    const comps = [
      { templateTaskId: 'wd', date: '2026-12-07', doneAt: '' },
      { templateTaskId: 'wd', date: '2026-12-08', doneAt: '' },
      { templateTaskId: 'we', date: '2026-12-12', doneAt: '' }, // та сама задача з шаблону "Вихідні"
      { templateTaskId: 'other', date: '2026-12-09', doneAt: '' },
      { templateTaskId: 'wd', date: '2026-12-14', doneAt: '' }, // наступний тиждень
    ];
    const p = goalProgress(g, comps, dates);
    expect([p.done, p.target, p.achieved]).toEqual([3, 5, false]);
  });

  it('підсумок цілей і минулий час — незалежні', () => {
    const s = goalsSummary([goalProgress(goal({ doneAt: 'x' }), [], dates), goalProgress(goal({}), [], dates)]);
    expect([s.achieved, s.total, s.ratio]).toEqual([1, 2, 0.5]);
    expect(periodElapsed(WEEK, 7, new Date(2026, 11, 10, 12))).toBeCloseTo(3.5 / 7);
    expect(periodElapsed(WEEK, 7, new Date(2027, 0, 1))).toBe(1);
  });

  it('перенесення: копія в наступному тижні з обнуленим прогресом', () => {
    const c = carryGoal(goal({ kind: 'counter', target: 3, count: 2 }), 'g2', 0);
    expect([c.id, c.periodStart, c.count, c.carriedFrom]).toEqual(['g2', '2026-12-14', 0, 'g']);
  });
});
