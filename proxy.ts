import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

/** Guards the private areas: the admin console needs an admin, the account pages need a signed-in shopper. Everything else (the store itself) is public. */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/");
  const isAdminApi = pathname.startsWith("/api/admin");
  const isAccount = pathname === "/account" || pathname.startsWith("/account/");
  if (!isAdminPage && !isAdminApi && !isAccount) return NextResponse.next();

  const user = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!user) {
    if (isAdminApi) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if ((isAdminPage || isAdminApi) && user.role !== "ADMIN") {
    if (isAdminApi) return NextResponse.json({ error: "You do not have access to this." }, { status: 403 });
    return NextResponse.redirect(new URL("/", req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/api/admin/:path*", "/account/:path*"] };
