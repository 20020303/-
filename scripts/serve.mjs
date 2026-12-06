import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
    '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml',
    '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.task': 'application/octet-stream',
    '.b64': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };

export function createStaticServer(root = projectRoot, base = '/') {
    root = path.resolve(root);
    const prefix = '/' + base.split('/').filter(Boolean).join('/');
    const basePath = prefix === '/' ? '/' : prefix + '/';
    return http.createServer(async (req, res) => {
        const reply = (status, text, headers = {}) => {
            res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', ...headers });
            res.end(req.method === 'HEAD' ? undefined : text);
        };
        if (!['GET', 'HEAD'].includes(req.method)) return reply(405, 'Method not allowed', { Allow: 'GET, HEAD' });
        let pathname;
        try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
        catch { return reply(400, 'Bad request'); }
        if (pathname.includes('\\') || pathname.includes('\0')) return reply(403, 'Forbidden');
        if (pathname === prefix && prefix !== '/') {
            res.writeHead(308, { Location: basePath }); res.end(); return;
        }
        if (!pathname.startsWith(basePath)) return reply(404, 'Not found');
        let relative = pathname.slice(basePath.length);
        if (!relative || relative.endsWith('/')) relative += 'index.html';
        // Do not expose .git, node_modules, tests, scripts or local editor configuration.
        if (relative.split('/').some(part => part.startsWith('.')) ||
            !(/^(?:index\.html|(?:js|css|images|assets|vendor)\/|xiaofanbao-christmas-tree-background-music\/index\.html$)/).test(relative)) {
            return reply(404, 'Not found');
        }
        try {
            const file = await fs.realpath(path.resolve(root, relative));
            const realRoot = await fs.realpath(root);
            if (!file.startsWith(realRoot + path.sep)) return reply(403, 'Forbidden');
            const stat = await fs.stat(file);
            if (!stat.isFile()) return reply(404, 'Not found');
            const headers = { 'Content-Type': types[path.extname(file).toLowerCase()] || 'application/octet-stream',
                'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Accept-Ranges': 'bytes' };
            let start = 0;
            let end = stat.size - 1;
            let status = 200;
            if (req.headers.range) {
                const match = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
                if (!match || (!match[1] && !match[2])) return reply(416, 'Invalid range', { 'Content-Range': 'bytes */' + stat.size });
                if (!match[1]) start = Math.max(0, stat.size - Number(match[2]));
                else start = Number(match[1]);
                if (match[1] && match[2]) end = Math.min(end, Number(match[2]));
                if (start > end || start >= stat.size) return reply(416, 'Invalid range', { 'Content-Range': 'bytes */' + stat.size });
                status = 206;
                headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + stat.size;
            }
            headers['Content-Length'] = Math.max(0, end - start + 1);
            res.writeHead(status, headers);
            if (req.method === 'HEAD') { res.end(); return; }
            const body = await fs.readFile(file);
            res.end(body.subarray(start, end + 1));
        } catch (error) {
            if (!res.headersSent) reply(error.code === 'ENOENT' || error.code === 'ENOTDIR' ? 404 : 500, 'File unavailable');
            else res.destroy();
        }
    });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const args = process.argv.slice(2);
    const option = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };
    const port = Number(option('--port', process.env.PORT || (args[0]?.match(/^\d+$/) ? args[0] : 8000)));
    const root = path.resolve(projectRoot, option('--root', '.'));
    const host = option('--host', '127.0.0.1');
    const server = createStaticServer(root, option('--base', '/'));
    server.on('error', error => { console.error('预览启动失败：' + error.message); process.exitCode = 1; });
    server.listen(port, host, () => console.log('本地预览：http://' + host + ':' + server.address().port));
}
