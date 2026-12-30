import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { authSecret } from "@/lib/secret";

const publicRoutes = ["/login", "/register"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api") || pathname.startsWith("/_next") || pathname.startsWith("/favicon.ico")) return NextResponse.next();
  const token = request.cookies.get("mess_session")?.value;
  let authenticated = false;
  if (token) {
    try {
      await jwtVerify(token, authSecret(), { audience: "mess-session" });
      authenticated = true;
    } catch {
      authenticated = false;
    }
  }
  if (!authenticated && !publicRoutes.includes(pathname) && pathname !== "/") return NextResponse.redirect(new URL("/login", request.url));
  if (authenticated && publicRoutes.includes(pathname)) return NextResponse.redirect(new URL("/dashboard", request.url));
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
