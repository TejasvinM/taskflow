import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import type { Task, TaskStatus } from '@/types';
import { STATUS_LABELS, cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { SortableTaskCard } from './SortableTaskCard';

const accent: Record<TaskStatus, string> = {
  todo: 'bg-slate-400',
  in_progress: 'bg-blue-500',
  done: 'bg-emerald-500',
};

interface Props {
  status: TaskStatus;
  tasks: Task[];
  onOpen: (task: Task) => void;
  onAdd: (status: TaskStatus) => void;
}

export function BoardColumn({ status, tasks, onOpen, onAdd }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: status, data: { type: 'column' } });
  const headingId = `column-${status}`;

  return (
    <section
      aria-labelledby={headingId}
      className="flex w-[85vw] max-w-sm shrink-0 snap-center flex-col rounded-2xl bg-slate-100/80 dark:bg-slate-900/60 sm:w-80 lg:w-auto lg:max-w-none lg:flex-1"
    >
      <header className="flex items-center justify-between px-3 pb-2 pt-3">
        <h2
          id={headingId}
          className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200"
        >
          <span className={cn('h-2 w-2 rounded-full', accent[status])} aria-hidden="true" />
          {STATUS_LABELS[status]}
          <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            {tasks.length}
          </span>
        </h2>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => onAdd(status)}
          aria-label={`Add task to ${STATUS_LABELS[status]}`}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </Button>
      </header>
      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div
          ref={setNodeRef}
          className={cn(
            'flex min-h-[8rem] flex-1 flex-col gap-2 rounded-b-2xl p-2 transition-colors',
            isOver && 'bg-brand-50/70 dark:bg-brand-500/5',
          )}
        >
          {tasks.map((task) => (
            <SortableTaskCard key={task.id} task={task} onOpen={onOpen} />
          ))}
          {tasks.length === 0 && (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 p-4 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
              <p>No tasks here.</p>
              <p>Drag a card here or add one.</p>
            </div>
          )}
        </div>
      </SortableContext>
    </section>
  );
}
