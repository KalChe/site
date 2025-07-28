import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const source = path.join(root, 'node_modules', 'onnxruntime-web');
const { version } = JSON.parse(fs.readFileSync(path.join(source, 'package.json'), 'utf8'));

// the wasm backend on one thread needs only these two
const files = ['ort-wasm-simd-threaded.wasm', 'ort-wasm-simd-threaded.mjs'];

// the version is in the path so caches can keep them
const folder = path.join(root, 'public', 'ort');
const target = path.join(folder, version);

fs.rmSync(folder, { recursive: true, force: true });
fs.mkdirSync(target, { recursive: true });

for (const name of files) {
  fs.copyFileSync(path.join(source, 'dist', name), path.join(target, name));
}

console.log(`public/ort/${version}: ${files.join(', ')}`);
