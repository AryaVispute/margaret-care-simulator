import { z } from "zod";

export type AiRequest<T> = {
  task: "distress" | "margaret" | "feedback";
  system: string;
  prompt: string;
  schema: z.ZodType<T>;
  /** The fake answer used when MOCK_AI=true. */
  mock: () => T;
};

export type RawAnswer = { text: string; inputTokens: number; outputTokens: number };

export type Provider = {
  model: string;
  call: (req: AiRequest<unknown>, jsonSchema: object) => Promise<RawAnswer>;
};

/** One record per AI task. Holds no conversation text. */
export type Usage = {
  task: string;
  model: string;
  attempts: number;
  inputTokens: number;
  outputTokens: number;
  ms: number;
};

/** The service is busy or out of free quota, so trying again now won't help. */
export class RateLimitError extends Error {}

export class AiFailedError extends Error {
  usage: Usage;
  constructor(usage: Usage) {
    super(`No valid answer for ${usage.task}`);
    this.usage = usage;
  }
}

/** Limits the AI services reject or ignore. Zod still checks them afterwards. */
const ZOD_ONLY = ["$schema", "minLength", "maxLength", "minimum", "maximum"];

function toJsonSchema(schema: z.ZodType): object {
  return JSON.parse(
    JSON.stringify(z.toJSONSchema(schema), (key, value) =>
      ZOD_ONLY.includes(key) ? undefined : value,
    ),
  );
}

/**
 * Ask the main model, retry it once, then ask the backup model. If the main model is too
 * slow, ask the backup straight away, so the student doesn't wait twice.
 * Every answer must pass the Zod schema.
 */
export async function generate<T>(
  req: AiRequest<T>,
  main: Provider,
  backup?: Provider,
): Promise<{ value: T; usage: Usage }> {
  const started = performance.now();
  const jsonSchema = toJsonSchema(req.schema);
  const usage: Usage = {
    task: req.task, model: main.model, attempts: 0, inputTokens: 0, outputTokens: 0, ms: 0,
  };
  const finish = () => {
    usage.ms = Math.round(performance.now() - started);
    return usage;
  };

  let correction = "";
  let queue = [main, main, backup];
  while (queue.length) {
    const provider = queue.shift();
    if (!provider) continue;
    usage.model = provider.model;
    usage.attempts += 1;
    try {
      const raw = await provider.call({ ...req, system: req.system + correction }, jsonSchema);
      usage.inputTokens += raw.inputTokens;
      usage.outputTokens += raw.outputTokens;
      const parsed = req.schema.safeParse(JSON.parse(raw.text));
      if (parsed.success) return { value: parsed.data, usage: finish() };
      const problems = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
      correction = `\n\nYour last answer was rejected. Fix this: ${problems.join("; ")}`;
      console.warn(`[ai] ${req.task}: ${provider.model} answer failed validation`);
    } catch (error) {
      if (error instanceof RateLimitError) queue = queue.filter((p) => p !== provider);
      if ((error as Error).name === "TimeoutError" && queue[0] === main) queue = [backup, main];
      const reason = error instanceof SyntaxError ? "answer was not JSON" : (error as Error).message;
      console.warn(`[ai] ${req.task}: ${provider.model} failed: ${reason}`);
    }
  }
  throw new AiFailedError(finish());
}
