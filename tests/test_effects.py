"""The visual effects: each one works, stays out of the way, and is off where it should be."""
from playwright.sync_api import expect

from helpers import BASE_URL, SCREENSHOTS, open_page
from practice_page import briefing, button, heading
from voice_page import FAKE_MIC, phase

TRAIL = "[data-testid=cursor-trail]"
INK = "c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; return d.some(v => v > 0) }"
aura = lambda page: page.get_by_test_id("aura")
opacity = lambda page: float(aura(page).evaluate("e => getComputedStyle(e).opacity"))

with open_page(1440, 900, init=FAKE_MIC) as page:
    page.goto(BASE_URL)
    title = page.get_by_role("heading", level=1)
    expect(title).to_have_accessible_name("Margaret Care Simulator")
    expect(title).to_have_count(1)
    before = title.bounding_box()
    expect(page.locator("[data-particles=on]")).to_be_attached(timeout=5000)
    assert title.bounding_box() == before, "The heading must not jump when the particles arrive"
    page.wait_for_timeout(2500)
    page.screenshot(path=SCREENSHOTS / "effect-particles.png")

    # The dots must sit on the real word.
    ink = page.locator("h1 canvas").evaluate("""c => {
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, k = devicePixelRatio, xs = [], ys = [];
        for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 120) { xs.push(x); ys.push(y); }
        const r = c.getBoundingClientRect(), at = (l, f) => l.reduce((a, b) => f(a, b)) / k;
        return { left: r.left + at(xs, Math.min), right: r.left + at(xs, Math.max) };
    }""")
    word = page.locator("[data-particles] > span").first.bounding_box()
    assert abs(ink["left"] - word["x"]) < 16 and abs(ink["right"] - word["x"] - word["width"]) < 16, (ink, word)

    # The trail draws while the mouse moves, then stops. It fades fast, so the page notes that it drew.
    page.locator(TRAIL).evaluate("""(c) => new MutationObserver(() => {
        if (c.dataset.drawing === 'true') window.drew = true;
    }).observe(c, { attributes: true })""")
    page.mouse.move(300, 700)
    page.mouse.move(700, 760, steps=4)
    assert page.evaluate("window.drew"), "The trail must draw while the mouse moves"
    expect(page.locator(TRAIL)).to_have_attribute("data-drawing", "false", timeout=2000)
    assert not page.locator(TRAIL).evaluate(INK), "The trail must clear when the mouse is still"
    assert page.evaluate("getComputedStyle(document.body).cursor") != "none"
    moving = page.get_by_test_id("sunlight").evaluate("e => getComputedStyle(e).animationName")
    assert moving == "cross-the-wall"

    # Clicks go through the trail. The aura is lit while the student talks, and dark while Margaret speaks.
    briefing(page)
    phase(page, "ready")
    expect(aura(page)).to_have_attribute("data-active", "false")
    talk = page.locator("[data-talk]").bounding_box()
    page.mouse.move(talk["x"] + talk["width"] / 2, talk["y"] + talk["height"] / 2)
    page.mouse.down()
    phase(page, "listening")
    expect(aura(page)).to_have_attribute("data-active", "true")
    page.wait_for_timeout(1200)
    assert opacity(page) == 1
    page.screenshot(path=SCREENSHOTS / "effect-aura.png")
    room, glow = page.locator(".room:visible").bounding_box(), aura(page).bounding_box()
    assert room == glow, "The aura must fit the room"
    help_box = button(page, "Pause / I need help").bounding_box()
    assert help_box["y"] + help_box["height"] <= glow["y"], "The aura must not cover the help button"
    assert glow["y"] + glow["height"] <= page.get_by_test_id("caption").bounding_box()["y"], "The aura must not cover the captions"
    page.mouse.up()
    phase(page, "speaking")
    expect(aura(page)).to_have_attribute("data-active", "false")
    page.wait_for_timeout(500)
    assert opacity(page) == 0
    button(page, "Pause / I need help").click()
    heading(page, "It's okay to stop")
    assert page.locator("main:visible canvas, main:visible [data-testid=aura], main:visible .room").count() == 0
    running = page.evaluate("document.getAnimations().filter(a => a.effect.target?.checkVisibility() && a.playState === 'running').length")
    assert running == 0, "Nothing may move on the trainer screen"

with open_page(1440, 900, init=FAKE_MIC, reduced_motion="reduce") as page:
    page.goto(BASE_URL)
    page.wait_for_timeout(1500)
    expect(page.locator("[data-particles=off]")).to_be_attached()
    assert page.locator("h1 canvas").count() == 0
    page.mouse.move(300, 700)
    page.mouse.move(700, 760, steps=4)
    assert page.locator(TRAIL).get_attribute("data-drawing") != "true"
    assert page.get_by_test_id("sunlight").evaluate("e => getComputedStyle(e).animationName") == "none"
    assert page.locator(".room-curtain").first.evaluate("e => getComputedStyle(e).animationName") == "none"

with open_page(390, 844, has_touch=True, is_mobile=True) as page:
    page.goto(BASE_URL)
    page.wait_for_timeout(1500)
    assert page.locator("h1 canvas").count() == 0, "Small phones keep ordinary text"
    page.touchscreen.tap(200, 700)
    assert page.locator(TRAIL).get_attribute("data-drawing") != "true"

print("PASS effects: particles, trail, sunlight, aura, trainer screen, reduced motion and touch")
