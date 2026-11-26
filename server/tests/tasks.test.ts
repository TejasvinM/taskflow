import { beforeEach, describe, expect, it } from 'vitest';
import type TestAgent from 'supertest/lib/agent';
import { api, createAuthedAgent } from './helpers';
import { TaskModel } from '../src/models/Task';

type Agent = TestAgent;

const isoDay = (offsetDays: number) => {
  const d = new Date();
  const utc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + offsetDays);
  return new Date(utc).toISOString().slice(0, 10);
};

async function create(agent: Agent, body: Record<string, unknown>) {
  const res = await agent.post('/api/tasks').send(body);
  expect(res.status).toBe(201);
  return res.body.task as { id: string; [k: string]: unknown };
}

describe('tasks API — auth', () => {
  it('requires authentication on every route', async () => {
    const id = '507f1f77bcf86cd799439011';
    const responses = await Promise.all([
      api().get('/api/tasks'),
      api().post('/api/tasks').send({ title: 'x' }),
      api().get(`/api/tasks/${id}`),
      api().patch(`/api/tasks/${id}`).send({ title: 'x' }),
      api().delete(`/api/tasks/${id}`),
      api().patch('/api/tasks/reorder').send([]),
      api().get('/api/tasks/stats'),
    ]);
    for (const res of responses) {
      expect(res.status).toBe(401);
      expect(res.body.error.message).toBeDefined();
    }
  });
});

describe('tasks API — CRUD', () => {
  let agent: Agent;
  beforeEach(async () => {
    ({ agent } = await createAuthedAgent());
  });

  it('creates a task with defaults', async () => {
    const task = await create(agent, { title: '  Write spec  ' });
    expect(task).toMatchObject({
      title: 'Write spec',
      description: '',
      status: 'todo',
      priority: 'medium',
      dueDate: null,
      tags: [],
      completedAt: null,
    });
    expect(task.id).toBeDefined();
    expect(typeof task.order).toBe('number');
  });

  it('normalises tags (lowercase, deduped) and stores due dates', async () => {
    const task = await create(agent, {
      title: 'Tagged',
      tags: ['Work', 'work', 'Home'],
      dueDate: '2030-01-15',
      priority: 'high',
    });
    expect(task.tags).toEqual(['work', 'home']);
    expect(task.dueDate).toBe('2030-01-15T00:00:00.000Z');
  });

  it('places new tasks at the end of their column', async () => {
    const a = await create(agent, { title: 'A' });
    const b = await create(agent, { title: 'B' });
    expect(b.order as number).toBeGreaterThan(a.order as number);
  });

  it.each([
    [{ title: '' }, 'title'],
    [{ title: 'x'.repeat(121) }, 'title'],
    [{ title: 'ok', description: 'x'.repeat(2001) }, 'description'],
    [{ title: 'ok', status: 'blocked' }, 'status'],
    [{ title: 'ok', priority: 'urgent' }, 'priority'],
    [{ title: 'ok', tags: ['a', 'b', 'c', 'd', 'e', 'f'] }, 'tags'],
    [{ title: 'ok', tags: ['x'.repeat(21)] }, 'tags'],
    [{ title: 'ok', dueDate: 'not-a-date' }, 'dueDate'],
  ])('rejects invalid payload %j', async (body, field) => {
    const res = await agent.post('/api/tasks').send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Validation failed');
    expect(res.body.error.details).toHaveProperty(field);
  });

  it('gets, updates and deletes a task', async () => {
    const task = await create(agent, { title: 'Original' });

    const got = await agent.get(`/api/tasks/${task.id}`);
    expect(got.status).toBe(200);
    expect(got.body.task.title).toBe('Original');

    const patched = await agent
      .patch(`/api/tasks/${task.id}`)
      .send({ title: 'Renamed', priority: 'low', dueDate: null });
    expect(patched.status).toBe(200);
    expect(patched.body.task).toMatchObject({ title: 'Renamed', priority: 'low', dueDate: null });

    const del = await agent.delete(`/api/tasks/${task.id}`);
    expect(del.status).toBe(204);
    expect((await agent.get(`/api/tasks/${task.id}`)).status).toBe(404);
    expect((await agent.delete(`/api/tasks/${task.id}`)).status).toBe(404);
  });

  it('sets completedAt when done and clears it otherwise', async () => {
    const task = await create(agent, { title: 'Finish me' });
    const done = await agent.patch(`/api/tasks/${task.id}`).send({ status: 'done' });
    expect(done.body.task.completedAt).toEqual(expect.any(String));
    const reopened = await agent.patch(`/api/tasks/${task.id}`).send({ status: 'todo' });
    expect(reopened.body.task.completedAt).toBeNull();

    const createdDone = await create(agent, { title: 'Already done', status: 'done' });
    expect(createdDone.completedAt).toEqual(expect.any(String));
  });

  it('rejects empty / unknown update fields', async () => {
    const task = await create(agent, { title: 'x' });
    expect((await agent.patch(`/api/tasks/${task.id}`).send({})).status).toBe(400);
    const res = await agent
      .patch(`/api/tasks/${task.id}`)
      .send({ userId: '507f1f77bcf86cd799439011' });
    expect(res.status).toBe(400);
  });

  it('returns 400 for a malformed id', async () => {
    const res = await agent.get('/api/tasks/not-an-id');
    expect(res.status).toBe(400);
    expect(res.body.error.details).toHaveProperty('id');
  });
});

describe('tasks API — list, filters, sort, pagination', () => {
  let agent: Agent;
  beforeEach(async () => {
    ({ agent } = await createAuthedAgent());
    await create(agent, {
      title: 'Buy milk',
      priority: 'low',
      tags: ['home'],
      dueDate: isoDay(-2),
    });
    await create(agent, {
      title: 'Ship release',
      description: 'Deploy the MILESTONE build',
      priority: 'high',
      tags: ['work'],
      dueDate: isoDay(0),
    });
    await create(agent, {
      title: 'Plan sprint',
      priority: 'medium',
      tags: ['work'],
      dueDate: isoDay(3),
    });
    await create(agent, { title: 'Old done thing', status: 'done', dueDate: isoDay(-5) });
    await create(agent, { title: 'Someday', status: 'in_progress', priority: 'high' });
  });

  const titles = (res: { body: { tasks: { title: string }[] } }) =>
    res.body.tasks.map((t) => t.title);

  it('lists with pagination metadata', async () => {
    const res = await agent.get('/api/tasks').query({ limit: 2, page: 2 });
    expect(res.status).toBe(200);
    expect(res.body.tasks).toHaveLength(2);
    expect(res.body.pagination).toEqual({ page: 2, limit: 2, total: 5, totalPages: 3 });
  });

  it('filters by status (single and comma-separated)', async () => {
    expect(titles(await agent.get('/api/tasks').query({ status: 'done' }))).toEqual([
      'Old done thing',
    ]);
    const res = await agent.get('/api/tasks').query({ status: 'done,in_progress' });
    expect(res.body.pagination.total).toBe(2);
  });

  it('filters by priority and tag', async () => {
    expect((await agent.get('/api/tasks').query({ priority: 'high' })).body.pagination.total).toBe(
      2,
    );
    expect(titles(await agent.get('/api/tasks').query({ tag: 'HOME' }))).toEqual(['Buy milk']);
  });

  it('searches title and description case-insensitively and escapes regex', async () => {
    expect(titles(await agent.get('/api/tasks').query({ search: 'milestone' }))).toEqual([
      'Ship release',
    ]);
    expect(titles(await agent.get('/api/tasks').query({ search: 'MILK' }))).toEqual(['Buy milk']);
    expect((await agent.get('/api/tasks').query({ search: '.*' })).body.tasks).toHaveLength(0);
  });

  it('filters by due date window', async () => {
    expect(titles(await agent.get('/api/tasks').query({ due: 'overdue' }))).toEqual(['Buy milk']);
    expect(titles(await agent.get('/api/tasks').query({ due: 'today' }))).toEqual(['Ship release']);
    const week = titles(await agent.get('/api/tasks').query({ due: 'week', sort: 'dueDate' }));
    expect(week).toEqual(['Ship release', 'Plan sprint']);
  });

  it('sorts by priority (high first by default) and dueDate (no-due last)', async () => {
    const byPriority = titles(await agent.get('/api/tasks').query({ sort: 'priority' }));
    expect(byPriority.slice(0, 2).sort()).toEqual(['Ship release', 'Someday']);
    expect(byPriority.at(-1)).toBe('Buy milk');

    const asc = titles(await agent.get('/api/tasks').query({ sort: 'priority', order: 'asc' }));
    expect(asc[0]).toBe('Buy milk');

    const byDue = titles(await agent.get('/api/tasks').query({ sort: 'dueDate', order: 'asc' }));
    expect(byDue).toEqual(['Old done thing', 'Buy milk', 'Ship release', 'Plan sprint', 'Someday']);
  });

  it('rejects invalid query params', async () => {
    expect((await agent.get('/api/tasks').query({ sort: 'title' })).status).toBe(400);
    expect((await agent.get('/api/tasks').query({ status: 'todo,nope' })).status).toBe(400);
    expect((await agent.get('/api/tasks').query({ limit: 0 })).status).toBe(400);
    expect((await agent.get('/api/tasks').query({ due: 'tomorrow' })).status).toBe(400);
  });

  it('returns stats', async () => {
    const res = await agent.get('/api/tasks/stats');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      total: 5,
      byStatus: { todo: 3, in_progress: 1, done: 1 },
      byPriority: { low: 1, medium: 2, high: 2 },
      overdue: 1,
      completedThisWeek: 1,
    });
  });

  it('lists distinct tags', async () => {
    const res = await agent.get('/api/tasks/tags');
    expect(res.body.tags).toEqual(['home', 'work']);
  });
});

describe('tasks API — reorder', () => {
  it('bulk-updates status/order and syncs completedAt', async () => {
    const { agent } = await createAuthedAgent();
    const a = await create(agent, { title: 'A' });
    const b = await create(agent, { title: 'B' });

    const res = await agent.patch('/api/tasks/reorder').send([
      { id: a.id, status: 'done', order: 2000 },
      { id: b.id, status: 'in_progress', order: 1000 },
    ]);
    expect(res.status).toBe(200);
    type Row = { id: string; status: string; order: number; completedAt: string | null };
    const byId = Object.fromEntries((res.body.tasks as Row[]).map((t) => [t.id, t]));
    expect(byId[a.id]).toMatchObject({ status: 'done', order: 2000 });
    expect(byId[a.id].completedAt).toEqual(expect.any(String));
    expect(byId[b.id]).toMatchObject({ status: 'in_progress', order: 1000, completedAt: null });

    const board = await agent.get('/api/tasks').query({ sort: 'order', status: 'done' });
    expect(board.body.tasks.map((t: { title: string }) => t.title)).toEqual(['A']);
  });

  it('validates the body', async () => {
    const { agent } = await createAuthedAgent();
    expect((await agent.patch('/api/tasks/reorder').send([])).status).toBe(400);
    expect((await agent.patch('/api/tasks/reorder').send({ id: 'x' })).status).toBe(400);
    const id = '507f1f77bcf86cd799439011';
    const dup = await agent.patch('/api/tasks/reorder').send([
      { id, status: 'todo', order: 1 },
      { id, status: 'todo', order: 2 },
    ]);
    expect(dup.status).toBe(400);
  });
});

describe('tasks API — ownership', () => {
  it("user A cannot access user B's task", async () => {
    const { agent: alice } = await createAuthedAgent({ email: 'alice@example.com' });
    const { agent: bob } = await createAuthedAgent({ email: 'bob@example.com' });
    const bobsTask = await create(bob, { title: "Bob's secret", tags: ['private'] });

    // Alice cannot read, update, delete or reorder Bob's task.
    expect((await alice.get(`/api/tasks/${bobsTask.id}`)).status).toBe(404);
    expect((await alice.patch(`/api/tasks/${bobsTask.id}`).send({ title: 'pwned' })).status).toBe(
      404,
    );
    expect((await alice.delete(`/api/tasks/${bobsTask.id}`)).status).toBe(404);
    expect(
      (
        await alice
          .patch('/api/tasks/reorder')
          .send([{ id: bobsTask.id, status: 'done', order: 1 }])
      ).status,
    ).toBe(404);

    // Alice's list, stats and tags don't include Bob's data.
    const list = await alice.get('/api/tasks');
    expect(list.body.tasks).toHaveLength(0);
    expect(list.body.pagination.total).toBe(0);
    expect((await alice.get('/api/tasks/stats')).body.total).toBe(0);
    expect((await alice.get('/api/tasks/tags')).body.tags).toEqual([]);

    // Bob's task is untouched.
    const stored = await TaskModel.findById(bobsTask.id);
    expect(stored?.title).toBe("Bob's secret");
    expect(stored?.status).toBe('todo');
  });

  it('ignores a userId sent in the create body', async () => {
    const { agent: alice, user: aliceUser } = await createAuthedAgent();
    const { user: bobUser } = await createAuthedAgent();
    const task = await create(alice, { title: 'Mine', userId: bobUser.id });
    expect(task.userId).toBe(aliceUser.id);
  });

  it('reorder with a mix of own and foreign ids changes nothing', async () => {
    const { agent: alice } = await createAuthedAgent();
    const { agent: bob } = await createAuthedAgent();
    const mine = await create(alice, { title: 'Mine' });
    const theirs = await create(bob, { title: 'Theirs' });
    const res = await alice.patch('/api/tasks/reorder').send([
      { id: mine.id, status: 'done', order: 1 },
      { id: theirs.id, status: 'done', order: 2 },
    ]);
    expect(res.status).toBe(404);
    expect((await TaskModel.findById(mine.id))?.status).toBe('todo');
    expect((await TaskModel.findById(theirs.id))?.status).toBe('todo');
  });
});
