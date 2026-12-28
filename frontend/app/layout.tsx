import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { Cormorant_Garamond, Montserrat, Red_Hat_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { SmoothScroll } from "@/components/site/SmoothScroll";
import { activeClient } from "@/config/client";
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

export const metadata: Metadata = {
  title: {
    default: `${activeClient.displayName} — Reconnecting Nature in Chandragiri`,
    template: `%s · ${activeClient.displayName}`,
  },
  description:
    activeClient.description,
  icons: {
    icon: activeClient.assets.favicon,
    apple: activeClient.assets.favicon,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${montserrat.variable} ${redHatMono.variable}`}
    >
      <body
        className="bg-background text-on-surface font-sans antialiased"
        style={{
          "--primary": activeClient.theme.primary,
          "--secondary": activeClient.theme.secondary,
          "--background": activeClient.theme.background,
          "--surface": activeClient.theme.background,
          "--surface-bright": activeClient.theme.background,
        } as CSSProperties}
      >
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
      </body>
    </html>
  );
}
