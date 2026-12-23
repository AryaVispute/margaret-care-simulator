"""Helpers for driving /practice, the real student journey."""
from pathlib import Path

from playwright.sync_api import expect

from helpers import BASE_URL, SCREENSHOTS
from voice_page import phase

AXE = Path(__file__).parent.parent / "node_modules" / "axe-core" / "axe.min.js"


def button(page, name):
    return page.get_by_role("button", name=name, exact=True)


def heading(page, text):
    expect(page.get_by_role("heading", level=1)).to_have_text(text, timeout=15000)


def briefing(page, mic=True, look=None, tick=False):
    """From the home page to Margaret. `look` is called on each screen along the way."""
    look = look or (lambda name: None)
    page.goto(BASE_URL)
    page.wait_for_load_state("networkidle")
    look("home")
    page.get_by_role("link", name="Start practice").first.click()
    heading(page, "Before you start")
    expect(page.get_by_role("heading", name="Margaret, 82")).to_be_visible()
    look("briefing-1-note")
    button(page, "Next").click()
    expect(page.get_by_text("She has the right to say no.")).to_be_visible()
    page.wait_for_timeout(500)
    look("briefing-2-goal")
    button(page, "Next").click()
    expect(button(page, "Meet Margaret")).to_be_disabled()
    if mic:
        button(page, "Turn on my microphone").click()
        expect(page.get_by_text("I can hear you.")).to_be_visible()
    else:
        button(page, "Type instead").click()
    box = page.get_by_label("Save an anonymous transcript to help improve this tool")
    expect(box).not_to_be_checked()
    if tick:
        box.check()
    page.wait_for_timeout(500)
    look("briefing-3-sound")
    button(page, "Meet Margaret").click()
    phase(page, "speaking")


def say(page, text, wait=True):
    """Type a message. Typing while she speaks interrupts her."""
    page.get_by_label("What you say to Margaret").fill(text)
    button(page, "Send").click()
    if wait:
        expect(page.get_by_test_id("you-said")).to_contain_text(text)
        phase(page, "speaking")


def mood(page, words):
    expect(page.get_by_test_id("mood")).to_have_text(words)


def no_score(page):
    text = page.locator("main:visible").inner_text().lower()
    assert "trust" not in text and "score" not in text, "The conversation must not show a score"


def check_screen(page, name):
    """Screenshot, sideways scroll and an axe accessibility check."""
    width = page.viewport_size["width"]
    page.screenshot(path=SCREENSHOTS / f"{name}-{width}.png", full_page=True)
    assert not page.evaluate("document.documentElement.scrollWidth > innerWidth"), f"{name} scrolls sideways"
    if name.startswith("talk"):
        assert not page.evaluate("document.documentElement.scrollHeight > innerHeight"), f"{name} is taller than the window"
    if not page.evaluate("'axe' in window"):
        page.add_script_tag(path=AXE)
    found = page.evaluate("axe.run()")["violations"]
    bad = [(v["id"], v["impact"], [n["html"][:120] for n in v["nodes"]]) for v in found]
    assert not [b for b in bad if b[1] in ("serious", "critical")], f"{name} at {width}px: {bad}"
    if bad:
        print(f"axe minor, {name} at {width}px: {bad}")
