import { describe, expect, it } from 'vitest';
import type { Goal } from '../data/types';
import { goalImportOrder, parseBackup } from './backup';

describe('резервна копія', () => {
  it('відкидає чужі файли', () => {
    expect(() => parseBackup('не json')).toThrow('не JSON');
    expect(() => parseBackup('{"a":1}')).toThrow('не резервна копія');
  });

  it('підставляє порожні списки, яких бракує', () => {
    const b = parseBackup('{"app":"dusk-planner","templates":[{"id":"t"}]}');
    expect(b.templates).toHaveLength(1);
    expect(b.goals).toEqual([]);
    expect(b.widgets).toEqual([]);
  });

  it('цілі імпортуються від кварталу до тижня', () => {
    const g = (id: string, period: Goal['period'], periodStart: string) => ({ id, period, periodStart }) as Goal;
    const order = goalImportOrder([g('w2', 'week', '2026-12-14'), g('m', 'month', '2026-12-01'), g('w1', 'week', '2026-12-07'), g('q', 'quarter', '2026-10-01')]);
    expect(order.map((x) => x.id)).toEqual(['q', 'm', 'w1', 'w2']);
  });
});
