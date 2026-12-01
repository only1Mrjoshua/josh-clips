import { Router } from 'express';
import { ZipArchive } from 'archiver';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { v4 as uuid } from 'uuid';
import { read, write } from '../db.js';
import { requireAuth } from '../auth.js';
import { pushLog } from '../jobs.js';
import { run } from '../tools.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..', '..');
const VIDEO_DIR = path.join(ROOT, 'uploads', 'videos');

if (!fs.existsSync(VIDEO_DIR)) fs.mkdirSync(VIDEO_DIR, { recursive: true });

const upload = multer({ dest: VIDEO_DIR, limits: { fileSize: 2 * 1024 * 1024 * 1024 } });

const router = Router();
router.use(requireAuth);

const DEFAULT_SETTINGS = {
  start: 0, end: 60, layout: '9:16', fill: 'fill',
  output: 'shorts', clipLength: 'auto', captions: 'bold-pop',
  hook: 'question', clips: 5
};

// NEW: Metadata endpoint to fetch YouTube thumbnail and duration
router.post('/metadata', async (req, res) => {
  const { url } = req.body;
  if (!url) return res.status(400).json({ error: 'URL is required' });

  try {
    const ytdlp = process.env.YTDLP_PATH || 'yt-dlp';
    // Use yt-dlp to dump JSON metadata without downloading the video
    const { stdout } = await run(ytdlp, ['--js-runtimes', 'deno', '--dump-json', '--no-playlist', '--skip-download', url], { timeout: 15000 });
    
    // yt-dlp might output multiple JSON lines, we take the first one
    const lines = stdout.trim().split('\n');
    const data = JSON.parse(lines[0]);

    res.json({
      title: data.title || 'Unknown Video',
      thumbnail: data.thumbnail || '',
      duration: data.duration || 0, // in seconds
      id: data.id || ''
    });
  } catch (error) {
    console.error('Metadata fetch failed:', error.message);
    res.status(500).json({ error: 'Could not fetch video details. Is yt-dlp installed and the link valid?' });
  }
});

router.get('/', (req, res) => {
  const all = read('projects', [])
    .filter(p => p.userEmail === req.user.email)
    .sort((a, b) => b.createdAt - a.createdAt);
  res.json(all);
});

router.post('/upload', upload.single('video'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  res.json({ fileId: req.file.filename, name: req.file.originalname, size: req.file.size });
});

router.post('/', (req, res) => {
  const { source, settings } = req.body || {};
  if (!source || !source.type) return res.status(400).json({ error: 'Missing source.' });
  if (source.type === 'upload' && !source.fileId)
    return res.status(400).json({ error: 'Upload source is missing fileId.' });
  if (source.type !== 'upload' && !source.url)
    return res.status(400).json({ error: 'Remote source is missing url.' });

  const s = { ...DEFAULT_SETTINGS, ...(settings || {}) };
  const now = Date.now();
  const label = source.name || source.url || 'video';
  
  const project = {
    id: uuid(),
    userEmail: req.user.email,
    title: `${String(label).slice(0, 60)}`,
    source,
    settings: s,
    status: 'processing',
    progress: 0,
    statusText: 'Queued...',
    startedAt: now,
    clips: [],
    createdAt: now
  };
  
  const all = read('projects', []);
  all.unshift(project);
  write('projects', all);
  pushLog(req.user.email, 'job', `Queued · ${project.title}`);
  res.json(project);
});

router.post('/:id/retry', (req, res) => {
  const all = read('projects', []);
  const idx = all.findIndex(x => x.id === req.params.id && x.userEmail === req.user.email);
  if (idx < 0) return res.status(404).json({ error: 'Not found' });
  
  all[idx].status = 'processing';
  all[idx].progress = 0;
  all[idx].statusText = 'Queued...';
  all[idx].startedAt = Date.now();
  all[idx].error = null;
  all[idx].clips = [];
  
  write('projects', all);
  res.json(all[idx]);
});

router.get('/:id', (req, res) => {
  const p = read('projects', []).find(
    x => x.id === req.params.id && x.userEmail === req.user.email
  );
  if (!p) return res.status(404).json({ error: 'Not found' });
  res.json(p);
});

router.get('/:id/clips/:clipId/download', (req, res) => {
  const p = read('projects', []).find(
    x => x.id === req.params.id && x.userEmail === req.user.email
  );
  if (!p) return res.status(404).json({ error: 'Project not found' });

  const clip = (p.clips || []).find(c => c.id === req.params.clipId);
  if (!clip || !clip.file) return res.status(404).json({ error: 'Clip not rendered yet' });

  const filePath = path.join(ROOT, clip.file.replace(/^\//, ''));
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Rendered file missing on disk' });

  const safeName = `${clip.title.replace(/[^\w\-]+/g, '_').slice(0, 60)}.mp4`;
  res.download(filePath, safeName);
});

router.get('/:id/download-all', async (req, res) => {
  const p = read('projects', []).find(
    x => x.id === req.params.id && x.userEmail === req.user.email
  );

  if (!p) {
    return res.status(404).json({ error: 'Project not found' });
  }

  if (!p.clips || p.clips.length === 0) {
    return res.status(400).json({ error: 'No clips available to download' });
  }

  const files = p.clips
    .filter(clip => clip.file)
    .map((clip, index) => {
      const filePath = path.join(ROOT, clip.file.replace(/^\//, ''));

      return {
        filePath,
        name: `${String(index + 1).padStart(2, '0')}-${(clip.title || 'clip')
          .replace(/[^\w\-]+/g, '_')
          .slice(0, 30)}.mp4`
      };
    })
    .filter(file => fs.existsSync(file.filePath));

  if (files.length === 0) {
    return res.status(404).json({ error: 'No rendered clip files found' });
  }

  try {
    const archive = new ZipArchive({
      zlib: { level: 9 }
    });

    res.attachment(`josh-clips-${p.id.slice(0, 6)}.zip`);

    archive.on('error', err => {
      console.error('[ZIP ERROR]', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'ZIP generation failed' });
      } else {
        res.destroy(err);
      }
    });

    archive.pipe(res);

    for (const file of files) {
      archive.file(file.filePath, { name: file.name });
    }

    await archive.finalize();

  } catch (error) {
    console.error('[ZIP GENERATION ERROR]', error);

    if (!res.headersSent) {
      res.status(500).json({ error: 'Could not generate ZIP file' });
    } else {
      res.destroy(error);
    }
  }
});

router.delete('/:id', (req, res) => {
  const all = read('projects', []);
  const idx = all.findIndex(x => x.id === req.params.id && x.userEmail === req.user.email);
  if (idx < 0) return res.status(404).json({ error: 'Not found' });
  const [removed] = all.splice(idx, 1);

  try {
    if (removed.source?.type === 'upload' && removed.source.fileId) {
      const src = path.join(VIDEO_DIR, removed.source.fileId);
      if (fs.existsSync(src)) fs.unlinkSync(src);
    }
    for (const c of removed.clips || []) {
      if (c.file) {
        const p = path.join(ROOT, c.file.replace(/^\//, ''));
        if (fs.existsSync(p)) fs.unlinkSync(p);
      }
    }
  } catch (e) { console.error('[cleanup]', e.message); }

  write('projects', all);
  res.json({ ok: true });
});

router.delete('/', (req, res) => {
  const all = read('projects', []);
  const keep = [];
  const remove = [];
  for (const p of all) (p.userEmail === req.user.email ? remove : keep).push(p);
  for (const p of remove) {
    try {
      if (p.source?.type === 'upload' && p.source.fileId) {
        const src = path.join(VIDEO_DIR, p.source.fileId);
        if (fs.existsSync(src)) fs.unlinkSync(src);
      }
      for (const c of p.clips || []) {
        if (c.file) {
          const f = path.join(ROOT, c.file.replace(/^\//, ''));
          if (fs.existsSync(f)) fs.unlinkSync(f);
        }
      }
    } catch {}
  }
  write('projects', keep);
  res.json({ ok: true });
});

export default router;