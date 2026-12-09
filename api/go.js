// GET / (rewritten here) — the stable QR link. Sends phones to the booth laptop's live gallery,
// or shows a "booth offline" poster when the laptop isn't reachable.
import { readRegistry } from './_lib.js';

async function alive(url) {
  try {
    const r = await fetch(url + '/api/ping', { signal: AbortSignal.timeout(3500), headers: { 'user-agent': 'photobooth-go' } });
    return r.ok;
  } catch { return false; }
}

const offline = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0a0a0a"><meta http-equiv="refresh" content="20">
<title>PhotoSummit Gallery</title>
<link rel="icon" href="/assets/monogram.png"><link rel="stylesheet" href="/theme.css">
<style>
  body { min-height: 100vh; display: grid; place-items: center; }
  .frame { position: fixed; inset: 10px; pointer-events: none; --cl: 26px; --cw: 2px; }
  main { padding: 30px 24px; max-width: 640px; display: grid; gap: 16px; }
  .headline { font-size: clamp(44px, 13vw, 110px); white-space: nowrap; }
  .title { font-size: clamp(24px, 6vw, 40px); margin-top: -6px; }
  .value { font-size: 20px; line-height: 1.5; margin: 0; }
  .value em { color: var(--ink-2); }
  .brand { display: flex; gap: 12px; align-items: center; }
  .brand img { width: 30px; }
</style></head>
<body>
<div class="poster-bg"></div>
<div class="frame corners"><i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i></div>
<main>
  <div class="brand"><img src="/assets/monogram.png" alt=""><div class="kicker">The Photography Club · VIT</div></div>
  <div><h1 class="headline">Photosummit’26</h1><p class="title">Your Photos</p></div>
  <hr class="rule">
  <div class="label">Booth offline</div>
  <p class="value">The photo booth is taking a breather. <em>This page retries on its own. Check back in a moment.</em></p>
</main>
</body></html>`;

export default async function handler(req, res) {
  const reg = await readRegistry();
  if (reg?.url && (await alive(reg.url))) {
    res.writeHead(302, { Location: reg.url + '/gallery', 'Cache-Control': 'public, s-maxage=10' });
    return res.end();
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, s-maxage=5' });
  res.end(offline);
}
