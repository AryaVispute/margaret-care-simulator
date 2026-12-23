import { connection } from "next/server";

/** Reports which settings exist. Never return the values themselves. */
export async function GET() {
  // Wait for a real request, so keys are checked at run time, not build time.
  await connection();

  return Response.json(
    {
      status: "ok",
      mockAi: process.env.MOCK_AI === "true",
      keys: {
        GEMINI_API_KEY: Boolean(process.env.GEMINI_API_KEY?.trim()),
        GROQ_API_KEY: Boolean(process.env.GROQ_API_KEY?.trim()),
        DEEPGRAM_API_KEY: Boolean(process.env.DEEPGRAM_API_KEY?.trim()),
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
