export type ThemePreference = 'light' | 'dark' | 'system';

export interface User {
  id: string;
  name: string;
  email: string;
  theme: ThemePreference;
  createdAt: string;
  updatedAt: string;
}

export const TASK_STATUSES = ['todo', 'in_progress', 'done'] as const;
export const TASK_PRIORITIES = ['low', 'medium', 'high'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export interface Task {
  id: string;
  userId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  /** ISO string at UTC midnight of the due calendar date, or null. */
  dueDate: string | null;
  tags: string[];
  order: number;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TaskInput {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  /** `YYYY-MM-DD` or null to clear. */
  dueDate?: string | null;
  tags?: string[];
  order?: number;
}

export type DueFilter = 'overdue' | 'today' | 'week';
export type SortField = 'dueDate' | 'priority' | 'createdAt' | 'order' | 'completedAt';
export type SortOrder = 'asc' | 'desc';

export interface TaskFilters {
  status?: string;
  priority?: string;
  tag?: string;
  search?: string;
  due?: DueFilter;
  sort?: SortField;
  order?: SortOrder;
  page?: number;
  limit?: number;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface TaskListResponse {
  tasks: Task[];
  pagination: Pagination;
}

export interface TaskStats {
  total: number;
  byStatus: Record<TaskStatus, number>;
  byPriority: Record<TaskPriority, number>;
  overdue: number;
  completedThisWeek: number;
}

export interface ReorderItem {
  id: string;
  status: TaskStatus;
  order: number;
}
