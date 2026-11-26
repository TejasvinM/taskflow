import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { TagInput, MAX_TAGS, MAX_TAG_LENGTH } from './TagInput';
import { useCreateTaskMutation, useDeleteTaskMutation, useUpdateTaskMutation } from '@/api/tasks';
import { getErrorMessage } from '@/api/client';
import { dueDateKey } from '@/lib/dates';
import { PRIORITY_LABELS, STATUS_LABELS } from '@/lib/utils';
import { TASK_PRIORITIES, TASK_STATUSES, type Task, type TaskStatus } from '@/types';

const schema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Title is required')
    .max(120, 'Title must be 120 characters or less'),
  description: z.string().max(2000, 'Description must be 2000 characters or less'),
  status: z.enum(TASK_STATUSES),
  priority: z.enum(TASK_PRIORITIES),
  dueDate: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Enter a valid date'),
  tags: z.array(z.string().max(MAX_TAG_LENGTH)).max(MAX_TAGS, `At most ${MAX_TAGS} tags`),
});
type FormValues = z.infer<typeof schema>;

const statusOptions = TASK_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }));
const priorityOptions = TASK_PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABELS[p] }));

interface TaskModalProps {
  task?: Task;
  defaultStatus?: TaskStatus;
  onClose: () => void;
}

export function TaskModal({ task, defaultStatus, onClose }: TaskModalProps) {
  const isEdit = !!task;
  const createTask = useCreateTaskMutation();
  const updateTask = useUpdateTaskMutation();
  const deleteTask = useDeleteTaskMutation();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: task?.title ?? '',
      description: task?.description ?? '',
      status: task?.status ?? defaultStatus ?? 'todo',
      priority: task?.priority ?? 'medium',
      dueDate: dueDateKey(task?.dueDate),
      tags: task?.tags ?? [],
    },
  });

  const descriptionLength = watch('description')?.length ?? 0;

  const onSubmit = async (values: FormValues) => {
    const input = {
      title: values.title.trim(),
      description: values.description.trim(),
      status: values.status,
      priority: values.priority,
      dueDate: values.dueDate || null,
      tags: values.tags,
    };
    try {
      if (task) {
        await updateTask.mutateAsync({ id: task.id, input });
        toast.success('Task updated');
      } else {
        await createTask.mutateAsync(input);
        toast.success('Task created');
      }
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, isEdit ? 'Could not update task' : 'Could not create task'));
    }
  };

  const onDelete = async () => {
    if (!task) return;
    try {
      await deleteTask.mutateAsync(task.id);
      toast.success('Task deleted');
      setConfirmOpen(false);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete task'));
    }
  };

  const formId = 'task-form';

  return (
    <>
      <Modal
        open
        onClose={onClose}
        title={isEdit ? 'Edit task' : 'New task'}
        size="lg"
        footer={
          <>
            {isEdit && (
              <Button
                variant="ghost"
                className="mr-auto text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40"
                onClick={() => setConfirmOpen(true)}
                disabled={isSubmitting}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
              </Button>
            )}
            <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              form={formId}
              loading={isSubmitting}
              disabled={isEdit && !isDirty}
            >
              {isEdit ? 'Save changes' : 'Create task'}
            </Button>
          </>
        }
      >
        <form id={formId} onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Input
            label="Title"
            placeholder="What needs to be done?"
            autoFocus
            maxLength={120}
            error={errors.title?.message}
            {...register('title')}
          />
          <Textarea
            label="Description"
            placeholder="Add more details (optional)"
            rows={4}
            maxLength={2000}
            error={errors.description?.message}
            hint={`${descriptionLength}/2000`}
            {...register('description')}
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <Select label="Status" options={statusOptions} {...register('status')} />
            <Select label="Priority" options={priorityOptions} {...register('priority')} />
            <Input
              label="Due date"
              type="date"
              error={errors.dueDate?.message}
              {...register('dueDate')}
            />
          </div>
          <Controller
            control={control}
            name="tags"
            render={({ field, fieldState }) => (
              <TagInput
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
              />
            )}
          />
        </form>
      </Modal>
      <ConfirmDialog
        open={confirmOpen}
        title="Delete task?"
        message={`"${task?.title ?? ''}" will be permanently deleted. This cannot be undone.`}
        loading={deleteTask.isPending}
        onConfirm={onDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
