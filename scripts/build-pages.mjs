import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

// Bundle the Worker (and its bindings) with Wrangler's own esbuild pipeline.
if (process.platform === 'win32') {
  execFileSync(process.env.ComSpec || 'cmd.exe', ['/c', 'npm run deploy:dry'], { stdio: 'inherit' });
} else {
  execFileSync('npm', ['run', 'deploy:dry'], { stdio: 'inherit' });
}

const out = path.resolve('pages/dist');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.cpSync(path.resolve('public'), out, { recursive: true });
fs.copyFileSync(path.resolve('dist/worker.js'), path.join(out, '_worker.js'));

console.log('Built Pages bundle in pages/dist (_worker.js + static assets)');
