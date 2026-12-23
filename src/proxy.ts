import { NextResponse } from "next/server";

/**
 * Test pages and their APIs don't exist in production. The automated tests run the
 * production build, so they may open them, but only in mock mode and with DEV_PAGES=on.
 */
export function proxy() {
  const forTests = process.env.MOCK_AI === "true" && process.env.DEV_PAGES === "on";
  if (process.env.NODE_ENV !== "production" || forTests) return NextResponse.next();
  return new NextResponse("Not found", { status: 404 });
}

export const config = { matcher: ["/dev/:path*", "/api/dev/:path*"] };
