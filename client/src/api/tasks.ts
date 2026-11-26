import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
  type QueryKey,
} from '@tanstack/react-query';
import { api } from './client';
import { queryKeys } from './queryKeys';
import { tzOffset } from '@/lib/dates';
import type {
  ReorderItem,
  Task,
  TaskFilters,
  TaskInput,
  TaskListResponse,
  TaskStats,
} from '@/types';

// ---------- queries ----------

export function useTasksQuery(filters: TaskFilters) {
  return useQuery({
    queryKey: queryKeys.tasks.list(filters),
    queryFn: async ({ signal }) => {
      const params = Object.fromEntries(
        Object.entries({ ...filters, tz: tzOffset() }).filter(
          ([, v]) => v !== undefined && v !== '',
        ),
      );
      const { data } = await api.get<TaskListResponse>('/tasks', { params, signal });
      return data;
    },
    placeholderData: keepPreviousData,
  });
}

export function useTaskStatsQuery() {
  return useQuery({
    queryKey: queryKeys.tasks.stats(),
    queryFn: async ({ signal }) =>
      (await api.get<TaskStats>('/tasks/stats', { params: { tz: tzOffset() }, signal })).data,
  });
}

export function useTagsQuery() {
  return useQuery({
    queryKey: queryKeys.tasks.tags(),
    queryFn: async ({ signal }) =>
      (await api.get<{ tags: string[] }>('/tasks/tags', { signal })).data.tags,
    staleTime: 60_000,
  });
}

// ---------- optimistic cache helpers ----------

type ListSnapshot = [QueryKey, TaskListResponse | undefined][];

/** Applies `update` to every task list in the cache; returns a snapshot for rollback. */
function updateCachedLists(qc: QueryClient, update: (tasks: Task[]) => Task[]): ListSnapshot {
  const lists = queryKeys.tasks.lists();
  void qc.cancelQueries({ queryKey: lists });
  const snapshot = qc.getQueriesData<TaskListResponse>({ queryKey: lists });
  qc.setQueriesData<TaskListResponse>({ queryKey: lists }, (old) =>
    old ? { ...old, tasks: update(old.tasks) } : old,
  );
  return snapshot;
}

function restore(qc: QueryClient, snapshot: ListSnapshot | undefined) {
  snapshot?.forEach(([key, data]) => qc.setQueryData(key, data));
}

function completedAtFor(prev: Task, status: Task['status']): string | null {
  if (status !== 'done') return null;
  return prev.status === 'done' ? prev.completedAt : new Date().toISOString();
}

// ---------- mutations ----------

export function useCreateTaskMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: TaskInput) =>
      (await api.post<{ task: Task }>('/tasks', input)).data.task,
    onSettled: () => qc.invalidateQueries({ queryKey: queryKeys.tasks.all }),
  });
}

export function useUpdateTaskMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: Partial<TaskInput> }) =>
      (await api.patch<{ task: Task }>(`/tasks/${id}`, input)).data.task,
    // Optimistic for quick edits like status toggles; the server response is the source of truth.
    onMutate: ({ id, input }) => ({
      snapshot: updateCachedLists(qc, (tasks) =>
        tasks.map((t) => {
          if (t.id !== id) return t;
          const next: Task = { ...t };
          if (input.title !== undefined) next.title = input.title;
          if (input.priority !== undefined) next.priority = input.priority;
          if (input.status !== undefined) {
            next.status = input.status;
            next.completedAt = completedAtFor(t, input.status);
          }
          return next;
        }),
      ),
    }),
    onError: (_err, _vars, ctx) => restore(qc, ctx?.snapshot),
    onSettled: () => qc.invalidateQueries({ queryKey: queryKeys.tasks.all }),
  });
}

export function useDeleteTaskMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/tasks/${id}`);
    },
    onMutate: (id) => ({
      snapshot: updateCachedLists(qc, (tasks) => tasks.filter((t) => t.id !== id)),
    }),
    onError: (_err, _id, ctx) => restore(qc, ctx?.snapshot),
    onSettled: () => qc.invalidateQueries({ queryKey: queryKeys.tasks.all }),
  });
}

export function useReorderTasksMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (items: ReorderItem[]) =>
      (await api.patch<{ tasks: Task[] }>('/tasks/reorder', items)).data.tasks,
    onMutate: (items) => {
      const byId = new Map(items.map((i) => [i.id, i]));
      return {
        snapshot: updateCachedLists(qc, (tasks) =>
          tasks.map((t) => {
            const change = byId.get(t.id);
            if (!change) return t;
            return {
              ...t,
              status: change.status,
              order: change.order,
              completedAt: completedAtFor(t, change.status),
            };
          }),
        ),
      };
    },
    onError: (_err, _items, ctx) => restore(qc, ctx?.snapshot),
    onSettled: () => qc.invalidateQueries({ queryKey: queryKeys.tasks.all }),
  });
}
