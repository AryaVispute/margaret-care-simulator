"""The whole journey with the keyboard only: no mouse, no taps."""
from playwright.sync_api import expect

from helpers import BASE_URL, open_page
from practice_page import heading
from voice_page import FAKE_MIC, phase

NAME = "() => { const e = document.activeElement; return e.getAttribute('aria-label') || e.labels?.[0]?.innerText || e.innerText || '' }"
RING = """() => { const s = getComputedStyle(document.activeElement);
  return s.boxShadow !== 'none' || (s.outlineStyle !== 'none' && s.outlineWidth !== '0px') }"""


def tab_to(page, name):
    for _ in range(25):
        page.keyboard.press("Tab")
        if page.evaluate(NAME).strip() == name:
            assert page.evaluate(RING), f"Nothing shows that “{name}” has the keyboard focus"
            return
    raise AssertionError(f"The Tab key never reached “{name}”")


def press(page, name, key="Enter"):
    tab_to(page, name)
    page.keyboard.press(key)


with open_page(init=FAKE_MIC) as page:
    page.goto(BASE_URL)
    page.wait_for_load_state("networkidle")
    press(page, "Start practice")
    heading(page, "Before you start")
    press(page, "Next")
    expect(page.get_by_text("She has the right to say no.")).to_be_visible()
    press(page, "Next")
    press(page, "Turn on my microphone")
    expect(page.get_by_text("I can hear you.")).to_be_visible()
    press(page, "Save an anonymous transcript to help improve this tool", "Space")
    press(page, "Meet Margaret")
    phase(page, "ready")
    expect(page.locator("h1[tabindex]:visible")).to_be_focused()

    page.keyboard.down("Space")
    phase(page, "listening")
    page.wait_for_timeout(1000)
    page.keyboard.up("Space")
    phase(page, "speaking")
    phase(page, "ready")

    press(page, "Type")
    tab_to(page, "What you say to Margaret")
    page.keyboard.type("Would you like tea or a chat first? It's up to you.")
    page.keyboard.press("Enter")
    phase(page, "speaking")
    phase(page, "ready")
    press(page, "End session")
    heading(page, "Your feedback")
    press(page, "Delete my saved data")
    press(page, "Yes, delete it")
    expect(page.get_by_text("Your saved data has been deleted.")).to_be_focused()
    press(page, "Practise again")
    heading(page, "Before you start")
    print("PASS whole journey with the keyboard only")
