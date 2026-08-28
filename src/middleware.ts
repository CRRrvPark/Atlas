import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { containsPersonalGmail } from "./lib/park";
import {
  hostnameFromHeaders,
  isPublicDeskHost,
  PUBLIC_DOOR_HTML_HEADERS,
} from "./lib/public-door";

/**
 * Public hostname is DNS + /api only. No desk UI, no marketing page.
 * Cloudflare Access is the human wall; this layer refuses a browsable surface.
 */
export function middleware(request: NextRequest) {
  const host = hostnameFromHeaders(
    request.headers.get("host"),
    request.headers.get("x-forwarded-host"),
    request.nextUrl.hostname,
  );

  const email = request.headers.get("cf-access-authenticated-user-email") || "";
  if (containsPersonalGmail(email) || containsPersonalGmail(request.headers.get("from") || "")) {
    return new NextResponse("", { status: 403, headers: PUBLIC_DOOR_HTML_HEADERS });
  }

  if (!isPublicDeskHost(host)) {
    return NextResponse.next();
  }

  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  return new NextResponse("", { status: 401, headers: PUBLIC_DOOR_HTML_HEADERS });
}

export const config = {
  matcher: ["/:path*"],
};
