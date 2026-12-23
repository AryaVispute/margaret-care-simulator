"""The whole journey with the database switched off, then with one that never answers."""
import os
import socket
import time

os.environ["BASE_URL"] = os.environ["LIVE_URL"]  # the copy that uses a database address

from playwright.sync_api import expect

from helpers import open_page
from practice_page import briefing, button, heading, say


def journey(page):
    briefing(page, mic=False, tick=True)
    say(page, "Hello Margaret, how are you today? Take your time.")
    say(page, "Would you like tea or a chat first? It's up to you.")
    page.evaluate("performance.clearResourceTimings()")
    started = time.monotonic()
    button(page, "End session").click()
    heading(page, "Your feedback")
    waited = time.monotonic() - started
    assert waited < 3, f"Feedback must not wait for the database, took {waited:.1f} s"
    expect(page.get_by_test_id("feedback-consent")).to_contain_text("out of 5")


with open_page() as page:
    journey(page)
    page.wait_for_timeout(1000)
    expect(page.get_by_test_id("saved-data")).to_have_count(0)  # nothing was saved, so nothing to delete
    print("PASS database switched off: feedback works, no error shown")

with socket.create_server(("127.0.0.1", 3199)), open_page(allow=["503"]) as page:  # accepts calls, never answers
    journey(page)
    # It may have saved, so the student can still ask for it to be deleted.
    button(page, "Delete my saved data").click(timeout=10000)
    button(page, "Yes, delete it").click()
    expect(page.get_by_text("That didn't work. Please try again.")).to_be_visible(timeout=10000)
    print("PASS slow database: feedback appears at once")
