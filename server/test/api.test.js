import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app, prisma } from '../src/app.js';
import { currentStreak } from '../src/streak.js';

const api = request(app);
const register = (email) => api.post('/api/auth/register').send({ email, password: 'password123' });

beforeAll(() => prisma.user.deleteMany());
afterAll(() => prisma.$disconnect());

describe('currentStreak', () => {
  it('counts consecutive days ending today', () => {
    expect(currentStreak(['2026-01-08', '2026-01-09', '2026-01-10'], '2026-01-10')).toBe(3);
  });
  it('still counts from yesterday when today is not done yet', () => {
    expect(currentStreak(['2026-01-08', '2026-01-09'], '2026-01-10')).toBe(2);
  });
  it('stops at a gap and crosses month boundaries', () => {
    expect(currentStreak(['2026-01-28', '2026-01-31', '2026-02-01'], '2026-02-01')).toBe(2);
  });
});

describe('auth', () => {
  it('registers, rejects duplicates and logs in', async () => {
    const r = await register('ana@example.com');
    expect(r.status).toBe(201);
    expect(r.body.token).toBeTruthy();
    expect((await register('ANA@example.com')).status).toBe(409);
    const ok = await api.post('/api/auth/login').send({ email: 'ana@example.com', password: 'password123' });
    expect(ok.status).toBe(200);
    const bad = await api.post('/api/auth/login').send({ email: 'ana@example.com', password: 'wrongpass1' });
    expect(bad.status).toBe(401);
  });
  it('validates input', async () => {
    expect((await api.post('/api/auth/register').send({ email: 'nope', password: 'password123' })).status).toBe(400);
    expect((await api.post('/api/auth/register').send({ email: 'a@b.co', password: 'short' })).status).toBe(400);
  });
  it('blocks habit routes without a valid token', async () => {
    expect((await api.get('/api/habits')).status).toBe(401);
    expect((await api.get('/api/habits').set('Authorization', 'Bearer garbage')).status).toBe(401);
  });
});

describe('habits', () => {
  it('creates, checks in, computes streak and deletes', async () => {
    const { body } = await register('bia@example.com');
    const auth = { Authorization: `Bearer ${body.token}` };

    const created = await api.post('/api/habits').set(auth).send({ name: 'Read 20 pages' });
    expect(created.status).toBe(201);
    const id = created.body.id;

    await api.post(`/api/habits/${id}/toggle`).set(auth).send({ day: '2026-03-01' });
    const t = await api.post(`/api/habits/${id}/toggle`).set(auth).send({ day: '2026-03-02' });
    expect(t.body.done).toBe(true);

    let list = await api.get('/api/habits?today=2026-03-02').set(auth);
    expect(list.body[0]).toMatchObject({ name: 'Read 20 pages', streak: 2 });

    const untoggled = await api.post(`/api/habits/${id}/toggle`).set(auth).send({ day: '2026-03-02' });
    expect(untoggled.body.done).toBe(false);

    expect((await api.delete(`/api/habits/${id}`).set(auth)).status).toBe(204);
    list = await api.get('/api/habits').set(auth);
    expect(list.body).toEqual([]);
  });

  it("does not let one user touch another user's habit", async () => {
    const a = (await register('carla@example.com')).body.token;
    const b = (await register('davi@example.com')).body.token;
    const h = await api.post('/api/habits').set('Authorization', `Bearer ${a}`).send({ name: 'Run' });
    const asB = { Authorization: `Bearer ${b}` };
    expect((await api.delete(`/api/habits/${h.body.id}`).set(asB)).status).toBe(404);
    expect((await api.post(`/api/habits/${h.body.id}/toggle`).set(asB).send({ day: '2026-03-01' })).status).toBe(404);
    expect((await api.get('/api/habits').set(asB)).body).toEqual([]);
  });
});
