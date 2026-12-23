"""Start the built app in mock mode and run every tests/test_*.py at once.

Run `npm run build` first, then `npm test`. Real keys are never used: the
values below take priority over .env.local.
"""
import os
import signal
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TIME_LIMIT = 75  # seconds for all browser tests, which run side by side
PORT = "3100"
URL = f"http://localhost:{PORT}"
ENV = {
    **os.environ,
    "MOCK_AI": "true",
    "GEMINI_API_KEY": "fake-gemini-value",
    "GROQ_API_KEY": "fake-groq-value",
    "DEEPGRAM_API_KEY": "",  # left out on purpose, to test a missing key
    "BASE_URL": URL,
}


def wait_until_ready(server):
    for _ in range(60):
        if server.poll() is not None:
            sys.exit(f"The app did not start. Is port {PORT} in use, or the build missing?")
        try:
            urllib.request.urlopen(URL, timeout=2)
            return
        except OSError:
            time.sleep(0.5)
    sys.exit("The app did not respond within 30 seconds.")


def passed(name, proc, deadline):
    try:
        return proc.wait(timeout=max(0, deadline - time.monotonic())) == 0
    except subprocess.TimeoutExpired:
        os.killpg(proc.pid, signal.SIGTERM)  # also closes its browser
        print(f"{name} took longer than {TIME_LIMIT} seconds, so it was stopped.")
        return False


def main():
    server = subprocess.Popen(
        ["node_modules/.bin/next", "start", "-p", PORT],
        cwd=ROOT, env=ENV, start_new_session=True,
    )
    try:
        wait_until_ready(server)
        tests = [
            (f.name, subprocess.Popen([sys.executable, str(f)], cwd=ROOT, env=ENV, start_new_session=True))
            for f in sorted((ROOT / "tests").glob("test_*.py"))
        ]
        deadline = time.monotonic() + TIME_LIMIT
        failed = [name for name, proc in tests if not passed(name, proc, deadline)]
    finally:
        if server.poll() is None:
            os.killpg(server.pid, signal.SIGTERM)
            server.wait()
    if failed or not tests:
        sys.exit(f"FAILED: {', '.join(failed) or 'no tests found'}")
    print(f"All {len(tests)} test files passed.")


if __name__ == "__main__":
    main()
