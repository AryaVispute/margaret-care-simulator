import re

from playwright.sync_api import expect

from helpers import open_page
from voice_page import FAKE_MIC, hold, margaret_lines, phase, shot, start, will_hear

with open_page(init=FAKE_MIC) as page:
    sent = []
    page.on("request", lambda r: sent.append(r) if "/api/" in r.url else None)
    start(page)
    phase(page, "speaking")  # Margaret says hello first
    phase(page, "ready")

    # Too short: nothing is sent
    sent.clear()
    box = page.locator("[data-talk]").bounding_box()
    page.evaluate(
        """() => { const b = document.querySelector('[data-talk]'); b.setPointerCapture = () => {};
        const o = {bubbles: true, button: 0, pointerId: 1};
        b.dispatchEvent(new PointerEvent('pointerdown', o));
        setTimeout(() => b.dispatchEvent(new PointerEvent('pointerup', o)), 150); }"""
    )
    expect(page.get_by_test_id("notice")).to_contain_text("too short")
    phase(page, "ready")
    assert not sent, "A very short recording must not be sent"
    shot(page, "too-short")

    # Normal turn, holding the button
    hold(page)
    phase(page, "speaking")
    expect(page.locator("[data-speaker=student]")).to_contain_text("Would you like a cup of tea first?")
    expect(margaret_lines(page)).to_have_count(2)
    stt = next(r for r in sent if "/api/stt" in r.url)
    assert stt.headers["content-type"].startswith("audio/webm"), stt.headers["content-type"]
    turn = page.get_by_test_id("turn").first
    expect(turn).to_contain_text(re.compile(r"Audio heard\s*4\.4 s, \d+ words a minute"))
    expect(turn).to_contain_text(re.compile(r"Tokens\s*240"))
    expect(turn).to_contain_text(re.compile(r"Voice\s*deepgram"))
    expect(page.get_by_test_id("cost")).to_have_text(re.compile(r"US\$0\.00[1-9]\d"))
    shot(page, "normal-turn")

    # Space bar, with speech that isn't clear: she must not hear it
    phase(page, "ready")
    will_hear(page, "mumble", clear=False)
    sent.clear()
    page.locator("h2", has_text="Margaret's trust").click()
    page.keyboard.down("Space")
    phase(page, "listening")
    page.wait_for_timeout(900)
    page.keyboard.up("Space")
    expect(page.get_by_test_id("notice")).to_contain_text("Please say it again")
    assert not any("/api/chat" in r.url for r in sent), "Unclear speech must not go to Margaret"
    shot(page, "unclear-space-bar")

    page.get_by_role("button", name="End session").click()
    expect(page.get_by_test_id("feedback-consent")).to_contain_text("out of 5")
    phase(page, "stopped")
    shot(page, "feedback")
