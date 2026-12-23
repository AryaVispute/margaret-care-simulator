from helpers import BASE_URL, SCREENSHOTS, open_page

with open_page() as page:
    response = page.goto(f"{BASE_URL}/api/health")
    assert response.status == 200
    assert response.json() == {
        "status": "ok",
        "mockAi": True,
        "keys": {"GEMINI_API_KEY": True, "GROQ_API_KEY": True, "DEEPGRAM_API_KEY": False},
    }, response.text()
    assert "fake-" not in response.text(), "A key value leaked"
    page.screenshot(path=SCREENSHOTS / "health.png")
    print("PASS health route: right keys reported, no values shown")
