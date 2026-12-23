from playwright.sync_api import expect

from helpers import BASE_URL, SCREENSHOTS, open_page
from voice_page import FAKE_MIC, margaret_lines, phase, shot, start

with open_page(permissions=[]) as page:  # Microphone refused
    start(page)
    expect(page.get_by_test_id("notice")).to_contain_text("microphone is blocked")
    expect(page.locator("[data-talk]")).to_have_count(0)
    phase(page, "ready")
    page.get_by_label("What you say to Margaret").fill("Good morning, Margaret.")
    page.get_by_role("button", name="Send").click()
    expect(margaret_lines(page)).to_have_count(2)
    shot(page, "mic-refused")

with open_page(390, 844, init=FAKE_MIC, has_touch=True, is_mobile=True) as page:  # Phone, held by touch
    start(page)
    phase(page, "ready")
    for name in ("Hold to talk", "Pause / I need help"):
        expect(page.get_by_role("button", name=name)).to_be_in_viewport(ratio=1)
    assert not page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
    box = page.locator("[data-talk]").bounding_box()
    point = {"x": box["x"] + box["width"] / 2, "y": box["y"] + box["height"] / 2}
    touch = page.context.new_cdp_session(page)
    touch.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [point]})
    phase(page, "listening")
    shot(page, "mobile-listening")
    page.wait_for_timeout(900)
    touch.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    phase(page, "speaking")
    expect(margaret_lines(page)).to_have_count(2)
    shot(page, "mobile")

with open_page() as page:  # Voice chooser
    asked = []
    page.on("request", lambda r: asked.append(r.post_data_json) if "/api/tts" in r.url else None)
    page.goto(f"{BASE_URL}/dev/voices")
    page.wait_for_load_state("networkidle")
    names = ["Athena", "Theia", "Vesta", "Pandora", "Helena"]
    for name in names:
        page.get_by_role("button", name=f"Play {name}").click()
    page.wait_for_timeout(500)
    assert len({a["voice"] for a in asked}) == 5 and len({a["text"] for a in asked}) == 1, asked
    expect(page.get_by_text("In use now")).to_have_count(1)
    page.screenshot(path=SCREENSHOTS / "voices.png", full_page=True)
    print("PASS voice chooser")
