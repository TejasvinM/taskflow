import type { TaskFilters } from '@/types';

export const queryKeys = {
  me: ['me'] as const,
  tasks: {
    all: ['tasks'] as const,
    lists: () => [...queryKeys.tasks.all, 'list'] as const,
    list: (filters: TaskFilters) => [...queryKeys.tasks.lists(), filters] as const,
    detail: (id: string) => [...queryKeys.tasks.all, 'detail', id] as const,
    stats: () => [...queryKeys.tasks.all, 'stats'] as const,
    tags: () => [...queryKeys.tasks.all, 'tags'] as const,
  },
};
