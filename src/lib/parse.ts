// Ren parsning av kodfiler. Ingen databas, inga Next-importer, så den kan testas direkt.
//
// Två radformat känns igen, rad för rad:
//   1. Genereringsfilen:  lösenord löpnummer ÅÅÅÅ-MM-DD     (kommentarsrader börjar med #)
//   2. Excel-tabellen:    Veckodag  Datum  Lösenord          (med eller utan rubrikrad)
// Fälten i Excel-formatet kan vara åtskilda av tabb (kopierat från Excel), semikolon (CSV) eller mellanslag.
// En .xlsx-fil görs om till tabbseparerad text i `xlsx.ts` och går sedan samma väg.

export type ParsedRow = { code: string; serial: number | null; date: string };
export type ParseResult = {
  rows: ParsedRow[];
  header: string | null;
  errors: string[];
  gaps: string[]; // saknade datum mellan första och sista raden
};

export const CODE_LENGTH = 8;
const CODE_RE = new RegExp(`^\\S{${CODE_LENGTH}}$`);
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidDate(s: string): boolean {
  const m = DATE_RE.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

function addDays(date: string, n: number): string {
  const dt = new Date(date + "T00:00:00Z");
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}

/** Delar en rad i fält. Tabb eller semikolon räknas som avgränsare om de finns, annars mellanslag. */
function splitLine(line: string): string[] {
  const parts = /[\t;]/.test(line) ? line.split(/[\t;]/) : line.split(/\s+/);
  return parts.map((p) => p.trim().replace(/^"(.*)"$/, "$1"));
}

const looksLikeDate = (s: string) => DATE_RE.test(s);

/** En rubrikrad (Veckodag Datum Lösenord) har ingen datumpost men ordet datum/date. */
function isTableHeader(fields: string[]) {
  return !fields.some(looksLikeDate) && fields.some((f) => /^(datum|date)$/i.test(f));
}

export function parseCodeFile(text: string): ParseResult {
  const rows: ParsedRow[] = [];
  const errors: string[] = [];
  const seen = new Map<string, number>();
  let header: string | null = null;

  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  lines.forEach((raw, i) => {
    const line = raw.trim();
    const n = i + 1;
    // Tomma rader, även sådana som bara består av avgränsare (tomma Excel-rader).
    if (line === "" || /^[\t;,\s]*$/.test(line)) return;
    if (line.startsWith("#")) {
      if (header === null) header = line.slice(1).trim();
      return;
    }

    // Avgränsare i slutet (tomma kolumner från Excel) ska inte räknas som fält.
    const fields = splitLine(line);
    while (fields.length > 0 && fields[fields.length - 1] === "") fields.pop();
    if (isTableHeader(fields)) return;

    if (fields.length !== 3) {
      errors.push(`Rad ${n}: förväntade tre fält (lösenord löpnummer datum, eller veckodag datum lösenord), fick ${fields.length}.`);
      return;
    }

    let code: string;
    let serialStr: string | null;
    let date: string;
    if (looksLikeDate(fields[2])) {
      [code, serialStr, date] = fields; // lösenord löpnummer datum
    } else if (looksLikeDate(fields[1])) {
      [, date, code] = fields; // veckodag datum lösenord
      serialStr = null;
    } else {
      // Inget fält ser ut som ett datum: felmeddelandet gäller datumet, oavsett format.
      errors.push(`Rad ${n}: hittar inget datum i formatet ÅÅÅÅ-MM-DD.`);
      return;
    }

    let ok = true;
    if (!CODE_RE.test(code)) {
      errors.push(`Rad ${n}: lösenordet ska vara exakt ${CODE_LENGTH} tecken (fick ${code.length}).`);
      ok = false;
    }
    if (serialStr !== null && !/^\d+$/.test(serialStr)) {
      errors.push(`Rad ${n}: löpnumret ska vara ett heltal.`);
      ok = false;
    }
    if (!isValidDate(date)) {
      errors.push(`Rad ${n}: ogiltigt datum "${date}" (ska vara ÅÅÅÅ-MM-DD).`);
      ok = false;
    }
    if (!ok) return;
    const prev = seen.get(date);
    if (prev !== undefined) {
      errors.push(`Rad ${n}: datumet ${date} finns redan på rad ${prev}.`);
      return;
    }
    seen.set(date, n);
    rows.push({ code, serial: serialStr === null ? null : Number(serialStr), date });
  });

  if (rows.length === 0 && errors.length === 0) errors.push("Filen innehåller inga kodrader.");

  const gaps: string[] = [];
  if (errors.length === 0) {
    const dates = rows.map((r) => r.date).sort();
    const have = new Set(dates);
    for (let d = dates[0]; d < dates[dates.length - 1]; d = addDays(d, 1)) {
      if (!have.has(d)) gaps.push(d);
    }
  }
  return { rows, header, errors, gaps };
}
