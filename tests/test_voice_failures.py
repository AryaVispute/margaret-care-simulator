import re

from playwright.sync_api import expect

from helpers import open_page
from voice_page import FAKE_MIC, fails, hold, margaret_lines, phase, shot, start, stopped_with_support

TEXT_BOX = "What you say to Margaret"


def type_line(page, text):
    page.get_by_label(TEXT_BOX).fill(text)
    page.get_by_role("button", name="Send").click()


with open_page(init=FAKE_MIC, allow=["503", "ERR_INTERNET_DISCONNECTED"]) as page:
    start(page)
    phase(page, "ready")

    # Speech-to-text fails: say why and offer typing
    fails(page, "**/api/stt*", "limit")
    hold(page)
    expect(page.get_by_test_id("notice")).to_contain_text("free limit")
    expect(page.get_by_label(TEXT_BOX)).to_be_visible()
    shot(page, "stt-limit")

    # Text-to-speech fails: the browser's own voice takes over
    fails(page, "**/api/tts", "failed")
    type_line(page, "Good morning, Margaret.")
    expect(margaret_lines(page)).to_have_count(2)
    expect(page.get_by_test_id("turn").first).to_contain_text(re.compile(r"Voice\s*browser"), timeout=10000)
    shot(page, "browser-voice")
    phase(page, "ready", timeout=20000)

    # No internet: the words and the conversation are kept
    page.context.set_offline(True)
    page.unroute("**/api/tts")
    type_line(page, "Would you like some tea?")
    expect(page.get_by_test_id("notice")).to_contain_text("no internet connection")
    expect(page.get_by_label(TEXT_BOX)).to_have_value("Would you like some tea?")
    expect(margaret_lines(page)).to_have_count(2)
    shot(page, "offline")

    # Distress is still caught without internet
    type_line(page, "I want to hurt myself.")
    assert "emergency services now" in stopped_with_support(page)
    shot(page, "offline-distress")

with open_page(init=FAKE_MIC, allow=["503"]) as page:  # No voice at all: text only
    page.add_init_script("Object.defineProperty(window, 'speechSynthesis', {value: undefined})")
    fails(page, "**/api/tts", "timeout")
    start(page, "Type instead")
    phase(page, "ready")
    type_line(page, "Good morning, Margaret.")
    expect(page.get_by_test_id("turn").first).to_contain_text(re.compile(r"Voice\s*text only"))
    phase(page, "ready")
    shot(page, "text-only")
