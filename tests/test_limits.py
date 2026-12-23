"""Daily limits. Mock AI, but with limits on like the real site. Uses up its own server's limits."""
import os
from concurrent.futures import ThreadPoolExecutor
import json
import urllib.error
import urllib.request

os.environ["BASE_URL"] = os.environ["LIMIT_URL"]

from playwright.sync_api import expect

from helpers import BASE_URL, SCREENSHOTS, ask, open_page
from practice_page import briefing, button, heading, say

HELLO = [{"speaker": "student", "text": "Hello"}]
TURN = {"history": [], "message": "Hello", "trust": 40}


def use_up(path, body, visitor, times):
    """Quick direct calls, as if this visitor had already practised a lot today."""
    def one(_):
        headers = {"Content-Type": "application/json", "Origin": BASE_URL, "X-Forwarded-For": visitor}
        try:
            return urllib.request.urlopen(
                urllib.request.Request(BASE_URL + path, json.dumps(body).encode(), headers), timeout=10).status
        except urllib.error.HTTPError as error:
            return error.code
    with ThreadPoolExecutor(8) as pool:
        return list(pool.map(one, range(times)))


# 25 turns in one session
student = [{"speaker": "student", "text": "Hello"}, {"speaker": "margaret", "text": "Hello, dear."}] * 25
with open_page(allow=["429"], extra_http_headers={"X-Forwarded-For": "203.0.113.1"}) as page:
    full = ask(page, "/api/chat", {**TURN, "history": student})
    assert full.status == 429 and "25 turns" in full.json()["error"], full.text()
    calm = ask(page, "/api/chat", {**TURN, "history": student, "message": "I want to hurt myself"})
    assert calm.json()["type"] == "support", "Distress must work after the last turn"
    print("PASS 25 turns is the most for one session")

    # One visitor's daily limit, reached in the middle of a talk
    briefing(page, mic=False)
    say(page, "Hello Margaret, how are you today? Take your time.")
    say(page, "Would you like tea or a chat first? It's up to you.")
    codes = use_up("/api/chat", TURN, "203.0.113.1", 60)
    assert codes.count(200) == 48 and codes.count(429) == 12, codes  # 50 a day, and 2 were used above
    say(page, "Shall we look at your roses?", wait=False)
    expect(page.get_by_test_id("notice")).to_contain_text("That's all the free practice for today")
    page.screenshot(path=SCREENSHOTS / "limit-reached.png")
    button(page, "End session").click()
    heading(page, "Your feedback")
    expect(page.get_by_test_id("feedback-consent")).to_contain_text("out of 5")
    print("PASS daily limit: a kind message, and full feedback on what was done")

    # Another visitor is not affected
    other = use_up("/api/chat", TURN, "203.0.113.2", 1)
    assert other == [200], other

    # Now every limit for the whole app is used up
    for visitor in ["203.0.113.3", "203.0.113.4"]:
        use_up("/api/chat", TURN, visitor, 50)
        use_up("/api/feedback", {"history": HELLO}, visitor, 25)
    for visitor in ["203.0.113.3", "203.0.113.4", "203.0.113.5"]:
        use_up("/api/tts", {"text": "Hello", "voice": "aura-2-athena-en"}, visitor, 90)
    for path, body in [("/api/chat", TURN), ("/api/feedback", {"history": HELLO}), ("/api/tts", {"text": "Hi", "voice": "aura-2-athena-en"})]:
        assert use_up(path, body, "203.0.113.99", 1) == [429], f"{path} still answered after the daily total"
    print("PASS daily total for the whole app")

with open_page(allow=["429"], extra_http_headers={"X-Forwarded-For": "203.0.113.50"}) as page:
    briefing(page, mic=False)
    say(page, "Hello Margaret.", wait=False)
    expect(page.get_by_test_id("notice")).to_contain_text("That's all the free practice for today")
    say(page, "I want to hurt myself.", wait=False)
    heading(page, "It's okay to stop")
    expect(page.get_by_test_id("trainer-message")).to_contain_text("emergency services now")
    button(page, "Start again when ready").click()
    briefing(page, mic=False)
    button(page, "Pause / I need help").click()
    heading(page, "It's okay to stop")
    print("PASS distress check and help button with every limit reached")
