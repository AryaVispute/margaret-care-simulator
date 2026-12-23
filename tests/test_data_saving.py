"""What is saved, with and without the box, and deleting it. Mock mode saves in memory."""
import json

from playwright.sync_api import expect

from helpers import BASE_URL, SCREENSHOTS, open_page
from practice_page import briefing, button, heading, say

SECRETS = ["priya", "sharma", "0412", "example.com"]
FIRST = "Hello Margaret, my name is Priya Sharma. How are you today?"
SECOND = "Would you like tea or a chat? Ring 0412 345 678 or email me at priya@example.com."


def saved(page):
    return page.request.get(f"{BASE_URL}/api/dev/saved").json()


def watch(page):
    sent = []
    page.on("request", lambda r: sent.append(r.post_data_json) if r.url.endswith("/api/sessions") else None)
    return sent


def finish(page, sent):
    button(page, "End session").click()
    heading(page, "Your feedback")
    expect(page.get_by_test_id("saved-data")).to_be_visible()
    assert len(sent) == 1, f"One save per session, saw {len(sent)}"
    return sent[0]


with open_page() as page:  # Box ticked
    sent = watch(page)
    briefing(page, mic=False, tick=True)
    say(page, FIRST)
    say(page, SECOND)
    record = finish(page, sent)
    rows = saved(page)[record["id"]]
    assert [t["speaker"] for t in rows["turns"]] == ["margaret", "student", "margaret", "student", "margaret"]
    assert rows["turns"][1]["cleaned_text"] == "Hello Margaret, my name is [removed]. How are you today?", rows["turns"][1]
    assert rows["turns"][1]["trust_before"] == 40 and rows["turns"][1]["trust_after"] == rows["turns"][3]["trust_before"]
    assert rows["feedback"]["went_well"] and "[removed]" in rows["feedback"]["communication_quote"]
    text = json.dumps(rows).lower()
    assert not [s for s in SECRETS if s in text], text
    assert record["code"] not in text, "The delete code must not be stored"
    session = rows["session"]
    assert (session["ended_how"], session["turn_count"], session["input_type"]) == ("completed", 2, "text"), session
    steps = [u["step"] for u in rows["usage"]]
    assert steps.count("margaret_reply") == 2 and steps.count("text_to_speech") == 3 and steps.count("feedback") == 1, steps
    assert page.evaluate("[localStorage.length, sessionStorage.length, document.cookie]") == [0, 0, ""]
    page.get_by_test_id("saved-data").scroll_into_view_if_needed()
    page.screenshot(path=SCREENSHOTS / "saved-data.png")
    print("PASS box ticked: cleaned transcript saved")

    # A wrong code, or only the id, deletes nothing
    wrong = page.request.delete(f"{BASE_URL}/api/sessions", data={"id": record["id"], "code": "0" * 64})
    assert wrong.status == 404, wrong.status
    assert page.request.delete(f"{BASE_URL}/api/sessions", data={"id": record["id"]}).status == 400
    assert record["id"] in saved(page)
    print("PASS wrong delete code is refused")

    button(page, "Delete my saved data").click()
    button(page, "Keep it").click()
    assert record["id"] in saved(page), "Nothing may go before the student confirms"
    button(page, "Delete my saved data").press("Enter")
    page.screenshot(path=SCREENSHOTS / "saved-data-confirm.png")
    button(page, "Yes, delete it").press("Enter")
    expect(page.get_by_text("Your saved data has been deleted.")).to_be_focused()
    assert record["id"] not in saved(page)
    print("PASS delete button")

with open_page() as page:  # Box not ticked, then a session left halfway
    sent = watch(page)
    briefing(page, mic=False)
    say(page, FIRST)
    say(page, "Would you like tea or a chat first? It's up to you.")
    record = finish(page, sent)
    assert record["transcript"] is None and "Priya" not in json.dumps(record), "Words must not even leave the browser"
    rows = saved(page)[record["id"]]
    assert rows["turns"] == [] and set(rows["feedback"]) == {"communication_score", "consent_score", "dignity_score"}
    assert rows["session"]["turn_count"] == 2 and rows["usage"]
    print("PASS box not ticked: numbers only")
