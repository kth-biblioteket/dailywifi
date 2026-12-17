# dailywifi

Liten tjänst som äger gäst-wifi-koden (nätverk KTHOPEN, användare kthb-dayguest) och ersätter `/dailywifi` i Smartsigntools.

- **Kiosk-API:** `GET <prefix>/api/v1/dailywifi` svarar med dagens kod som JSON: `{"code":"fibemuzy","date":"2027-03-15"}`. Inga parametrar. IP-spärrat via `WIFI_ALLOWED_IPS`. Fel svarar också med JSON: `{"error":"forbidden"}` (403) och `{"error":"no_code"}` (404, dagens kod saknas). Dagen räknas i svensk tid.
- **Utskriftssida:** `<prefix>/` bakom KTH-inloggning (librarytools-auth). Visar dagens kod, valfri dag eller en månadslista.
- **Uppladdning:** `<prefix>/upload`. Textfil med en `#`-rad och sedan `lösenord(8 tecken) löpnummer ÅÅÅÅ-MM-DD`. Datumet är nyckeln. En felaktig rad avvisar hela filen.

Stack: Next.js 16, TypeScript, Nodes inbyggda `node:sqlite` (en fil på volymen `/data`, ingen Prisma), `jose`. Inloggningen följer samma mönster som bookingtools (`src/proxy.ts`).

## Utveckling

```bash
npm install
# skapa .env med DATABASE_PATH, SESSION_SECRET (minst 32 tecken) och KTH_AUTH_JWKS_URL
npm run dev
npm test
```

Schemat skapas av appen själv (`PRAGMA user_version`); nya steg läggs sist i `MIGRATIONS` i `src/lib/db.ts`. Kräver Node 22.13 eller nyare.

## Drift

Se `docker-compose.yml` och `dailywifi.env.example`. `BASE_PATH` måste vara samma vid `docker build --build-arg BASE_PATH=/dailywifi` och vid körning.

## CI och driftsättning

Samma upplägg som bookingtools. En push till `main` (prod, `apps.lib.kth.se`) eller `ref` (`apps-ref.lib.kth.se`) bygger och pushar `ghcr.io/kth-biblioteket/dailywifi:<gren>` och anropar sedan driftswebhooken. Repot behöver hemligheterna `DEPLOY_TOKEN` och `WEBHOOK_SECRET`. Bilden bakas med `BASE_PATH=/dailywifi`; samma värde som `PATHPREFIX` i `.env` på servern.
