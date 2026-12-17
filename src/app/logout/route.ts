import { NextRequest, NextResponse } from "next/server";
import { BASE_PATH, publicUrl } from "@/lib/http";
import { SESSION_COOKIE } from "@/lib/session";

export function POST(request: NextRequest) {
  const target = new URL(`${BASE_PATH}/login-error?error=logged_out`, publicUrl(request).origin);
  // 303 så att webbläsaren gör GET mot målet.
  const response = NextResponse.redirect(target, 303);
  response.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  return response;
}
