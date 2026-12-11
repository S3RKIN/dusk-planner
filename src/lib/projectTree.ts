/**
 * Чиста логіка дерева кроків проєкту: побудова дерева, прогрес, листки.
 *
 * Прогрес = виконані листки / усі листки. Листок — крок без підкроків,
 * тобто конкретна дія. Так 1 великий крок із 10 підкроків важить у 10 разів
 * більше, ніж 1 простий крок — чесніше, ніж рахувати кроки верхнього рівня.
 */
import type { ProjectStep } from '../data/types';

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

const progressOfLeaves = (leaves: ProjectStep[]): Progress => {
  const done = leaves.filter((s) => s.doneAt !== null).length;
  return { done, total: leaves.length, ratio: leaves.length ? done / leaves.length : 0 };
};

/** Прогрес одного кроку (для кроку без дітей — 0/1 або 1/1). */
export const stepProgress = (id: string, steps: ProjectStep[]): Progress => progressOfLeaves(leavesOf(id, steps));

/** Крок виконаний, якщо виконані всі його листки. */
export const isStepDone = (id: string, steps: ProjectStep[]): boolean => {
  const p = stepProgress(id, steps);
  return p.total > 0 && p.done === p.total;
};

/** Прогрес проєкту. `steps` — кроки саме цього проєкту. */
export function projectProgress(steps: ProjectStep[]): Progress {
  const parents = new Set(steps.map((s) => s.parentId).filter(Boolean));
  return progressOfLeaves(steps.filter((s) => !parents.has(s.id)));
}
