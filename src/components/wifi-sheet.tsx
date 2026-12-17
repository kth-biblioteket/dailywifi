"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import kthLogo from "./kth-logo-blue.svg";

/**
 * Samma blad som kioskens kthb-wifi.html (tema "white"), med KTH-logotypen centrerad överst.
 * Stående ritas i 1080×2060 designpixlar, liggande i 1920×1050, och skalas med ytan.
 * ?layout=landscape | portrait tvingar en layout, annars väljs den efter ytans form.
 * Utskrift är alltid stående.
 */
export default function WifiSheet({
  dateSv,
  dateEn,
  network,
  username,
  code,
  layout,
}: {
  dateSv: string;
  dateEn: string;
  network: string;
  username: string;
  code: string;
  layout?: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(false);
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const check = () => setWide(el.clientWidth > el.clientHeight);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);

    // flushSync: ritas om stående innan webbläsaren mäter utskriftssidan.
    const on = () => flushSync(() => setPrinting(true));
    const off = () => flushSync(() => setPrinting(false));
    const mq = window.matchMedia("print");
    const onMq = () => (mq.matches ? on() : off());
    mq.addEventListener("change", onMq);
    window.addEventListener("beforeprint", on);
    window.addEventListener("afterprint", off);
    return () => {
      ro.disconnect();
      mq.removeEventListener("change", onMq);
      window.removeEventListener("beforeprint", on);
      window.removeEventListener("afterprint", off);
    };
  }, []);

  const forced = /^land/i.test(layout ?? "") ? true : /^port/i.test(layout ?? "") ? false : null;
  const land = printing ? false : (forced ?? wide);

  return (
    <div ref={wrap} className="ws-wrap">
      <div className={`ws${land ? " land" : ""}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="ws-logo" src={kthLogo.src} alt="KTH" />
        <h1>Gäst-Wi-Fi</h1>
        <div className="en" lang="en">Guest Wi-Fi</div>
        <div className="date">
          <b>{dateSv}</b>
          <span lang="en">{dateEn}</span>
        </div>
        <div className="sub">
          Anslut till nätverket {network}
          <br />
          <span lang="en">Connect to the network {network}</span>
        </div>
        <div className="card">
          <div className="row">
            <div className="label" lang="en">Network</div>
            <div className="value">{network}</div>
          </div>
          <div className="row">
            <div className="label" lang="en">Username</div>
            <div className="value">{username}</div>
          </div>
          <div className="row">
            <div className="label" lang="en">Network secret</div>
            <div className="value">{code}</div>
          </div>
        </div>
        <div className="note">
          För besökare utan KTH-konto. Ger tillgång till internet, ej bibliotekets resurser.
          <span lang="en">For visitors without a KTH account. Gives access to the internet, not the library&apos;s resources.</span>
        </div>
      </div>
    </div>
  );
}
