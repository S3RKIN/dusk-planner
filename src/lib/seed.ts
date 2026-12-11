/** Приклад для першого запуску: "Будні" і "Вихідні" з кількома задачами. */
import { newId, repo } from '../data';
import type { DayTemplate, TemplateTask, Weekday } from '../data/types';

export async function seedExample(): Promise<void> {
  const weekdays: DayTemplate = { id: newId(), name: 'Будні', weekdays: [1, 2, 3, 4, 5], color: '#5b4ef0', sort: 0 };
  const weekend: DayTemplate = { id: newId(), name: 'Вихідні', weekdays: [6, 7], color: '#f38a5a', sort: 1 };
  const task = (templateId: string, title: string, days: Weekday[] | null, sort: number, time: string | null = null): TemplateTask => ({
    id: newId(),
    templateId,
    title,
    days,
    time,
    sort,
    archivedAt: null,
  });
  await repo.saveTemplate(weekdays);
  await repo.saveTemplate(weekend);
  for (const t of [
    task(weekdays.id, 'Зарядка 15 хв', null, 0, '07:00'),
    task(weekdays.id, 'Переглянути план дня', null, 1),
    task(weekdays.id, 'Англійська 30 хв', [1, 3, 5], 2, '20:00'),
    task(weekdays.id, 'Спортзал', [2, 4], 3, '19:00'),
    task(weekend.id, 'Прогулянка', null, 0),
    task(weekend.id, 'Огляд тижня', [7], 1),
  ]) {
    await repo.saveTemplateTask(t);
  }
}
