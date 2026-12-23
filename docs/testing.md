# Testing

[Back to the README](../README.md)

One-time set-up:

```bash
python3 -m venv .venv
.venv/bin/pip install -r tests/requirements.txt
.venv/bin/python -m playwright install chromium webkit
```

Then:

```bash
npm run lint
npm run typecheck
npm run build
npm test        # opens visible Chromium and WebKit windows, never uses real keys
```

`npm run eval` is separate. It holds 12 scripted conversations with the real AI, using at most 60 calls to each provider, and writes [eval-results.md](eval-results.md). If a free limit stops it, run it again later and it carries on. `npm run eval -- --failed "what was fixed"` reruns only what failed.
