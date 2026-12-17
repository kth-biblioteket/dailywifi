"use client";

import { useActionState } from "react";
import { uploadCodes, type UploadState } from "./actions";

export default function UploadForm() {
  const [state, action, pending] = useActionState<UploadState, FormData>(uploadCodes, { status: "idle" });
  return (
    <>
      <form action={action} className="inline">
        <input type="file" name="file" accept=".txt,.csv,.xlsx,text/plain,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" required />
        <button type="submit" disabled={pending}>{pending ? "Laddar upp…" : "Ladda upp"}</button>
      </form>

      {state.status === "error" && (
        <div className="notice err">
          <strong>Filen avvisades. Inget har sparats.</strong>
          <ul>{state.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
        </div>
      )}
      {state.status === "ok" && (
        <div className="notice ok">
          <strong>{state.rows} koder sparade</strong>, {state.firstDate} till {state.lastDate}.
          {state.header && <div className="muted">Filhuvud: {state.header}</div>}
          {state.gaps.length > 0 && (
            <div>
              Saknade datum ({state.gaps.length}): {state.gaps.slice(0, 10).join(", ")}
              {state.gaps.length > 10 ? " …" : ""}
            </div>
          )}
        </div>
      )}
    </>
  );
}
