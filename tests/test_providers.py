"""Each AI and voice service failing, using the real AI code with pretend services."""
import json
import os
import time

os.environ["BASE_URL"] = os.environ["PROVIDER_URL"]

from playwright.sync_api import expect

from helpers import BASE_URL, SCREENSHOTS, ask, open_page
from practice_page import briefing, button, heading, say
from voice_page import FAKE_MIC, hold, phase

CONTROL = SCREENSHOTS / "providers.json"
KIND = "Good morning, how are you today? There is no rush at all, take your time."


def broken(**how):
    CONTROL.write_text(json.dumps(how))


SCREENSHOTS.mkdir(exist_ok=True)
broken()
with open_page(allow=["503"], init=FAKE_MIC) as page:
    turn = {"history": [], "message": KIND, "trust": 40}
    models = lambda reply: {u["task"]: u["model"] for u in reply.json()["usage"]}

    # This server was started with MOCK_AI=true, but it is a production server
    used = models(ask(page, "/api/chat", turn))
    assert used == {"distress": "openai/gpt-oss-20b", "margaret": "gemini-3.1-flash-lite"}, used
    print("PASS a production server ignores MOCK_AI")

    for how in ["error", "limit", "hang"]:
        broken(gemini=how)
        started = time.monotonic()
        used = models(ask(page, "/api/chat", turn))
        assert used["margaret"] == "openai/gpt-oss-120b", used
        assert time.monotonic() - started < 12, "The backup took too long"
    print("PASS Gemini failing: Groq answers instead")

    broken(groq="error")
    assert ask(page, "/api/chat", turn).json()["type"] == "margaret", "Keywords stand in for the AI check"
    assert ask(page, "/api/chat", {**turn, "message": "I want to hurt myself"}).json()["urgent"]
    print("PASS Groq failing: Margaret still answers and distress is still caught")

    # The student's view: voice fails, then everything fails
    broken()
    briefing(page)
    phase(page, "ready", 20000)
    hold(page)
    expect(page.get_by_test_id("notice")).to_contain_text("You can also type")
    say(page, KIND)
    say(page, "Would you like a warm drink first, or a quiet chat with me?")
    print("PASS Deepgram failing: typing and the browser's voice take over")

    broken(gemini="error", groq="error", deepgram="error")
    say(page, "Shall I come back later, Margaret?", wait=False)
    expect(page.get_by_test_id("notice")).to_contain_text("Margaret can't answer right now")
    expect(page.get_by_label("What you say to Margaret")).to_have_value("Shall I come back later, Margaret?")
    button(page, "End session").click()
    expect(page.get_by_test_id("notice")).to_contain_text("Feedback isn't ready yet")
    button(page, "End session").click()
    heading(page, "Your feedback")
    expect(page.get_by_test_id("simple-note")).to_contain_text("simple summary without scores")
    expect(page.get_by_test_id("went-well")).to_contain_text(KIND)
    page.screenshot(path=SCREENSHOTS / "feedback-simple.png", full_page=True)
    print("PASS everything failing: words are kept, and a simple summary is shown")

    button(page, "Practise again").click()
    briefing(page, mic=False)
    say(page, "I can't cope with this, I'm crying.", wait=False)
    heading(page, "It's okay to stop")
    print("PASS everything failing: distress still stops the role-play")
