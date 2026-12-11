/**
 * Хуки даних на TanStack Query.
 *
 * Як це працює:
 *  - useQuery кешує результат за ключем (['templates'], ['day', '2026-12-11']).
 *    Повторне відкриття екрана бере дані з кешу миттєво й тихо оновлює їх.
 *  - useMutation змінює дані. Для частих дій (галочка) робимо
 *    "оптимістичне оновлення": спершу міняємо кеш (UI оновлюється одразу),
 *    потім шлемо запит; якщо він упав — повертаємо кеш назад.
 */
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { repo } from '../data';
import type { DayData } from '../data/repo';
import type { DayEntry, DayTemplate, ISODate, Task, TemplateTask } from '../data/types';
import { buildDayView, type DayItem } from '../lib/dayList';
import { todayISO } from '../lib/dates';

export const keys = {
  templates: ['templates'] as const,
  templateTasks: ['templateTasks'] as const,
  day: (date: ISODate) => ['day', date] as const,
  allDays: ['day'] as const,
};

// ───────────── Запити ─────────────

export const useTemplates = () => useQuery({ queryKey: keys.templates, queryFn: () => repo.listTemplates() });

export const useTemplateTasks = () =>
  useQuery({ queryKey: keys.templateTasks, queryFn: () => repo.listTemplateTasks() });

/** Дані дня. Прострочені задачі запитуємо лише для сьогоднішньої дати. */
export function useDayData(date: ISODate) {
  const today = todayISO();
  return useQuery({
    queryKey: keys.day(date),
    queryFn: () => repo.getDayData(date, date === today ? today : undefined),
  });
}

/** Готовий список дня: поєднує три запити й рахує його чистою функцією buildDayView. */
export function useDayView(date: ISODate) {
  const templates = useTemplates();
  const templateTasks = useTemplateTasks();
  const day = useDayData(date);

  const isLoading = templates.isLoading || templateTasks.isLoading || day.isLoading;
  const error = templates.error ?? templateTasks.error ?? day.error;

  const view =
    templates.data && templateTasks.data && day.data
      ? buildDayView({
          date,
          today: todayISO(),
          templates: templates.data,
          templateTasks: templateTasks.data,
          completions: day.data.completions,
          tasks: [...day.data.tasks, ...day.data.overdue],
          entry: day.data.entry,
        })
      : null;

  return { view, isLoading, error, templates: templates.data ?? [] };
}

// ───────────── Допоміжне для оптимістичних оновлень ─────────────

/**
 * Обгортка над useMutation: `optimistic` змінює кеш одразу,
 * при помилці кеш відкочується, а після завершення — перезапитується.
 */
function useOptimistic<V>(opts: {
  mutationFn: (v: V) => Promise<void>;
  /** Які ключі кешу зачіпає мутація (для знімка й відкату). */
  affects: (v: V) => readonly unknown[][];
  optimistic: (qc: QueryClient, v: V) => void;
}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: opts.mutationFn,
    onMutate: async (v: V) => {
      const ks = opts.affects(v);
      await Promise.all(ks.map((k) => qc.cancelQueries({ queryKey: k })));
      const snapshot = ks.map((k) => [k, qc.getQueryData(k)] as const);
      opts.optimistic(qc, v);
      return { snapshot };
    },
    onError: (_err, _v, ctx) => ctx?.snapshot.forEach(([k, data]) => qc.setQueryData(k, data)),
    onSettled: (_d, _e, v) => opts.affects(v).forEach((k) => qc.invalidateQueries({ queryKey: k })),
  });
}

const upsertById = <T extends { id: string }>(list: T[] | undefined, item: T): T[] => {
  const l = list ?? [];
  return l.some((x) => x.id === item.id) ? l.map((x) => (x.id === item.id ? item : x)) : [...l, item];
};

const patchDay = (qc: QueryClient, date: ISODate, fn: (d: DayData) => DayData) =>
  qc.setQueryData<DayData>(keys.day(date), (d) => (d ? fn(d) : d));

// ───────────── Мутації дня ─────────────

/** Поставити / зняти галочку на будь-якому пункті списку дня. */
export function useToggleItem(date: ISODate) {
  const setCompletion = useOptimistic<{ item: DayItem; done: boolean }>({
    mutationFn: async ({ item, done }) => {
      if (item.kind === 'recurring') await repo.setCompletion(item.id, date, done);
      else await repo.saveTask({ ...item.task, doneAt: done ? new Date().toISOString() : null });
    },
    affects: () => [[...keys.day(date)]],
    optimistic: (qc, { item, done }) =>
      patchDay(qc, date, (d) => {
        if (item.kind === 'recurring') {
          const rest = d.completions.filter((c) => c.templateTaskId !== item.id);
          return {
            ...d,
            completions: done ? [...rest, { templateTaskId: item.id, date, doneAt: new Date().toISOString() }] : rest,
          };
        }
        const doneAt = done ? new Date().toISOString() : null;
        const patch = (t: Task) => (t.id === item.id ? { ...t, doneAt } : t);
        return { ...d, tasks: d.tasks.map(patch), overdue: d.overdue.map(patch) };
      }),
  });
  return setCompletion;
}

/** Створити/змінити разову задачу (зокрема перенести на іншу дату). */
export function useSaveTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (t: Task) => repo.saveTask(t),
    // Задача могла переїхати між днями — простіше перезапитати всі дні в кеші.
    onSettled: () => qc.invalidateQueries({ queryKey: keys.allDays }),
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repo.deleteTask(id),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.allDays }),
  });
}

export function useSaveDayEntry() {
  return useOptimistic<DayEntry>({
    mutationFn: (e) => repo.saveDayEntry(e),
    affects: (e) => [[...keys.day(e.date)]],
    optimistic: (qc, e) => patchDay(qc, e.date, (d) => ({ ...d, entry: e })),
  });
}

// ───────────── Мутації шаблонів ─────────────

export function useSaveTemplate() {
  return useOptimistic<DayTemplate>({
    mutationFn: (t) => repo.saveTemplate(t),
    affects: () => [[...keys.templates]],
    optimistic: (qc, t) => qc.setQueryData<DayTemplate[]>(keys.templates, (l) => upsertById(l, t)),
  });
}

export function useDeleteTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repo.deleteTemplate(id),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: keys.templates });
      qc.invalidateQueries({ queryKey: keys.templateTasks });
      qc.invalidateQueries({ queryKey: keys.allDays });
    },
  });
}

export function useSaveTemplateTask() {
  return useOptimistic<TemplateTask>({
    mutationFn: (t) => repo.saveTemplateTask(t),
    affects: () => [[...keys.templateTasks]],
    optimistic: (qc, t) => qc.setQueryData<TemplateTask[]>(keys.templateTasks, (l) => upsertById(l, t)),
  });
}
