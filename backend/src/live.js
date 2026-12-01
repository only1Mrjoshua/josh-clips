import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnBackground, toolAvailable } from './tools.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LIVE_DIR = path.join(__dirname, '..', 'uploads', 'live');
if (!fs.existsSync(LIVE_DIR)) fs.mkdirSync(LIVE_DIR, { recursive: true });

const YTDLP = process.env.YTDLP_PATH || 'yt-dlp';
const active = new Map();

export function liveFilePath(sessionId) {
  return path.join(LIVE_DIR, `live-${sessionId}.mp4`);
}

export async function startCapture(sessionId, url) {
  if (active.has(sessionId)) return;
  if (!(await toolAvailable(YTDLP))) {
    throw new Error('yt-dlp is not installed. Install with: winget install yt-dlp.yt-dlp');
  }

  const filePath = liveFilePath(sessionId);
  try { if (fs.existsSync(filePath)) fs.unlinkSync(filePath); } catch {}

  const proc = spawnBackground(YTDLP, [
    '--no-part',
    '--no-playlist',
    '--live-from-start',
    '-f', 'b[height<=1080]/b',
    '-o', filePath,
    url
  ], () => {});

  active.set(sessionId, { proc, filePath });
}

export function stopCapture(sessionId) {
  const s = active.get(sessionId);
  if (!s) return;
  try { s.proc.kill('SIGTERM'); } catch {}
  setTimeout(() => { try { s.proc.kill('SIGKILL'); } catch {} }, 3000);
  active.delete(sessionId);
}

export function captureFile(sessionId) {
  return active.get(sessionId)?.filePath || null;
}

export function isCapturing(sessionId) {
  return active.has(sessionId);
}

export function cleanup(sessionId) {
  const f = liveFilePath(sessionId);
  try { if (fs.existsSync(f)) fs.unlinkSync(f); } catch {}
}