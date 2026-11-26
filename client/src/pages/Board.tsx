import { useCallback, useMemo, useRef, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { BoardColumn } from '@/components/tasks/BoardColumn';
import { TaskCard } from '@/components/tasks/TaskCard';
import { useReorderTasksMutation, useTasksQuery } from '@/api/tasks';
import { getErrorMessage } from '@/api/client';
import { useTaskModal } from '@/hooks/useTaskModal';
import {
  columnsFromTasks,
  computeReorder,
  findColumn,
  isStatus,
  moveToColumn,
  type Columns,
} from '@/lib/board';
import { STATUS_LABELS } from '@/lib/utils';
import { TASK_STATUSES, type Task, type TaskFilters } from '@/types';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/** The board shows every task, ordered within each column. */
const BOARD_FILTERS: TaskFilters = { sort: 'order', order: 'asc', limit: 500 };

export default function BoardPage() {
  useDocumentTitle('Board');
  const query = useTasksQuery(BOARD_FILTERS);
  const reorder = useReorderTasksMutation();
  const { openCreate, openEdit } = useTaskModal();

  const tasks = useMemo(() => query.data?.tasks ?? [], [query.data]);
  const tasksById = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);
  const baseColumns = useMemo(() => columnsFromTasks(tasks), [tasks]);

  // While dragging we work on a local copy so cards can move between columns live.
  const [dragColumns, setDragColumnsState] = useState<Columns | null>(null);
  const dragRef = useRef<Columns | null>(null); // mirror for event handlers (never stale)
  const setDragColumns = (next: Columns | null) => {
    dragRef.current = next;
    setDragColumnsState(next);
  };
  const [activeId, setActiveId] = useState<string | null>(null);
  const columns = dragColumns ?? baseColumns;
  const lastDragEnd = useRef(0);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter'] },
    }),
  );

  const openTask = useCallback(
    (task: Task) => {
      // Ignore the click that some browsers fire right after a drop.
      if (Date.now() - lastDragEnd.current < 250) return;
      openEdit(task);
    },
    [openEdit],
  );

  const onDragStart = ({ active }: DragStartEvent) => {
    setActiveId(String(active.id));
    setDragColumns(baseColumns);
  };

  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return;
    const activeKey = String(active.id);
    const overKey = String(over.id);
    const cols = dragRef.current ?? baseColumns;
    const from = findColumn(cols, activeKey);
    const to = findColumn(cols, overKey);
    if (!from || !to || from === to) return;
    let index = cols[to].length;
    if (!isStatus(overKey)) {
      const overIndex = cols[to].indexOf(overKey);
      const activeRect = active.rect.current.translated;
      const below = activeRect && activeRect.top > over.rect.top + over.rect.height / 2;
      index = overIndex + (below ? 1 : 0);
    }
    setDragColumns(moveToColumn(cols, activeKey, to, index));
  };

  const finishDrag = () => {
    lastDragEnd.current = Date.now();
    setActiveId(null);
    setDragColumns(null);
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const cols = dragRef.current ?? baseColumns;
    if (!over) return finishDrag();

    const activeKey = String(active.id);
    const overKey = String(over.id);
    const column = findColumn(cols, overKey);
    let final = cols;
    if (column && findColumn(cols, activeKey) === column && !isStatus(overKey)) {
      const from = cols[column].indexOf(activeKey);
      const to = cols[column].indexOf(overKey);
      if (from !== to) final = { ...cols, [column]: arrayMove(cols[column], from, to) };
    }

    const items = computeReorder(baseColumns, final, tasksById);
    finishDrag();
    if (items.length === 0) return;

    const moved = items.find((i) => i.id === activeKey);
    const task = tasksById.get(activeKey);
    reorder.mutate(items, {
      onSuccess: () => {
        if (moved && task && moved.status !== task.status) {
          toast.success(`Moved to ${STATUS_LABELS[moved.status]}`, { id: 'board-reorder' });
        } else {
          toast.success('Order saved', { id: 'board-reorder' });
        }
      },
      onError: (err) =>
        toast.error(getErrorMessage(err, 'Could not save the board. Changes were undone.'), {
          id: 'board-reorder',
        }),
    });
  };

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${tasksById.get(String(active.id))?.title ?? 'task'}.`,
    onDragOver: ({ active, over }) => {
      const title = tasksById.get(String(active.id))?.title ?? 'Task';
      const col = over ? findColumn(columns, String(over.id)) : undefined;
      return col
        ? `${title} is over ${STATUS_LABELS[col]}.`
        : `${title} is no longer over a column.`;
    },
    onDragEnd: ({ active, over }) => {
      const title = tasksById.get(String(active.id))?.title ?? 'Task';
      const col = over ? findColumn(columns, String(over.id)) : undefined;
      return col ? `${title} was dropped in ${STATUS_LABELS[col]}.` : `${title} was dropped.`;
    },
    onDragCancel: ({ active }) =>
      `Moving ${tasksById.get(String(active.id))?.title ?? 'task'} was cancelled.`,
  };

  const activeTask = activeId ? tasksById.get(activeId) : undefined;

  return (
    <>
      <PageHeader
        title="Board"
        description="Drag cards to reorder them or move them between columns."
        actions={
          <>
            {reorder.isPending && (
              <span className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                <Spinner /> Saving…
              </span>
            )}
            <Button onClick={() => openCreate()}>
              <Plus className="h-4 w-4" aria-hidden="true" /> New task
            </Button>
          </>
        }
      />

      {query.isPending ? (
        <div className="flex gap-4 overflow-hidden" aria-busy="true" aria-label="Loading board">
          {TASK_STATUSES.map((s) => (
            <div
              key={s}
              className="w-80 shrink-0 space-y-2 rounded-2xl bg-slate-100 p-3 dark:bg-slate-900 lg:flex-1"
            >
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ))}
        </div>
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : tasks.length === 0 ? (
        <EmptyState
          title="Your board is empty"
          description="Create a task and it will show up in the To do column."
          action={
            <Button onClick={() => openCreate()}>
              <Plus className="h-4 w-4" aria-hidden="true" /> Create task
            </Button>
          }
        />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={onDragStart}
          onDragOver={onDragOver}
          onDragEnd={onDragEnd}
          onDragCancel={finishDrag}
          accessibility={{
            announcements,
            screenReaderInstructions: {
              draggable:
                'To move a task, press Space. Use the arrow keys to move it, Space again to drop, or Escape to cancel. Press Enter to open it.',
            },
          }}
        >
          <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0 lg:snap-none">
            {TASK_STATUSES.map((status) => (
              <BoardColumn
                key={status}
                status={status}
                tasks={columns[status].map((id) => tasksById.get(id)!).filter(Boolean)}
                onOpen={openTask}
                onAdd={(s) => openCreate({ status: s })}
              />
            ))}
          </div>
          <DragOverlay>{activeTask ? <TaskCard task={activeTask} overlay /> : null}</DragOverlay>
        </DndContext>
      )}
    </>
  );
}
