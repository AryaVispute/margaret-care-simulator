"""Shared set-up: a visible Chromium window that records console errors."""
import os
from contextlib import contextmanager
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE_URL = os.environ["BASE_URL"]
SCREENSHOTS = Path(__file__).parent / "screenshots"


@contextmanager
def open_page(width=1280, height=800):
    SCREENSHOTS.mkdir(exist_ok=True)
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=False, slow_mo=300)
        page = browser.new_page(viewport={"width": width, "height": height})
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("response", lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400 else None)
        yield page
        browser.close()
    assert not errors, f"Browser errors: {errors}"
