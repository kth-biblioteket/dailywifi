import type { NextRequest } from "next/server";

export function publicHost(request: NextRequest) {
  return request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? request.nextUrl.host;
}

/** URL:en webbläsaren faktiskt bad om. Bakom Traefik kan request.nextUrl bära containerns egen http-adress. */
export function publicUrl(request: NextRequest) {
  const url = request.nextUrl.clone();
  const [hostname, port = ""] = publicHost(request).split(":");
  url.hostname = hostname;
  url.port = port;
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) url.protocol = proto.split(",")[0].trim() + ":";
  return url;
}

export const BASE_PATH = process.env.BASE_PATH ?? "";
