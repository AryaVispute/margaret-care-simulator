"""Shared set-up: a visible Chromium window that records console errors."""
import os
from contextlib import contextmanager
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE_URL = os.environ["BASE_URL"]
SCREENSHOTS = Path(__file__).parent / "screenshots"


@contextmanager
def open_page(width=1280, height=800, args=(), allow=(), init=None, engine="chromium", **context):
    """`allow` lists text of browser errors that the test causes on purpose."""
    SCREENSHOTS.mkdir(exist_ok=True)
    errors = []
    with sync_playwright() as p:
        browser = getattr(p, engine).launch(headless=False, slow_mo=300, args=list(args))
        page = browser.new_page(viewport={"width": width, "height": height}, **context)
        if init:
            page.add_init_script(init)
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("response", lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400 else None)
        yield page
        browser.close()
    errors = [e for e in errors if not any(a in e for a in allow)]
    assert not errors, f"Browser errors: {errors}"


def ask(page, path, body, method="POST", base=BASE_URL, **headers):
    """Call an API the way our own page does, which includes the Origin header."""
    return page.request.fetch(base + path, method=method, data=body, headers={"Origin": base, **headers})
