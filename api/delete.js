// POST /api/delete {id}  header: x-booth-key — removes a photo from the public gallery (local copy stays on the laptop).
import { sb, send, guard, checkKey, readJSON, ID_RE, BUCKET } from './_lib.js';

export default guard(async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  if (!checkKey(req)) return send(res, 401, { error: 'bad booth key' });
  const { id } = await readJSON(req);
  if (!ID_RE.test(id || '')) return send(res, 400, { error: 'bad id' });
  const r = await sb(`/object/${BUCKET}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prefixes: [`web/${id}.jpg`, `thumb/${id}.jpg`] }),
  });
  if (!r.ok) return send(res, 502, { error: `storage delete failed: ${r.status} ${await r.text()}` });
  send(res, 200, { ok: true });
});
