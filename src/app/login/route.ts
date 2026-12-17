import { NextRequest, NextResponse } from "next/server";
import { BASE_PATH, publicUrl } from "@/lib/http";
import { SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/session";

// Skickar webbläsaren till librarytools-auth och tillbaka hit efteråt.
export async function GET(request: NextRequest) {
  const next = request.nextUrl.searchParams.get("next") ?? "/";
  // Endast relativa sökvägar i appen, aldrig //host eller full URL.
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";

  // Lokal utveckling utan KTH-inloggning. Kräver BÅDE DEV_LOGIN=1 och att Next
  // körs i utvecklingsläge, så den kan aldrig vara på i produktionsbilden.
  if (process.env.NODE_ENV !== "production" && process.env.DEV_LOGIN === "1") {
    const { jwt, maxAge } = await signSession({
      sub: "dev-user",
      email: "dev@kth.se",
      name: "Utvecklare (lokal)",
      kthid: "u1dev",
    });
    const response = NextResponse.redirect(new URL(`${BASE_PATH}${safeNext}`, publicUrl(request).origin));
    response.cookies.set(SESSION_COOKIE, jwt, sessionCookieOptions(maxAge));
    return response;
  }

  const loginPath = process.env.KTH_AUTH_LOGIN_PATH ?? "/mrbs/login";

  // Vanlig URL, inte NextURL: loginPath ligger på värden, utanför vår basePath.
  const target = new URL(loginPath, publicUrl(request).origin);
  target.searchParams.set("returnTo", `${BASE_PATH}${safeNext}`);
  target.searchParams.set("errorTo", `${BASE_PATH}/login-error`);
  return NextResponse.redirect(target);
}
