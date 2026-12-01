import { Router } from 'express';
import os from 'node:os';
import { read } from '../db.js';
import { requireAuth } from '../auth.js';
import { toolAvailable } from '../tools.js';

const router = Router();
router.use(requireAuth);

router.get('/health', async (req, res) => {
  const keys = read('keys', {})[req.user.email] || {};
  const ff = await toolAvailable(process.env.FFMPEG_PATH || 'ffmpeg');
  const ytdlp = await toolAvailable(process.env.YTDLP_PATH || 'yt-dlp');

  const hasStt = !!(keys.groq || keys.deepgram || keys.assemblyai || keys.gladia || keys.elevenlabs);
  const hasAi = !!(keys.gemini || keys.openrouter || keys.groq || keys.cohere || keys.nvidia || keys.canary || keys.mistral);

  res.json({
    speech_to_text: { ok: hasStt, label: hasStt ? 'Speech-to-text connected' : 'Add a speech key' },
    ai_key: { ok: hasAi, label: hasAi ? 'AI service connected' : 'Add an AI key' },
    video_tool: { ok: ff, label: ff ? 'FFmpeg installed' : 'FFmpeg missing' },
    bounding_captions: { ok: ff, label: ff ? 'Ready' : 'FFmpeg required' },
    link_import: { ok: ytdlp, label: ytdlp ? 'yt-dlp ready' : 'yt-dlp missing' },
    speaker_tracking: { ok: true, label: 'Enabled' },
    voice_dubbing: { ok: false, label: 'Not available' }
  });
});

router.get('/pc', async (_, res) => {
  const cpus = os.cpus();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const gb = n => Math.round((n / 1024 / 1024 / 1024) * 10) / 10;
  const ramGb = gb(totalMem);
  const freeGb = gb(freeMem);
  const cores = cpus.length;
  const ff = await toolAvailable(process.env.FFMPEG_PATH || 'ffmpeg');
  const ready = cores >= 4 && ramGb >= 8 && ff;
  res.json({
    platform: os.platform(),
    arch: os.arch(),
    hostname: os.hostname(),
    cpu: cpus[0]?.model || 'Unknown CPU',
    cores,
    ramGb,
    freeGb,
    ffmpeg: ff,
    ready,
    verdict: ready
      ? 'Ready — your machine can clip and render.'
      : !ff
        ? 'Install FFmpeg first (winget install Gyan.FFmpeg).'
        : cores < 4
          ? 'Only ' + cores + ' CPU cores — renders will be slow.'
          : 'Only ' + ramGb + 'GB RAM — 8GB+ recommended.'
  });
});

router.post('/test', async (req, res) => {
  const { kind } = req.body || {};
  const keys = read('keys', {})[req.user.email] || {};

  try {
    if (kind === 'video') {
      const ff = await toolAvailable(process.env.FFMPEG_PATH || 'ffmpeg');
      return res.json({
        ok: ff,
        message: ff ? 'FFmpeg is installed and callable.' : 'FFmpeg not found on PATH.'
      });
    }

    if (kind === 'stt') {
      const key = keys.groq;
      if (!key) return res.json({ ok: false, message: 'No Groq key saved.' });
      const r = await fetch('https://api.groq.com/openai/v1/models', {
        headers: { Authorization: `Bearer ${key}` }
      });
      if (r.ok) return res.json({ ok: true, message: 'Groq Whisper ready.' });
      const body = await r.text();
      return res.json({ ok: false, message: `Groq HTTP ${r.status}: ${body.slice(0, 120)}` });
    }

    if (kind === 'ai') {
      const gem = keys.gemini, groq = keys.groq;
      if (gem) {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${gem}`);
        if (r.ok) return res.json({ ok: true, message: 'Gemini API responded.' });
      }
      if (groq) {
        const r = await fetch('https://api.groq.com/openai/v1/models', {
          headers: { Authorization: `Bearer ${groq}` }
        });
        if (r.ok) return res.json({ ok: true, message: 'Groq API responded.' });
      }
      return res.json({ ok: false, message: 'No usable AI key found.' });
    }

    if (kind === 'captions') {
      const ff = await toolAvailable(process.env.FFMPEG_PATH || 'ffmpeg');
      if (!ff) return res.json({ ok: false, message: 'FFmpeg required for captions.' });
      return res.json({ ok: true, message: 'FFmpeg available for caption burning.' });
    }

    res.json({ ok: false, message: `Unknown test kind: ${kind}` });
  } catch (e) {
    res.json({ ok: false, message: e.message });
  }
});

export default router;