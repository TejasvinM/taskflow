import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { api } from './helpers';
import { DEMO_USER, seedDemoData } from '../src/scripts/seedData';
import { TaskModel } from '../src/models/Task';

describe('seed script', () => {
  it('creates the demo user with ~15 tasks and is idempotent', async () => {
    await seedDemoData();
    const { user, taskCount } = await seedDemoData();
    expect(taskCount).toBe(15);
    expect(await TaskModel.countDocuments({ userId: user._id })).toBe(15);
    expect(await TaskModel.countDocuments()).toBe(15);

    const done = await TaskModel.find({ userId: user._id, status: 'done' });
    expect(done.every((t) => t.completedAt instanceof Date)).toBe(true);
  });

  it('lets the demo user log in and see stats', async () => {
    await seedDemoData();
    const agent = request.agent(app);
    const login = await agent
      .post('/api/auth/login')
      .send({ email: DEMO_USER.email, password: DEMO_USER.password });
    expect(login.status).toBe(200);

    const stats = await agent.get('/api/tasks/stats');
    expect(stats.body.total).toBe(15);
    expect(stats.body.overdue).toBeGreaterThan(0);
    expect(stats.body.byStatus.in_progress).toBeGreaterThan(0);

    // Logged-out access still blocked.
    expect((await api().get('/api/tasks')).status).toBe(401);
  });
});
