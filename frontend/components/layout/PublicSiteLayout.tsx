import type { ReactNode } from "react";
import { SiteActionsProvider } from "@/components/site/SiteActions";
import { WhatsAppConcierge } from "@/components/site/WhatsAppConcierge";
import { Footer } from "./Footer";
import { Header } from "./Header";

type PublicSiteLayoutProps = {
  children: ReactNode;
};

export function PublicSiteLayout({ children }: PublicSiteLayoutProps) {
  return (
    <SiteActionsProvider>
      <div id="top" className="flex min-h-screen flex-col">
        <Header />
        {children}
        <Footer />
        <WhatsAppConcierge />
      </div>
    </SiteActionsProvider>
  );
}
