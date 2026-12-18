import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import "./globals.css";

// Figtree är KTH:s officiella typsnitt (KTH grafisk manual), samma som i publicomtools.
const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Gäst-Wi-Fi – KTH Biblioteket",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sv" className={figtree.variable}>
      <body>{children}</body>
    </html>
  );
}
