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
