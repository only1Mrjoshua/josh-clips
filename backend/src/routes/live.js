import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { read, write } from '../db.js';
import { requireAuth } from '../auth.js';
import { pushLog } from '../jobs.js';
import { startCapture, stopCapture, cleanup } from '../live.js';

const router = Router();
router.use(requireAuth);

const DEFAULT_SETTINGS = {
  start: 0, end: 60, layout: '9:16', fill: 'fill',
  output: 'shorts', clipLength: 'auto', captions: 'bold-pop',
  hook: 'question', clips: 5
};

router.get('/', (req, res) => {
  const all = read('live', []).filter(s => s.userEmail === req.user.email);
  res.json(all);
});

router.post('/', async (req, res) => {
  const { source, settings, intervalMin, clipsPerInterval } = req.body || {};
  if (!source || !source.url) return res.status(400).json({ error: 'Missing stream URL.' });

  const s = { ...DEFAULT_SETTINGS, ...(settings || {}) };
  const now = Date.now();
  
  const project = {
    id: uuid(),
    userEmail: req.user.email,
    title: `LIVE · ${String(source.url).slice(0, 60)}`,
    source,
    settings: s,
    status: 'live',
    progress: 100,
    clips: [],
    createdAt: now,
    live: true
  };
  
  const projects = read('projects', []);
  projects.unshift(project);
  write('projects', projects);

  const session = {
    id: uuid(),
    userEmail: req.user.email,
    projectId: project.id,
    source,
    settings: s,
    intervalMin: Math.max(1, Number(intervalMin) || 5),
    clipsPerInterval: Math.max(1, Number(clipsPerInterval) || 5),
    status: 'running',
    ticks: 0,
    startedAt: now,
    nextAt: now + Math.max(1, Number(intervalMin) || 5) * 60000
  };

  try {
    await startCapture(session.id, source.url);
  } catch (e) {
    return res.status(500).json({ error: `Failed to start capture: ${e.message}` });
  }

  const all = read('live', []);
  all.unshift(session);
  write('live', all);
  pushLog(req.user.email, 'live', `Live started · every ${session.intervalMin} min`);
  res.json({ session, project });
});

router.post('/:id/stop', (req, res) => {
  const all = read('live', []);
  const s = all.find(x => x.id === req.params.id && x.userEmail === req.user.email);
  if (!s) return res.status(404).json({ error: 'Not found' });
  s.status = 'stopped';
  s.stoppedAt = Date.now();
  write('live', all);
  stopCapture(s.id);
  pushLog(req.user.email, 'live', 'Live session stopped');
  res.json({ ok: true });
});

router.delete('/:id', (req, res) => {
  const all = read('live', []);
  const s = all.find(x => x.id === req.params.id && x.userEmail === req.user.email);
  if (s) {
    stopCapture(s.id);
    cleanup(s.id);
  }
  write('live', all.filter(x => !(x.id === req.params.id && x.userEmail === req.user.email)));
  res.json({ ok: true });
});

export default router;