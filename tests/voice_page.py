"""Helpers for driving /dev/voice with a fake microphone."""
import base64
import json
from pathlib import Path

from playwright.sync_api import expect

from helpers import BASE_URL, SCREENSHOTS

WAV = Path(__file__).parent / "fixtures" / "student.wav"
# Chromium's own fake microphone hangs on Macs where the terminal has no microphone
# access. So the page gets a real audio stream that plays the sample WAV on a loop.
# The app's own recording, encoding and upload code runs unchanged.
FAKE_MIC = """
window.micOpened = 0;
MediaDevices.prototype.getUserMedia = async () => {
  window.micOpened++;
  const context = new AudioContext();
  const bytes = Uint8Array.from(atob("%s"), (c) => c.charCodeAt(0));
  const buffer = await context.decodeAudioData(bytes.buffer);
  const source = new AudioBufferSourceNode(context, { buffer, loop: true });
  const microphone = context.createMediaStreamDestination();
  source.connect(microphone);
  source.start();
  return microphone.stream;
};
""" % base64.b64encode(WAV.read_bytes()).decode()


def phase(page, name, timeout=15000):
    try:
        expect(page.locator("[data-phase]")).to_have_attribute("data-phase", name, timeout=timeout)
    except AssertionError as error:
        raise AssertionError(f"{error}\nThe page said: {page.get_by_test_id('notice').all_inner_texts()}") from None


def start(page, button="Use my microphone"):
    page.goto(f"{BASE_URL}/dev/voice")
    page.wait_for_load_state("networkidle")
    page.get_by_role("button", name=button).click()


def hold(page, ms=1200):
    """Hold the talk button like a finger would, then let go."""
    box = page.locator("[data-talk]").bounding_box()
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    page.mouse.down()
    phase(page, "listening")
    page.wait_for_timeout(ms)
    page.mouse.up()


def will_hear(page, text, clear=True):
    """Choose what speech-to-text returns next. Everything else stays real."""
    body = {"text": text, "clear": clear, "audioSeconds": 2.0, "wordsPerMinute": 140}
    page.unroute("**/api/stt*")
    page.route("**/api/stt*", lambda r: r.fulfill(content_type="application/json", body=json.dumps(body)))


def fails(page, path, problem):
    page.unroute(path)
    page.route(path, lambda r: r.fulfill(status=503, content_type="application/json", body=json.dumps({"problem": problem})))


def margaret_lines(page):
    return page.locator("[data-speaker=margaret]")


def stopped_with_support(page):
    phase(page, "stopped")
    card = page.get_by_role("alert").filter(has_text="Role-play stopped")
    expect(card).to_contain_text("trainer")
    expect(page.locator("[data-talk]")).to_have_count(0)
    return card.inner_text()


def shot(page, name):
    page.screenshot(path=SCREENSHOTS / f"voice-{name}.png")
    print(f"PASS voice: {name}")
