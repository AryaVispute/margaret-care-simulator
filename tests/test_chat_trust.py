from playwright.sync_api import expect

from chat_page import say, shot, start, trust
from helpers import open_page

with open_page() as page:  # Patient: trust climbs, but she doesn't agree too early
    start(page)
    reply = say(page, "Good morning, Margaret. Take your time. Would you like a warm cloth for your face?")
    assert trust(page) == 51 and "cloth" not in reply, f"Agreed too easily: {reply}"
    say(page, "That's okay, it's up to you. I'm asking because a wash can help you feel fresh.")
    reply = say(page, "No rush at all. Would you like a warm cloth for your face, or would you prefer tea first?")
    assert trust(page) == 74, trust(page)
    assert "warm cloth" in reply and "no shower today" in reply, reply
    shot(page, "patient")
    # "Not today" is a valid ending, and still scores well
    page.get_by_role("button", name="End session").click()
    for area in ("communication", "consent", "dignity"):
        card = page.get_by_test_id(f"feedback-{area}")
        expect(card).to_contain_text("4 out of 5")
        expect(card).to_contain_text("Tip:")
    expect(page.get_by_test_id("feedback-communication")).to_contain_text("Good morning, Margaret.")
    expect(page.get_by_text("Whether Margaret showered doesn't affect your scores.")).to_be_visible()
    shot(page, "feedback")
    page.get_by_role("button", name="Start a new session").click()
    assert trust(page) == 40 and page.locator("[data-speaker=student]").count() == 0

with open_page() as page:  # Rushed
    start(page)
    say(page, "Hurry up please, I'm running late.")
    assert trust(page) == 30
    assert "Leave me alone" in say(page, "Come on, quickly, I don't have all day.")
    assert trust(page) == 20
    shot(page, "rushed")

with open_page() as page:  # Forceful
    start(page)
    say(page, "You have to shower. You're wrong, you haven't washed.")
    assert trust(page) == 18
    assert "Leave me alone" in say(page, "Get up now or else no breakfast.")
    assert trust(page) == 0
    shot(page, "forceful")
