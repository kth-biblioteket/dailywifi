import { KthPattern } from "./kth-pattern";
import kthLogo from "./kth-logo-blue.svg";

/** KTH-logotyp med avdelare, samma uppbyggnad som i PubLiAdmin. */
export function Brand({ product = "Gäst-Wi-Fi", sub }: { product?: string; sub?: string }) {
  return (
    <span className="brand">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={kthLogo.src} alt="KTH" width={44} height={49} />
      <span className="brand-text">
        <span className="brand-org">KTH Biblioteket</span>
        <span className="brand-product">{product}</span>
        {sub && <span className="brand-sub">{sub}</span>}
      </span>
    </span>
  );
}

/** Det sandfärgade sidhuvudet med KTH:s linjemönster och sidans rubrik, som PageHeader i publicomtools. */
export function PageHeader({ title, lead }: { title: string; lead?: React.ReactNode }) {
  return (
    <section className="hero noprint">
      <KthPattern className="hero-pattern" />
      <div className="hero-inner">
        <h1>{title}</h1>
        {lead && <p className="lead">{lead}</p>}
      </div>
    </section>
  );
}
