import Link from "next/link";
import { redirect } from "next/navigation";
import { getCode, listMonth, years as dbYears } from "@/lib/db";
import { isValidDate } from "@/lib/parse";
import { todayStockholm } from "@/lib/dates";
import { getCurrentUser, userRole } from "@/lib/session";
import { PageHeader } from "@/components/shell";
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

const MONTH_NAMES = Array.from({ length: 12 }, (_, i) => {
  const name = new Intl.DateTimeFormat("sv-SE", { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2000, i, 1)));
  return name.charAt(0).toUpperCase() + name.slice(1);
});

/** Flyttar ett datum (ÅÅÅÅ-MM-DD) n dagar framåt eller bakåt. */
function shiftDay(date: string, n: number) {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Flyttar en månad (ÅÅÅÅ-MM) n steg framåt eller bakåt. */
function shiftMonth(month: string, n: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; month?: string; y?: string; m?: string; layout?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!userRole(user)) redirect("/forbidden");

  const sp = await searchParams;
  const today = todayStockholm();
  // Månadslistan väljs med ?month=ÅÅÅÅ-MM (pilarna) eller ?y=ÅÅÅÅ&m=MM (rullgardinerna).
  const monthParam =
    sp.month ?? (sp.y && sp.m && /^\d{4}$/.test(sp.y) && /^\d{1,2}$/.test(sp.m) ? `${sp.y}-${sp.m.padStart(2, "0")}` : undefined);
  const month = monthParam && /^\d{4}-(0[1-9]|1[0-2])$/.test(monthParam) ? monthParam : null;
  const date = sp.date && isValidDate(sp.date) ? sp.date : today;

  const rows = month ? listMonth(month) : [];
  const single = month ? null : getCode(date);
  // Rullgardinerna visar vald månad, annars dagens. Åren är de som har koder, plus det valda året.
  const shownMonth = month ?? date.slice(0, 7);
  const yearOptions = [...new Set([...dbYears(), shownMonth.slice(0, 4)])].sort();

  return (
    <>
      <PageHeader title="Gäst-Wi-Fi" lead={`Dagens kod till gästnätet ${NETWORK}. Välj en annan dag eller en månadslista och skriv ut.`} />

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
            Månadslista
            <select name="m" defaultValue={shownMonth.slice(5)} aria-label="Månad">
              {MONTH_NAMES.map((name, i) => (
                <option key={name} value={String(i + 1).padStart(2, "0")}>{name}</option>
              ))}
            </select>
          </label>
          <select name="y" defaultValue={shownMonth.slice(0, 4)} aria-label="År">
            {yearOptions.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <button type="submit">Visa</button>
        </form>
      </div>

      {month ? (
        rows.length === 0 ? (
          <p className="notice err">Inga koder finns för {month}.</p>
        ) : (
          <section className="month-sheet">
            <nav className="month-nav noprint" aria-label="Byt månad">
              <Link href={`/?month=${shiftMonth(month, -1)}`}>‹ Föregående månad</Link>
              <PrintButton />
              <Link className="next" href={`/?month=${shiftMonth(month, 1)}`}>Nästa månad ›</Link>
            </nav>
            <div className="month-card">
              <header className="month-head">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="ws-logo" src={kthLogo.src} alt="KTH" />
                <div>
                  <h2>Gäst-Wi-Fi {MONTH_NAMES[Number(month.slice(5)) - 1]} {month.slice(0, 4)}</h2>
                  <p className="sub-month">Nätverk {NETWORK} · användarnamn {USERNAME}</p>
                </div>
              </header>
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
            </div>
          </section>
        )
      ) : (
        <>
          <nav className="day-nav noprint" aria-label="Byt dag">
            <Link href={`/?date=${shiftDay(date, -1)}`}>‹ Föregående dag</Link>
            {single ? <PrintButton /> : <span />}
            <Link className="next" href={`/?date=${shiftDay(date, 1)}`}>Nästa dag ›</Link>
          </nav>
          {single ? (
            <WifiSheet
              dateSv={longDate(date, "sv-SE")}
              dateEn={longDate(date, "en-GB")}
              network={NETWORK}
              username={USERNAME}
              code={single.code}
              layout={sp.layout}
            />
          ) : (
            <p className="notice err">Ingen kod finns för {date}.</p>
          )}
        </>
      )}
    </>
  );
}
