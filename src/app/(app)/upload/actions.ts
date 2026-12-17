"use server";

import { revalidatePath } from "next/cache";
import { importCodes } from "@/lib/db";
import { parseCodeFile } from "@/lib/parse";
import { isXlsx, xlsxToText } from "@/lib/xlsx";
import { canUpload, getCurrentUser } from "@/lib/session";

export type UploadState =
  | { status: "idle" }
  | { status: "error"; errors: string[] }
  | { status: "ok"; rows: number; firstDate: string; lastDate: string; gaps: string[]; header: string | null };

const MAX_BYTES = 256 * 1024;
// Gräns för texten efter att ett Excel-blad packats upp (ett år är ca 15 KB).
const MAX_TEXT = 2 * 1024 * 1024;

export async function uploadCodes(_prev: UploadState, formData: FormData): Promise<UploadState> {
  const user = await getCurrentUser();
  if (!user || !canUpload(user)) return { status: "error", errors: ["Du har inte behörighet att ladda upp koder."] };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { status: "error", errors: ["Välj en fil."] };
  if (file.size > MAX_BYTES) return { status: "error", errors: ["Filen är för stor."] };

  const bytes = new Uint8Array(await file.arrayBuffer());
  let text: string;
  if (isXlsx(bytes)) {
    try {
      text = await xlsxToText(bytes);
    } catch (e) {
      console.error("Kunde inte läsa xlsx:", e);
      return { status: "error", errors: ["Kunde inte läsa Excel-filen. Kontrollera att den är en .xlsx-fil och inte skadad."] };
    }
    if (text.length > MAX_TEXT) return { status: "error", errors: ["Excel-bladet är för stort."] };
  } else if (bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0) {
    return { status: "error", errors: ["Gamla .xls-filer stöds inte. Spara om filen som .xlsx i Excel och ladda upp den igen."] };
  } else {
    text = new TextDecoder("utf-8").decode(bytes);
  }

  const parsed = parseCodeFile(text);
  if (parsed.errors.length > 0) {
    // Hela filen avvisas om någon rad är fel, så att databasen aldrig får en halv import.
    return { status: "error", errors: parsed.errors.slice(0, 25) };
  }

  const by = user.kthid ?? user.email ?? user.sub;
  const dates = parsed.rows.map((r) => r.date).sort();
  const firstDate = dates[0];
  const lastDate = dates[dates.length - 1];

  try {
    importCodes(parsed.rows, { by, filename: file.name.slice(0, 200), header: parsed.header, firstDate, lastDate });
  } catch (e) {
    console.error("Import misslyckades:", e);
    return { status: "error", errors: ["Databasen kunde inte spara filen. Inget har sparats."] };
  }

  // Så att "Lagrat nu" och uppladdningsloggen på sidan visar den nya importen direkt.
  revalidatePath("/upload");

  return { status: "ok", rows: parsed.rows.length, firstDate, lastDate, gaps: parsed.gaps, header: parsed.header };
}
