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
import type { DayEntry, DayTemplate, Task, TaskCompletion, TemplateTask, Weekday } from './types';

// ── перетворювачі рядок БД ⇄ доменний тип ──
type Row = Record<string, unknown>;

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

/** Supabase повертає { data, error } замість винятку — перетворюємо на виняток, щоб TanStack Query його побачив. */
function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export function createSupabaseRepo(sb: SupabaseClient): Repo {
  return {
    mode: 'supabase',

    async listTemplates() {
      return (check(await sb.from('day_templates').select('*')) as Row[]).map(templateFromRow);
    },
    async saveTemplate(t) {
      check(await sb.from('day_templates').upsert(templateToRow(t)));
    },
    async deleteTemplate(id) {
      // template_tasks видаляться каскадно (on delete cascade у міграції)
      check(await sb.from('day_templates').delete().eq('id', id));
    },

    async listTemplateTasks() {
      return (check(await sb.from('template_tasks').select('*')) as Row[]).map(templateTaskFromRow);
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
    async deleteTask(id) {
      check(await sb.from('tasks').delete().eq('id', id));
    },
  };
}
