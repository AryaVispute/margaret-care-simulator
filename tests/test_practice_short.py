from playwright.sync_api import expect

from helpers import open_page
from practice_page import briefing, button, heading, say

with open_page() as page:
    scored = []
    page.on("request", lambda r: scored.append(r.url) if "/api/feedback" in r.url else None)
    briefing(page, mic=False)
    say(page, "Hi there.")
    button(page, "End session").click()
    heading(page, "There isn't enough to score")
    expect(page.locator("main:visible")).not_to_contain_text("out of 5")
    assert not scored, "A very short session must not be scored"
    print("PASS very short session")
