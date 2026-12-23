import "server-only";
import { DAILY_LIMITS, type LimitKind, MAX_JSON_CHARACTERS } from "@/config/limits";
import { database } from "@/lib/data/store";
import { whereToSave } from "@/lib/data/record";
import { devPages, mockAi } from "./environment";
import { fromOurSite, visitorCode } from "./visitor";

export const refuseOtherSites = (request: Request) =>
  fromOurSite(request.headers) ? null : Response.json({ error: "This can only be used from our own site." }, { status: 403 });

/** Null if it is too big or isn't JSON. */
export async function readJson(request: Request): Promise<unknown> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_JSON_CHARACTERS * 4) return null;
  const body = await request.text();
  if (body.length > MAX_JSON_CHARACTERS) return null;
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
}

// ---- Daily limits ----

/** The counters live in the database, because Vercel can run several copies of the app. */
const DATABASE_TIMEOUT_MS = 1_000;
const RETRY_DATABASE_MS = 60_000;
let databaseOffUntil = 0;

/** Used when the database is missing or slow. Each copy of the app then counts for itself. */
const counts = new Map<string, number>();
let countedDay = "";

function countHere(kind: LimitKind, visitor: string, day: string): boolean {
  if (countedDay !== day) {
    counts.clear();
    countedDay = day;
  }
  const { visitor: visitorMax, total: totalMax } = DAILY_LIMITS[kind];
  const [mine, all] = [`${kind}:${visitor}`, `${kind}:all`];
  if ((counts.get(mine) ?? 0) >= visitorMax || (counts.get(all) ?? 0) >= totalMax) return false;
  counts.set(mine, (counts.get(mine) ?? 0) + 1);
  counts.set(all, (counts.get(all) ?? 0) + 1);
  return true;
}

/** Counts one use. False when this visitor, or the whole app, has none left today. */
export async function withinLimit(request: Request, kind: LimitKind): Promise<boolean> {
  if (mockAi() && devPages()) return true; // Fake replies use no free quota.
  const day = new Date().toISOString().slice(0, 10);
  const address = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";
  const visitor = visitorCode(address, day);

  if (whereToSave(process.env) === "database" && Date.now() > databaseOffUntil) {
    try {
      const { data, error } = await database()
        .rpc("count_use", {
          p_kind: kind, p_visitor: visitor,
          p_visitor_max: DAILY_LIMITS[kind].visitor, p_total_max: DAILY_LIMITS[kind].total,
        })
        .abortSignal(AbortSignal.timeout(DATABASE_TIMEOUT_MS));
      if (!error) return data === true;
      console.warn(`[limits] database counter failed: ${error.code || "no connection"}`);
    } catch {
      console.warn("[limits] database counter failed: no connection");
    }
    databaseOffUntil = Date.now() + RETRY_DATABASE_MS;
  }
  return countHere(kind, visitor, day);
}

export const limitReached = (error: string) => Response.json({ problem: "limit", error }, { status: 429 });
