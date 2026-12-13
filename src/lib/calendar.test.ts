import { describe, expect, it } from 'vitest';
import type { DayTemplate, Task, TemplateTask } from '../data/types';
import { buildMonth, monthGrid, monthStartOf, shiftMonth } from './calendar';

describe('календар', () => {
  it('сітка: 42 дні від понеділка, що містять увесь місяць', () => {
    const g = monthGrid('2026-12-01');
    expect(g).toHaveLength(42);
    expect(g[0]).toBe('2026-11-30'); // понеділок перед 1 грудня (вівторок)
    expect(g).toContain('2026-12-31');
  });

  it('перехід між місяцями й роками', () => {
    expect(shiftMonth('2026-12-01', 1)).toBe('2027-01-01');
    expect(shiftMonth('2026-01-01', -1)).toBe('2025-12-01');
    expect(monthStartOf('2026-12-13')).toBe('2026-12-01');
  });

  it('день показує задачі шаблону й разові, разові — першими', () => {
    const tpl = { id: 't', name: 'Будні', color: '#fff', weekdays: [1, 2, 3, 4, 5], sort: 0 } as DayTemplate;
    const rec = { id: 'r', templateId: 't', title: 'Зарядка', days: null, time: '07:00', sort: 0, archivedAt: null } as unknown as TemplateTask;
    const one = { id: 'o', title: 'Лікар', date: '2026-12-14', time: '15:00', doneAt: null, sort: 0 } as unknown as Task;
    const days = buildMonth('2026-12-01', {
      today: '2026-12-13',
      templates: [tpl],
      templateTasks: [rec],
      completions: [{ templateTaskId: 'r', date: '2026-12-14' } as never],
      tasks: [one],
      entries: [],
    });
    const mon = days.find((d) => d.date === '2026-12-14')!;
    expect(mon.view.total).toBe(2);
    expect(mon.view.done).toBe(1);
    expect(mon.highlights.map((i) => i.title)).toEqual(['Лікар', 'Зарядка']);
    expect(days.find((d) => d.date === '2026-12-13')!.view.total).toBe(0); // неділя — без шаблону
    expect(days.find((d) => d.date === '2026-11-30')!.inMonth).toBe(false);
  });
});
