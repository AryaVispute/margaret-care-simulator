"""Prints when everything happened in a recording, in seconds from its first picture."""
import json, sys
for s in sys.argv[1:]:
    d = json.load(open(f"raw/{s}/timing.json")); z = d["zero"]
    rows = [(m["t"] - z, m["what"]) for m in d["marks"]]
    rows += [(l["t"] - z, f"  phase {l.get('phase')}" if l["kind"] == "phase" else f"  VOICE {l['seconds']:.2f}s +{l['latency']:.3f}") for l in d["log"]]
    rows += [(a["t"] - z, f"  api {a['path'][:9]} {a['status']}") for a in d["api"]]
    print(f"== {s}: {d['frames']} pictures, problems {d['problems']}")
    for t, w in sorted(rows): print(f"{t:7.2f} {w}")
    for c in d["clips"]: print(c["file"], c["status"], c["text"])
