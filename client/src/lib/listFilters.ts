import type { DueFilter, SortField, SortOrder, TaskFilters } from '@/types';

export interface ListFilterValues {
  search: string;
  status: string;
  priority: string;
  tag: string;
  due: string;
  /** "<field>:<order>", e.g. "dueDate:asc" */
  sort: string;
}

export const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest first' },
  { value: 'createdAt:asc', label: 'Oldest first' },
  { value: 'dueDate:asc', label: 'Due date (soonest)' },
  { value: 'dueDate:desc', label: 'Due date (latest)' },
  { value: 'priority:desc', label: 'Priority (high → low)' },
  { value: 'priority:asc', label: 'Priority (low → high)' },
];

export const DEFAULT_SORT = 'createdAt:desc';
export const PAGE_SIZE = 10;
const FILTER_KEYS = ['search', 'status', 'priority', 'tag', 'due'] as const;

export function readListFilters(params: URLSearchParams): ListFilterValues & { page: number } {
  const sort = params.get('sort') ?? DEFAULT_SORT;
  const page = Number(params.get('page'));
  return {
    search: params.get('search') ?? '',
    status: params.get('status') ?? '',
    priority: params.get('priority') ?? '',
    tag: params.get('tag') ?? '',
    due: params.get('due') ?? '',
    sort: SORT_OPTIONS.some((o) => o.value === sort) ? sort : DEFAULT_SORT,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function hasActiveFilters(values: ListFilterValues): boolean {
  return FILTER_KEYS.some((k) => values[k] !== '');
}

export function toApiFilters(values: ListFilterValues & { page: number }): TaskFilters {
  const [sort, order] = values.sort.split(':') as [SortField, SortOrder];
  return {
    search: values.search || undefined,
    status: values.status || undefined,
    priority: values.priority || undefined,
    tag: values.tag || undefined,
    due: (values.due || undefined) as DueFilter | undefined,
    sort,
    order,
    page: values.page,
    limit: PAGE_SIZE,
  };
}
