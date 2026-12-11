import { describe, expect, it } from 'vitest';
import type { Goal } from '../data/types';
import { carryGoal, goalProgress, goalsSummary, parentPeriodStart, periodDates, periodElapsed, periodStartOf, shiftPeriod, subPeriods, weekDates, weekNumber, weekStartOf } from './goals';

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
    expect(goalProgress(goal({}), []).achieved).toBe(false);
    expect(goalProgress(goal({ doneAt: 'x' }), []).achieved).toBe(true);
    const c = goalProgress(goal({ kind: 'counter', target: 4, count: 3 }), []);
    expect([c.done, c.target, c.ratio, c.achieved]).toEqual([3, 4, 0.75, false]);
    expect(goalProgress(goal({ kind: 'counter', target: 4, count: 6 }), []).ratio).toBe(1); // перевиконання — 100%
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
    const p = goalProgress(g, comps);
    expect([p.done, p.target, p.achieved]).toEqual([3, 5, false]);
  });

  it('підсумок цілей і минулий час — незалежні', () => {
    const s = goalsSummary([goalProgress(goal({ doneAt: 'x' }), []), goalProgress(goal({}), [])]);
    expect([s.achieved, s.total, s.ratio]).toEqual([1, 2, 0.5]);
    expect(periodElapsed(WEEK, 7, new Date(2026, 11, 10, 12))).toBeCloseTo(3.5 / 7);
    expect(periodElapsed(WEEK, 7, new Date(2027, 0, 1))).toBe(1);
  });

  it('перенесення: копія в наступному тижні з обнуленим прогресом', () => {
    const c = carryGoal(goal({ kind: 'counter', target: 3, count: 2 }), 'g2', 0);
    expect([c.id, c.periodStart, c.count, c.carriedFrom]).toEqual(['g2', '2026-12-14', 0, 'g']);
  });
});

describe('місяць і квартал', () => {
  it('межі періодів', () => {
    expect(periodStartOf('month', '2026-12-11')).toBe('2026-12-01');
    expect(periodStartOf('quarter', '2026-12-11')).toBe('2026-10-01');
    expect(periodDates('month', '2026-02-01').length).toBe(28);
    expect(periodDates('quarter', '2026-10-01').length).toBe(92);
    expect(shiftPeriod('quarter', '2026-10-01', 1)).toBe('2027-01-01');
    expect(shiftPeriod('month', '2026-01-01', -1)).toBe('2025-12-01');
  });

  it('тиждень належить місяцю свого четверга', () => {
    expect(parentPeriodStart('week', '2026-11-30')).toBe('2026-12-01'); // Пн 30.11, Чт 3.12
    expect(parentPeriodStart('week', '2026-12-28')).toBe('2026-12-01'); // Пн 28.12, Чт 31.12 — ще грудень
    expect(parentPeriodStart('month', '2026-12-01')).toBe('2026-10-01');
    expect(subPeriods('month', '2026-12-01')).toEqual(['2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28']);
    expect(subPeriods('quarter', '2026-10-01')).toEqual(['2026-10-01', '2026-11-01', '2026-12-01']);
  });

  it('recurring на місяць рахує весь місяць', () => {
    const g = goal({ period: 'month', periodStart: '2026-12-01', kind: 'recurring', target: 20, templateTaskIds: ['wd'] });
    const comps = ['2026-12-01', '2026-12-31', '2026-11-30'].map((date) => ({ templateTaskId: 'wd', date, doneAt: '' }));
    expect(goalProgress(g, comps).done).toBe(2);
  });

  it('linked рахує досягнуті прив\'язані цілі, рекурсивно', () => {
    const q = goal({ id: 'q', period: 'quarter', periodStart: '2026-10-01', kind: 'linked' });
    const m = goal({ id: 'm', period: 'month', periodStart: '2026-12-01', kind: 'linked', parentId: 'q' });
    const w1 = goal({ id: 'w1', parentId: 'm', doneAt: 'x' });
    const w2 = goal({ id: 'w2', parentId: 'm' });
    const m2 = goal({ id: 'm2', period: 'month', periodStart: '2026-11-01', parentId: 'q', doneAt: 'x' });
    let all = [q, m, w1, w2, m2];
    expect(goalProgress(m, [], all)).toMatchObject({ done: 1, target: 2, achieved: false });
    expect(goalProgress(q, [], all)).toMatchObject({ done: 1, target: 2 });
    all = all.map((g) => (g.id === 'w2' ? { ...g, doneAt: 'x' } : g));
    expect(goalProgress(q, [], all)).toMatchObject({ done: 2, target: 2, achieved: true });
    expect(goalProgress(goal({ kind: 'linked' }), [], []).achieved).toBe(false); // без прив'язаних — не досягнуто
  });

  it('перенесення тижня на інший місяць знімає прив\'язку', () => {
    const w = goal({ periodStart: '2026-12-28', parentId: 'm' }); // наступний тиждень — 4.01, він уже січневий
    expect(carryGoal(w, 'x', 0).parentId).toBeNull();
    expect(carryGoal(goal({ parentId: 'm' }), 'x', 0).parentId).toBe('m');
  });
});
