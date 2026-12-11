/**
 * Інтерфейс сховища. Екрани знають лише про нього, а не про Supabase.
 * Це дозволяє:
 *  - працювати локально без бекенду (localRepo) — для розробки й перевірки;
 *  - потім замінити реалізацію (наприклад, на local-first з синхронізацією),
 *    не чіпаючи жодного компонента.
 *
 * Методи save* — це upsert: id генерується на клієнті (crypto.randomUUID()),
 * тому "створити" і "оновити" — одна операція, а нові об'єкти можна
 * одразу показати в інтерфейсі, не чекаючи відповіді сервера.
 */
import type { DayEntry, DayTemplate, ISODate, Task, TaskCompletion, TemplateTask } from './types';

export interface DayData {
  completions: TaskCompletion[];
  tasks: Task[]; // разові задачі цього дня
  overdue: Task[]; // невиконані разові задачі до `before` (лише якщо запитали)
  entry: DayEntry | undefined;
}

export interface Repo {
  readonly mode: 'local' | 'supabase';

  listTemplates(): Promise<DayTemplate[]>;
  saveTemplate(t: DayTemplate): Promise<void>;
  /** Видаляє шаблон разом із його задачами. */
  deleteTemplate(id: string): Promise<void>;

  listTemplateTasks(): Promise<TemplateTask[]>;
  saveTemplateTask(t: TemplateTask): Promise<void>;

  getDayData(date: ISODate, overdueBefore?: ISODate): Promise<DayData>;
  setCompletion(templateTaskId: string, date: ISODate, done: boolean): Promise<void>;
  saveDayEntry(e: DayEntry): Promise<void>;

  saveTask(t: Task): Promise<void>;
  deleteTask(id: string): Promise<void>;
}
