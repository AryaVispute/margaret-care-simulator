type Env = Record<string, string | undefined>;

/** Vercel's address for this project, used only if nothing else is set. */
const VERCEL_ADDRESS = "margaret-care-simulator.vercel.app";

/**
 * The public address, used in share images. In production it is never localhost:
 * without NEXT_PUBLIC_SITE_URL it is the project's own Vercel address.
 */
export function siteUrl(env: Env = process.env): URL {
  const production = env.NODE_ENV === "production";
  const choices = [
    env.NEXT_PUBLIC_SITE_URL,
    env.VERCEL_PROJECT_PRODUCTION_URL, // Set by Vercel, without https://
    production ? VERCEL_ADDRESS : "http://localhost:3000",
  ];
  for (const choice of choices) {
    const address = choice?.trim();
    if (!address) continue;
    const url = URL.parse(/^https?:\/\//.test(address) ? address : `https://${address}`);
    if (url && !(production && ["localhost", "127.0.0.1"].includes(url.hostname))) return url;
  }
  return new URL(`https://${VERCEL_ADDRESS}`);
}
