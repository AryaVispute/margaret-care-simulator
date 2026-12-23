from playwright.sync_api import expect

from helpers import BASE_URL, SCREENSHOTS, open_page

with open_page() as page:
    page.goto(BASE_URL)
    page.wait_for_load_state("networkidle")
    expect(page).to_have_title("Margaret Care Simulator")
    expect(page.get_by_role("heading", level=1)).to_have_text("Margaret Care Simulator")
    expect(page.get_by_text("Margaret is fictional")).to_be_visible()
    expect(page.locator("link[rel=icon]").first).to_be_attached()
    image = page.locator("meta[property='og:image']").get_attribute("content")
    assert page.request.get(BASE_URL + "/" + image.split("/", 3)[3]).ok, "The share image must load"
    steps = page.locator("h3")
    expect(steps).to_have_count(3)
    for i, name in enumerate(["Read her care note", "Talk with her", "See your feedback"]):
        expect(steps.nth(i)).to_have_text(name)
        steps.nth(i).evaluate("e => e.scrollIntoView({ block: 'center' })")
        page.wait_for_timeout(800)
        expect(page.locator("[aria-current=step]")).to_contain_text(name)
        page.screenshot(path=SCREENSHOTS / f"home-step-{i + 1}.png")
    print("PASS home page and its three steps")
