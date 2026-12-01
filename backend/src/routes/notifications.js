import { Router } from 'express';
import { read, write } from '../db.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  const notes = read('notifications', []).filter(n => n.email === req.user.email).slice(0, 60);
  res.json(notes);
});

router.post('/read-all', (req, res) => {
  const all = read('notifications', []);
  all.forEach(n => { if (n.email === req.user.email) n.read = true; });
  write('notifications', all);
  res.json({ ok: true });
});

export default router;