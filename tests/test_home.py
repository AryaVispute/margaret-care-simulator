from playwright.sync_api import expect

from helpers import BASE_URL, SCREENSHOTS, open_page

for name, width, height in [("desktop", 1280, 800), ("mobile", 390, 844)]:
    with open_page(width, height) as page:
        page.goto(BASE_URL)
        page.wait_for_load_state("networkidle")
        expect(page).to_have_title("Margaret Care Simulator")
        expect(page.get_by_role("heading", level=1)).to_have_text("Margaret Care Simulator")
        expect(page.get_by_text("communication, consent and dignity")).to_be_visible()
        overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
        assert not overflow, f"{name}: page scrolls sideways"
        page.screenshot(path=SCREENSHOTS / f"home-{name}.png", full_page=True)
        print(f"PASS home page ({name})")
