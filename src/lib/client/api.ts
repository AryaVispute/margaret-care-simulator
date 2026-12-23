import { CLIENT_TIMEOUT_MS } from "@/config/limits";
import { keywordCheck, supportMessage } from "@/lib/ai/distress";
import type { ChatRequest } from "@/lib/ai/schemas";
import type { ChatResponse } from "@/lib/ai/session";
import type { ServiceProblem } from "@/lib/voice/deepgram";

export type Problem = ServiceProblem | "offline";

const MESSAGES: Record<Problem, string> = {
  offline: "There's no internet connection. Your conversation is safe. Try again when you're back online.",
  timeout: "That took too long. Your conversation is safe. Please try again.",
  limit: "The free limit has been reached for now. Your conversation is safe. Wait a minute, then try again.",
  failed: "That didn't work. Your conversation is safe. Please try again.",
};

export class ApiError extends Error {
  problem: Problem;
  constructor(problem: Problem, message = MESSAGES[problem]) {
    super(message);
    this.problem = problem;
  }
}

/** Throws ApiError with a message for the student, or AbortError if we cancelled it. */
export async function send(url: string, init: RequestInit, signal?: AbortSignal): Promise<Response> {
  const timeout = AbortSignal.timeout(CLIENT_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(url, { ...init, method: "POST", signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(timeout.aborted ? "timeout" : "offline");
  }
  if (res.ok) return res;
  const data: { error?: string; problem?: ServiceProblem } = await res.json().catch(() => ({}));
  throw new ApiError(data.problem ?? "failed", data.error);
}

export const json = (body: object): RequestInit => ({
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

/** One turn with Margaret. The distress check still works if the server can't be reached. */
export async function sendTurn(turn: ChatRequest, signal?: AbortSignal): Promise<ChatResponse> {
  try {
    return await (await send("/api/chat", json(turn), signal)).json();
  } catch (error) {
    const words = keywordCheck(turn.message);
    if (words.label !== "distressed" || signal?.aborted) throw error;
    return { type: "support", urgent: words.urgent, message: supportMessage(words.urgent), usage: [] };
  }
}
