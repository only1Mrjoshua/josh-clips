import { Router } from 'express';
import { read, write } from '../db.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  const all = read('keys', {})[req.user.email] || {};
  const out = {};
  for (const [id, val] of Object.entries(all)) {
    out[id] = { set: true, last4: String(val).slice(-4) };
  }
  res.json(out);
});

router.put('/:id', (req, res) => {
  const value = String(req.body?.value || '').trim();
  const all = read('keys', {});
  all[req.user.email] = all[req.user.email] || {};
  if (value) all[req.user.email][req.params.id] = value;
  else delete all[req.user.email][req.params.id];
  write('keys', all);
  res.json({ ok: true, set: !!value });
});

router.delete('/:id', (req, res) => {
  const all = read('keys', {});
  if (all[req.user.email]) delete all[req.user.email][req.params.id];
  write('keys', all);
  res.json({ ok: true });
});

export default router;