"""Render site/og.png, the 1200x630 link preview (Open Graph, X): the live page's field and mark, dark.

Run from the repo root with Playwright's Chromium:  python3 tools/og.py
"""
import subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

site = Path(__file__).resolve().parent.parent / "site"
server = subprocess.Popen([sys.executable, "-m", "http.server", "8799"], cwd=site,
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1200, "height": 630}, color_scheme="dark")
        page.goto("http://localhost:8799/")
        page.wait_for_timeout(1500)
        # only the field and the mark, the mark centred
        page.add_style_tag(content="""
          main > *:not(#logo), footer, .theme, .dockbar { display: none !important; }
          #logo { transform: none !important; left: 50% !important; top: 50% !important;
                  width: 900px !important; translate: -50% -52%; }""")
        page.wait_for_timeout(2500)
        page.screenshot(path=str(site / "og.png"))
        browser.close()
finally:
    server.kill()
print(site / "og.png")
