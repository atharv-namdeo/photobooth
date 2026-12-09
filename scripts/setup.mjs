// One-time: create the public Supabase Storage bucket.  Usage: node scripts/setup.mjs
import './loadenv.mjs';
const { sb, BUCKET, SUPA_URL } = await import('../api/_lib.js');

if (!SUPA_URL) { console.error('Fill SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env first'); process.exit(1); }
const body = { id: BUCKET, name: BUCKET, public: true, file_size_limit: 5 * 1024 * 1024, allowed_mime_types: ['image/jpeg'] };
let r = await sb('/bucket', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
let t = await r.text();
if (!r.ok && /already exists|Duplicate/i.test(t)) {
  r = await sb(`/bucket/${BUCKET}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  t = await r.text();
}
console.log(r.ok ? `Bucket "${BUCKET}" ready (public).` : `Failed: ${r.status} ${t}`);
process.exit(r.ok ? 0 : 1);
