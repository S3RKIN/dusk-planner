import { describe, expect, it } from 'vitest';
import type { DayTemplate, TaskCompletion, TemplateTask } from '../data/types';
import { dayRateSeries, streak, taskCount, windowRange } from './metrics';

const FRI = '2026-12-11';
const templates: DayTemplate[] = [
  { id: 'wd', name: 'Будні', weekdays: [1, 2, 3, 4, 5], color: '', sort: 0 },
  { id: 'we', name: 'Вихідні', weekdays: [6, 7], color: '', sort: 1 },
];
const tt = (id: string, templateId: string, days: TemplateTask['days'] = null): TemplateTask => ({ id, templateId, title: id, days, time: null, sort: 0, archivedAt: null });
const templateTasks = [tt('gym', 'wd', [1, 3, 5]), tt('read', 'wd'), tt('walk', 'we')];
const c = (id: string, date: string): TaskCompletion => ({ templateTaskId: id, date, doneAt: '' });

describe('metrics', () => {
  it('вікна часу', () => {
    expect(windowRange('last7', FRI)).toEqual({ from: '2026-12-05', to: FRI });
    expect(windowRange('week', FRI)).toEqual({ from: '2026-12-07', to: '2026-12-13' });
    expect(windowRange('month', FRI)).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(windowRange('year', FRI)).toEqual({ from: '2026-01-01', to: '2026-12-31' });
  });

  it('виконання днів: вихідні без задач не рахуються в середнє', () => {
    const d = { templates: [templates[0]], templateTasks, completions: [c('gym', '2026-12-07'), c('read', '2026-12-07'), c('read', '2026-12-08')] };
    const { points, average } = dayRateSeries('2026-12-07', '2026-12-13', d);
    expect(points.map((p) => p.ratio)).toEqual([1, 1, 0, 0, 0, null, null]); // Пн 2/2, Вт 1/1, Ср 0/2, Чт 0/1, Пт 0/2
    expect(average).toBeCloseTo(2 / 5);
  });

  it('враховує шаблон, обраний на день вручну', () => {
    // субота з шаблоном "Будні": у ній gym не запланований (Пн/Ср/Пт), read — так
    const d = { templates, templateTasks, completions: [c('read', '2026-12-12')], entries: [{ date: '2026-12-12', templateId: 'wd', note: '' }] };
    expect(dayRateSeries('2026-12-12', '2026-12-12', d).points[0]).toMatchObject({ done: 1, total: 1 });
    expect(dayRateSeries('2026-12-12', '2026-12-12', { ...d, entries: [] }).points[0]).toMatchObject({ done: 0, total: 1 }); // walk
  });

  it('кількість виконань у діапазоні', () => {
    const cs = [c('gym', '2026-12-07'), c('gym', '2026-12-09'), c('gym', '2026-11-30'), c('read', '2026-12-08')];
    expect(taskCount(['gym'], '2026-12-07', '2026-12-13', cs)).toBe(2);
  });

  it('серія пропускає незаплановані дні і ще не відмічене сьогодні', () => {
    // gym: Пн/Ср/Пт. Виконано 30.11, 2.12, 4.12 (пропущено), 7.12, 9.12; сьогодні (Пт 11.12) ще ні.
    const cs = ['2026-11-30', '2026-12-02', '2026-12-07', '2026-12-09'].map((d) => c('gym', d));
    const s = streak(['gym'], FRI, { templates, templateTasks, completions: cs });
    expect(s).toEqual({ current: 2, best: 2 });
    const s2 = streak(['gym'], FRI, { templates, templateTasks, completions: [...cs, c('gym', '2026-12-04'), c('gym', FRI)] });
    expect(s2).toEqual({ current: 6, best: 6 });
  });
});
