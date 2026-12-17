import Link from "next/link";
import { BASE_PATH } from "@/lib/http";
import { KthPattern } from "./kth-pattern";
import kthLogo from "./kth-logo-blue.svg";

/** KTH-logotyp med avdelare, samma uppbyggnad som i PubLiAdmin. */
export function Brand({ product = "Gäst-wifi" }: { product?: string }) {
  return (
    <span className="brand">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={kthLogo.src} alt="KTH" width={44} height={49} />
      <span className="brand-text">
        <span className="brand-org">KTH Biblioteket</span>
        <span className="brand-product">{product}</span>
      </span>
    </span>
  );
}

type NavUser = { name: string; email: string; canUpload: boolean };

/**
 * Sidskalet: vit topplist med logotyp och meny, sedan det sandfärgade sidhuvudet
 * med KTH:s linjemönster (samma uttryck som publicomtools). Utskrift visar bara innehållet.
 */
export function Shell({
  title,
  lead,
  user,
  current,
  children,
}: {
  title: string;
  lead?: React.ReactNode;
  user?: NavUser;
  current?: "print" | "upload";
  children: React.ReactNode;
}) {
  return (
    <div className="shell">
      <header className="topbar noprint">
        <Link href="/" aria-label="Gäst-wifi, startsidan">
          <Brand />
        </Link>
        {user && (
          <nav aria-label="Huvudmeny">
            <Link href="/" aria-current={current === "print" ? "page" : undefined}>Utskrift</Link>
            {user.canUpload && (
              <Link href="/upload" aria-current={current === "upload" ? "page" : undefined}>Ladda upp koder</Link>
            )}
            <span className="who" title={user.email}>{user.name || user.email}</span>
            <form action={`${BASE_PATH}/logout`} method="post">
              <button type="submit" className="linklike">Logga ut</button>
            </form>
          </nav>
        )}
      </header>

      <section className="hero noprint">
        <KthPattern className="hero-pattern" />
        <div className="hero-inner">
          <h1>{title}</h1>
          {lead && <p className="lead">{lead}</p>}
        </div>
      </section>

      <main className="content">{children}</main>
    </div>
  );
}
