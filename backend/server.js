import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

import authRoutes from './src/routes/auth.js';
import projectRoutes from './src/routes/projects.js';
import keyRoutes from './src/routes/keys.js';
import liveRoutes from './src/routes/live.js';
import logRoutes from './src/routes/logs.js';
import notifyRoutes from './src/routes/notifications.js';
import assetRoutes from './src/routes/assets.js';
import systemRoutes from './src/routes/system.js';
import { startWorker, checkTools } from './src/jobs.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

for (const d of ['uploads', 'uploads/videos', 'renders', 'renders/tmp', 'data']) {
  const p = path.join(__dirname, d);
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/renders', express.static(path.join(__dirname, 'renders')));

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/keys', keyRoutes);
app.use('/api/live', liveRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/notifications', notifyRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/system', systemRoutes);

app.get('/api/ping', (_, res) => res.json({ ok: true }));

const PORT = Number(process.env.PORT) || 4000;
app.listen(PORT, async () => {
  console.log(`\n  Josh Clips API  →  http://localhost:${PORT}`);
  const tools = await checkTools();
  console.log(`  FFmpeg         →  ${tools.ffmpeg ? 'OK' : 'MISSING — install with: winget install Gyan.FFmpeg'}`);
  console.log(`  yt-dlp         →  ${tools.ytdlp ? 'OK' : 'MISSING — install with: winget install yt-dlp.yt-dlp'}\n`);
  startWorker();
});