import { CalendarDays, Flag } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { PRIORITY_LABELS, STATUS_LABELS, cn } from '@/lib/utils';
import { formatDueDate, isOverdue } from '@/lib/dates';
import type { Task, TaskPriority, TaskStatus } from '@/types';

const priorityTone = { low: 'slate', medium: 'amber', high: 'red' } as const;
const statusTone = { todo: 'slate', in_progress: 'blue', done: 'green' } as const;

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return (
    <Badge tone={priorityTone[priority]}>
      <Flag className="h-3 w-3" aria-hidden="true" />
      <span>
        <span className="sr-only">Priority: </span>
        {PRIORITY_LABELS[priority]}
      </span>
    </Badge>
  );
}

export function StatusBadge({ status }: { status: TaskStatus }) {
  return <Badge tone={statusTone[status]}>{STATUS_LABELS[status]}</Badge>;
}

export function DueDate({
  task,
  className,
}: {
  task: Pick<Task, 'dueDate' | 'status'>;
  className?: string;
}) {
  if (!task.dueDate) return null;
  const overdue = isOverdue(task);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap text-xs',
        overdue
          ? 'font-semibold text-red-600 dark:text-red-400'
          : 'text-slate-500 dark:text-slate-400',
        className,
      )}
    >
      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
      <span className="sr-only">{overdue ? 'Overdue, was due' : 'Due'}</span>
      {formatDueDate(task.dueDate)}
    </span>
  );
}

export function TagList({ tags, className }: { tags: string[]; className?: string }) {
  if (tags.length === 0) return null;
  return (
    <ul className={cn('flex flex-wrap gap-1', className)} aria-label="Tags">
      {tags.map((tag) => (
        <li
          key={tag}
          className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700 dark:bg-brand-500/10 dark:text-brand-300"
        >
          #{tag}
        </li>
      ))}
    </ul>
  );
}
