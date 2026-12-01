import fs from 'node:fs';
import path from 'node:path';
import { run } from './tools.js';

const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';

const DIMS = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080], '4:5': [1080, 1350] };

function formatPath(p) {
  return p.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/ /g, '\\ ');
}

// Rough character budget for a line of bold Arial at this font size.
function maxCharsFor(widthPx, fontSize) {
  return Math.max(8, Math.floor(widthPx / (fontSize * 0.58)));
}

// Greedy word wrap; hard-splits single words longer than a line.
function wrapText(text, maxChars) {
  const words = String(text).replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const lines = [];
  let cur = '';
  for (let word of words) {
    while (word.length > maxChars) {
      if (cur) { lines.push(cur); cur = ''; }
      lines.push(word.slice(0, maxChars));
      word = word.slice(maxChars);
    }
    if (!word) continue;
    if (!cur) cur = word;
    else if ((cur + ' ' + word).length <= maxChars) cur += ' ' + word;
    else { lines.push(cur); cur = word; }
  }
  if (cur) lines.push(cur);
  return lines;
}

function toASSTime(seconds) {
  if (seconds < 0) seconds = 0;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const cs = Math.floor((seconds % 1) * 100);
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

export async function renderClip({ 
  source, start, duration, settings, logo, logoPos, hookText, transcript, outPath 
}) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  const [w, h] = DIMS[settings.layout] || DIMS['9:16'];
  const startSec = Math.max(0, Number(start) || 0);
  const endSec = startSec + duration;
  const durSec = Math.max(1, Number(duration) || 60);

  const tmpDir = path.join(path.dirname(outPath), `tmp-${Date.now()}`);
  fs.mkdirSync(tmpDir, { recursive: true });

  const args = ['-y', '-ss', String(startSec), '-i', source];
  const filters = [];

  // 1. Split & Blur Background
  filters.push(`[0:v]split=2[bg][fg]`);
  filters.push(`[bg]scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},boxblur=20:5[bg_blurred]`);
  filters.push(`[fg]scale=${w}:${h}:force_original_aspect_ratio=decrease[fg_scaled]`);
  filters.push(`[bg_blurred][fg_scaled]overlay=(W-w)/2:(H-h)/2[base]`);

  let currentVideo = '[base]';
  const fontPath = 'C\\:/Windows/Fonts/arialbd.ttf';

  // 2. Add Hook (Top)
  // drawtext never wraps on its own, so long hooks ran off the frame. We wrap the
  // text ourselves and draw each line as its own centered drawtext with its own
  // white box, so the lines stack like a caption card.
  if (hookText && settings.hook !== 'off') {
    const border = Math.round(w * 0.014);
    const maxTextWidth = w * 0.86 - border * 2; // leave side margins
    let fontSize = Math.round(w * 0.055);
    const minFontSize = Math.round(w * 0.04);
    let lines = wrapText(hookText, maxCharsFor(maxTextWidth, fontSize));
    // Shrink the font a bit for very long hooks instead of making a tall stack.
    while (lines.length > 3 && fontSize > minFontSize) {
      fontSize -= 2;
      lines = wrapText(hookText, maxCharsFor(maxTextWidth, fontSize));
    }

    const yStart = Math.round(h * 0.12);
    const lineStep = fontSize + border * 2; // boxes sit flush under each other
    const parts = [];
    lines.forEach((line, i) => {
      const lineFile = path.join(tmpDir, `hook-${i}.txt`);
      fs.writeFileSync(lineFile, line);
      parts.push(
        `drawtext=fontfile='${fontPath}':textfile='${formatPath(lineFile)}':fontcolor=black:fontsize=${fontSize}` +
        `:x=(w-text_w)/2:y=${yStart + i * lineStep}:enable='between(t,0,5)':box=1:boxcolor=white:boxborderw=${border}`
      );
    });
    if (parts.length) {
      filters.push(`${currentVideo}${parts.join(',')}[with_hook]`);
      currentVideo = '[with_hook]';
    }
  }

  // 3. Add Time-Synced Captions (.ass file)
  let wordsToUse = [];
  if (transcript && transcript.words && transcript.words.length > 0) {
    wordsToUse = transcript.words
      .filter(w => w.start >= startSec && w.end <= endSec)
      .map(w => ({
        start: Math.max(0, w.start - startSec),
        end: Math.min(durSec, w.end - startSec),
        word: w.word
      }));
  } else if (transcript && transcript.segments) {
    // Fallback to segment timing for clips generated before word-level support
    wordsToUse = transcript.segments
      .filter(s => s.start >= startSec && s.end <= endSec)
      .map(s => ({
        start: Math.max(0, s.start - startSec),
        end: Math.min(durSec, s.end - startSec),
        word: s.text.trim()
      }));
  }

  if (wordsToUse.length > 0 && settings.captions !== 'off') {
    const assFile = path.join(tmpDir, 'captions.ass');
    
    // Group into 3-word chunks for that TikTok pop style
    const chunks = [];
    let currentChunk = [];
    for (let i = 0; i < wordsToUse.length; i++) {
      currentChunk.push(wordsToUse[i]);
      if (currentChunk.length === 3 || i === wordsToUse.length - 1) {
        chunks.push([...currentChunk]);
        currentChunk = [];
      }
    }

    // Build the .ass file
    let assContent = `[Script Info]
ScriptType: v4.00+
PlayResX: ${w}
PlayResY: ${h}

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial Bold,${Math.round(w * 0.09)},&H00FFFFFF,&H000000FF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,4,0,2,10,10,${Math.round(h * 0.15)},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

    for (const chunk of chunks) {
      const cStart = chunk[0].start;
      const cEnd = chunk[chunk.length - 1].end;
      const text = chunk.map(w => w.word).join(' ').replace(/\n/g, ' ').trim();
      assContent += `Dialogue: 0,${toASSTime(cStart)},${toASSTime(cEnd)},Default,,0,0,0,,${text}\n`;
    }

    fs.writeFileSync(assFile, assContent);
    const safeAssPath = formatPath(assFile);

    // Burn the ASS file in
    filters.push(`${currentVideo}ass='${safeAssPath}'[with_caption]`);
    currentVideo = '[with_caption]';
  }

  // 4. Add Logo
  if (logo && fs.existsSync(logo)) {
    args.push('-i', logo);
    const margin = Math.round(w * 0.03);
    const logoW = Math.round(w * 0.14);
    const pos = logoPos === 'top' ? `${w - logoW - margin}:${margin}` : `${w - logoW - margin}:${h - margin - Math.round(h * 0.08)}`;
    filters.push(`[1:v]scale=${logoW}:-1[logo]`);
    filters.push(`${currentVideo}[logo]overlay=${pos}[final]`);
    currentVideo = '[final]';
  } else {
    filters.push(`${currentVideo}null[final]`);
    currentVideo = '[final]';
  }

  args.push(
    '-t', String(durSec),
    '-filter_complex', filters.join(';'),
    '-map', currentVideo,
    '-map', '0:a?',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23',
    '-c:a', 'aac', '-b:a', '160k',
    '-movflags', '+faststart',
    outPath
  );

  try {
    await run(FFMPEG, args);
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
  }

  if (!fs.existsSync(outPath)) throw new Error('FFmpeg produced no output file');
  return outPath;
}