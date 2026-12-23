from playwright.sync_api import expect

from helpers import open_page
from practice_page import briefing, button, heading, mood, no_score, say

with open_page(reduced_motion="reduce") as page:
    briefing(page, mic=False)
    say(page, "You have to get up and shower now. Hurry up, I'm running late.")
    mood(page, "Margaret looks away")
    say(page, "Get up or else there is no tea for you.")
    say(page, "How are you? It's up to you, there's no rush at all.")
    no_score(page)
    assert page.locator(".room:visible").evaluate("e => getComputedStyle(e).transitionProperty") == "none"
    button(page, "End session").click()
    heading(page, "Your feedback")
    expect(page.get_by_test_id("feedback-consent")).to_contain_text("2 out of 5")
    drop = page.get_by_test_id("trust-list").locator("li", has_text="▼ Biggest drop")
    expect(drop).to_have_count(1)
    expect(page.get_by_test_id("trust-list").locator("li").last).to_contain_text("▲ Biggest rise")
    print("PASS forceful student, with reduced motion")
