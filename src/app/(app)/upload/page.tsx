import { redirect } from "next/navigation";
import Link from "next/link";
import { recentImports, stats } from "@/lib/db";
import { canUpload, getCurrentUser, userRole } from "@/lib/session";
import { PageHeader } from "@/components/shell";
import UploadForm from "./upload-form";

export const dynamic = "force-dynamic";

export default async function UploadPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/upload");
  if (!userRole(user)) redirect("/forbidden");

  if (!canUpload(user)) {
    return (
      <>
        <PageHeader title="Ingen behörighet" />
        <p className="notice err">Du har inte behörighet att ladda upp koder.</p>
        <Link href="/">Till utskriftssidan</Link>
      </>
    );
  }

  const { count, first, last } = stats();
  const logs = recentImports(10);

  return (
    <>
      <PageHeader
        title="Ladda upp koder"
        lead={
          <>
            Ladda upp en Excel-fil (<code>.xlsx</code>) med kolumnerna <code>Veckodag</code>, <code>Datum</code> och{" "}
            <code>Lösenord</code>, eller en textfil från genereringen (<code>lösenord löpnummer ÅÅÅÅ-MM-DD</code>,
            kommentarsrader börjar med <code>#</code>). Lösenordet ska vara 8 tecken. Finns datumet redan skrivs
            koden över, och flera år kan ligga i samma fil. Om någon rad är fel avvisas hela filen och inget sparas.
          </>
        }
      />

      <p className="muted">
        Lagrat nu: {count} koder{first ? `, ${first} till ${last}` : ""}.
      </p>

      <UploadForm />

      {logs.length > 0 && (
        <>
          <h2 className="h-section">Senaste uppladdningar</h2>
          <table className="list">
            <thead><tr><th>När</th><th>Av</th><th>Fil</th><th>Rader</th><th>Period</th></tr></thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td>{new Date(l.at).toLocaleString("sv-SE", { timeZone: "Europe/Stockholm" }).slice(0, 16)}</td>
                  <td>{l.by}</td>
                  <td>{l.filename}</td>
                  <td>{l.rows}</td>
                  <td>{l.firstDate} – {l.lastDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </>
  );
}
