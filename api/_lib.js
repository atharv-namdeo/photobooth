// Shared helpers for the Vercel functions (files starting with _ are not routes).
import { timingSafeEqual } from 'node:crypto';
import { get, put } from '@vercel/blob';

const REG_PATH = 'registry/tunnel.json';

export function send(res, code, body, headers = {}) {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

export function checkKey(req) {
  const want = Buffer.from(String(process.env.BOOTH_KEY || ''));
  const got = Buffer.from(String(req.headers['x-booth-key'] || ''));
  return want.length > 0 && want.length === got.length && timingSafeEqual(want, got);
}

export async function readJSON(req) {
  if ('body' in req && req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  const chunks = [];
  for await (const c of req) { chunks.push(c); if (chunks.reduce((n, x) => n + x.length, 0) > 16384) throw new Error('too large'); }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

// --- tunnel registry (one tiny private blob) ---
let cache = { at: 0, value: null };
export async function readRegistry() {
  if (Date.now() - cache.at < 10_000) return cache.value;
  let value = null;
  try {
    const r = await get(REG_PATH, { access: 'private', useCache: false });
    if (r?.stream) value = JSON.parse(await new Response(r.stream).text());
  } catch (e) { if (e?.name !== 'BlobNotFoundError') console.error('[registry read]', e.message); }
  cache = { at: Date.now(), value };
  return value;
}
export async function writeRegistry(value) {
  await put(REG_PATH, JSON.stringify(value), { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json' });
  cache = { at: Date.now(), value };
}
