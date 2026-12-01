import { capture } from './tools.js';

const FFPROBE = process.env.FFPROBE_PATH || 'ffprobe';

export async function getVideoDuration(filePath) {
  const out = await capture(FFPROBE, [
    '-v', 'error', '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1', filePath
  ]);
  const n = parseFloat(out.trim());
  return isNaN(n) ? 0 : n;
}

async function callGemini(prompt, key) {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.6, maxOutputTokens: 4096 } })
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return JSON.parse((await res.json()).candidates?.[0]?.content?.parts?.[0]?.text).clips || [];
}

async function callGroq(prompt, key) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'llama-3.1-70b-versatile', messages: [{ role: 'user', content: prompt }], response_format: { type: 'json_object' }, temperature: 0.6, max_tokens: 4096 })
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return JSON.parse((await res.json()).choices?.[0]?.message?.content).clips || [];
}

async function callOpenRouter(prompt, key) {
  const models = ['openrouter/free', 'baidu/ernie-5.5-flash-preview:free', 'cohere/north-mini-code:free'];
  for (const model of models) {
    try {
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }], temperature: 0.6 })
      });
      if (!res.ok) continue;
      const content = (await res.json()).choices?.[0]?.message?.content;
      return JSON.parse(content.match(/\{[\s\S]*\}/)[0]).clips || [];
    } catch (e) { continue; }
  }
  throw new Error('All OpenRouter models failed');
}

export async function pickMoments(filePath, settings, keys, log, offsetSec = 0, transcript = null) {
  const duration = await getVideoDuration(filePath);
  if (duration < 5) throw new Error('Video is too short.');

  const text = transcript.segments.map(s => `[${s.start.toFixed(1)}-${s.end.toFixed(1)}] ${s.text}`).join('\n');
  const maxPossibleClips = Math.max(1, Math.min(25, Math.floor(duration / 40)));

  const prompt = `You are a viral short-form video editor. From the transcript below, pick as many BEST moments for TikTok / Reels / YouTube Shorts as possible.
I need up to ${maxPossibleClips} clips. Each clip MUST be between 40 and 90 seconds long.

Transcript:
${text}

Return ONLY valid JSON matching:
{
  "clips": [
    { 
      "start": 12.5, 
      "duration": 45, 
      "title": "Short descriptive title", 
      "hook_text": "A punchy hook text to show on screen.",
      "hook": "question", 
      "score": 92 
    }
  ]
}`;

  const providers = [
    { name: 'Gemini', key: keys.gemini, fn: callGemini },
    { name: 'Groq', key: keys.groq, fn: callGroq },
    { name: 'OpenRouter', key: keys.openrouter, fn: callOpenRouter }
  ].filter(p => !!p.key);

  let rawClips = null;
  for (const p of providers) {
    try {
      log('info', `Attempting AI analysis with ${p.name}...`);
      rawClips = await p.fn(prompt, p.key);
      if (rawClips && rawClips.length > 0) break;
    } catch (e) { log('warn', `${p.name} failed: ${e.message}`); }
  }
  if (!rawClips) throw new Error('All AI providers failed.');

  return rawClips.map((c, i) => {
    let clipLen = Number(c.duration) || 60;
    clipLen = Math.max(40, Math.min(90, clipLen));
    const start = Math.max(0, Math.min(duration - clipLen, Number(c.start) || 0));
    
    return {
      start: start + offsetSec,
      duration: Math.min(clipLen, Math.max(5, duration - start)),
      title: String(c.title || `Clip ${i + 1}`).slice(0, 80),
      hook_text: String(c.hook_text || c.title || 'Watch this').slice(0, 80),
      hook: c.hook || 'question',
      score: Math.max(50, Math.min(99, Number(c.score) || 90))
    };
  });
}