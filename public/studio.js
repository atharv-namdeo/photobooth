// PhotoSummit Studio — turns gallery photos into polaroids, strips, stories, posts, grids.
// Runs entirely in the visitor's browser (canvas). Usage: Studio.open(photos, startIndex)
(() => {
  'use strict';
  const RED = '#d3212c', INK = '#f4f1ec', INK2 = '#c9c4bd';
  const FRAMES = { white: '#f7f5f0', cream: '#eee2c9', black: '#151414', red: '#b51b25' };
  const darkFrame = (k) => k === 'black' || k === 'red';
  const LAYOUTS = [
    { id: 'polaroid', name: 'Polaroid', max: 1, icon: '<rect x="8" y="5" width="24" height="30" fill="none" stroke="currentColor" stroke-width="2"/><rect x="11" y="8" width="18" height="17" fill="currentColor" opacity=".5"/>' },
    { id: 'strip', name: 'Strip', max: 4, icon: '<rect x="13" y="3" width="14" height="34" fill="none" stroke="currentColor" stroke-width="2"/><rect x="15" y="6" width="10" height="7" fill="currentColor" opacity=".5"/><rect x="15" y="15" width="10" height="7" fill="currentColor" opacity=".5"/><rect x="15" y="24" width="10" height="7" fill="currentColor" opacity=".5"/>' },
    { id: 'story', name: 'Story', max: 3, icon: '<rect x="11" y="3" width="18" height="34" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="14" y="12" width="12" height="13" fill="currentColor" opacity=".5" transform="rotate(-8 20 18)"/>' },
    { id: 'post', name: 'Post 4:5', max: 3, icon: '<rect x="8" y="5" width="24" height="30" fill="currentColor" opacity=".5"/><path d="M8 11V5h6M32 11V5h-6M8 29v6h6M32 29v6h-6" fill="none" stroke="#d3212c" stroke-width="2.5"/>' },
    { id: 'grid', name: 'Grid', max: 4, icon: '<rect x="6" y="6" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2"/><rect x="9" y="9" width="10" height="10" fill="currentColor" opacity=".5"/><rect x="21" y="9" width="10" height="10" fill="currentColor" opacity=".5"/><rect x="9" y="21" width="10" height="10" fill="currentColor" opacity=".5"/><rect x="21" y="21" width="10" height="10" fill="currentColor" opacity=".5"/>' },
    { id: 'memories', name: 'Memories', max: 3, icon: '<rect x="6" y="3" width="28" height="34" fill="currentColor" opacity=".25"/><rect x="9" y="7" width="13" height="15" fill="none" stroke="currentColor" stroke-width="2"/><rect x="18" y="18" width="13" height="15" fill="none" stroke="currentColor" stroke-width="2"/><rect x="12" y="5" width="7" height="3" fill="currentColor"/>' },
    { id: 'split', name: 'Split', max: 4, icon: '<rect x="8" y="3" width="24" height="34" fill="currentColor" opacity=".2"/><rect x="10" y="5" width="8" height="9" fill="currentColor" opacity=".6"/><rect x="10" y="16" width="8" height="9" fill="currentColor" opacity=".6"/><rect x="10" y="27" width="8" height="8" fill="currentColor" opacity=".6"/><rect x="20" y="12" width="10" height="23" fill="currentColor" opacity=".8"/>' },
    { id: 'film', name: 'Film', max: 3, icon: '<rect x="12" y="2" width="16" height="36" fill="currentColor" opacity=".8" transform="rotate(-4 20 20)"/><g fill="#0a0a0a" transform="rotate(-4 20 20)"><rect x="15" y="6" width="10" height="7"/><rect x="15" y="16" width="10" height="7"/><rect x="15" y="26" width="10" height="7"/></g>' },
    { id: 'magazine', name: 'Magazine', max: 1, icon: '<rect x="8" y="4" width="24" height="32" fill="currentColor" opacity=".45"/><rect x="11" y="7" width="18" height="5" fill="currentColor"/><path d="M11 26h9M11 29h6" stroke="#d3212c" stroke-width="2"/><rect x="24" y="28" width="6" height="5" fill="currentColor"/>' },
    { id: 'scrapbook', name: 'Scrapbook', max: 3, icon: '<rect x="6" y="3" width="28" height="34" fill="currentColor" opacity=".2"/><path d="M9 8l13-2 1 13-13 2z" fill="currentColor" opacity=".7"/><path d="M17 21l13-1 0 12-13 1z" fill="currentColor" opacity=".7"/><path d="M28 9c-2-3-6 0-3 3l3 2 3-2c3-3-1-6-3-3z" fill="#d3212c"/>' },
    { id: 'duo', name: 'Duo strip', max: 4, icon: '<rect x="7" y="3" width="11" height="34" fill="none" stroke="currentColor" stroke-width="2"/><rect x="22" y="3" width="11" height="34" fill="none" stroke="currentColor" stroke-width="2"/><g fill="currentColor" opacity=".5"><rect x="9" y="6" width="7" height="6"/><rect x="9" y="14" width="7" height="6"/><rect x="9" y="22" width="7" height="6"/><rect x="24" y="6" width="7" height="6"/><rect x="24" y="14" width="7" height="6"/><rect x="24" y="22" width="7" height="6"/></g>' },
    { id: 'dump', name: 'Photo dump', max: 9, icon: '<g fill="currentColor" opacity=".6"><rect x="5" y="7" width="9" height="8"/><rect x="16" y="7" width="9" height="8"/><rect x="27" y="7" width="8" height="8"/><rect x="5" y="17" width="9" height="8"/><rect x="16" y="17" width="9" height="8"/><rect x="27" y="17" width="8" height="8"/><rect x="5" y="27" width="9" height="8"/><rect x="16" y="27" width="9" height="8"/><rect x="27" y="27" width="8" height="8"/></g>' },
    { id: 'digicam', name: 'Digicam', max: 1, icon: '<rect x="4" y="9" width="32" height="24" rx="2" fill="currentColor" opacity=".5"/><circle cx="12" cy="15" r="6" fill="#fff" opacity=".5"/><text x="34" y="30" font-size="7" text-anchor="end" fill="#ff9a3c" font-family="monospace">26</text>' },
    { id: 'contact', name: 'Contact sheet', max: 12, icon: '<rect x="5" y="5" width="30" height="30" fill="currentColor" opacity=".15"/><g fill="currentColor" opacity=".7"><rect x="7" y="8" width="26" height="6"/><rect x="7" y="17" width="26" height="6"/><rect x="7" y="26" width="26" height="6"/></g><ellipse cx="11" cy="11" rx="5" ry="4.5" fill="none" stroke="#d3212c" stroke-width="1.6"/>' },
    { id: 'postcard', name: 'Postcard', max: 1, icon: '<rect x="3" y="9" width="34" height="23" fill="currentColor" opacity=".3"/><text x="20" y="25" font-size="10" text-anchor="middle" font-weight="900" fill="currentColor" font-family="Impact, sans-serif">HELLO</text><rect x="29" y="11" width="6" height="7" fill="#d3212c"/>' },
    { id: 'ticket', name: 'Ticket', max: 1, icon: '<path d="M3 12h34v4a3 3 0 0 0 0 6v4H3v-4a3 3 0 0 0 0-6z" fill="currentColor" opacity=".55"/><path d="M28 12v14" stroke="#0a0a0a" stroke-dasharray="2 2"/><rect x="6" y="15" width="10" height="8" fill="#d3212c"/>' },
    { id: 'news', name: 'Newspaper', max: 1, icon: '<rect x="6" y="4" width="28" height="32" fill="currentColor" opacity=".3"/><rect x="9" y="7" width="22" height="4" fill="currentColor"/><rect x="9" y="14" width="22" height="10" fill="currentColor" opacity=".7"/><path d="M9 27h10M9 30h10M22 27h9M22 30h9" stroke="currentColor"/>' },
    { id: 'receipt', name: 'Receipt', max: 2, icon: '<path d="M11 3h18v32l-3-2-3 2-3-2-3 2-3-2-3 2z" fill="currentColor" opacity=".55"/><rect x="14" y="8" width="12" height="9" fill="currentColor"/><path d="M14 21h12M14 24h9M14 27h12" stroke="#0a0a0a"/>' },
    { id: 'nowplaying', name: 'Now playing', max: 1, icon: '<rect x="8" y="3" width="24" height="34" rx="4" fill="currentColor" opacity=".3"/><rect x="11" y="6" width="18" height="18" rx="2" fill="currentColor" opacity=".8"/><rect x="11" y="27" width="18" height="2" fill="currentColor"/><circle cx="20" cy="33" r="2.5" fill="#d3212c"/>' },
    { id: 'boarding', name: 'Boarding pass', max: 1, icon: '<path d="M3 11h34v18H3z" fill="currentColor" opacity=".5"/><rect x="3" y="11" width="34" height="4" fill="#d3212c"/><path d="M28 15v14" stroke="#0a0a0a" stroke-dasharray="2 2"/><path d="M12 22h8m-3-3 3 3-3 3" stroke="currentColor" fill="none" stroke-width="2"/>' },
    { id: 'calendar', name: 'Calendar', max: 1, icon: '<rect x="7" y="4" width="26" height="32" fill="currentColor" opacity=".3"/><rect x="7" y="4" width="26" height="13" fill="currentColor" opacity=".7"/><g fill="currentColor"><rect x="10" y="21" width="3" height="3"/><rect x="16" y="21" width="3" height="3"/><rect x="22" y="21" width="3" height="3"/><rect x="10" y="27" width="3" height="3"/><rect x="22" y="27" width="3" height="3"/></g><circle cx="17.5" cy="28.5" r="3.5" fill="none" stroke="#d3212c" stroke-width="1.6"/>' },
    { id: 'pinboard', name: 'Pinboard', max: 4, icon: '<rect x="4" y="4" width="32" height="32" fill="#b98a5a"/><rect x="8" y="9" width="11" height="12" fill="#fff"/><rect x="21" y="14" width="11" height="12" fill="#fff"/><rect x="10" y="25" width="10" height="8" fill="#ffe27a"/><circle cx="13.5" cy="9" r="1.8" fill="#d3212c"/><circle cx="26.5" cy="14" r="1.8" fill="#d3212c"/>' },
    { id: 'classic', name: 'Classic', max: 1, icon: '<rect x="5" y="9" width="30" height="22" fill="currentColor" opacity=".5"/><path d="M5 14V9h5M35 14V9h-5M5 26v5h5M35 26v5h-5" fill="none" stroke="#d3212c" stroke-width="2.5"/>' },
  ];
  const FILTERS = [['none', 'Original'], ['vivid', 'Vivid'], ['warm', 'Golden'], ['cool', 'Cool'], ['film', 'Film'], ['vintage', 'Vintage'], ['fade', 'Fade'], ['mono', 'Mono'], ['noir', 'Noir'], ['crimson', 'Crimson']];

  // ---------- filters (per-pixel, so they look the same on every browser) ----------
  const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const satur = (r, g, b, s) => { const l = lum(r, g, b); return [l + (r - l) * s, l + (g - l) * s, l + (b - l) * s]; };
  const con = (v, c) => (v - 128) * c + 128;
  const FX = {
    vivid: (r, g, b) => { const [x, y, z] = satur(r, g, b, 1.35); return [con(x, 1.08), con(y, 1.08), con(z, 1.08)]; },
    warm: (r, g, b) => { const [x, y, z] = satur(r, g, b, 1.1); return [x * 1.08 + 8, y * 1.02 + 3, z * 0.86]; },
    cool: (r, g, b) => [r * 0.9, g * 1.0 + 3, b * 1.1 + 10],
    film: (r, g, b) => {
      let [x, y, z] = satur(r, g, b, 0.82); const t = lum(x, y, z) / 255 - 0.5;
      x = con(x, 0.92) + t * 22; y = con(y, 0.92) + 4; z = con(z, 0.92) - t * 22 + 6;
      return [x * 0.93 + 16, y * 0.93 + 14, z * 0.93 + 14];
    },
    vintage: (r, g, b) => [(r * .393 + g * .769 + b * .189) * 0.85 + 26, (r * .349 + g * .686 + b * .168) * 0.85 + 18, (r * .272 + g * .534 + b * .131) * 0.85 + 22],
    fade: (r, g, b) => { const [x, y, z] = satur(r, g, b, 0.72); return [con(x, 0.8) + 20, con(y, 0.8) + 20, con(z, 0.8) + 26]; },
    mono: (r, g, b) => { const l = lum(r, g, b); return [l, l, l]; },
    noir: (r, g, b) => { const l = con(lum(r, g, b), 1.5) - 10; return [l, l, l]; },
    crimson: (r, g, b) => {   // duotone #0a0a0a → PhotoSummit red → paper
      const l = lum(r, g, b) / 255;
      if (l < 0.55) { const k = l / 0.55; return [10 + 201 * k, 10 + 23 * k, 10 + 34 * k]; }
      const k = (l - 0.55) / 0.45; return [211 + 33 * k, 33 + 208 * k, 44 + 192 * k];
    },
  };
  // ---------- adjustments (Adjust tab) ----------
  // tone sliders: -100..100 (fade/vignette/grain 0..100); applied after the filter
  const TONES = [['bright', 'Brightness'], ['contrast', 'Contrast'], ['sat', 'Saturation'], ['warm', 'Warmth'], ['tint', 'Tint'],
    ['hi', 'Highlights'], ['sh', 'Shadows'], ['fade', 'Fade', 0], ['vig', 'Vignette', 0], ['grain', 'Grain', 0]];
  const GEOS = [['zoom', 'Zoom', 0], ['px', 'Move ↔'], ['py', 'Move ↕'], ['rot', 'Straighten']];
  const TONE_KEYS = ['bright', 'contrast', 'sat', 'warm', 'tint', 'hi', 'sh', 'fade'];
  const zeroAdj = () => Object.fromEntries(TONES.map(([k]) => [k, 0]));
  const zeroGeo = () => ({ zoom: 0, px: 0, py: 0, rot: 0 });
  function toneFn(a) {
    if (!a || !TONE_KEYS.some((k) => a[k])) return null;
    const B = a.bright * 0.55, C = 1 + a.contrast / 100 * 0.6, S = 1 + a.sat / 100, W = a.warm * 0.3, T = a.tint * 0.25;
    const HI = a.hi / 100, SH = a.sh / 100, F = a.fade / 100;
    return (r, g, b) => {
      r += B; g += B; b += B;
      if (HI || SH) { const l = Math.min(1, Math.max(0, lum(r, g, b) / 255)), k = SH * 80 * (1 - l) * (1 - l) + HI * 80 * l * l; r += k; g += k; b += k; }
      if (C !== 1) { r = con(r, C); g = con(g, C); b = con(b, C); }
      if (S !== 1) { const l = lum(r, g, b); r = l + (r - l) * S; g = l + (g - l) * S; b = l + (b - l) * S; }
      r += W; b -= W; g -= T;
      if (F) { r = r * (1 - F * 0.25) + F * 38; g = g * (1 - F * 0.25) + F * 38; b = b * (1 - F * 0.25) + F * 44; }
      return [r, g, b];
    };
  }
  function filterCanvas(src, id, amount, maxEdge, adj) {
    const s = Math.min(1, maxEdge / Math.max(src.width, src.height));
    const c = document.createElement('canvas'); c.width = Math.round(src.width * s); c.height = Math.round(src.height * s);
    const x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height);
    const f = id !== 'none' && amount > 0 ? FX[id] : null, t = toneFn(adj);
    if (f || t) {
      const img = x.getImageData(0, 0, c.width, c.height), d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        let r = d[i], g = d[i + 1], b = d[i + 2];
        if (f) { const o = f(r, g, b); r += (o[0] - r) * amount; g += (o[1] - g) * amount; b += (o[2] - b) * amount; }
        if (t) [r, g, b] = t(r, g, b);
        d[i] = r; d[i + 1] = g; d[i + 2] = b;     // Uint8ClampedArray clamps
      }
      x.putImageData(img, 0, 0);
    }
    return c;
  }

  // ---------- assets ----------
  const imgCache = new Map();
  function loadImg(url) {
    if (!imgCache.has(url)) imgCache.set(url, new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = url; }));
    return imgCache.get(url);
  }
  const procCache = new Map();
  async function processed(p, o) {
    const edge = o.maxEdge || 1700, tk = o.adj ? TONE_KEYS.map((k) => o.adj[k]).join(',') : '';
    const k = `${p.name}|${o.filter}|${o.amount}|${tk}|${edge}`;
    if (!procCache.has(k)) {
      if (procCache.size > 16) procCache.delete(procCache.keys().next().value);
      procCache.set(k, loadImg(p.clean || p.web).then((im) => filterCanvas(im, o.filter, o.amount, edge, o.adj)));
    }
    return procCache.get(k);
  }
  let noise;
  function noiseTile() {
    if (noise) return noise;
    noise = document.createElement('canvas'); noise.width = noise.height = 192;
    const x = noise.getContext('2d'), d = x.createImageData(192, 192);
    for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (Math.random() - 0.5) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); return noise;
  }
  const tintCache = new Map();
  async function logo(color) {
    if (!tintCache.has(color)) tintCache.set(color, loadImg('/assets/logo-stamp.png').then((im) => {
      if (color === INK) return im;
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
      return c;
    }));
    return tintCache.get(color);
  }

  // ---------- drawing helpers ----------
  function cover(ctx, src, x, y, w, h, pos = 0.5) {
    const s = Math.max(w / src.width, h / src.height), sw = w / s, sh = h / s;
    ctx.drawImage(src, (src.width - sw) * pos, (src.height - sh) * pos, sw, sh, x, y, w, h);
  }
  // cover the box, then apply this photo's zoom / move / straighten (always stays covered)
  function place(ctx, src, x, y, w, h, g) {
    const rad = (g.rot / 100) * 10 * Math.PI / 180, c = Math.abs(Math.cos(rad)), sn = Math.abs(Math.sin(rad));
    const needW = w * c + h * sn, needH = w * sn + h * c;
    const k = Math.max(needW / src.width, needH / src.height) * (1 + g.zoom / 100 * 1.5);
    const dw = src.width * k, dh = src.height * k, ex = Math.max(0, (dw - needW) / 2), ey = Math.max(0, (dh - needH) / 2);
    // vertical photo in a wide slot: default focus near the top third so heads/faces aren't cut
    const bias = src.height > src.width && w > h ? -0.62 : 0;
    const py = Math.max(-1, Math.min(1, g.py / 100 + bias));
    ctx.save(); ctx.translate(x + w / 2 - (g.px / 100) * ex, y + h / 2 - py * ey); ctx.rotate(rad);
    ctx.imageSmoothingQuality = 'high'; ctx.drawImage(src, -dw / 2, -dh / 2, dw, dh); ctx.restore();
    return { ex, ey };
  }
  async function photo(ctx, p, x, y, w, h, o) {
    const src = await processed(p, o);
    const a = o.adj || {};
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    const slack = place(ctx, src, x, y, w, h, (o.geo && o.geo[p.name]) || zeroGeo());
    if (o.hits && !o.inCard) o.hits.push({ kind: 'photo', id: 'photo:' + p.name, name: p.name, x, y, w, h, ex: slack.ex, ey: slack.ey });
    if (a.grain > 0) { ctx.globalAlpha = 0.38 * a.grain / 100; ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = ctx.createPattern(noiseTile(), 'repeat'); ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    if (a.vig > 0) {
      const g = ctx.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.28, x + w / 2, y + h / 2, Math.hypot(w, h) / 2);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${(0.8 * a.vig / 100).toFixed(3)})`); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    }
    if (o.date) {   // retro film date stamp
      const d = new Date(p.time), fs = Math.max(12, Math.min(w, h) * 0.055);
      const txt = `'${String(d.getFullYear()).slice(2)} ${d.getMonth() + 1} ${d.getDate()}`;
      ctx.font = `bold ${fs}px "Courier New", monospace`; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
      ctx.shadowColor = 'rgba(255,110,30,.9)'; ctx.shadowBlur = fs * 0.35; ctx.fillStyle = '#ff9a3c';
      const m = Math.max(fs * 0.9, o.dateInset || 0);
      ctx.fillText(txt, x + w - m, y + h - Math.max(fs * 0.8, (o.dateInset || 0) * 0.55));
      ctx.shadowBlur = 0; ctx.textAlign = 'left';
    }
    ctx.restore();
  }
  function paper(ctx, x, y, w, h, color) {
    ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
    ctx.save(); ctx.globalAlpha = 0.05; ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = ctx.createPattern(noiseTile(), 'repeat'); ctx.fillRect(x, y, w, h); ctx.restore();
  }
  const fmtDate = (ms) => new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase();
  function spaced(ctx, text, x, y, px) { if ('letterSpacing' in ctx) ctx.letterSpacing = px + 'px'; ctx.fillText(text, x, y); if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'; }
  function fitFont(ctx, text, font, size, maxW) { let s = size; ctx.font = font.replace('$', s); while (ctx.measureText(text).width > maxW && s > 10) { s -= 2; ctx.font = font.replace('$', s); } return s; }

  // poster frame (same geometry as the booth stamp)
  async function boothFrame(ctx, w, h, caption, titleColor = RED) {
    const u = Math.min(w, h) / 100, inset = 3.2 * u, len = 9 * u;
    const g = ctx.createLinearGradient(0, h * 0.7, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.6)');
    ctx.fillStyle = g; ctx.fillRect(0, h * 0.7, w, h * 0.3);
    ctx.strokeStyle = RED; ctx.lineWidth = Math.max(3, 0.75 * u); ctx.lineCap = 'square';
    for (const [a, b, c, d, e, f] of [[inset, inset + len, inset, inset, inset + len, inset], [w - inset - len, inset, w - inset, inset, w - inset, inset + len],
      [inset, h - inset - len, inset, h - inset, inset + len, h - inset], [w - inset - len, h - inset, w - inset, h - inset, w - inset, h - inset - len]]) {
      ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.lineTo(e, f); ctx.stroke();
    }
    const x = inset + 3.2 * u, base = h - inset - 3.4 * u;
    ctx.fillStyle = titleColor; ctx.font = `${7.2 * u}px Anton, Impact, sans-serif`; ctx.fillText('PHOTOSUMMIT’26', x, base - 3.2 * u);
    ctx.fillStyle = INK; ctx.font = `700 ${1.9 * u}px "Plus Jakarta Sans", sans-serif`; spaced(ctx, 'THE PHOTOGRAPHY CLUB · VIT', x, base, 0.35 * u);
    if (caption) { ctx.font = `${6 * u}px Caveat, cursive`; ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = u; ctx.fillText(caption, x, base - 11.5 * u); ctx.shadowBlur = 0; }
    const L = await logo(INK), lh = 11 * u, lw = lh * L.width / L.height;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 1.6 * u; ctx.drawImage(L, w - inset - 3.2 * u - lw, inset + 3.2 * u, lw, lh); ctx.restore();
  }
  function cells(n, x, y, w, h, g) {    // photo slots for 1–4 photos
    const H = (a, b, c, d) => [x + a * w + (a ? g / 2 : 0), y + b * h + (b ? g / 2 : 0), c * w - (a ? g / 2 : 0) - (a + c < 1 ? g / 2 : 0), d * h - (b ? g / 2 : 0) - (b + d < 1 ? g / 2 : 0)];
    if (n === 1) return [H(0, 0, 1, 1)];
    if (n === 2) return [H(0, 0, 1, 0.5), H(0, 0.5, 1, 0.5)];
    if (n === 3) return [H(0, 0, 1, 0.6), H(0, 0.6, 0.5, 0.4), H(0.5, 0.6, 0.5, 0.4)];
    return [H(0, 0, 0.5, 0.5), H(0.5, 0, 0.5, 0.5), H(0, 0.5, 0.5, 0.5), H(0.5, 0.5, 0.5, 0.5)];
  }
  async function polaroidCard(ctx, p, cx, cy, width, rot, o, id) {
    const f = id && o.free && o.free[id];
    if (f) { cx += f.dx || 0; cy += f.dy || 0; width *= f.ds || 1; rot += f.dr || 0; }
    // wide instant-film card: 3:2 photo window (all booth photos are landscape)
    const b = width * 0.045, pw = width - 2 * b, ph = pw * 2 / 3, hgt = b + ph + width * 0.15;
    if (o.hits && id) o.hits.push({ kind: 'card', id, name: p.name, cx, cy, w: width, h: hgt, rot });
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot * Math.PI / 180);
    ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = width * 0.06; ctx.shadowOffsetY = width * 0.025;
    ctx.fillStyle = FRAMES[o.frame]; ctx.fillRect(-width / 2, -hgt / 2, width, hgt); ctx.shadowColor = 'transparent';
    paper(ctx, -width / 2, -hgt / 2, width, hgt, FRAMES[o.frame]);
    await photo(ctx, p, -width / 2 + b, -hgt / 2 + b, pw, ph, { ...o, inCard: true });
    ctx.restore();
  }

  // ---------- aesthetic helpers ----------
  const pad2 = (n) => String(n).padStart(2, '0');
  const dotDate = (ms) => { const d = new Date(ms); return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()}`; };
  // soft blurred photo backdrop (downscale -> upscale works on every browser, unlike ctx.filter)
  async function blurBg(ctx, p, o, W, H, dim) {
    const src = await processed(p, o);
    const t = canvas(28, Math.round(28 * H / W)), tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high'; cover(tx, src, 0, 0, t.width, t.height);
    const m = canvas(Math.round(W / 6), Math.round(H / 6)), mx = m.getContext('2d'); mx.imageSmoothingQuality = 'high'; mx.drawImage(t, 0, 0, m.width, m.height);
    ctx.imageSmoothingQuality = 'high'; ctx.drawImage(m, 0, 0, W, H);
    ctx.fillStyle = `rgba(0,0,0,${dim})`; ctx.fillRect(0, 0, W, H);
  }
  function lightLeak(ctx, W, H) {
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (const [x, y, r, col] of [[0.14, 0.98, 0.42, '255,140,60,.5'], [0.55, 1.02, 0.36, '70,220,200,.32'], [0.92, 0.04, 0.3, '255,80,60,.22']]) {
      const g = ctx.createRadialGradient(x * W, y * H, 0, x * W, y * H, r * W);
      g.addColorStop(0, `rgba(${col})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }
  function tape(ctx, cx, cy, w, h, rot, col = 'rgba(232,230,220,.62)') {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot * Math.PI / 180);
    ctx.beginPath(); const z = h / 6;
    ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2, -h / 2);
    for (let i = 1; i <= 6; i++) ctx.lineTo(w / 2 + (i % 2 ? z * 0.6 : 0), -h / 2 + i * z);
    ctx.lineTo(-w / 2, h / 2);
    for (let i = 5; i >= 0; i--) ctx.lineTo(-w / 2 - (i % 2 ? z * 0.6 : 0), -h / 2 + i * z);
    ctx.closePath(); ctx.fillStyle = col; ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 6; ctx.fill(); ctx.shadowBlur = 0;
    ctx.globalAlpha = 0.12; ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = ctx.createPattern(noiseTile(), 'repeat'); ctx.fill();
    ctx.restore();
  }
  // instant print (squarer window) with a label and a strip of tape; movable like the Story cards
  async function instantCard(ctx, p, cx, cy, width, rot, o, id, label, tp) {
    const f = id && o.free && o.free[id];
    if (f) { cx += f.dx || 0; cy += f.dy || 0; width *= f.ds || 1; rot += f.dr || 0; }
    const b = width * 0.06, pw = width - 2 * b, ph = pw * 0.92, hgt = b + ph + width * 0.24;
    if (o.hits && id) o.hits.push({ kind: 'card', id, name: p.name, cx, cy, w: width, h: hgt, rot });
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot * Math.PI / 180);
    ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = width * 0.06; ctx.shadowOffsetY = width * 0.02;
    ctx.fillStyle = FRAMES[o.frame]; ctx.fillRect(-width / 2, -hgt / 2, width, hgt); ctx.shadowColor = 'transparent';
    paper(ctx, -width / 2, -hgt / 2, width, hgt, FRAMES[o.frame]);
    await photo(ctx, p, -width / 2 + b, -hgt / 2 + b, pw, ph, { ...o, inCard: true });
    if (label) {
      ctx.fillStyle = darkFrame(o.frame) ? INK : '#232020'; ctx.textAlign = 'center';
      fitFont(ctx, label, '500 $px "Plus Jakarta Sans", sans-serif', Math.round(width * 0.068), pw * 0.9);
      spaced(ctx, label, 0, hgt / 2 - width * 0.095, width * 0.004); ctx.textAlign = 'left';
    }
    if (tp === 'pin') pushpin(ctx, 0, -hgt / 2 + width * 0.045, width * 0.04);
    else if (tp) tape(ctx, tp[0] * width, -hgt / 2 + tp[1] * width, width * 0.3, width * 0.1, tp[2]);
    ctx.restore();
  }
  function pushpin(ctx, x, y, r) {
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = r * 0.8; ctx.shadowOffsetX = r * 0.35; ctx.shadowOffsetY = r * 0.5;
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r); g.addColorStop(0, '#ff7a80'); g.addColorStop(1, '#a3121b');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  function zigzag(ctx, x0, y0, x1, y1, tooth) {     // receipt paper with torn top/bottom
    ctx.beginPath(); ctx.moveTo(x0, y0);
    for (let x = x0; x < x1; x += tooth) { ctx.lineTo(x + tooth / 2, y0 - tooth * 0.45); ctx.lineTo(Math.min(x1, x + tooth), y0); }
    ctx.lineTo(x1, y1);
    for (let x = x1; x > x0; x -= tooth) { ctx.lineTo(x - tooth / 2, y1 + tooth * 0.45); ctx.lineTo(Math.max(x0, x - tooth), y1); }
    ctx.closePath();
  }
  function ticketBase(x, W, H, perf, frame, band) {  // shared by Ticket + Boarding pass: paper with notches on a dark poster
    const t = canvas(W, H), tx = t.getContext('2d'), L0 = 70, T0 = 90, R0 = W - 70, B0 = H - 90;
    paper(tx, L0, T0, R0 - L0, B0 - T0, FRAMES[frame]);
    if (band) { tx.fillStyle = band[0]; tx.fillRect(L0, T0, R0 - L0, band[1]); }
    tx.globalCompositeOperation = 'destination-out';
    for (const yy of [T0, B0]) { tx.beginPath(); tx.arc(perf, yy, 36, 0, Math.PI * 2); tx.fill(); }
    tx.globalCompositeOperation = 'source-over';
    x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 40; x.shadowOffsetY = 16; x.drawImage(t, 0, 0); x.restore();
    return { L0, T0, R0, B0 };
  }
  function barcode(ctx, x, y, w, h, seed) {
    ctx.fillStyle = '#fff'; ctx.fillRect(x, y, w, h);
    let r = seed % 997 + 7, px = x + 10; ctx.fillStyle = '#111';
    while (px < x + w - 12) { r = (r * 73 + 41) % 1009; const bw = 2 + (r % 4); if (r % 3) ctx.fillRect(px, y + 8, bw, h - 34); px += bw + 2 + (r % 3); }
    ctx.font = '700 15px "Courier New", monospace'; ctx.textAlign = 'center'; ctx.fillText('PS26 · ' + String(seed).slice(-6), x + w / 2, y + h - 9); ctx.textAlign = 'left';
  }

  const rng = (seed) => () => (seed = (seed * 16807 + 11) % 2147483647) / 2147483647;
  // torn-paper print (photo on a ragged white scrap); movable/resizable like the Story cards
  async function tornCard(ctx, p, cx, cy, width, rot, o, id, seed, tp) {
    const f = id && o.free && o.free[id];
    if (f) { cx += f.dx || 0; cy += f.dy || 0; width *= f.ds || 1; rot += f.dr || 0; }
    const pw = width * 0.9, ph = pw * 2 / 3, hgt = ph + width * 0.1;
    if (o.hits && id) o.hits.push({ kind: 'card', id, name: p.name, cx, cy, w: width, h: hgt, rot });
    const r = rng(seed), j = width * 0.012, step = width * 0.025, pts = [];
    const edge = (x0, y0, x1, y1) => { const L = Math.hypot(x1 - x0, y1 - y0), k = Math.max(2, Math.round(L / step)); for (let i = 0; i < k; i++) { const t = i / k; pts.push([x0 + (x1 - x0) * t + (r() - 0.5) * 2 * j, y0 + (y1 - y0) * t + (r() - 0.5) * 2 * j]); } };
    const w2 = width / 2, h2 = hgt / 2; edge(-w2, -h2, w2, -h2); edge(w2, -h2, w2, h2); edge(w2, h2, -w2, h2); edge(-w2, h2, -w2, -h2);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot * Math.PI / 180);
    ctx.beginPath(); pts.forEach(([a, b], i) => i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)); ctx.closePath();
    ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = width * 0.03; ctx.shadowOffsetY = width * 0.012; ctx.fillStyle = '#fbfaf6'; ctx.fill(); ctx.shadowColor = 'transparent';
    await photo(ctx, p, -pw / 2, -hgt / 2 + width * 0.05, pw, ph, { ...o, inCard: true });
    if (tp) tape(ctx, tp[0] * width, -h2, width * 0.34, width * 0.09, tp[1], tp[2]);
    ctx.restore();
  }
  function heart(ctx, x, y, s, col, rot = 0) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot * Math.PI / 180); ctx.scale(s / 100, s / 100);
    ctx.beginPath(); ctx.moveTo(0, 30); ctx.bezierCurveTo(-60, -10, -40, -70, 0, -38); ctx.bezierCurveTo(40, -70, 60, -10, 0, 30); ctx.closePath();
    ctx.fillStyle = col; ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 8; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#fff'; ctx.shadowBlur = 0; ctx.stroke(); ctx.restore();
  }
  function burst(ctx, x, y, r, text, rot = 0) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot * Math.PI / 180); ctx.beginPath();
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, rr = i % 2 ? r * 0.72 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fillStyle = RED; ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 8; ctx.fill(); ctx.shadowBlur = 0; ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; fitFont(ctx, text, '$px Anton, Impact, sans-serif', r * 0.6, r * 1.3); ctx.fillText(text, 0, 2);
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.restore();
  }
  function roundSticker(ctx, x, y, r, top, bottom, rot = 0) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot * Math.PI / 180);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = '#151414'; ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 10; ctx.fill(); ctx.shadowBlur = 0;
    ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = RED; ctx.font = `${r * 0.5}px Anton, Impact, sans-serif`; ctx.fillText(top, 0, r * 0.12);
    ctx.fillStyle = INK; ctx.font = `800 ${r * 0.16}px "Plus Jakarta Sans", sans-serif`; spaced(ctx, bottom, 0, r * 0.45, r * 0.03); ctx.textAlign = 'left'; ctx.restore();
  }
  function textBars(ctx, x, y, w, rows, seed, col) {
    const r = rng(seed); ctx.fillStyle = col;
    for (let i = 0; i < rows; i++) { const last = i === rows - 1 || r() < 0.08; ctx.fillRect(x, y + i * 24, last ? w * (0.35 + r() * 0.4) : w, 11); }
  }

  // ---------- templates ----------
  const T = {
    async polaroid(ps, o) {
      // wide instant print: 1460×973 (3:2) photo window
      const W = 1600, b = 70, pw = W - 2 * b, ph = Math.round(pw * 2 / 3), H = b + ph + 330;
      const c = canvas(W, H), x = c.getContext('2d'), dark = darkFrame(o.frame);
      paper(x, 0, 0, W, H, FRAMES[o.frame]);
      await photo(x, ps[0], b, b, pw, ph, o);
      const ink = dark ? INK : '#2b2727', y0 = b + ph;
      if (o.caption) { x.fillStyle = ink; x.textAlign = 'center'; fitFont(x, o.caption, '$px Caveat, cursive', 104, 1300); x.fillText(o.caption, W / 2, y0 + 150); x.textAlign = 'left'; }
      x.fillStyle = dark ? INK2 : '#7a736b'; x.font = '700 26px "Plus Jakarta Sans", sans-serif'; spaced(x, fmtDate(ps[0].time), b + 8, H - 62, 4);
      x.fillStyle = o.frame === 'red' ? INK : RED; x.font = '44px Anton, Impact, sans-serif'; x.textAlign = 'right';
      x.fillText('PHOTOSUMMIT’26', W - b - 8, H - 60); const tw = x.measureText('PHOTOSUMMIT’26').width; x.textAlign = 'left';
      const L = await logo(dark ? INK : '#2b2727');
      x.drawImage(L, W - b - 8 - tw - 64, H - 106, 50, 50 * L.height / L.width);
      return c;
    },
    async strip(ps, o) {
      const n = Math.min(4, ps.length), pad = 60, gap = 40, cw = 1080, ch = 720, foot = 430;
      const W = 1200, H = pad + n * ch + (n - 1) * gap + foot, c = canvas(W, H), x = c.getContext('2d'), dark = darkFrame(o.frame);
      paper(x, 0, 0, W, H, FRAMES[o.frame]);
      for (let i = 0; i < n; i++) await photo(x, ps[i], pad, pad + i * (ch + gap), cw, ch, o);
      const y0 = pad + n * ch + (n - 1) * gap; x.textAlign = 'center';
      x.fillStyle = o.frame === 'red' ? INK : RED; x.font = '120px Anton, Impact, sans-serif'; x.fillText('PHOTOSUMMIT’26', W / 2, y0 + 175);
      if (o.caption) { x.fillStyle = dark ? INK : '#2b2727'; fitFont(x, o.caption, '$px Caveat, cursive', 84, 1060); x.fillText(o.caption, W / 2, y0 + 285); }
      x.fillStyle = dark ? INK2 : '#7a736b'; x.font = '700 28px "Plus Jakarta Sans", sans-serif';
      spaced(x, `THE PHOTOGRAPHY CLUB · VIT  ·  ${fmtDate(ps[0].time)}`, W / 2, y0 + (o.caption ? 370 : 300), 5);
      x.textAlign = 'left'; return c;
    },
    async story(ps, o) {
      const W = 1080, H = 1920, c = canvas(W, H), x = c.getContext('2d'), n = Math.min(3, ps.length);
      const bg = await loadImg('/assets/texture-portrait.jpg'); cover(x, bg, 0, 0, W, H);
      x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 0, W, H);
      x.strokeStyle = RED; x.lineWidth = 6; x.lineCap = 'square';
      for (const [a, b, cc, d, e, f] of [[40, 114, 40, 40, 114, 40], [966, 40, 1040, 40, 1040, 114], [40, 1806, 40, 1880, 114, 1880], [966, 1880, 1040, 1880, 1040, 1806]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(cc, d); x.lineTo(e, f); x.stroke(); }
      const L = await logo(INK); x.drawImage(L, 84, 150, 64, 64 * L.height / L.width);
      x.fillStyle = INK2; x.font = '700 24px "Plus Jakarta Sans", sans-serif'; spaced(x, 'THE PHOTOGRAPHY CLUB · VIT', 168, 196, 4);
      const fr = o.free || {}, off = (k) => fr[k] || { dx: 0, dy: 0 };
      { const t = off('title'), fs = fitFont(x, 'PHOTOSUMMIT’26', '$px Anton, Impact, sans-serif', 136, 912), tx = 84 + t.dx, ty = 380 + t.dy;
        x.fillStyle = RED; x.fillText('PHOTOSUMMIT’26', tx, ty);
        o.hits?.push({ kind: 'text', id: 'title', x: tx, y: ty - fs * 0.92, w: x.measureText('PHOTOSUMMIT’26').width, h: fs }); }
      const spots = n === 1 ? [[540, 1040, 900, -3]] : n === 2 ? [[515, 830, 820, -5], [565, 1290, 820, 4]] : [[505, 735, 680, -6], [580, 1065, 680, 5], [515, 1395, 680, -2]];
      const order = [...Array(n).keys()].sort((a, b) => ((fr['card' + a] || {}).z || 0) - ((fr['card' + b] || {}).z || 0));
      for (const i of order) await polaroidCard(x, ps[i], ...spots[i], o, 'card' + i);
      x.textAlign = 'center';
      if (o.caption) {
        const t = off('caption'), cx = W / 2 + t.dx, cy = 1725 + t.dy;
        x.fillStyle = INK; x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 14;
        const fs = fitFont(x, o.caption, '$px Caveat, cursive', 92, 900); x.fillText(o.caption, cx, cy); x.shadowBlur = 0;
        const tw = x.measureText(o.caption).width; o.hits?.push({ kind: 'text', id: 'caption', x: cx - tw / 2, y: cy - fs * 0.8, w: tw, h: fs });
      }
      x.fillStyle = INK2; x.font = '700 26px "Plus Jakarta Sans", sans-serif'; spaced(x, `@PHOTOGRAPHYCLUBVIT  ·  ${fmtDate(ps[0].time)}`, W / 2, 1790, 4);
      x.textAlign = 'left'; return c;
    },
    async post(ps, o) {
      // 4:5 post. 1 photo: uncropped 3:2 on the scribble poster; 2–3 photos: full-width rows
      const W = 1080, H = 1350, c = canvas(W, H), x = c.getContext('2d'), n = Math.min(3, ps.length), u = Math.min(W, H) / 100;
      if (n === 1) {
        const bg = await loadImg('/assets/texture-portrait.jpg'); cover(x, bg, 0, 0, W, H);
        x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 0, W, H);
        await photo(x, ps[0], 0, 250, W, 720, { ...o, dateInset: 0 });
      } else {
        x.fillStyle = FRAMES[o.frame]; x.fillRect(0, 0, W, H);
        const g = 12, rh = (H - g * (n - 1)) / n;
        for (let i = 0; i < n; i++) await photo(x, ps[i], 0, i * (rh + g), W, rh, { ...o, date: o.date && i === 0 });
      }
      await boothFrame(x, W, H, o.caption, o.filter === 'crimson' ? INK : RED); void u; return c;
    },
    async grid(ps, o) {
      const pad = 40, side = 1000, foot = 190, W = 1080, H = pad + side + foot, c = canvas(W, H), x = c.getContext('2d'), dark = darkFrame(o.frame);
      const n = Math.min(4, ps.length);
      paper(x, 0, 0, W, H, FRAMES[o.frame]);
      const cs = n === 1 ? [[pad, pad, side, side]] : n === 2 ? [[pad, pad, side / 2 - 10, side], [pad + side / 2 + 10, pad, side / 2 - 10, side]] : cells(n, pad, pad, side, side, 20);
      for (let i = 0; i < n; i++) await photo(x, ps[i], ...cs[i], o);
      x.fillStyle = o.frame === 'red' ? INK : RED; x.font = '84px Anton, Impact, sans-serif'; x.fillText('PHOTOSUMMIT’26', pad, pad + side + 120);
      x.textAlign = 'right';
      if (o.caption) { x.fillStyle = dark ? INK : '#2b2727'; fitFont(x, o.caption, '$px Caveat, cursive', 66, 430); x.fillText(o.caption, W - pad, pad + side + 92); }
      x.fillStyle = dark ? INK2 : '#7a736b'; x.font = '700 22px "Plus Jakarta Sans", sans-serif'; spaced(x, fmtDate(ps[0].time), W - pad, pad + side + (o.caption ? 140 : 110), 4);
      x.textAlign = 'left'; return c;
    },
    async memories(ps, o) {
      // taped instant prints over a blurred copy of the first photo, light leak at the bottom
      const W = 1080, H = 1920, c = canvas(W, H), x = c.getContext('2d'), n = Math.min(3, ps.length);
      await blurBg(x, ps[0], o, W, H, 0.42);
      const g = x.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, H * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      const date = dotDate(ps[0].time), parts = (o.caption || '').split('/').map((t) => t.trim()).filter(Boolean);
      const defs = n === 1 ? [date] : n === 2 ? ['sweet memories', date] : ['sweet', 'memories', date];
      const spots = n === 1 ? [[540, 930, 780, -2]] : n === 2 ? [[440, 680, 600, -3], [650, 1250, 600, 3]] : [[370, 470, 540, -2], [722, 960, 540, 2], [352, 1478, 540, -1.5]];
      const tapes = [[0.05, 0.0, -2], [0.12, 0.01, 4], [-0.38, 0.03, -38]];
      const fr = o.free || {}, order = [...Array(n).keys()].sort((a, b) => ((fr['card' + a] || {}).z || 0) - ((fr['card' + b] || {}).z || 0));
      for (const i of order) await instantCard(x, ps[i], ...spots[i], o, 'card' + i, parts[i] || defs[i], tapes[i]);
      lightLeak(x, W, H);
      x.textAlign = 'center'; x.fillStyle = 'rgba(244,241,236,.75)'; x.font = '700 22px "Plus Jakarta Sans", sans-serif';
      spaced(x, 'PHOTOSUMMIT’26  ·  @PHOTOGRAPHYCLUBVIT', W / 2, 1858, 5); x.textAlign = 'left';
      return c;
    },
    async split(ps, o) {
      // one big shot + a column of three, with the photo running behind (white hairline frames)
      const W = 1080, H = 1920, c = canvas(W, H), x = c.getContext('2d'), m = 34, bw = 9;
      await blurBg(x, ps[0], o, W, H, 0.12);
      const pick = (i) => ps[i] || ps[(i - 1) % ps.length] || ps[0];
      const lw = 420, lh = (H - 2 * m - 2 * 22) / 3;
      const slot = async (p, sx, sy, sw, sh) => { x.fillStyle = '#f7f5f0'; x.fillRect(sx - bw, sy - bw, sw + 2 * bw, sh + 2 * bw); await photo(x, p, sx, sy, sw, sh, o); };
      for (let i = 0; i < 3; i++) await slot(pick(i + 1), m + bw, m + bw + i * (lh + 22), lw - 2 * bw, lh - 2 * bw);
      const rx = m + lw + 26, ry = 560, rw = W - rx - m;
      await slot(ps[0], rx + bw, ry + bw, rw - 2 * bw, H - m - ry - 2 * bw);
      const fr = o.free || {}, t = fr.caption || { dx: 0, dy: 0 }, text = o.caption || 'not perfect, just present.';
      const cx = rx + rw / 2 + (t.dx || 0), cy = 400 + (t.dy || 0);
      x.textAlign = 'center'; x.fillStyle = INK; x.shadowColor = 'rgba(0,0,0,.65)'; x.shadowBlur = 14;
      const fs = fitFont(x, text, 'italic $px "Playfair Display", serif', 52, rw - 20); x.fillText(text, cx, cy);
      const tw = x.measureText(text).width; o.hits?.push({ kind: 'text', id: 'caption', x: cx - tw / 2, y: cy - fs * 0.8, w: tw, h: fs });
      x.font = '700 20px "Plus Jakarta Sans", sans-serif'; spaced(x, `PHOTOSUMMIT’26 · ${fmtDate(ps[0].time)}`, cx, cy + 56, 4);
      x.shadowBlur = 0; x.textAlign = 'left'; return c;
    },
    async film(ps, o) {
      // 35mm negative strip on paper; orange edge print
      const W = 1080, H = 1920, c = canvas(W, H), x = c.getContext('2d'), n = Math.min(3, ps.length), A = -2 * Math.PI / 180;
      paper(x, 0, 0, W, H, '#ebe5d8');
      x.fillStyle = RED; x.font = '64px Anton, Impact, sans-serif'; x.fillText('PHOTOSUMMIT’26', 70, 130);
      x.fillStyle = '#5c554c'; x.font = '700 21px "Plus Jakarta Sans", sans-serif'; x.textAlign = 'right'; spaced(x, '@PHOTOGRAPHYCLUBVIT', W - 70, 124, 3); x.textAlign = 'left';
      const sw = 840, top = 180, sh = 1600, fw = 660, fh = 440, gap = (sh - n * fh) / (n + 1), mid = top + sh / 2;
      x.save(); x.translate(W / 2, mid); x.rotate(A);
      x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 40; x.shadowOffsetY = 14; x.fillStyle = '#1e1712'; x.fillRect(-sw / 2, -sh / 2, sw, sh); x.shadowColor = 'transparent';
      x.fillStyle = '#ebe5d8';
      for (let y = -sh / 2 + 26; y < sh / 2 - 50; y += 88) for (const hx of [-sw / 2 + 22, sw / 2 - 22 - 36]) { x.beginPath(); if (x.roundRect) x.roundRect(hx, y, 36, 52, 7); else x.rect(hx, y, 36, 52); x.fill(); }
      for (let i = 0; i < n; i++) {
        const fy = -sh / 2 + gap + i * (fh + gap);
        x.fillStyle = '#0d0a08'; x.fillRect(-fw / 2 - 6, fy - 6, fw + 12, fh + 12);
        await photo(x, ps[i], -fw / 2, fy, fw, fh, { ...o, inCard: true });
        x.fillStyle = '#e8963a'; x.font = 'bold 22px "Courier New", monospace';
        x.fillText(`▶ ${12 + i * 2}   ${12 + i * 2}A`, -fw / 2, fy - 18);
        x.textAlign = 'right'; x.fillText('PS26 400 · VIT', fw / 2, fy - 18); x.textAlign = 'left';
        // drag-to-reframe target (axis-aligned approximation of the tilted frame)
        const ccy = mid + fy + fh / 2;
        o.hits?.push({ kind: 'photo', id: 'photo:' + ps[i].name, name: ps[i].name, x: W / 2 - fw / 2, y: ccy - fh / 2, w: fw, h: fh, ex: fw * 0.2, ey: fh * 0.2 });
      }
      x.restore();
      if (o.caption) { x.fillStyle = '#2b2522'; x.textAlign = 'center'; fitFont(x, o.caption, '$px Caveat, cursive', 76, 900); x.fillText(o.caption, W / 2, 1868); x.textAlign = 'left'; }
      else { x.fillStyle = '#5c554c'; x.font = '700 22px "Plus Jakarta Sans", sans-serif'; x.textAlign = 'center'; spaced(x, fmtDate(ps[0].time), W / 2, 1860, 6); x.textAlign = 'left'; }
      return c;
    },
    async magazine(ps, o) {
      // 4:5 cover: masthead, cover lines, barcode
      const W = 1080, H = 1350, c = canvas(W, H), x = c.getContext('2d');
      await photo(x, ps[0], 0, 0, W, H, o);
      let g = x.createLinearGradient(0, 0, 0, 420); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, 420);
      g = x.createLinearGradient(0, H * 0.55, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.72)'); x.fillStyle = g; x.fillRect(0, H * 0.55, W, H * 0.45);
      x.fillStyle = INK; x.textAlign = 'center'; fitFont(x, 'PHOTOSUMMIT', '600 $px "Playfair Display", serif', 190, W - 90);
      if ('letterSpacing' in x) x.letterSpacing = '-3px'; x.fillText('PHOTOSUMMIT', W / 2, 205); if ('letterSpacing' in x) x.letterSpacing = '0px';
      x.font = '700 22px "Plus Jakarta Sans", sans-serif'; spaced(x, `THE BOOTH ISSUE  ·  ${fmtDate(ps[0].time)}  ·  NO. 26`, W / 2, 252, 6);
      x.textAlign = 'left';
      x.fillStyle = RED; x.font = '78px Anton, Impact, sans-serif'; x.fillText('STRIKE A POSE', 56, H - 300);
      x.fillStyle = INK; x.font = '800 30px "Plus Jakarta Sans", sans-serif'; x.fillText('Live from the PhotoSummit’26 booth', 56, H - 250);
      if (o.caption) { fitFont(x, o.caption, 'italic $px "Playfair Display", serif', 64, 700); x.fillText(o.caption, 56, H - 150); }
      x.font = '700 20px "Plus Jakarta Sans", sans-serif'; x.fillStyle = INK2; spaced(x, 'THE PHOTOGRAPHY CLUB · VIT', 56, H - 72, 5);
      barcode(x, W - 56 - 190, H - 56 - 110, 190, 110, Math.round(ps[0].time / 1000));
      x.save(); x.translate(W - 150, 360); x.rotate(12 * Math.PI / 180); x.fillStyle = RED; x.beginPath(); x.arc(0, 0, 92, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '42px Anton, Impact, sans-serif'; x.fillText('LIVE', 0, -4); x.font = '800 19px "Plus Jakarta Sans", sans-serif'; spaced(x, 'PHOTO BOOTH', 0, 30, 2); x.restore();
      x.textAlign = 'left'; return c;
    },
    async scrapbook(ps, o) {
      const W = 1080, H = 1920, c = canvas(W, H), x = c.getContext('2d'), n = Math.min(3, ps.length);
      paper(x, 0, 0, W, H, '#f1ece1');
      x.strokeStyle = 'rgba(90,140,190,.18)'; x.lineWidth = 2;
      for (let gx = 54; gx < W; gx += 54) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, H); x.stroke(); }
      for (let gy = 54; gy < H; gy += 54) { x.beginPath(); x.moveTo(0, gy); x.lineTo(W, gy); x.stroke(); }
      x.save(); x.translate(84, 250); x.rotate(-3 * Math.PI / 180); x.font = '104px Anton, Impact, sans-serif';
      const tw0 = x.measureText('PHOTOSUMMIT’26').width; x.fillStyle = RED; x.fillRect(-18, -100, tw0 + 36, 132);
      x.fillStyle = '#fff'; x.fillText('PHOTOSUMMIT’26', 0, 10); x.restore();
      x.fillStyle = '#2b2522'; x.font = '72px Caveat, cursive'; x.textAlign = 'right'; x.save(); x.translate(1010, 360); x.rotate(4 * Math.PI / 180); x.fillText('summit diaries', 0, 0); x.restore(); x.textAlign = 'left';
      const spots = n === 1 ? [[540, 960, 900, -3]] : n === 2 ? [[540, 760, 820, -4], [540, 1340, 820, 3]] : [[560, 640, 760, -4], [450, 1110, 720, 3], [610, 1560, 690, -2]];
      const tapes = [[0.0, -3, 'rgba(211,33,44,.55)'], [-0.3, -24, 'rgba(110,200,180,.55)'], [0.28, 16, 'rgba(240,200,80,.6)']];
      const fr = o.free || {}, order = [...Array(n).keys()].sort((a, b) => ((fr['card' + a] || {}).z || 0) - ((fr['card' + b] || {}).z || 0));
      for (const i of order) await tornCard(x, ps[i], ...spots[i], o, 'card' + i, 17 + i * 31, tapes[i]);
      heart(x, 930, 470, 90, RED, 12); heart(x, 140, 1320, 60, '#ff8fa3', -14);
      burst(x, 150, 820, 92, 'WOW!', -12);
      roundSticker(x, 920, 1800, 96, 'PS26', 'LIVE BOOTH', 10);
      x.fillStyle = '#2b2522'; x.font = '54px Caveat, cursive'; x.fillText('✦', 960, 1180); x.fillText('✦', 90, 1700); x.fillText('✧', 1000, 900);
      x.textAlign = 'center'; fitFont(x, o.caption || 'best day ever ✦', '$px Caveat, cursive', 96, 760); x.fillText(o.caption || 'best day ever ✦', 470, 1840); x.textAlign = 'left';
      return c;
    },
    async duo(ps, o) {
      // two identical photobooth strips on one print (cut down the middle)
      const sw = 560, fw = 480, fh = 320, g = 24, top = 40, foot = 300, n = 4;
      const W = sw * 2, H = top + n * fh + (n - 1) * g + foot, c = canvas(W, H), x = c.getContext('2d'), dark = darkFrame(o.frame);
      paper(x, 0, 0, W, H, FRAMES[o.frame]);
      for (let s2 = 0; s2 < 2; s2++) {
        const ox = s2 * sw + (sw - fw) / 2;
        for (let i = 0; i < n; i++) await photo(x, ps[i % ps.length], ox, top + i * (fh + g), fw, fh, { ...o, inCard: s2 === 1 });
        const y0 = top + n * fh + (n - 1) * g, cx = s2 * sw + sw / 2; x.textAlign = 'center';
        x.fillStyle = o.frame === 'red' ? INK : RED; x.font = '78px Anton, Impact, sans-serif'; x.fillText('PHOTOSUMMIT’26', cx, y0 + 120);
        if (o.caption) { x.fillStyle = dark ? INK : '#2b2727'; fitFont(x, o.caption, '$px Caveat, cursive', 60, 460); x.fillText(o.caption, cx, y0 + 196); }
        x.fillStyle = dark ? INK2 : '#7a736b'; x.font = '700 20px "Plus Jakarta Sans", sans-serif'; spaced(x, fmtDate(ps[0].time), cx, y0 + (o.caption ? 250 : 190), 4);
      }
      x.textAlign = 'left'; x.setLineDash([14, 12]); x.strokeStyle = dark ? 'rgba(244,241,236,.35)' : 'rgba(0,0,0,.25)'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(sw, 10); x.lineTo(sw, H - 10); x.stroke(); x.setLineDash([]);
      return c;
    },
    async dump(ps, o) {
      const W = 1080, H = 1350, c = canvas(W, H), x = c.getContext('2d'), n = Math.min(9, ps.length), dark = darkFrame(o.frame);
      paper(x, 0, 0, W, H, FRAMES[o.frame]);
      const head = 150, pad = 30, g = 12, cols = n <= 1 ? 1 : n <= 4 ? 2 : 3, rows = Math.ceil(n / cols);
      const cw = (W - 2 * pad - (cols - 1) * g) / cols, ch = (H - head - pad - (rows - 1) * g) / rows;
      for (let i = 0; i < n; i++) {
        const r = Math.floor(i / cols), inRow = r === rows - 1 ? n - r * cols : cols, w = (W - 2 * pad - (inRow - 1) * g) / inRow;
        await photo(x, ps[i], pad + (i % cols) * (w + g), head + r * (ch + g), w, ch, o);
      }
      x.fillStyle = o.frame === 'red' ? INK : RED; x.font = '70px Anton, Impact, sans-serif'; x.fillText('PHOTOSUMMIT’26', pad, 98);
      x.fillStyle = dark ? INK : '#2b2727'; x.font = '64px Caveat, cursive'; x.textAlign = 'right';
      fitFont(x, o.caption || 'photo dump ✦', '$px Caveat, cursive', 64, 440); x.fillText(o.caption || 'photo dump ✦', W - pad, 92);
      x.fillStyle = dark ? INK2 : '#7a736b'; x.font = '700 18px "Plus Jakarta Sans", sans-serif'; spaced(x, `${n} SHOTS · ${fmtDate(ps[0].time)}`, W - pad, 126, 4);
      x.textAlign = 'left'; void cw; return c;
    },
    async digicam(ps, o) {
      // Y2K point-and-shoot: 4:3, flash glare, LCD overlay, orange date stamp
      const W = 1440, H = 1080, c = canvas(W, H), x = c.getContext('2d');
      await photo(x, ps[0], 0, 0, W, H, { ...o, date: false });
      x.save(); x.globalCompositeOperation = 'screen';
      let g = x.createRadialGradient(W * 0.24, H * 0.2, 0, W * 0.24, H * 0.2, W * 0.55); g.addColorStop(0, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.restore();
      g = x.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.95); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 6; x.font = 'bold 40px "Courier New", monospace';
      x.fillText('▶ P', 60, 90);
      x.beginPath(); x.moveTo(190, 52); x.lineTo(170, 84); x.lineTo(186, 84); x.lineTo(176, 112); x.lineTo(206, 74); x.lineTo(190, 74); x.lineTo(200, 52); x.closePath(); x.fill();
      x.textAlign = 'right'; x.fillText('4M  [ 26 ]', W - 170, 90); x.textAlign = 'left';
      x.lineWidth = 4; x.strokeRect(W - 140, 60, 76, 36); x.fillRect(W - 62, 70, 8, 16); for (let i = 0; i < 3; i++) x.fillRect(W - 133 + i * 23, 67, 18, 22);
      x.lineWidth = 3; const bx = W / 2, by = H / 2, bs = 70, bl = 24;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { x.beginPath(); x.moveTo(bx + sx * bs, by + sy * (bs - bl)); x.lineTo(bx + sx * bs, by + sy * bs); x.lineTo(bx + sx * (bs - bl), by + sy * bs); x.stroke(); }
      x.font = 'bold 26px "Courier New", monospace'; x.fillText(o.caption ? o.caption.slice(0, 28) : 'PHOTOSUMMIT’26', 60, H - 60);
      const d = new Date(ps[0].time);
      x.font = 'bold 58px "Courier New", monospace'; x.textAlign = 'right'; x.shadowColor = 'rgba(255,110,30,.9)'; x.shadowBlur = 18; x.fillStyle = '#ff9a3c';
      x.fillText(`'${String(d.getFullYear()).slice(2)}  ${d.getMonth() + 1}  ${d.getDate()}`, W - 70, H - 70);
      x.shadowBlur = 0; x.textAlign = 'left'; return c;
    },
    async contact(ps, o) {
      const W = 1080, H = 1350, c = canvas(W, H), x = c.getContext('2d'), n = Math.max(1, Math.min(12, ps.length));
      paper(x, 0, 0, W, H, '#f4f2ee');
      x.fillStyle = '#1d1a17'; x.font = '800 24px "Plus Jakarta Sans", sans-serif'; spaced(x, 'PHOTOSUMMIT’26 — CONTACT SHEET', 40, 80, 5);
      x.textAlign = 'right'; x.fillStyle = '#7a736b'; x.font = '700 20px "Plus Jakarta Sans", sans-serif'; spaced(x, fmtDate(ps[0].time), W - 40, 80, 4); x.textAlign = 'left';
      const sx = 40, sw = 1000, fw = (sw - 32 - 36) / 4, fh = fw * 2 / 3, shh = fh + 66, top = 120, gap = 34;
      for (let r = 0; r < 4; r++) {
        const y = top + r * (shh + gap); x.fillStyle = '#1b1612'; x.fillRect(sx, y, sw, shh);
        x.fillStyle = '#f4f2ee'; for (let hx = sx + 12; hx < sx + sw - 20; hx += 30) x.fillRect(hx, y + 9, 15, 11);
        for (let i = 0; i < 4; i++) {
          const k = r * 4 + i, fx = sx + 16 + i * (fw + 12), fy = y + 30;
          await photo(x, ps[k % n], fx, fy, fw, fh, { ...o, inCard: k >= n, date: false });
          x.fillStyle = '#e8963a'; x.font = 'bold 15px "Courier New", monospace'; x.fillText(`${k + 1}  ▶ ${k + 1}A`, fx, y + shh - 12);
        }
        x.fillStyle = '#e8963a'; x.textAlign = 'right'; x.fillText('PS26 400', sx + sw - 14, y + shh - 12); x.textAlign = 'left';
      }
      // grease pencil: circle the first frame, cross one out
      const fx = sx + 16 + fw / 2, fy = top + 30 + fh / 2;
      x.strokeStyle = 'rgba(211,33,44,.9)'; x.lineWidth = 7; x.lineCap = 'round';
      for (const d of [0, 5]) { x.beginPath(); x.ellipse(fx + d, fy - d, fw * 0.62, fh * 0.7, -0.08, 0, Math.PI * 2); x.stroke(); }
      if (n > 1) { const cx2 = sx + 16 + 2 * (fw + 12) + fw / 2, cy2 = top + (shh + gap) + 30 + fh / 2; x.beginPath(); x.moveTo(cx2 - 50, cy2 - 40); x.lineTo(cx2 + 50, cy2 + 40); x.moveTo(cx2 + 50, cy2 - 40); x.lineTo(cx2 - 50, cy2 + 40); x.stroke(); }
      x.fillStyle = RED; x.font = '72px Caveat, cursive'; const note = o.caption || 'this one!! ✦';
      fitFont(x, note, '$px Caveat, cursive', 72, 700); x.fillText(note, 60, top + 4 * (shh + gap) + 60);
      x.fillStyle = '#7a736b'; x.font = '700 18px "Plus Jakarta Sans", sans-serif'; spaced(x, '@PHOTOGRAPHYCLUBVIT', 60, H - 40, 4);
      return c;
    },
    async postcard(ps, o) {
      // "Greetings from" with the photo showing through the big letters
      const W = 1500, H = 1000, c = canvas(W, H), x = c.getContext('2d');
      await blurBg(x, ps[0], o, W, H, 0.3);
      const word = 'PHOTOSUMMIT', base = 690;
      const off = canvas(W, H), ox = off.getContext('2d');
      const fs = fitFont(ox, word, '$px Anton, Impact, sans-serif', 420, W - 140); ox.textAlign = 'center'; ox.fillStyle = '#fff'; ox.fillText(word, W / 2, base);
      const pc = canvas(W, H); await photo(pc.getContext('2d'), ps[0], 0, base - fs * 0.95, W, fs * 1.05, o); ox.globalCompositeOperation = 'source-in'; ox.drawImage(pc, 0, 0);
      x.font = `${fs}px Anton, Impact, sans-serif`; x.textAlign = 'center';
      x.fillStyle = RED; x.fillText(word, W / 2 + 16, base + 16);
      x.lineWidth = 16; x.strokeStyle = INK; x.lineJoin = 'round'; x.strokeText(word, W / 2, base);
      x.drawImage(off, 0, 0);
      x.save(); x.translate(130, 290); x.rotate(-5 * Math.PI / 180); x.textAlign = 'left'; x.fillStyle = INK; x.shadowColor = RED; x.shadowOffsetX = 6; x.shadowOffsetY = 6;
      x.font = '150px Caveat, cursive'; x.fillText('Greetings from', 0, 0); x.restore();
      x.textAlign = 'center'; x.fillStyle = INK; x.font = '800 32px "Plus Jakarta Sans", sans-serif'; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 10;
      spaced(x, '’26  ·  THE PHOTOGRAPHY CLUB  ·  VIT', W / 2, base + 90, 8); x.shadowBlur = 0;
      if (o.caption) { x.font = '72px Caveat, cursive'; x.fillText(o.caption, W / 2, H - 70); }
      // stamp
      x.save(); x.translate(W - 170, 150); x.rotate(6 * Math.PI / 180); x.fillStyle = INK; x.fillRect(-80, -95, 160, 190);
      x.fillStyle = RED; x.fillRect(-64, -79, 128, 158); const L = await logo(INK); x.drawImage(L, -45, -55, 90, 90 * L.height / L.width);
      x.fillStyle = INK; x.font = '800 16px "Plus Jakarta Sans", sans-serif'; x.textAlign = 'center'; x.fillText('PS26', 0, 64); x.restore();
      x.strokeStyle = INK; x.lineWidth = 6; x.strokeRect(26, 26, W - 52, H - 52);
      x.textAlign = 'left'; return c;
    },
    async ticket(ps, o) {
      const W = 1600, H = 760, c = canvas(W, H), x = c.getContext('2d'), p0 = ps[0], dark = darkFrame(o.frame), ink = dark ? INK : '#1d1a17';
      const bg = await loadImg('/assets/texture.jpg'); cover(x, bg, 0, 0, W, H); x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, 0, W, H);
      const t = canvas(W, H), tx = t.getContext('2d'), L0 = 70, T0 = 90, R0 = W - 70, B0 = H - 90, perf = 1210;
      paper(tx, L0, T0, R0 - L0, B0 - T0, FRAMES[o.frame]);
      tx.globalCompositeOperation = 'destination-out';
      for (const yy of [T0, B0]) { tx.beginPath(); tx.arc(perf, yy, 36, 0, Math.PI * 2); tx.fill(); }
      tx.globalCompositeOperation = 'source-over';
      x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 40; x.shadowOffsetY = 16; x.drawImage(t, 0, 0); x.restore();
      await photo(x, p0, 110, 130, 600, 400, o);
      x.fillStyle = dark ? INK2 : '#7a736b'; x.font = '800 22px "Plus Jakarta Sans", sans-serif';
      spaced(x, p0.no ? `SHOT No. TPC${String(p0.no).padStart(3, '0')}` : 'LIVE PHOTO BOOTH', 110, 600, 4);
      x.fillStyle = RED; x.font = '800 26px "Plus Jakarta Sans", sans-serif'; spaced(x, 'ADMIT ONE', 760, 190, 10);
      x.fillStyle = ink; fitFont(x, 'PHOTOSUMMIT’26', '$px Anton, Impact, sans-serif', 110, 420); x.fillText('PHOTOSUMMIT’26', 760, 300);
      x.font = '800 28px "Plus Jakarta Sans", sans-serif'; spaced(x, 'LIVE PHOTO BOOTH', 760, 350, 4);
      const fld = (k, v, fx, fy) => { x.fillStyle = RED; x.font = '800 17px "Plus Jakarta Sans", sans-serif'; spaced(x, k, fx, fy, 4); x.fillStyle = ink; x.font = '34px "Playfair Display", serif'; x.fillText(v, fx, fy + 42); };
      fld('DATE', fmtDate(p0.time), 760, 430); fld('VENUE', 'Foodys · VIT', 1000, 430);
      if (o.caption) { x.fillStyle = ink; fitFont(x, o.caption, '$px Caveat, cursive', 60, 420); x.fillText(o.caption, 760, 600); }
      else { x.fillStyle = dark ? INK2 : '#7a736b'; x.font = '700 20px "Plus Jakarta Sans", sans-serif'; spaced(x, 'THE PHOTOGRAPHY CLUB · VIT', 760, 590, 4); }
      x.setLineDash([10, 10]); x.strokeStyle = dark ? 'rgba(244,241,236,.4)' : 'rgba(0,0,0,.3)'; x.lineWidth = 3; x.beginPath(); x.moveTo(perf, T0 + 44); x.lineTo(perf, B0 - 44); x.stroke(); x.setLineDash([]);
      x.save(); x.translate(1300, H / 2); x.rotate(-Math.PI / 2); x.textAlign = 'center'; x.fillStyle = ink; x.font = '58px Anton, Impact, sans-serif'; x.fillText('ADMIT ONE', 0, 20);
      x.fillStyle = RED; x.font = '800 18px "Plus Jakarta Sans", sans-serif'; spaced(x, 'PS26 · BOOTH', 0, 60, 6); x.restore();
      x.save(); x.translate(1450, H / 2); x.rotate(-Math.PI / 2); barcode(x, -220, -60, 440, 120, Math.round(p0.time / 1000)); x.restore();
      x.textAlign = 'left'; return c;
    },
    async news(ps, o) {
      const W = 1080, H = 1350, c = canvas(W, H), x = c.getContext('2d'), ink = '#1b1916';
      paper(x, 0, 0, W, H, '#ece7db');
      x.fillStyle = ink; x.fillRect(50, 50, W - 100, 3);
      x.textAlign = 'center'; fitFont(x, 'The Daily Summit', '600 $px "Playfair Display", serif', 120, W - 120); x.fillText('The Daily Summit', W / 2, 170);
      x.fillRect(50, 196, W - 100, 4); x.fillRect(50, 206, W - 100, 1.5);
      x.font = '700 18px "Plus Jakarta Sans", sans-serif'; spaced(x, `VOL. 26  ·  ${fmtDate(ps[0].time)}  ·  THE PHOTOGRAPHY CLUB, VIT  ·  FREE`, W / 2, 236, 4);
      x.fillRect(50, 254, W - 100, 1.5);
      const head = (o.caption || 'Local legend strikes a pose').toUpperCase();
      fitFont(x, head, '$px Anton, Impact, sans-serif', 96, W - 100); x.fillText(head, W / 2, 360);
      x.textAlign = 'left';
      await photo(x, ps[0], 50, 395, W - 100, (W - 100) * 2 / 3, o);
      const py = 395 + (W - 100) * 2 / 3;
      x.fillStyle = '#4a4540'; x.font = 'italic 24px "Playfair Display", serif'; x.fillText('Pictured: caught mid-pose at the PhotoSummit’26 live booth.', 50, py + 40);
      x.fillStyle = ink; x.fillRect(50, py + 62, W - 100, 1.5);
      const colW = (W - 100 - 2 * 36) / 3;
      for (let i = 0; i < 3; i++) {
        const cx = 50 + i * (colW + 36);
        if (i === 0) { x.fillStyle = ink; x.font = '800 20px "Plus Jakarta Sans", sans-serif'; x.fillText('VIT —', cx, py + 100); textBars(x, cx + 76, py + 90, colW - 76, 1, 3, 'rgba(27,25,22,.55)'); textBars(x, cx, py + 114, colW, 5, 7, 'rgba(27,25,22,.55)'); }
        else textBars(x, cx, py + 90, colW, 6, 11 + i * 5, 'rgba(27,25,22,.55)');
      }
      x.fillStyle = RED; x.font = '800 16px "Plus Jakarta Sans", sans-serif'; spaced(x, 'CONTINUED AT THE BOOTH  ·  FOODYS  ▶', 50, H - 40, 4);
      return c;
    },
    async receipt(ps, o) {
      const W = 1080, H = 1920, c = canvas(W, H), x = c.getContext('2d'), n = Math.min(2, ps.length), p0 = ps[0], ink = '#1d1a17';
      const bg = await loadImg('/assets/texture-portrait.jpg'); cover(x, bg, 0, 0, W, H); x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(0, 0, W, H);
      const L = 170, R = W - 170, pw = n === 1 ? 680 : 540, ph = pw * 2 / 3, mono = 'bold 28px "Courier New", monospace';
      const d = new Date(p0.time), z = (v) => String(v).padStart(2, '0');
      let y = 190; const rows = [['1x STRIKE A POSE', 'FREE'], ['1x GOOD VIBES', 'FREE'], ['1x MAIN CHARACTER', '∞']];
      const bottom = y + 330 + n * (ph + 24) + 70 + rows.length * 46 + 90 + 60 + 200 + 120;
      x.save(); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 40; x.shadowOffsetY = 14; zigzag(x, L, 140, R, bottom, 26); x.fillStyle = '#f5f3ee'; x.fill(); x.restore();
      x.save(); zigzag(x, L, 140, R, bottom, 26); x.clip(); x.globalAlpha = 0.06; x.globalCompositeOperation = 'multiply'; x.fillStyle = x.createPattern(noiseTile(), 'repeat'); x.fillRect(L, 100, R - L, bottom); x.restore();
      x.fillStyle = ink; x.textAlign = 'center';
      x.font = '72px Anton, Impact, sans-serif'; x.fillText('★ PHOTOSUMMIT’26 ★', W / 2, y + 60);
      x.font = mono; x.fillText('THE PHOTOGRAPHY CLUB · VIT', W / 2, y + 110); x.fillText('LIVE PHOTO BOOTH · FOODYS', W / 2, y + 148);
      const dash = (yy) => { x.save(); x.setLineDash([10, 8]); x.strokeStyle = ink; x.lineWidth = 2; x.beginPath(); x.moveTo(L + 40, yy); x.lineTo(R - 40, yy); x.stroke(); x.restore(); };
      dash(y + 178);
      x.textAlign = 'left'; x.font = mono;
      x.fillText(`DATE ${z(d.getDate())}/${z(d.getMonth() + 1)}/${d.getFullYear()}`, L + 40, y + 228); x.textAlign = 'right'; x.fillText(`TIME ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, R - 40, y + 228);
      x.textAlign = 'left'; x.fillText(p0.no ? `SHOT TPC${String(p0.no).padStart(3, '0')}` : 'SHOT #001', L + 40, y + 268); x.textAlign = 'right'; x.fillText('CAM  ALPHA', R - 40, y + 268);
      dash(y + 298); y += 330;
      for (let i = 0; i < n; i++) { await photo(x, ps[i], (W - pw) / 2, y, pw, ph, o); y += ph + 24; }
      dash(y + 10); y += 60; x.font = mono;
      for (const [a, b] of rows) { x.textAlign = 'left'; x.fillText(a, L + 40, y); x.textAlign = 'right'; x.fillText(b, R - 40, y); y += 46; }
      dash(y - 14); y += 40; x.font = 'bold 40px "Courier New", monospace'; x.textAlign = 'left'; x.fillText('TOTAL', L + 40, y); x.textAlign = 'right'; x.fillText('PRICELESS', R - 40, y);
      y += 60; x.textAlign = 'center'; x.font = mono; if (o.caption) x.fillText(o.caption.toUpperCase().slice(0, 30), W / 2, y); y += 30;
      barcode(x, W / 2 - 230, y, 460, 130, Math.round(p0.time / 1000)); y += 180;
      x.fillStyle = ink; x.font = mono; x.textAlign = 'center'; x.fillText('THANK YOU · COME AGAIN ✦', W / 2, y); x.fillText('@PHOTOGRAPHYCLUBVIT', W / 2, y + 40);
      x.textAlign = 'left'; return c;
    },
    async nowplaying(ps, o) {
      const W = 1080, H = 1920, c = canvas(W, H), x = c.getContext('2d');
      await blurBg(x, ps[0], o, W, H, 0.38);
      x.save(); x.fillStyle = 'rgba(14,14,14,.55)'; x.beginPath(); if (x.roundRect) x.roundRect(90, 330, 900, 1290, 54); else x.rect(90, 330, 900, 1290); x.fill(); x.restore();
      x.textAlign = 'center'; x.fillStyle = INK2; x.font = '800 22px "Plus Jakarta Sans", sans-serif'; spaced(x, 'NOW PLAYING', W / 2, 262, 7);
      x.font = '500 22px "Plus Jakarta Sans", sans-serif'; x.fillText('from the PhotoSummit’26 photo booth', W / 2, 296);
      x.save(); x.beginPath(); if (x.roundRect) x.roundRect(150, 390, 780, 780, 30); else x.rect(150, 390, 780, 780); x.clip();
      await photo(x, ps[0], 150, 390, 780, 780, o); x.restore();
      x.textAlign = 'left'; x.fillStyle = INK; const title = o.caption || 'Strike a Pose';
      fitFont(x, title, '800 $px "Plus Jakarta Sans", sans-serif', 58, 650); x.fillText(title, 150, 1262);
      x.fillStyle = INK2; x.font = '500 30px "Plus Jakarta Sans", sans-serif'; x.fillText('PhotoSummit’26 · The Photography Club', 150, 1312);
      heart(x, 905, 1250, 64, RED);
      x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(150, 1376, 780, 8); x.fillStyle = INK; x.fillRect(150, 1376, 780 * 0.42, 8);
      x.beginPath(); x.arc(150 + 780 * 0.42, 1380, 14, 0, Math.PI * 2); x.fill();
      x.fillStyle = INK2; x.font = '600 22px "Plus Jakarta Sans", sans-serif'; x.fillText('1:26', 150, 1424); x.textAlign = 'right'; x.fillText('-2:14', 930, 1424); x.textAlign = 'left';
      const tri = (cx, cy, s, dir) => { x.beginPath(); x.moveTo(cx - dir * s, cy - s); x.lineTo(cx + dir * s, cy); x.lineTo(cx - dir * s, cy + s); x.closePath(); x.fill(); };
      x.fillStyle = INK; tri(330, 1515, 22, -1); tri(300, 1515, 22, -1); x.fillRect(268, 1493, 7, 44);
      tri(750, 1515, 22, 1); tri(780, 1515, 22, 1); x.fillRect(805, 1493, 7, 44);
      x.beginPath(); x.arc(540, 1515, 62, 0, Math.PI * 2); x.fill(); x.fillStyle = '#141414'; x.fillRect(518, 1490, 14, 50); x.fillRect(548, 1490, 14, 50);
      x.textAlign = 'center'; x.fillStyle = INK2; x.font = '700 22px "Plus Jakarta Sans", sans-serif'; spaced(x, '@PHOTOGRAPHYCLUBVIT', W / 2, 1720, 5); x.textAlign = 'left';
      return c;
    },
    async boarding(ps, o) {
      const W = 1600, H = 760, c = canvas(W, H), x = c.getContext('2d'), p0 = ps[0], dark = darkFrame(o.frame), ink = dark ? INK : '#1d1a17', sub = dark ? INK2 : '#7a736b';
      const bg = await loadImg('/assets/texture.jpg'); cover(x, bg, 0, 0, W, H); x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, 0, W, H);
      const perf = 1200, { L0, T0 } = ticketBase(x, W, H, perf, o.frame, [RED, 76]);
      x.fillStyle = '#fff'; x.font = '800 28px "Plus Jakarta Sans", sans-serif'; spaced(x, 'BOARDING PASS', L0 + 40, T0 + 50, 8);
      x.textAlign = 'right'; spaced(x, 'PS26 AIR · ECONOMY OF VIBES', perf - 50, T0 + 50, 4); x.textAlign = 'left';
      await photo(x, p0, L0 + 40, T0 + 110, 330, 330, o);
      const lab = (k, fx, fy) => { x.fillStyle = RED; x.font = '800 16px "Plus Jakarta Sans", sans-serif'; spaced(x, k, fx, fy, 4); };
      const val = (v, fx, fy, size = 34) => { x.fillStyle = ink; x.font = `${size}px "Playfair Display", serif`; x.fillText(v, fx, fy); };
      const X0 = L0 + 410;
      lab('FROM', X0, T0 + 140); x.fillStyle = ink; x.font = '110px Anton, Impact, sans-serif'; x.fillText('VIT', X0, T0 + 250);
      x.fillStyle = sub; x.font = '600 20px "Plus Jakarta Sans", sans-serif'; x.fillText('Vellore campus', X0, T0 + 282);
      x.strokeStyle = ink; x.lineWidth = 4; x.setLineDash([8, 10]); x.beginPath(); x.moveTo(X0 + 200, T0 + 210); x.lineTo(X0 + 330, T0 + 210); x.stroke(); x.setLineDash([]);
      x.fillStyle = ink; x.beginPath(); x.moveTo(X0 + 340, T0 + 196); x.lineTo(X0 + 372, T0 + 210); x.lineTo(X0 + 340, T0 + 224); x.closePath(); x.fill();
      lab('TO', X0 + 400, T0 + 140); x.fillStyle = ink; x.font = '110px Anton, Impact, sans-serif'; x.fillText('PS26', X0 + 400, T0 + 250);
      x.fillStyle = sub; x.font = '600 20px "Plus Jakarta Sans", sans-serif'; x.fillText('PhotoSummit · Foodys', X0 + 400, T0 + 282);
      lab('PASSENGER', X0, T0 + 350); val((o.caption || 'Superstar').slice(0, 22), X0, T0 + 392, 38);
      const f2 = [['FLIGHT', 'PS 026'], ['GATE', 'FOODYS'], ['SEAT', 'A1'], ['DATE', fmtDate(p0.time)]];
      f2.forEach(([k, v], i) => { lab(k, X0 + i * 175, T0 + 455); val(v, X0 + i * 175, T0 + 495, i === 3 ? 26 : 32); });
      x.setLineDash([10, 10]); x.strokeStyle = dark ? 'rgba(244,241,236,.4)' : 'rgba(0,0,0,.3)'; x.lineWidth = 3; x.beginPath(); x.moveTo(perf, T0 + 120); x.lineTo(perf, H - 90 - 44); x.stroke(); x.setLineDash([]);
      const SX = perf + 40; lab('BOARDING PASS', SX, T0 + 140);
      x.fillStyle = ink; x.font = '58px Anton, Impact, sans-serif'; x.fillText('VIT → PS26', SX, T0 + 210);
      lab('SEAT', SX, T0 + 270); val('A1', SX, T0 + 308); lab('BOARDS', SX + 140, T0 + 270); val('5:00 PM', SX + 140, T0 + 308, 28);
      barcode(x, SX, T0 + 350, 250, 120, Math.round(p0.time / 1000));
      return c;
    },
    async calendar(ps, o) {
      const W = 1080, H = 1350, c = canvas(W, H), x = c.getContext('2d'), dark = darkFrame(o.frame), ink = dark ? INK : '#1d1a17', sub = dark ? INK2 : '#7a736b';
      paper(x, 0, 0, W, H, FRAMES[o.frame]);
      await photo(x, ps[0], 0, 0, W, 680, o);
      const d = new Date(ps[0].time), Y = d.getFullYear(), M = d.getMonth(), D = d.getDate();
      const first = (new Date(Y, M, 1).getDay() + 6) % 7, days = new Date(Y, M + 1, 0).getDate();
      x.fillStyle = o.frame === 'red' ? INK : RED; x.font = '104px Anton, Impact, sans-serif';
      x.fillText(d.toLocaleDateString('en-US', { month: 'long' }).toUpperCase(), 60, 810);
      x.fillStyle = ink; x.textAlign = 'right'; x.font = 'italic 64px "Playfair Display", serif'; x.fillText(String(Y), W - 60, 806);
      const gx = 60, cw = (W - 120) / 7, gy = 912, chh = 60;
      x.textAlign = 'center'; x.fillStyle = sub; x.font = '800 20px "Plus Jakarta Sans", sans-serif';
      'MTWTFSS'.split('').forEach((ch, i) => x.fillText(ch, gx + cw * i + cw / 2, gy));
      let cx0 = 0, cy0 = 0, lastRow = 0;
      for (let k = 1; k <= days; k++) {
        const idx = first + k - 1, r = Math.floor(idx / 7), col = idx % 7, cx = gx + cw * col + cw / 2, cy = gy + 58 + r * chh; lastRow = r;
        x.fillStyle = col === 6 ? RED : ink; x.font = `${k === D ? 800 : 500} 34px "Plus Jakarta Sans", sans-serif`; x.fillText(String(k), cx, cy);
        if (k === D) { cx0 = cx; cy0 = cy - 12; }
      }
      x.strokeStyle = RED; x.lineWidth = 6; x.lineCap = 'round';
      for (const j of [0, 4]) { x.beginPath(); x.ellipse(cx0 + j, cy0 - j / 2, 46, 34, -0.15, 0, Math.PI * 2); x.stroke(); }
      const note = '↑ ' + (o.caption || 'best day ✦'), ny = Math.min(H - 26, gy + 58 + (lastRow + 1) * chh + 22);
      x.fillStyle = RED; x.textAlign = 'center'; fitFont(x, note, '$px Caveat, cursive', 60, 520);
      x.fillText(note, Math.max(280, Math.min(W - 280, cx0)), ny);
      x.textAlign = 'left'; x.fillStyle = sub; x.font = '700 17px "Plus Jakarta Sans", sans-serif'; spaced(x, 'PHOTOSUMMIT’26  ·  @PHOTOGRAPHYCLUBVIT', 62, 852, 5);
      return c;
    },
    async pinboard(ps, o) {
      const W = 1080, H = 1920, c = canvas(W, H), x = c.getContext('2d'), n = Math.min(4, ps.length);
      x.fillStyle = '#b98a5a'; x.fillRect(0, 0, W, H);
      const r = rng(97);
      for (let i = 0; i < 9000; i++) { x.fillStyle = r() < 0.5 ? 'rgba(90,55,25,.35)' : 'rgba(235,200,150,.3)'; x.fillRect(r() * W, r() * H, 2 + r() * 4, 2 + r() * 3); }
      x.strokeStyle = '#6e4a2c'; x.lineWidth = 40; x.strokeRect(20, 20, W - 40, H - 40);
      x.save(); x.translate(540, 250); x.rotate(-2 * Math.PI / 180); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 16; x.fillStyle = '#f7f5f0'; x.fillRect(-330, -80, 660, 150); x.shadowBlur = 0;
      x.fillStyle = RED; x.textAlign = 'center'; x.font = '96px Anton, Impact, sans-serif'; x.fillText('PHOTOSUMMIT’26', 0, 35); x.restore(); pushpin(x, 540, 175, 20);
      const spots = n === 1 ? [[540, 900, 720, -3]] : n === 2 ? [[400, 760, 560, -5], [690, 1260, 560, 4]] : [[320, 620, 470, -5], [760, 760, 470, 4], [330, 1180, 470, 3], [760, 1330, 470, -4]];
      const labels = ['us ✦', 'summit night', 'vibes', dotDate(ps[0].time)];
      const fr = o.free || {}, order = [...Array(n).keys()].sort((a, b) => ((fr['card' + a] || {}).z || 0) - ((fr['card' + b] || {}).z || 0));
      for (const i of order) await instantCard(x, ps[i], ...spots[i], o, 'card' + i, labels[i], 'pin');
      x.save(); x.translate(330, 1650); x.rotate(-4 * Math.PI / 180); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 18; x.shadowOffsetY = 8;
      x.fillStyle = '#ffe27a'; x.fillRect(-170, -150, 340, 300); x.shadowColor = 'transparent';
      x.fillStyle = '#2b2522'; x.textAlign = 'center'; const lines = (o.caption || 'see you at / the booth!').split('/').map((t) => t.trim()).slice(0, 3);
      lines.forEach((ln, i) => { fitFont(x, ln, '$px Caveat, cursive', 64, 300); x.fillText(ln, 0, -40 + i * 70 - (lines.length - 2) * 30); });
      x.restore(); pushpin(x, 330, 1515, 18);
      x.textAlign = 'center'; x.fillStyle = 'rgba(40,25,12,.8)'; x.font = '800 22px "Plus Jakarta Sans", sans-serif'; spaced(x, '@PHOTOGRAPHYCLUBVIT', 800, 1820, 4); x.textAlign = 'left';
      return c;
    },
    async classic(ps, o) {
      const src = await processed(ps[0], o);
      const s = Math.min(1, 2048 / Math.max(src.width, src.height)), W = Math.round(src.width * s), H = Math.round(src.height * s);
      const c = canvas(W, H), x = c.getContext('2d');
      await photo(x, ps[0], 0, 0, W, H, { ...o, dateInset: 14 * Math.min(W, H) / 100 });
      await boothFrame(x, W, H, o.caption, o.filter === 'crimson' ? INK : RED); return c;
    },
  };
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // ---------- stickers & text (drawn over any template; movable like cards) ----------
  const STICKERS = [['heart', '♥'], ['burst', 'WOW!'], ['badge', 'PS26'], ['spark', '✦'], ['tape', '▬'],
    ...['✨', '😎', '🔥', '📸', '❤️', '🎉', '💯', '🫶', '👑', '🌸', '⭐', '😂'].map((e) => ['emoji', e])];
  const TXT_FONTS = [['script', 'Script'], ['bold', 'Bold'], ['serif', 'Serif'], ['clean', 'Clean']];
  const TXT_COLORS = ['#f4f1ec', '#151414', '#d3212c', '#ffe27a', '#ff8fa3'];
  function itemFont(it, s) {
    return it.font === 'bold' ? `${s}px Anton, Impact, sans-serif` : it.font === 'serif' ? `italic ${s}px "Playfair Display", serif`
      : it.font === 'clean' ? `800 ${s * 0.8}px "Plus Jakarta Sans", sans-serif` : `${s}px Caveat, cursive`;
  }
  function drawItems(c, o) {
    const x = c.getContext('2d'), W = c.width, H = c.height, base = Math.min(W, H);
    for (const it of st.items) {
      const f = o.free[it.id] || {}, cx = it.x * W + (f.dx || 0), cy = it.y * H + (f.dy || 0), sz = it.size * base * (f.ds || 1), rot = f.dr || 0;
      let w = sz, h = sz;
      x.save(); x.translate(cx, cy); x.rotate(rot * Math.PI / 180);
      if (it.kind === 'emoji') { x.font = `${sz}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(it.text, 0, sz * 0.05); w = h = sz * 1.15; }
      else if (it.kind === 'heart') { heart(x, 0, sz * 0.05, sz * 1.1, RED); }
      else if (it.kind === 'burst') { burst(x, 0, 0, sz * 0.55, 'WOW!'); w = h = sz * 1.1; }
      else if (it.kind === 'badge') { roundSticker(x, 0, 0, sz * 0.5, 'PS26', 'LIVE BOOTH'); }
      else if (it.kind === 'spark') { x.beginPath(); const r = sz / 2; x.moveTo(0, -r); x.quadraticCurveTo(r * 0.12, -r * 0.12, r, 0); x.quadraticCurveTo(r * 0.12, r * 0.12, 0, r); x.quadraticCurveTo(-r * 0.12, r * 0.12, -r, 0); x.quadraticCurveTo(-r * 0.12, -r * 0.12, 0, -r);
        x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = sz * 0.08; x.fill(); }
      else if (it.kind === 'tape') { tape(x, 0, 0, sz * 1.5, sz * 0.36, 0, 'rgba(211,33,44,.6)'); w = sz * 1.5; h = sz * 0.45; }
      else if (it.kind === 'text') {
        x.font = itemFont(it, sz); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = it.color;
        x.shadowColor = it.color === '#151414' ? 'rgba(255,255,255,.4)' : 'rgba(0,0,0,.45)'; x.shadowBlur = sz * 0.1;
        x.fillText(it.text, 0, 0); w = x.measureText(it.text).width + sz * 0.2; h = sz * 1.05;
      }
      x.restore(); x.textAlign = 'left'; x.textBaseline = 'alphabetic';
      o.hits.push({ kind: 'card', id: it.id, cx, cy, w, h, rot });
    }
  }
  // one-tap looks = filter + tone presets
  const LOOKS = [
    ['clean', 'Clean', 'none', 1, { contrast: 8, sat: 6, sh: 12 }],
    ['glow', 'Soft glow', 'none', 1, { bright: 8, contrast: -10, hi: 15, fade: 22, warm: 8 }],
    ['golden', 'Golden hour', 'warm', 0.8, { warm: 25, sat: 10, vig: 25 }],
    ['moody', 'Moody', 'film', 0.7, { contrast: 15, bright: -8, sat: -20, sh: -15, vig: 45 }],
    ['film98', "Film '98", 'film', 1, { grain: 45, fade: 25, warm: 10 }],
    ['pastel', 'Pastel', 'fade', 0.6, { bright: 10, sat: -15, tint: -8, fade: 30 }],
    ['cinema', 'Cinema', 'cool', 0.5, { contrast: 20, warm: 12, sh: -10, tint: 6, vig: 30 }],
    ['bwdrama', 'B&W drama', 'noir', 1, { contrast: 20, grain: 30, vig: 40 }],
    ['crimsonpop', 'Crimson pop', 'crimson', 0.85, { contrast: 10, grain: 20 }],
    ['y2kflash', 'Y2K flash', 'vivid', 0.8, { bright: 12, hi: 20, contrast: 10, grain: 25 }, true],
  ];
  function applyLook(id) {
    const L = LOOKS.find((l) => l[0] === id); if (!L) return;
    st.look = id; st.filter = L[2]; st.amount = L[3]; st.adj = { ...zeroAdj(), ...L[4] }; if (L[5]) st.date = true;
    root.querySelector('#stAmt').value = Math.round(st.amount * 100); sync(); draw('full');
  }
  // any layout → 9:16 story (blurred backdrop, centred result, tag line)
  function storyWrap(c) {
    if (Math.abs(c.width / c.height - 9 / 16) < 0.03) return c;
    const W = 1080, H = 1920, s2 = canvas(W, H), x = s2.getContext('2d');
    const t = canvas(27, 48), m = canvas(180, 320); cover(t.getContext('2d'), c, 0, 0, 27, 48); m.getContext('2d').drawImage(t, 0, 0, 180, 320);
    x.imageSmoothingQuality = 'high'; x.drawImage(m, 0, 0, W, H); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, W, H);
    const k = Math.min(960 / c.width, 1420 / c.height), dw = c.width * k, dh = c.height * k, dx = (W - dw) / 2, dy = (H - dh) / 2 - 50;
    x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 50; x.shadowOffsetY = 18; x.drawImage(c, dx, dy, dw, dh); x.restore();
    x.fillStyle = INK; x.textAlign = 'center'; x.font = '800 24px "Plus Jakarta Sans", sans-serif'; spaced(x, '@PHOTOGRAPHYCLUBVIT  ·  PHOTOSUMMIT’26', W / 2, Math.min(H - 220, dy + dh + 90), 5);
    x.textAlign = 'left'; return s2;
  }
  const TAG = '@photographyclubvit';
  async function shareStoryCanvas(c, name) {
    try { navigator.clipboard?.writeText(TAG); } catch {}
    const sc = storyWrap(c), b = await new Promise((r) => sc.toBlob(r, 'image/jpeg', 0.92)), file = new File([b], name, { type: 'image/jpeg' });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], text: TAG + ' #PhotoSummit26' }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'cancel'; }
    }
    const url = URL.createObjectURL(b), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    return 'saved';
  }
  // gallery lightbox: one photo straight to a story
  async function shareStory(p) {
    try { navigator.clipboard?.writeText(TAG); } catch {}
    const im = await loadImg(p.web), c = canvas(im.naturalWidth, im.naturalHeight); c.getContext('2d').drawImage(im, 0, 0);
    return shareStoryCanvas(c, `PhotoSummit26_story_${p.name.replace(/\.[^.]+$/, '')}.jpg`);
  }

  // ---------- UI ----------
  const st = {
    photos: [], cur: 0, layout: 'polaroid', filter: 'none', amount: 1, caption: '', frame: 'white',
    date: false, tab: 'layout', adj: zeroAdj(), geo: {}, free: {}, items: [], look: null, txtFont: 'script', txtColor: '#f4f1ec',
  };
  let itemSeq = 0;
  let root, stage, busy, rendering = 0, last = null, lastQ = 'full', fullTimer;
  const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const canShare = (() => { try { return !!navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] }); } catch { return false; } })();

  function build() {
    root = el(`<div class="st" role="dialog" aria-modal="true" aria-label="Studio">
      <div class="st-bar"><div><div class="t">STUDIO</div><div class="s" id="stSub"></div></div><span class="grow"></span><button class="st-x" id="stClose" aria-label="Close">✕</button></div>
      <div class="st-stage" id="stStage"><span class="st-busy" id="stBusy">Rendering</span><div class="st-selbox" id="stSel" hidden></div><div class="st-hint" id="stHint"></div></div>
      <div class="st-panel">
        <div class="st-order" id="stOrder" hidden>
          <button class="st-mv" id="stLeft" aria-label="Move selected photo earlier">◀</button>
          <span class="st-ord-txt" id="stOrdTxt"></span>
          <button class="st-mv" id="stRight" aria-label="Move selected photo later">▶</button>
        </div>
        <div class="st-photos" id="stPhotos"></div>
        <div class="st-tabs" role="tablist">
          <button class="st-tab" role="tab" data-tab="layout">Layout</button><button class="st-tab" role="tab" data-tab="filter">Filter</button><button class="st-tab" role="tab" data-tab="adjust">Adjust</button><button class="st-tab" role="tab" data-tab="stickers">Stickers</button><button class="st-tab" role="tab" data-tab="edit">Edit</button>
        </div>
        <div class="st-pane" data-pane="layout"><div class="st-chips" id="stLayouts"></div></div>
        <div class="st-pane" data-pane="stickers">
          <div class="st-stk" id="stStickers"></div>
          <div class="st-row"><input type="text" id="stTxt" maxlength="40" placeholder="Type text to add…" autocomplete="off"><button class="st-tg" id="stAddTxt" aria-pressed="true">+ Text</button></div>
          <div class="st-row"><span class="st-lbl">Font</span><span id="stFonts" style="display:flex;gap:6px;flex-wrap:wrap"></span></div>
          <div class="st-row"><span class="st-lbl">Colour</span><span id="stColors" style="display:flex;gap:10px"></span><button class="st-tg" id="stDelItem">Remove selected</button></div>
        </div>
        <div class="st-pane" data-pane="filter"><div class="st-h"><span>One-tap looks</span></div><div class="st-chips" id="stLooks"></div><div class="st-h"><span>Filters</span></div><div class="st-chips" id="stFilters"></div>
          <div class="st-row"><label for="stAmt">Intensity</label><input type="range" id="stAmt" min="0" max="100" value="100"></div></div>
        <div class="st-pane" data-pane="edit">
          <div class="st-row"><label for="stCap">Caption</label><input type="text" id="stCap" maxlength="40" placeholder="Write something…" autocomplete="off"></div>
          <div class="st-row"><span class="st-lbl">Frame</span><span id="stFrames" style="display:flex;gap:10px"></span></div>
          <div class="st-row"><span class="st-lbl">Extras</span><button class="st-tg" id="stDate">Date stamp</button><button class="st-tg" id="stResetPos">Reset positions</button></div>
        </div>
        <div class="st-pane st-adj" data-pane="adjust">
          <div class="st-h"><span>Light &amp; colour</span><button class="st-reset" id="stAdjReset">Reset</button></div>
          <div id="stTones"></div>
          <div class="st-h"><span>Crop · <b id="stGeoWho">this photo</b></span><button class="st-reset" id="stGeoReset">Reset</button></div>
          <div id="stGeos"></div>
        </div>
      </div>
      <div class="st-foot"><button class="st-btn sec" id="stSave">↓ Save</button><button class="st-btn sec" id="stStory">Story ↗</button><button class="st-btn pri" id="stShare">Share ↗</button></div>
    </div>`);
    document.body.appendChild(root);
    stage = root.querySelector('#stStage'); busy = root.querySelector('#stBusy');
    root.querySelector('#stClose').onclick = () => history.state?.studio ? history.back() : close();
    root.querySelectorAll('.st-tab').forEach((b) => b.onclick = () => { st.tab = b.dataset.tab; sync(); });
    root.querySelector('#stLayouts').append(...LAYOUTS.map((l) => {
      const b = el(`<button class="st-chip" data-v="${l.id}"><span class="i"><svg viewBox="0 0 40 40">${l.icon}</svg></span>${l.name}</button>`);
      b.onclick = () => { st.layout = l.id; sync(); draw(); }; return b;
    }));
    root.querySelector('#stFilters').append(...FILTERS.map(([id, name]) => {
      const b = el(`<button class="st-chip" data-v="${id}"><span class="i"></span>${name}</button>`);
      b.onclick = () => { st.filter = id; st.look = null; sync(); draw(); }; return b;
    }));
    root.querySelector('#stLooks').append(...LOOKS.map(([id, name]) => {
      const b = el(`<button class="st-chip" data-v="${id}"><span class="i"></span>${name}</button>`);
      b.onclick = () => applyLook(id); return b;
    }));
    // stickers + text
    const addItem = (it) => { it.id = 'it' + (++itemSeq); it.x = 0.5 + (Math.random() - 0.5) * 0.2; it.y = 0.42 + (Math.random() - 0.5) * 0.2; st.items.push(it); selId = it.id; draw('full'); flashHint('Drag it · pinch to resize · twist to rotate'); };
    root.querySelector('#stStickers').append(...STICKERS.map(([kind, g]) => {
      const b = el(`<button class="st-sk" aria-label="Add ${kind === 'emoji' ? g : kind} sticker">${esc(g)}</button>`);
      if (kind !== 'emoji') b.classList.add('k-' + kind);
      b.onclick = () => addItem({ kind, text: g, size: kind === 'emoji' ? 0.15 : kind === 'badge' ? 0.22 : kind === 'burst' ? 0.24 : kind === 'tape' ? 0.2 : 0.16 });
      return b;
    }));
    root.querySelector('#stFonts').append(...TXT_FONTS.map(([k, n]) => {
      const b = el(`<button class="st-tg" data-v="${k}">${n}</button>`);
      b.onclick = () => { st.txtFont = k; const it = selItem(); if (it?.kind === 'text') { it.font = k; draw('full'); } sync(); }; return b;
    }));
    root.querySelector('#stColors').append(...TXT_COLORS.map((col) => {
      const b = el(`<button class="st-sw" data-v="${col}" style="background:${col}" aria-label="Text colour"></button>`);
      b.onclick = () => { st.txtColor = col; const it = selItem(); if (it?.kind === 'text') { it.color = col; draw('full'); } sync(); }; return b;
    }));
    const txt = root.querySelector('#stTxt');
    const addText = () => { const v = txt.value.trim(); if (!v) { txt.focus(); return; } addItem({ kind: 'text', text: v, font: st.txtFont, color: st.txtColor, size: 0.09 }); txt.value = ''; };
    root.querySelector('#stAddTxt').onclick = addText; txt.onkeydown = (e) => { if (e.key === 'Enter') addText(); };
    root.querySelector('#stDelItem').onclick = () => { const it = selItem(); if (!it) { flashHint('Tap a sticker or text on the picture first'); return; } st.items = st.items.filter((i) => i !== it); selId = null; draw('full'); };
    root.querySelector('#stFrames').append(...Object.entries(FRAMES).map(([k, v]) => {
      const b = el(`<button class="st-sw" data-v="${k}" title="${k}" style="background:${v}"></button>`);
      b.onclick = () => { st.frame = k; sync(); draw(); }; return b;
    }));
    const amt = root.querySelector('#stAmt'); amt.oninput = () => { st.amount = amt.value / 100; draw(); };
    const slider = (k, label, min, isGeo) => {
      const r = el(`<div class="st-row st-sl"><label>${label}</label><input type="range" min="${min}" max="100" value="0" step="1" data-k="${k}" data-geo="${isGeo ? 1 : 0}"><output>0</output></div>`);
      const inp = r.querySelector('input'), out = r.querySelector('output');
      const set = (v) => {
        if (isGeo) { const n = st.photos[st.cur].name; (st.geo[n] ||= zeroGeo())[k] = v; } else st.adj[k] = v;
        out.textContent = v > 0 && min < 0 ? '+' + v : v;
      };
      inp.oninput = () => { set(Number(inp.value)); if (!isGeo) st.look = null; draw('fast'); };
      inp.onchange = () => draw('full');
      r.querySelector('label').ondblclick = () => { inp.value = 0; set(0); draw('full'); };
      return r;
    };
    root.querySelector('#stTones').append(...TONES.map(([k, n, min = -100]) => slider(k, n, min, false)));
    root.querySelector('#stGeos').append(...GEOS.map(([k, n, min = -100]) => slider(k, n, min, true)));
    root.querySelector('#stAdjReset').onclick = () => { st.adj = zeroAdj(); syncSliders(); draw('full'); };
    root.querySelector('#stGeoReset').onclick = () => { delete st.geo[st.photos[st.cur].name]; syncSliders(); draw('full'); };
    const cap = root.querySelector('#stCap'); cap.oninput = () => { st.caption = cap.value.trim(); draw(); };
    root.querySelector('#stDate').onclick = () => { st.date = !st.date; sync(); draw(); };
    root.querySelector('#stResetPos').onclick = () => { st.free[st.layout] = {}; st.geo = {}; selId = null; syncSliders(); draw('full'); };
    bindGestures();
    root.querySelector('#stLeft').onclick = () => move(-1);
    root.querySelector('#stRight').onclick = () => move(1);
    root.querySelector('#stSave').onclick = save;
    root.querySelector('#stStory').onclick = async () => {
      flashHint('Tag @photographyclubvit — copied! Paste it on your story');
      const r = await shareStoryCanvas(await finalCanvas(), fileName().replace('.jpg', '_story.jpg'));
      if (r === 'saved') flashHint('Saved story image · post it & tag @photographyclubvit');
    };
    const sh = root.querySelector('#stShare'); if (!canShare) sh.hidden = true; sh.onclick = share;
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) root.querySelector('#stClose').click(); });
    addEventListener('popstate', () => { if (isOpen()) close(); });
  }

  const layout = () => LAYOUTS.find((l) => l.id === st.layout);
  function used() { return st.photos.slice(0, layout().max); }
  function renderRow() {
    const row = root.querySelector('#stPhotos'); row.innerHTML = '';
    root.querySelector('#stOrder').hidden = st.photos.length < 2;
    if (st.photos.length < 2) return;
    st.photos.forEach((p, i) => {
      const b = el(`<button class="st-ph" style="background-image:url('${esc(p.thumb)}')" aria-label="Photo ${i + 1}"><b></b></button>`);
      b.onclick = () => { st.cur = i; sync(); filterPreviews(); };
      row.appendChild(b);
    });
  }
  function move(dir) {
    const j = st.cur + dir;
    if (j < 0 || j >= st.photos.length) return;
    [st.photos[st.cur], st.photos[j]] = [st.photos[j], st.photos[st.cur]];
    st.cur = j; renderRow(); sync(); draw();
    root.querySelectorAll('.st-ph')[j]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function sync() {
    root.querySelectorAll('.st-tab').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === st.tab));
    root.querySelectorAll('.st-pane').forEach((p) => p.classList.toggle('on', p.dataset.pane === st.tab));
    root.querySelectorAll('#stLayouts .st-chip').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === st.layout));
    root.querySelectorAll('#stFilters .st-chip').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === st.filter));
    root.querySelectorAll('#stLooks .st-chip').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === st.look));
    root.querySelectorAll('#stFonts .st-tg').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === (selItem()?.font || st.txtFont)));
    root.querySelectorAll('#stColors .st-sw').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === (selItem()?.color || st.txtColor)));
    root.querySelectorAll('#stFrames .st-sw').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === st.frame));
    root.querySelector('#stDate').setAttribute('aria-pressed', st.date);
    syncSliders();
    const u = used(), names = new Set(u.map((p) => p.name));
    root.querySelector('#stSub').textContent = `${layout().name} · ${u.length} photo${u.length > 1 ? 's' : ''}`;
    root.querySelector('#stHint').textContent = ['story', 'memories', 'scrapbook'].includes(st.layout)
      ? 'Drag to move · pinch to resize · twist to rotate'
      : 'Drag a photo to reframe · pinch to zoom';
    root.querySelectorAll('.st-ph').forEach((b, i) => {
      b.classList.toggle('cur', i === st.cur); b.classList.toggle('used', names.has(st.photos[i].name));
      b.querySelector('b').textContent = i < u.length ? i + 1 : '–';
    });
    if (st.photos.length > 1) {
      const max = layout().max, inUse = st.cur < u.length;
      root.querySelector('#stOrdTxt').innerHTML = max === 1
        ? `<b>${layout().name}</b> uses the first photo · move one to the front`
        : inUse ? `Photo in <b>slot ${st.cur + 1}</b> of ${u.length} · ◀ ▶ to rearrange` : `<b>Not in this layout</b> (${max} max) · move it into the first ${max}`;
      root.querySelector('#stLeft').disabled = st.cur === 0;
      root.querySelector('#stRight').disabled = st.cur === st.photos.length - 1;
    }
  }
  function syncSliders() {
    const g = st.geo[st.photos[st.cur].name] || zeroGeo();
    root.querySelector('#stGeoWho').textContent = st.photos.length > 1 ? `photo ${st.cur + 1} · tap another above` : 'this photo';
    root.querySelectorAll('.st-sl input').forEach((inp) => {
      const k = inp.dataset.k, v = inp.dataset.geo === '1' ? g[k] : (st.adj[k] ?? 0);
      inp.value = v; inp.nextElementSibling.textContent = v > 0 && Number(inp.min) < 0 ? '+' + v : v;
    });
  }
  let fpToken = 0;
  // ---------- direct manipulation on the preview ----------
  let hits = [], selId = null, zTop = 10;
  const selItem = () => st.items.find((i) => i.id === selId);
  function flashHint(msg) { const h = root.querySelector('#stHint'); h.textContent = msg; h.classList.add('warn'); clearTimeout(h._t); h._t = setTimeout(() => { h.classList.remove('warn'); sync(); }, 2600); }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function vmap() {                       // canvas → screen mapping (canvas is object-fit: contain)
    const r = last.getBoundingClientRect(), s = Math.min(r.width / last.width, r.height / last.height);
    return { s, ox: r.left + (r.width - last.width * s) / 2, oy: r.top + (r.height - last.height * s) / 2 };
  }
  function toCanvas(e) { const v = vmap(); return { x: (e.clientX - v.ox) / v.s, y: (e.clientY - v.oy) / v.s }; }
  function hitAt(pt) {
    for (let i = hits.length - 1; i >= 0; i--) {
      const h = hits[i];
      if (h.kind === 'card') {
        const a = -h.rot * Math.PI / 180, dx = pt.x - h.cx, dy = pt.y - h.cy;
        const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
        if (Math.abs(lx) <= h.w / 2 && Math.abs(ly) <= h.h / 2) return h;
      } else if (pt.x >= h.x - 12 && pt.x <= h.x + h.w + 12 && pt.y >= h.y - 12 && pt.y <= h.y + h.h + 12) return h;
    }
    return null;
  }
  function showSel() {
    const box = root.querySelector('#stSel'), h = selId && hits.find((x) => x.id === selId);
    if (!h || !last) { box.hidden = true; return; }
    const v = vmap(), sr = stage.getBoundingClientRect();
    const w = h.w * v.s, ht = h.h * v.s;
    const cx = (h.kind === 'card' ? h.cx : h.x + h.w / 2) * v.s + v.ox - sr.left, cy = (h.kind === 'card' ? h.cy : h.y + h.h / 2) * v.s + v.oy - sr.top;
    Object.assign(box.style, { width: w + 'px', height: ht + 'px', left: cx - w / 2 + 'px', top: cy - ht / 2 + 'px', transform: `rotate(${h.rot || 0}deg)` });
    box.hidden = false;
  }
  function select(h) {
    selId = h ? h.id : null;
    if (h && /^it/.test(h.id)) { const it = selItem(); if (it?.kind === 'text') { st.txtFont = it.font; st.txtColor = it.color; } sync(); }
    if (h && h.name) {
      const i = st.photos.findIndex((p) => p.name === h.name);
      if (i >= 0 && i !== st.cur) { st.cur = i; sync(); filterPreviews(); }
    }
    showSel();
  }
  const ptrs = new Map(); let gest = null;
  function snapshot() {                   // (re)anchor the gesture on the current values
    if (!gest) return;
    const h = gest.h, pts = [...ptrs.values()];
    if (h.kind === 'photo') gest.base = { ...(st.geo[h.name] ||= zeroGeo()) };
    else gest.base = { dx: 0, dy: 0, ds: 1, dr: 0, ...(st.free[st.layout][h.id] ||= {}) };
    gest.p0 = pts[0];
    if (pts.length > 1) {
      gest.d0 = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      gest.a0 = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
      gest.m0 = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
    }
  }
  function applyGesture() {
    const h = gest.h, b = gest.base, pts = [...ptrs.values()];
    let dx, dy, scale = 1, turn = 0;
    if (pts.length > 1) {
      const m = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      dx = m.x - gest.m0.x; dy = m.y - gest.m0.y;
      scale = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) / gest.d0;
      turn = (Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) - gest.a0) * 180 / Math.PI;
    } else { dx = pts[0].x - gest.p0.x; dy = pts[0].y - gest.p0.y; }
    if (h.kind === 'photo') {
      const g = st.geo[h.name];
      g.zoom = clamp(Math.round(b.zoom + (scale - 1) * 120), 0, 100);
      if (pts.length === 1 && h.ex <= 1 && h.ey <= 1 && Math.hypot(dx, dy) > 20) {   // nothing to move yet
        const hint = root.querySelector('#stHint'); hint.textContent = 'Pinch to zoom in first, then drag'; hint.classList.add('warn');
        clearTimeout(hint._t); hint._t = setTimeout(() => { hint.classList.remove('warn'); sync(); }, 1800);
      }
      if (h.ex > 1) g.px = clamp(Math.round(b.px - dx / h.ex * 100), -100, 100);
      if (h.ey > 1) g.py = clamp(Math.round(b.py - dy / h.ey * 100), -100, 100);
      syncSliders();
    } else {
      const f = st.free[st.layout][h.id];
      f.dx = b.dx + dx; f.dy = b.dy + dy;
      if (h.kind === 'card') { f.ds = clamp(b.ds * scale, 0.4, 2.2); f.dr = b.dr + turn; }
    }
    draw('fast');
  }
  function bindGestures() {
    stage.addEventListener('pointerdown', (e) => {
      if (!last || e.target.closest('.st-busy')) return;
      stage.setPointerCapture(e.pointerId);
      ptrs.set(e.pointerId, toCanvas(e));
      if (ptrs.size === 1) {
        const h = hitAt(ptrs.get(e.pointerId));
        select(h);
        if (!h) { gest = null; return; }
        if (h.kind === 'card' && !/^it/.test(h.id)) (st.free[st.layout][h.id] ||= {}).z = ++zTop;     // bring to front
        gest = { h }; snapshot();
      } else snapshot();
      e.preventDefault();
    });
    stage.addEventListener('pointermove', (e) => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, toCanvas(e));
      if (gest) applyGesture();
    });
    const end = (e) => {
      if (!ptrs.delete(e.pointerId)) return;
      if (gest && ptrs.size) snapshot();
      if (!ptrs.size && gest) { gest = null; draw('full'); }
    };
    stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
    stage.addEventListener('wheel', (e) => {        // desktop: wheel = zoom photo / resize card
      if (!last) return;
      const h = hitAt(toCanvas(e)); if (!h || h.kind === 'text') return;
      e.preventDefault(); select(h);
      const k = e.deltaY < 0 ? 1 : -1;
      if (h.kind === 'photo') { const g = (st.geo[h.name] ||= zeroGeo()); g.zoom = clamp(g.zoom + k * 6, 0, 100); syncSliders(); }
      else { const f = (st.free[st.layout][h.id] ||= {}); f.ds = clamp((f.ds || 1) * (k > 0 ? 1.05 : 0.95), 0.4, 2.2); }
      draw('fast');
    }, { passive: false });
    addEventListener('resize', showSel);
  }
  async function filterPreviews() {
    const token = ++fpToken, p = st.photos[st.cur]; let im;
    root.querySelectorAll('#stFilters .st-chip .i').forEach((i) => { i.style.backgroundImage = ''; });
    try { im = await loadImg(p.thumb); } catch { return; }
    if (token !== fpToken || !isOpen()) return;
    for (const b of root.querySelectorAll('#stFilters .st-chip')) {
      const c = filterCanvas(im, b.dataset.v, 1, 140), sq = canvas(132, 132);
      cover(sq.getContext('2d'), c, 0, 0, 132, 132);
      b.querySelector('.i').style.backgroundImage = `url(${sq.toDataURL('image/jpeg', 0.8)})`;
    }
    for (const b of root.querySelectorAll('#stLooks .st-chip')) {
      const L = LOOKS.find((l) => l[0] === b.dataset.v), c = filterCanvas(im, L[2], L[3], 140, { ...zeroAdj(), ...L[4] }), sq = canvas(132, 132);
      cover(sq.getContext('2d'), c, 0, 0, 132, 132);
      b.querySelector('.i').style.backgroundImage = `url(${sq.toDataURL('image/jpeg', 0.8)})`;
    }
  }
  // draw('fast') = low-res preview while a slider moves; a full-quality render follows when it settles
  let queued = null;
  function draw(q = 'full') {
    clearTimeout(fullTimer);
    if (q === 'fast') fullTimer = setTimeout(() => draw('full'), 450);
    const was = queued; queued = q === 'full' || was === 'full' ? 'full' : 'fast';
    if (was) return;
    requestAnimationFrame(() => { const qq = queued; queued = null; renderNow(qq); });
  }
  async function renderNow(q) {
    const token = ++rendering; busy.classList.add('on');
    try {
      await Promise.all(['104px Caveat', '40px Anton', '700 20px "Plus Jakarta Sans"', '500 20px "Plus Jakarta Sans"', '800 20px "Plus Jakarta Sans"', 'italic 40px "Playfair Display"', '600 40px "Playfair Display"', '40px "Playfair Display"'].map((f) => document.fonts?.load(f)));
      const o = { ...st, maxEdge: q === 'fast' ? 900 : 1700, hits: [], free: (st.free[st.layout] ||= {}) };
      const c = await T[st.layout](used(), o);
      if (st.items.length) drawItems(c, o);
      if (token !== rendering) return null;
      stage.querySelector('canvas')?.remove(); stage.prepend(c); last = c; lastQ = q; hits = o.hits; showSel();
      return c;
    } catch (e) { console.error(e); return null; }
    finally { if (token === rendering) busy.classList.remove('on'); }
  }
  async function finalCanvas() { clearTimeout(fullTimer); if (lastQ !== 'full' || !last) await renderNow('full'); return last; }
  const fileName = () => `PhotoSummit26_${st.layout}_${(st.photos[st.cur].name || 'photo').replace(/\.[^.]+$/, '').replace(/^PS26_/, '').slice(-24)}.jpg`;
  const blob = async () => { const c = await finalCanvas(); return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92)); };
  async function save() {
    const b = await blob(), url = URL.createObjectURL(b), a = document.createElement('a');
    a.href = url; a.download = fileName(); document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  async function share() {
    try { await navigator.share({ files: [new File([await blob()], fileName(), { type: 'image/jpeg' })], title: "PhotoSummit'26" }); }
    catch (e) { if (e.name !== 'AbortError') save(); }
  }
  function isOpen() { return !!root && root.classList.contains('open'); }
  function close() { rendering++; fpToken++; clearTimeout(fullTimer); root.classList.remove('open'); document.body.style.overflow = ''; }
  function open(photos, start = 0) {
    if (!photos?.length) return;
    if (!root) build();
    const list = photos.slice(0, 12), first = list.splice(Math.min(start, list.length - 1), 1)[0];
    st.photos = [first, ...list]; st.cur = 0;
    st.free = {}; st.items = []; selId = null;                       // fresh positions + stickers per session
    rendering++; clearTimeout(fullTimer); queued = null;            // cancel renders of the previous session
    stage.querySelector('canvas')?.remove(); last = null; lastQ = 'full';
    if (st.photos.length > 1 && st.layout === 'polaroid') st.layout = st.photos.length >= 3 ? 'strip' : 'story';
    renderRow();
    root.classList.add('open'); document.body.style.overflow = 'hidden';
    history.pushState({ studio: 1 }, '');
    sync(); filterPreviews(); draw();
  }
  window.Studio = { open, isOpen, shareStory };
})();
