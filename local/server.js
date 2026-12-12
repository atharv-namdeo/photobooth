// PhotoSummit'26 photobooth — runs on the booth laptop. Photos never leave this machine's disk.
//
//  ADMIN  http://localhost:3000          camera dashboard (bound to 127.0.0.1 only)
//  PUBLIC http://localhost:3001/gallery  gallery + downloads; this port is what the tunnel exposes
//
//  cloudflared quick tunnel → https://<random>.trycloudflare.com → registered at SITE_URL (Vercel),
//  so the QR (SITE_URL) always lands on the live gallery.
const http = require('http');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');
const QRCode = require('qrcode');
const { ZipArchive } = require('archiver');

// ---------- config ----------
const ROOT = path.join(__dirname, '..');
(function loadEnv() {
  const f = path.join(ROOT, '.env');
  if (!fs.existsSync(f)) return;
  for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
})();

let sharp = null;
try { sharp = require('sharp'); } catch { console.warn('[warn] sharp unavailable — serving originals as thumbnails'); }

const ADMIN_PORT = Number(process.env.PORT) || 3000;
const PUBLIC_PORT = Number(process.env.PUBLIC_PORT) || ADMIN_PORT + 1;
const SITE_URL = (process.env.SITE_URL || '').replace(/\/$/, '');
const BOOTH_KEY = process.env.BOOTH_KEY || '';
const TUNNEL = process.env.TUNNEL !== 'off';
const PHOTO_DIR = path.resolve(process.env.PHOTO_DIR || path.join(os.homedir(), 'Pictures', 'PhotoSummit26'));
const CACHE_DIR = path.join(PHOTO_DIR, '.cache');
const TRASH_DIR = path.join(PHOTO_DIR, '.trash');
const PUBLIC_DIR = path.join(__dirname, 'public');
const SHARED_DIR = path.join(ROOT, 'public');           // theme.css + assets (also deployed to Vercel)
const IMG_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const SIZES = { thumb: { edge: 520, q: 72 }, web: { edge: 2560, q: 86 }, clean: { edge: 2048, q: 88 } };
// The poster frame + logo is added to the WEB copy of every photo (originals are never modified).
// 'clean' copies stay unframed for the gallery Studio. Dashboard shots taken with "Poster frame"
// off are saved as *_nf.jpg and skipped. FRAME=off (or legacy FRAME_TETHER=off) disables framing.
const FRAME_TETHER = (process.env.FRAME || process.env.FRAME_TETHER) !== 'off';
// Public site shows each photo for this long after it was taken (files stay on the laptop). 0 = forever.
const PUBLIC_TTL_MS = Math.max(0, Number(process.env.PUBLIC_TTL_MIN ?? 0)) * 60e3;
// photos hidden from the website only (file stays on the laptop): .cache/hidden.json = ["NAME.JPG", …]
// re-read every few seconds, so editing the file needs no restart
let hiddenSet = new Set(), hiddenM = 0;
const HIDDEN_FILE = () => path.join(PHOTO_DIR, '.cache', 'hidden.json');
function loadHidden() {
  try { const st = fs.statSync(HIDDEN_FILE()); if (st.mtimeMs === hiddenM) return; hiddenM = st.mtimeMs;
    hiddenSet = new Set(JSON.parse(fs.readFileSync(HIDDEN_FILE(), 'utf8'))); } catch { if (hiddenM) { hiddenSet = new Set(); hiddenM = 0; } }
}
loadHidden(); setInterval(loadHidden, 3000);
const isLive = (p) => !hiddenSet.has(p.name) && (!PUBLIC_TTL_MS || Date.now() - p.time < PUBLIC_TTL_MS);
const STAMP = {
  title: path.join(__dirname, 'stamp', 'title.png'),        // rendered at u = 100px
  subtitle: path.join(__dirname, 'stamp', 'subtitle.png'),
  logo: path.join(ROOT, 'public', 'assets', 'logo-stamp.png'),
};
const framed = (name) => FRAME_TETHER && !!sharp && !/_nf\.[^.]+$/i.test(name);

for (const d of [PHOTO_DIR, CACHE_DIR, TRASH_DIR]) fs.mkdirSync(d, { recursive: true });

// ---------- booth themes ----------
// The operator picks a frame theme on the dashboard; every NEW photo is stamped with the theme that was
// active when it arrived (remembered in .cache/themes.json, so restarts keep it).
const THEMES = ['classic', 'minimal', 'polaroid', 'film', 'y2k'];
const THEME_FILE = path.join(CACHE_DIR, 'themes.json');
let themes = { current: 'classic', photos: {} };
try { themes = { ...themes, ...JSON.parse(fs.readFileSync(THEME_FILE, 'utf8')) }; } catch {}
let themeSaveTimer;
const saveThemes = () => { clearTimeout(themeSaveTimer); themeSaveTimer = setTimeout(() => fsp.writeFile(THEME_FILE, JSON.stringify(themes)).catch(() => {}), 400); };
const themeOf = (name) => (THEMES.includes(themes.photos[name]) ? themes.photos[name] : 'classic');

// ---------- network ----------
function lanAddress() {
  const skip = /vmware|virtual|vbox|hyper-v|vethernet|wsl|docker|loopback|bluetooth|tailscale|zerotier/i;
  const c = [];
  for (const [name, addrs] of Object.entries(os.networkInterfaces())) for (const a of addrs || []) {
    if (a.family !== 'IPv4' || a.internal || a.address.startsWith('169.254.')) continue;
    c.push({ name, address: a.address, score: (skip.test(name) ? 0 : 10) + (/wi-?fi|wlan|wireless/i.test(name) ? 5 : 0) });
  }
  c.sort((a, b) => b.score - a.score);
  return c[0]?.address || 'localhost';
}

// ---------- photo index ----------
const photos = new Map();   // name -> { name, time, size }
const pending = new Map();
const isImage = (n) => !n.startsWith('.') && IMG_EXT.has(path.extname(n).toLowerCase());
const safeName = (n) => {
  let d; try { d = decodeURIComponent(n || ''); } catch { return null; }
  return d && !/[\\/]|\.\./.test(d) && isImage(d) ? d : null;
};

async function waitStable(file) {
  let last = -1;
  for (let i = 0; i < 60; i++) {           // tether software writes progressively
    const st = await fsp.stat(file).catch(() => null);
    if (!st) return null;
    if (st.size > 0 && st.size === last) return st;
    last = st.size;
    await new Promise((r) => setTimeout(r, 220));
  }
  return fsp.stat(file).catch(() => null);
}

function variantPath(name, kind) {
  if (kind === 'web' && framed(name)) { const t = themeOf(name); return path.join(CACHE_DIR, `${t === 'classic' ? 'webf' : 'webf-' + t}-${name}.jpg`); }
  return path.join(CACHE_DIR, `${kind}-${name}.jpg`);
}
async function makeVariant(name, kind) {
  const src = path.join(PHOTO_DIR, name);
  if (!sharp) return src;
  const out = variantPath(name, kind);
  if (fs.existsSync(out)) return out;
  if (!pending.has(out)) {
    pending.set(out, (async () => {
      fs.mkdirSync(CACHE_DIR, { recursive: true });   // survives the cache folder being deleted
      const tmp = out + '.tmp';
      const { edge, q } = SIZES[kind];
      const base = sharp(src, { failOn: 'none' }).rotate()
        .resize({ width: edge, height: edge, fit: 'inside', withoutEnlargement: true });
      if (kind === 'web' && framed(name)) {
        const { data, info } = await base.toBuffer({ resolveWithObject: true });
        const t = themeOf(name), when = (await fsp.stat(src)).mtime;
        if (t === 'classic') await sharp(data).composite(await frameLayers(info.width, info.height)).jpeg({ quality: q, mozjpeg: true }).toFile(tmp);
        else {
          const f = await themeFrame(t, info.width, info.height, when);
          const img = f.extend ? await sharp(data).extend(f.extend).toBuffer() : data;
          await sharp(img).composite(f.layers).jpeg({ quality: q, mozjpeg: true }).toFile(tmp);
        }
      } else {
        await base.jpeg({ quality: q, mozjpeg: true }).toFile(tmp);
      }
      await fsp.rename(tmp, out);
      return out;
    })().finally(() => pending.delete(out)));
  }
  return pending.get(out);
}

// Same geometry as drawPosterFrame() in dashboard.html (u = 1% of the short edge)
async function frameLayers(w, h) {
  const u = Math.min(w, h) / 100, inset = 3.2 * u, len = 9 * u, lw = Math.max(3, 0.75 * u);
  const R = Math.round;
  const pts = [
    [inset, inset + len, inset, inset, inset + len, inset], [w - inset - len, inset, w - inset, inset, w - inset, inset + len],
    [inset, h - inset - len, inset, h - inset, inset + len, h - inset], [w - inset - len, h - inset, w - inset, h - inset, w - inset, h - inset - len]];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient></defs>
    <rect x="0" y="${R(h * 0.72)}" width="${w}" height="${R(h * 0.28) + 1}" fill="url(#g)"/>
    ${pts.map(([a, b, c, d, e, f]) => `<path d="M${a} ${b}L${c} ${d}L${e} ${f}" fill="none" stroke="#d3212c" stroke-width="${lw}" stroke-linecap="square"/>`).join('')}
  </svg>`;
  const k = u / 100;                                  // stamp PNGs were rendered at u = 100px
  const title = await sharp(STAMP.title).resize({ width: Math.max(1, R(4723 * k)) }).png().toBuffer({ resolveWithObject: true });
  const sub = await sharp(STAMP.subtitle).resize({ width: Math.max(1, R(3727 * k)) }).png().toBuffer({ resolveWithObject: true });
  const baseY = h - inset - 3.4 * u, x = R(inset + 3.2 * u);
  const logoH = Math.max(1, R(11 * u));
  const logo = await sharp(STAMP.logo).resize({ height: logoH }).png().toBuffer({ resolveWithObject: true });
  const pad = R(2 * u);
  // soft drop shadow: logo recoloured black at 55% alpha, padded, blurred
  const shadow = await sharp(logo.data).ensureAlpha().linear([0, 0, 0, 0.55], [0, 0, 0, 0])
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .blur(Math.max(0.3, 0.8 * u)).png().toBuffer();
  const lx = R(w - inset - 3.2 * u - logo.info.width), ly = R(inset + 3.2 * u);
  return [
    { input: Buffer.from(svg), top: 0, left: 0 },
    { input: title.data, left: x, top: Math.max(0, R(baseY - 3.2 * u - title.info.height)) },
    { input: sub.data, left: x, top: Math.max(0, R(baseY - sub.info.height)) },
    { input: shadow, left: Math.max(0, lx - pad), top: Math.max(0, ly - pad + R(0.25 * u)) },
    { input: logo.data, left: lx, top: ly },
  ];
}

// seven-segment digits as SVG (no fonts needed: librsvg font support varies by machine)
function seg7(text, x, y, h, color, skew = -8) {
  const w = h * 0.56, t = h * 0.13, g = t * 0.18, adv = w + t * 1.7, S = { a: [t, 0, w - 2 * t, t], b: [w - t, t, t, h / 2 - t], c: [w - t, h / 2, t, h / 2 - t],
    d: [t, h - t, w - 2 * t, t], e: [0, h / 2, t, h / 2 - t], f: [0, t, t, h / 2 - t], g: [t, h / 2 - t / 2, w - 2 * t, t] };
  const D = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  let out = '', cx = x;
  for (const ch of String(text)) {
    if (ch === ' ') { cx += adv * 0.55; continue; }
    if (ch === "'") { out += `<rect x="${cx}" y="${y}" width="${t}" height="${h * 0.3}"/>`; cx += t * 2.4; continue; }
    for (const k of D[ch] || '') { const [a, b, c, d] = S[k]; out += `<rect x="${cx + a + g}" y="${y + b + g}" width="${Math.max(1, c - 2 * g)}" height="${Math.max(1, d - 2 * g)}" rx="${t * 0.3}"/>`; }
    cx += adv;
  }
  return { svg: `<g fill="${color}" transform="skewX(${skew})" style="transform-box:fill-box">${out}</g>`, width: cx - x };
}
const dateDigits = (d) => `'${String(d.getFullYear()).slice(2)} ${d.getMonth() + 1} ${d.getDate()}`;
async function stampParts(u, { dark = false, scale = 1 } = {}) {
  const k = (u / 100) * scale, R = Math.round;
  const title = await sharp(STAMP.title).resize({ width: Math.max(1, R(4723 * k)) }).png().toBuffer({ resolveWithObject: true });
  let sub = sharp(STAMP.subtitle).resize({ width: Math.max(1, R(3727 * k)) });
  if (dark) sub = sub.ensureAlpha().linear([0, 0, 0, 1], [40, 36, 34, 0]);
  sub = await sub.png().toBuffer({ resolveWithObject: true });
  let logo = sharp(STAMP.logo).resize({ height: Math.max(1, R(11 * u * scale)) });
  if (dark) logo = logo.ensureAlpha().linear([0, 0, 0, 1], [34, 30, 30, 0]);
  logo = await logo.png().toBuffer({ resolveWithObject: true });
  return { title, sub, logo };
}
// non-classic booth themes → { extend?, layers } for sharp
async function themeFrame(theme, w, h, when) {
  const u = Math.min(w, h) / 100, R = Math.round;
  if (theme === 'minimal') {
    const { title, logo } = await stampParts(u, { scale: 0.62 });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-opacity="0"/><stop offset="1" stop-opacity=".4"/></linearGradient></defs><rect y="${R(h * 0.8)}" width="${w}" height="${R(h * 0.2) + 1}" fill="url(#g)"/></svg>`;
    return { layers: [{ input: Buffer.from(svg), top: 0, left: 0 },
      { input: title.data, left: R(4 * u), top: R(h - 4 * u - title.info.height) },
      { input: logo.data, left: R(w - 4 * u - logo.info.width), top: R(h - 4 * u - logo.info.height) }] };
  }
  if (theme === 'polaroid') {
    const b = R(4 * u), foot = R(21 * u), W = w + 2 * b, H = h + b + foot;
    const { title, sub, logo } = await stampParts(u, { dark: true, scale: 0.95 });
    const dd = seg7(dateDigits(when), 0, 0, 3.2 * u, '#9b928a', 0);
    const dsvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${R(dd.width + 4)}" height="${R(3.4 * u)}">${dd.svg}</svg>`;
    const ty = h + b + R(5 * u);
    return { extend: { top: b, left: b, right: b, bottom: foot, background: '#f7f5f0' }, layers: [
      { input: title.data, left: b + R(2 * u), top: ty },
      { input: sub.data, left: b + R(2.2 * u), top: ty + title.info.height + R(1.6 * u) },
      { input: logo.data, left: R(W - b - 2 * u - logo.info.width), top: R(H - 3.5 * u - logo.info.height) },
      { input: Buffer.from(dsvg), left: R(W - b - 5 * u - logo.info.width - dd.width), top: R(H - 3.5 * u - logo.info.height / 2 - 1.7 * u) }] };
  }
  if (theme === 'film') {
    const side = R(3 * u), band = R(10 * u), W = w + 2 * side, H = h + 2 * band;
    const hw = 3.2 * u, hh = 4.4 * u, holes = [];
    for (let x = 2 * u; x < W - hw - u; x += 7 * u) for (const y of [1.6 * u, H - 1.6 * u - hh]) holes.push(`<rect x="${R(x)}" y="${R(y)}" width="${R(hw)}" height="${R(hh)}" rx="${R(0.6 * u)}" fill="#d9d2c4"/>`);
    const n1 = seg7('26', 0, 0, 2.6 * u, '#e8963a', 0), n2 = seg7('26', 0, 0, 2.6 * u, '#e8963a', 0);
    const tri = (x, y) => `<path d="M${R(x)} ${R(y)}l${R(2.2 * u)} ${R(1.3 * u)}l${-R(2.2 * u)} ${R(1.3 * u)}z" fill="#e8963a"/>`;
    const my = H - band + R(1.4 * u), ty = R(band - 4 * u);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${holes.join('')}
      ${tri(side + 3 * u, ty)}<g transform="translate(${R(side + 6.5 * u)} ${ty})">${n1.svg}</g>
      ${tri(side + 3 * u, my)}<g transform="translate(${R(side + 6.5 * u)} ${my})">${n2.svg}</g>
      <rect x="${R(side + 6.5 * u + n2.width + u)}" y="${my}" width="${R(1.6 * u)}" height="${R(2.6 * u)}" fill="#e8963a"/></svg>`;
    const { title } = await stampParts(u, { scale: 0.42 });
    return { extend: { top: band, bottom: band, left: side, right: side, background: '#130f0c' }, layers: [
      { input: Buffer.from(svg), top: 0, left: 0 },
      { input: title.data, left: R(W - side - 3 * u - title.info.width), top: R(H - band + 1.2 * u) }] };
  }
  // y2k digicam
  const d = seg7(dateDigits(when), 0, 0, 6 * u, '#ff9a3c'), dx = R(w - 5 * u - d.width), dy = R(h - 11 * u);
  const L = 7 * u, cx = w / 2, cy = h / 2, bs = 9 * u, sw = Math.max(2, R(0.4 * u));
  const br = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => `<path d="M${R(cx + a * bs)} ${R(cy + b * (bs - 3 * u))}V${R(cy + b * bs)}H${R(cx + a * (bs - 3 * u))}" fill="none" stroke="#fff" stroke-width="${sw}"/>`).join('');
  const frames = seg7('26', 0, 0, 3.6 * u, '#fff', 0);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <defs><radialGradient id="fl" cx=".22" cy=".18" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <radialGradient id="vg" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-opacity="0"/><stop offset="1" stop-opacity=".45"/></radialGradient>
      <filter id="glow" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="${(0.9 * u).toFixed(1)}"/></filter></defs>
    <rect width="${w}" height="${h}" fill="url(#fl)"/><rect width="${w}" height="${h}" fill="url(#vg)"/>
    <path d="M${R(4 * u)} ${R(4 * u)}l${R(3 * u)} ${R(1.8 * u)}l${-R(3 * u)} ${R(1.8 * u)}z" fill="#fff"/>
    <path d="M${R(9.5 * u)} ${R(3.6 * u)}l${-R(1.6 * u)} ${R(2.4 * u)}h${R(1.3 * u)}l${-R(0.8 * u)} ${R(2.2 * u)}l${R(2.4 * u)} ${-R(3 * u)}h${-R(1.3 * u)}l${R(0.8 * u)} ${-R(1.6 * u)}z" fill="#fff"/>
    <g transform="translate(${R(w - 20 * u - frames.width)} ${R(3.8 * u)})">${frames.svg}</g>
    <rect x="${R(w - 15 * u)}" y="${R(4 * u)}" width="${R(8 * u)}" height="${R(3.8 * u)}" fill="none" stroke="#fff" stroke-width="${sw}"/>
    <rect x="${R(w - 7 * u)}" y="${R(5.1 * u)}" width="${R(0.9 * u)}" height="${R(1.6 * u)}" fill="#fff"/>
    ${[0, 1, 2].map((i) => `<rect x="${R(w - 14.2 * u + i * 2.5 * u)}" y="${R(4.7 * u)}" width="${R(2 * u)}" height="${R(2.4 * u)}" fill="#fff"/>`).join('')}
    ${br}
    <g transform="translate(${dx} ${dy})" filter="url(#glow)" opacity=".9">${seg7(dateDigits(when), 0, 0, 6 * u, '#ff6a1e').svg}</g>
    <g transform="translate(${dx} ${dy})">${d.svg}</g></svg>`;
  void L;
  const { logo } = await stampParts(u, { scale: 0.55 });
  return { layers: [{ input: Buffer.from(svg), top: 0, left: 0 }, { input: logo.data, left: R(4 * u), top: R(h - 4 * u - logo.info.height) }] };
}

async function addPhoto(name, { announce = true } = {}) {
  if (photos.has(name)) return;
  if (!themes.photos[name]) { themes.photos[name] = announce ? themes.current : 'classic'; saveThemes(); }
  const key = 'add:' + name;
  if (pending.has(key)) return pending.get(key);
  const p = (async () => {
    const st = await waitStable(path.join(PHOTO_DIR, name));
    if (!st) return;
    try { await makeVariant(name, 'thumb'); }
    catch (e) { console.warn('[process]', name, e.message); return; }
    const entry = { name, time: st.mtimeMs, size: st.size, webSize: undefined };
    // big copies in the background (requests for them simply wait on the pending job)
    makeVariant(name, 'web').then((f) => fsp.stat(f)).then((w) => { entry.webSize = w.size; })
      .catch((e) => console.warn('[web]', name, e.message))
      .finally(() => makeVariant(name, 'clean').catch(() => {}));
    photos.set(name, entry);
    if (announce) { console.log(`[+] ${name}  (${(st.size / 1e6).toFixed(1)} MB)  total ${photos.size}`); broadcast('photo', toJSON(entry)); }
  })().finally(() => pending.delete(key));
  pending.set(key, p);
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
  // process sequentially so a big backlog doesn't spike RAM
  for (const n of names) await addPhoto(n, { announce });
}

const enc = encodeURIComponent;
const toJSON = (p, no) => ({
  name: p.name, time: p.time, size: p.size, webSize: p.webSize, no,
  expires: PUBLIC_TTL_MS ? p.time + PUBLIC_TTL_MS : undefined,
  thumb: `/media/thumb/${enc(p.name)}`,
  web: `/media/web/${enc(p.name)}`,
  clean: `/media/clean/${enc(p.name)}`,
  download: `/media/web/${enc(p.name)}?dl=1`,
  original: `/media/full/${enc(p.name)}?dl=1`,
});
// newest first; "no" is the stable shot number over ALL photos (oldest = 1), so it doesn't shift as photos expire
const listJSON = (pub) => {
  const all = [...photos.values()].sort((a, b) => b.time - a.time);
  return all.map((p, i) => [p, all.length - i]).filter(([p]) => !pub || isLive(p)).map(([p, no]) => toJSON(p, no));
};

// ---------- live events for the dashboard (SSE; local only) ----------
const clients = new Set();
function broadcast(event, data) { const m = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`; for (const r of clients) r.write(m); }
setInterval(() => { for (const r of clients) r.write(': ping\n\n'); }, 20000);

// ---------- tunnel ----------
const tunnel = { url: '', status: TUNNEL ? 'starting' : 'off', registered: false, error: '', fails: 0, proc: null };
function findCloudflared() {
  const cands = [process.env.CLOUDFLARED, 'cloudflared',
    'C:\\Program Files (x86)\\cloudflared\\cloudflared.exe', 'C:\\Program Files\\cloudflared\\cloudflared.exe',
    path.join(os.homedir(), 'AppData', 'Local', 'Microsoft', 'WinGet', 'Links', 'cloudflared.exe')].filter(Boolean);
  for (const c of cands) { try { execFileSync(c, ['--version'], { stdio: 'ignore', timeout: 8000 }); return c; } catch {} }
  return null;
}
async function register() {
  if (!tunnel.url || !SITE_URL || !BOOTH_KEY) return;
  try {
    const r = await fetch(SITE_URL + '/api/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-booth-key': BOOTH_KEY },
      body: JSON.stringify({ url: tunnel.url }), signal: AbortSignal.timeout(15000),
    });
    tunnel.registered = r.ok;
    tunnel.error = r.ok ? '' : `register failed: ${r.status} ${await r.text()}`;
    console.log(r.ok ? `[tunnel] registered with ${SITE_URL}` : `[tunnel] ${tunnel.error}`);
  } catch (e) { tunnel.registered = false; tunnel.error = 'register: ' + e.message; console.warn('[tunnel]', tunnel.error); }
}
// one cleanup handler (Ctrl+C / window close) and a sweep for tunnels orphaned by a crash
process.on('exit', () => { try { tunnel.proc?.kill(); } catch {} });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(0));
function killStaleTunnels() {
  if (process.platform !== 'win32') return;
  try {
    execFileSync('powershell.exe', ['-NoProfile', '-Command',
      `Get-CimInstance Win32_Process -Filter "Name='cloudflared.exe'" | Where-Object { $_.CommandLine -like '*127.0.0.1:${PUBLIC_PORT}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }`],
      { stdio: 'ignore', timeout: 15000 });
  } catch {}
}

function startTunnel() {
  const bin = findCloudflared();
  if (!bin) { tunnel.status = 'missing'; tunnel.error = 'cloudflared not installed (winget install Cloudflare.cloudflared)'; console.warn('[tunnel]', tunnel.error); return; }
  tunnel.status = 'starting'; tunnel.url = ''; tunnel.registered = false;
  const cp = spawn(bin, ['tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${PUBLIC_PORT}`], { windowsHide: true });
  tunnel.proc = cp; tunnel.fails = 0;
  const onData = (buf) => {
    const s = buf.toString();
    const m = s.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
    if (m && m[0] !== tunnel.url) { tunnel.url = m[0]; console.log(`[tunnel] ${tunnel.url}`); }
    if (/Registered tunnel connection/.test(s) && tunnel.url) { if (tunnel.status !== 'up') { tunnel.status = 'up'; register(); } }
  };
  cp.stdout.on('data', onData); cp.stderr.on('data', onData);
  cp.on('exit', (code) => {
    if (tunnel.proc !== cp) return;
    tunnel.status = 'down'; tunnel.registered = false; tunnel.proc = null;
    console.warn(`[tunnel] cloudflared exited (${code}); restarting in 5s`);
    setTimeout(startTunnel, 5000);
  });
}
// Watchdog: every minute check the public URL end-to-end. Quick tunnels can silently die (sleep,
// Wi-Fi change); after 2 failed checks restart cloudflared → new URL → re-register with Vercel.
setInterval(async () => {
  if (!TUNNEL || tunnel.status !== 'up' || !tunnel.url) return;
  try {
    const r = await fetch(tunnel.url + '/api/ping', { signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    tunnel.fails = 0; tunnel.error = '';
    if (!tunnel.registered) register();
  } catch (e) {
    tunnel.fails++; tunnel.error = `tunnel unreachable (${tunnel.fails}): ${e.message}`;
    console.warn('[tunnel]', tunnel.error);
    if (tunnel.fails >= 2 && tunnel.proc) {
      console.warn('[tunnel] restarting cloudflared for a fresh URL');
      tunnel.status = 'starting'; tunnel.registered = false;
      try { tunnel.proc.kill(); } catch {}          // exit handler restarts it
    }
  }
}, 60 * 1000);
setInterval(() => { if (tunnel.status === 'up') register(); }, 10 * 60 * 1000);   // refresh registry

// ---------- http helpers ----------
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
};
function send(res, code, body, type = 'application/json') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
function sendFile(req, res, file, extra = {}) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, { error: 'not found' });
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length': st.size, ...extra });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}
function readBody(req, limit = 80e6) {
  return new Promise((resolve, reject) => {
    const chunks = []; let n = 0;
    req.on('data', (c) => { n += c.length; if (n > limit) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks))); req.on('error', reject);
  });
}
let seq = 0;
function newName() {
  const d = new Date(), z = (x, l = 2) => String(x).padStart(l, '0');
  seq = (seq + 1) % 1000;
  return `PS26_${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}_${z(seq, 3)}.jpg`;
}
// ZIP of selected photos (store-only: JPEGs don't compress), streamed as it's built
const dlName = (name, kind) => `PhotoSummit26_${name.replace(/^PS26_/, '').replace(/\.[^.]+$/, '')}${kind === 'full' ? path.extname(name) : '.jpg'}`;
async function readForm(req) {
  const chunks = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > 2e6) throw new Error('too large'); chunks.push(c); }
  return new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
}
async function sendZip(req, res, pub) {
  const form = await readForm(req);
  const kind = form.get('quality') === 'original' ? 'full' : 'web';
  const raw = form.get('names') || '';
  const names = raw === '*' ? [...photos.keys()] : [...new Set(raw.split(/\r?\n/).map((x) => x.trim()).filter(Boolean))];
  const list = names.filter((n) => safeName(encodeURIComponent(n)) && photos.has(n) && (!pub || isLive(photos.get(n))))
    .sort((a, b) => photos.get(a).time - photos.get(b).time);
  if (!list.length) return send(res, 400, { error: 'nothing selected' });
  const d = new Date(), z = (x) => String(x).padStart(2, '0');
  const stamp = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}`;
  res.writeHead(200, {
    'Content-Type': 'application/zip',
    'Content-Disposition': `attachment; filename="PhotoSummit26_${list.length}photos_${stamp}.zip"`,
    'Cache-Control': 'no-store',
  });
  const zip = new ZipArchive({ store: true, forceZip64: false });
  zip.on('warning', (e) => console.warn('[zip]', e.message));
  zip.on('error', (e) => { console.error('[zip]', e.message); res.destroy(e); });
  req.on('close', () => { if (!res.writableEnded) zip.abort(); });
  zip.pipe(res);
  for (const n of list) {
    const file = kind === 'full' ? path.join(PHOTO_DIR, n) : await makeVariant(n, 'web');
    zip.file(file, { name: dlName(n, kind), date: new Date(photos.get(n).time) });
  }
  await zip.finalize();
  console.log(`[zip] ${list.length} ${kind} photo(s) → ${(zip.pointer() / 1e6).toFixed(1)} MB`);
}

function serveStatic(req, res, p) {
  for (const base of [PUBLIC_DIR, SHARED_DIR]) {
    const file = path.normalize(path.join(base, p));
    if (file.startsWith(base + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile())
      return sendFile(req, res, file, { 'Cache-Control': 'public, max-age=3600' });
  }
  send(res, 404, { error: 'not found' });
}

// routes available on BOTH servers (read-only)
async function publicRoutes(req, res, url, pub = false) {
  const p = url.pathname;
  if (p === '/api/ping') return send(res, 200, { ok: true }), true;
  if (p === '/gallery' || p === '/gallery/') return sendFile(req, res, path.join(PUBLIC_DIR, 'gallery.html'), { 'Cache-Control': 'no-store' }), true;
  if (p === '/api/photos') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' });
    return res.end(JSON.stringify(listJSON(pub))), true;
  }
  const media = p.match(/^\/media\/(thumb|web|clean|full)\/([^/]+)$/);
  if (media) {
    const [, kind, raw] = media; const name = safeName(raw);
    if (!name || !photos.has(name)) return send(res, 404, { error: 'not found' }), true;
    if (pub && !isLive(photos.get(name))) return send(res, 410, { error: 'expired' }), true;
    const file = kind === 'full' ? path.join(PHOTO_DIR, name) : await makeVariant(name, kind);
    // public: short cache so the tunnel/CDN doesn't keep serving a photo after it expires
    const headers = { 'Cache-Control': pub ? 'private, max-age=300' : 'public, max-age=31536000, immutable' };
    if (url.searchParams.has('dl')) {
      headers['Content-Disposition'] = `attachment; filename="${dlName(name, kind)}"`;
    }
    return sendFile(req, res, file, headers), true;
  }
  if (/^\/(theme\.css|studio\.(?:js|css)|assets\/[\w.@-]+)$/.test(p)) return serveStatic(req, res, p), true;
  return false;
}

// ---------- PUBLIC server (exposed through the tunnel) ----------
const publicServer = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname === '/api/zip' && req.method === 'POST') return await sendZip(req, res, true);
    if (!['GET', 'HEAD'].includes(req.method)) return send(res, 405, { error: 'read-only' });
    if (url.pathname === '/') { res.writeHead(302, { Location: '/gallery' }); return res.end(); }
    if (!(await publicRoutes(req, res, url, true))) send(res, 404, { error: 'not found' });
  } catch (e) { console.error('[pub]', url.pathname, e.message); if (!res.headersSent) send(res, 500, { error: 'server error' }); }
});

// ---------- ADMIN server (localhost only) ----------
const adminServer = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  try {
    if (p === '/') return sendFile(req, res, path.join(PUBLIC_DIR, 'dashboard.html'), { 'Cache-Control': 'no-store' });
    if (await publicRoutes(req, res, url)) return;
    if (p === '/api/zip' && req.method === 'POST') return await sendZip(req, res);

    if (p === '/api/info') {
      const link = SITE_URL || tunnel.url || `http://${lanAddress()}:${PUBLIC_PORT}/gallery`;
      const qr = await QRCode.toString(link, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#0b0b0b', light: '#ffffff' } });
      return send(res, 200, { galleryUrl: link, qr, count: photos.size, photoDir: PHOTO_DIR, tunnel, lan: `http://${lanAddress()}:${PUBLIC_PORT}/gallery` });
    }
    if (p === '/api/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
      res.write(`retry: 2000\nevent: hello\ndata: ${JSON.stringify({ count: photos.size })}\n\n`);
      clients.add(res); req.on('close', () => clients.delete(res));
      return;
    }
    if (p === '/api/upload' && req.method === 'POST') {
      const buf = await readBody(req);
      if (buf.length < 1000 || buf[0] !== 0xff || buf[1] !== 0xd8) return send(res, 400, { error: 'expected JPEG' });
      let name = newName();
      if (req.headers['x-frame'] === '0') name = name.replace(/\.jpg$/, '_nf.jpg');
      await fsp.writeFile(path.join(PHOTO_DIR, name), buf);
      await addPhoto(name);
      const entry = photos.get(name);
      return send(res, 201, entry ? toJSON(entry) : { name });
    }
    const del = p.match(/^\/api\/photos\/([^/]+)$/);
    if (del && req.method === 'DELETE') {
      const name = safeName(del[1]);
      if (!name || !photos.has(name)) return send(res, 404, { error: 'not found' });
      await fsp.rename(path.join(PHOTO_DIR, name), path.join(TRASH_DIR, `${Date.now()}_${name}`));
      removePhoto(name);
      return send(res, 200, { ok: true, movedTo: '.trash' });
    }
    if (p === '/api/theme') {
      if (req.method === 'POST') {
        const chunks = []; for await (const c of req) chunks.push(c);
        const t = (JSON.parse(Buffer.concat(chunks).toString() || '{}').theme || '').toLowerCase();
        if (!THEMES.includes(t)) return send(res, 400, { error: 'unknown theme' });
        themes.current = t; saveThemes(); console.log('[theme]', t); broadcast('theme', { theme: t });
      }
      return send(res, 200, { theme: themes.current, themes: THEMES });
    }
    if (p === '/api/open-folder' && req.method === 'POST') {
      spawn('explorer.exe', [PHOTO_DIR], { detached: true, stdio: 'ignore' }).unref();
      return send(res, 200, { ok: true });
    }
    serveStatic(req, res, p);
  } catch (e) { console.error('[admin]', p, e.message); if (!res.headersSent) send(res, 500, { error: e.message }); }
});

// ---------- watch folder ----------
const announced = new Set();
fs.watch(PHOTO_DIR, (evt, file) => {
  if (!file || !isImage(file)) return;
  if (fs.existsSync(path.join(PHOTO_DIR, file))) {
    if (!photos.has(file) && !announced.has(file)) { announced.add(file); broadcast('incoming', { name: file }); }
    addPhoto(file);
  } else removePhoto(file);
});
setInterval(() => scan(true).catch(() => {}), 5000);   // safety net for missed fs events

// ---------- RAW-only cameras ----------
// If the camera saves only RAW (.ARW/.CR3/.NEF…), pull the JPEG preview embedded in the file and save it as
// <name>_raw.jpg so the booth still works. In RAW+JPEG mode the camera JPEG wins and the preview copy is dropped.
const RAW_EXT = new Set(['.arw', '.cr2', '.cr3', '.nef', '.raf', '.dng', '.orf', '.rw2']);
const rawDone = new Set(), rawBusy = new Set();
let rawWarned = false;
async function convertRaw(file) {
  if (rawDone.has(file)) return;
  const src = path.join(PHOTO_DIR, file), base = file.slice(0, -path.extname(file).length);
  if (rawBusy.has(file)) return; rawBusy.add(file);
  try {   // wait only until the file stops growing (polls every 150 ms)
    let prev = -1;
    for (let k = 0; k < 80; k++) {
      const st = await fsp.stat(src).catch(() => null); if (!st) return;
      if (st.size > 0 && st.size === prev) break; prev = st.size;
      await new Promise((r) => setTimeout(r, 150));
    }
  } finally { rawBusy.delete(file); }
  const names = await fsp.readdir(PHOTO_DIR);
  if (names.some((n) => n !== file && isImage(n) && n.slice(0, -path.extname(n).length).toLowerCase().replace(/_raw$/, '') === base.toLowerCase())) { rawDone.add(file); return; }
  rawDone.add(file);
  try {
    const buf = await fsp.readFile(src), soi = Buffer.from([0xff, 0xd8, 0xff]);
    let best = null;
    // previews sit near the start of the file; stop at the first big one instead of scanning 50 MB
    const lim = Math.min(buf.length, 16 << 20);
    for (let i = buf.indexOf(soi); i >= 0 && i < lim; i = buf.indexOf(soi, i + 3)) {
      const m = await sharp(buf.subarray(i)).metadata().catch(() => null);
      if (m && m.format === 'jpeg' && (!best || m.width * m.height > best.px)) best = { i, px: m.width * m.height, w: m.width, h: m.height };
      if (best && best.w >= 1500) break;
    }
    if (!best || best.w < 800) { console.warn(`[raw] ${file}: no usable preview inside. Set the camera to JPEG or RAW+JPEG.`); return; }
    await sharp(buf.subarray(best.i)).rotate().jpeg({ quality: 95 }).toFile(path.join(PHOTO_DIR, `${base}_raw.jpg`));
    if (!rawWarned) { rawWarned = true; console.warn(`[raw] Camera is saving RAW only, so the booth uses the ${best.w}x${best.h} preview. For full quality set the camera to JPEG (or RAW+JPEG).`); }
  } catch (e) { console.warn('[raw]', file, e.message); }
}
const isRaw = (n) => !n.startsWith('.') && RAW_EXT.has(path.extname(n).toLowerCase());
fs.watch(PHOTO_DIR, (evt, file) => {
  if (!file) return;
  if (isRaw(file)) {
    // flash the dashboard the instant the camera starts writing, not after the 50 MB RAW lands
    const jn = `${file.slice(0, -path.extname(file).length)}_raw.jpg`;
    if (!photos.has(jn) && !announced.has(jn) && !rawDone.has(file)) { announced.add(jn); broadcast('incoming', { name: jn }); }
    return void convertRaw(file).catch(() => {});
  }
  if (isImage(file) && !/_raw\.jpg$/i.test(file)) {
    const dup = path.join(PHOTO_DIR, `${file.slice(0, -path.extname(file).length)}_raw.jpg`);
    setTimeout(() => fsp.unlink(dup).catch(() => {}), 1500);
  }
});
setInterval(() => fsp.readdir(PHOTO_DIR).then((ns) => ns.filter(isRaw).forEach((n) => convertRaw(n).catch(() => {}))).catch(() => {}), 5000);

(async () => {
  console.log(`Loading photos from ${PHOTO_DIR} …`);
  await scan(false);
  adminServer.listen(ADMIN_PORT, '127.0.0.1');
  publicServer.listen(PUBLIC_PORT, '0.0.0.0');
  const line = '─'.repeat(60);
  console.log(`\n${line}\n  PHOTOSUMMIT'26 · PHOTO BOOTH`);
  console.log(`${line}\n  Dashboard (this laptop):  http://localhost:${ADMIN_PORT}`);
  console.log(`  QR link:                  ${SITE_URL || '(SITE_URL not set)'}`);
  console.log(`  Same-Wi-Fi gallery:       http://${lanAddress()}:${PUBLIC_PORT}/gallery`);
  console.log(`  Photos folder:            ${PHOTO_DIR}`);
  console.log(`  Photos loaded:            ${photos.size}`);
  if (!BOOTH_KEY || !SITE_URL) console.warn('  [!] BOOTH_KEY / SITE_URL missing in .env — QR link will not update');
  console.log(`${line}\n`);
  if (TUNNEL) { killStaleTunnels(); startTunnel(); }
})();
