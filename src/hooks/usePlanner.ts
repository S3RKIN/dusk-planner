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
import type { DashboardWidget, DayEntry, DayTemplate, Goal, ISODate, Project, ProjectStep, StepCompletion, Task, TemplateTask } from '../data/types';
import { buildDayView, type DayItem } from '../lib/dayList';
import { todayISO } from '../lib/dates';
import { leavesOf } from '../lib/projectTree';

export const keys = {
  templates: ['templates'] as const,
  templateTasks: ['templateTasks'] as const,
  day: (date: ISODate) => ['day', date] as const,
  allDays: ['day'] as const,
  /** Усі разові задачі — для календаря. Під ['day'], тож зміна задачі оновить і його. */
  allTasks: ['day', 'tasks'] as const,
  projects: ['projects'] as const,
  steps: ['steps'] as const,
  stepCompletions: ['stepCompletions'] as const,
  goals: ['goals'] as const,
  widgets: ['widgets'] as const,
  /** Виконання повторюваних задач за діапазон — для цілей "N разів за тиждень". */
  rangeCompletions: (from: ISODate, to: ISODate) => ['rangeCompletions', from, to] as const,
  allRangeCompletions: ['rangeCompletions'] as const,
  /** Під префіксом ['day'], тож зміна будь-якого дня оновить і ці діапазони. */
  rangeEntries: (from: ISODate, to: ISODate) => ['day', 'entries', from, to] as const,
};

// ───────────── Запити ─────────────

export const useTemplates = () => useQuery({ queryKey: keys.templates, queryFn: () => repo.listTemplates() });

export const useTemplateTasks = () =>
  useQuery({ queryKey: keys.templateTasks, queryFn: () => repo.listTemplateTasks() });

export const useProjects = () => useQuery({ queryKey: keys.projects, queryFn: () => repo.listProjects() });
export const useSteps = () => useQuery({ queryKey: keys.steps, queryFn: () => repo.listSteps() });
export const useStepCompletions = () =>
  useQuery({ queryKey: keys.stepCompletions, queryFn: () => repo.listStepCompletions() });
export const useWidgets = () => useQuery({ queryKey: keys.widgets, queryFn: () => repo.listWidgets() });
export const useRangeEntries = (from: ISODate, to: ISODate) =>
  useQuery({ queryKey: keys.rangeEntries(from, to), queryFn: () => repo.listDayEntriesBetween(from, to) });
export const useAllTasks = () => useQuery({ queryKey: keys.allTasks, queryFn: () => repo.listTasks() });
export const useGoals = () => useQuery({ queryKey: keys.goals, queryFn: () => repo.listGoals() });
export const useRangeCompletions = (from: ISODate, to: ISODate) =>
  useQuery({ queryKey: keys.rangeCompletions(from, to), queryFn: () => repo.listCompletionsBetween(from, to) });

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
  const projects = useProjects();
  const steps = useSteps();
  const stepCompletions = useStepCompletions();

  const all = [templates, templateTasks, day, projects, steps, stepCompletions];
  const isLoading = all.some((q) => q.isLoading);
  const error = all.find((q) => q.error)?.error ?? null;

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
          steps: steps.data ?? [],
          projects: projects.data ?? [],
          stepCompletions: stepCompletions.data ?? [],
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
  /** Додаткові дії після завершення (напр. оновити пов'язані запити). */
  onSettled?: (qc: QueryClient) => void;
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
    onSettled: (_d, _e, v) => {
      opts.affects(v).forEach((k) => qc.invalidateQueries({ queryKey: k }));
      opts.onSettled?.(qc);
    },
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
  const qc = useQueryClient();
  const toggleStep = useToggleStep();
  const setStepCompletion = useSetStepCompletion();
  const dayToggle = useOptimistic<{ item: DayItem; done: boolean }>({
    mutationFn: async ({ item, done }) => {
      if (item.kind === 'recurring') await repo.setCompletion(item.id, date, done);
      else if (item.kind === 'oneoff') await repo.saveTask({ ...item.task, doneAt: done ? new Date().toISOString() : null });
    },
    affects: () => [[...keys.day(date)], [...keys.allRangeCompletions], [...keys.allTasks]],
    optimistic: (_qc, { item, done }) =>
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
  // Кроки проєктів живуть у кеші ['steps'], тому для них окрема мутація.
  return {
    mutate: (v: { item: DayItem; done: boolean }) =>
      v.item.kind !== 'step'
        ? dayToggle.mutate(v)
        : v.item.occurrence // дата з розкладу — відмічаємо саме її (навіть якщо прострочена)
          ? setStepCompletion.mutate({ stepId: v.item.task.id, date: v.item.occurrence, done: v.done })
          : toggleStep.mutate({ id: v.item.task.id, done: v.done }),
  };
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
    // діапазони днів (показники, плитки тижня) теж мають побачити новий шаблон
    onSettled: (qc) => qc.invalidateQueries({ queryKey: ['day', 'entries'] }),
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

// ───────────── Мутації проєктів ─────────────

export function useSaveProject() {
  return useOptimistic<Project>({
    mutationFn: (p) => repo.saveProject(p),
    affects: () => [[...keys.projects]],
    optimistic: (qc, p) => qc.setQueryData<Project[]>(keys.projects, (l) => upsertById(l, p)),
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repo.deleteProject(id),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: keys.projects });
      qc.invalidateQueries({ queryKey: keys.steps });
    },
  });
}

/** Зберегти кілька кроків одразу (оптимістично). */
export function useSaveSteps() {
  return useOptimistic<ProjectStep[]>({
    mutationFn: (steps) => repo.saveSteps(steps),
    affects: () => [[...keys.steps]],
    optimistic: (qc, steps) =>
      qc.setQueryData<ProjectStep[]>(keys.steps, (l) => steps.reduce((acc, s) => upsertById(acc, s), l ?? [])),
  });
}

/**
 * Відмітити крок. Для кроку з підкроками відмічаються всі його листки —
 * батьківський крок "виконаний", коли виконані всі листки.
 */
export function useToggleStep() {
  const qc = useQueryClient();
  const save = useSaveSteps();
  return {
    mutate: ({ id, done }: { id: string; done: boolean }) => {
      const all = qc.getQueryData<ProjectStep[]>(keys.steps) ?? [];
      const doneAt = done ? new Date().toISOString() : null;
      const changed = leavesOf(id, all)
        .filter((s) => !s.schedule) // крок з розкладом відмічається по датах, а не цілком
        .filter((s) => (s.doneAt !== null) !== done) // не чіпаємо вже відмічені — зберігаємо їхню дату
        .map((s) => ({ ...s, doneAt }));
      if (changed.length) save.mutate(changed);
    },
  };
}

export function useDeleteStep() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repo.deleteStep(id),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.steps }),
  });
}

/** Відмітити/зняти виконання кроку з розкладом у конкретну дату (оптимістично). */
export function useSetStepCompletion() {
  return useOptimistic<{ stepId: string; date: ISODate; done: boolean }>({
    mutationFn: ({ stepId, date, done }) => repo.setStepCompletion(stepId, date, done),
    affects: () => [[...keys.stepCompletions]],
    optimistic: (qc, { stepId, date, done }) =>
      qc.setQueryData<StepCompletion[]>(keys.stepCompletions, (l = []) => {
        const rest = l.filter((c) => !(c.stepId === stepId && c.date === date));
        return done ? [...rest, { stepId, date, doneAt: new Date().toISOString() }] : rest;
      }),
  });
}

// ───────────── Цілі ─────────────

export function useSaveGoal() {
  return useOptimistic<Goal>({
    mutationFn: (g) => repo.saveGoal(g),
    affects: () => [[...keys.goals]],
    optimistic: (qc, g) => qc.setQueryData<Goal[]>(keys.goals, (l) => upsertById(l, g)),
  });
}

export function useDeleteGoal() {
  return useOptimistic<string>({
    mutationFn: (id) => repo.deleteGoal(id),
    affects: () => [[...keys.goals]],
    optimistic: (qc, id) => qc.setQueryData<Goal[]>(keys.goals, (l) => (l ?? []).filter((g) => g.id !== id)),
  });
}

// ───────────── Дашборд ─────────────

/** Зберегти віджети (увесь змінений список — напр. після перестановки). */
export function useSaveWidgets() {
  return useOptimistic<DashboardWidget[]>({
    mutationFn: (ws) => repo.saveWidgets(ws),
    affects: () => [[...keys.widgets]],
    optimistic: (qc, ws) => qc.setQueryData<DashboardWidget[]>(keys.widgets, (l) => ws.reduce((acc, w) => upsertById(acc, w), l ?? [])),
  });
}

export function useDeleteWidget() {
  return useOptimistic<string>({
    mutationFn: (id) => repo.deleteWidget(id),
    affects: () => [[...keys.widgets]],
    optimistic: (qc, id) => qc.setQueryData<DashboardWidget[]>(keys.widgets, (l) => (l ?? []).filter((w) => w.id !== id)),
  });
}
