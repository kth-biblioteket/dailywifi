import Link from "next/link";
import { redirect } from "next/navigation";
import { getCode, listMonth } from "@/lib/db";
import { isValidDate } from "@/lib/parse";
import { todayStockholm } from "@/lib/dates";
import { canUpload, getCurrentUser } from "@/lib/session";
import { Brand, Shell } from "@/components/shell";
import PrintButton from "./print-button";

export const dynamic = "force-dynamic";

const NETWORK = process.env.WIFI_NETWORK ?? "KTHOPEN";
const USERNAME = process.env.WIFI_USERNAME ?? "kthb-dayguest";

function longDate(date: string) {
  return new Intl.DateTimeFormat("sv-SE", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(date + "T00:00:00Z"),
  );
}

export default async function Page({ searchParams }: { searchParams: Promise<{ date?: string; month?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const sp = await searchParams;
  const today = todayStockholm();
  const month = sp.month && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.month) ? sp.month : null;
  const date = sp.date && isValidDate(sp.date) ? sp.date : today;

  const rows = month ? listMonth(month) : [];
  const single = month ? null : getCode(date);

  return (
    <Shell
      title="Gäst-wifi"
      lead={`Dagens kod till gästnätet ${NETWORK}. Välj en annan dag eller en månadslista och skriv ut.`}
      user={{ name: user.name, email: user.email, canUpload: canUpload(user) }}
      current="print"
    >
      <div className="controls noprint">
        <form className="inline" method="get">
          <label>
            Dag <input type="date" name="date" defaultValue={date} />
          </label>
          <button type="submit">Visa</button>
          <Link className="btn secondary" href="/">Idag</Link>
        </form>
        <form className="inline" method="get">
          <label>
            Månadslista <input type="month" name="month" defaultValue={month ?? today.slice(0, 7)} />
          </label>
          <button type="submit">Visa</button>
        </form>
      </div>

      {month ? (
        rows.length === 0 ? (
          <p className="notice err">Inga koder finns för {month}.</p>
        ) : (
          <>
            <div className="actions noprint"><PrintButton /></div>
            <h2 className="h-section">Gäst-wifi {month}</h2>
            <p className="muted">Nätverk {NETWORK}, användarnamn {USERNAME}</p>
            <table className="list">
              <thead>
                <tr><th>Datum</th><th>Lösenord</th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.date}><td>{r.date}</td><td className="code">{r.code}</td></tr>
                ))}
              </tbody>
            </table>
          </>
        )
      ) : single ? (
        <>
          <div className="actions noprint"><PrintButton /></div>
          <section className="card">
            <div className="card-brand"><Brand /></div>
            <p className="date">{longDate(date)}</p>
            <p className="label">Lösenord</p>
            <p className="code">{single.code}</p>
            <dl>
              <dt>Nätverk</dt><dd>{NETWORK}</dd>
              <dt>Användarnamn</dt><dd>{USERNAME}</dd>
            </dl>
          </section>
        </>
      ) : (
        <p className="notice err">Ingen kod finns för {date}.</p>
      )}
    </Shell>
  );
}
