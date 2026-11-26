import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { TaskModal } from '@/components/tasks/TaskModal';
import type { Task, TaskStatus } from '@/types';
import { TaskModalContext, type TaskModalContextValue } from './task-modal-context';

type ModalState =
  | { mode: 'closed' }
  | { mode: 'create'; status?: TaskStatus; key: number }
  | { mode: 'edit'; task: Task; key: number };

/** Owns the single create/edit task modal so any page (or the `N` shortcut) can open it. */
export function TaskModalProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ModalState>({ mode: 'closed' });

  const openCreate = useCallback<TaskModalContextValue['openCreate']>(
    (defaults) => setState({ mode: 'create', status: defaults?.status, key: Date.now() }),
    [],
  );
  const openEdit = useCallback(
    (task: Task) => setState({ mode: 'edit', task, key: Date.now() }),
    [],
  );
  const close = useCallback(() => setState({ mode: 'closed' }), []);

  const value = useMemo<TaskModalContextValue>(
    () => ({ openCreate, openEdit, close, isOpen: state.mode !== 'closed' }),
    [openCreate, openEdit, close, state.mode],
  );

  return (
    <TaskModalContext.Provider value={value}>
      {children}
      {state.mode !== 'closed' && (
        <TaskModal
          // A fresh key resets the form every time the modal opens.
          key={state.key}
          task={state.mode === 'edit' ? state.task : undefined}
          defaultStatus={state.mode === 'create' ? state.status : undefined}
          onClose={close}
        />
      )}
    </TaskModalContext.Provider>
  );
}
