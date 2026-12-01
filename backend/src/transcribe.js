import fs from 'node:fs';
import path from 'node:path';
import { run } from './tools.js';

const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';

export async function transcribe(filePath, keys) {
  const groqKey = keys.groq;
  if (!groqKey) return null;

  const audioPath = path.join(
    path.dirname(filePath),
    path.basename(filePath, path.extname(filePath)) + `-${Date.now()}.mp3`
  );

  try {
    await run(FFMPEG, [
      '-y', '-i', filePath,
      '-t', '5400',
      '-vn', '-ac', '1', '-ar', '16000', 
      '-c:a', 'libmp3lame', '-b:a', '32k',
      audioPath
    ], { timeout: 600000 });

    const buffer = fs.readFileSync(audioPath);
    const blob = new Blob([buffer], { type: 'audio/mpeg' });
    const form = new FormData();
    form.append('file', blob, 'audio.mp3');
    form.append('model', 'whisper-large-v3-turbo');
    form.append('response_format', 'verbose_json');
    
    // Request both segment and word level timestamps
    form.append('timestamp_granularities[]', 'segment');
    form.append('timestamp_granularities[]', 'word');

    const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${groqKey}` },
      body: form
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Groq transcription failed (${res.status}): ${text.slice(0, 200)}`);
    }
    
    const data = await res.json();
    return {
      text: data.text,
      segments: (data.segments || []).map(s => ({
        start: s.start,
        end: s.end,
        text: s.text
      })),
      words: (data.words || []).map(w => ({
        start: w.start,
        end: w.end,
        word: w.word
      }))
    };
  } finally {
    try { if (fs.existsSync(audioPath)) fs.unlinkSync(audioPath); } catch {}
  }
}