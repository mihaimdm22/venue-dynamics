import { type NextRequest, NextResponse } from "next/server";

/**
 * SINGLE FROZEN middleware — locale default + a MINIMAL /admin demo gate.
 * NOTE: this is a demo gate (plaintext cookie == APP_PASSWORD). Replace with real
 * auth (Clerk / NextAuth) before production — see TODOS.md. One owner; do not split.
 */
export function middleware(req: NextRequest) {
  const res = NextResponse.next();
  if (!req.cookies.get("locale")) {
    res.cookies.set("locale", process.env.NEXT_PUBLIC_DEFAULT_LOCALE ?? "en");
  }
  if (req.nextUrl.pathname.startsWith("/admin")) {
    const pass = process.env.APP_PASSWORD;
    // Gate only when a password is configured. No redirect to a nonexistent page:
    // return 401 inline so the gate never dead-ends on a missing /admin/login route.
    if (pass && req.cookies.get("app_auth")?.value !== pass) {
      return new NextResponse("Unauthorized (demo gate): set cookie app_auth=<APP_PASSWORD>.", {
        status: 401,
        headers: { "content-type": "text/plain" },
      });
    }
  }
  return res;
}

// Run on app routes; skip API + static assets.
export const config = { matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"] };
