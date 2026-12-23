import { createHmac, randomBytes } from "node:crypto";
import { isIPv6 } from "node:net";

/** Used when there is no database. It changes whenever the server restarts. */
const temporarySecret = randomBytes(32).toString("hex");

/** One home or phone has a whole block of IPv6 addresses, so only the first half counts. */
function network(address: string): string {
  if (!isIPv6(address) || address.includes(".")) return address;
  const [start, end] = address.toLowerCase().split("::");
  const left = start ? start.split(":") : [];
  const right = end ? end.split(":") : [];
  const zeros = address.includes("::") ? Array(8 - left.length - right.length).fill("0") : [];
  return [...left, ...zeros, ...right].slice(0, 4).map((part) => parseInt(part, 16)).join(":");
}

/**
 * A code for today's visitor. The address itself is never stored or logged. The code is
 * mixed with a secret and the date, so tomorrow the same visitor gets a different one.
 */
export function visitorCode(address: string, day: string, secret = process.env.SUPABASE_SECRET_KEY?.trim() || temporarySecret) {
  return createHmac("sha256", secret).update(`${day} ${network(address.trim())}`).digest("hex").slice(0, 32);
}

/** Browsers always send Origin with POST and DELETE, so a missing one is refused too. */
export function fromOurSite(headers: Headers): boolean {
  const from = headers.get("sec-fetch-site");
  if (from && from !== "same-origin") return false;
  try {
    return new URL(headers.get("origin") ?? "").host === headers.get("host");
  } catch {
    return false;
  }
}
