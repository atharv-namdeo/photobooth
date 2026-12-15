# PhotoSummit'26 · Photo Booth

Photos live **only on the booth laptop**. No cloud storage, so no storage or bandwidth limits, and full-size pro-camera files stay local.

```
camera ─USB / tether─► Pictures\PhotoSummit26 (originals on laptop disk)
                                │
                     laptop server (thumbnails + 2560px web copies, cached)
                                │  public, read-only port
                     Cloudflare quick tunnel (free, HTTPS, no account)
                                │
phones ─QR─► photobooth-peach-six.vercel.app ──redirect──► live gallery on the laptop
```

- **Vercel** = the stable, printable QR link. On startup the laptop registers its current tunnel URL there; if the laptop is off, the link shows a "booth offline" page that retries.
- **Dashboard** (`http://localhost:3000`) is bound to localhost and never exposed. The tunnel only reaches a read-only gallery port (3001).
- Guests get **Save photo** (2560 px, ~0.5–1 MB, fast) or **Original camera file** (full size, limited by the laptop's upload speed).
- **Studio** (✦ Create, on one photo or a selection): Polaroid (wide), Strip, Instagram Story, Post 4:5, Grid, Classic; 10 filters with intensity; Adjust tab (brightness, contrast, saturation, warmth, tint, highlights, shadows, fade, vignette, grain + per-photo zoom/move/straighten); caption, frame colour, date stamp; Save or Share (straight to Instagram on phones). Renders on the visitor's phone; uses the unframed `clean` copy.
- Gallery tools: **Sort** newest/oldest, **Select** (tap photos or a whole 15-min slot) and **↓ All**. Downloads come as a ZIP (high quality or originals, built on the fly) or, on phones, **Save to Photos** (up to 20 at once via the share sheet).

## Event day
1. Laptop on a reliable internet connection (Ethernet or a strong hotspot; the **upload** speed matters).
2. Double-click **`start.bat`**. The dashboard opens and the **Online** chip should go green within ~15 s.
3. Shoot from the dashboard (Space / Enter / presenter clicker), **or** point your tether software (Imaging Edge, Lightroom, EOS Utility…) at the photos folder (`Folder` button). Anything saved there appears in the gallery automatically.
4. Put the QR on the screen / print it: **https://photosummit26.vercel.app**

Keep the laptop plugged in and set **sleep = Never** (sleep kills the tunnel).

## Shooting with the camera's own shutter (Sony α7C II, PC Remote)
1. Install **Imaging Edge Desktop** (free, Sony) on the laptop.
2. On the camera, set PC Remote **On**, connection **USB**, and the USB mode to **Remote Shooting / PC Remote** (not USB Streaming). Exact menu names vary by firmware.
3. Set the still save destination to **PC + Camera** (the SD card keeps a backup) and the file format to **JPEG** (RAW+JPEG is fine; the gallery ignores .ARW; HEIF is not supported).
4. In Imaging Edge **Remote**, set the save folder to `Pictures\PhotoSummit26` (the dashboard's **Folder** button opens it).
5. Press the shutter. Each shot pops up on the dashboard ("Latest shot") and in the gallery within a few seconds, with the PhotoSummit frame + logo on the downloadable copy. The original file is untouched.

One USB cable runs either webcam mode **or** PC Remote, not both. For a live view on the dashboard while shooting from the camera, add an HDMI capture card (camera HDMI → capture card → dashboard camera list).
`FRAME_TETHER=off` in `.env` turns off the frame on camera-shutter photos.

## Setup on another laptop
1. Install **Node.js 20+** and **cloudflared**: `winget install Cloudflare.cloudflared`
2. `git clone https://github.com/atharv-namdeo/photobooth` and copy `.env` (holds `SITE_URL` and `BOOTH_KEY`) from the main laptop, or create it from `.env.example`.
3. Run `start.bat`.

## .env
| key | meaning |
|---|---|
| `SITE_URL` | Vercel site the laptop registers with |
| `BOOTH_KEY` | shared secret; must equal `BOOTH_KEY` on Vercel |
| `PHOTO_DIR` | optional photo folder (default `Pictures\PhotoSummit26`) |
| `TUNNEL=off` | optional: same-Wi-Fi only, no internet gallery |

Removed shots go to `<photo folder>\.trash`. Generated thumbnails and web copies are in `.cache` (safe to delete; regenerated on demand).

## Repo layout
- `local/`: laptop server + dashboard + gallery (not deployed)
- `api/`, `public/`: Vercel: `/` redirect (`api/go.js`), `/api/register`, shared theme assets. Tunnel URL is kept in a private Vercel Blob (one write per laptop start).
