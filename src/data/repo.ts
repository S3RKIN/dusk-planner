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
import type { DashboardWidget, DayEntry, DayTemplate, Goal, ISODate, Project, ProjectStep, StepCompletion, Task, TaskCompletion, TemplateTask } from './types';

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

  /** Усі разові задачі (для експорту). */
  listTasks(): Promise<Task[]>;
  saveTask(t: Task): Promise<void>;
  deleteTask(id: string): Promise<void>;

  listProjects(): Promise<Project[]>;
  saveProject(p: Project): Promise<void>;
  /** Видаляє проєкт разом з усіма кроками. */
  deleteProject(id: string): Promise<void>;

  /** Усі кроки всіх проєктів. Їх небагато, а потрібні вони і в проєктах, і в списку дня. */
  listSteps(): Promise<ProjectStep[]>;
  /** Upsert кількох кроків одним запитом (напр. відмітити всі листки великого кроку). */
  saveSteps(steps: ProjectStep[]): Promise<void>;
  /** Видаляє крок разом з усіма підкроками. */
  deleteStep(id: string): Promise<void>;

  /** Виконання кроків з розкладом (усі — потрібні для прогресу й списку дня). */
  listStepCompletions(): Promise<StepCompletion[]>;
  setStepCompletion(stepId: string, date: ISODate, done: boolean): Promise<void>;

  /** Виконання повторюваних задач за діапазон дат (включно) — для цілей "N разів за тиждень". */
  listCompletionsBetween(from: ISODate, to: ISODate): Promise<TaskCompletion[]>;
  /** Налаштування днів за діапазон — щоб показники враховували шаблон, обраний на день вручну. */
  listDayEntriesBetween(from: ISODate, to: ISODate): Promise<DayEntry[]>;

  /** Усі цілі всіх періодів (їх небагато). */
  listGoals(): Promise<Goal[]>;
  saveGoal(g: Goal): Promise<void>;
  deleteGoal(id: string): Promise<void>;

  /** Віджети дашборда. Порожній список — показуємо стандартний набір. */
  listWidgets(): Promise<DashboardWidget[]>;
  /** Зберегти весь список (після додавання, зміни чи перестановки). */
  saveWidgets(widgets: DashboardWidget[]): Promise<void>;
  deleteWidget(id: string): Promise<void>;
}
