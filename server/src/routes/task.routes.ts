import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { validate } from '../middleware/validate';
import { requireAuth } from '../middleware/auth';
import {
  createTaskSchema,
  listTasksQuerySchema,
  reorderSchema,
  statsQuerySchema,
  taskIdParamsSchema,
  updateTaskSchema,
} from '../validators/task.validators';
import * as tasks from '../controllers/task.controller';

const router = Router();

router.use(requireAuth);

// Static paths must be registered before `/:id`.
router.get('/stats', validate(statsQuerySchema, 'query'), asyncHandler(tasks.getStats));
router.get('/tags', asyncHandler(tasks.listTags));
router.patch('/reorder', validate(reorderSchema), asyncHandler(tasks.reorderTasks));

router.get('/', validate(listTasksQuerySchema, 'query'), asyncHandler(tasks.listTasks));
router.post('/', validate(createTaskSchema), asyncHandler(tasks.createTask));

router.get('/:id', validate(taskIdParamsSchema, 'params'), asyncHandler(tasks.getTask));
router.patch(
  '/:id',
  validate(taskIdParamsSchema, 'params'),
  validate(updateTaskSchema),
  asyncHandler(tasks.updateTask),
);
router.delete('/:id', validate(taskIdParamsSchema, 'params'), asyncHandler(tasks.deleteTask));

export default router;
