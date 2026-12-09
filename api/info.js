// GET /api/info — gallery URL + QR SVG for the booth screen; with x-booth-key header also reports keyOk.
import QRCode from 'qrcode';
import { send, checkKey, configured } from './_lib.js';

export default async function handler(req, res) {
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || (/^(localhost|127\.)/.test(host) ? 'http' : 'https');
  const galleryUrl = (process.env.PUBLIC_URL || `${proto}://${host}`).replace(/\/$/, '') + '/';
  const qr = await QRCode.toString(galleryUrl, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#0b0b0b', light: '#ffffff' } });
  send(res, 200, { galleryUrl, qr, configured: configured(), keyOk: req.headers['x-booth-key'] ? checkKey(req) : undefined });
}
