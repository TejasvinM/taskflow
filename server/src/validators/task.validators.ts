import { z } from 'zod';
import { TASK_PRIORITIES, TASK_STATUSES } from '../models/Task';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

const status = z.enum(TASK_STATUSES);
const priority = z.enum(TASK_PRIORITIES);

/** Accepts an ISO date/datetime string, a Date, or null (to clear). Stored as given. */
const dueDate = z.union([z.null(), z.coerce.date({ invalid_type_error: 'Invalid date' })]);

const tags = z
  .array(z.string().trim().toLowerCase().min(1, 'Tag cannot be empty').max(20, 'Tag max 20 chars'))
  .max(5, 'At most 5 tags')
  .transform((list) => Array.from(new Set(list)));

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(120, 'Title max 120 chars'),
  description: z.string().trim().max(2000, 'Description max 2000 chars').optional(),
  status: status.optional(),
  priority: priority.optional(),
  dueDate: dueDate.optional(),
  tags: tags.optional(),
  order: z.number().finite().optional(),
});

export const updateTaskSchema = createTaskSchema
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to update' });

export const taskIdParamsSchema = z.object({ id: objectId });

/** Comma-separated list of enum values, e.g. `status=todo,in_progress`. */
const csvEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .string()
    .transform((s) =>
      s
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean),
    )
    .pipe(z.array(z.enum(values)).min(1));

export const listTasksQuerySchema = z.object({
  status: csvEnum(TASK_STATUSES).optional(),
  priority: csvEnum(TASK_PRIORITIES).optional(),
  tag: z.string().trim().toLowerCase().min(1).max(20).optional(),
  search: z.string().trim().max(100).optional(),
  due: z.enum(['overdue', 'today', 'week']).optional(),
  sort: z.enum(['dueDate', 'priority', 'createdAt', 'order', 'completedAt']).default('createdAt'),
  order: z.enum(['asc', 'desc']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(500).default(20),
  /** Client's `Date#getTimezoneOffset()` in minutes, used for date-based filters. */
  tz: z.coerce.number().int().min(-840).max(840).default(0),
});

export const statsQuerySchema = z.object({
  tz: z.coerce.number().int().min(-840).max(840).default(0),
});

export const reorderSchema = z
  .array(
    z.object({
      id: objectId,
      status,
      order: z.number().finite(),
    }),
  )
  .min(1, 'Nothing to reorder')
  .max(500)
  .refine((items) => new Set(items.map((i) => i.id)).size === items.length, {
    message: 'Duplicate task ids',
  });

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
export type ReorderInput = z.infer<typeof reorderSchema>;
