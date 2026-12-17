import { ping } from "@/lib/db";

export const dynamic = "force-dynamic";

// För Docker-healthcheck. Avslöjar ingenting om koderna.
export function GET() {
  return ping() ? Response.json({ ok: true }) : Response.json({ ok: false }, { status: 503 });
}
