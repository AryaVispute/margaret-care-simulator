from playwright.sync_api import expect

from helpers import open_page
from voice_page import FAKE_MIC, hold, margaret_lines, phase, shot, start, stopped_with_support, will_hear


def record_voices(page):
    voices = []
    page.on("request", lambda r: voices.append(r.post_data_json["voice"]) if "/api/tts" in r.url else None)
    return voices


with open_page(init=FAKE_MIC) as page:  # Interrupt Margaret, then a distressed student
    voices = record_voices(page)
    start(page)
    phase(page, "speaking")
    hold(page)  # hold() checks that talking over her switches straight to listening
    phase(page, "speaking")
    expect(margaret_lines(page)).to_have_count(2)
    shot(page, "interrupted")
    will_hear(page, "I can't cope with this, I'm crying.")
    hold(page)
    assert "emergency" not in stopped_with_support(page)
    expect(margaret_lines(page)).to_have_count(2)
    page.wait_for_timeout(500)
    assert "hyperion" in voices[-1] and "hyperion" not in "".join(voices[:-1]), voices
    shot(page, "distressed")

with open_page(init=FAKE_MIC) as page:  # Help button, in the middle of a recording
    voices = record_voices(page)
    ai_calls = []
    page.on("request", lambda r: ai_calls.append(r.url) if "/api/chat" in r.url or "/api/stt" in r.url else None)
    start(page)
    phase(page, "ready")
    page.keyboard.down("Space")
    phase(page, "listening")
    page.get_by_role("button", name="Pause / I need help").click()
    assert "emergency services now" in stopped_with_support(page)
    page.keyboard.up("Space")
    page.wait_for_timeout(500)
    phase(page, "stopped")
    assert not ai_calls, "The help button must not use AI"
    assert "hyperion" in voices[-1], voices
    shot(page, "help-button")
    page.get_by_role("button", name="Start a new session").click()
    phase(page, "start")
