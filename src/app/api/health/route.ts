import { connection } from "next/server";
import { devPages, mockAi } from "@/lib/server/environment";

/** Reports which settings exist, but not on the real site. Never return the values themselves. */
export async function GET() {
  // Wait for a real request, so keys are checked at run time, not build time.
  await connection();
  if (!devPages()) return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });

  return Response.json(
    {
      status: "ok",
      mockAi: mockAi(),
      keys: {
        GEMINI_API_KEY: Boolean(process.env.GEMINI_API_KEY?.trim()),
        GROQ_API_KEY: Boolean(process.env.GROQ_API_KEY?.trim()),
        DEEPGRAM_API_KEY: Boolean(process.env.DEEPGRAM_API_KEY?.trim()),
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
