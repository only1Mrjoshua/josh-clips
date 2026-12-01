import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { read, write } from '../db.js';
import { sign } from '../auth.js';

const router = Router();

router.post('/signup', async (req, res) => {
  const { email, password, confirm } = req.body || {};
  const e = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e))
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  if (!password || password.length < 6)
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  if (password !== confirm)
    return res.status(400).json({ error: 'Passwords do not match.' });
  const users = read('users', []);
  if (users.some(u => u.email === e))
    return res.status(409).json({ error: 'An account with this email already exists.' });
  const user = { id: uuid(), email: e, pass: await bcrypt.hash(password, 10), createdAt: Date.now() };
  users.push(user);
  write('users', users);
  res.json({ token: sign(user), email: user.email });
});

router.post('/signin', async (req, res) => {
  const { email, password } = req.body || {};
  const e = String(email || '').trim().toLowerCase();
  const users = read('users', []);
  const user = users.find(u => u.email === e);
  if (!user) return res.status(401).json({ error: 'No account found with this email.' });
  const ok = await bcrypt.compare(password || '', user.pass);
  if (!ok) return res.status(401).json({ error: 'Incorrect password.' });
  res.json({ token: sign(user), email: user.email });
});

export default router;