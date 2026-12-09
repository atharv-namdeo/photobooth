// POST /api/register {url}  header x-booth-key — the booth laptop announces its current tunnel URL.
import { send, checkKey, readJSON, writeRegistry } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  if (!checkKey(req)) return send(res, 401, { error: 'bad booth key' });
  try {
    const { url } = await readJSON(req);
    let u;
    try { u = new URL(url); } catch { return send(res, 400, { error: 'bad url' }); }
    if (u.protocol !== 'https:') return send(res, 400, { error: 'https only' });
    await writeRegistry({ url: u.origin, at: Date.now() });
    send(res, 200, { ok: true, url: u.origin });
  } catch (e) {
    console.error(e);
    send(res, 500, { error: e.message });
  }
}
