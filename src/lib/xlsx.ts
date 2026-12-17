import "server-only";
import { readSheet } from "read-excel-file/node";

/** En .xlsx-fil är ett zip-arkiv och börjar med "PK". */
export function isXlsx(bytes: Uint8Array): boolean {
  return bytes.length > 4 && bytes[0] === 0x50 && bytes[1] === 0x4b;
}

function cellText(v: unknown): string {
  if (v === null || v === undefined) return "";
  // Datumceller kommer som Date. Excel lagrar dem utan tidszon, så UTC-delarna är de som står i cellen.
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).trim();
}

/**
 * Läser första bladet i en .xlsx och ger tabbseparerad text, en rad per Excel-rad,
 * så att radnumren i felmeddelandena stämmer med radnumren i Excel.
 */
export async function xlsxToText(bytes: Uint8Array): Promise<string> {
  const data = await readSheet(Buffer.from(bytes));
  return data.map((row) => row.map(cellText).join("\t")).join("\n");
}
