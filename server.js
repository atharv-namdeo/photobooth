// PhotoSummit'26 photobooth server
//  - /            operator dashboard (laptop only): live camera, shutter, QR
//  - /gallery     public gallery (phones via QR): live-updating, download
//  - Any image dropped into PHOTO_DIR (e.g. by camera tether software) also appears.
const http = require('http');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const os = require('os');
const QRCode = require('qrcode');

let sharp = null;
try { sharp = require('sharp'); } catch { console.warn('[warn] sharp unavailable - serving originals as thumbnails'); }

const PORT = Number(process.env.PORT) || 3000;
const PHOTO_DIR = path.resolve(process.env.PHOTO_DIR || path.join(__dirname, 'photos'));
const CACHE_DIR = path.join(PHOTO_DIR, '.cache');
const TRASH_DIR = path.join(PHOTO_DIR, '.trash');
const PUBLIC_DIR = path.join(__dirname, 'public');
const IMG_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const SIZES = { thumb: 520, preview: 1600 };

for (const d of [PHOTO_DIR, CACHE_DIR, TRASH_DIR]) fs.mkdirSync(d, { recursive: true });

// ---------- network ----------
function lanAddress() {
  const skip = /vmware|virtual|vbox|hyper-v|vethernet|wsl|docker|loopback|bluetooth|tailscale|zerotier/i;
  const cands = [];
  for (const [name, addrs] of Object.entries(os.networkInterfaces())) {
    for (const a of addrs || []) {
      if (a.family !== 'IPv4' || a.internal) continue;
      let score = skip.test(name) ? 0 : 10;
      if (/wi-?fi|wlan|wireless/i.test(name)) score += 5;
      if (a.address.startsWith('192.168.')) score += 3;
      else if (a.address.startsWith('10.') || a.address.startsWith('172.')) score += 2;
      if (a.address.startsWith('169.254.')) score = -1;
      cands.push({ name, address: a.address, score });
    }
  }
  cands.sort((a, b) => b.score - a.score);
  return { best: cands[0]?.address || 'localhost', all: cands };
}
let net = lanAddress();
const galleryUrl = () => (process.env.PUBLIC_URL || `http://${net.best}:${PORT}`).replace(/\/$/, '') + '/gallery';

// ---------- photo index ----------
/** name -> { name, time, size } */
const photos = new Map();
const pending = new Map();

const isImage = (n) => !n.startsWith('.') && IMG_EXT.has(path.extname(n).toLowerCase());
const safeName = (n) => {
  let d;
  try { d = decodeURIComponent(n || ''); } catch { return null; }
  return d && !/[\\/]|\.\./.test(d) && isImage(d) ? d : null;
};

async function waitStable(file) {
  // tether software writes files progressively; wait until size stops changing
  let last = -1;
  for (let i = 0; i < 20; i++) {
    const st = await fsp.stat(file).catch(() => null);
    if (!st) return null;
    if (st.size > 0 && st.size === last) return st;
    last = st.size;
    await new Promise((r) => setTimeout(r, 400));
  }
  return fsp.stat(file).catch(() => null);
}

async function makeVariant(name, kind) {
  const src = path.join(PHOTO_DIR, name);
  if (!sharp) return src;
  const out = path.join(CACHE_DIR, `${kind}-${name}.jpg`);
  if (fs.existsSync(out)) return out;
  const key = out;
  if (!pending.has(key)) {
    pending.set(key, (async () => {
      const tmp = out + '.tmp';
      await sharp(src, { failOn: 'none' })
        .rotate()
        .resize({ width: SIZES[kind], height: SIZES[kind], fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: kind === 'thumb' ? 72 : 84, mozjpeg: true })
        .toFile(tmp);
      await fsp.rename(tmp, out);
      return out;
    })().finally(() => pending.delete(key)));
  }
  return pending.get(key);
}

async function addPhoto(name, { announce = true } = {}) {
  if (photos.has(name)) return;
  if (pending.has('add:' + name)) return pending.get('add:' + name);
  const p = (async () => {
    const st = await waitStable(path.join(PHOTO_DIR, name));
    if (!st) return;
    try { await makeVariant(name, 'thumb'); } catch (e) { console.warn('[thumb]', name, e.message); return; }
    makeVariant(name, 'preview').catch(() => {});
    const entry = { name, time: st.mtimeMs, size: st.size };
    photos.set(name, entry);
    if (announce) {
      console.log(`[+] ${name}  (${(st.size / 1e6).toFixed(1)} MB)  total ${photos.size}`);
      broadcast('photo', toJSON(entry));
    }
  })().finally(() => pending.delete('add:' + name));
  pending.set('add:' + name, p);
  return p;
}

function removePhoto(name) {
  if (!photos.delete(name)) return;
  console.log(`[-] ${name}`);
  broadcast('remove', { name });
}

async function scan(announce) {
  const names = (await fsp.readdir(PHOTO_DIR)).filter(isImage);
  const set = new Set(names);
  for (const n of photos.keys()) if (!set.has(n)) removePhoto(n);
  await Promise.all(names.map((n) => addPhoto(n, { announce })));
}

const toJSON = (p) => ({
  name: p.name,
  time: p.time,
  size: p.size,
  thumb: `/media/thumb/${encodeURIComponent(p.name)}`,
  preview: `/media/preview/${encodeURIComponent(p.name)}`,
  full: `/media/full/${encodeURIComponent(p.name)}`,
  download: `/media/full/${encodeURIComponent(p.name)}?dl=1`,
});
const listJSON = () => [...photos.values()].sort((a, b) => b.time - a.time).map(toJSON);

// ---------- live events (SSE) ----------
const clients = new Set();
function broadcast(event, data) {
  const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) res.write(msg);
}
setInterval(() => { for (const res of clients) res.write(': ping\n\n'); }, 20000);

// ---------- helpers ----------
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.json': 'application/json', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};
const isLocal = (req) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);

function send(res, code, body, type = 'application/json') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function sendFile(req, res, file, extra = {}) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, { error: 'not found' });
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': st.size,
      ...extra,
    });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

function readBody(req, limit = 60e6) {
  return new Promise((resolve, reject) => {
    const chunks = []; let n = 0;
    req.on('data', (c) => { n += c.length; if (n > limit) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

let seq = 0;
function newName() {
  const d = new Date(), z = (x, l = 2) => String(x).padStart(l, '0');
  seq = (seq + 1) % 1000;
  return `PS26_${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}_${z(seq, 3)}.jpg`;
}

// ---------- server ----------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  try {
    if (p === '/') {
      if (!isLocal(req)) { res.writeHead(302, { Location: '/gallery' }); return res.end(); }
      return sendFile(req, res, path.join(PUBLIC_DIR, 'dashboard.html'), { 'Cache-Control': 'no-store' });
    }
    if (p === '/gallery' || p === '/gallery/') return sendFile(req, res, path.join(PUBLIC_DIR, 'gallery.html'), { 'Cache-Control': 'no-store' });

    if (p === '/api/photos') return send(res, 200, listJSON());

    if (p === '/api/info') {
      const link = galleryUrl();
      const qr = await QRCode.toString(link, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#0b0b0b', light: '#ffffff' } });
      return send(res, 200, { galleryUrl: link, qr, count: photos.size, photoDir: isLocal(req) ? PHOTO_DIR : undefined, addresses: isLocal(req) ? net.all : undefined });
    }

    if (p === '/api/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      res.write(`retry: 2000\nevent: hello\ndata: ${JSON.stringify({ count: photos.size })}\n\n`);
      clients.add(res);
      req.on('close', () => clients.delete(res));
      return;
    }

    if (p === '/api/upload' && req.method === 'POST') {
      if (!isLocal(req)) return send(res, 403, { error: 'dashboard only' });
      const buf = await readBody(req);
      if (buf.length < 1000 || buf[0] !== 0xff || buf[1] !== 0xd8) return send(res, 400, { error: 'expected JPEG' });
      const name = newName();
      await fsp.writeFile(path.join(PHOTO_DIR, name), buf);
      await addPhoto(name);
      const entry = photos.get(name);
      return send(res, 201, entry ? toJSON(entry) : { name });
    }

    const del = p.match(/^\/api\/photos\/([^/]+)$/);
    if (del && req.method === 'DELETE') {
      if (!isLocal(req)) return send(res, 403, { error: 'dashboard only' });
      const name = safeName(del[1]);
      if (!name || !photos.has(name)) return send(res, 404, { error: 'not found' });
      await fsp.rename(path.join(PHOTO_DIR, name), path.join(TRASH_DIR, `${Date.now()}_${name}`));
      removePhoto(name);
      return send(res, 200, { ok: true, movedTo: '.trash' });
    }

    const media = p.match(/^\/media\/(thumb|preview|full)\/([^/]+)$/);
    if (media) {
      const [, kind, raw] = media;
      const name = safeName(raw);
      if (!name || !photos.has(name)) return send(res, 404, { error: 'not found' });
      const file = kind === 'full' ? path.join(PHOTO_DIR, name) : await makeVariant(name, kind);
      const headers = { 'Cache-Control': 'public, max-age=31536000, immutable' };
      if (url.searchParams.has('dl')) headers['Content-Disposition'] = `attachment; filename="${name}"`;
      return sendFile(req, res, file, headers);
    }

    // static assets
    const file = path.normalize(path.join(PUBLIC_DIR, p));
    if (!file.startsWith(PUBLIC_DIR + path.sep)) return send(res, 403, { error: 'forbidden' });
    return sendFile(req, res, file, { 'Cache-Control': 'public, max-age=3600' });
  } catch (e) {
    console.error('[err]', p, e.message);
    if (!res.headersSent) send(res, 500, { error: e.message });
  }
});

// ---------- watch folder ----------
fs.watch(PHOTO_DIR, (evt, file) => {
  if (!file || !isImage(file)) return;
  if (fs.existsSync(path.join(PHOTO_DIR, file))) addPhoto(file);
  else removePhoto(file);
});
setInterval(() => scan(true).catch(() => {}), 5000); // safety net for missed fs events
setInterval(() => { net = lanAddress(); }, 15000);   // pick up Wi-Fi changes

scan(false).then(() => {
  server.listen(PORT, '0.0.0.0', () => {
    const line = '─'.repeat(56);
    console.log(`\n${line}\n  PHOTOSUMMIT'26 · PHOTO BOOTH`);
    console.log(`${line}\n  Dashboard (this laptop):  http://localhost:${PORT}`);
    console.log(`  Gallery / QR link:        ${galleryUrl()}`);
    console.log(`  Photos folder:            ${PHOTO_DIR}`);
    console.log(`  Photos loaded:            ${photos.size}`);
    if (net.all.length > 1) console.log(`  Other IPs: ${net.all.slice(1).map((a) => `${a.address} (${a.name})`).join(', ')}`);
    console.log(`${line}\n`);
  });
});
