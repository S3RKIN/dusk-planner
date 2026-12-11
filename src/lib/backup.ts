/**
 * Резервна копія: усі дані в один JSON-файл і назад.
 * Навіщо:
 *  - перенести дані з локального режиму в Supabase (експорт тут → імпорт після входу);
 *  - просто мати копію на своєму диску.
 *
 * Працює через інтерфейс Repo, тому однаково для обох сховищ.
 * Імпорт — це upsert: однакові id перезаписуються, решта даних не чіпається.
 */
import type { Repo } from '../data/repo';
import type { DashboardWidget, DayEntry, DayTemplate, Goal, Project, ProjectStep, StepCompletion, Task, TaskCompletion, TemplateTask } from '../data/types';

export interface Backup {
  app: 'dusk-planner';
  version: 1;
  exportedAt: string;
  templates: DayTemplate[];
  templateTasks: TemplateTask[];
  completions: TaskCompletion[];
  dayEntries: DayEntry[];
  tasks: Task[];
  projects: Project[];
  steps: ProjectStep[];
  stepCompletions: StepCompletion[];
  goals: Goal[];
  widgets: DashboardWidget[];
}

const ALL_FROM = '1900-01-01';
const ALL_TO = '2999-12-31';

export async function exportAll(repo: Repo): Promise<Backup> {
  const [templates, templateTasks, completions, dayEntries, tasks, projects, steps, stepCompletions, goals, widgets] = await Promise.all([
    repo.listTemplates(),
    repo.listTemplateTasks(),
    repo.listCompletionsBetween(ALL_FROM, ALL_TO),
    repo.listDayEntriesBetween(ALL_FROM, ALL_TO),
    repo.listTasks(),
    repo.listProjects(),
    repo.listSteps(),
    repo.listStepCompletions(),
    repo.listGoals(),
    repo.listWidgets(),
  ]);
  return { app: 'dusk-planner', version: 1, exportedAt: new Date().toISOString(), templates, templateTasks, completions, dayEntries, tasks, projects, steps, stepCompletions, goals, widgets };
}

/** Перевіряє, що файл — наша резервна копія, і підставляє порожні списки, яких бракує. */
export function parseBackup(text: string): Backup {
  let data: Partial<Backup>;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Це не JSON-файл.');
  }
  if (data?.app !== 'dusk-planner') throw new Error('Це не резервна копія Dusk.');
  const list = <T,>(v: T[] | undefined) => (Array.isArray(v) ? v : []);
  return {
    app: 'dusk-planner',
    version: 1,
    exportedAt: data.exportedAt ?? '',
    templates: list(data.templates),
    templateTasks: list(data.templateTasks),
    completions: list(data.completions),
    dayEntries: list(data.dayEntries),
    tasks: list(data.tasks),
    projects: list(data.projects),
    steps: list(data.steps),
    stepCompletions: list(data.stepCompletions),
    goals: list(data.goals),
    widgets: list(data.widgets),
  };
}

export function countItems(b: Backup): number {
  return b.templates.length + b.templateTasks.length + b.completions.length + b.dayEntries.length + b.tasks.length + b.projects.length + b.steps.length + b.stepCompletions.length + b.goals.length + b.widgets.length;
}

/** Виконує задачі по кілька одночасно: швидше, ніж по одній, і не завалює сервер сотнями запитів. */
async function inBatches<T>(items: T[], fn: (x: T) => Promise<void>, onDone: (n: number) => void, size = 8) {
  for (let i = 0; i < items.length; i += size) {
    const part = items.slice(i, i + size);
    await Promise.all(part.map(fn));
    onDone(part.length);
  }
}

/** Порядок цілей для імпорту: спершу ті, на які інші посилаються (квартали → місяці → тижні, раніші → пізніші). */
const PERIOD_RANK = { quarter: 0, month: 1, week: 2 } as const;
export const goalImportOrder = (goals: Goal[]) =>
  [...goals].sort((a, b) => PERIOD_RANK[a.period] - PERIOD_RANK[b.period] || a.periodStart.localeCompare(b.periodStart));

/**
 * Записує копію в сховище. Порядок важливий для бази: спершу те, на що посилаються
 * (шаблони → їхні задачі → виконання; проєкти → кроки → виконання кроків).
 */
export async function importAll(repo: Repo, b: Backup, onProgress: (done: number, total: number) => void): Promise<void> {
  const total = countItems(b);
  let done = 0;
  const tick = (n: number) => onProgress((done += n), total);

  await inBatches(b.templates, (t) => repo.saveTemplate(t), tick);
  await inBatches(b.templateTasks, (t) => repo.saveTemplateTask(t), tick);
  await inBatches(b.completions, (c) => repo.setCompletion(c.templateTaskId, c.date, true), tick);
  await inBatches(b.dayEntries, (e) => repo.saveDayEntry(e), tick);
  await inBatches(b.tasks, (t) => repo.saveTask(t), tick);
  await inBatches(b.projects, (p) => repo.saveProject(p), tick);
  // усі кроки одним запитом: посилання "крок → батьківський крок" база перевіряє в кінці запиту
  if (b.steps.length) {
    await repo.saveSteps(b.steps);
    tick(b.steps.length);
  }
  await inBatches(b.stepCompletions, (c) => repo.setStepCompletion(c.stepId, c.date, true), tick);
  // цілі по одній, у порядку залежностей (ціль місяця посилається на ціль кварталу)
  await inBatches(goalImportOrder(b.goals), (g) => repo.saveGoal(g), tick, 1);
  if (b.widgets.length) {
    await repo.saveWidgets(b.widgets);
    tick(b.widgets.length);
  }
}
