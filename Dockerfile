# Produktionsbild för dailywifi. SQLite-filen (Nodes inbyggda node:sqlite) ligger
# på en volym i /data, så ingen databascontainer, Prisma eller openssl behövs.
# Node-versionen är pinnad till exakt patch och matchar .nvmrc/package.json.

FROM node:22.23.2-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22.23.2-alpine AS builder
WORKDIR /app
# Måste matcha PATHPREFIX i docker-compose.yml. Tomt = rotdomän.
ARG BASE_PATH=""
ENV BASE_PATH=${BASE_PATH}
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22.23.2-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
RUN addgroup -g 1001 -S nodejs && adduser -S nextjs -u 1001 \
 && mkdir /data && chown nextjs:nodejs /data

# --chown på varje COPY, inte ett avslutande `chown -R`, som skulle dubblera lagret.
# Standalone-utdata innehåller server.js och de node_modules den faktiskt använder.
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

USER nextjs
ENV DATABASE_PATH="/data/dailywifi.db"
VOLUME /data
EXPOSE 3000
# 127.0.0.1, inte localhost: Alpine löser localhost till IPv6 först, och Next lyssnar på IPv4.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -qO- "http://127.0.0.1:${PORT:-3000}${BASE_PATH}/api/health" >/dev/null || exit 1
# Schemat skapas av appen själv vid första databasanropet (PRAGMA user_version).
CMD ["node", "--disable-warning=ExperimentalWarning", "server.js"]
