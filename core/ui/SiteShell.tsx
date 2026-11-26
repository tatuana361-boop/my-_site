import type { ReactNode } from "react";
import { siteWidgets } from "@/modules/ui";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { WhatsAppGateProvider } from "./WhatsAppGate";

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <WhatsAppGateProvider>
      <Header />
      <main id="content">{children}</main>
      <Footer />
      {siteWidgets().map((Widget, index) => (
        <Widget key={index} />
      ))}
    </WhatsAppGateProvider>
  );
}
