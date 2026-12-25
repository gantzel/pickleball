import { getT } from "@/lib/i18n-react";
import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import { AmbientLocale } from "@/components/ambient-locale";
import { setAmbientLocale } from "@/lib/ambient-locale";
import { isLocale } from "@/lib/i18n";
import { env } from "@/lib/env";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: { default: "Copenhagen Pickleball Collective", template: "%s — Copenhagen Pickleball Collective" },
    description: t("Book træninger, der passer til din DUPR-rating."),
    robots: { index: false, follow: false },
    metadataBase: new URL(env().APP_URL),
    // Preview when a link is shared (Facebook, LinkedIn, Messenger, mail …).
    openGraph: {
      type: "website",
      siteName: "Copenhagen Pickleball Collective",
      images: [{ url: "/og.png", width: 1200, height: 630, alt: "Play your level. Find your crew. Copenhagen Pickleball Collective" }],
    },
    twitter: { card: "summary_large_image", images: ["/og.png"] },
  };
}

export const viewport: Viewport = { themeColor: "#1f5c4a", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const l = await getLocale();
  const locale = isLocale(l) ? l : "da";
  setAmbientLocale(locale);
  return (
    <html lang={locale}>
      <body className="min-h-dvh antialiased">
        <NextIntlClientProvider locale={locale}>
          <AmbientLocale locale={locale} />
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
