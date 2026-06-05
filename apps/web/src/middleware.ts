import { type NextRequest, NextResponse } from "next/server";

/**
 * SINGLE FROZEN middleware — auth + locale. One owner (integration). Do not split.
 * Locale: ensure a default cookie. Admin: minimal password-cookie gate (demo).
 */
export function middleware(req: NextRequest) {
  const res = NextResponse.next();
  if (!req.cookies.get("locale")) {
    res.cookies.set("locale", process.env.NEXT_PUBLIC_DEFAULT_LOCALE ?? "en");
  }
  if (req.nextUrl.pathname.startsWith("/admin")) {
    const pass = process.env.APP_PASSWORD;
    const authed = req.cookies.get("app_auth")?.value === pass;
    // Default-open in dev when APP_PASSWORD is unset; gate when it is.
    if (pass && !authed && !req.nextUrl.pathname.startsWith("/admin/login")) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      return NextResponse.redirect(url);
    }
  }
  return res;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
