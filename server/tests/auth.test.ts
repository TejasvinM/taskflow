import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { UserModel } from '../src/models/User';
import { createAuthedAgent } from './helpers';

const valid = { name: 'Ada Lovelace', email: 'Ada@Example.com', password: 'password123' };

function getCookie(res: request.Response): string {
  const raw = res.headers['set-cookie'] as unknown as string[] | undefined;
  return raw?.find((c) => c.startsWith('taskflow_token=')) ?? '';
}

describe('POST /api/auth/register', () => {
  it('creates a user, sets an httpOnly cookie and never returns the password', async () => {
    const res = await request(app).post('/api/auth/register').send(valid);
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: 'Ada Lovelace', email: 'ada@example.com' });
    expect(res.body.user.id).toBeDefined();
    expect(res.body.user.password).toBeUndefined();
    expect(res.body.user._id).toBeUndefined();

    const cookie = getCookie(res);
    expect(cookie).toMatch(/HttpOnly/i);

    const stored = await UserModel.findOne({ email: 'ada@example.com' }).select('+password');
    expect(stored?.password).not.toBe(valid.password);
    expect(stored?.password).toMatch(/^\$2[aby]\$/);
  });

  it('rejects a duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send(valid);
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...valid, email: 'ada@example.com' });
    expect(res.status).toBe(409);
    expect(res.body.error.message).toMatch(/already exists/i);
  });

  it('validates the body', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: '', email: 'nope', password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Validation failed');
    expect(Object.keys(res.body.error.details)).toEqual(
      expect.arrayContaining(['name', 'email', 'password']),
    );
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('{"bad json');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/malformed/i);
  });
});

describe('POST /api/auth/login', () => {
  it('logs in with correct credentials (case-insensitive email)', async () => {
    await request(app).post('/api/auth/register').send(valid);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ADA@example.com', password: valid.password });
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('ada@example.com');
    expect(getCookie(res)).toBeTruthy();
  });

  it('rejects a wrong password with a generic 401', async () => {
    await request(app).post('/api/auth/register').send(valid);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: valid.email, password: 'wrong-password' });
    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Invalid email or password');
  });

  it('rejects an unknown email with the same 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ghost@example.com', password: 'whatever1' });
    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Invalid email or password');
  });
});

describe('GET /api/auth/me', () => {
  it('returns 401 without a cookie', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.message).toBeDefined();
  });

  it('returns 401 with a tampered token', async () => {
    const res = await request(app).get('/api/auth/me').set('Cookie', 'taskflow_token=abc.def.ghi');
    expect(res.status).toBe(401);
  });

  it('returns the current user when logged in', async () => {
    const { agent, user } = await createAuthedAgent();
    const res = await agent.get('/api/auth/me');
    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(user.id);
  });

  it('returns 401 if the user no longer exists', async () => {
    const { agent, user } = await createAuthedAgent();
    await UserModel.deleteOne({ _id: user.id });
    const res = await agent.get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});

describe('PATCH /api/auth/me', () => {
  it('updates name and theme', async () => {
    const { agent } = await createAuthedAgent();
    const res = await agent.patch('/api/auth/me').send({ name: 'New Name', theme: 'dark' });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ name: 'New Name', theme: 'dark' });
  });

  it('rejects unknown theme values', async () => {
    const { agent } = await createAuthedAgent();
    const res = await agent.patch('/api/auth/me').send({ theme: 'neon' });
    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/logout', () => {
  it('clears the cookie so /me returns 401', async () => {
    const { agent } = await createAuthedAgent();
    const res = await agent.post('/api/auth/logout');
    expect(res.status).toBe(200);
    expect(getCookie(res)).toMatch(/taskflow_token=;/);
    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(401);
  });
});
