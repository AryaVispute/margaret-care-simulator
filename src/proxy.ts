import { type NextRequest, NextResponse } from "next/server";
import { devPages } from "@/lib/server/environment";

/** Test pages and their APIs don't exist on the real site. */
export function proxy(request: NextRequest) {
  if (devPages()) return NextResponse.next();
  if (request.nextUrl.pathname.startsWith("/api/")) return Response.json({ error: "Not found" }, { status: 404 });
  // Shows the friendly "not found" page, with a real 404.
  return NextResponse.rewrite(new URL("/not-found", request.url), { status: 404 });
}

export const config = { matcher: ["/dev/:path*", "/api/dev/:path*"] };
