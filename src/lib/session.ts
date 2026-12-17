import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "dailywifi_session";
const SESSION_TTL_S = 60 * 60 * 12; // 12 timmar

export type SessionUser = {
  sub: string;
  email: string;
  name: string;
  kthid: string | null;
};

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET saknas eller är kortare än 32 tecken.");
  return new TextEncoder().encode(s);
}

export async function signSession(user: SessionUser) {
  const jwt = await new SignJWT({ email: user.email, name: user.name, kthid: user.kthid })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_S}s`)
    .sign(secret());
  return { jwt, maxAge: SESSION_TTL_S };
}

export function sessionCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    return {
      sub: String(payload.sub),
      email: String(payload.email ?? ""),
      name: String(payload.name ?? ""),
      kthid: payload.kthid ? String(payload.kthid) : null,
    };
  } catch {
    return null;
  }
}

/** Uppladdning: tom lista = alla inloggade KTH-användare. Annars matchas kthid, e-post eller sub. */
export function canUpload(user: SessionUser): boolean {
  const list = (process.env.UPLOAD_ALLOWED ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (list.length === 0) return true;
  return [user.kthid, user.email, user.sub].some((v) => v && list.includes(v.toLowerCase()));
}
