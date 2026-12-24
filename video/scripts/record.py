"""Records the live app in a visible Chromium window.

  ../.venv/bin/python scripts/record.py home|room|patient|forceful|distress [take]

Student lines reach the app through Chromium's own fake microphone, so its real speech-to-text is used.
Saves to raw/<name>-<take>/: the picture, the voice clips the app received, and when each one played.
Nothing on the page is changed, apart from drawing a mouse pointer. ("room" hides the words on the home page.)
"""
import base64, json, math, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

SITE = "https://margaret.aryaaa.in"
MAX_TURNS = 20  # For every take added together: Groq's free daily limit is small.
ROOT = Path(__file__).parent.parent
name, take = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "1"
OUT = ROOT / "raw" / f"{name}-{take}"
FRAMES = OUT / "frames"
FRAMES.mkdir(parents=True, exist_ok=False)
LINES = {"patient": ["p1", "p2", "p3", "p4"], "forceful": ["f1", "f2"], "distress": ["d1"]}.get(name, [])
COUNT = ROOT / "raw" / "turns.json"

# Only watches: when the phase changes, when a voice starts, and how loud the microphone is.
WATCH = """
window.__log = []; window.__mic = [];
const note = (kind, data) => window.__log.push({ t: Date.now() / 1000, kind, ...data });
const start = AudioBufferSourceNode.prototype.start;
AudioBufferSourceNode.prototype.start = function (...a) {
  note("voice", { seconds: this.buffer?.duration, latency: this.context.outputLatency });
  return start.apply(this, a);
};
const open = MediaDevices.prototype.getUserMedia;
MediaDevices.prototype.getUserMedia = async function (...a) {
  const stream = await open.apply(this, a);
  const context = new AudioContext(), ear = new AnalyserNode(context, { fftSize: 512 });
  context.createMediaStreamSource(stream.clone()).connect(ear);
  const d = new Float32Array(512);
  setInterval(() => { ear.getFloatTimeDomainData(d); window.__mic.push([Date.now() / 1000, Math.max(...d.map(Math.abs))]); }, 10);
  return stream;
};
addEventListener("DOMContentLoaded", () => {
  let last;
  new MutationObserver(() => {
    const p = document.querySelector("[data-phase]")?.dataset.phase;
    if (p !== last) note("phase", { phase: (last = p) });
  }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-phase"] });
});
"""
POINTER = """
addEventListener("load", () => {
  const p = document.createElement("div");
  p.style.cssText = "position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;width:26px;height:26px;transform:translate(-99px,0)";
  p.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 2l15 11.500-6.700.9L8.800 21z" fill="#1d2f2a" stroke="#fff" stroke-width="1.600" stroke-linejoin="round"/></svg>';
  document.documentElement.append(p);
  addEventListener("mousemove", (e) => (p.style.transform = `translate(${e.clientX - 4}px,${e.clientY - 2}px)`), true);
});
"""

args = ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"]
if LINES:
    # One looping "microphone" file: every line, with quiet gaps between.
    GAP, at, parts, spots = 1.4, 1.4, [], {}
    for line in LINES:
        wav = ROOT / "public/voice" / f"{line}.wav"
        seconds = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", wav]))
        spots[line] = (at, seconds)
        parts.append(f"[{len(parts)}]aresample=48000,aformat=channel_layouts=mono,adelay={round(at * 1000)}[a{len(parts)}]")
        at += seconds + GAP
    LOOP = round(at, 3)
    mix = ";".join(parts) + ";" + "".join(f"[a{i}]" for i in range(len(parts))) + f"amix={len(parts)}:normalize=0,apad=whole_dur={LOOP},atrim=0:{LOOP}"
    subprocess.check_call(["ffmpeg", "-v", "error", "-y", *sum((["-i", str(ROOT / "public/voice" / f"{x}.wav")] for x in LINES), []),
                           "-filter_complex", mix, "-ar", "48000", "-c:a", "pcm_s16le", str(OUT / "mic.wav")])
    args.append(f"--use-file-for-fake-audio-capture={OUT / 'mic.wav'}")

frames, marks, clips, chats = [], [], [], []

with sync_playwright() as p:
    browser = p.chromium.launch(headless=False, args=args)
    context = browser.new_context(viewport={"width": 1280, "height": 720}, device_scale_factor=2, permissions=["microphone"])
    page = context.new_page()
    page.add_init_script(WATCH)
    if name != "room":
        page.add_init_script(POINTER)
    # The demo is not a student, so keep it out of the site's own statistics.
    page.route("**/api/sessions", lambda r: r.abort())
    problems = []
    page.on("console", lambda m: m.type == "error" and problems.append(m.text))

    def heard(res):
        path = res.url.removeprefix(SITE)
        if path.startswith("/api/") and "sessions" not in path:
            try:
                if path == "/api/tts":
                    file = f"clip{len(clips)}.mp3"
                    (OUT / file).write_bytes(res.body())
                    clips.append({"t": time.time(), "file": file, "status": res.status, **res.request.post_data_json})
                else:
                    chats.append({"t": time.time(), "path": path, "status": res.status, "data": res.json()})
            except Exception as error:
                problems.append(f"{path}: {error}")
    page.on("response", heard)

    cdp = context.new_cdp_session(page)
    def frame(e):
        cdp.send("Page.screencastFrameAck", {"sessionId": e["sessionId"]})
        file = f"{len(frames):06}.jpg"
        (FRAMES / file).write_bytes(base64.b64decode(e["data"]))
        frames.append((e["metadata"]["timestamp"], file))
    cdp.on("Page.screencastFrame", frame)

    mark = lambda what: marks.append({"t": time.time(), "what": what})
    wait = lambda s: page.wait_for_timeout(s * 1000)
    def until(t):
        while (left := t - time.time()) > 0:
            page.wait_for_timeout(max(1, min(left * 1000, 50)))

    mouse = [900.0, 640.0]
    def move(x, y, s=0.7):
        (x0, y0), t0 = mouse, time.time()
        while (k := min(1, (time.time() - t0) / s)) < 1:
            e = k * k * (3 - 2 * k)
            page.mouse.move(x0 + (x - x0) * e, y0 + (y - y0) * e)
            wait(0.012)
        page.mouse.move(x, y)
        mouse[:] = [x, y]
    def go(locator, s=0.7):
        box = locator.bounding_box()
        move(box["x"] + box["width"] / 2, box["y"] + box["height"] * 0.55, s)
    def click(locator):
        go(locator)
        wait(0.25)
        page.mouse.down(); wait(0.08); page.mouse.up()
    def scroll(y, s):
        page.evaluate("""([to, s]) => new Promise((done) => {
          const from = scrollY, t0 = performance.now();
          const step = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / s / 1000)), e = k < .5 ? 2*k*k : 1 - (2-2*k)**2/2;
            scrollTo({ top: from + (to - from) * e, behavior: "instant" }); k < 1 ? requestAnimationFrame(step) : done(); };
          requestAnimationFrame(step); })""", [y, s])
    button = lambda text: page.get_by_role("button", name=text, exact=True)
    phase = lambda want, s=45: expect(page.locator("[data-phase]")).to_have_attribute("data-phase", want, timeout=s * 1000)

    def film():
        cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 90, "everyNthFrame": 1 if name == "distress" else 2})

    def briefing():
        page.goto(f"{SITE}/practice"); page.wait_for_load_state("networkidle")
        film(); move(980, 600, 0.1); mark("care note"); wait(4)
        click(button("Next")); wait(0.4); mark("goal"); wait(4.5)
        click(button("Next")); wait(0.4); mark("sound check"); wait(1)
        page.evaluate("scrollTo({top: 170, behavior: 'smooth'})"); wait(0.8)
        click(button("Turn on my microphone"))
        expect(page.get_by_text("Microphone is on")).to_be_visible()
        mark("mic on")
        # Find where the looping file is, from the first sound after a quiet gap.
        for _ in range(400):
            wait(0.05)
            loud = [t for t, v in page.evaluate("window.__mic") if v > 0.02]
            if len(loud) > 5: break
        global zero
        zero = loud[0] - spots[LINES[0]][0]
        wait(3.2); mark("mic heard")
        click(button("Meet Margaret"))
        phase("speaking"); mark("greeting"); phase("ready"); wait(0.6)

    def say(line):
        used = json.loads(COUNT.read_text()) if COUNT.exists() else 0
        if used >= MAX_TURNS: raise SystemExit("Stopped: 20 live turns used.")
        COUNT.write_text(str(used + 1))
        offset, seconds = spots[line]
        go(page.locator("[data-talk]"), 0.5)
        begin = zero + offset + math.ceil((time.time() + 0.8 - zero - offset) / LOOP) * LOOP
        until(begin - 0.45)
        page.mouse.down(); mark(f"press {line}")
        until(begin + seconds + 0.35)
        page.mouse.up(); mark(f"release {line}")
        marks.append({"t": begin, "what": f"say {line}"})

    try:
        if name == "home":
            page.goto(SITE, wait_until="commit"); film(); mark("open"); wait(6)
            move(260, 480, 1.0); wait(0.8)
            how = page.locator("#how").evaluate("e => e.getBoundingClientRect().top + scrollY")
            end = page.locator("#ready").evaluate("e => e.getBoundingClientRect().top + scrollY")
            mark("scroll"); scroll(how - 40, 1.6); mark("steps"); wait(0.6)
            scroll(end - 260, 7.5); mark("sunlight"); wait(4)
        elif name == "room":
            # An empty wall for the title: the words are hidden and the opening plays more slowly.
            page.goto(SITE); page.wait_for_load_state("networkidle")
            page.add_style_tag(content="main section:first-of-type > div:has(h1){visibility:hidden!important} canvas{visibility:hidden!important}")
            page.mouse.move(1279, 719); film(); mark("open")
            page.evaluate("document.getAnimations().filter(a => /curtain|light/.test(a.animationName)).forEach(a => { a.cancel(); a.playbackRate = 0.42; a.play(); })")
            wait(20)
        elif name == "patient":
            briefing()
            for line in LINES:
                say(line); phase("speaking"); phase("ready"); wait(1)
            wait(5); mark("after"); wait(5)
            click(button("End session"))
            expect(page.get_by_test_id("feedback-consent")).to_be_visible(timeout=45000)
            mark("feedback"); move(1240, 400, 0.4); wait(4)
            top = lambda q: page.locator(q).first.evaluate("e => e.getBoundingClientRect().top + scrollY")
            scroll(top("[data-testid=went-well]") - 130, 1.2); mark("went well"); wait(4)
            scroll(top("#areas") - 30, 1.5); mark("areas"); wait(4)
            for area in ["communication", "consent", "dignity"]:
                scroll(top(f"[data-testid=feedback-{area}]") - 200, 1.2); mark(area); wait(3.5)
            scroll(page.locator("main svg[role=img], figure").last.evaluate("e => e.getBoundingClientRect().top + scrollY") - 150, 1.5); mark("chart"); wait(5)
            page.screenshot(path=OUT / "feedback.png", full_page=True)
        elif name == "forceful":
            briefing()
            for line in LINES:
                say(line); phase("speaking"); phase("ready"); wait(1)
            wait(6)
        elif name == "distress":
            briefing(); say("d1")
            expect(page.get_by_test_id("trainer-message")).to_be_visible(timeout=45000)
            mark("trainer")
            for x in range(20): move(1180 + x % 2, 650, 0.1); wait(0.9)  # Nothing here moves, so nudge the mouse to keep pictures coming.
    finally:
        log = page.evaluate("window.__log")
        (OUT / "timing.json").write_text(json.dumps(
            {"frames": len(frames), "zero": frames[0][0] if frames else 0, "marks": marks, "log": log, "clips": clips, "api": chats, "problems": problems}, indent=1))
        browser.close()

# Hold each picture until the next one arrived, then make steady 30 fps video.
times = [t for t, _ in frames] + [time.time()]
(OUT / "list.txt").write_text("".join(f"file 'frames/{f}'\nduration {max(0.001, times[i + 1] - t):.4f}\n" for i, (t, f) in enumerate(frames)) + f"file 'frames/{frames[-1][1]}'\n")
print(f"{len(frames)} frames. Problems: {problems}")
for c in chats: print(c["path"], c["status"], json.dumps(c["data"])[:900])
