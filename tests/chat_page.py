"""Helpers for driving /dev/chat."""
from playwright.sync_api import expect

from helpers import BASE_URL, SCREENSHOTS


def start(page):
    page.goto(f"{BASE_URL}/dev/chat")
    page.wait_for_load_state("networkidle")
    assert trust(page) == 40, "Trust should start at 40"


def say(page, text):
    """Send one line, wait for the answer and return Margaret's latest words."""
    page.get_by_label("What you say to Margaret").fill(text)
    page.get_by_role("button", name="Send").click()
    expect(page.locator("[data-speaker=student]").last).to_contain_text(text)
    expect(page.get_by_text("Margaret is thinking…")).to_have_count(0)
    return page.locator("[data-speaker=margaret]").last.inner_text()


def trust(page):
    return int(page.get_by_test_id("trust").inner_text())


def shot(page, name):
    page.screenshot(path=SCREENSHOTS / f"chat-{name}.png")
    print(f"PASS chat: {name}")
