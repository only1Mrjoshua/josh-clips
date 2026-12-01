import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const cache = new Map();
let timer = null;

const file = name => path.join(DATA_DIR, `${name}.json`);

export function read(name, fallback) {
  if (cache.has(name)) return cache.get(name);
  try {
    const raw = fs.readFileSync(file(name), 'utf8');
    const v = JSON.parse(raw);
    cache.set(name, v);
    return v;
  } catch {
    const f = typeof fallback === 'function' ? fallback() : fallback;
    cache.set(name, f);
    return f;
  }
}

export function write(name, value) {
  cache.set(name, value);
  if (timer) clearTimeout(timer);
  timer = setTimeout(flushNow, 80);
}

export function flushNow() {
  if (timer) { clearTimeout(timer); timer = null; }
  for (const [name, value] of cache) {
    try {
      const tmp = file(name) + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(value, null, 2));
      fs.renameSync(tmp, file(name));
    } catch (e) { console.error('[db] write failed', name, e.message); }
  }
}

process.on('exit', flushNow);
process.on('SIGINT', () => { flushNow(); process.exit(0); });