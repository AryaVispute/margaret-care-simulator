type Env = Record<string, string | undefined>;

/**
 * Fake AI is for this computer only. It is always off on Vercel. Any other production
 * server also needs TEST_SERVER=on, which only tests/run.py sets.
 */
export function mockAi(env: Env = process.env): boolean {
  if (env.MOCK_AI !== "true" || env.VERCEL) return false;
  return env.NODE_ENV !== "production" || env.TEST_SERVER === "on";
}

/** The /dev pages, for development and for tests in mock mode. Never on the real site. */
export function devPages(env: Env = process.env): boolean {
  if (env.VERCEL) return false;
  return env.NODE_ENV !== "production" || (mockAi(env) && env.DEV_PAGES === "on");
}
