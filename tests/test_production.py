"""Set up like the real site: no test pages, and no secrets in the browser files."""
import os
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LIVE_URL = os.environ["LIVE_URL"]


def status(path):
    try:
        return urllib.request.urlopen(LIVE_URL + path, timeout=10).status
    except urllib.error.HTTPError as error:
        return error.code


for path in ["/dev", "/dev/chat", "/dev/voice", "/dev/voices", "/dev/stats", "/dev/stats?_rsc=1", "/api/dev/saved"]:
    assert status(path) == 404, f"{path} returned {status(path)}"
for path in ["/", "/practice", "/api/health"]:
    assert status(path) == 200, f"{path} returned {status(path)}"
print("PASS test pages are 404 in production")

secrets = {"sb_secret_", "SUPABASE_SECRET_KEY", "GEMINI_API_KEY", "GROQ_API_KEY", "DEEPGRAM_API_KEY", "service_role"}
env = ROOT / ".env.local"
for line in env.read_text().splitlines() if env.exists() else []:
    name, _, value = line.partition("=")
    value = value.strip().strip("\"'")
    if name.strip().endswith("_KEY") and len(value) > 7:
        secrets.add(value)
files = [f for f in (ROOT / ".next/static").rglob("*") if f.is_file()]
assert len(files) > 10, "No browser files found. Run the build first."
leaks = [f.name for f in files if any(s.encode() in f.read_bytes() for s in secrets)]
assert not leaks, f"A secret is in the browser files: {leaks}"  # never prints the value
print(f"PASS no secrets in {len(files)} browser files")
