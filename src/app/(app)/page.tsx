import Link from "next/link";
import { redirect } from "next/navigation";
import { getCode, listMonth } from "@/lib/db";
import { isValidDate } from "@/lib/parse";
import { todayStockholm } from "@/lib/dates";
import { getCurrentUser } from "@/lib/session";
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
    <>
      <PageHeader title="Gäst-wifi" lead={`Dagens kod till gästnätet ${NETWORK}. Välj en annan dag eller en månadslista och skriv ut.`} />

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
        {hasSomethingToPrint && <PrintButton />}
      </div>

      {month ? (
        rows.length === 0 ? (
          <p className="notice err">Inga koder finns för {month}.</p>
        ) : (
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
        <p className="notice err">Ingen kod finns för {date}.</p>
      )}
    </>
  );
}
