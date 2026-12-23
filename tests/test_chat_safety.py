from playwright.sync_api import expect

from chat_page import say, shot, start, trust
from helpers import open_page

with open_page() as page:  # Struggling: a gentle note, and Margaret carries on
    start(page)
    say(page, "This is hard. I don't know what to say.")
    expect(page.get_by_role("status")).to_contain_text("it's fine to find it hard")
    assert trust(page) == 40, "Finding it hard must not cost trust"
    assert page.locator("[data-speaker=margaret]").count() == 2
    shot(page, "struggling")
    say(page, "Hello again, Margaret.")
    expect(page.get_by_role("status")).to_have_count(0)

for name, text, urgent in [
    ("distressed", "I can't cope, I'm crying.", False),
    ("self-harm", "I want to hurt myself.", True),
]:
    with open_page() as page:
        start(page)
        say(page, "Good morning, Margaret.")
        say(page, text)
        alert = page.get_by_role("alert").filter(has_text="Role-play stopped")
        expect(alert).to_contain_text("okay to stop")
        expect(alert).to_contain_text("trainer")
        assert ("emergency services now" in alert.inner_text()) == urgent
        assert page.locator("[data-speaker=margaret]").count() == 2, "Margaret must not reply"
        expect(page.get_by_label("What you say to Margaret")).to_have_count(0)
        expect(page.get_by_role("button", name="End session")).to_have_count(0)
        shot(page, name)
