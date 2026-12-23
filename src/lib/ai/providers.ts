import "server-only";
import { type Provider, RateLimitError } from "./generate.ts";

// Good answers take 1 to 2 seconds. Gemini sometimes hangs, so give up early and retry.
const TIMEOUT_MS = { distress: 4_000, margaret: 4_000, feedback: 10_000 };

async function post(service: string, url: string, headers: HeadersInit, body: object, timeout: number) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  });
  // Report the status only: error bodies can echo the conversation.
  if (res.status === 429) throw new RateLimitError(`${service} limit reached`);
  if (!res.ok) throw new Error(`${service} returned ${res.status}`);
  return res.json();
}

function requireKey(name: string): string {
  const key = process.env[name]?.trim();
  if (!key) throw new Error(`${name} is not set`);
  return key;
}

// generateContent, not the newer Interactions API, which can keep conversations.
export const gemini: Provider = {
  model: "gemini-3.1-flash-lite",
  async call(req, jsonSchema) {
    const data = await post(
      "Gemini",
      `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent`,
      { "x-goog-api-key": requireKey("GEMINI_API_KEY") },
      {
        systemInstruction: { parts: [{ text: req.system }] },
        contents: [{ role: "user", parts: [{ text: req.prompt }] }],
        generationConfig: {
          maxOutputTokens: 2048,
          responseMimeType: "application/json",
          responseJsonSchema: jsonSchema,
          thinkingConfig: { thinkingLevel: req.task === "feedback" ? "LOW" : "MINIMAL" },
        },
      },
      TIMEOUT_MS[req.task],
    );
    const parts: { text?: string; thought?: boolean }[] = data.candidates?.[0]?.content?.parts ?? [];
    const used = data.usageMetadata ?? {};
    return {
      text: parts.filter((p) => !p.thought).map((p) => p.text ?? "").join(""),
      inputTokens: used.promptTokenCount ?? 0,
      outputTokens: (used.candidatesTokenCount ?? 0) + (used.thoughtsTokenCount ?? 0),
    };
  },
};

function groq(model: string): Provider {
  return {
    model,
    async call(req, jsonSchema) {
      const data = await post(
        "Groq",
        "https://api.groq.com/openai/v1/chat/completions",
        { Authorization: `Bearer ${requireKey("GROQ_API_KEY")}` },
        {
          model,
          messages: [
            { role: "system", content: req.system },
            { role: "user", content: req.prompt },
          ],
          reasoning_effort: "low",
          max_completion_tokens: 2048,
          response_format: {
            type: "json_schema",
            json_schema: { name: req.task, strict: true, schema: jsonSchema },
          },
        },
        TIMEOUT_MS[req.task],
      );
      return {
        text: data.choices?.[0]?.message?.content ?? "",
        inputTokens: data.usage?.prompt_tokens ?? 0,
        outputTokens: data.usage?.completion_tokens ?? 0,
      };
    },
  };
}

export const groqBackup = groq("openai/gpt-oss-120b");
export const groqDistress = groq("openai/gpt-oss-20b");

export const mockProvider: Provider = {
  model: "mock",
  call: async (req) => ({ text: JSON.stringify(req.mock()), inputTokens: 100, outputTokens: 20 }),
};
