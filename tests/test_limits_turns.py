"""A full 25-turn session in the browser, ending with feedback."""
from playwright.sync_api import expect

from helpers import open_page
from practice_page import briefing, button, heading, say

with open_page(allow=["429"]) as page:
    briefing(page, mic=False)
    box = page.get_by_label("What you say to Margaret")
    for turn in range(1, 26):
        with page.expect_response("**/api/chat"):
            box.fill(f"Take your time, Margaret. This is thing number {turn}.")
            box.press("Enter")
        expect(page.get_by_test_id("caption")).not_to_have_text("…")
    say(page, "One more thing, Margaret.", wait=False)
    expect(page.get_by_test_id("notice")).to_contain_text("That was 25 turns")
    button(page, "End session").click()
    heading(page, "Your feedback")
    expect(page.get_by_test_id("trust-list").locator("li")).to_have_count(25)
    expect(page.get_by_test_id("feedback-dignity")).to_contain_text("out of 5")
    print("PASS a 25-turn session stops kindly and gets feedback")
