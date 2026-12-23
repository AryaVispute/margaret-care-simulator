"""The main journey in WebKit, the engine inside Safari."""
from playwright.sync_api import expect

from helpers import SCREENSHOTS, open_page
from practice_page import briefing, button, heading, say
from voice_page import FAKE_MIC, hold, phase

with open_page(init=FAKE_MIC, engine="webkit") as page:
    recordings = []
    page.on("request", lambda r: recordings.append(r.headers.get("content-type")) if "/api/stt" in r.url else None)
    print("records:", page.evaluate("['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].filter((t) => MediaRecorder.isTypeSupported(t))"))
    # Older iPhones can only record MP4, so make this browser do the same.
    page.add_init_script("MediaRecorder.isTypeSupported = (type) => type === 'audio/mp4'")
    briefing(page, tick=True)
    phase(page, "ready")
    hold(page, 1500)
    phase(page, "speaking")
    phase(page, "ready")
    assert recordings and recordings[0].startswith("audio/mp4"), recordings
    button(page, "Type").click()
    say(page, "That's okay, it's up to you. Would you like tea or a chat first?")
    page.screenshot(path=SCREENSHOTS / "safari-talk.png")
    button(page, "End session").click()
    heading(page, "Your feedback")
    button(page, "Delete my saved data").click()
    button(page, "Yes, delete it").click()
    expect(page.get_by_text("Your saved data has been deleted.")).to_be_visible()
    button(page, "Practise again").click()
    briefing(page, mic=False)
    button(page, "Pause / I need help").click()
    heading(page, "It's okay to stop")
    print("PASS main journey in Safari's engine, recording", recordings[0])
