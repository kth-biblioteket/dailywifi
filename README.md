# dailywifi

Liten tjänst som äger gäst-wifi-koden (nätverk KTHOPEN, användare kthb-dayguest) och ersätter `/dailywifi` i Smartsigntools.

- **Kiosk-API:** `GET <prefix>/api/v1/dailywifi` svarar med dagens kod som JSON: `{"code":"fibemuzy","date":"2027-03-15"}`. Inga parametrar. IP-spärrat via `WIFI_ALLOWED_IPS`. Fel svarar också med JSON: `{"error":"forbidden"}` (403) och `{"error":"no_code"}` (404, dagens kod saknas). Dagen räknas i svensk tid.
- **Utskriftssida:** `<prefix>/` bakom KTH-inloggning (librarytools-auth). Visar dagens kod, valfri dag eller en månadslista.
- **Uppladdning:** `<prefix>/upload`. Textfil med en `#`-rad och sedan `lösenord(8 tecken) löpnummer ÅÅÅÅ-MM-DD`. Datumet är nyckeln. En felaktig rad avvisar hela filen.

Stack: Next.js 16, TypeScript, Nodes inbyggda `node:sqlite` (en fil på volymen `/data`, ingen Prisma), `jose`. Inloggningen följer samma mönster som bookingtools (`src/proxy.ts`).

## Utveckling

```bash
npm install
npm run dev     # http://localhost:3000/ (BASE_PATH är tomt lokalt)
npm test
```

Skapa en `.env` med:

```
DATABASE_PATH="./data/dev.db"
SESSION_SECRET="minst-32-tecken-lokal-hemlighet-xxxxx"
KTH_AUTH_JWKS_URL="http://localhost:9999/mrbs/.well-known/jwks.json"
DEV_LOGIN=1
```

`DEV_LOGIN=1` ger en inloggning utan KTH (användare "Utvecklare (lokal)"): öppna `/login` så hamnar du inloggad på utskriftssidan. Den fungerar bara när Next körs i utvecklingsläge (`npm run dev`), aldrig i produktionsbilden, även om variabeln skulle sättas där. `DEV_ROLE=utskrift` provar rollen utan uppladdning (standard är admin). Tomt `WIFI_ALLOWED_IPS` stänger av IP-spärren i utveckling; sätt en lista för att prova spärren (skicka då `X-Forwarded-For` med curl).

Schemat skapas av appen själv (`PRAGMA user_version`); nya steg läggs sist i `MIGRATIONS` i `src/lib/db.ts`. Kräver Node 22.13 eller nyare.

## Drift

Se `docker-compose.yml` och `dailywifi.env.example`.

Skapa `SESSION_SECRET` (signerar sessionscookien, minst 32 tecken) med:

```bash
openssl rand -base64 48
```

Lägg resultatet i `dailywifi.env` på servern, utan citattecken och på en rad: `SESSION_SECRET=...`. Använd olika värden på ref och prod. Byts den loggas alla ut, vilket är ofarligt. `BASE_PATH` måste vara samma vid `docker build --build-arg BASE_PATH=/dailywifi` och vid körning.

## Behörighet

Som i publicomtools: roller från e-postlistor och KTH-grupper, och högsta rollen gäller. Den som är inloggad men saknar roll hamnar på `/forbidden`.

| Roll | Får | Variabler i `dailywifi.env` |
|---|---|---|
| admin | se, skriva ut och ladda upp koder | `ADMIN_EMAILS`, `ADMIN_GROUPS` |
| utskrift | se och skriva ut | `PRINT_EMAILS`, `PRINT_GROUPS` |

Flera värden skrivs på en rad med komma emellan, till exempel `ADMIN_EMAILS=anna@kth.se,bo@kth.se` och `PRINT_GROUPS=pa.anstallda.T.TR,app.bibliotek.wifi`. Mellanslag runt kommatecknen gör inget, och e-post matchas utan hänsyn till versaler.

Grupperna kommer från `librarytools-auth`, som slår upp dem i ldap-api vid inloggning (dess `LDAP_API_URL`, `LDAP_API_KEY` och `LDAP_GROUP_PREFIXES`). `pa.…`-grupper matchar som prefix, så `pa.anstallda.T.TR` är hela biblioteket. Kiosk-API:et påverkas inte: det styrs bara av `WIFI_ALLOWED_IPS`.

## CI och driftsättning

Samma upplägg som bookingtools. En push till `main` (prod, `apps.lib.kth.se`) eller `ref` (`apps-ref.lib.kth.se`) bygger och pushar `ghcr.io/kth-biblioteket/dailywifi:<gren>` och anropar sedan driftswebhooken. Repot behöver hemligheterna `DEPLOY_TOKEN` och `WEBHOOK_SECRET`. Bilden bakas med `BASE_PATH=/dailywifi`; samma värde som `PATHPREFIX` i `.env` på servern.
