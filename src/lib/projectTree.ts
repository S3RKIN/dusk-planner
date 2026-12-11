/**
 * Чиста логіка дерева кроків проєкту: побудова дерева, прогрес, листки.
 *
 * Прогрес = виконані листки / усі листки. Листок — крок без підкроків,
 * тобто конкретна дія. Так 1 великий крок із 10 підкроків важить у 10 разів
 * більше, ніж 1 простий крок — чесніше, ніж рахувати кроки верхнього рівня.
 *
 * Крок з розкладом ("12 тренувань") — листок вагою 12: кожне виконання = 1 дія.
 */
import type { ProjectStep, StepCompletion } from '../data/types';
import { buildSeries } from './schedule';

export interface StepNode {
  step: ProjectStep;
  children: StepNode[];
  depth: number;
}

export interface Progress {
  done: number;
  total: number;
  /** 0..1; для проєкту без кроків — 0. */
  ratio: number;
}

/** Групує кроки за parentId: Map<parentId | null, діти, впорядковані за sort>. */
function childrenMap(steps: ProjectStep[]): Map<string | null, ProjectStep[]> {
  const map = new Map<string | null, ProjectStep[]>();
  for (const s of steps) {
    const list = map.get(s.parentId) ?? [];
    list.push(s);
    map.set(s.parentId, list);
  }
  for (const list of map.values()) list.sort((a, b) => a.sort - b.sort);
  return map;
}

/** Будує дерево кроків одного проєкту. */
export function buildTree(steps: ProjectStep[]): StepNode[] {
  const map = childrenMap(steps);
  const build = (parentId: string | null, depth: number): StepNode[] =>
    (map.get(parentId) ?? []).map((step) => ({ step, depth, children: build(step.id, depth + 1) }));
  return build(null, 0);
}

/** Усі листки піддерева з коренем `id` (сам крок, якщо в нього немає дітей). */
export function leavesOf(id: string, steps: ProjectStep[]): ProjectStep[] {
  const map = childrenMap(steps);
  const out: ProjectStep[] = [];
  const walk = (s: ProjectStep) => {
    const kids = map.get(s.id);
    if (!kids?.length) out.push(s);
    else kids.forEach(walk);
  };
  const root = steps.find((s) => s.id === id);
  if (root) walk(root);
  return out;
}

/** id кроку та всіх його нащадків — для видалення піддерева. */
export function subtreeIds(id: string, steps: ProjectStep[]): string[] {
  const map = childrenMap(steps);
  const out: string[] = [];
  const walk = (sid: string) => {
    out.push(sid);
    (map.get(sid) ?? []).forEach((c) => walk(c.id));
  };
  walk(id);
  return out;
}

/** Внесок одного листка: звичайний — 0/1 або 1/1; з розкладом — виконано/усього дат. */
function leafProgress(s: ProjectStep, completions: StepCompletion[]): { done: number; total: number } {
  if (!s.schedule) return { done: s.doneAt !== null ? 1 : 0, total: 1 };
  const series = buildSeries(s.schedule, completions.filter((c) => c.stepId === s.id));
  return { done: series.done.size, total: series.dates.length };
}

const progressOfLeaves = (leaves: ProjectStep[], completions: StepCompletion[]): Progress => {
  let done = 0;
  let total = 0;
  for (const l of leaves) {
    const p = leafProgress(l, completions);
    done += p.done;
    total += p.total;
  }
  return { done, total, ratio: total ? done / total : 0 };
};

/** Прогрес одного кроку (для звичайного кроку без дітей — 0/1 або 1/1). */
export const stepProgress = (id: string, steps: ProjectStep[], completions: StepCompletion[] = []): Progress =>
  progressOfLeaves(leavesOf(id, steps), completions);

/** Крок виконаний, якщо виконані всі його листки (для кроку з розкладом — усі дати). */
export const isStepDone = (id: string, steps: ProjectStep[], completions: StepCompletion[] = []): boolean => {
  const p = stepProgress(id, steps, completions);
  return p.total > 0 && p.done === p.total;
};

/** Прогрес проєкту. `steps` — кроки саме цього проєкту. */
export function projectProgress(steps: ProjectStep[], completions: StepCompletion[] = []): Progress {
  const parents = new Set(steps.map((s) => s.parentId).filter(Boolean));
  return progressOfLeaves(steps.filter((s) => !parents.has(s.id)), completions);
}
