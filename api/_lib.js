// Shared helpers for the Vercel functions (files starting with _ are not routes).
import { timingSafeEqual } from 'node:crypto';

export const SUPA_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SUPA_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '';
export const BUCKET = process.env.SUPABASE_BUCKET || 'photobooth';
export const configured = () => Boolean(SUPA_URL && SUPA_KEY && process.env.BOOTH_KEY);

// PS26_YYYYMMDD_HHMMSS_<suffix>
export const ID_RE = /^PS26_(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})(\d{2})_[A-Za-z0-9_-]{1,60}$/;

export function sb(path, init = {}) {
  const headers = { apikey: SUPA_KEY, ...(init.headers || {}) };
  if (SUPA_KEY.startsWith('eyJ')) headers.Authorization = `Bearer ${SUPA_KEY}`; // legacy JWT keys
  return fetch(`${SUPA_URL}/storage/v1${path}`, { ...init, headers });
}
export const publicUrl = (p) => `${SUPA_URL}/storage/v1/object/public/${BUCKET}/${p}`;

export function send(res, code, body, headers = {}) {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

export function checkKey(req) {
  const want = Buffer.from(String(process.env.BOOTH_KEY || ''));
  const got = Buffer.from(String(req.headers['x-booth-key'] || ''));
  return want.length > 0 && want.length === got.length && timingSafeEqual(want, got);
}

export function query(req) {
  return Object.fromEntries(new URL(req.url, 'http://x').searchParams);
}

// note: never touch req.body here — on Vercel that getter consumes the stream
export function readRaw(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []; let n = 0;
    req.on('data', (c) => { n += c.length; if (n > limit) { reject(Object.assign(new Error('too large'), { code: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

export async function readJSON(req) {
  if ('body' in req && req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  const raw = await readRaw(req, 64 * 1024);
  return raw.length ? JSON.parse(raw.toString('utf8')) : {};
}

export function idTime(id) {
  const m = ID_RE.exec(id);
  if (!m) return 0;
  const [, y, mo, d, h, mi, s] = m.map(Number);
  // ids carry the booth laptop's local time (event is in IST, UTC+5:30)
  const offsetMin = Number(process.env.EVENT_TZ_OFFSET_MIN ?? 330);
  return Date.UTC(y, mo - 1, d, h, mi, s) - offsetMin * 60e3;
}

export function guard(fn) {
  return async (req, res) => {
    if (!configured()) return send(res, 503, { error: 'Server not configured: set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and BOOTH_KEY' });
    try { await fn(req, res); }
    catch (e) { console.error(e); send(res, e.code === 413 ? 413 : 500, { error: e.message }); }
  };
}
