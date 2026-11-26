import type { Task } from '@/types';
import { cn } from '@/lib/utils';

export function DoneCheckbox({
  task,
  onToggle,
  disabled,
  className,
}: {
  task: Task;
  onToggle: (task: Task) => void;
  disabled?: boolean;
  className?: string;
}) {
  const done = task.status === 'done';
  return (
    <input
      type="checkbox"
      checked={done}
      disabled={disabled}
      onChange={() => onToggle(task)}
      onClick={(e) => e.stopPropagation()}
      aria-label={done ? `Mark "${task.title}" as not done` : `Mark "${task.title}" as done`}
      className={cn(
        'h-[18px] w-[18px] shrink-0 cursor-pointer rounded accent-brand-600 disabled:cursor-wait',
        className,
      )}
    />
  );
}
