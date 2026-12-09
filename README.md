# PhotoSummit'26 · Photo Booth

Laptop dashboard drives the camera → every shot is saved to `photos/` → guests scan the QR and grab their pics live on their phones.

## Run (event day)
1. Connect the laptop and guests to the **same Wi-Fi/hotspot**.
2. Double-click `start.bat` (or `npm start`). Allow Node through Windows Firewall (**Private networks**) on first run.
3. Dashboard opens at http://localhost:3000. Allow camera access, pick the camera, and put the QR on screen.

| Page | Who | What |
|---|---|---|
| `http://localhost:3000` | Operator (laptop only) | Live viewfinder, shutter, countdown, QR, recent shots, remove bad shots |
| `http://<laptop-ip>:3000/gallery` | Everyone (QR) | Live gallery, grouped by 15-min slots, full-res download |

Shoot: **Space / Enter / presenter clicker**. `F` fullscreen, `G` thirds grid.

## Camera options
- **USB webcam mode / capture card** (Sony Imaging Edge Webcam, HDMI→USB capture): pick it in the Camera list. Captures at the stream resolution (up to 4K).
- **Tethered full-res shooting** (Imaging Edge Remote, Lightroom tether, etc.): point the tether software's save folder at `photos/` (or set `PHOTO_DIR`). Any JPG/PNG/WebP that lands there shows up in the gallery automatically.

## Config (env vars)
- `PORT` (default 3000)
- `PHOTO_DIR` save folder (default `./photos`)
- `PUBLIC_URL` override the QR link, e.g. a tunnel URL if the venue Wi-Fi blocks device-to-device traffic

Removed shots go to `photos/.trash` (not deleted). Thumbnails/previews are cached in `photos/.cache`.
