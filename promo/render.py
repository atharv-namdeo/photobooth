# Renders promo HTML to print PDF / PNG with headless Chrome.  python render.py
import subprocess, pathlib, sys
CH = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
here = pathlib.Path(__file__).resolve().parent
def run(*args):
    subprocess.run([CH, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--virtual-time-budget=12000", *args],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=120)
url = lambda f: (here / f).as_uri()
jobs = sys.argv[1:] or ["poster", "story"]
if "poster" in jobs:
    run("--no-pdf-header-footer", f"--print-to-pdf={here / 'PhotoSummit26_Booth_Poster_A3.pdf'}", url("poster.html"))
    run("--window-size=1123,1587", "--force-device-scale-factor=3.125", f"--screenshot={here / 'PhotoSummit26_Booth_Poster_A3_300dpi.png'}", url("poster.html"))
if "story" in jobs:
    run("--window-size=1080,1920", "--force-device-scale-factor=1", f"--screenshot={here / 'PhotoSummit26_Story.png'}", url("story.html"))
print("done")
