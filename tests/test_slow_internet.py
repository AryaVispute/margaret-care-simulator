"""The voice journey on a slow phone connection."""
from helpers import open_page
from practice_page import briefing, button, heading
from voice_page import FAKE_MIC, hold, phase

with open_page(init=FAKE_MIC) as page:
    network = page.context.new_cdp_session(page)
    network.send("Network.emulateNetworkConditions", {
        "offline": False, "latency": 400, "downloadThroughput": 400_000 / 8, "uploadThroughput": 200_000 / 8,
    })
    briefing(page)
    phase(page, "ready")
    for _ in range(2):
        hold(page, 3000)
        phase(page, "thinking")  # the student sees why it waits
        phase(page, "speaking", 25000)
        phase(page, "ready", 25000)
    button(page, "End session").click()
    heading(page, "Your feedback")
    print("PASS voice journey on slow internet")
