// GET /api/photos — public list of gallery photos, newest first.
import { sb, send, guard, publicUrl, ID_RE, idTime, BUCKET } from './_lib.js';

export default guard(async (req, res) => {
  const items = [];
  for (let offset = 0; ; offset += 1000) {
    const r = await sb(`/object/list/${BUCKET}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefix: 'web', limit: 1000, offset, sortBy: { column: 'name', order: 'desc' } }),
    });
    if (!r.ok) throw new Error(`storage list failed: ${r.status} ${await r.text()}`);
    const page = await r.json();
    items.push(...page);
    if (page.length < 1000) break;
  }
  const photos = items
    .map((o) => o.name.replace(/\.jpg$/, ''))
    .filter((id) => ID_RE.test(id))
    .map((id) => ({
      id,
      time: idTime(id),
      thumb: publicUrl(`thumb/${id}.jpg`),
      web: publicUrl(`web/${id}.jpg`),
      download: publicUrl(`web/${id}.jpg`) + `?download=PhotoSummit26_${id.slice(5)}.jpg`,
    }))
    .sort((a, b) => (a.id < b.id ? 1 : -1));
  send(res, 200, photos, { 'Cache-Control': 'public, s-maxage=4, stale-while-revalidate=20' });
});
