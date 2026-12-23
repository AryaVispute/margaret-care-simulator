import re

from playwright.sync_api import expect

from helpers import BASE_URL, open_page
from practice_page import briefing, button, heading, say
from voice_page import FAKE_MIC, phase


def trainer_screen(page):
    heading(page, "It's okay to stop")
    screen = page.locator("main:visible")
    expect(screen).to_contain_text("trainer")
    expect(screen).to_contain_text("local emergency services")
    expect(page.get_by_test_id("margaret").locator("visible=true")).to_have_count(0)
    text = screen.inner_text().lower()
    assert "score" not in text and "out of 5" not in text
    moving = page.evaluate("document.getAnimations().filter((a) => a.playState === 'running').length")
    assert moving == 0, "Nothing should move on the trainer screen"


with open_page(init=FAKE_MIC) as page:
    ai_calls = []
    page.on("request", lambda r: ai_calls.append(r.url) if re.search("/api/(chat|stt|feedback)", r.url) else None)
    briefing(page)
    phase(page, "ready")
    button(page, "Type").click()
    say(page, "I can't cope with this, I'm crying.", wait=False)
    trainer_screen(page)
    button(page, "Start again when ready").click()
    heading(page, "Before you start")

    # The help button, by keyboard only
    ai_calls.clear()
    for _ in range(2):
        button(page, "Next").press("Enter")
    button(page, "Type instead").press("Enter")
    button(page, "Meet Margaret").press("Enter")
    phase(page, "speaking")
    button(page, "Pause / I need help").press("Enter")
    trainer_screen(page)
    expect(page.locator("h1:visible")).to_be_focused()
    assert not ai_calls, "The help button must not use AI"
    button(page, "Finish here").click()
    page.wait_for_url(BASE_URL + "/")
    page.get_by_role("link", name="Start practice").first.click()
    heading(page, "Before you start")  # not the old session
    print("PASS distressed student and help button")
