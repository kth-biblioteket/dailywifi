import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify, createRemoteJWKSet, SignJWT } from "jose";
import { publicHost, publicUrl } from "@/lib/http";
import { relevantGroups } from "@/lib/roles";

// Byter den kortlivade kth_identity-cookien från librarytools-auth mot appens
// egen sessionscookie. Samma mönster som bookingtools/src/proxy.ts.
// Proxyn körs i Node-runtime, men håller sig till jose och Web-API:er.

const IDENTITY_COOKIE = "kth_identity";
const SESSION_COOKIE = "dailywifi_session";
const SESSION_TTL_S = 60 * 60 * 12;

let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;
function getJwks() {
  if (!jwks) {
    const url = process.env.KTH_AUTH_JWKS_URL;
    if (!url) throw new Error("KTH_AUTH_JWKS_URL är inte satt.");
    jwks = createRemoteJWKSet(new URL(url));
  }
  return jwks;
}

/** Cookien sattes med Domain=<värden>; en radering måste ha samma Domain. */
function deleteIdentityCookie(request: NextRequest, response: NextResponse) {
  const host = publicHost(request).split(":")[0];
  response.cookies.set(IDENTITY_COOKIE, "", { path: "/", maxAge: 0, ...(host && { domain: host }) });
}

export async function proxy(request: NextRequest) {
  const token = request.cookies.get(IDENTITY_COOKIE)?.value;
  if (!token) return NextResponse.next();

  try {
    const { payload } = await jwtVerify(token, getJwks(), {
      algorithms: ["EdDSA"],
      issuer: publicUrl(request).origin,
    });

    const secret = process.env.SESSION_SECRET;
    if (!secret || secret.length < 32) throw new Error("SESSION_SECRET saknas eller är för kort.");

    const session = await new SignJWT({
      email: String(payload.email ?? ""),
      name: String(payload.name ?? ""),
      kthid: payload.kthid ? String(payload.kthid) : null,
      // Bara de grupper som någon roll nämner, så att cookien förblir liten.
      groups: relevantGroups(payload.groups),
    })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(String(payload.sub))
      .setIssuedAt()
      .setExpirationTime(`${SESSION_TTL_S}s`)
      .sign(new TextEncoder().encode(secret));

    // Omdirigera till samma URL så att nästa request bär sessionscookien.
    const response = NextResponse.redirect(publicUrl(request));
    response.cookies.set(SESSION_COOKIE, session, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_TTL_S,
    });
    deleteIdentityCookie(request, response);
    return response;
  } catch (error) {
    console.error("KTH identity token verification failed:", error);
    const response = NextResponse.next();
    deleteIdentityCookie(request, response);
    return response;
  }
}

export const config = {
  matcher: [
    { source: "/", has: [{ type: "cookie", key: "kth_identity" }] },
    { source: "/((?!_next/static|_next/image|favicon.ico).*)", has: [{ type: "cookie", key: "kth_identity" }] },
  ],
};
