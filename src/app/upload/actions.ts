"use server";

import { importCodes } from "@/lib/db";
import { parseCodeFile } from "@/lib/parse";
import { canUpload, getCurrentUser } from "@/lib/session";

export type UploadState =
  | { status: "idle" }
  | { status: "error"; errors: string[] }
  | { status: "ok"; rows: number; firstDate: string; lastDate: string; gaps: string[]; header: string | null };

const MAX_BYTES = 256 * 1024;

export async function uploadCodes(_prev: UploadState, formData: FormData): Promise<UploadState> {
  const user = await getCurrentUser();
  if (!user || !canUpload(user)) return { status: "error", errors: ["Du har inte behörighet att ladda upp koder."] };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { status: "error", errors: ["Välj en fil."] };
  if (file.size > MAX_BYTES) return { status: "error", errors: ["Filen är för stor."] };

  const parsed = parseCodeFile(await file.text());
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

  return { status: "ok", rows: parsed.rows.length, firstDate, lastDate, gaps: parsed.gaps, header: parsed.header };
}
