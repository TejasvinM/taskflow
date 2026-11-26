import type { ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/States';
import type { Task, TaskListResponse } from '@/types';
import { PriorityBadge } from './TaskBadges';

interface TaskMiniListProps {
  title: string;
  query: UseQueryResult<TaskListResponse>;
  onOpen: (task: Task) => void;
  renderMeta: (task: Task) => ReactNode;
  empty: ReactNode;
  action?: ReactNode;
}

/** A compact card listing a handful of tasks (used on the Dashboard). */
export function TaskMiniList({
  title,
  query,
  onOpen,
  renderMeta,
  empty,
  action,
}: TaskMiniListProps) {
  const headingId = `mini-${title.replace(/\s+/g, '-').toLowerCase()}`;
  return (
    <Card className="flex flex-col">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <h2 id={headingId} className="text-sm font-semibold text-slate-900 dark:text-white">
          {title}
        </h2>
        {action}
      </div>
      <div className="flex-1 p-2">
        {query.isPending ? (
          <ul aria-busy="true" aria-label={`Loading ${title}`} className="space-y-2 p-2">
            {[0, 1, 2].map((i) => (
              <li key={i}>
                <Skeleton className="h-10 w-full" />
              </li>
            ))}
          </ul>
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        ) : query.data.tasks.length === 0 ? (
          empty
        ) : (
          <ul aria-labelledby={headingId}>
            {query.data.tasks.map((task) => (
              <li key={task.id}>
                <button
                  type="button"
                  onClick={() => onOpen(task)}
                  className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                      {task.title}
                    </span>
                    <span className="mt-0.5 block">{renderMeta(task)}</span>
                  </span>
                  <PriorityBadge priority={task.priority} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
