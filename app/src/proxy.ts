import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// İyimser kontrol: oturum cookie'si yoksa giriş sayfasına yönlendir.
// Asıl doğrulama (token geçerli mi, süresi dolmuş mu) sayfalarda
// requireUser() → fn_session_user() ile veritabanında yapılır.
const PUBLIC_PATHS = ["/giris", "/kayit-ol"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = request.cookies.has("ajanda_session");
  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  if (!hasSession && !isPublic) {
    return NextResponse.redirect(new URL("/giris", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|svg|ico)$).*)"],
};
