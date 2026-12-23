"""Start the built app in mock mode and run every tests/test_*.py, several at a time.

To run only some: .venv/bin/python tests/run.py limits security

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
WINDOWS = 5  # test files running at once. More than this slows the computer down, and long tests then run out of time.
PORT = "3100"
URL = f"http://localhost:{PORT}"
# More copies, set up like the real site: no test pages, and daily limits on.
LIVE_PORT = "3101"  # its database address belongs to test_database_off.py
LIMIT_PORT = "3102"  # test_limits.py uses up its limits
PROVIDER_PORT = "3103"  # real AI code, but with pretend providers that test_providers.py can break
LOG = ROOT / "tests" / "screenshots" / "server.log"
ENV = {
    **os.environ,
    "MOCK_AI": "true",
    "GEMINI_API_KEY": "fake-gemini-value",
    "GROQ_API_KEY": "fake-groq-value",
    "DEEPGRAM_API_KEY": "",  # left out on purpose, to test a missing key
    "SUPABASE_URL": "",  # mock mode saves in memory
    "SUPABASE_SECRET_KEY": "",
    "TEST_SERVER": "on",  # a production build refuses MOCK_AI without this
    "DEV_PAGES": "on",
    "BASE_URL": URL,
    "LIVE_URL": f"http://localhost:{LIVE_PORT}",
    "LIMIT_URL": f"http://localhost:{LIMIT_PORT}",
    "PROVIDER_URL": f"http://localhost:{PROVIDER_PORT}",
}
REAL_SITE = {**ENV, "DEV_PAGES": ""}
SERVERS = {
    PORT: ENV,
    LIVE_PORT: {**REAL_SITE, "SUPABASE_URL": "http://127.0.0.1:3199", "SUPABASE_SECRET_KEY": "fake-supabase-value"},
    LIMIT_PORT: REAL_SITE,
    # MOCK_AI stays "true" here to prove that a production server ignores it.
    PROVIDER_PORT: {
        **REAL_SITE, "TEST_SERVER": "", "DEEPGRAM_API_KEY": "fake-deepgram-value",
        "NODE_OPTIONS": f"--import {ROOT / 'tests' / 'fake_providers.mjs'}",
    },
}
# Things the tests say. None of them may appear in the server's log.
SPOKEN = ["zebra", "Priya", "Hello Margaret", "cup of tea", "hurt myself", "crying", "fake-gemini", "fake-groq", "fake-deepgram", "fake-supabase"]


def start(port, env):
    return subprocess.Popen(
        ["node_modules/.bin/next", "start", "-p", port], cwd=ROOT, env=env, start_new_session=True, stdout=LOG.open("a"), stderr=subprocess.STDOUT,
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
    LOG.parent.mkdir(exist_ok=True)
    LOG.write_text("")
    servers = {port: start(port, env) for port, env in SERVERS.items()}
    try:
        for port, server in servers.items():
            wait_until_ready(server, port)
        # The longest tests go first, so nothing long is left until the end.
        tests = sorted((ROOT / "tests").glob("test_*.py"), key=lambda f: ("screens" not in f.name, f.name))
        if sys.argv[1:]:
            tests = [f for f in tests if f.stem[len("test_"):] in sys.argv[1:]]
        with ThreadPoolExecutor(WINDOWS) as pool:
            results = list(pool.map(passed, tests))
        failed = [f.name for f, ok in zip(tests, results) if not ok]
    finally:
        for server in servers.values():
            if server.poll() is None:
                os.killpg(server.pid, signal.SIGTERM)
                server.wait()
    logged = [words for words in SPOKEN if words in LOG.read_text()]
    if logged:
        sys.exit(f"FAILED: the server log holds {logged}")
    print("PASS no conversation text or keys in the server log")
    if failed or not tests:
        sys.exit(f"FAILED: {', '.join(failed) or 'no tests found'}")
    print(f"All {len(tests)} test files passed.")


if __name__ == "__main__":
    main()
