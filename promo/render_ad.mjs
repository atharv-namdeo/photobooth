// Renders story-ad.html → PhotoSummit26_Booth_Ad.mp4 (1080x1920, 30 fps, with shutter/beep sound).
//   node render_ad.mjs            (needs Chrome + ffmpeg; set FFMPEG=path if ffmpeg isn't on PATH)
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FFMPEG = process.env.FFMPEG || (spawnSync('ffmpeg', ['-version']).status === 0 ? 'ffmpeg'
  : path.join(os.homedir(), 'AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.1-full_build/bin/ffmpeg.exe'));
const FPS = 30, PORT = 9339;
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'ps26ad-'));
const frames = path.join(work, 'f'); fs.mkdirSync(frames);
const only = process.argv[2] ? process.argv[2].split(',').map(Number) : null;   // e.g. "1.5,4,9" → stills only

const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(work, 'prof')}`,
  '--hide-scrollbars', '--window-size=1080,1920', '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let list; for (let i = 0; i < 50 && !list; i++) { await sleep(200); list = await fetch(`http://127.0.0.1:${PORT}/json/list`).then((r) => r.json()).catch(() => null); }
const ws = new WebSocket(list.find((x) => x.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pend = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, (m) => m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result)); ws.send(JSON.stringify({ id: i, method, params })); });
const evalP = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(expr.slice(0, 40) + ' → ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r; };

await cdp('Page.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
await cdp('Page.navigate', { url: pathToFileURL(path.join(here, 'story-ad.html')).href + '?capture' });
for (let i = 0; i < 100; i++) { await sleep(150); const r = await evalP('!!window.ready').catch(() => null); if (r?.result?.value) break; }
await evalP('window.ready'); await sleep(400);
const DUR = (await evalP('window.DURATION')).result.value;

const times = only || Array.from({ length: Math.round(DUR * FPS) }, (_, i) => i / FPS);
for (let i = 0; i < times.length; i++) {
  await evalP(`render(${times[i]}); new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`);
  const { data } = await cdp('Page.captureScreenshot', { format: only ? 'png' : 'jpeg', quality: only ? undefined : 95 });
  const out = only ? path.join(here, `ad_still_${times[i]}.png`) : path.join(frames, `${String(i).padStart(4, '0')}.jpg`);
  fs.writeFileSync(out, Buffer.from(data, 'base64'));
  if (!only && i % 60 === 0) process.stdout.write(`frame ${i}/${times.length}\n`);
}
ws.close(); chrome.kill();
if (only) { console.log('stills written'); process.exit(0); }

// ---- sound: countdown beeps, shutter, taps (16-bit mono WAV) ----
const SR = 44100, buf = new Float32Array(Math.ceil(DUR * SR));
const add = (at, len, fn) => { const s = Math.floor(at * SR); for (let i = 0; i < len * SR && s + i < buf.length; i++) buf[s + i] += fn(i / SR); };
[[1.2, 880], [1.8, 880], [2.4, 1320]].forEach(([at, f]) => add(at, .12, (x) => .35 * Math.sin(2 * Math.PI * f * x) * Math.min(1, x * 200) * Math.exp(-x * 18)));
const noise = (x, d) => (Math.random() * 2 - 1) * Math.exp(-x * d);
add(2.99, .09, (x) => .9 * noise(x, 55) + .4 * Math.sin(2 * Math.PI * 180 * x) * Math.exp(-x * 60));   // mirror up
add(3.07, .12, (x) => .7 * noise(x, 45) + .3 * Math.sin(2 * Math.PI * 120 * x) * Math.exp(-x * 40));   // shutter down
[9.35, 10.05].forEach((at) => add(at, .05, (x) => .35 * noise(x, 120)));
add(10.15, .3, (x) => .25 * Math.sin(2 * Math.PI * (660 + 600 * Math.min(x, .08) / .08) * x) * Math.exp(-x * 10));  // saved chime
const pcm = Buffer.alloc(44 + buf.length * 2);
pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + buf.length * 2, 4); pcm.write('WAVEfmt ', 8); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(1, 22);
pcm.writeUInt32LE(SR, 24); pcm.writeUInt32LE(SR * 2, 28); pcm.writeUInt16LE(2, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(buf.length * 2, 40);
buf.forEach((v, i) => pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2));
fs.writeFileSync(path.join(work, 'a.wav'), pcm);

const out = path.join(here, 'PhotoSummit26_Booth_Ad.mp4');
const r = spawnSync(FFMPEG, ['-y', '-framerate', String(FPS), '-i', path.join(frames, '%04d.jpg'), '-i', path.join(work, 'a.wav'),
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart',
  '-c:a', 'aac', '-b:a', '160k', '-shortest', out], { stdio: ['ignore', 'ignore', 'pipe'] });
if (r.status) { console.error(r.stderr.toString().slice(-1500)); process.exit(1); }
fs.rmSync(work, { recursive: true, force: true });
console.log('wrote', out);
