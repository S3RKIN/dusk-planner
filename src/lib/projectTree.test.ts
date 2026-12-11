import { describe, expect, it } from 'vitest';
import type { ProjectStep } from '../data/types';
import { buildTree, isStepDone, leavesOf, projectProgress, stepProgress, subtreeIds } from './projectTree';

const s = (id: string, parentId: string | null, done = false, sort = 0): ProjectStep => ({
  id, projectId: 'p', parentId, title: id, doneAt: done ? '2026-12-01T00:00:00Z' : null, plannedDate: null, schedule: null, sort,
});

// Проєкт "Сайт":
//  design (2 підкроки, 1 виконаний)
//    ├ wireframes ✓
//    └ colors
//  code
//    └ backend
//        ├ api ✓
//        └ db ✓
//  deploy ✓
const steps = [
  s('design', null, false, 0), s('wireframes', 'design', true, 0), s('colors', 'design', false, 1),
  s('code', null, false, 1), s('backend', 'code'), s('api', 'backend', true, 0), s('db', 'backend', true, 1),
  s('deploy', null, true, 2),
];

describe('projectTree', () => {
  it('будує дерево з урахуванням sort', () => {
    const tree = buildTree(steps);
    expect(tree.map((n) => n.step.id)).toEqual(['design', 'code', 'deploy']);
    expect(tree[1].children[0].children.map((n) => [n.step.id, n.depth])).toEqual([['api', 2], ['db', 2]]);
  });

  it('прогрес проєкту рахує лише листки', () => {
    // листки: wireframes✓ colors api✓ db✓ deploy✓ → 4/5
    expect(projectProgress(steps)).toEqual({ done: 4, total: 5, ratio: 0.8 });
    expect(projectProgress([])).toEqual({ done: 0, total: 0, ratio: 0 });
  });

  it('батьківський крок виконаний, коли виконані всі листки (власний doneAt ігнорується)', () => {
    expect(isStepDone('code', steps)).toBe(true);
    expect(isStepDone('design', steps)).toBe(false);
    expect(stepProgress('design', steps)).toEqual({ done: 1, total: 2, ratio: 0.5 });
    // виконаний крок, до якого додали підкрок, знову стає невиконаним
    const withNew = [...steps, s('rollback', 'deploy')];
    expect(isStepDone('deploy', withNew)).toBe(false);
  });

  it('крок з розкладом важить стільки, скільки в ньому дат', () => {
    const training = { ...s('training', null), schedule: { startDate: '2026-12-14', days: null, time: null, count: 4, endDate: null } };
    const comps = [
      { stepId: 'training', date: '2026-12-14', doneAt: '' },
      { stepId: 'training', date: '2026-12-15', doneAt: '' },
    ];
    // звичайні листки 4/5 + тренування 2/4 → 6/9
    expect(projectProgress([...steps, training], comps)).toMatchObject({ done: 6, total: 9 });
    expect(isStepDone('training', [training], comps)).toBe(false);
  });

  it('листки й піддерево', () => {
    expect(leavesOf('code', steps).map((x) => x.id)).toEqual(['api', 'db']);
    expect(leavesOf('deploy', steps).map((x) => x.id)).toEqual(['deploy']);
    expect(subtreeIds('code', steps).sort()).toEqual(['api', 'backend', 'code', 'db']);
  });
});
