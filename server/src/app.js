import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { currentStreak, isDay } from './streak.js';

export const prisma = new PrismaClient();
const SECRET = process.env.JWT_SECRET;
if (!SECRET) throw new Error('JWT_SECRET is not set (see server/.env.example)');

export const app = express();
app.use(express.json());

const sign = (user) => jwt.sign({ sub: user.id, email: user.email }, SECRET, { expiresIn: '7d' });

function auth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ error: 'Missing token' });
  try {
    req.userId = jwt.verify(token, SECRET).sub;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function readCredentials(body) {
  const email = String(body?.email ?? '').trim().toLowerCase();
  const password = String(body?.password ?? '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Enter a valid email' };
  if (password.length < 8) return { error: 'Password must be at least 8 characters' };
  return { email, password };
}

app.post('/api/auth/register', async (req, res) => {
  const c = readCredentials(req.body);
  if (c.error) return res.status(400).json({ error: c.error });
  if (await prisma.user.findUnique({ where: { email: c.email } }))
    return res.status(409).json({ error: 'Email already registered' });
  const user = await prisma.user.create({
    data: { email: c.email, passwordHash: await bcrypt.hash(c.password, 10) },
  });
  res.status(201).json({ token: sign(user), email: user.email });
});

app.post('/api/auth/login', async (req, res) => {
  const c = readCredentials(req.body);
  const user = c.error ? null : await prisma.user.findUnique({ where: { email: c.email } });
  if (!user || !(await bcrypt.compare(c.password, user.passwordHash)))
    return res.status(401).json({ error: 'Wrong email or password' });
  res.json({ token: sign(user), email: user.email });
});

// Returns the user's habits with all check-in days and the current streak. `today` comes from the client's clock.
app.get('/api/habits', auth, async (req, res) => {
  const today = isDay(req.query.today) ? req.query.today : new Date().toISOString().slice(0, 10);
  const habits = await prisma.habit.findMany({
    where: { userId: req.userId },
    include: { checkIns: { select: { day: true } } },
    orderBy: { createdAt: 'asc' },
  });
  res.json(
    habits.map((h) => {
      const days = h.checkIns.map((c) => c.day);
      return { id: h.id, name: h.name, days, streak: currentStreak(days, today) };
    }),
  );
});

app.post('/api/habits', auth, async (req, res) => {
  const name = String(req.body?.name ?? '').trim();
  if (!name || name.length > 60) return res.status(400).json({ error: 'Name must be 1-60 characters' });
  const habit = await prisma.habit.create({ data: { name, userId: req.userId } });
  res.status(201).json({ id: habit.id, name: habit.name, days: [], streak: 0 });
});

// Only touches habits owned by the logged-in user; anything else is a 404.
async function ownHabit(req, res) {
  const habit = await prisma.habit.findFirst({ where: { id: Number(req.params.id) || 0, userId: req.userId } });
  if (!habit) res.status(404).json({ error: 'Habit not found' });
  return habit;
}

app.delete('/api/habits/:id', auth, async (req, res) => {
  if (!(await ownHabit(req, res))) return;
  await prisma.habit.delete({ where: { id: Number(req.params.id) } });
  res.status(204).end();
});

app.post('/api/habits/:id/toggle', auth, async (req, res) => {
  const { day } = req.body ?? {};
  if (!isDay(day)) return res.status(400).json({ error: 'day must be YYYY-MM-DD' });
  const habit = await ownHabit(req, res);
  if (!habit) return;
  const key = { habitId_day: { habitId: habit.id, day } };
  const existing = await prisma.checkIn.findUnique({ where: key });
  if (existing) await prisma.checkIn.delete({ where: key });
  else await prisma.checkIn.create({ data: { habitId: habit.id, day } });
  res.json({ day, done: !existing });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});
