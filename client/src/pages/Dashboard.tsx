import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  CircleDashed,
  Layers,
  Plus,
  Sparkles,
} from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { StatCard } from '@/components/tasks/StatCard';
import { TaskMiniList } from '@/components/tasks/TaskMiniList';
import { DueDate } from '@/components/tasks/TaskBadges';
import { useTaskStatsQuery, useTasksQuery } from '@/api/tasks';
import { useAuth } from '@/hooks/useAuth';
import { useTaskModal } from '@/hooks/useTaskModal';
import { timeAgo } from '@/lib/dates';
import type { TaskFilters } from '@/types';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const DUE_SOON: TaskFilters = {
  status: 'todo,in_progress',
  due: 'week',
  sort: 'dueDate',
  order: 'asc',
  limit: 5,
};
const RECENTLY_DONE: TaskFilters = { status: 'done', sort: 'completedAt', order: 'desc', limit: 5 };

export default function DashboardPage() {
  useDocumentTitle('Dashboard');
  const { user } = useAuth();
  const { openCreate, openEdit } = useTaskModal();
  const stats = useTaskStatsQuery();
  const dueSoon = useTasksQuery(DUE_SOON);
  const recentlyDone = useTasksQuery(RECENTLY_DONE);

  const s = stats.data;
  const percent = s && s.total > 0 ? Math.round((s.byStatus.done / s.total) * 100) : 0;
  const firstName = user?.name.split(' ')[0];

  const viewAll = (to: string) => (
    <Link
      to={to}
      className="rounded text-xs font-medium text-brand-600 hover:underline dark:text-brand-400"
    >
      View all
    </Link>
  );

  return (
    <>
      <PageHeader
        title={firstName ? `Hi, ${firstName}` : 'Dashboard'}
        description="Here's an overview of your tasks."
      />

      {stats.isError ? (
        <ErrorState error={stats.error} onRetry={() => stats.refetch()} />
      ) : s && s.total === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-6 w-6" aria-hidden="true" />}
          title="No tasks yet"
          description="Create your first task and your stats will show up here."
          action={
            <Button onClick={() => openCreate()}>
              <Plus className="h-4 w-4" aria-hidden="true" /> Create task
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          <section aria-label="Task statistics">
            <h2 className="sr-only">Statistics</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <StatCard label="Total" value={s?.total} icon={Layers} tone="brand" loading={!s} />
              <StatCard
                label="To do"
                value={s?.byStatus.todo}
                icon={Circle}
                tone="slate"
                loading={!s}
              />
              <StatCard
                label="In progress"
                value={s?.byStatus.in_progress}
                icon={CircleDashed}
                tone="blue"
                loading={!s}
              />
              <StatCard
                label="Done"
                value={s?.byStatus.done}
                icon={CheckCircle2}
                tone="green"
                loading={!s}
              />
              <StatCard
                label="Overdue"
                value={s?.overdue}
                icon={AlertTriangle}
                tone="red"
                loading={!s}
              />
            </div>
          </section>

          <Card className="p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Progress</h2>
              {s ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-900 dark:text-white">{percent}%</span>{' '}
                  done · {s.completedThisWeek} completed this week
                </p>
              ) : (
                <Skeleton className="h-4 w-40" />
              )}
            </div>
            <div
              role="progressbar"
              aria-label="Tasks completed"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-500 to-emerald-500 transition-[width] duration-500"
                style={{ width: `${percent}%` }}
              />
            </div>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <TaskMiniList
              title="Due soon"
              query={dueSoon}
              onOpen={openEdit}
              action={viewAll('/list?due=week&sort=dueDate:asc')}
              renderMeta={(task) => <DueDate task={task} />}
              empty={
                <p className="px-2 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  Nothing due in the next 7 days. 🎉
                </p>
              }
            />
            <TaskMiniList
              title="Recently completed"
              query={recentlyDone}
              onOpen={openEdit}
              action={viewAll('/list?status=done')}
              renderMeta={(task) => (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {task.completedAt ? `Completed ${timeAgo(task.completedAt)}` : 'Completed'}
                </span>
              )}
              empty={
                <p className="px-2 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  No completed tasks yet — you&apos;ve got this!
                </p>
              }
            />
          </div>
        </div>
      )}
    </>
  );
}
