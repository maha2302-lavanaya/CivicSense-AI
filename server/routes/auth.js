import express from 'express';
import { z } from 'zod';
import { getDb } from '../db.js';
import {
  hashPassword,
  verifyPassword,
  signToken,
  setSessionCookie,
  clearSessionCookie,
  sanitizeUser,
  requireAuth,
} from '../auth.js';

const router = express.Router();

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please enter a valid email address').max(120),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(100),
  phone: z.string().trim().max(24).optional().or(z.literal('')),
  city: z.string().trim().max(60).optional().or(z.literal('')),
  state: z.string().trim().max(60).optional().or(z.literal('')),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

router.post('/register', (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
  }
  const { fullName, email, password, phone, city, state } = parsed.data;
  const normalizedEmail = email.toLowerCase();
  const db = getDb();

  const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(normalizedEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const passwordHash = hashPassword(password);
  const result = db
    .prepare(
      `INSERT INTO users (full_name, email, password_hash, role, phone, city, state)
       VALUES (?, ?, ?, 'citizen', ?, ?, ?)`
    )
    .run(fullName, normalizedEmail, passwordHash, phone || null, city || null, state || null);

  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
  const user = sanitizeUser(userRow);
  const token = signToken({ sub: user.id, role: user.role });
  setSessionCookie(res, token);

  // Welcome notification
  db.prepare(
    `INSERT INTO notifications (user_id, title, message, type, is_read)
     VALUES (?, ?, ?, 'system', 0)`
  ).run(
    user.id,
    'Welcome to CivicSense AI',
    'Your citizen account is active. You can now report infrastructure issues and track department progress in real time.'
  );

  res.status(201).json({ user, token });
});

router.post('/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid login credentials.' });
  }
  const { email, password } = parsed.data;
  const db = getDb();
  const userRow = db.prepare('SELECT * FROM users WHERE LOWER(email) = ?').get(email.toLowerCase());
  if (!userRow || !verifyPassword(password, userRow.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const user = sanitizeUser(userRow);
  const token = signToken({ sub: user.id, role: user.role });
  setSessionCookie(res, token);

  res.json({ user, token });
});

router.post('/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;
