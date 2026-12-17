import "server-only";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { ParsedRow } from "@/lib/parse";

// Node:s inbyggda SQLite (ingen extern databas, inget Prisma). Filen ligger
// på DATABASE_PATH; i Docker är det /data/dailywifi.db på en volym.

// Schemat versionshanteras med PRAGMA user_version. Lägg nya steg sist i listan.
const MIGRATIONS: string[] = [
  `
  CREATE TABLE wifi_code (
    date        TEXT PRIMARY KEY,           -- ÅÅÅÅ-MM-DD, svensk tid
    code        TEXT NOT NULL,
    serial      INTEGER,                    -- löpnumret ur filen, sparas bara
    imported_at TEXT NOT NULL,
    imported_by TEXT NOT NULL
  ) STRICT;
  CREATE TABLE import_log (                 -- aldrig själva koderna
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    at         TEXT NOT NULL,
    by         TEXT NOT NULL,
    filename   TEXT,
    header     TEXT,
    rows       INTEGER NOT NULL,
    first_date TEXT NOT NULL,
    last_date  TEXT NOT NULL
  ) STRICT;
  `,
];

const g = globalThis as unknown as { __dailywifiDb?: DatabaseSync };

function open(): DatabaseSync {
  const path = resolve(process.env.DATABASE_PATH ?? "./data/dailywifi.db");
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000; PRAGMA synchronous = NORMAL;");

  const current = (db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;
  for (let v = current; v < MIGRATIONS.length; v++) {
    db.exec("BEGIN");
    try {
      db.exec(MIGRATIONS[v]);
      db.exec(`PRAGMA user_version = ${v + 1}`);
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  return db;
}

/** Öppnas första gången den behövs, så att `next build` aldrig rör databasen. */
function db(): DatabaseSync {
  return (g.__dailywifiDb ??= open());
}

export type ImportLogRow = {
  id: number;
  at: string;
  by: string;
  filename: string | null;
  rows: number;
  firstDate: string;
  lastDate: string;
};

export function getCode(date: string): { code: string } | null {
  return (db().prepare("SELECT code FROM wifi_code WHERE date = ?").get(date) as { code: string } | undefined) ?? null;
}

export function listMonth(month: string): { date: string; code: string }[] {
  return db()
    .prepare("SELECT date, code FROM wifi_code WHERE date LIKE ? ORDER BY date")
    .all(`${month}-%`) as { date: string; code: string }[];
}

export function stats(): { count: number; first: string | null; last: string | null } {
  const r = db().prepare("SELECT COUNT(*) AS count, MIN(date) AS first, MAX(date) AS last FROM wifi_code").get() as {
    count: number;
    first: string | null;
    last: string | null;
  };
  return r;
}

/** Åren som har minst en kod, stigande. */
export function years(): string[] {
  return (db().prepare("SELECT DISTINCT substr(date, 1, 4) AS y FROM wifi_code ORDER BY y").all() as { y: string }[]).map((r) => r.y);
}

export function recentImports(limit = 10): ImportLogRow[] {
  const rows = db()
    .prepare("SELECT id, at, by, filename, rows, first_date, last_date FROM import_log ORDER BY id DESC LIMIT ?")
    .all(limit) as { id: number; at: string; by: string; filename: string | null; rows: number; first_date: string; last_date: string }[];
  return rows.map((r) => ({ id: r.id, at: r.at, by: r.by, filename: r.filename, rows: r.rows, firstDate: r.first_date, lastDate: r.last_date }));
}

/** Allt eller inget: en transaktion för alla rader och loggraden. Samma datum skrivs över. */
export function importCodes(
  rows: ParsedRow[],
  meta: { by: string; filename: string | null; header: string | null; firstDate: string; lastDate: string },
): void {
  const d = db();
  const now = new Date().toISOString();
  const upsert = d.prepare(
    `INSERT INTO wifi_code (date, code, serial, imported_at, imported_by) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(date) DO UPDATE SET code = excluded.code, serial = excluded.serial,
       imported_at = excluded.imported_at, imported_by = excluded.imported_by`,
  );
  const log = d.prepare(
    "INSERT INTO import_log (at, by, filename, header, rows, first_date, last_date) VALUES (?, ?, ?, ?, ?, ?, ?)",
  );
  d.exec("BEGIN IMMEDIATE");
  try {
    for (const r of rows) upsert.run(r.date, r.code, r.serial, now, meta.by);
    log.run(now, meta.by, meta.filename, meta.header, rows.length, meta.firstDate, meta.lastDate);
    d.exec("COMMIT");
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}

export function ping(): boolean {
  try {
    db().prepare("SELECT 1").get();
    return true;
  } catch {
    return false;
  }
}
