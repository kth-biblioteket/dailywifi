"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Brand } from "./shell";

type IconProps = { className?: string };
function Svg({ className, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`ico ${className ?? ""}`}>
      {children}
    </svg>
  );
}
const PrinterIcon = () => (
  <Svg><path d="M6 9V2h12v7" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="8" /></Svg>
);
const UploadIcon = () => (
  <Svg><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m17 8-5-5-5 5" /><path d="M12 3v12" /></Svg>
);
const MenuIcon = () => (
  <Svg><path d="M4 6h16" /><path d="M4 12h16" /><path d="M4 18h16" /></Svg>
);
const XIcon = () => (
  <Svg><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Svg>
);

type NavItem = { href: string; label: string; icon: React.ReactNode; match: (path: string) => boolean };

/** Ljusblå meny till vänster med KTH:s logotyp, samma uppbyggnad som AdminShell i publicomtools. */
export function AppShell({
  userName,
  roleLabel,
  canUpload,
  logoutAction,
  children,
}: {
  userName: string;
  roleLabel: string;
  canUpload: boolean;
  /** Sökväg till utloggningen, inklusive basePath. */
  logoutAction: string;
  children: React.ReactNode;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  const items: NavItem[] = [
    { href: "/", label: "Utskrift", icon: <PrinterIcon />, match: (p) => p === "/" || p === "" },
    ...(canUpload
      ? [{ href: "/upload", label: "Ladda upp koder", icon: <UploadIcon />, match: (p: string) => p.startsWith("/upload") }]
      : []),
  ];

  const initials = userName
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const sidebar = (
    <div className="side-inner">
      <div className="side-brand">
        <Link href="/" onClick={() => setOpen(false)} aria-label="Gäst-Wi-Fi, startsidan">
          <Brand sub="Dagens Wi-Fi-kod" />
        </Link>
      </div>
      <nav className="side-nav" aria-label="Huvudmeny">
        {items.map((i) => {
          const active = i.match(path);
          return (
            <Link key={i.href} href={i.href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined} className="side-link">
              {i.icon}
              {i.label}
            </Link>
          );
        })}
      </nav>
      <div className="side-spacer" />
      <div className="side-user">
        <span className="avatar" aria-hidden="true">{initials || "?"}</span>
        <span className="side-user-text">
          <span className="side-user-name">{userName}</span>
          <span className="side-user-role">{roleLabel}</span>
          <form action={logoutAction} method="post">
            <button type="submit" className="linklike">Logga ut</button>
          </form>
        </span>
      </div>
    </div>
  );

  return (
    <div className="app">
      <aside className="side noprint">{sidebar}</aside>

      {open && (
        <div className="drawer noprint">
          <button type="button" aria-label="Stäng menyn" className="drawer-backdrop" onClick={() => setOpen(false)} />
          <aside className="drawer-panel">
            <button type="button" aria-label="Stäng menyn" className="drawer-close" onClick={() => setOpen(false)}>
              <XIcon />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="app-main">
        <header className="mobilebar noprint">
          <Link href="/" aria-label="Gäst-Wi-Fi, startsidan"><Brand /></Link>
          <button type="button" aria-label="Meny" className="menu-btn" onClick={() => setOpen(true)}>
            <MenuIcon />
          </button>
        </header>
        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}
