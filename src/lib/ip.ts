// IP-spärr för kiosk-API:t. Ren logik, ingen Next-import.

function ipv4ToInt(ip: string): number | null {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip);
  if (!m) return null;
  const o = m.slice(1).map(Number);
  if (o.some((x) => x > 255)) return null;
  return ((o[0] << 24) | (o[1] << 16) | (o[2] << 8) | o[3]) >>> 0;
}

/** Ta bort "::ffff:" och eventuell port. */
export function normalizeIp(raw: string): string {
  let ip = raw.trim();
  if (ip.startsWith("::ffff:")) ip = ip.slice(7);
  if (/^\d+\.\d+\.\d+\.\d+:\d+$/.test(ip)) ip = ip.split(":")[0];
  return ip;
}

/** Matchar en IP mot en lista med enskilda adresser och IPv4-CIDR (t.ex. 130.237.0.0/16). */
export function ipAllowed(ip: string, allowList: string): boolean {
  const entries = allowList.split(",").map((s) => s.trim()).filter(Boolean);
  const client = normalizeIp(ip);
  const clientInt = ipv4ToInt(client);
  for (const entry of entries) {
    const [base, bitsStr] = entry.split("/");
    if (bitsStr === undefined) {
      if (normalizeIp(base) === client) return true;
      continue;
    }
    const bits = Number(bitsStr);
    const baseInt = ipv4ToInt(base);
    if (clientInt === null || baseInt === null || !Number.isInteger(bits) || bits < 0 || bits > 32) continue;
    const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
    if ((clientInt & mask) === (baseInt & mask)) return true;
  }
  return false;
}

/**
 * Klientens IP bakom Traefik. Traefik lägger till adressen den såg sist i
 * X-Forwarded-For, så första posten kan vara förfalskad av klienten.
 * Därför räknas det inifrån: hops = antal betrodda proxyer (standard 1).
 */
export function clientIp(xForwardedFor: string | null, realIp: string | null, hops = 1): string | null {
  if (xForwardedFor) {
    const parts = xForwardedFor.split(",").map((s) => s.trim()).filter(Boolean);
    const idx = parts.length - hops;
    if (idx >= 0) return parts[idx];
    if (parts.length) return parts[0];
  }
  return realIp ? realIp.trim() : null;
}
