import { TASK_STATUSES, type ReorderItem, type Task, type TaskStatus } from '@/types';

export type Columns = Record<TaskStatus, string[]>;
export const ORDER_STEP = 1000;

/** Groups tasks into Kanban columns (task ids), each sorted by `order`. */
export function columnsFromTasks(tasks: Task[]): Columns {
  const columns: Columns = { todo: [], in_progress: [], done: [] };
  const sorted = [...tasks].sort(
    (a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt),
  );
  for (const t of sorted) columns[t.status].push(t.id);
  return columns;
}

export function isStatus(id: unknown): id is TaskStatus {
  return typeof id === 'string' && (TASK_STATUSES as readonly string[]).includes(id);
}

/** Which column a draggable/droppable id belongs to (a column id is its own container). */
export function findColumn(columns: Columns, id: string): TaskStatus | undefined {
  if (isStatus(id)) return id;
  return TASK_STATUSES.find((s) => columns[s].includes(id));
}

/** Moves `id` into column `to` at `index` (removing it from wherever it was). */
export function moveToColumn(columns: Columns, id: string, to: TaskStatus, index: number): Columns {
  const next: Columns = { todo: [], in_progress: [], done: [] };
  for (const s of TASK_STATUSES) next[s] = columns[s].filter((x) => x !== id);
  const clamped = Math.max(0, Math.min(index, next[to].length));
  next[to].splice(clamped, 0, id);
  return next;
}

/**
 * Builds the `/tasks/reorder` payload: every column whose arrangement changed is
 * renumbered (1000, 2000, ...) and only tasks whose status or order differ are sent.
 */
export function computeReorder(
  before: Columns,
  after: Columns,
  tasksById: Map<string, Task>,
): ReorderItem[] {
  const items: ReorderItem[] = [];
  for (const status of TASK_STATUSES) {
    const prev = before[status];
    const next = after[status];
    const unchanged = prev.length === next.length && prev.every((id, i) => id === next[i]);
    if (unchanged) continue;
    next.forEach((id, i) => {
      const task = tasksById.get(id);
      const order = (i + 1) * ORDER_STEP;
      if (task && (task.status !== status || task.order !== order)) {
        items.push({ id, status, order });
      }
    });
  }
  return items;
}
