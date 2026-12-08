import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const sourceDist = path.resolve(rootDir, '..', 'studio-export', 'dist');
const distDir = path.resolve(rootDir, 'dist');
const targetClient = path.resolve(distDir, 'client');
const targetServerDir = path.resolve(distDir, 'server');

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function removeDir(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) removeDir(p);
    else fs.unlinkSync(p);
  }
  fs.rmdirSync(dir);
}

if (!fs.existsSync(path.join(sourceDist, 'index.html'))) {
  console.error(`Missing ${sourceDist}/index.html — run "npm run build" in studio-export first.`);
  process.exit(1);
}

// 1. Clean dist completely so stale V4/V8 assets never ship
removeDir(distDir);

// 2. Client: copy the current studio-export Vite build
copyDir(sourceDist, targetClient);

// 3. Server: bundle index.mjs + room-engine.mjs + @devvit/web into a single CJS file
//    (Devvit's server runtime has no node_modules, so dependencies must be bundled)
const require = createRequire(path.resolve(rootDir, '..', 'studio-export', 'package.json'));
const esbuild = require('esbuild');
fs.mkdirSync(targetServerDir, { recursive: true });
await esbuild.build({
  entryPoints: [path.resolve(rootDir, 'src', 'server', 'index.mjs')],
  outfile: path.join(targetServerDir, 'index.cjs'),
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  nodePaths: [path.resolve(rootDir, 'node_modules')],
  logLevel: 'warning',
});

const clientFiles = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else clientFiles.push(fs.statSync(p).size);
  }
})(targetClient);
const serverSize = fs.statSync(path.join(targetServerDir, 'index.cjs')).size;
console.log(
  `Built Devvit client: ${clientFiles.length} files, ${(clientFiles.reduce((a, b) => a + b, 0) / 1024).toFixed(1)} KB`
);
console.log(`Built Devvit server bundle: dist/server/index.cjs (${(serverSize / 1024).toFixed(1)} KB)`);
