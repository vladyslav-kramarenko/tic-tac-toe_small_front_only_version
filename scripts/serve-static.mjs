import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';

const root = resolve(process.cwd(), process.env.STATIC_ROOT || 'site');
const port = Number(process.env.PORT || '4173');
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml' };

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const decoded = decodeURIComponent(url.pathname);
    const filename = decoded.endsWith('/') ? decoded + 'index.html' : decoded;
    const path = resolve(root, '.' + filename);
    if (path !== root && !path.startsWith(root + sep)) throw new Error('Invalid path');
    let output = path;
    try {
      const file = await stat(path);
      if (!file.isFile()) throw new Error('Not a file');
    } catch {
      if (extname(filename)) {
        res.writeHead(404).end('Not found');
        return;
      }
      output = resolve(root, 'index.html');
    }
    const body = await readFile(output);
    res.writeHead(200, { 'Content-Type': mime[extname(output)] || 'application/octet-stream',
      'Cache-Control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
});
server.listen(port, '127.0.0.1', () => console.log('Static preview http://127.0.0.1:' + port));
