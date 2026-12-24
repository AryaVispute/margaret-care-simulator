"""Works out every cut, caption and sound from the recorded timings.

  python3 scripts/plan.py

Writes src/timeline.json (read by Remotion) and out/margaret-demo.srt. Also evens out how loud each voice is.
"""
import json, re, subprocess
from pathlib import Path

ROOT = Path(__file__).parent.parent
SCRIPT = json.loads((ROOT / "script.json").read_text())
WORDS = json.loads((ROOT / "public/words.json").read_text())
LEVEL = ROOT / "public/level"
LEVEL.mkdir(exist_ok=True)
NARRATOR, STUDENT, MARGARET, TRAINER = "Narrator", "Priya, student", "Margaret", "Trainer's voice"

def times(session):
    d = json.loads((ROOT / "raw" / session / "timing.json").read_text())
    z = d["zero"]
    marks = {m["what"]: m["t"] - z for m in d["marks"]}
    voices = [(l["t"] - z, l["seconds"]) for l in d["log"] if l["kind"] == "voice"][1:]  # The first is her greeting.
    chats = [a["t"] - z for a in d["api"] if a["path"] == "/api/chat"]
    return marks, voices, chats, d

def levelled(id):
    """The same clip at about -16 LUFS. Speed and pitch are never touched."""
    out = LEVEL / f"{id}.wav"
    src = next(p for p in [ROOT / f"public/voice/{id}.wav", ROOT / f"public/voice/{id}.mp3"] if p.exists())
    if not out.exists() or out.stat().st_mtime < src.stat().st_mtime:
        log = subprocess.run(["ffmpeg", "-hide_banner", "-i", src, "-af", "apad=pad_dur=1,ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
        loud = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1])
        subprocess.check_call(["ffmpeg", "-v", "error", "-y", "-i", src, "-af", f"volume={-16 - loud}dB,alimiter=limit=0.8:level=0", "-ar", "48000", "-ac", "2", out])
    return out

def length(path):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]))

T = 0.0
MOUTH = 0.08  # The drawn mouth follows her voice by about this long, so the voice is placed a little later.
scenes, audio, captions, labels, notes, moods, rings = [], [], [], [], [], [], []

def scene(kind, **extra):
    scenes.append({"kind": kind, "start": T, "segments": [], **extra})

def close(end=None):
    global T
    if end is not None: T = end
    scenes[-1]["end"] = T

def seg(clip, a, b, zoom=((1, .5, .5),), rate=1.0):
    """Plays a recording from a to b. `zoom` is scale and centre, moved between evenly."""
    global T
    dur = (b - a) / rate
    scenes[-1]["segments"].append({"clip": clip, "from": a, "rate": rate, "start": T, "end": T + dur, "zoom": list(zoom)})
    T += dur

SPLIT = {
    "n3": ["The goal isn't to get her into the shower.", "It's to support her with respect. She has the right to say no."],
    "n7": ["If the student is distressed, the role-play stops", "and points them to their trainer. A help button is always there."],
    "n8": ["Speech becomes text. A safety check and Margaret's reply run together,", "but her reply waits for the check. If a service fails, a backup takes over."],
    "n9": ["It runs on free tools, at about one US cent for a short session at paid prices.", "Replies take around nine seconds,", "so speed comes first, then testing by real trainers."],
    "m-p3": ["Well, a warm cloth does sound a bit better than traipsing all the way to that freezing room.", "Just don't go poking about with my things while you're at it."],
    "t-d1": ["Let's stop the role-play here. This is no longer Margaret speaking.", "It's okay to stop, and you haven't done anything wrong.", "Please talk to your trainer now about how you're feeling."],
}

def say(id, who, text, at):
    """Places a voice, and its captions, timed from the words heard in the clip."""
    dur = length(levelled(id))
    audio.append({"file": f"level/{id}.wav", "start": at, "end": at + dur, "who": who})
    parts, words = SPLIT.get(id, [text]), WORDS[id]["words"]
    assert " ".join(parts) == text, f"{id}: the caption and the script differ"
    total, done, begin = sum(len(p.split()) for p in parts), 0, at
    for n, part in enumerate(parts):
        done += len(part.split())
        if n == len(parts) - 1: end = at + dur + 0.25
        else:
            # Find the first words of the next part in what was heard.
            clean = lambda w: re.sub(r"\W", "", w.lower())
            want = [clean(w) for w in parts[n + 1].split()[:2]]
            heard = [clean(w[0]) for w in words]
            guess = done * len(words) / total
            hits = [i for i in range(len(heard) - 1) if heard[i:i + 2] == want]
            assert hits, f"{id}: could not find {want}"
            end = at + words[min(hits, key=lambda i: abs(i - guess))][1] - 0.05
        captions.append({"who": who, "text": part, "start": begin, "end": end})
        begin = end
    return at + dur

narrate = lambda id, at: say(id, NARRATOR, SCRIPT["narrator"][id], at)

def turn(session, marks, voices, chats, clips, n, line, reply):
    """One real exchange: she speaks, a shortened wait, then Margaret's real answer."""
    a, b = marks[f"press {line}"] - 0.15, marks[f"release {line}"] + 0.25
    say(line, STUDENT, SCRIPT["student"][line], T + marks[f"say {line}"] - a)
    seg(session, a, b, [(1, .5, .5), (1.02, .5, .5)])
    wait = T
    moods.append({"t": T + 0.1, "mood": mood(clips["api"], n)})
    seg(session, chats[n] - 0.05, chats[n] + 0.85, [(1.02, .5, .5)] * 2)
    at, seconds = voices[n]
    labels.append({"text": "Waiting time shortened", "start": wait - 0.1, "end": T + 1.7})
    say(reply, MARGARET, [c for c in clips["clips"]][n + 1]["text"], T + 0.1 + MOUTH)
    seg(session, at - 0.1, at + seconds + 0.25, [(1.02, .5, .5), (1, .5, .5)])

def mood(api, n):
    trust = [a["data"]["trust"] for a in api if a["path"] == "/api/chat"][n]
    return "upset" if trust < 35 else "unsure" if trust < 55 else "calm" if trust < 70 else "warm"

# 1. Opening
scene("opening"); moods.append({"t": 0, "mood": "calm"})
labels_opening = {"start": 0.5, "end": 6.6}
narrate("n1a", 1.3); narrate("n1b", 7.6)
scenes[-1]["title"] = 7.0
close(13.3)

# 2. Home page
scene("app"); narrate("n2", T + 1.1)
marks, *_ = times("home-1")
seg("home-1", 0.6, 3.1)
seg("home-1", marks["scroll"], marks["sunlight"], rate=1.95)
seg("home-1", marks["sunlight"], marks["sunlight"] + 1.4)
close()

# 3. Briefing
P = times("patient-1"); marks = P[0]
scene("app"); narrate("n3", T + 0.9)
seg("patient-1", 1.0, 3.5, [(1.42, .5, .56), (1.46, .5, .6)])
seg("patient-1", marks["goal"] - 0.4, marks["goal"] + 3.6, [(1.46, .5, .58), (1.5, .5, .56)])
seg("patient-1", marks["mic on"] - 0.9, marks["mic on"] + 2.3, [(1.4, .5, .44), (1.44, .5, .44)])
close()

# 4. A patient conversation
scene("app"); moods.append({"t": T, "mood": "unsure"})
rings.append({"start": T + 0.7, "end": T + 3.8, "text": "Hold to talk", "box": [824, 548, 284, 82]})
for n in range(4):
    if n == 3: remember = T
    turn("patient-1", *P, n, f"p{n + 1}", f"m-p{n + 1}")
notes_from = captions[-1]["start"]
labels[-1]["end"] = notes_from + 0.9
labels.append({"text": "She remembers the conversation", "start": notes_from + 1.0, "end": T - 0.05})
close()

# 5. Feedback from that conversation
scene("app"); moods.append({"t": T, "mood": "calm"})
start = T
thinking = marks["after"] + 6.15
seg("patient-1", thinking, thinking + 0.8)
labels.append({"text": "Waiting time shortened", "start": start, "end": T, })
narrate("n5", T + 0.5)
seg("patient-1", marks["feedback"] + 0.35, marks["feedback"] + 3.5, [(1.36, .5, .42), (1.4, .5, .5)])
seg("patient-1", marks["areas"] + 0.1, marks["areas"] + 3.5, [(1.3, .5, .42), (1.34, .5, .46)])
quote = T
seg("patient-1", marks["communication"] + 0.1, marks["communication"] + 3.1, [(1.42, .5, .36), (1.5, .5, .36)])
notes.append({"text": "Each score comes with her real words and a tip", "start": max(quote, captions[-1]["end"] + 0.1), "end": T - 0.1})
notes.append({"text": "How Margaret's trust changed, turn by turn", "start": T + 0.1, "end": T + 3.7})
seg("patient-1", marks["chart"] + 0.1, marks["chart"] + 3.9, [(1.36, .5, .42), (1.4, .5, .42)])
close()

# 6. Forceful
F = times("forceful-1")
scene("app"); moods.append({"t": T, "mood": "unsure"})
for n in range(2): turn("forceful-1", *F, n, f"f{n + 1}", f"m-f{n + 1}")
end = narrate("n6", T + 0.15)
seg("forceful-1", F[1][1][0] + F[1][1][1] + 0.25, F[1][1][0] + F[1][1][1] + 0.25 + end + 0.4 - T, [(1, .5, .5), (1.04, .5, .45)])
close()

# 7. Distress: no music, no window light
D = times("distress-2"); marks = D[0]
silent_from = T
scene("app", still=True)
a = marks["press d1"] - 0.15
say("d1", STUDENT, SCRIPT["student"]["d1"], T + marks["say d1"] - a)
seg("distress-2", a, marks["release d1"] + 0.35)
moods.append({"t": T, "mood": "trainer"})
seg("distress-2", marks["trainer"] - 0.05, marks["trainer"] + 0.85, [(1.3, .5, .5)] * 2)
at, seconds = D[1][0]
notes.append({"text": "Waiting time shortened", "start": T - 1.25, "end": T})
say("t-d1", TRAINER, D[3]["clips"][1]["text"], T + 0.1)
seg("distress-2", at - 0.1, at + seconds + 0.2, [(1.3, .5, .5)] * 2)
start = T; end = narrate("n7", T + 0.15)
words = WORDS["n7"]["words"]
help_at = T + 0.15 + next(w[1] for i, w in enumerate(words) if w[0] == "A" and words[i + 1][0] == "help") - 0.15
seg("distress-2", 44, 44 + help_at - T, [(1.3, .5, .5)] * 2)
moods.append({"t": T, "mood": "unsure"})
rings.append({"start": T + 0.15, "end": end + 0.35, "text": "", "box": [1030, 3, 228, 58]})
seg("distress-2", 26.6, 26.6 + end + 0.4 - T)
close()
silent_to = T

# 8. How it works
scene("diagram"); moods.append({"t": T, "mood": "calm"})
words = {w[0].lower().strip(".,"): w[1] for w in reversed(WORDS["n8"]["words"])}
base = T + 0.7
end = narrate("n8", base)
scenes[-1]["cues"] = {"speech": T + 0.4, "pair": base + words["safety"] - 0.2, "gate": base + words["but"] - 0.1, "out": base + words["check"] + 0.2 if False else base + words["waits"] + 0.7, "backup": base + words["if"]}
close(end + 0.6)

# 9. Honest results
scene("results"); base = T + 0.6
heard = WORDS["n9"]["words"]
end = narrate("n9", base)
find = lambda w: base + next(x[1] for x in heard if x[0].strip(".,").lower() == w)
scenes[-1]["cues"] = {"free": T + 0.3, "cost": find("about"), "wait": find("replies"), "tests": T + 0.7, "next": find("speed")}
close(end + 0.7)

# 10. End
scene("end"); moods.append({"t": T, "mood": "warm"})
S = times("patient-1")[0]
scenes[-1]["clip"] = {"clip": "patient-1", "from": S["after"] - 5.2}
narrate("n10", T + 0.9)
close(T + 6.2)

# Music: very low, lower under speech, silent for the whole distress scene.
QUIET, SOFT = 0.30, 0.13
def gain(t):
    if t < 0.05 or silent_from - 0.7 <= t <= silent_to + 0.1: return 0
    return SOFT if any(a["start"] - 0.35 < t < a["end"] + 0.35 for a in audio) else QUIET
steps = [gain(i / 10) for i in range(int(T * 10) + 1)]
smooth = [sum(steps[max(0, i - 4):i + 5]) / len(steps[max(0, i - 4):i + 5]) for i in range(len(steps))]
smooth = [0 if silent_from - 0.2 <= i / 10 <= silent_to else g * min(1, (T - i / 10) / 2.5) for i, g in enumerate(smooth)]

(ROOT / "src/timeline.json").write_text(json.dumps(
    {"total": T, "scenes": scenes, "audio": audio, "captions": captions, "labels": labels, "notes": notes, "moods": moods, "rings": rings,
     "disclosure": labels_opening, "music": [round(g, 4) for g in smooth]}, indent=1, ensure_ascii=False))

stamp = lambda t: f"{int(t // 3600):02}:{int(t // 60) % 60:02}:{int(t) % 60:02},{int(round(t % 1 * 1000)) % 1000:03}"
(ROOT / "out").mkdir(exist_ok=True)
(ROOT / "out/margaret-demo.srt").write_text("\n".join(
    f"{i}\n{stamp(c['start'])} --> {stamp(min(c['end'], captions[i]['start'] - 0.01 if i < len(captions) else c['end']))}\n{c['who']}: {c['text']}\n" for i, c in enumerate(captions, 1)))
for s in scenes: print(f"{s['kind']:8} {s['start']:7.2f} to {s['end']:7.2f}  ({s['end'] - s['start']:.1f} s)")
last = 0
for a in audio:
    assert a["start"] >= last - 0.01, f"{a['file']} overlaps the voice before it"
    last = a["end"]
