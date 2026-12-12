// Builds the permanent archive gallery for Vercel (public/): photos are served from the club's Google Drive.
//   node tools/build_archive.mjs
// Drive folder must be shared "Anyone with the link". Re-run after adding photos to Drive, then `vercel --prod`.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const DRIVE = { original: '1Rx-hcHiUwCs8IF1F32W1YfbZwuNyK8mJ', watermarked: '1V1XE7Yg5J53MRKEjpfcv_NZ5CMKk4x4a' };
const PHOTO_DIR = process.env.PHOTO_DIR || path.join(os.homedir(), 'Pictures', 'PhotoSummit26');

async function listFolder(id) {
  const html = await (await fetch(`https://drive.google.com/embeddedfolderview?id=${id}`)).text();
  const map = new Map();
  for (const m of html.matchAll(/file\/d\/([A-Za-z0-9_-]+)\/view[\s\S]*?flip-entry-title">([^<]+)</g)) map.set(m[2].trim().replace(/&amp;/g, '&'), m[1]);
  return map;
}
const orig = await listFolder(DRIVE.original), wm = await listFolder(DRIVE.watermarked);
console.log(`Drive: ${orig.size} originals, ${wm.size} watermarked`);

let hidden = new Set();
try { hidden = new Set(JSON.parse(fs.readFileSync(path.join(PHOTO_DIR, '.cache', 'hidden.json'), 'utf8'))); } catch {}
// shot numbers match the booth: counted over ALL photos by time, oldest = 1
const all = fs.readdirSync(PHOTO_DIR).filter((n) => /\.(jpe?g|png|webp)$/i.test(n))
  .map((n) => { const st = fs.statSync(path.join(PHOTO_DIR, n)); return { name: n, time: st.mtimeMs, size: st.size }; })
  .sort((a, b) => b.time - a.time);
const lh = (id, w) => `https://lh3.googleusercontent.com/d/${id}=w${w}`;
const dl = (id) => `https://drive.usercontent.google.com/download?id=${id}&export=download`;
const out = []; const missing = [];
all.forEach((p, i) => {
  const no = all.length - i;
  if (hidden.has(p.name)) return;
  const o = orig.get(p.name), w = wm.get(p.name.replace(/\.[^.]+$/, '') + '_PhotoSummit26.jpg');
  if (!o) { missing.push(p.name); return; }
  const f = w || o;
  out.push({ name: p.name, time: p.time, size: p.size, no,
    thumb: lh(o, 520), web: lh(f, 2560), clean: lh(o, 2048), download: dl(f), original: dl(o),
    zipDownload: `https://lh3.googleusercontent.com/d/${f}=d`, zipOriginal: `https://lh3.googleusercontent.com/d/${o}=d` });   // exact bytes, CORS-enabled
});
fs.writeFileSync(path.join(ROOT, 'public', 'photos.json'), JSON.stringify(out));
// gallery + studio, switched to archive mode
const g = fs.readFileSync(path.join(ROOT, 'local', 'public', 'gallery.html'), 'utf8')
  .replace('<head>', '<head>\n<script>window.PB_STATIC = 1;</script>');
fs.writeFileSync(path.join(ROOT, 'public', 'gallery.html'), g);
for (const f of ['studio.js', 'studio.css']) fs.copyFileSync(path.join(ROOT, 'local', 'public', f), path.join(ROOT, 'public', f));
const noWm = out.filter((p) => p.web === lh(orig.get(p.name), 2560)).length;
console.log(`photos.json: ${out.length} photos (hidden ${hidden.size}, not on Drive ${missing.length}, without watermarked copy ${noWm})`);
if (missing.length) console.log('  not on Drive:', missing.slice(0, 10).join(', '));
