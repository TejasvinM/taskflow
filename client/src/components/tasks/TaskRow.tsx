import type { Task } from '@/types';
import { cn } from '@/lib/utils';
import { DoneCheckbox } from './DoneCheckbox';
import { DueDate, PriorityBadge, StatusBadge, TagList } from './TaskBadges';

interface TaskRowProps {
  task: Task;
  onOpen: (task: Task) => void;
  onToggle: (task: Task) => void;
  toggling?: boolean;
}

export function TaskRow({ task, onOpen, onToggle, toggling }: TaskRowProps) {
  const done = task.status === 'done';
  return (
    <li
      onClick={() => onOpen(task)}
      className="group flex cursor-pointer items-start gap-3 px-4 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 md:items-center"
    >
      <DoneCheckbox
        task={task}
        onToggle={onToggle}
        disabled={toggling}
        className="mt-0.5 md:mt-0"
      />
      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpen(task);
          }}
          className={cn(
            'block max-w-full truncate rounded text-left text-sm font-medium',
            done
              ? 'text-slate-400 line-through dark:text-slate-500'
              : 'text-slate-900 dark:text-slate-100',
          )}
        >
          {task.title}
        </button>
        {/* Compact meta on mobile */}
        <div className="mt-1.5 flex flex-wrap items-center gap-2 md:hidden">
          <StatusBadge status={task.status} />
          <PriorityBadge priority={task.priority} />
          <DueDate task={task} />
        </div>
        <TagList tags={task.tags} className="mt-1.5" />
      </div>
      <div className="hidden w-28 shrink-0 md:block">
        <StatusBadge status={task.status} />
      </div>
      <div className="hidden w-24 shrink-0 md:block">
        <PriorityBadge priority={task.priority} />
      </div>
      <div className="hidden w-28 shrink-0 md:block">
        {task.dueDate ? (
          <DueDate task={task} />
        ) : (
          <span className="text-xs text-slate-400 dark:text-slate-500">—</span>
        )}
      </div>
    </li>
  );
}
