import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { v4 as uuid } from 'uuid';
import { read, write } from './db.js';
import { toolAvailable, run } from './tools.js';
import { pickMoments } from './analyzer.js';
import { renderClip } from './render.js';
import { startCapture, stopCapture, captureFile, isCapturing, cleanup } from './live.js';
import { transcribe } from './transcribe.js'; // <-- ADDED IMPORT

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RENDERS = path.join(__dirname, '..', 'renders');
const VIDEO_DIR = path.join(__dirname, '..', 'uploads', 'videos');

if (!fs.existsSync(RENDERS)) fs.mkdirSync(RENDERS, { recursive: true });

const MAX_CONCURRENT = Math.max(1, Number(process.env.MAX_CONCURRENT_JOBS) || 1);
let running = 0;
let tickerTimer = null;

export async function checkTools() {
  return {
    ffmpeg: await toolAvailable(process.env.FFMPEG_PATH || 'ffmpeg'),
    ytdlp: await toolAvailable(process.env.YTDLP_PATH || 'yt-dlp')
  };
}

export function pushLog(email, type, message) {
  const logs = read('logs', []);
  logs.unshift({ t: Date.now(), email, type, message: String(message).slice(0, 500) });
  write('logs', logs.slice(0, 800));
}

export function pushNotify(email, title, body) {
  const notes = read('notifications', []);
  notes.unshift({ id: uuid(), email, title, body, t: Date.now(), read: false });
  write('notifications', notes.slice(0, 200));
}

function sourcePathFor(project) {
  if (project.source.type === 'upload') return path.join(VIDEO_DIR, project.source.fileId);
  return null;
}

async function downloadRemote(url, destPath, log) {
  const ytdlp = process.env.YTDLP_PATH || 'yt-dlp';
  if (!(await toolAvailable(ytdlp))) {
    throw new Error('yt-dlp is not installed. Install with: winget install yt-dlp.yt-dlp');
  }
  
  // 1. Delete any existing partial file to prevent HTTP 416 (Range Not Satisfiable)
  if (fs.existsSync(destPath)) {
    try { fs.unlinkSync(destPath); } catch {}
  }

  log('info', `Downloading source with yt-dlp…`);
  await run(ytdlp, [
    '--no-playlist',
    '--no-part',
    '--no-continue',        // Prevents resuming (fixes 416)
    '--force-overwrites',   // Overwrites existing files
    '-f', 'b[height<=1080]/b',
    '--merge-output-format', 'mp4',
    '-o', destPath,
    url
  ], { timeout: 600000 }); // 10 min timeout
  
  if (!fs.existsSync(destPath)) throw new Error('yt-dlp downloaded nothing');
  return destPath;
}

async function processProject(project) {
  const email = project.userEmail;
  const log = (type, msg) => pushLog(email, type, msg);
  const updateProgress = (pct, statusText) => {
    const all = read('projects', []);
    const idx = all.findIndex(x => x.id === project.id);
    if (idx >= 0) {
      all[idx].progress = pct;
      if (statusText) all[idx].statusText = statusText;
      write('projects', all);
    }
  };

  try {
    log('info', `Starting render for ${project.title}`);
    updateProgress(2, 'Initializing...');

    const keys = read('keys', {})[email] || {};
    const assets = read('assets', {})[email] || {};
    const logoPath = assets.logo ? path.join(__dirname, '..', assets.logo) : null;

    let localSource = sourcePathFor(project);
    let tmpDownload = null;

    if (!localSource) {
      updateProgress(10, 'Downloading video...');
      tmpDownload = path.join(RENDERS, `src-${project.id}.mp4`);
      await downloadRemote(project.source.url, tmpDownload, log);
      localSource = tmpDownload;
    } else if (!fs.existsSync(localSource)) {
      throw new Error('Uploaded source file is missing from disk.');
    }

    // Generate a thumbnail for uploaded videos if one doesn't exist
    if (!project.source.thumbnail) {
      const thumbPath = path.join(RENDERS, `thumb-${project.id}.jpg`);
      try {
        log('info', 'Generating thumbnail from video...');
        await run(process.env.FFMPEG_PATH || 'ffmpeg', [
          '-y', '-i', localSource, '-ss', '00:00:01.000', '-vframes', '1', '-vf', 'scale=640:-1', thumbPath
        ]);
        if (fs.existsSync(thumbPath)) {
          const all = read('projects', []);
          const idx = all.findIndex(x => x.id === project.id);
          if (idx >= 0) {
            all[idx].source.thumbnail = `/renders/${path.basename(thumbPath)}`;
            write('projects', all);
          }
        }
      } catch (e) {
        log('warn', `Failed to auto-generate thumbnail: ${e.message}`);
      }
    }

    // ADDED: Transcription step before analyzing moments
    updateProgress(20, 'Transcribing audio...');
    log('info', 'Transcribing audio with Whisper…');
    const transcript = await transcribe(localSource, keys);
    if (!transcript || !transcript.words || transcript.words.length === 0) {
      throw new Error('Could not transcribe video for captions.');
    }

    updateProgress(25, 'Analyzing footage...');
    log('info', 'Analyzing moments…');
    
    const offsetSec = (Number(project.settings.start) || 0) * 60;
    const rangeEndSec = (Number(project.settings.end) || 60) * 60;
    
    // UPDATED: Pass transcript to pickMoments
    const moments = await pickMoments(localSource, project.settings, keys, log, 0, transcript);

    const constrained = moments.map(m => ({
      ...m,
      start: Math.max(offsetSec, Math.min(rangeEndSec - m.duration, m.start + offsetSec))
    })).filter(m => m.start >= 0 && m.duration >= 5);

    const finalMoments = constrained.length ? constrained : moments;
    const clips = [];

    for (let i = 0; i < finalMoments.length; i++) {
      const m = finalMoments[i];
      updateProgress(30 + Math.round((i / finalMoments.length) * 65), `Rendering clip ${i + 1} of ${finalMoments.length}...`);
      log('info', `Rendering clip ${i + 1}/${finalMoments.length}`);
      
      const clipId = uuid();
      const outPath = path.join(RENDERS, `${project.id}-${clipId}.mp4`);
      
      try {
        await renderClip({
          source: localSource,
          start: m.start,
          duration: m.duration,
          settings: project.settings,
          logo: logoPath,
          logoPos: assets.position || 'bottom',
          hookText: m.hook_text,
          transcript: transcript, // <-- CHANGED: passing transcript instead of captionText
          outPath
        });
        clips.push({
          id: clipId,
          title: m.title,
          caption: m.caption,
          start: m.start,
          duration: m.duration,
          layout: project.settings.layout,
          captions: project.settings.captions,
          hook: m.hook,
          fill: project.settings.fill,
          score: m.score,
          file: `/renders/${path.basename(outPath)}`,
          renderedAt: Date.now()
        });
      } catch (e) {
        log('err', `Clip ${i + 1} failed: ${e.message}`);
      }
    }

    if (tmpDownload && fs.existsSync(tmpDownload)) fs.unlinkSync(tmpDownload);

    const all = read('projects', []);
    const idx = all.findIndex(x => x.id === project.id);
    if (idx >= 0) {
      all[idx].clips = clips;
      all[idx].status = 'completed';
      all[idx].progress = 100;
      all[idx].statusText = 'Completed';
      all[idx].completedAt = Date.now();
      write('projects', all);
    }
    log('ok', `Job finished · ${clips.length} clips rendered`);
    pushNotify(email, 'Clips ready 🎬', `${clips.length} clips are ready for "${project.title}".`);
  } catch (e) {
    log('err', `Job failed: ${e.message}`);
    const all = read('projects', []);
    const idx = all.findIndex(x => x.id === project.id);
    if (idx >= 0) {
      all[idx].status = 'failed';
      all[idx].error = e.message;
      all[idx].statusText = 'Failed';
      write('projects', all);
    }
    pushNotify(email, 'Job failed', `${project.title}: ${e.message}`);
  }
}

async function processLiveTick(session) {
  const email = session.userEmail;
  const log = (type, msg) => pushLog(email, type, msg);

  if (!isCapturing(session.id)) {
    try { await startCapture(session.id, session.source.url); }
    catch (e) { log('err', `Cannot restart capture: ${e.message}`); return; }
    return;
  }

  const filePath = captureFile(session.id);
  if (!filePath || !fs.existsSync(filePath)) return;

  const snapshot = path.join(RENDERS, `live-snap-${session.id}-${Date.now()}.mp4`);
  try { fs.copyFileSync(filePath, snapshot); } catch { return; }

  try {
    const seconds = Math.max(60, session.intervalMin * 60);
    const tailPath = path.join(RENDERS, `live-tail-${session.id}-${Date.now()}.mp4`);
    try {
      const { extractTail } = await import('./render.js');
      await extractTail(snapshot, seconds, tailPath);
    } catch { return; }

    const keys = read('keys', {})[email] || {};
    const assets = read('assets', {})[email] || {};
    const logoPath = assets.logo ? path.join(__dirname, '..', assets.logo) : null;

    // ADDED: Transcription step for live clips
    log('info', 'Transcribing live segment...');
    const transcript = await transcribe(tailPath, keys);
    if (!transcript || !transcript.words || transcript.words.length === 0) {
      log('err', 'Failed to transcribe live segment.');
      return;
    }

    // UPDATED: Pass transcript to pickMoments
    const moments = await pickMoments(tailPath, session.settings, keys, log, 0, transcript);
    const picked = moments.slice(0, session.clipsPerInterval);

    const projects = read('projects', []);
    const proj = projects.find(p => p.id === session.projectId);
    if (!proj) return;

    for (let i = 0; i < picked.length; i++) {
      const m = picked[i];
      const clipId = uuid();
      const outPath = path.join(RENDERS, `${proj.id}-${clipId}.mp4`);
      try {
        await renderClip({
          source: tailPath,
          start: m.start,
          duration: m.duration,
          settings: session.settings,
          logo: logoPath,
          logoPos: assets.position || 'bottom',
          hookText: m.hook_text,
          transcript: transcript, // <-- CHANGED: passing transcript instead of captionText
          outPath
        });
        proj.clips.push({
          id: clipId,
          title: m.title,
          caption: m.caption,
          start: m.start,
          duration: m.duration,
          layout: session.settings.layout,
          captions: session.settings.captions,
          hook: m.hook,
          fill: session.settings.fill,
          score: m.score,
          file: `/renders/${path.basename(outPath)}`,
          renderedAt: Date.now()
        });
      } catch {}
    }
    write('projects', projects);
    try { if (fs.existsSync(tailPath)) fs.unlinkSync(tailPath); } catch {}
    log('ok', `Live tick · ${picked.length} clips generated`);
    pushNotify(email, 'Live clips ready', `${picked.length} new clips from your live stream.`);
  } finally {
    try { if (fs.existsSync(snapshot)) fs.unlinkSync(snapshot); } catch {}
  }
}

async function tickLive() {
  const sessions = read('live', []);
  const now = Date.now();
  let changed = false;

  for (const s of sessions) {
    if (s.status !== 'running') continue;
    if (now < s.nextAt) continue;
    s.ticks = (s.ticks || 0) + 1;
    s.nextAt = now + Math.max(1, s.intervalMin) * 60000;
    changed = true;
    try { await processLiveTick(s); }
    catch (e) { pushLog(s.userEmail, 'err', `Live tick failed: ${e.message}`); }
  }
  if (changed) write('live', sessions);
}

function pickNextJob() {
  const all = read('projects', []);
  return all.find(p => p.status === 'processing') || null;
}

async function loop() {
  if (running >= MAX_CONCURRENT) return;
  const job = pickNextJob();
  if (!job) return;
  running++;
  try { await processProject(job); }
  finally { running--; }
}

export function startWorker() {
  if (tickerTimer) return;
  
  tickerTimer = setInterval(async () => {
    try { await loop(); } catch (e) { console.error('[worker]', e.message); }
    try { await tickLive(); } catch (e) { console.error('[live]', e.message); }
  }, 3000);

  const sessions = read('live', []);
  for (const s of sessions) {
    if (s.status === 'running' && !isCapturing(s.id)) {
      try { startCapture(s.id, s.source.url); } catch {}
    }
  }
}

export function stopLiveSession(sessionId) {
  stopCapture(sessionId);
  cleanup(sessionId);
}