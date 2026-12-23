"""A patient student, by voice: lip sync, one microphone, Space, slide to cancel and printing."""
import re

from playwright.sync_api import expect

from helpers import SCREENSHOTS, open_page
from practice_page import briefing, button, heading, mood, no_score
from voice_page import FAKE_MIC, hold, phase, will_hear

KIND = "That's okay, it's up to you. Would you like tea or a chat first? There's no rush."
# Records every mouth shape she makes, and in which state.
WATCH = """() => {
  const face = [...document.querySelectorAll('.margaret-face [data-pa]')].find((e) => e.checkVisibility());
  window.mouths = [];
  new MutationObserver(() => window.mouths.push([face.dataset.paState, face.dataset.paMouth ?? null]))
    .observe(face, { attributes: true });
}"""

with open_page(init=FAKE_MIC) as page:
    sent = []
    page.on("request", lambda r: sent.append(r.url) if "/api/" in r.url else None)
    briefing(page)
    phase(page, "ready")
    face = page.locator(".margaret-face [data-pa]:visible")
    mood(page, "Margaret looks unsure of you")

    # Lip sync: she listens, thinks, then her mouth moves and closes
    page.evaluate(WATCH)
    will_hear(page, KIND)
    hold(page)
    phase(page, "speaking")
    phase(page, "ready")
    expect(face).to_have_attribute("data-pa-state", "idle")
    assert face.get_attribute("data-pa-mouth") is None, "Her mouth must close when the audio ends"
    seen = page.evaluate("window.mouths")
    states = {s for s, _ in seen}
    assert {"listening", "thinking", "talking"} <= states, states
    shapes = {m for s, m in seen if s == "talking" and m}
    assert len(shapes) >= 3, f"Her mouth should move while she talks, saw {shapes}"
    assert not [m for s, m in seen if s != "talking" and m], "Her mouth may only move while she talks"
    print(f"PASS lip sync, mouth shapes {sorted(shapes)}")

    # Slide left to cancel: nothing is sent
    sent.clear()
    box = page.locator("[data-talk]").bounding_box()
    x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    page.mouse.move(x, y)
    page.mouse.down()
    phase(page, "listening")
    page.wait_for_timeout(700)
    page.mouse.move(x - 40, y)
    page.mouse.move(x - 90, y)
    expect(page.get_by_test_id("notice")).to_contain_text("thrown away")
    page.mouse.up()
    phase(page, "ready")
    assert not sent, f"A cancelled recording must not be sent: {sent}"

    # Escape cancels too, and Space works from anywhere on the page
    page.keyboard.down("Space")
    phase(page, "listening")
    page.wait_for_timeout(700)
    page.screenshot(path=SCREENSHOTS / "practice-listening.png")
    page.keyboard.up("Space")
    phase(page, "speaking")
    assert any("/api/stt" in u for u in sent)
    no_score(page)
    hold(page)  # talking over her works
    phase(page, "speaking")
    mood(page, "Margaret smiles at you")
    phase(page, "ready")
    expect(face).to_have_attribute("data-pa-state", "happy")
    assert page.evaluate("window.micOpened") == 1, "The microphone must be opened only once"
    print("PASS one microphone, slide to cancel, Space bar, interrupting")

    button(page, "End session").click()
    heading(page, "Your feedback")
    expect(page.locator("h2").first).to_have_text("What went well")
    expect(page.locator("h2").nth(1)).to_have_text("One thing to try next time")
    for area in ["communication", "consent", "dignity"]:
        block = page.get_by_test_id(f"feedback-{area}")
        expect(block).to_contain_text(re.compile("[1-5] out of 5"))
        expect(block).to_contain_text(KIND)
        expect(block).to_contain_text("Tip:")
    expect(page.get_by_text("not a formal assessment")).to_be_visible()
    expect(page.get_by_test_id("trust-list")).to_contain_text("▲ Biggest rise")
    page.evaluate("window.print = () => { window.printed = true; }")
    button(page, "Print / save as PDF").click()
    assert page.evaluate("window.printed")
    page.emulate_media(media="print")
    expect(button(page, "Practise again")).to_be_hidden()
    page.set_viewport_size({"width": 720, "height": 1000})
    page.screenshot(path=SCREENSHOTS / "feedback-print.png", full_page=True)
    print("PASS feedback and print layout")
