import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const sourceDist = path.resolve(rootDir, '..', 'studio-export', 'dist');
const targetClient = path.resolve(rootDir, 'dist', 'client');
const sourceServer = path.resolve(rootDir, 'src', 'server', 'index.mjs');
const sourceRoomEngine = path.resolve(rootDir, 'src', 'server', 'room-engine.mjs');
const targetServerDir = path.resolve(rootDir, 'dist', 'server');

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(s, d);
    } else {
      fs.copyFileSync(s, d);
    }
  }
}

fs.rmSync(targetClient, { recursive: true, force: true });
copyDir(sourceDist, targetClient);

fs.mkdirSync(targetServerDir, { recursive: true });
fs.copyFileSync(sourceServer, path.join(targetServerDir, 'index.mjs'));
fs.copyFileSync(sourceRoomEngine, path.join(targetServerDir, 'room-engine.mjs'));

console.log(`Built Devvit client (${targetClient}) and server (${targetServerDir})`);
