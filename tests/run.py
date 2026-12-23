"""Start the built app in mock mode and run every tests/test_*.py, several at a time.

Run `npm run build` first, then `npm test`. Real keys are never used: the
values below take priority over .env.local.
"""
import os
import signal
import subprocess
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TIME_LIMIT = 75  # seconds for each test file
WINDOWS = 8  # test files running at once. More than this slows the computer down.
PORT = "3100"
URL = f"http://localhost:{PORT}"
LIVE_PORT = "3101"  # a second copy, set up like the real site
ENV = {
    **os.environ,
    "MOCK_AI": "true",
    "GEMINI_API_KEY": "fake-gemini-value",
    "GROQ_API_KEY": "fake-groq-value",
    "DEEPGRAM_API_KEY": "",  # left out on purpose, to test a missing key
    "SUPABASE_URL": "",  # mock mode saves in memory
    "SUPABASE_SECRET_KEY": "",
    "DEV_PAGES": "on",
    "BASE_URL": URL,
    "LIVE_URL": f"http://localhost:{LIVE_PORT}",
}
# No test pages, and a database address on this computer that test_database_off.py controls.
LIVE_ENV = {**ENV, "DEV_PAGES": "", "SUPABASE_URL": "http://127.0.0.1:3199", "SUPABASE_SECRET_KEY": "fake-supabase-value"}


def start(port, env):
    return subprocess.Popen(
        ["node_modules/.bin/next", "start", "-p", port], cwd=ROOT, env=env, start_new_session=True,
    )


def wait_until_ready(server, port):
    for _ in range(60):
        if server.poll() is not None:
            sys.exit(f"The app did not start. Is port {port} in use, or the build missing?")
        try:
            urllib.request.urlopen(f"http://localhost:{port}", timeout=2)
            return
        except OSError:
            time.sleep(0.5)
    sys.exit("The app did not respond within 30 seconds.")


def passed(file):
    proc = subprocess.Popen([sys.executable, str(file)], cwd=ROOT, env=ENV, start_new_session=True)
    try:
        return proc.wait(timeout=TIME_LIMIT) == 0
    except subprocess.TimeoutExpired:
        os.killpg(proc.pid, signal.SIGTERM)  # also closes its browser
        print(f"{file.name} took longer than {TIME_LIMIT} seconds, so it was stopped.")
        return False


def main():
    servers = {PORT: start(PORT, ENV), LIVE_PORT: start(LIVE_PORT, LIVE_ENV)}
    try:
        for port, server in servers.items():
            wait_until_ready(server, port)
        # The longest tests go first, so nothing long is left until the end.
        tests = sorted((ROOT / "tests").glob("test_*.py"), key=lambda f: ("screens" not in f.name, f.name))
        with ThreadPoolExecutor(WINDOWS) as pool:
            results = list(pool.map(passed, tests))
        failed = [f.name for f, ok in zip(tests, results) if not ok]
    finally:
        for server in servers.values():
            if server.poll() is None:
                os.killpg(server.pid, signal.SIGTERM)
                server.wait()
    if failed or not tests:
        sys.exit(f"FAILED: {', '.join(failed) or 'no tests found'}")
    print(f"All {len(tests)} test files passed.")


if __name__ == "__main__":
    main()
