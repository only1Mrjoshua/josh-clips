import { Router } from 'express';
import { read } from '../db.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  const logs = read('logs', []).filter(l => l.email === req.user.email).slice(0, 300);
  res.json(logs);
});

export default router;