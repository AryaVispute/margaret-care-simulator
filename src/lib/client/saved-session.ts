import type { SessionFeedback } from "@/lib/ai/schemas";
import type { Call, SessionRecord } from "@/lib/data/record";
import type { SaveResult } from "@/lib/data/store";

/** Everything known about a session when it ends. Most of it is never sent. */
export type EndedSession = {
  ended: SessionRecord["ended"];
  seconds: number;
  turns: number;
  input: "voice" | "text" | "mixed" | null;
  trust: number;
  calls: Call[];
  lines: { speaker: "student" | "margaret"; text: string; before: number; after: number }[];
  feedback: SessionFeedback | null;
};

/** The id and the secret code. They live only in this tab's memory. */
export type SavedKey = { id: string; code: string };

const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

export function newKey(): SavedKey {
  const random = crypto.getRandomValues(new Uint8Array(16));
  random[6] = (random[6] & 0x0f) | 0x40; // the marks of a random (version 4) UUID
  random[8] = (random[8] & 0x3f) | 0x80;
  return {
    id: hex(random).replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5"),
    code: hex(crypto.getRandomValues(new Uint8Array(32))),
  };
}

/** Chooses what may leave the browser. Words go only if the student agreed and finished the session. */
export function toRecord(session: EndedSession, key: SavedKey, saveTranscript: boolean): SessionRecord {
  const { ended, lines, feedback, seconds, ...rest } = session;
  if (ended === "distress") return { ended };
  const numbers = { ...rest, ...key, seconds: Math.min(seconds, 86_400) };
  if (ended === "stopped") return { ended, ...numbers };
  const each = <T,>(pick: (area: SessionFeedback["consent"]) => T, f: SessionFeedback) => ({
    communication: pick(f.communication), consent: pick(f.consent), dignity: pick(f.dignity),
  });
  return {
    ended,
    ...numbers,
    scores: feedback && each((a) => a.score, feedback),
    transcript: saveTranscript
      ? {
          lines,
          notes: feedback && {
            wentWell: feedback.wentWell, quotes: each((a) => a.quote, feedback), tips: each((a) => a.tip, feedback),
          },
        }
      : null,
  };
}

const request = (method: "POST" | "DELETE", body: string, signal?: AbortSignal) =>
  fetch("/api/sessions", {
    method,
    headers: { "Content-Type": "application/json" },
    body,
    signal,
    // Lets the save finish if the page closes. Browsers only allow this for small requests.
    keepalive: new Blob([body]).size < 60_000,
  });

/** Never throws, and nothing waits for it. */
export async function saveSession(record: SessionRecord): Promise<SaveResult> {
  try {
    const res = await request("POST", JSON.stringify(record));
    if (!res.ok) return "not saved";
    const { result }: { result: SaveResult } = await res.json();
    return result;
  } catch {
    return "unknown";
  }
}

export async function deleteSaved({ id, code }: SavedKey): Promise<boolean> {
  try {
    return (await request("DELETE", JSON.stringify({ id, code }), AbortSignal.timeout(15_000))).ok;
  } catch {
    return false;
  }
}
