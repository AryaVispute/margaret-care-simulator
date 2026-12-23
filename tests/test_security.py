"""Headers, other sites, wrong files and oversized requests."""
import os

os.environ["BASE_URL"] = os.environ["LIVE_URL"]

from helpers import BASE_URL, ask, open_page

TURN = {"history": [], "message": "Hello", "trust": 40}
WEBM = b"\x1a\x45\xdf\xa3" + b"0" * 1000

with open_page() as page:
    for path in ["/", "/practice", "/api/health", "/nowhere"]:
        headers = page.request.get(BASE_URL + path).headers
        assert "microphone=(self)" in headers["permissions-policy"], path
        policy = headers["content-security-policy"]
        assert "default-src 'self'" in policy and "frame-ancestors 'none'" in policy and "unsafe-eval" not in policy, path
        assert headers["x-content-type-options"] == "nosniff" and headers["x-frame-options"] == "DENY", path
        assert "x-powered-by" not in headers, path
    assert page.request.get(f"{BASE_URL}/api/health").json() == {"status": "ok"}, "The real site must not list its keys"
    print("PASS security headers on pages, APIs and 404s")

    calls = [("/api/chat", TURN), ("/api/feedback", {"history": [{"speaker": "student", "text": "Hi"}]}),
             ("/api/tts", {"text": "Hi", "voice": "aura-2-athena-en"}), ("/api/sessions", {"ended": "distress"})]
    for path, body in calls:
        assert ask(page, path, body).status == 200, f"{path} must work from our own site"
        for bad in [{"Origin": "https://example.com"}, {"Origin": "null"}, {"Sec-Fetch-Site": "cross-site"}]:
            assert ask(page, path, body, **bad).status == 403, f"{path} answered {bad}"
        assert page.request.post(BASE_URL + path, data=body).status == 403, f"{path} answered without an Origin"
    assert ask(page, "/api/sessions", {"id": "x"}, "DELETE", Origin="https://example.com").status == 403
    print("PASS other sites are refused")

    sound = lambda data, type="audio/webm": ask(page, "/api/stt?language=en", data, **{"Content-Type": type}).status
    assert sound(WEBM) == 200
    assert sound(b"MZ" + b"0" * 1000) == 400, "A program is not a recording"
    assert sound(WEBM, "text/html") == 400
    assert sound(WEBM, "audio/mp4") == 400, "The file must match its type"
    assert sound(WEBM + b"0" * 2_000_000) == 400, "Too big"
    assert sound(b"") == 400
    assert ask(page, "/api/chat", {**TURN, "message": "a" * 1501}).status == 400
    assert ask(page, "/api/chat", {**TURN, "history": [{"speaker": "student", "text": "a"}] * 61}).status == 400
    assert ask(page, "/api/chat", {**TURN, "extra": "a" * 1_300_000}).status == 400
    assert ask(page, "/api/tts", {"text": "a" * 601, "voice": "aura-2-athena-en"}).status == 400
    assert ask(page, "/api/tts", {"text": "Hi", "voice": "aura-2-vesta-en"}).status == 400, "Test voices are for development"
    print("PASS wrong and oversized files and text are refused")
