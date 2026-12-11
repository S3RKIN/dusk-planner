/**
 * Доменні типи. Це "мова" застосунку: екрани, сховища й логіка
 * працюють саме з ними, а не з рядками бази чи localStorage.
 *
 * Дати зберігаємо як рядки 'YYYY-MM-DD' (ISODate), а не Date:
 *  - день у планері — це календарна дата без часу й часового поясу;
 *  - рядки легко порівнювати ('2026-12-01' < '2026-12-11') і класти в БД.
 */
export type ISODate = string;

/** День тижня за ISO: 1 = понеділок … 7 = неділя. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** Час доби 'HH:MM' (24-годинний). Рядок, бо порівнюється лексикографічно: '07:30' < '18:00'. */
export type TimeOfDay = string;

export interface DayTemplate {
  id: string;
  name: string; // "Будні", "Вихідні"
  weekdays: Weekday[]; // у які дні шаблон застосовується автоматично
  color: string;
  sort: number;
}

export interface TemplateTask {
  id: string;
  templateId: string;
  title: string;
  /** null = щодня; інакше — лише в ці дні тижня. */
  days: Weekday[] | null;
  /** Необов'язковий час; задачі з часом у списку дня йдуть за годиною. */
  time: TimeOfDay | null;
  sort: number;
  /** Видалена задача лише архівується, щоб не зламати історію виконань. */
  archivedAt: string | null;
}

/** Факт виконання повторюваної задачі в конкретну дату. */
export interface TaskCompletion {
  templateTaskId: string;
  date: ISODate;
  doneAt: string;
}

/** Налаштування конкретного дня: ручна заміна шаблону + нотатка. */
export interface DayEntry {
  date: ISODate;
  templateId: string | null; // null = обрати автоматично за днем тижня
  note: string;
}

/** Разова задача на дату. */
export interface Task {
  id: string;
  date: ISODate;
  title: string;
  time: TimeOfDay | null;
  doneAt: string | null;
  sort: number;
}

/** Довгий проєкт: дерево кроків, прогрес рахується за виконаними кінцевими кроками. */
export interface Project {
  id: string;
  title: string;
  description: string;
  color: string;
  sort: number;
  /** Завершений/відкладений проєкт ховається в архів, але не видаляється. */
  archivedAt: string | null;
}

/**
 * Крок проєкту. Кроки утворюють дерево через parentId (null = верхній рівень).
 * "Виконаність" кроку з підкроками обчислюється з його листків,
 * тому doneAt має значення лише для кроків без підкроків.
 */
export interface ProjectStep {
  id: string;
  projectId: string;
  parentId: string | null;
  title: string;
  doneAt: string | null;
  /** Якщо задано — крок з'являється у списку цього дня. */
  plannedDate: ISODate | null;
  /** Розклад повторень. Крок з розкладом завжди листок (без підкроків) і без plannedDate. */
  schedule: StepSchedule | null;
  sort: number;
}

/**
 * Розклад кроку: "12 разів, Пн/Ср/Пт, о 19:00, з 14 грудня" або "щодня до 31 січня".
 * Дати виконань обчислюються з правила (не зберігаються) і фіксовані:
 * пропущена дата лишається на своєму місці й потрапляє в "Прострочені".
 */
export interface StepSchedule {
  startDate: ISODate;
  /** null = щодня. */
  days: Weekday[] | null;
  time: TimeOfDay | null;
  /** Рівно одне з двох: кількість виконань або кінцева дата. */
  count: number | null;
  endDate: ISODate | null;
}

/** Факт виконання кроку з розкладом у конкретну (заплановану) дату. */
export interface StepCompletion {
  stepId: string;
  date: ISODate;
  doneAt: string;
}

/** Період цілі. Ланцюжок: квартал → місяць → тиждень (через parentId). */
export type GoalPeriod = 'week' | 'month' | 'quarter';

/**
 * Тип цілі:
 *  - check: проста галочка "досягнуто / ні";
 *  - counter: лічильник "N з M", змінюється кнопками +/−;
 *  - recurring: рахується сама — скільки разів за період відмічено повторювані задачі templateTaskIds;
 *  - linked: рахується сама — скільки прив'язаних цілей нижчого рівня досягнуто (для місяця й кварталу).
 */
export type GoalKind = 'check' | 'counter' | 'recurring' | 'linked';

export interface Goal {
  id: string;
  period: GoalPeriod;
  /** Перший день періоду: понеділок для тижня, 1-ше число для місяця/кварталу. */
  periodStart: ISODate;
  title: string;
  kind: GoalKind;
  /** Скільки разів треба (counter, recurring); для check — null. */
  target: number | null;
  /** Ручний лічильник (counter). */
  count: number;
  /** Повторювані задачі, чиї виконання рахує ціль recurring. Кілька id — бо одна й та сама
   * задача ("Зарядка") може бути окремо в шаблонах "Будні" і "Вихідні". */
  templateTaskIds: string[];
  /** Коли досягнуто (check). */
  doneAt: string | null;
  /** Ціль вищого рівня, до якої веде ця: тиждень → місяць, місяць → квартал. */
  parentId: string | null;
  /** З якої цілі перенесено (кнопка "перенести на наступний тиждень"). */
  carriedFrom: string | null;
  sort: number;
}

/** Вікно часу для показника: поточний період або останні N днів (включно з сьогодні). */
export type MetricWindow = 'week' | 'month' | 'quarter' | 'year' | 'last7' | 'last30' | 'last90';

/**
 * Налаштування віджета дашборда. Дашборд — це список таких віджетів, які ти сам
 * додаєш, налаштовуєш і переставляєш; зберігаються в базі, тож однакові на всіх пристроях.
 */
export type WidgetConfig =
  /** Прогрес періоду: скільки часу минуло і/або скільки цілей досягнуто — два незалежні показники. */
  | { kind: 'period'; period: 'year' | 'quarter' | 'month' | 'week' | 'day'; showTime: boolean; showGoals: boolean }
  /** Скільки разів виконано повторювану задачу за вікно (опційно — з метою). */
  | { kind: 'taskCount'; taskIds: string[]; window: MetricWindow; target: number | null }
  /** Серія: скільки запланованих днів поспіль задачу виконано. */
  | { kind: 'streak'; taskIds: string[] }
  /** Середнє виконання повторюваних задач по днях + міні-графік. */
  | { kind: 'dayRate'; window: 'last7' | 'last30' | 'last90' }
  /** Прогрес проєкту. */
  | { kind: 'project'; projectId: string };

export interface DashboardWidget {
  id: string;
  sort: number;
  config: WidgetConfig;
}
