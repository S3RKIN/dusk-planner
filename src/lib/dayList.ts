/**
 * Серце етапу 1: обчислення списку дня.
 *
 * Ключове рішення: повторювані задачі НЕ копіюються на кожен день.
 * Список дня — це результат чистої функції від:
 *   шаблонів + задач шаблонів + виконань + разових задач + налаштувань дня.
 * Тому зміна шаблону автоматично діє на всі майбутні дні,
 * а минуле лишається чесним (виконання прив'язані до id задачі й дати).
 *
 * Функції тут чисті (без React і без мережі) — їх легко тестувати.
 */
import type { DayEntry, DayTemplate, ISODate, Project, ProjectStep, StepCompletion, Task, TaskCompletion, TemplateTask } from '../data/types';
import { weekdayOf } from './dates';
import { isStepDone } from './projectTree';
import { buildSeries } from './schedule';

/**
 * Пункт списку дня. "Discriminated union": за полем kind TypeScript знає,
 * який тип у task, тож `if (item.kind === 'step') item.project` типобезпечно.
 */
export type DayItem =
  | { kind: 'recurring'; id: string; title: string; time: string | null; done: boolean; task: TemplateTask }
  | { kind: 'oneoff'; id: string; title: string; time: string | null; done: boolean; task: Task }
  | {
      kind: 'step';
      /** Для дати з розкладу — `${stepId}@${date}`, щоб у прострочених кілька дат одного кроку мали різні ключі. */
      id: string;
      title: string;
      time: string | null;
      done: boolean;
      task: ProjectStep;
      project: Project;
      /** Назви батьківських кроків від кореня — щоб у списку дня було видно, до чого належить підкрок. */
      path: string[];
      /** Дата з розкладу, якої стосується пункт; null — для кроку, запланованого вручну (plannedDate). */
      occurrence: ISODate | null;
    };

const KIND_ORDER: Record<DayItem['kind'], number> = { recurring: 0, oneoff: 1, step: 2 };

/** Дата, на яку пункт був запланований (для блоку "Прострочені"). */
export const itemDate = (i: DayItem): ISODate | null =>
  i.kind === 'oneoff' ? i.task.date : i.kind === 'step' ? (i.occurrence ?? i.task.plannedDate) : null;

/**
 * Порядок списку дня:
 *  1. задачі з часом — за годиною (повторювані й разові впереміш);
 *     при однаковому часі повторювані раніше разових;
 *  2. задачі без часу — внизу: спершу повторювані, потім разові, потім кроки проєктів, кожні за `sort`.
 * Повертає від'ємне число, якщо `a` має стояти раніше за `b` (стандарт для Array.sort).
 */
export function compareDayItems(a: DayItem, b: DayItem): number {
  if (a.time && b.time && a.time !== b.time) return a.time.localeCompare(b.time);
  if (a.time && !b.time) return -1;
  if (!a.time && b.time) return 1;
  if (a.kind !== b.kind) return KIND_ORDER[a.kind] - KIND_ORDER[b.kind];
  return a.task.sort - b.task.sort;
}

export interface DayView {
  date: ISODate;
  template: DayTemplate | null;
  /** true, якщо шаблон обрано вручну для цього дня. */
  templateOverridden: boolean;
  items: DayItem[];
  /** Невиконані разові задачі й кроки проєктів з минулих днів (показуємо лише на "сьогодні"). */
  overdue: DayItem[];
  note: string;
  done: number;
  total: number;
}

/** Який шаблон діє в цю дату: ручний вибір → перший (за sort) з підходящим днем тижня. */
export function resolveTemplate(
  date: ISODate,
  templates: DayTemplate[],
  entry: DayEntry | undefined,
): { template: DayTemplate | null; overridden: boolean } {
  if (entry?.templateId) {
    const t = templates.find((x) => x.id === entry.templateId);
    if (t) return { template: t, overridden: true };
  }
  const wd = weekdayOf(date);
  const t = [...templates].sort((a, b) => a.sort - b.sort).find((x) => x.weekdays.includes(wd));
  return { template: t ?? null, overridden: false };
}

/** Чи має повторювана задача з'явитися в цю дату. */
export function taskOccursOn(task: TemplateTask, date: ISODate): boolean {
  if (task.archivedAt) return false;
  return task.days === null || task.days.includes(weekdayOf(date));
}

export function buildDayView(args: {
  date: ISODate;
  today: ISODate;
  templates: DayTemplate[];
  templateTasks: TemplateTask[];
  completions: TaskCompletion[];
  tasks: Task[]; // разові: можна передати всі, функція сама відфільтрує
  entry?: DayEntry;
  /** Кроки всіх проєктів і самі проєкти — для запланованих на день кроків. */
  steps?: ProjectStep[];
  projects?: Project[];
  stepCompletions?: StepCompletion[];
}): DayView {
  const { date, today, templates, templateTasks, completions, tasks, entry, steps = [], projects = [], stepCompletions = [] } = args;
  const { template, overridden } = resolveTemplate(date, templates, entry);

  // Set для O(1) перевірки "чи виконано"
  const doneSet = new Set(completions.filter((c) => c.date === date).map((c) => c.templateTaskId));

  const recurring: DayItem[] = template
    ? templateTasks
        .filter((t) => t.templateId === template.id && taskOccursOn(t, date))
        .map((t) => ({ kind: 'recurring', id: t.id, title: t.title, time: t.time ?? null, done: doneSet.has(t.id), task: t }))
    : [];

  const oneoff: DayItem[] = tasks
    .filter((t) => t.date === date)
    .map((t) => ({ kind: 'oneoff', id: t.id, title: t.title, time: t.time ?? null, done: t.doneAt !== null, task: t }));

  // Кроки проєктів: лише з активних (не архівних) проєктів.
  const activeProjects = new Map(projects.filter((p) => !p.archivedAt).map((p) => [p.id, p]));
  const byId = new Map(steps.map((s) => [s.id, s]));
  const pathOf = (s: ProjectStep): string[] => {
    const out: string[] = [];
    for (let p = s.parentId ? byId.get(s.parentId) : undefined; p; p = p.parentId ? byId.get(p.parentId) : undefined) out.unshift(p.title);
    return out;
  };
  const stepItem = (s: ProjectStep): DayItem | null => {
    const project = activeProjects.get(s.projectId);
    return project
      ? { kind: 'step', id: s.id, title: s.title, time: null, done: isStepDone(s.id, steps, stepCompletions), task: s, project, path: pathOf(s), occurrence: null }
      : null;
  };
  const isItem = (x: DayItem | null): x is DayItem => x !== null;
  const stepItems = steps.filter((s) => !s.schedule && s.plannedDate === date).map(stepItem).filter(isItem);

  // Кроки з розкладом: дати серії обчислюються з правила (як повторювані задачі шаблонів).
  const scheduled = steps
    .filter((s) => s.schedule && activeProjects.has(s.projectId))
    .map((s) => ({ s, series: buildSeries(s.schedule!, stepCompletions.filter((c) => c.stepId === s.id)) }));
  const occurrenceItem = (s: ProjectStep, d: ISODate, done: boolean): DayItem => ({
    kind: 'step',
    id: `${s.id}@${d}`,
    title: s.title,
    time: s.schedule!.time,
    done,
    task: s,
    project: activeProjects.get(s.projectId)!,
    path: pathOf(s),
    occurrence: d,
  });
  for (const { s, series } of scheduled) {
    if (series.dates.includes(date)) stepItems.push(occurrenceItem(s, date, series.done.has(date)));
  }

  const items = [...recurring, ...oneoff, ...stepItems].sort(compareDayItems);

  let overdue: DayItem[] = [];
  if (date === today) {
    const lateTasks: DayItem[] = tasks
      .filter((t) => t.date < today && t.doneAt === null)
      .map((t) => ({ kind: 'oneoff', id: t.id, title: t.title, time: t.time ?? null, done: false, task: t }));
    const lateSteps = steps
      .filter((s) => s.plannedDate !== null && s.plannedDate < today)
      .map(stepItem)
      .filter((x): x is DayItem => x !== null && !x.done);
    // Фіксовані дати: кожна пропущена дата розкладу — окремий прострочений пункт.
    for (const { s, series } of scheduled) {
      for (const d of series.dates) if (d < today && !series.done.has(d)) lateSteps.push(occurrenceItem(s, d, false));
    }
    overdue = [...lateTasks, ...lateSteps].sort((a, b) => (itemDate(a) ?? '').localeCompare(itemDate(b) ?? ''));
  }

  return {
    date,
    template,
    templateOverridden: overridden,
    items,
    overdue,
    note: entry?.note ?? '',
    done: items.filter((i) => i.done).length,
    total: items.length,
  };
}
