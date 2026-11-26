import type { KeyboardEvent } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Task } from '@/types';
import { STATUS_LABELS } from '@/lib/utils';
import { TaskCard } from './TaskCard';

interface Props {
  task: Task;
  onOpen: (task: Task) => void;
}

export function SortableTaskCard({ task, onOpen }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { status: task.status },
  });

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // Space picks the card up (dnd-kit); Enter opens it.
    if (e.key === 'Enter' && !isDragging) {
      e.preventDefault();
      onOpen(task);
      return;
    }
    listeners?.onKeyDown?.(e);
  };

  return (
    <TaskCard
      ref={setNodeRef}
      task={task}
      dragging={isDragging}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      onKeyDown={onKeyDown}
      onClick={() => onOpen(task)}
      aria-label={`${task.title}, ${STATUS_LABELS[task.status]}, ${task.priority} priority. Press Enter to open, Space to move.`}
    />
  );
}
