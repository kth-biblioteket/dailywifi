import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { roleOf, type Role } from "@/lib/roles";

export const SESSION_COOKIE = "dailywifi_session";
const SESSION_TTL_S = 60 * 60 * 12; // 12 timmar

export type SessionUser = {
  sub: string;
  email: string;
  name: string;
  kthid: string | null;
  /** Personens KTH-grupper som någon roll nämner (se roles.ts). */
  groups?: string[];
};

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET saknas eller är kortare än 32 tecken.");
  return new TextEncoder().encode(s);
}

export async function signSession(user: SessionUser) {
  const jwt = await new SignJWT({ email: user.email, name: user.name, kthid: user.kthid, groups: user.groups ?? [] })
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
      groups: Array.isArray(payload.groups) ? payload.groups.map(String) : [],
    };
  } catch {
    return null;
  }
}

/** Personens roll, eller null = ingen åtkomst. Avgörs vid varje request, så ändrade listor gäller direkt. */
export function userRole(user: SessionUser): Role | null {
  return roleOf(user);
}

/** Uppladdning kräver rollen admin. */
export function canUpload(user: SessionUser): boolean {
  return roleOf(user) === "admin";
}
