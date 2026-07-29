import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Tracker",
  description: "Progress + Documentation Tracker",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif", background: "#0b0d12", color: "#e6e8ee", minHeight: "100vh" }}>
        <nav style={{ display: "flex", alignItems: "center", gap: 24, padding: "12px 24px", background: "#13151e", borderBottom: "1px solid #222636", position: "sticky", top: 0, zIndex: 100 }}>
          <Link href="/board" style={{ fontWeight: 700, fontSize: 18, color: "#7c9cff", textDecoration: "none" }}>Tracker</Link>
          <div style={{ display: "flex", gap: 16 }}>
            {[["Board", "/board"], ["Docs", "/docs"], ["Today", "/today"]].map(([label, href]) => (
              <Link key={href} href={href} style={{ color: "#9ba3c4", textDecoration: "none", fontSize: 14 }}>{label}</Link>
            ))}
          </div>
          <form action="/search" method="get" style={{ marginLeft: "auto" }}>
            <input name="q" placeholder="Search items & docs…" style={{ background: "#1c1f2e", border: "1px solid #2a2e46", borderRadius: 6, padding: "6px 12px", color: "#e6e8ee", fontSize: 14, width: 220 }} />
          </form>
        </nav>
        <main style={{ padding: "24px 24px", maxWidth: 1100, margin: "0 auto" }}>{children}</main>
      </body>
    </html>
  );
}
