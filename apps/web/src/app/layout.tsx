import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Finora — Multi-Asset Wealth, Stock Analyzer & SCAN Intelligence",
  description:
    "Track PSX & international stocks, mutual funds, gold, and cash. Analyze fundamentals, compare against KSE-100 & funds, and discover SCAN picks.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#090d16] text-slate-100 antialiased">
        <Navbar />
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
      </body>
    </html>
  );
}
