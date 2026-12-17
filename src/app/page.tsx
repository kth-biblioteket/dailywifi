import Link from "next/link";
import { redirect } from "next/navigation";
import { getCode, listMonth } from "@/lib/db";
import { isValidDate } from "@/lib/parse";
import { todayStockholm } from "@/lib/dates";
import { BASE_PATH } from "@/lib/http";
import { canUpload, getCurrentUser } from "@/lib/session";
import WifiSheet from "@/components/wifi-sheet";
import kthLogo from "@/components/kth-logo-blue.svg";
import PrintButton from "./print-button";

export const dynamic = "force-dynamic";

const NETWORK = process.env.WIFI_NETWORK ?? "KTHOPEN";
const USERNAME = process.env.WIFI_USERNAME ?? "kthb-dayguest";

function longDate(date: string, locale: string) {
  const text = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date + "T00:00:00Z"));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; month?: string; layout?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const sp = await searchParams;
  const today = todayStockholm();
  const month = sp.month && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.month) ? sp.month : null;
  const date = sp.date && isValidDate(sp.date) ? sp.date : today;

  const rows = month ? listMonth(month) : [];
  const single = month ? null : getCode(date);
  const hasSomethingToPrint = month ? rows.length > 0 : !!single;

  return (
    <div className="print-page">
      <header className="toolbar noprint">
        <nav aria-label="Huvudmeny">
          <Link href="/" aria-current="page">Utskrift</Link>
          {canUpload(user) && <Link href="/upload">Ladda upp koder</Link>}
        </nav>
        <form className="inline" method="get">
          <label>
            Dag <input type="date" name="date" defaultValue={date} />
          </label>
          <button type="submit">Visa</button>
          <Link className="btn secondary" href="/">Idag</Link>
        </form>
        <form className="inline" method="get">
          <label>
            Månad <input type="month" name="month" defaultValue={month ?? today.slice(0, 7)} />
          </label>
          <button type="submit">Lista</button>
        </form>
        {hasSomethingToPrint && <PrintButton />}
        <span className="spacer" />
        <span className="who" title={user.email}>{user.name || user.email}</span>
        <form action={`${BASE_PATH}/logout`} method="post">
          <button type="submit" className="linklike">Logga ut</button>
        </form>
      </header>

      {month ? (
        rows.length === 0 ? (
          <div className="content"><p className="notice err">Inga koder finns för {month}.</p></div>
        ) : (
          <div style={{ overflow: "auto" }}>
            <section className="month-sheet">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="ws-logo" src={kthLogo.src} alt="KTH" />
              <h2>Gäst-Wi-Fi {month}</h2>
              <p className="sub-month">Nätverk {NETWORK} · användarnamn {USERNAME}</p>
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
            </section>
          </div>
        )
      ) : single ? (
        <WifiSheet
          dateSv={longDate(date, "sv-SE")}
          dateEn={longDate(date, "en-GB")}
          network={NETWORK}
          username={USERNAME}
          code={single.code}
          layout={sp.layout}
        />
      ) : (
        <div className="content"><p className="notice err">Ingen kod finns för {date}.</p></div>
      )}
    </div>
  );
}
