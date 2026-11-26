import toast from 'react-hot-toast';
import { useUpdateTaskMutation } from '@/api/tasks';
import { getErrorMessage } from '@/api/client';
import type { Task } from '@/types';

/** Optimistically toggles a task between done and todo, with toasts. */
export function useToggleDone() {
  const update = useUpdateTaskMutation();

  const toggle = (task: Task) => {
    const done = task.status !== 'done';
    update.mutate(
      { id: task.id, input: { status: done ? 'done' : 'todo' } },
      {
        onSuccess: () => toast.success(done ? 'Task completed' : 'Task reopened'),
        onError: (err) => toast.error(getErrorMessage(err, 'Could not update task')),
      },
    );
  };

  return {
    toggle,
    isPendingFor: (id: string) => update.isPending && update.variables?.id === id,
  };
}
