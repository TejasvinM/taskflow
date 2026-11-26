import type { Request, Response } from 'express';
import type { FilterQuery, PipelineStage } from 'mongoose';
import { TaskModel, toObjectId, type Task, type TaskStatus } from '../models/Task';
import { AppError } from '../utils/AppError';
import { getUserId } from '../middleware/auth';
import { addDays, escapeRegex, startOfClientDay, startOfClientWeek } from '../utils/dates';
import type {
  CreateTaskInput,
  ListTasksQuery,
  ReorderInput,
  UpdateTaskInput,
} from '../validators/task.validators';

const ORDER_STEP = 1000;

async function findOwnedTask(userId: string, id: string) {
  const task = await TaskModel.findOne({ _id: id, userId });
  if (!task) throw AppError.notFound('Task not found');
  return task;
}

/** Order value that places a task at the end of a status column. */
async function nextOrder(userId: string, status: TaskStatus): Promise<number> {
  const last = await TaskModel.findOne({ userId, status }).sort({ order: -1 }).select('order');
  return (last?.order ?? 0) + ORDER_STEP;
}

function buildFilter(userId: string, q: ListTasksQuery): FilterQuery<Task> {
  const filter: FilterQuery<Task> = { userId: toObjectId(userId) };

  if (q.status) filter.status = { $in: q.status };
  if (q.priority) filter.priority = { $in: q.priority };
  if (q.tag) filter.tags = q.tag;
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    filter.$or = [{ title: rx }, { description: rx }];
  }
  if (q.due) {
    const today = startOfClientDay(q.tz);
    if (q.due === 'overdue') {
      filter.dueDate = { $lt: today };
      filter.status = q.status ? { $in: q.status.filter((s) => s !== 'done') } : { $ne: 'done' };
    } else if (q.due === 'today') {
      filter.dueDate = { $gte: today, $lt: addDays(today, 1) };
    } else {
      filter.dueDate = { $gte: today, $lt: addDays(today, 7) };
    }
  }
  return filter;
}

function buildSort(q: ListTasksQuery): Record<string, 1 | -1> {
  // Sensible default directions: soonest due first, highest priority first, newest first.
  const defaults: Record<ListTasksQuery['sort'], 'asc' | 'desc'> = {
    dueDate: 'asc',
    priority: 'desc',
    createdAt: 'desc',
    order: 'asc',
    completedAt: 'desc',
  };
  const dir = (q.order ?? defaults[q.sort]) === 'asc' ? 1 : -1;
  switch (q.sort) {
    case 'dueDate':
      return { _noDue: 1, dueDate: dir, _id: dir }; // tasks without a due date always last
    case 'priority':
      return { _priorityRank: dir, dueDate: 1, _id: dir };
    case 'order':
      return { order: dir, _id: dir };
    case 'completedAt':
      return { completedAt: dir, _id: dir };
    default:
      return { createdAt: dir, _id: dir };
  }
}

export async function listTasks(req: Request, res: Response) {
  const userId = getUserId(req);
  const q = res.locals.query as ListTasksQuery;

  const pipeline: PipelineStage[] = [
    { $match: buildFilter(userId, q) },
    {
      $addFields: {
        _priorityRank: {
          $switch: {
            branches: [
              { case: { $eq: ['$priority', 'high'] }, then: 3 },
              { case: { $eq: ['$priority', 'medium'] }, then: 2 },
            ],
            default: 1,
          },
        },
        _noDue: { $cond: [{ $ifNull: ['$dueDate', false] }, 0, 1] },
      },
    },
    { $sort: buildSort(q) },
    {
      $facet: {
        items: [
          { $skip: (q.page - 1) * q.limit },
          { $limit: q.limit },
          { $project: { _priorityRank: 0, _noDue: 0 } },
        ],
        total: [{ $count: 'count' }],
      },
    },
  ];

  const [result] = await TaskModel.aggregate<{ items: Task[]; total: { count: number }[] }>(
    pipeline,
  );
  const total = result?.total[0]?.count ?? 0;
  const tasks = (result?.items ?? []).map((doc) => TaskModel.hydrate(doc).toJSON());

  res.json({
    tasks,
    pagination: {
      page: q.page,
      limit: q.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / q.limit)),
    },
  });
}

export async function getTask(req: Request, res: Response) {
  const task = await findOwnedTask(getUserId(req), req.params.id);
  res.json({ task });
}

export async function createTask(req: Request, res: Response) {
  const userId = getUserId(req);
  const input = req.body as CreateTaskInput;
  const status = input.status ?? 'todo';
  const task = await TaskModel.create({
    ...input,
    userId,
    status,
    order: input.order ?? (await nextOrder(userId, status)),
  });
  res.status(201).json({ task });
}

export async function updateTask(req: Request, res: Response) {
  const userId = getUserId(req);
  const input = req.body as UpdateTaskInput;
  const task = await findOwnedTask(userId, req.params.id);

  const movingColumn = input.status !== undefined && input.status !== task.status;
  if (movingColumn && input.order === undefined) {
    task.order = await nextOrder(userId, input.status as TaskStatus);
  }
  task.set(input);
  await task.save();
  res.json({ task });
}

export async function deleteTask(req: Request, res: Response) {
  const result = await TaskModel.deleteOne({ _id: req.params.id, userId: getUserId(req) });
  if (result.deletedCount === 0) throw AppError.notFound('Task not found');
  res.status(204).end();
}

export async function reorderTasks(req: Request, res: Response) {
  const userId = getUserId(req);
  const items = req.body as ReorderInput;
  const ids = items.map((i) => i.id);

  const existing = await TaskModel.find({ _id: { $in: ids }, userId }).select('status completedAt');
  if (existing.length !== ids.length) throw AppError.notFound('One or more tasks not found');
  const byId = new Map(existing.map((t) => [t.id as string, t]));

  const now = new Date();
  await TaskModel.bulkWrite(
    items.map(({ id, status, order }) => {
      const prev = byId.get(id)!;
      let completedAt: Date | null = null;
      if (status === 'done') completedAt = prev.status === 'done' ? (prev.completedAt ?? now) : now;
      return {
        updateOne: {
          filter: { _id: toObjectId(id), userId: toObjectId(userId) },
          update: { $set: { status, order, completedAt } },
        },
      };
    }),
  );

  const tasks = await TaskModel.find({ _id: { $in: ids }, userId });
  res.json({ tasks });
}

export async function getStats(req: Request, res: Response) {
  const userId = toObjectId(getUserId(req));
  const { tz } = res.locals.query as { tz: number };
  const today = startOfClientDay(tz);
  const weekStart = startOfClientWeek(tz);

  const [facets] = await TaskModel.aggregate<{
    byStatus: { _id: string; count: number }[];
    byPriority: { _id: string; count: number }[];
    overdue: { count: number }[];
    completedThisWeek: { count: number }[];
  }>([
    { $match: { userId } },
    {
      $facet: {
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
        overdue: [
          { $match: { status: { $ne: 'done' }, dueDate: { $ne: null, $lt: today } } },
          { $count: 'count' },
        ],
        completedThisWeek: [
          { $match: { status: 'done', completedAt: { $gte: weekStart } } },
          { $count: 'count' },
        ],
      },
    },
  ]);

  const byStatus = { todo: 0, in_progress: 0, done: 0 };
  const byPriority = { low: 0, medium: 0, high: 0 };
  for (const s of facets?.byStatus ?? []) byStatus[s._id as keyof typeof byStatus] = s.count;
  for (const p of facets?.byPriority ?? []) byPriority[p._id as keyof typeof byPriority] = p.count;

  res.json({
    total: byStatus.todo + byStatus.in_progress + byStatus.done,
    byStatus,
    byPriority,
    overdue: facets?.overdue[0]?.count ?? 0,
    completedThisWeek: facets?.completedThisWeek[0]?.count ?? 0,
  });
}

export async function listTags(req: Request, res: Response) {
  const tags = await TaskModel.distinct('tags', { userId: getUserId(req) });
  res.json({ tags: (tags as string[]).sort() });
}
