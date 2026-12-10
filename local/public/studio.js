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
  function filterCanvas(src, id, amount, maxEdge) {
    const s = Math.min(1, maxEdge / Math.max(src.width, src.height));
    const c = document.createElement('canvas'); c.width = Math.round(src.width * s); c.height = Math.round(src.height * s);
    const x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height);
    if (id !== 'none' && amount > 0) {
      const img = x.getImageData(0, 0, c.width, c.height), d = img.data, f = FX[id];
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2], o = f(r, g, b);
        d[i] = r + (o[0] - r) * amount; d[i + 1] = g + (o[1] - g) * amount; d[i + 2] = b + (o[2] - b) * amount;
      }
      x.putImageData(img, 0, 0);
    }
    return c;
  }

  // ---------- assets ----------
  const imgCache = new Map();
  function loadImg(url) {
    if (!imgCache.has(url)) imgCache.set(url, new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = url; }));
    return imgCache.get(url);
  }
  const procCache = new Map();
  async function processed(p, filter, amount) {
    const k = `${p.name}|${filter}|${amount}`;
    if (!procCache.has(k)) {
      if (procCache.size > 14) procCache.delete(procCache.keys().next().value);
      procCache.set(k, loadImg(p.clean || p.web).then((im) => filterCanvas(im, filter, amount, 1700)));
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
  async function photo(ctx, p, x, y, w, h, o) {
    const src = await processed(p, o.filter, o.amount);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    cover(ctx, src, x, y, w, h, o.pos);
    if (o.grain) { ctx.globalAlpha = 0.22; ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = ctx.createPattern(noiseTile(), 'repeat'); ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    if (o.vignette) {
      const g = ctx.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.3, x + w / 2, y + h / 2, Math.hypot(w, h) / 2);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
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
  async function polaroidCard(ctx, p, cx, cy, width, rot, o) {
    // wide instant-film card: 3:2 photo window (all booth photos are landscape)
    const b = width * 0.045, pw = width - 2 * b, ph = pw * 2 / 3, hgt = b + ph + width * 0.15;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot * Math.PI / 180);
    ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = width * 0.06; ctx.shadowOffsetY = width * 0.025;
    ctx.fillStyle = FRAMES[o.frame]; ctx.fillRect(-width / 2, -hgt / 2, width, hgt); ctx.shadowColor = 'transparent';
    paper(ctx, -width / 2, -hgt / 2, width, hgt, FRAMES[o.frame]);
    await photo(ctx, p, -width / 2 + b, -hgt / 2 + b, pw, ph, o);
    ctx.restore();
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
      x.fillStyle = RED; fitFont(x, 'PHOTOSUMMIT’26', '$px Anton, Impact, sans-serif', 136, 912); x.fillText('PHOTOSUMMIT’26', 84, 380);
      const spots = n === 1 ? [[540, 1040, 900, -3]] : n === 2 ? [[515, 830, 820, -5], [565, 1290, 820, 4]] : [[505, 735, 680, -6], [580, 1065, 680, 5], [515, 1395, 680, -2]];
      for (let i = 0; i < n; i++) await polaroidCard(x, ps[i], ...spots[i], o);
      x.textAlign = 'center';
      if (o.caption) { x.fillStyle = INK; x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 14; fitFont(x, o.caption, '$px Caveat, cursive', 92, 900); x.fillText(o.caption, W / 2, 1725); x.shadowBlur = 0; }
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
    async classic(ps, o) {
      const src = await processed(ps[0], o.filter, o.amount);
      const s = Math.min(1, 2048 / Math.max(src.width, src.height)), W = Math.round(src.width * s), H = Math.round(src.height * s);
      const c = canvas(W, H), x = c.getContext('2d');
      await photo(x, ps[0], 0, 0, W, H, { ...o, pos: 0.5, dateInset: 14 * Math.min(W, H) / 100 });
      await boothFrame(x, W, H, o.caption, o.filter === 'crimson' ? INK : RED); return c;
    },
  };
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // ---------- UI ----------
  const st = {
    photos: [], cur: 0, layout: 'polaroid', filter: 'none', amount: 1, caption: '', frame: 'white',
    date: false, grain: false, vignette: false, pos: 0.5, tab: 'layout',
  };
  let root, stage, busy, rendering = 0, last = null;
  const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const canShare = (() => { try { return !!navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] }); } catch { return false; } })();

  function build() {
    root = el(`<div class="st" role="dialog" aria-modal="true" aria-label="Studio">
      <div class="st-bar"><div><div class="t">STUDIO</div><div class="s" id="stSub"></div></div><span class="grow"></span><button class="st-x" id="stClose" aria-label="Close">✕</button></div>
      <div class="st-stage" id="stStage"><span class="st-busy" id="stBusy">Rendering</span></div>
      <div class="st-panel">
        <div class="st-photos" id="stPhotos"></div>
        <div class="st-tabs" role="tablist">
          <button class="st-tab" role="tab" data-tab="layout">Layout</button><button class="st-tab" role="tab" data-tab="filter">Filter</button><button class="st-tab" role="tab" data-tab="edit">Edit</button>
        </div>
        <div class="st-pane" data-pane="layout"><div class="st-chips" id="stLayouts"></div></div>
        <div class="st-pane" data-pane="filter"><div class="st-chips" id="stFilters"></div>
          <div class="st-row"><label for="stAmt">Intensity</label><input type="range" id="stAmt" min="0" max="100" value="100"></div></div>
        <div class="st-pane" data-pane="edit">
          <div class="st-row"><label for="stCap">Caption</label><input type="text" id="stCap" maxlength="40" placeholder="Write something…" autocomplete="off"></div>
          <div class="st-row"><span class="st-lbl">Frame</span><span id="stFrames" style="display:flex;gap:10px"></span></div>
          <div class="st-row"><label for="stPos">Crop</label><input type="range" id="stPos" min="0" max="100" value="50"></div>
          <div class="st-row"><span class="st-lbl">Extras</span><button class="st-tg" id="stDate">Date stamp</button><button class="st-tg" id="stGrain">Grain</button><button class="st-tg" id="stVig">Vignette</button></div>
        </div>
      </div>
      <div class="st-foot"><button class="st-btn sec" id="stSave">↓ Save</button><button class="st-btn pri" id="stShare">Share ↗</button></div>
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
      b.onclick = () => { st.filter = id; sync(); draw(); }; return b;
    }));
    root.querySelector('#stFrames').append(...Object.entries(FRAMES).map(([k, v]) => {
      const b = el(`<button class="st-sw" data-v="${k}" title="${k}" style="background:${v}"></button>`);
      b.onclick = () => { st.frame = k; sync(); draw(); }; return b;
    }));
    const amt = root.querySelector('#stAmt'); amt.oninput = () => { st.amount = amt.value / 100; draw(); };
    const pos = root.querySelector('#stPos'); pos.oninput = () => { st.pos = pos.value / 100; draw(); };
    const cap = root.querySelector('#stCap'); cap.oninput = () => { st.caption = cap.value.trim(); draw(); };
    for (const [id, k] of [['stDate', 'date'], ['stGrain', 'grain'], ['stVig', 'vignette']]) root.querySelector('#' + id).onclick = () => { st[k] = !st[k]; sync(); draw(); };
    root.querySelector('#stSave').onclick = save;
    const sh = root.querySelector('#stShare'); if (!canShare) sh.hidden = true; sh.onclick = share;
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) root.querySelector('#stClose').click(); });
    addEventListener('popstate', () => { if (isOpen()) close(); });
  }

  const layout = () => LAYOUTS.find((l) => l.id === st.layout);
  function used() { const ps = [st.photos[st.cur], ...st.photos.filter((_, i) => i !== st.cur)]; return ps.slice(0, layout().max); }
  function sync() {
    root.querySelectorAll('.st-tab').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === st.tab));
    root.querySelectorAll('.st-pane').forEach((p) => p.classList.toggle('on', p.dataset.pane === st.tab));
    root.querySelectorAll('#stLayouts .st-chip').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === st.layout));
    root.querySelectorAll('#stFilters .st-chip').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === st.filter));
    root.querySelectorAll('#stFrames .st-sw').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === st.frame));
    root.querySelector('#stDate').setAttribute('aria-pressed', st.date);
    root.querySelector('#stGrain').setAttribute('aria-pressed', st.grain);
    root.querySelector('#stVig').setAttribute('aria-pressed', st.vignette);
    const u = used(), names = new Set(u.map((p) => p.name));
    root.querySelector('#stSub').textContent = `${layout().name} · ${u.length} photo${u.length > 1 ? 's' : ''}`;
    root.querySelectorAll('.st-ph').forEach((b, i) => {
      b.classList.toggle('cur', i === st.cur); b.classList.toggle('used', names.has(st.photos[i].name));
      const k = u.findIndex((p) => p.name === st.photos[i].name); b.querySelector('b').textContent = k >= 0 && u.length > 1 ? k + 1 : '';
      b.querySelector('b').hidden = !(k >= 0 && u.length > 1);
    });
  }
  async function filterPreviews() {
    const p = st.photos[st.cur]; let im;
    try { im = await loadImg(p.thumb); } catch { return; }
    for (const b of root.querySelectorAll('#stFilters .st-chip')) {
      const c = filterCanvas(im, b.dataset.v, 1, 140), sq = canvas(132, 132);
      cover(sq.getContext('2d'), c, 0, 0, 132, 132);
      b.querySelector('.i').style.backgroundImage = `url(${sq.toDataURL('image/jpeg', 0.8)})`;
    }
  }
  let queued = false;
  function draw() {
    if (queued) return; queued = true;
    requestAnimationFrame(async () => {
      queued = false; const token = ++rendering; busy.classList.add('on');
      try {
        await Promise.all(['104px Caveat', '40px Anton', '700 20px "Plus Jakarta Sans"'].map((f) => document.fonts?.load(f)));
        const c = await T[st.layout](used(), st);
        if (token !== rendering) return;
        stage.querySelector('canvas')?.remove(); stage.prepend(c); last = c;
      } catch (e) { console.error(e); }
      finally { if (token === rendering) busy.classList.remove('on'); }
    });
  }
  const fileName = () => `PhotoSummit26_${st.layout}_${(st.photos[st.cur].name || 'photo').replace(/\.[^.]+$/, '').replace(/^PS26_/, '').slice(-24)}.jpg`;
  const blob = () => new Promise((r) => last.toBlob(r, 'image/jpeg', 0.92));
  async function save() {
    if (!last) return;
    const b = await blob(), url = URL.createObjectURL(b), a = document.createElement('a');
    a.href = url; a.download = fileName(); document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  async function share() {
    if (!last) return;
    try { await navigator.share({ files: [new File([await blob()], fileName(), { type: 'image/jpeg' })], title: "PhotoSummit'26" }); }
    catch (e) { if (e.name !== 'AbortError') save(); }
  }
  function isOpen() { return !!root && root.classList.contains('open'); }
  function close() { root.classList.remove('open'); document.body.style.overflow = ''; }
  function open(photos, start = 0) {
    if (!photos?.length) return;
    if (!root) build();
    st.photos = photos.slice(0, 12); st.cur = Math.min(start, st.photos.length - 1);
    if (st.photos.length > 1 && st.layout === 'polaroid') st.layout = st.photos.length >= 3 ? 'strip' : 'story';
    const row = root.querySelector('#stPhotos'); row.innerHTML = '';
    if (st.photos.length > 1) st.photos.forEach((p, i) => {
      const b = el(`<button class="st-ph" style="background-image:url('${esc(p.thumb)}')" aria-label="Photo ${i + 1}"><b></b></button>`);
      b.onclick = () => { st.cur = i; sync(); filterPreviews(); draw(); }; row.appendChild(b);
    });
    root.classList.add('open'); document.body.style.overflow = 'hidden';
    history.pushState({ studio: 1 }, '');
    sync(); filterPreviews(); draw();
  }
  window.Studio = { open, isOpen };
})();
