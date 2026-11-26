import { useEffect } from 'react';
import { isTypingTarget } from '@/lib/utils';
import { useTaskModal } from './useTaskModal';

/** Pressing `N` anywhere (outside text fields and dialogs) opens the new-task modal. */
export function useNewTaskShortcut() {
  const { openCreate, isOpen } = useTaskModal();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'n' && e.key !== 'N') return;
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.defaultPrevented) return;
      if (isOpen || isTypingTarget(e.target)) return;
      if (document.querySelector('[role="dialog"]')) return; // e.g. a confirm dialog is open
      e.preventDefault();
      openCreate();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [openCreate, isOpen]);
}
