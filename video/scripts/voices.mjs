// Makes the narrator and student WAV files with Deepgram. Your own recordings in audio/student/ are used instead.
// Run: node --env-file=../.env.local scripts/voices.mjs [id ...]
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
const script = JSON.parse(readFileSync("script.json", "utf8"));
const only = process.argv.slice(2);
mkdirSync("public/voice", { recursive: true });
const jobs = ["narrator", "student"].flatMap((who) => Object.entries(script[who]).map(([id, text]) => ({ who, id, text })));
// Three at a time, because Deepgram's free plan refuses more.
const queue = jobs.filter((j) => (only.length ? only.includes(j.id) : !existsSync(`public/voice/${j.id}.wav`)));
await Promise.all([1, 2, 3].map(async () => { for (let j; (j = queue.shift()); ) await make(j); }));

async function make({ who, id, text }) {
  const own = `audio/student/${id}.wav`;
  if (who === "student" && existsSync(own)) return copyFileSync(own, `public/voice/${id}.wav`);
  const query = new URLSearchParams({ model: script.voices[who], encoding: "linear16", container: "wav", sample_rate: "48000", mip_opt_out: "true" });
  const res = await fetch(`https://api.deepgram.com/v1/speak?${query}`, {
    method: "POST",
    headers: { Authorization: `Token ${process.env.DEEPGRAM_API_KEY.trim()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) throw new Error(`${id}: Deepgram returned ${res.status}`);
  const raw = `public/voice/${id}.raw.wav`;
  writeFileSync(raw, Buffer.from(await res.arrayBuffer()));
  // Cut the silence at both ends and write a correct WAV header.
  const trim = "silenceremove=start_periods=1:start_threshold=-50dB,areverse";
  execFileSync("ffmpeg", ["-v", "error", "-y", "-ignore_length", "1", "-i", raw, "-af", `${trim},${trim}`, "-c:a", "pcm_s16le", `public/voice/${id}.wav`]);
  rmSync(raw);
}
