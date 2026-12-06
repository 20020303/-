import test from 'node:test';
import assert from 'node:assert/strict';
import { createStaticServer } from '../scripts/serve.mjs';
import { validPhotoNames } from '../js/photo-manifest.js';
import { timestamp } from '../js/filename.js';
let server;
let base;
test.before(async () => {
    server = createStaticServer(undefined, '/-/');
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    base = 'http://127.0.0.1:' + server.address().port;
});
test.after(() => new Promise(resolve => server.close(resolve)));
test('local filenames include generation time', () => {
    assert.equal(timestamp(new Date(2026, 11, 6, 16, 8, 9)), '20261206_160809');
});
test('manifest rejects traversal, external URLs, duplicates and oversized lists', () => {
    assert.deepEqual(validPhotoNames(['a.jpg', '../a.jpg', 'https://x/a.jpg', 'a.jpg', null, '.hidden.png', 'a%2fb.jpg', 'b.webp', 'nested/c.jpg']), ['a.jpg', 'b.webp']);
    assert.equal(validPhotoNames(Array.from({ length: 150 }, (_, n) => n + '.png')).length, 120);
    assert.deepEqual(validPhotoNames({}), []);
});
test('project works under the repository subpath and redirects its base', async () => {
    const r = await fetch(base + '/-/');
    assert.equal(r.status, 200);
    assert.match(await r.text(), /给小雷同学的圣诞树/);
    const redirect = await fetch(base + '/-', { redirect: 'manual' });
    assert.equal(redirect.status, 308);
    assert.equal(redirect.headers.get('location'), '/-/');
    assert.equal((await fetch(base + '/')).status, 404);
});
test('audio MIME, HEAD and byte ranges support browser seeking', async () => {
    const url = base + '/-/assets/background-music.mp3';
    const head = await fetch(url, { method: 'HEAD' });
    assert.equal(head.status, 200);
    assert.equal(head.headers.get('content-type'), 'audio/mpeg');
    assert.equal((await head.arrayBuffer()).byteLength, 0);
    const range = await fetch(url, { headers: { Range: 'bytes=0-31' } });
    assert.equal(range.status, 206);
    assert.equal((await range.arrayBuffer()).byteLength, 32);
    assert.match(range.headers.get('content-range'), /^bytes 0-31\//);
    assert.equal((await fetch(url, { headers: { Range: 'bytes=999999999-' } })).status, 416);
});
test('private files, malformed URLs, unknown paths and writes are rejected', async () => {
    for (const url of ['/ -/', '/-/.git/config', '/-/node_modules/three/package.json', '/-/scripts/serve.mjs', '/-/missing.jpg']) {
        assert.equal((await fetch(base + url)).status, 404);
    }
    assert.equal((await fetch(base + '/-/%ZZ')).status, 400);
    assert.equal((await fetch(base + '/-/', { method: 'POST' })).status, 405);
});
