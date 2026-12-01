import { spawn } from 'node:child_process';
import fs from 'node:fs';

export function run(cmd, args, { cwd, timeout = 0 } = {}) {
  return new Promise((resolve, reject) => {
    let executable = cmd;
    
    // If a full path is provided, check if it actually exists first
    if ((cmd.includes('\\') || cmd.includes('/')) && !fs.existsSync(cmd)) {
       return reject(new Error(`Executable not found at path: ${cmd}`));
    }

    const p = spawn(executable, args, { cwd, windowsHide: true });
    let stdout = '', stderr = '';
    let killed = false;

    const timer = timeout ? setTimeout(() => {
      killed = true;
      p.kill('SIGKILL');
      reject(new Error(`${cmd} timed out after ${timeout}ms`));
    }, timeout) : null;

    p.stdout.on('data', d => { stdout += d.toString(); });
    p.stderr.on('data', d => { stderr += d.toString(); });
    
    p.on('error', err => {
      if (timer) clearTimeout(timer);
      if (err.code === 'ENOENT') {
        reject(new Error(`Command not found: ${cmd}. Please check your .env file paths.`));
      } else {
        reject(new Error(`Failed to run ${cmd}: ${err.message}`));
      }
    });
    
    p.on('close', code => {
      if (timer) clearTimeout(timer);
      if (killed) return;
      if (code === 0) resolve({ stdout, stderr });
      else reject(new Error(`${cmd} exited ${code}: ${(stderr || stdout).slice(-800)}`));
    });
  });
}

export async function capture(cmd, args) {
  try {
    const r = await run(cmd, args);
    return r.stdout + r.stderr;
  } catch (e) {
    return e.message;
  }
}

export async function toolAvailable(cmd) {
  try {
    await run(cmd, ['-version'], { timeout: 5000 });
    return true;
  } catch {
    try {
      await run(cmd, ['--version'], { timeout: 5000 });
      return true;
    } catch {
      return false;
    }
  }
}

export function spawnBackground(cmd, args, onOutput) {
  const p = spawn(cmd, args, { windowsHide: true });
  if (onOutput) {
    p.stdout.on('data', d => onOutput(d.toString()));
    p.stderr.on('data', d => onOutput(d.toString()));
  }
  return p;
}