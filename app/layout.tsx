import type { Metadata } from "next";
import "./globals.css";
import { defaultTheme, themeVars } from "@/lib/theme/theme";

export const dynamic = "force-dynamic";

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
      <body className="antialiased" style={themeVars(defaultTheme)}>
        <main className="min-h-screen bg-[var(--tf-bg)] text-[var(--tf-text-primary)]">
          {children}
        </main>
      </body>
    </html>
  );
}
