import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { Cormorant_Garamond, Montserrat, Red_Hat_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { SmoothScroll } from "@/components/site/SmoothScroll";
import { WebsiteConfigProvider } from "@/components/site/WebsiteConfigProvider";
import { getWebsiteConfig } from "@/lib/site-config/get-website-config";
import "react-day-picker/style.css";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-montserrat",
  display: "swap",
});

const redHatMono = Red_Hat_Mono({
  subsets: ["latin"],
  weight: ["500"],
  variable: "--font-red-hat-mono",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const website = await getWebsiteConfig();
  return {
    title: {
      default: website.metadata.title,
      template: `%s · ${website.name}`,
    },
    description: website.metadata.description,
    icons: {
      icon: website.assets.favicon,
      apple: website.assets.favicon,
    },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const website = await getWebsiteConfig();

  return (
    <html
      lang={website.metadata.locale}
      className={`${cormorant.variable} ${montserrat.variable} ${redHatMono.variable}`}
    >
      <body
        className="bg-background text-on-surface font-sans antialiased"
        style={
          {
            "--primary": website.theme.primary,
            "--secondary": website.theme.secondary,
            "--background": website.theme.background,
            "--surface": website.theme.background,
            "--surface-bright": website.theme.background,
          } as CSSProperties
        }
      >
        <WebsiteConfigProvider config={website}>
          <SmoothScroll />
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: "var(--surface-lowest)",
                color: "var(--on-surface)",
                border: "1px solid var(--outline-variant)",
                borderRadius: "2px",
                fontFamily: "var(--font-sans)",
              },
            }}
          />
        </WebsiteConfigProvider>
      </body>
    </html>
  );
}
