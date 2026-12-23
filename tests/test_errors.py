"""Friendly pages for a wrong address and for a page that breaks."""
from playwright.sync_api import expect

from helpers import BASE_URL, SCREENSHOTS, open_page
from practice_page import check_screen, heading

with open_page(width=375, height=700, allow=["404"]) as page:
    assert page.goto(f"{BASE_URL}/nowhere").status == 404
    heading(page, "This page isn't here")
    check_screen(page, "not-found")
    page.get_by_role("link", name="Start practice").click()
    heading(page, "Before you start")
    print("PASS friendly 404 page")

with open_page(allow=["broken on purpose", "React error", "React will try"]) as page:
    page.goto(f"{BASE_URL}/practice")
    heading(page, "Before you start")
    page.evaluate("() => { Object.defineProperty(document, 'title', { configurable: true, set() { throw new Error('broken on purpose') } }); }")
    for _ in range(2):
        page.get_by_role("button", name="Next", exact=True).click()
    page.get_by_role("button", name="Type instead", exact=True).click()
    page.get_by_role("button", name="Meet Margaret", exact=True).click()
    heading(page, "Something went wrong")
    expect(page.get_by_role("alert").first).to_contain_text("not with anything you did")
    page.evaluate("() => { delete document.title; }")
    check_screen(page, "error")
    print("PASS friendly error page")
