import { describe, expect, it } from 'vitest';
import type { DayTemplate, Project, ProjectStep, Task, TemplateTask } from '../data/types';
import { buildDayView, resolveTemplate } from './dayList';
import { describeDays } from './dates';

// 2026-12-07 — понеділок, 2026-12-12 — субота
const MON = '2026-12-07';
const WED = '2026-12-09';
const SAT = '2026-12-12';

const weekdays: DayTemplate = { id: 'wd', name: 'Будні', weekdays: [1, 2, 3, 4, 5], color: '', sort: 0 };
const weekend: DayTemplate = { id: 'we', name: 'Вихідні', weekdays: [6, 7], color: '', sort: 1 };
const tt = (id: string, templateId: string, days: TemplateTask['days'], archivedAt: string | null = null): TemplateTask => ({
  id, templateId, title: id, days, time: null, sort: 0, archivedAt,
});
const tasks: TemplateTask[] = [
  tt('daily', 'wd', null),
  tt('monWedFri', 'wd', [1, 3, 5]),
  tt('tue', 'wd', [2]),
  tt('old', 'wd', null, '2026-01-01T00:00:00Z'),
  tt('walk', 'we', null),
];
const base = { templates: [weekdays, weekend], templateTasks: tasks, completions: [], tasks: [] as Task[], today: MON };

describe('resolveTemplate', () => {
  it('обирає шаблон за днем тижня', () => {
    expect(resolveTemplate(MON, base.templates, undefined).template?.id).toBe('wd');
    expect(resolveTemplate(SAT, base.templates, undefined).template?.id).toBe('we');
  });
  it('ручний вибір має пріоритет', () => {
    const r = resolveTemplate(MON, base.templates, { date: MON, templateId: 'we', note: '' });
    expect(r).toEqual({ template: weekend, overridden: true });
  });
  it('при перетині днів перемагає шаблон з меншим sort', () => {
    const extra: DayTemplate = { ...weekend, id: 'x', weekdays: [1], sort: 5 };
    expect(resolveTemplate(MON, [extra, weekdays], undefined).template?.id).toBe('wd');
  });
});

describe('buildDayView', () => {
  it('фільтрує задачі за правилом повторення й пропускає архівні', () => {
    expect(buildDayView({ ...base, date: MON }).items.map((i) => i.id)).toEqual(['daily', 'monWedFri']);
    expect(buildDayView({ ...base, date: SAT }).items.map((i) => i.id)).toEqual(['walk']);
  });

  it('позначає виконані й рахує прогрес', () => {
    const v = buildDayView({
      ...base,
      date: WED,
      completions: [
        { templateTaskId: 'daily', date: WED, doneAt: '' },
        { templateTaskId: 'monWedFri', date: MON, doneAt: '' }, // інший день — не рахується
      ],
    });
    expect(v.items.find((i) => i.id === 'daily')?.done).toBe(true);
    expect(v.items.find((i) => i.id === 'monWedFri')?.done).toBe(false);
    expect([v.done, v.total]).toEqual([1, 2]);
  });

  it('додає разові задачі дня, а прострочені — лише для сьогодні', () => {
    const oneoff: Task[] = [
      { id: 'a', date: MON, title: 'a', time: null, doneAt: null, sort: 0 },
      { id: 'late', date: '2026-12-01', title: 'late', time: null, doneAt: null, sort: 0 },
      { id: 'lateDone', date: '2026-12-01', title: 'x', time: null, doneAt: 'y', sort: 0 },
    ];
    const today = buildDayView({ ...base, date: MON, tasks: oneoff });
    expect(today.items.map((i) => i.id)).toEqual(['daily', 'monWedFri', 'a']);
    expect(today.overdue.map((t) => t.id)).toEqual(['late']);
    expect(buildDayView({ ...base, date: WED, tasks: oneoff }).overdue).toEqual([]);
  });

  it('сортує за часом; задачі без часу — внизу (спершу повторювані, потім разові)', () => {
    const timed: TemplateTask[] = [
      { ...tt('noTime', 'wd', null), sort: 0 },
      { ...tt('evening', 'wd', null), time: '19:00', sort: 1 },
      { ...tt('morning', 'wd', null), time: '07:30', sort: 2 },
    ];
    const oneoff: Task[] = [
      { id: 'lunch', date: MON, title: 'lunch', time: '12:00', doneAt: null, sort: 0 },
      { id: 'anytime', date: MON, title: 'anytime', time: null, doneAt: null, sort: 1 },
    ];
    const v = buildDayView({ ...base, templateTasks: timed, tasks: oneoff, date: MON });
    expect(v.items.map((i) => i.id)).toEqual(['morning', 'lunch', 'evening', 'noTime', 'anytime']);
  });

  it('день без шаблону — лише разові задачі', () => {
    const v = buildDayView({ ...base, templates: [weekdays], date: SAT });
    expect(v.template).toBeNull();
    expect(v.items).toEqual([]);
  });
});

describe('кроки проєктів у списку дня', () => {
  const project: Project = { id: 'p', title: 'Сайт', description: '', color: '#fff', sort: 0, archivedAt: null };
  const step = (id: string, plannedDate: string | null, done = false, parentId: string | null = null): ProjectStep => ({
    id, projectId: 'p', parentId, title: id, doneAt: done ? 'x' : null, plannedDate, schedule: null, sort: 0,
  });

  it("запланований крок з'являється в дні й рахується в прогресі", () => {
    const v = buildDayView({ ...base, date: MON, steps: [step('s1', MON), step('s2', WED)], projects: [project] });
    expect(v.items.map((i) => i.id)).toEqual(['daily', 'monWedFri', 's1']);
    expect(v.total).toBe(3);
  });

  it('батьківський крок у дні виконаний, лише коли виконані його підкроки', () => {
    const steps = [step('big', MON), step('a', null, true, 'big'), step('b', null, false, 'big')];
    const v = buildDayView({ ...base, date: MON, steps, projects: [project] });
    expect(v.items.find((i) => i.id === 'big')?.done).toBe(false);
  });

  it('прострочені невиконані кроки йдуть у "Прострочені"; кроки архівних проєктів — ні', () => {
    const steps = [step('late', '2026-12-01'), step('lateDone', '2026-12-01', true)];
    expect(buildDayView({ ...base, date: MON, steps, projects: [project] }).overdue.map((i) => i.id)).toEqual(['late']);
    const archived = { ...project, archivedAt: 'x' };
    expect(buildDayView({ ...base, date: MON, steps, projects: [archived] }).overdue).toEqual([]);
  });
});

describe('кроки з розкладом у списку дня', () => {
  const project: Project = { id: 'p', title: 'Спорт', description: '', color: '#fff', sort: 0, archivedAt: null };
  const training: ProjectStep = {
    id: 'tr', projectId: 'p', parentId: null, title: 'Тренування', doneAt: null, plannedDate: null, sort: 0,
    schedule: { startDate: '2026-12-01', days: [1, 3, 5], time: '19:00', count: 10, endDate: null },
  };
  const args = { ...base, steps: [training], projects: [project] };

  it("з'являється в дні з розкладу з часом і сортується за ним", () => {
    const v = buildDayView({ ...args, date: MON });
    const item = v.items.find((i) => i.kind === 'step');
    expect(item).toMatchObject({ id: `tr@${MON}`, time: '19:00', occurrence: MON, done: false });
    expect(buildDayView({ ...args, date: '2026-12-08' }).items.some((i) => i.kind === 'step')).toBe(false); // вівторок
  });

  it('кожна пропущена дата — окремий прострочений пункт; виконана — ні', () => {
    const v = buildDayView({ ...args, date: MON, stepCompletions: [{ stepId: 'tr', date: '2026-12-02', doneAt: '' }] });
    // 2026-12-01 — вівторок, тож до понеділка 7-го в серії лише Ср 2 (виконано) і Пт 4 (пропущено)
    expect(v.overdue.filter((i) => i.kind === 'step').map((i) => i.id)).toEqual(['tr@2026-12-04']);
  });
});

describe('describeDays', () => {
  it('форматує правила', () => {
    expect(describeDays(null)).toBe('щодня');
    expect(describeDays([1, 2, 3, 4, 5])).toBe('Пн–Пт');
    expect(describeDays([6, 7])).toBe('Сб, Нд');
    expect(describeDays([1, 3, 5])).toBe('Пн, Ср, Пт');
  });
});
