import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { defaultTheme, themeVars } from "@/lib/theme/theme";

export const dynamic = "force-dynamic";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TeeFindr",
  description: "Multi-tenant golf simulator reservation & management",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        style={themeVars(defaultTheme)}
      >
        <main className="min-h-screen bg-[var(--tf-bg)] text-[var(--tf-text-primary)]">
          {children}
        </main>
      </body>
    </html>
  );
}
