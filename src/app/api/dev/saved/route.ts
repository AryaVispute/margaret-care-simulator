import { connection } from "next/server";
import { mockSessions } from "@/lib/data/store";

/** Lets the tests see what mock mode saved. It can't show real sessions. */
export async function GET() {
  await connection();
  return Response.json(Object.fromEntries(mockSessions()), { headers: { "Cache-Control": "no-store" } });
}
