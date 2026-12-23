from playwright.sync_api import expect

from helpers import BASE_URL, open_page
from practice_page import briefing, button, heading, say
from voice_page import FAKE_MIC, phase

with open_page(init=FAKE_MIC) as page:
    briefing(page, mic=False)
    expect(page.locator("[data-talk]")).to_have_count(0)
    say(page, "Hello Margaret. My name is Sam. How are you today?")
    phase(page, "ready")

    # Leaving in the middle asks first
    asked = []

    def stay(dialog):
        asked.append(dialog.type)
        dialog.dismiss()

    page.once("dialog", stay)
    page.evaluate("history.back()")
    page.wait_for_timeout(500)
    phase(page, "ready")
    page.once("dialog", stay)
    page.evaluate("setTimeout(() => location.reload())")
    page.wait_for_timeout(500)
    assert asked == ["confirm", "beforeunload"], asked

    say(page, "Would you like to wash your face, or shall we leave it for now?")
    button(page, "Transcript").click()
    expect(page.get_by_role("complementary", name="Transcript").locator("[data-speaker]")).to_have_count(5)
    button(page, "Close transcript").click()
    button(page, "End session").click()
    heading(page, "Your feedback")
    assert page.evaluate("window.micOpened") == 0, "Typing must never open the microphone"

    # Test pages still exist, but nothing links to them
    page.goto(BASE_URL)
    assert page.locator("a[href*='/dev']").count() == 0
    print("PASS text-only student and leave warning")
