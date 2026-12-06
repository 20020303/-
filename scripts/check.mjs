import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { validPhotoNames } from '../js/photo-manifest.js';
const root = fileURLToPath(new URL('../', import.meta.url));
process.chdir(root);
for (const dir of ['js', 'scripts', 'tests']) {
    for (const name of await fs.readdir(dir)) {
        if (!/\.(?:js|mjs)$/.test(name)) continue;
        const file = path.join(dir, name);
        const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
        if (result.status) throw new Error(result.stderr);
        const source = await fs.readFile(file, 'utf8');
        for (const match of source.matchAll(/(?:from\s*|import\s*\()(['"])(\.[^'"]+)\1/g)) {
            await fs.access(path.resolve(path.dirname(file), match[2]));
        }
    }
}
const html = await fs.readFile('index.html', 'utf8');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
if (new Set(ids).size !== ids.length) throw new Error('Duplicate HTML id');
for (const match of html.matchAll(/(?:src|href)="([^"#:]+)"/g)) {
    if (!/^(?:https?:|data:)/.test(match[1])) await fs.access(match[1]);
}
const list = JSON.parse(await fs.readFile('images/manifest.json', 'utf8'));
if (!Array.isArray(list) || validPhotoNames(list).length !== list.length) throw new Error('Invalid photo manifest');
for (const name of list) await fs.access(path.join('images', name));
for (const name of ['images/background.jpg', 'assets/background-music.mp3', 'LICENSE', 'package-lock.json']) await fs.access(name);
console.log('Syntax, imports, HTML references and personalized assets checked.');
