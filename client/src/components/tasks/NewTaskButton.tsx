import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useTaskModal } from '@/hooks/useTaskModal';

export function NewTaskButton() {
  const { openCreate } = useTaskModal();
  return (
    <Button
      onClick={() => openCreate()}
      aria-label="New task"
      aria-keyshortcuts="N"
      title="New task (N)"
    >
      <Plus className="h-4 w-4" aria-hidden="true" />
      <span className="hidden sm:inline">New task</span>
    </Button>
  );
}
