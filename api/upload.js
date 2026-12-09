// POST /api/upload?id=PS26_...&kind=web|thumb   body: image/jpeg   header: x-booth-key
import { sb, send, guard, checkKey, query, readRaw, ID_RE, BUCKET } from './_lib.js';

export default guard(async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  if (!checkKey(req)) return send(res, 401, { error: 'bad booth key' });
  const { id, kind } = query(req);
  if (!ID_RE.test(id || '') || !['web', 'thumb'].includes(kind)) return send(res, 400, { error: 'bad id/kind' });
  const buf = await readRaw(req, 4.3e6); // Vercel caps request bodies at 4.5 MB
  if (buf.length < 500 || buf[0] !== 0xff || buf[1] !== 0xd8) return send(res, 400, { error: 'expected JPEG' });
  const r = await sb(`/object/${BUCKET}/${kind}/${id}.jpg`, {
    method: 'POST',
    headers: { 'Content-Type': 'image/jpeg', 'x-upsert': 'true', 'cache-control': 'public, max-age=31536000, immutable' },
    body: buf,
  });
  if (!r.ok) return send(res, 502, { error: `storage upload failed: ${r.status} ${await r.text()}` });
  send(res, 201, { ok: true, id, kind, bytes: buf.length });
});
