/** Produce a static site whose runtime dependencies are hosted with the site. */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { validPhotoNames } from '../js/photo-manifest.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.resolve(root, 'dist');
const modelUrl = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const modelHash = 'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1';
const cache = path.join(root, 'node_modules/.cache/hand_landmarker.task');
const checksum = bytes => createHash('sha256').update(bytes).digest('hex');
let model;
try { model = await fs.readFile(cache); } catch {}
if (!model || checksum(model) !== modelHash) {
    const response = await fetch(modelUrl, { signal: AbortSignal.timeout(90000) });
    if (!response.ok) throw new Error('Model download failed: HTTP ' + response.status);
    model = Buffer.from(await response.arrayBuffer());
    if (checksum(model) !== modelHash) throw new Error('Model checksum mismatch');
    await fs.mkdir(path.dirname(cache), { recursive: true });
    await fs.writeFile(cache, model);
}
// This directory is always the generated dist under this project.
if (output !== path.join(root, 'dist')) throw new Error('Invalid output path');
await fs.rm(output, { recursive: true, force: true });
await fs.mkdir(output, { recursive: true });
const copy = (from, to = from) => fs.cp(path.join(root, from), path.join(output, to), { recursive: true });
for (const dir of ['js', 'css', 'assets']) await copy(dir);
for (const file of ['LICENSE', '.nojekyll']) await copy(file);
const names = JSON.parse(await fs.readFile(path.join(root, 'images/manifest.json'), 'utf8'));
if (validPhotoNames(names).length !== names.length) throw new Error('Invalid photo manifest');
await fs.mkdir(path.join(output, 'images'), { recursive: true });
for (const name of ['manifest.json', 'background.jpg', ...names]) await copy('images/' + name);
await copy('xiaofanbao-christmas-tree-background-music/index.html');
await copy('node_modules/three/build/three.module.js', 'vendor/three/three.module.js');
await copy('node_modules/three/examples/jsm', 'vendor/three/addons');
await copy('node_modules/three/LICENSE', 'vendor/three/LICENSE');
await copy('node_modules/@mediapipe/tasks-vision/vision_bundle.mjs', 'vendor/mediapipe/vision_bundle.mjs');
await copy('node_modules/@mediapipe/tasks-vision/wasm', 'vendor/mediapipe/wasm');
await copy('licenses/MediaPipe-APACHE-2.0.txt', 'vendor/mediapipe/LICENSE');
await copy('THIRD_PARTY_NOTICES.md');
await fs.writeFile(path.join(output, 'vendor/mediapipe/hand_landmarker.task'), model);
let html = await fs.readFile(path.join(root, 'index.html'), 'utf8');
html = html.replace('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js', './vendor/three/three.module.js')
    .replace('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/', './vendor/three/addons/')
    .replace('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/+esm', './vendor/mediapipe/vision_bundle.mjs')
    .replace(/    <link[^>]+https:\/\/fonts\.[^>]+>\n/g, '');
await fs.writeFile(path.join(output, 'index.html'), html);
const gesturesPath = path.join(output, 'js/gestures.js');
let gestures = await fs.readFile(gesturesPath, 'utf8');
gestures = gestures.replace('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm', './vendor/mediapipe/wasm')
    .replace(modelUrl, './vendor/mediapipe/hand_landmarker.task');
await fs.writeFile(gesturesPath, gestures);
console.log('Built dist/: Three.js, MediaPipe WASM, verified hand model, photos and music are hosted locally.');
