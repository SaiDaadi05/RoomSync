import type { Metadata, Viewport } from "next";
import { Inter_Tight, Newsreader } from "next/font/google";
import "./globals.css";
import { ServiceWorkerRegistration } from "@/components/pwa";
import { I18nProvider } from "@/components/i18n";
import { getLocale } from "@/server/i18n";
import { localeInfo } from "@/lib/i18n/config";
import { MESSAGES } from "@/lib/i18n/messages";

const body = Inter_Tight({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const serif = Newsreader({ subsets: ["latin"], variable: "--font-serif", display: "swap", style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: { default: "RoomSync", template: "%s · RoomSync" },
  description: "Chores, errands, shopping, expenses and schedules for roommates.",
  manifest: "/manifest.webmanifest",
  applicationName: "RoomSync",
  appleWebApp: { capable: true, title: "RoomSync", statusBarStyle: "default" },
  icons: { icon: "/icon.svg", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#f6f3ec", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale} dir={localeInfo(locale).dir} className={`${body.variable} ${serif.variable}`}>
      <body className="min-h-dvh font-sans antialiased">
        <I18nProvider locale={locale} messages={MESSAGES[locale]}>
          {children}
        </I18nProvider>
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
