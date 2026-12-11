import type { TemplateTask } from '../data/types';

/**
 * Повторювані задачі, згруповані за назвою: "Зарядка" з шаблонів "Будні" і "Вихідні" — один пункт,
 * і цілі/показники рахують виконання обох.
 */
export function taskGroups(tasks: TemplateTask[]): { title: string; ids: string[] }[] {
  const map = new Map<string, { title: string; ids: string[] }>();
  for (const t of tasks.filter((x) => !x.archivedAt)) {
    const key = t.title.trim().toLowerCase();
    const g = map.get(key) ?? { title: t.title.trim(), ids: [] };
    g.ids.push(t.id);
    map.set(key, g);
  }
  return [...map.values()].sort((a, b) => a.title.localeCompare(b.title, 'uk'));
}
