import request from 'supertest';
import { app } from '../src/app';

export const api = () => request(app);

let counter = 0;

/** Registers a fresh user and returns an agent that carries the auth cookie. */
export async function createAuthedAgent(overrides: { name?: string; email?: string } = {}) {
  counter += 1;
  const agent = request.agent(app);
  const credentials = {
    name: overrides.name ?? `User ${counter}`,
    email: overrides.email ?? `user${counter}@example.com`,
    password: 'password123',
  };
  const res = await agent.post('/api/auth/register').send(credentials);
  if (res.status !== 201)
    throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { agent, user: res.body.user as { id: string; name: string; email: string }, credentials };
}
