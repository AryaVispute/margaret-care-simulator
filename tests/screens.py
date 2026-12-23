"""Every screen at one width. Run by test_screens_*.py, side by side."""
from playwright.sync_api import expect

from helpers import open_page
from practice_page import briefing, button, check_screen, heading, mood, say
from voice_page import FAKE_MIC, phase


def check_all(width, height, motion="no-preference"):
    tag = "" if motion == "no-preference" else "still-"
    with open_page(width, height, init=FAKE_MIC, reduced_motion=motion) as page:
        look = lambda name: check_screen(page, tag + name)
        briefing(page, look=look)
        phase(page, "ready")
        look("talk-1-start")
        button(page, "Type").click()
        say(page, "Take your time, there's no rush. How are you today?")
        look("talk-2-speaking")
        say(page, "You have to get up now, hurry up.")
        say(page, "I'll make you do it, or else.")
        mood(page, "Margaret looks away")
        page.wait_for_timeout(1600)  # the light has faded
        look("talk-3-upset")
        for _ in range(8):  # trust is slow to come back
            say(page, "That's okay, it's up to you. Would you like tea or a chat? No rush.")
            if page.get_by_test_id("mood").inner_text() == "Margaret smiles at you":
                break
        mood(page, "Margaret smiles at you")
        phase(page, "ready")
        page.wait_for_timeout(1600)
        look("talk-4-warm")
        button(page, "Transcript").click()
        look("talk-5-transcript")
        button(page, "Close transcript").click()
        button(page, "End session").click()
        heading(page, "Your feedback")
        expect(page.get_by_test_id("saved-data")).to_be_visible()
        look("feedback")
        button(page, "Practise again").click()
        heading(page, "Before you start")
    with open_page(width, height, reduced_motion=motion) as page:
        briefing(page, mic=False)
        look = lambda name: check_screen(page, tag + name)
        phase(page, "ready")
        look("talk-6-text-only")
        button(page, "End session").click()
        heading(page, "There isn't enough to score")
        expect(page.get_by_test_id("saved-data")).to_be_visible()
        look("feedback-short")
        button(page, "Practise again").click()
        button(page, "Next").click()
        button(page, "Next").click()
        button(page, "Type instead").click()
        button(page, "Meet Margaret").click()
        button(page, "Pause / I need help").click()
        heading(page, "It's okay to stop")
        look("trainer")
    print(f"PASS every screen at {width}px, motion {motion}, with no serious axe issues")
