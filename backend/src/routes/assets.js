import { Router } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { v4 as uuid } from 'uuid';
import { read, write } from '../db.js';
import { requireAuth } from '../auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(UPLOADS)) fs.mkdirSync(UPLOADS, { recursive: true });

const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOADS),
  filename: (_, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    cb(null, `logo-${uuid()}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_, file, cb) => {
    if (!file.mimetype.startsWith('image/')) return cb(new Error('Only images allowed'));
    cb(null, true);
  }
});

const router = Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  res.json(read('assets', {})[req.user.email] || {});
});

router.post('/logo', upload.single('logo'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const all = read('assets', {});
  all[req.user.email] = all[req.user.email] || {};
  const prev = all[req.user.email].logo;
  if (prev) {
    const p = path.join(UPLOADS, path.basename(prev));
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }
  all[req.user.email].logo = '/uploads/' + req.file.filename;
  all[req.user.email].position = all[req.user.email].position || 'bottom';
  write('assets', all);
  res.json(all[req.user.email]);
});

router.put('/position', (req, res) => {
  const { position } = req.body || {};
  if (!['top', 'bottom'].includes(position))
    return res.status(400).json({ error: 'Invalid position' });
  const all = read('assets', {});
  all[req.user.email] = all[req.user.email] || {};
  all[req.user.email].position = position;
  write('assets', all);
  res.json(all[req.user.email]);
});

router.delete('/logo', (req, res) => {
  const all = read('assets', {});
  const a = all[req.user.email] || {};
  if (a.logo) {
    const p = path.join(UPLOADS, path.basename(a.logo));
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }
  all[req.user.email] = { ...a, logo: null };
  write('assets', all);
  res.json(all[req.user.email]);
});

export default router;