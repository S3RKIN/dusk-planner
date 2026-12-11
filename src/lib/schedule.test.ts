import { describe, expect, it } from 'vitest';
import type { StepCompletion, StepSchedule } from '../data/types';
import { buildSeries, scheduleStats } from './schedule';

// 2026-12-14 — понеділок
const base: StepSchedule = { startDate: '2026-12-14', days: [1, 3, 5], time: '19:00', count: 5, endDate: null };
const done = (...dates: string[]): StepCompletion[] => dates.map((date) => ({ stepId: 's', date, doneAt: '' }));

describe('buildSeries', () => {
  it('N разів у обрані дні тижня від дати старту', () => {
    expect(buildSeries(base, []).dates).toEqual(['2026-12-14', '2026-12-16', '2026-12-18', '2026-12-21', '2026-12-23']);
  });

  it('щодня до кінцевої дати', () => {
    const s: StepSchedule = { ...base, days: null, count: null, endDate: '2026-12-17' };
    expect(buildSeries(s, []).dates).toEqual(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17']);
  });

  it('зараховує лише виконання в дати серії', () => {
    const r = buildSeries(base, done('2026-12-14', '2026-12-15'));
    expect([...r.done]).toEqual(['2026-12-14']);
  });

  it('зміна правила: виконання до нової дати старту лишаються, генерується залишок', () => {
    // зроблено Пн і Ср, далі змінили на Вт/Чт з 17-го
    const changed: StepSchedule = { ...base, startDate: '2026-12-17', days: [2, 4] };
    const r = buildSeries(changed, done('2026-12-14', '2026-12-16'));
    expect(r.dates).toEqual(['2026-12-14', '2026-12-16', '2026-12-17', '2026-12-22', '2026-12-24']);
    expect(r.done.size).toBe(2);
  });

  it('жодного дня тижня — порожня серія без зависання', () => {
    expect(buildSeries({ ...base, days: [] }, []).dates).toEqual([]);
  });
});

describe('scheduleStats', () => {
  it('рахує виконане, наступну дату й пропущені (фіксовані дати)', () => {
    const st = scheduleStats(base, done('2026-12-14'), '2026-12-19');
    expect(st).toMatchObject({ done: 1, total: 5, next: '2026-12-21', last: '2026-12-23' });
    expect(st.overdue).toEqual(['2026-12-16', '2026-12-18']);
  });

  it('прострочену дату можна виконати пізніше — вона закривається', () => {
    expect(scheduleStats(base, done('2026-12-14', '2026-12-16'), '2026-12-19').overdue).toEqual(['2026-12-18']);
  });
});
