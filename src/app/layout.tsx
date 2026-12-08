import type { Metadata } from "next";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { getSession } from "@/lib/session";
import "./globals.css";

export const metadata: Metadata = {
  title: "Suresh Book Depot | Smart Business Management",
  description:
    "Suresh Book Depot and Suresh Book Links Smart Business Management System.",
};

export const instant = false;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getSession();

  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-slate-50 font-sans text-slate-900">
        <DashboardShell user={user}>
          {children}
        </DashboardShell>
      </body>
    </html>
  );
}
