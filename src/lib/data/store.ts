import "server-only";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { type Rows, type SessionRecord, type SessionStats, sessionStats, toRows, usedMock, whereToSave } from "./record.ts";
import { mockAi } from "@/lib/server/environment";

/** A slow or paused database gets this long, then we carry on without it. */
const TIMEOUT_MS = 5_000;

/** Unknown means the database didn't answer in time, so it may or may not have saved. */
export type SaveResult = "saved" | "not saved" | "unknown";

// Kept on globalThis because Next.js can load this file more than once.
const shared = globalThis as { mockSessions?: Map<string, Rows> };
export const mockSessions = () => (shared.mockSessions ??= new Map());

const hash = (code: string) => createHash("sha256").update(code).digest("hex");

export function database() {
  return createClient(process.env.SUPABASE_URL!.trim(), process.env.SUPABASE_SECRET_KEY!.trim(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Logs the code only: database messages can repeat what was being saved. */
function report(action: string, code: string | undefined, timedOut: boolean) {
  console.warn(`[data] ${action} failed: ${timedOut ? "timed out" : code || "no connection"}`);
}

export async function saveSession(record: SessionRecord): Promise<SaveResult> {
  const rows = toRows(record, "code" in record ? hash(record.code) : "");
  const where = whereToSave(process.env);
  if (where === "nowhere") return "not saved";
  if (where === "memory") {
    mockSessions().set("id" in rows.session ? rows.session.id : crypto.randomUUID(), rows);
    return "saved";
  }
  // Fake sessions must never mix with real numbers.
  if (!mockAi() && usedMock(record)) return "not saved";
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  try {
    const { error } = await database().rpc("save_session", { p: rows }).abortSignal(signal);
    if (!error) return "saved";
    report("save", error.code, signal.aborted);
  } catch {
    report("save", undefined, signal.aborted);
  }
  return signal.aborted ? "unknown" : "not saved";
}

/** Needs the secret code as well as the id. Throws if the database can't be reached. */
export async function deleteSession(id: string, code: string): Promise<boolean> {
  const where = whereToSave(process.env);
  if (where === "nowhere") return false;
  if (where === "memory") {
    const session = mockSessions().get(id)?.session;
    const matches = session && "delete_code_hash" in session && session.delete_code_hash === hash(code);
    return matches ? mockSessions().delete(id) : false;
  }
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const { data, error } = await database()
    .from("sessions").delete().eq("id", id).eq("delete_code_hash", hash(code)).select("id").abortSignal(signal);
  if (error) {
    report("delete", error.code, signal.aborted);
    throw new Error("The database could not be reached");
  }
  return data.length > 0;
}

/** Null when there is no real database to read, or it can't be reached. */
export async function readStats(): Promise<SessionStats | null> {
  if (whereToSave(process.env) !== "database") return null;
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const { data, error } = await database().rpc("session_stats").abortSignal(signal);
  if (error) {
    report("stats", error.code, signal.aborted);
    return null;
  }
  return sessionStats.parse(data);
}
