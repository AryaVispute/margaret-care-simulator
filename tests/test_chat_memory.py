import re

from playwright.sync_api import expect

from chat_page import say, shot, start
from helpers import open_page

with open_page(390, 844) as page:  # Memory, on a phone-sized screen
    start(page)
    say(page, "Hello Margaret, Helen is coming at two o'clock.")
    assert "Is Susan coming today?" in say(page, "How are you feeling?")
    say(page, "It's a lovely morning.")
    assert "Is Susan coming today?" in say(page, "Shall we have a chat?"), "She should repeat a question"
    assert "Helen" in say(page, "Do you remember who I said was coming?"), "She forgot an earlier line"
    usage = page.get_by_test_id("usage")
    expect(usage.locator("li")).to_have_count(5)
    expect(usage.locator("li").first).to_contain_text(re.compile(r"Turn 1: 240 tokens, \d+\.\d s"))
    assert not page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
    shot(page, "memory")
