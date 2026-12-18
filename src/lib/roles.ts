/**
 * Vem som får vad, på samma sätt som publicomtools: roller från e-postlistor och KTH-grupper.
 * librarytools-auth slår upp personens grupper i ldap-api vid inloggning och lägger dem i
 * identitetstoken (`groups`). Högsta rollen gäller.
 *
 * - utskrift: se och skriva ut dagens kod och månadslistor
 * - admin:    allt det, och ladda upp koder
 *
 * Variabler (kommaseparerade): ADMIN_EMAILS, ADMIN_GROUPS, PRINT_EMAILS, PRINT_GROUPS.
 * Organisationsgrupper (pa.…) matchar som prefix, andra grupper exakt (skiftlägesokänsligt).
 * Ingen roll = ingen åtkomst.
 */

export type Role = "utskrift" | "admin";

export const ROLE_LABEL: Record<Role, string> = { utskrift: "Utskrift", admin: "Administratör" };

export type GroupsVar = "ADMIN_GROUPS" | "PRINT_GROUPS";

function list(name: string): string[] {
  return (process.env[name] ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function roleGroups(name: GroupsVar): string[] {
  return list(name);
}

/** Om en konfigurerad grupp matchar någon av personens grupper. */
export function groupMatches(configured: string, groups: string[]): boolean {
  const c = configured.toLowerCase();
  return groups.some((g) => {
    const v = g.toLowerCase();
    return c.startsWith("pa.") ? v.startsWith(c) : v === c;
  });
}

/** Av tokenets grupper, de som någon roll nämner. Bara de sparas i sessionen, så cookien förblir liten. */
export function relevantGroups(groups: unknown): string[] {
  if (!Array.isArray(groups)) return [];
  const wanted = [...roleGroups("ADMIN_GROUPS"), ...roleGroups("PRINT_GROUPS")];
  return groups.map(String).filter((g) => wanted.some((w) => groupMatches(w, [g])));
}

/** Lokal utveckling utan KTH-inloggning: samma villkor som dev-inloggningen. DEV_ROLE väljer roll. */
function devRole(): Role | null {
  if (process.env.NODE_ENV === "production" || process.env.DEV_LOGIN !== "1") return null;
  return process.env.DEV_ROLE === "utskrift" ? "utskrift" : "admin";
}

export function roleOf(user: { email: string; groups?: string[] }): Role | null {
  const dev = devRole();
  if (dev) return dev;
  const email = user.email.toLowerCase();
  const groups = user.groups ?? [];
  const has = (emails: string, groupsVar: GroupsVar) =>
    list(emails).some((e) => e.toLowerCase() === email) || roleGroups(groupsVar).some((g) => groupMatches(g, groups));
  if (has("ADMIN_EMAILS", "ADMIN_GROUPS")) return "admin";
  if (has("PRINT_EMAILS", "PRINT_GROUPS")) return "utskrift";
  return null;
}
