import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, SearchX } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { TaskFiltersBar } from '@/components/tasks/TaskFiltersBar';
import { TaskRow } from '@/components/tasks/TaskRow';
import { useTasksQuery } from '@/api/tasks';
import { cn } from '@/lib/utils';
import { useTaskModal } from '@/hooks/useTaskModal';
import { useToggleDone } from '@/hooks/useToggleDone';
import {
  hasActiveFilters,
  readListFilters,
  toApiFilters,
  type ListFilterValues,
} from '@/lib/listFilters';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export default function ListPage() {
  useDocumentTitle('List');
  const [params, setParams] = useSearchParams();
  const values = readListFilters(params);
  const active = hasActiveFilters(values);
  const query = useTasksQuery(toApiFilters(values));
  const { openCreate, openEdit } = useTaskModal();
  const { toggle, isPendingFor } = useToggleDone();

  // Functional updates so a delayed (debounced) search never clobbers newer changes.
  const setFilter = useCallback(
    (key: keyof ListFilterValues | 'page', value: string) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value) next.set(key, value);
          else next.delete(key);
          if (key !== 'page') next.delete('page');
          return next;
        },
        { replace: key === 'search' },
      );
    },
    [setParams],
  );

  const clearFilters = () => {
    setParams((prev) => {
      const next = new URLSearchParams();
      const sort = prev.get('sort');
      if (sort) next.set('sort', sort);
      return next;
    });
  };

  const data = query.data;

  return (
    <>
      <PageHeader
        title="List"
        description="Filter, sort and search all of your tasks."
        actions={
          <Button onClick={() => openCreate()}>
            <Plus className="h-4 w-4" aria-hidden="true" /> New task
          </Button>
        }
      />

      <TaskFiltersBar
        values={values}
        onChange={setFilter}
        onClear={clearFilters}
        hasActiveFilters={active}
      />

      <Card className="mt-4 overflow-hidden">
        <div
          aria-hidden="true"
          className="hidden items-center gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400 md:flex"
        >
          <span className="w-[18px]" />
          <span className="flex-1">Task</span>
          <span className="w-28">Status</span>
          <span className="w-24">Priority</span>
          <span className="w-28">Due</span>
        </div>

        {query.isPending ? (
          <ul aria-label="Loading tasks" aria-busy="true">
            {Array.from({ length: 5 }).map((_, i) => (
              <li key={i} className="flex items-center gap-3 px-4 py-4">
                <Skeleton className="h-4 w-4" />
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="hidden h-4 w-24 md:block" />
                <Skeleton className="hidden h-4 w-20 md:block" />
              </li>
            ))}
          </ul>
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={() => query.refetch()} className="m-4" />
        ) : data && data.tasks.length === 0 ? (
          active ? (
            <EmptyState
              className="m-4"
              icon={<SearchX className="h-6 w-6" aria-hidden="true" />}
              title="No tasks match your filters"
              description="Try a different search or clear the filters."
              action={
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              className="m-4"
              title="No tasks yet"
              description="Create your first task to get started."
              action={
                <Button onClick={() => openCreate()}>
                  <Plus className="h-4 w-4" aria-hidden="true" /> Create task
                </Button>
              }
            />
          )
        ) : (
          data && (
            <>
              <ul
                aria-label="Tasks"
                aria-busy={query.isFetching}
                className={cn(
                  'divide-y divide-slate-200 transition-opacity dark:divide-slate-800',
                  query.isPlaceholderData && 'opacity-60',
                )}
              >
                {data.tasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    onOpen={openEdit}
                    onToggle={toggle}
                    toggling={isPendingFor(task.id)}
                  />
                ))}
              </ul>
              <Pagination
                {...data.pagination}
                onPageChange={(page) => setFilter('page', page > 1 ? String(page) : '')}
              />
            </>
          )
        )}
      </Card>
    </>
  );
}
