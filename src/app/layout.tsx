import type { Metadata, Viewport } from "next";
import { Figtree, Noto_Sans_Ethiopic, Noto_Serif_Ethiopic, Young_Serif } from "next/font/google";
import { I18nProvider } from "@/lib/i18n";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });
const young = Young_Serif({ subsets: ["latin"], weight: "400", variable: "--font-young-serif" });
const notoSans = Noto_Sans_Ethiopic({ subsets: ["ethiopic"], variable: "--font-noto-sans-ethiopic" });
const notoSerif = Noto_Serif_Ethiopic({ subsets: ["ethiopic"], variable: "--font-noto-serif-ethiopic" });

export const metadata: Metadata = {
  title: "MenuQR: find food near you",
  description: "Find restaurants around you, their dishes and prices, in English or Amharic.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#12261e",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${figtree.variable} ${young.variable} ${notoSans.variable} ${notoSerif.variable}`}>
      <body>
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
