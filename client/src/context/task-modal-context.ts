import { createContext } from 'react';
import type { Task, TaskStatus } from '@/types';

export interface TaskModalContextValue {
  openCreate: (defaults?: { status?: TaskStatus }) => void;
  openEdit: (task: Task) => void;
  close: () => void;
  isOpen: boolean;
}

export const TaskModalContext = createContext<TaskModalContextValue | null>(null);
