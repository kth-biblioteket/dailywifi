import { NextRequest } from "next/server";
import { getCode } from "@/lib/db";
import { todayStockholm } from "@/lib/dates";
import { clientIp, ipAllowed } from "@/lib/ip";

// Dagens kod som JSON: {"code":"fibemuzy","date":"2027-03-15"}. IP-spärrat.
// Inga parametrar behövs. Fel svarar också med JSON: {"error":"forbidden"} (403)
// eller {"error":"no_code"} (404).

export const dynamic = "force-dynamic";

const HEADERS = {
  "Cache-Control": "no-store",
  // Kioskernas sidor ligger på en annan adress (S3) och hämtar koden med fetch.
  "Access-Control-Allow-Origin": "*",
};

export async function GET(request: NextRequest) {
  const allow = process.env.WIFI_ALLOWED_IPS ?? "";
  // Utan lista släpps ingen in i produktion. I utveckling är spärren av.
  if (allow || process.env.NODE_ENV === "production") {
    const hops = Number(process.env.TRUSTED_PROXY_HOPS ?? "1");
    const ip = clientIp(request.headers.get("x-forwarded-for"), request.headers.get("x-real-ip"), hops);
    if (!ip || !ipAllowed(ip, allow)) {
      return Response.json({ error: "forbidden" }, { status: 403, headers: HEADERS });
    }
  }

  const date = todayStockholm();
  const row = getCode(date);
  if (!row) return Response.json({ error: "no_code" }, { status: 404, headers: HEADERS });
  return Response.json({ code: row.code, date }, { status: 200, headers: HEADERS });
}

export function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Max-Age": "86400",
    },
  });
}
