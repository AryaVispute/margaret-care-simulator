"""Distress keeps no details, even with the box ticked. Stopping early never keeps the words."""
from playwright.sync_api import expect

from helpers import BASE_URL, open_page
from practice_page import briefing, button, heading, say

with open_page() as page:
    sent = []
    page.on("request", lambda r: sent.append(r.post_data_json) if r.url.endswith("/api/sessions") else None)
    saved = lambda: page.request.get(f"{BASE_URL}/api/dev/saved")

    briefing(page, mic=False, tick=True)
    say(page, "Hello Margaret, it is a zebra morning.")
    say(page, "I can't cope with this, I'm crying.", wait=False)
    heading(page, "It's okay to stop")
    page.wait_for_timeout(500)
    assert sent == [{"ended": "distress"}], sent
    distress = [r for r in saved().json().values() if r["session"]["ended_how"] == "distress"]
    assert distress and all(
        r == {"session": {"ended_how": "distress"}, "turns": [], "feedback": None, "usage": []} for r in distress
    ), distress
    assert "zebra" not in saved().text() and "crying" not in saved().text()
    expect(page.get_by_test_id("saved-data")).to_have_count(0)
    print("PASS distress: only that it ended early")

    # The box is off again for the next session. The help button keeps numbers, never words.
    button(page, "Start again when ready").click()
    sent.clear()
    briefing(page, mic=False, tick=True)
    say(page, "Hello Margaret, it is a zebra morning.")
    button(page, "Pause / I need help").click()
    heading(page, "It's okay to stop")
    page.wait_for_timeout(1500)
    assert len(sent) == 1 and sent[0]["ended"] == "stopped" and "transcript" not in sent[0], sent
    row = saved().json()[sent[0]["id"]]
    assert row["session"]["turn_count"] == 1 and row["turns"] == [] and row["feedback"] is None
    assert "zebra" not in saved().text()
    print("PASS stopped by the student: numbers only")
