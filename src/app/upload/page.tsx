import Link from "next/link";
import { redirect } from "next/navigation";
import { recentImports, stats } from "@/lib/db";
import { canUpload, getCurrentUser } from "@/lib/session";
import UploadForm from "./upload-form";

export const dynamic = "force-dynamic";

export default async function UploadPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/upload");
  if (!canUpload(user)) {
    return (
      <main>
        <p className="notice err">Du har inte behörighet att ladda upp koder.</p>
        <Link href="/">Till utskriftssidan</Link>
      </main>
    );
  }

  const { count, first, last } = stats();
  const logs = recentImports(10);

  return (
    <main>
      <header className="bar">
        <h1>Ladda upp koder</h1>
        <nav><Link href="/">Till utskriftssidan</Link></nav>
      </header>

      <p>
        Filen har en kommentarsrad som börjar med <code>#</code>, sedan en rad per dag:{" "}
        <code>lösenord(8 tecken) löpnummer ÅÅÅÅ-MM-DD</code>. Finns datumet redan skrivs koden över.
        Om någon rad är fel avvisas hela filen.
      </p>
      <p className="muted">
        Lagrat nu: {count} koder{first ? `, ${first} till ${last}` : ""}.
      </p>

      <UploadForm />

      {logs.length > 0 && (
        <>
          <h2>Senaste uppladdningar</h2>
          <table className="list">
            <thead><tr><th>När</th><th>Av</th><th>Fil</th><th>Rader</th><th>Period</th></tr></thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td>{l.at.replace("T", " ").slice(0, 16)}</td>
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
    </main>
  );
}
