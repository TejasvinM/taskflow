import bcrypt from 'bcryptjs';
import { UserModel } from '../models/User';
import { TaskModel, type TaskPriority, type TaskStatus } from '../models/Task';

export const DEMO_USER = {
  name: 'Demo User',
  email: 'demo@taskflow.dev',
  password: 'demo1234',
};

interface SeedTask {
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  /** Days from today (negative = past); omitted = no due date. */
  due?: number;
  tags?: string[];
  /** For done tasks: completed this many days ago. */
  completedDaysAgo?: number;
}

const TASKS: SeedTask[] = [
  {
    title: 'Draft Q3 product roadmap',
    description: 'Outline themes, key bets and rough timelines for the next quarter.',
    status: 'in_progress',
    priority: 'high',
    due: 2,
    tags: ['planning', 'work'],
  },
  {
    title: 'Fix login redirect bug',
    description: 'Users land on the dashboard instead of the page they requested after signing in.',
    status: 'todo',
    priority: 'high',
    due: -1,
    tags: ['bug', 'frontend'],
  },
  { title: 'Review pull requests', status: 'todo', priority: 'medium', due: 0, tags: ['work'] },
  {
    title: 'Prepare sprint demo',
    description: 'Record a 5-minute walkthrough of the new Kanban board.',
    status: 'todo',
    priority: 'medium',
    due: 4,
    tags: ['work', 'demo'],
  },
  {
    title: 'Update API documentation',
    status: 'in_progress',
    priority: 'low',
    due: 6,
    tags: ['docs'],
  },
  {
    title: 'Write onboarding guide',
    description: 'A short guide for new teammates: setup, conventions, where things live.',
    status: 'todo',
    priority: 'low',
    due: 12,
    tags: ['docs'],
  },
  {
    title: 'Book dentist appointment',
    status: 'todo',
    priority: 'medium',
    due: -3,
    tags: ['personal', 'health'],
  },
  { title: 'Plan weekend hike', status: 'todo', priority: 'low', tags: ['personal'] },
  {
    title: 'Renew passport',
    description: 'Check the required documents and book an appointment.',
    status: 'in_progress',
    priority: 'high',
    due: 9,
    tags: ['personal', 'admin'],
  },
  { title: 'Grocery run', status: 'todo', priority: 'low', due: 1, tags: ['home'] },
  {
    title: 'Set up CI pipeline',
    description: 'Lint, test and build on every push.',
    status: 'done',
    priority: 'high',
    due: -2,
    tags: ['devops'],
    completedDaysAgo: 1,
  },
  {
    title: 'Migrate database to Atlas',
    status: 'done',
    priority: 'medium',
    tags: ['devops'],
    completedDaysAgo: 0,
  },
  {
    title: 'Design new logo',
    status: 'done',
    priority: 'low',
    tags: ['design'],
    completedDaysAgo: 3,
  },
  {
    title: 'Pay electricity bill',
    status: 'done',
    priority: 'medium',
    due: -5,
    tags: ['home', 'admin'],
    completedDaysAgo: 6,
  },
  {
    title: 'Read "Atomic Habits"',
    status: 'done',
    priority: 'low',
    tags: ['personal', 'reading'],
    completedDaysAgo: 10,
  },
];

const DAY_MS = 24 * 60 * 60 * 1000;

function utcDateFromToday(days: number): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days));
}

/** (Re)creates the demo user and its sample tasks. Idempotent. */
export async function seedDemoData() {
  const existing = await UserModel.findOne({ email: DEMO_USER.email });
  if (existing) {
    await TaskModel.deleteMany({ userId: existing._id });
    await existing.deleteOne();
  }

  const user = await UserModel.create({
    name: DEMO_USER.name,
    email: DEMO_USER.email,
    password: await bcrypt.hash(DEMO_USER.password, 10),
  });

  const orderInColumn: Record<TaskStatus, number> = { todo: 0, in_progress: 0, done: 0 };
  const docs = TASKS.map((t) => {
    orderInColumn[t.status] += 1000;
    return {
      userId: user._id,
      title: t.title,
      description: t.description ?? '',
      status: t.status,
      priority: t.priority,
      dueDate: t.due === undefined ? null : utcDateFromToday(t.due),
      tags: t.tags ?? [],
      order: orderInColumn[t.status],
      completedAt:
        t.status === 'done' ? new Date(Date.now() - (t.completedDaysAgo ?? 0) * DAY_MS) : null,
    };
  });
  // insertMany skips the save hook, so completedAt above is set explicitly.
  const tasks = await TaskModel.insertMany(docs);
  return { user, taskCount: tasks.length };
}
