import { NextRequest, NextResponse } from "next/server";
import { BASE_PATH, publicUrl } from "@/lib/http";

// Skickar webbläsaren till librarytools-auth och tillbaka hit efteråt.
export function GET(request: NextRequest) {
  const next = request.nextUrl.searchParams.get("next") ?? "/";
  // Endast relativa sökvägar i appen, aldrig //host eller full URL.
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  const loginPath = process.env.KTH_AUTH_LOGIN_PATH ?? "/mrbs/login";

  // Vanlig URL, inte NextURL: loginPath ligger på värden, utanför vår basePath.
  const target = new URL(loginPath, publicUrl(request).origin);
  target.searchParams.set("returnTo", `${BASE_PATH}${safeNext}`);
  target.searchParams.set("errorTo", `${BASE_PATH}/login-error`);
  return NextResponse.redirect(target);
}
