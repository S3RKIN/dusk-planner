/**
 * Реалізація на Supabase (Postgres).
 * У базі колонки в snake_case, у TypeScript — camelCase,
 * тому для кожної сутності є пара функцій-перетворювачів.
 *
 * user_id у запитах не передаємо: у таблицях він має default auth.uid(),
 * а політики RLS самі обмежують рядки поточним користувачем.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import type { DayData, Repo } from './repo';
import type { DashboardWidget, DayEntry, DayTemplate, Goal, GoalKind, GoalPeriod, Project, ProjectStep, StepSchedule, Task, TaskCompletion, TemplateTask, Weekday } from './types';

// ── перетворювачі рядок БД ⇄ доменний тип ──
type Row = Record<string, unknown>;

const goalFromRow = (r: Row): Goal => ({
  id: r.id as string,
  period: r.period as GoalPeriod,
  periodStart: r.period_start as string,
  title: r.title as string,
  kind: r.kind as GoalKind,
  target: r.target as number | null,
  count: r.count as number,
  templateTaskIds: (r.template_task_ids as string[] | null) ?? [],
  doneAt: r.done_at as string | null,
  parentId: r.parent_id as string | null,
  carriedFrom: r.carried_from as string | null,
  sort: r.sort as number,
});
const goalToRow = (g: Goal) => ({
  id: g.id,
  period: g.period,
  period_start: g.periodStart,
  title: g.title,
  kind: g.kind,
  target: g.target,
  count: g.count,
  template_task_ids: g.templateTaskIds,
  done_at: g.doneAt,
  parent_id: g.parentId,
  carried_from: g.carriedFrom,
  sort: g.sort,
});

/** Postgres-тип time повертає '07:30:00' — відрізаємо секунди. */
const timeFromRow = (v: unknown): string | null => (typeof v === 'string' ? v.slice(0, 5) : null);

const templateFromRow = (r: Row): DayTemplate => ({
  id: r.id as string,
  name: r.name as string,
  weekdays: r.weekdays as Weekday[],
  color: r.color as string,
  sort: r.sort as number,
});
const templateToRow = (t: DayTemplate) => ({ id: t.id, name: t.name, weekdays: t.weekdays, color: t.color, sort: t.sort });

const templateTaskFromRow = (r: Row): TemplateTask => ({
  id: r.id as string,
  templateId: r.template_id as string,
  title: r.title as string,
  days: r.days as Weekday[] | null,
  time: timeFromRow(r.time),
  sort: r.sort as number,
  archivedAt: r.archived_at as string | null,
});
const templateTaskToRow = (t: TemplateTask) => ({
  id: t.id,
  template_id: t.templateId,
  title: t.title,
  days: t.days,
  time: t.time,
  sort: t.sort,
  archived_at: t.archivedAt,
});

const completionFromRow = (r: Row): TaskCompletion => ({
  templateTaskId: r.template_task_id as string,
  date: r.date as string,
  doneAt: r.done_at as string,
});

const entryFromRow = (r: Row): DayEntry => ({
  date: r.date as string,
  templateId: r.template_id as string | null,
  note: r.note as string,
});

const taskFromRow = (r: Row): Task => ({
  id: r.id as string,
  date: r.date as string,
  title: r.title as string,
  time: timeFromRow(r.time),
  doneAt: r.done_at as string | null,
  sort: r.sort as number,
});
const taskToRow = (t: Task) => ({ id: t.id, date: t.date, title: t.title, time: t.time, done_at: t.doneAt, sort: t.sort });

const projectFromRow = (r: Row): Project => ({
  id: r.id as string,
  title: r.title as string,
  description: r.description as string,
  color: r.color as string,
  sort: r.sort as number,
  archivedAt: r.archived_at as string | null,
});
const projectToRow = (p: Project) => ({
  id: p.id,
  title: p.title,
  description: p.description,
  color: p.color,
  sort: p.sort,
  archived_at: p.archivedAt,
});

const stepFromRow = (r: Row): ProjectStep => ({
  id: r.id as string,
  projectId: r.project_id as string,
  parentId: r.parent_id as string | null,
  title: r.title as string,
  doneAt: r.done_at as string | null,
  plannedDate: r.planned_date as string | null,
  schedule: (r.schedule as StepSchedule | null) ?? null, // jsonb — приходить готовим об'єктом
  sort: r.sort as number,
});
const stepToRow = (s: ProjectStep) => ({
  id: s.id,
  project_id: s.projectId,
  parent_id: s.parentId,
  title: s.title,
  done_at: s.doneAt,
  planned_date: s.plannedDate,
  schedule: s.schedule,
  sort: s.sort,
});

/** Supabase повертає { data, error } замість винятку — перетворюємо на виняток, щоб TanStack Query його побачив. */
function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

/**
 * Supabase (PostgREST) віддає максимум 1000 рядків за запит, і робить це мовчки.
 * Тому довгі списки читаємо сторінками. `order` — стабільний порядок (ключ таблиці),
 * без нього сторінки могли б перекриватися.
 */
const PAGE = 1000;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function selectAll(make: () => any, order: string[]): Promise<Row[]> {
  const out: Row[] = [];
  for (let from = 0; ; from += PAGE) {
    let q = make();
    for (const col of order) q = q.order(col);
    const rows = check(await q.range(from, from + PAGE - 1)) as Row[];
    out.push(...rows);
    if (rows.length < PAGE) return out;
  }
}

export function createSupabaseRepo(sb: SupabaseClient): Repo {
  return {
    mode: 'supabase',

    async listTemplates() {
      return (await selectAll(() => sb.from('day_templates').select('*'), ['id'])).map(templateFromRow);
    },
    async saveTemplate(t) {
      check(await sb.from('day_templates').upsert(templateToRow(t)));
    },
    async deleteTemplate(id) {
      // template_tasks видаляться каскадно (on delete cascade у міграції)
      check(await sb.from('day_templates').delete().eq('id', id));
    },

    async listTemplateTasks() {
      return (await selectAll(() => sb.from('template_tasks').select('*'), ['id'])).map(templateTaskFromRow);
    },
    async saveTemplateTask(t) {
      check(await sb.from('template_tasks').upsert(templateTaskToRow(t)));
    },

    async getDayData(date, overdueBefore): Promise<DayData> {
      // Чотири незалежні запити — запускаємо паралельно.
      const [c, t, o, e] = await Promise.all([
        sb.from('task_completions').select('*').eq('date', date),
        sb.from('tasks').select('*').eq('date', date),
        overdueBefore
          ? sb.from('tasks').select('*').lt('date', overdueBefore).is('done_at', null)
          : Promise.resolve({ data: [], error: null }),
        sb.from('day_entries').select('*').eq('date', date).maybeSingle(),
      ]);
      const entryRow = check(e) as Row | null;
      return {
        completions: (check(c) as Row[]).map(completionFromRow),
        tasks: (check(t) as Row[]).map(taskFromRow),
        overdue: (check(o) as Row[]).map(taskFromRow),
        entry: entryRow ? entryFromRow(entryRow) : undefined,
      };
    },
    async setCompletion(templateTaskId, date, done) {
      if (done) {
        check(await sb.from('task_completions').upsert({ template_task_id: templateTaskId, date }));
      } else {
        check(await sb.from('task_completions').delete().eq('template_task_id', templateTaskId).eq('date', date));
      }
    },
    async saveDayEntry(e) {
      check(await sb.from('day_entries').upsert({ date: e.date, template_id: e.templateId, note: e.note }));
    },

    async saveTask(t) {
      check(await sb.from('tasks').upsert(taskToRow(t)));
    },
    async listTasks() {
      return (await selectAll(() => sb.from('tasks').select('*'), ['id'])).map(taskFromRow);
    },
    async deleteTask(id) {
      check(await sb.from('tasks').delete().eq('id', id));
    },

    async listProjects() {
      return (await selectAll(() => sb.from('projects').select('*'), ['id'])).map(projectFromRow);
    },
    async saveProject(p) {
      check(await sb.from('projects').upsert(projectToRow(p)));
    },
    async deleteProject(id) {
      // кроки видаляться каскадно
      check(await sb.from('projects').delete().eq('id', id));
    },

    async listSteps() {
      return (await selectAll(() => sb.from('project_steps').select('*'), ['id'])).map(stepFromRow);
    },
    async saveSteps(steps) {
      if (steps.length) check(await sb.from('project_steps').upsert(steps.map(stepToRow)));
    },
    async deleteStep(id) {
      // підкроки видаляться каскадно (parent_id ... on delete cascade)
      check(await sb.from('project_steps').delete().eq('id', id));
    },

    async listStepCompletions() {
      const rows = await selectAll(() => sb.from('step_completions').select('*'), ['step_id', 'date']);
      return rows.map((r) => ({ stepId: r.step_id as string, date: r.date as string, doneAt: r.done_at as string }));
    },
    async setStepCompletion(stepId, date, done) {
      if (done) check(await sb.from('step_completions').upsert({ step_id: stepId, date }));
      else check(await sb.from('step_completions').delete().eq('step_id', stepId).eq('date', date));
    },

    async listDayEntriesBetween(from, to) {
      const rows = await selectAll(() => sb.from('day_entries').select('*').gte('date', from).lte('date', to), ['date']);
      return rows.map(entryFromRow);
    },
    async listCompletionsBetween(from, to) {
      const rows = await selectAll(() => sb.from('task_completions').select('*').gte('date', from).lte('date', to), ['template_task_id', 'date']);
      return rows.map(completionFromRow);
    },
    async listGoals() {
      return (await selectAll(() => sb.from('goals').select('*'), ['id'])).map(goalFromRow);
    },
    async saveGoal(g) {
      check(await sb.from('goals').upsert(goalToRow(g)));
    },
    async deleteGoal(id) {
      check(await sb.from('goals').delete().eq('id', id));
    },

    async listWidgets() {
      const rows = await selectAll(() => sb.from('dashboard_widgets').select('*'), ['id']);
      return rows.map((r) => ({ id: r.id as string, sort: r.sort as number, config: r.config as DashboardWidget['config'] }));
    },
    async saveWidgets(widgets) {
      if (widgets.length) check(await sb.from('dashboard_widgets').upsert(widgets.map((w) => ({ id: w.id, sort: w.sort, config: w.config }))));
    },
    async deleteWidget(id) {
      check(await sb.from('dashboard_widgets').delete().eq('id', id));
    },
  };
}
