import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Spårar bara de filer som körs, så produktionsbilden blir liten.
  output: "standalone",
  // Sätts bara för en produktionsbygge som körs under en Traefik-PathPrefix.
  // Måste ha samma värde vid bygge (se BASE_PATH i Dockerfile) och vid körning.
  ...(process.env.BASE_PATH ? { basePath: process.env.BASE_PATH } : {}),
};

export default nextConfig;
