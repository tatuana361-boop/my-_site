import type { Metadata } from "next";
import { ptSans, robotoSlab } from "@/core/fonts";
import "../globals.css";

export const metadata: Metadata = {
  title: "CRM | FORENSIC PARTNER",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${ptSans.variable} ${robotoSlab.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
