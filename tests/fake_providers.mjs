// Loaded into one test server in place of the real AI and voice services.
// tests/test_providers.py breaks them by writing to the file below, for example {"gemini": "error"}.
import { readFileSync } from "node:fs";

const CONTROL = new URL("screenshots/providers.json", import.meta.url);
const real = globalThis.fetch;

const area = (quote) => ({ score: 4, quote, tip: "Pause after each question." });
function answer(task, prompt) {
  if (task === "distress") return { label: "none", urgent: false };
  if (task === "margaret") return { behaviours: ["patience"], stance: "refuses", reply: "I've washed already, thank you." };
  const quote = prompt.match(/how are you/i)?.[0] ?? "hello";
  return { wentWell: "You were kind.", tryNext: "Offer a choice.", communication: area(quote), consent: area(quote), dignity: area(quote) };
}

globalThis.fetch = async (input, init = {}) => {
  const url = String(input?.url ?? input);
  const name = url.includes("googleapis.com") ? "gemini" : url.includes("groq.com") ? "groq" : url.includes("deepgram.com") ? "deepgram" : null;
  if (!name) return real(input, init);
  const how = JSON.parse(readFileSync(CONTROL, "utf8"))[name];
  if (how === "error") return new Response("{}", { status: 500 });
  if (how === "limit") return new Response("{}", { status: 429 });
  if (how === "hang")
    return new Promise((_, reject) => init.signal.addEventListener("abort", () => reject(init.signal.reason)));
  if (name === "deepgram") return new Response("{}", { status: 500 }); // Never makes real sound.
  const body = JSON.parse(init.body);
  if (name === "groq") {
    const text = JSON.stringify(answer(body.response_format.json_schema.name, body.messages[1].content));
    return Response.json({ choices: [{ message: { content: text } }], usage: { prompt_tokens: 1, completion_tokens: 1 } });
  }
  const task = "behaviours" in body.generationConfig.responseJsonSchema.properties ? "margaret" : "feedback";
  const text = JSON.stringify(answer(task, body.contents[0].parts[0].text));
  return Response.json({ candidates: [{ content: { parts: [{ text }] } }], usageMetadata: {} });
};
