/**
 * Локальна реалізація: уся "база" — один JSON у localStorage.
 * Використовується, коли не задано ключі Supabase. Дані живуть лише
 * в цьому браузері, тож це режим для розробки/спроби, не для щоденного життя.
 */
import type { DayData, Repo } from './repo';
import { subtreeIds } from '../lib/projectTree';
import type { DashboardWidget, DayEntry, DayTemplate, Goal, Project, ProjectStep, StepCompletion, Task, TaskCompletion, TemplateTask } from './types';

interface LocalDb {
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

const KEY = 'dusk-planner:v1';
const empty = (): LocalDb => ({ templates: [], templateTasks: [], completions: [], dayEntries: [], tasks: [], projects: [], steps: [], stepCompletions: [], goals: [], widgets: [] });

function load(): LocalDb {
  try {
    const db: LocalDb = { ...empty(), ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
    // Дані, збережені до появи поля time, його не мають — підставляємо null.
    db.templateTasks = db.templateTasks.map((t) => ({ ...t, time: t.time ?? null }));
    db.tasks = db.tasks.map((t) => ({ ...t, time: t.time ?? null }));
    db.steps = db.steps.map((s) => ({ ...s, schedule: s.schedule ?? null }));
    return db;
  } catch {
    return empty();
  }
}

/** Читає базу, дає її змінити й записує назад. */
function update(fn: (db: LocalDb) => void): void {
  const db = load();
  fn(db);
  localStorage.setItem(KEY, JSON.stringify(db));
}

function upsert<T>(list: T[], item: T, same: (a: T) => boolean): T[] {
  const i = list.findIndex(same);
  if (i === -1) return [...list, item];
  const copy = [...list];
  copy[i] = item;
  return copy;
}

export const localRepo: Repo = {
  mode: 'local',

  async listTemplates() {
    return load().templates;
  },
  async saveTemplate(t) {
    update((db) => (db.templates = upsert(db.templates, t, (x) => x.id === t.id)));
  },
  async deleteTemplate(id) {
    update((db) => {
      db.templates = db.templates.filter((t) => t.id !== id);
      db.templateTasks = db.templateTasks.filter((t) => t.templateId !== id);
      db.dayEntries = db.dayEntries.map((e) => (e.templateId === id ? { ...e, templateId: null } : e));
    });
  },

  async listTemplateTasks() {
    return load().templateTasks;
  },
  async saveTemplateTask(t) {
    update((db) => (db.templateTasks = upsert(db.templateTasks, t, (x) => x.id === t.id)));
  },

  async getDayData(date, overdueBefore): Promise<DayData> {
    const db = load();
    return {
      completions: db.completions.filter((c) => c.date === date),
      tasks: db.tasks.filter((t) => t.date === date),
      overdue: overdueBefore ? db.tasks.filter((t) => t.date < overdueBefore && t.doneAt === null) : [],
      entry: db.dayEntries.find((e) => e.date === date),
    };
  },
  async setCompletion(templateTaskId, date, done) {
    update((db) => {
      db.completions = db.completions.filter((c) => !(c.templateTaskId === templateTaskId && c.date === date));
      if (done) db.completions.push({ templateTaskId, date, doneAt: new Date().toISOString() });
    });
  },
  async saveDayEntry(e) {
    update((db) => (db.dayEntries = upsert(db.dayEntries, e, (x) => x.date === e.date)));
  },

  async saveTask(t) {
    update((db) => (db.tasks = upsert(db.tasks, t, (x) => x.id === t.id)));
  },
  async listTasks() {
    return load().tasks;
  },
  async deleteTask(id) {
    update((db) => (db.tasks = db.tasks.filter((t) => t.id !== id)));
  },

  async listProjects() {
    return load().projects;
  },
  async saveProject(p) {
    update((db) => (db.projects = upsert(db.projects, p, (x) => x.id === p.id)));
  },
  async deleteProject(id) {
    update((db) => {
      const stepIds = new Set(db.steps.filter((s) => s.projectId === id).map((s) => s.id));
      db.stepCompletions = db.stepCompletions.filter((c) => !stepIds.has(c.stepId));
      db.projects = db.projects.filter((p) => p.id !== id);
      db.steps = db.steps.filter((s) => s.projectId !== id);
    });
  },

  async listSteps() {
    return load().steps;
  },
  async saveSteps(steps) {
    update((db) => {
      for (const s of steps) db.steps = upsert(db.steps, s, (x) => x.id === s.id);
    });
  },
  async deleteStep(id) {
    update((db) => {
      const ids = new Set(subtreeIds(id, db.steps));
      db.steps = db.steps.filter((s) => !ids.has(s.id));
      db.stepCompletions = db.stepCompletions.filter((c) => !ids.has(c.stepId));
    });
  },

  async listStepCompletions() {
    return load().stepCompletions;
  },
  async setStepCompletion(stepId, date, done) {
    update((db) => {
      db.stepCompletions = db.stepCompletions.filter((c) => !(c.stepId === stepId && c.date === date));
      if (done) db.stepCompletions.push({ stepId, date, doneAt: new Date().toISOString() });
    });
  },

  async listDayEntriesBetween(from, to) {
    return load().dayEntries.filter((e) => e.date >= from && e.date <= to);
  },
  async listCompletionsBetween(from, to) {
    return load().completions.filter((c) => c.date >= from && c.date <= to);
  },
  async listGoals() {
    return load().goals;
  },
  async saveGoal(g) {
    update((db) => (db.goals = upsert(db.goals, g, (x) => x.id === g.id)));
  },
  async deleteGoal(id) {
    update((db) => {
      db.goals = db.goals.filter((g) => g.id !== id);
      // перенесені копії лишаються, але вже без посилання на видалену ціль
      // як у Supabase (on delete set null): перенесені й прив'язані цілі лишаються, але без посилання
      db.goals = db.goals.map((g) => ({ ...g, carriedFrom: g.carriedFrom === id ? null : g.carriedFrom, parentId: g.parentId === id ? null : g.parentId }));
    });
  },

  async listWidgets() {
    return load().widgets;
  },
  async saveWidgets(widgets) {
    update((db) => {
      for (const w of widgets) db.widgets = upsert(db.widgets, w, (x) => x.id === w.id);
    });
  },
  async deleteWidget(id) {
    update((db) => (db.widgets = db.widgets.filter((w) => w.id !== id)));
  },
};
