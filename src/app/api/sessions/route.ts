import { deleteRequest, sessionRecord } from "@/lib/data/record";
import { deleteSession, saveSession } from "@/lib/data/store";

const MAX_CHARACTERS = 1_000_000;

async function readJson(request: Request): Promise<unknown> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_CHARACTERS) return null;
  const body = await request.text();
  if (body.length > MAX_CHARACTERS) return null;
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
}

/** Saving is a bonus. If it fails, the page carries on and the student sees nothing. */
export async function POST(request: Request) {
  const body = sessionRecord.safeParse(await readJson(request));
  if (!body.success) return Response.json({ error: "That session could not be read." }, { status: 400 });
  return Response.json({ result: await saveSession(body.data) });
}

export async function DELETE(request: Request) {
  const body = deleteRequest.safeParse(await readJson(request));
  if (!body.success) return Response.json({ error: "That request could not be read." }, { status: 400 });
  try {
    // The same answer for a wrong code and an unknown session, so neither can be guessed.
    if (await deleteSession(body.data.id, body.data.code)) return Response.json({ deleted: true });
    return Response.json({ error: "Nothing was found to delete." }, { status: 404 });
  } catch {
    return Response.json({ error: "The saved data can't be reached right now." }, { status: 503 });
  }
}
