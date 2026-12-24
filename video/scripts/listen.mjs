// Turns every voice file back into text, to check the words and to time the captions.
// Run: node --env-file=../.env.local scripts/listen.mjs file.wav ... > public/words.json
import { basename } from "node:path";
import { readFileSync } from "node:fs";
const out = {}, queue = process.argv.slice(2);
await Promise.all([1, 2, 3].map(async () => {
  for (let f; (f = queue.shift()); ) {
    const res = await fetch("https://api.deepgram.com/v1/listen?model=nova-3&language=en&smart_format=true&mip_opt_out=true", {
      method: "POST", headers: { Authorization: `Token ${process.env.DEEPGRAM_API_KEY.trim()}`, "Content-Type": "audio/*" }, body: readFileSync(f) });
    if (!res.ok) throw new Error(`${f}: ${res.status}`);
    const best = (await res.json()).results.channels[0].alternatives[0];
    out[basename(f).replace(/\.\w+$/, "")] = { text: best.transcript, words: best.words.map((w) => [w.punctuated_word, w.start, w.end]) };
  }
}));
console.log(JSON.stringify(out, null, 1));
