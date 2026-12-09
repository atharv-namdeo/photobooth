// Local dev server that mimics Vercel: static files from public/ (clean URLs) + api/*.js handlers.
// Usage: node scripts/dev.mjs   → http://localhost:3000
import './loadenv.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = path.join(root, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const PORT = Number(process.env.PORT) || 3000;

http.createServer(async (req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  const api = p.match(/^\/api\/([a-z]+)$/);
  if (api) {
    const f = path.join(root, 'api', api[1] + '.js');
    if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    const mod = await import(pathToFileURL(f).href);
    return mod.default(req, res);
  }
  let file = path.normalize(path.join(pub, p === '/' ? 'index.html' : p));
  if (!file.startsWith(pub)) { res.writeHead(403); return res.end(); }
  if (!path.extname(file)) file += '.html';
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(PORT, () => console.log(`dev: http://localhost:${PORT}  (booth: /booth)`));
