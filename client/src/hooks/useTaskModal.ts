import { useContext } from 'react';
import { TaskModalContext } from '@/context/task-modal-context';

export function useTaskModal() {
  const ctx = useContext(TaskModalContext);
  if (!ctx) throw new Error('useTaskModal must be used inside <TaskModalProvider>');
  return ctx;
}
