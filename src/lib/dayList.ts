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
import type { DayEntry, DayTemplate, ISODate, Task, TaskCompletion, TemplateTask } from '../data/types';
import { weekdayOf } from './dates';

export type DayItem =
  | { kind: 'recurring'; id: string; title: string; time: string | null; done: boolean; task: TemplateTask }
  | { kind: 'oneoff'; id: string; title: string; time: string | null; done: boolean; task: Task };

/**
 * Порядок списку дня:
 *  1. задачі з часом — за годиною (повторювані й разові впереміш);
 *     при однаковому часі повторювані раніше разових;
 *  2. задачі без часу — внизу: спершу повторювані, потім разові, кожні за `sort`.
 * Повертає від'ємне число, якщо `a` має стояти раніше за `b` (стандарт для Array.sort).
 */
export function compareDayItems(a: DayItem, b: DayItem): number {
  if (a.time && b.time && a.time !== b.time) return a.time.localeCompare(b.time);
  if (a.time && !b.time) return -1;
  if (!a.time && b.time) return 1;
  if (a.kind !== b.kind) return a.kind === 'recurring' ? -1 : 1;
  return a.task.sort - b.task.sort;
}

export interface DayView {
  date: ISODate;
  template: DayTemplate | null;
  /** true, якщо шаблон обрано вручну для цього дня. */
  templateOverridden: boolean;
  items: DayItem[];
  /** Невиконані разові задачі з минулих днів (показуємо лише на "сьогодні"). */
  overdue: Task[];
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
}): DayView {
  const { date, today, templates, templateTasks, completions, tasks, entry } = args;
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

  const items = [...recurring, ...oneoff].sort(compareDayItems);
  const overdue =
    date === today
      ? tasks.filter((t) => t.date < today && t.doneAt === null).sort((a, b) => a.date.localeCompare(b.date))
      : [];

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
