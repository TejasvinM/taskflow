import { makeTask } from '@/test/utils';
import { columnsFromTasks, computeReorder, findColumn, moveToColumn } from './board';

const a = makeTask({ id: 'a', status: 'todo', order: 1000 });
const b = makeTask({ id: 'b', status: 'todo', order: 2000 });
const c = makeTask({ id: 'c', status: 'in_progress', order: 1000 });
const d = makeTask({ id: 'd', status: 'done', order: 5000 });
const tasks = [b, d, c, a];
const byId = new Map(tasks.map((t) => [t.id, t]));

describe('board helpers', () => {
  it('groups tasks into columns sorted by order', () => {
    expect(columnsFromTasks(tasks)).toEqual({ todo: ['a', 'b'], in_progress: ['c'], done: ['d'] });
  });

  it('finds the column of a task or a column id', () => {
    const cols = columnsFromTasks(tasks);
    expect(findColumn(cols, 'c')).toBe('in_progress');
    expect(findColumn(cols, 'done')).toBe('done');
    expect(findColumn(cols, 'zzz')).toBeUndefined();
  });

  it('moves a task between columns at an index', () => {
    const cols = columnsFromTasks(tasks);
    expect(moveToColumn(cols, 'a', 'in_progress', 0)).toEqual({
      todo: ['b'],
      in_progress: ['a', 'c'],
      done: ['d'],
    });
    expect(moveToColumn(cols, 'a', 'done', 99).done).toEqual(['d', 'a']);
  });

  it('only sends changed tasks in changed columns', () => {
    const before = columnsFromTasks(tasks);
    const after = moveToColumn(before, 'a', 'in_progress', 1);
    // todo: [b] -> b becomes 1000; in_progress: [c, a] -> c stays 1000, a becomes 2000. done untouched.
    expect(computeReorder(before, after, byId)).toEqual([
      { id: 'b', status: 'todo', order: 1000 },
      { id: 'a', status: 'in_progress', order: 2000 },
    ]);
  });

  it('returns nothing when the arrangement is unchanged', () => {
    const cols = columnsFromTasks(tasks);
    expect(computeReorder(cols, cols, byId)).toEqual([]);
  });
});
