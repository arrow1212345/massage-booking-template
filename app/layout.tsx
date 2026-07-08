import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await prisma.siteSetting.findFirst().catch(() => null);
  return {
    title: settings?.siteName || "按摩預約網站模板",
    description: settings?.homeSubtitle || "適合按摩工作室使用的線上預約網站模板。",
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await prisma.siteSetting.findFirst().catch(() => null);
  const brand = settings?.brandName || "按摩工作室";

  return (
    <html lang="zh-Hant">
      <body>
        <header className="header">
          <nav className="container nav" aria-label="主要導覽">
            <Link href="/" className="brand" aria-label="回首頁">{brand}</Link>
            <div className="nav-right">
              <div className="links" aria-label="網站導覽">
                <Link href="/about">關於我</Link>
                <Link href="/services">服務</Link>
                <Link href="/locations">地點</Link>
                <Link href="/client">客戶中心</Link>
              </div>
              <Link className="nav-cta" href="/booking/massage-60">立即預約</Link>
              <Link className="admin-link" href="/admin">示範後台</Link>
            </div>
          </nav>
        </header>
        {children}
        <footer className="footer">
          <div className="container footer-inner">
            <p>{brand} 線上預約系統</p>
            <Link href="/admin">示範後台</Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
