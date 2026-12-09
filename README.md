# PhotoSummit'26 · Photo Booth

A deployed website that turns **any laptop** into the booth:

- **`/booth`**: operator page (Chrome/Edge). Live camera, shutter, countdown, poster frame, QR code. Every shot is saved **full quality into a folder on that laptop**, and a web copy + thumbnail is uploaded to the gallery.
- **`/`**: public gallery (the QR points here). Live updates, grouped by time, full-size download.

```
camera ─USB─► laptop browser (/booth) ──► chosen folder on laptop (full-res originals)
                                      └─► Vercel API ─► Supabase Storage ─► phones (/)
```

The booth also **watches its folder**: any JPG/PNG/WebP that appears there (e.g. from Sony Imaging Edge / Lightroom tethering) gets uploaded too. Failed uploads retry automatically (offline-safe; the folder is the source of truth).

## Event-day use (any laptop)
1. Open `https://<your-site>/booth` in **Chrome or Edge**, enter the **booth key**.
2. Click **Choose** under *Laptop folder* and pick or create a folder (e.g. `Pictures\PhotoSummit26`).
3. Allow camera access, pick the camera, go fullscreen (`F`).
4. Shoot with **Space / Enter / presenter clicker**. Keep the status chip **green (Synced)**.

Remove a bad shot from the public gallery with ✕ on the recent strip (the laptop copy stays).

## Camera options
- **USB webcam mode / HDMI capture card**: pick it in the Camera list.
- **Full-res tethering**: set the tether software's save folder to the same folder you picked on /booth.

## Setup (once)
1. Create a free Supabase project → copy **Project URL** and **service_role / secret key** into `.env` (see `.env.example`).
2. `npm install && npm run setup` creates the public `photobooth` bucket.
3. Deploy to Vercel and add env vars `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `BOOTH_KEY` (optional `PUBLIC_URL`, `SUPABASE_BUCKET`).

Local dev: `npm run dev` → http://localhost:3000 (booth at /booth).

Free-tier budget (Supabase): 1 GB storage, ~5 GB egress. Each shot is stored as ~1 MB web + ~80 KB thumb, so ~800 shots fit, and phones load thumbnails only until someone opens or saves a photo.
