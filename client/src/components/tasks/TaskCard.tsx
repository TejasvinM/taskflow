import { forwardRef, type HTMLAttributes } from 'react';
import type { Task } from '@/types';
import { cn } from '@/lib/utils';
import { DueDate, PriorityBadge, TagList } from './TaskBadges';

interface TaskCardProps extends HTMLAttributes<HTMLDivElement> {
  task: Task;
  dragging?: boolean;
  overlay?: boolean;
}

/** Presentational Kanban card (used both in columns and in the drag overlay). */
export const TaskCard = forwardRef<HTMLDivElement, TaskCardProps>(function TaskCard(
  { task, dragging, overlay, className, ...rest },
  ref,
) {
  const done = task.status === 'done';
  return (
    <div
      ref={ref}
      className={cn(
        'touch-manipulation select-none rounded-xl border border-slate-200 bg-white p-3 text-left shadow-sm transition-shadow dark:border-slate-700 dark:bg-slate-800',
        'cursor-grab hover:border-slate-300 hover:shadow-md dark:hover:border-slate-600',
        dragging && 'opacity-40',
        overlay && 'rotate-2 cursor-grabbing shadow-xl ring-2 ring-brand-500/50',
        className,
      )}
      {...rest}
    >
      <p
        className={cn(
          'break-words text-sm font-medium',
          done
            ? 'text-slate-400 line-through dark:text-slate-500'
            : 'text-slate-900 dark:text-slate-100',
        )}
      >
        {task.title}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <PriorityBadge priority={task.priority} />
        <DueDate task={task} />
      </div>
      <TagList tags={task.tags} className="mt-2" />
    </div>
  );
});
