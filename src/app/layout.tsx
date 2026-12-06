import "./globals.css";
import { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/react";
import Script from "next/script";
import { ChatWidget } from "../components/chat/ChatWidget";

// Identyfikator pomiaru GA4 jest wartoscia publiczna (widoczna w kodzie strony),
// wiec jest wpisany wprost. Celowo NIE czytamy juz starego GOOGLE_ANALYTICS_ID:
// ta zmienna zostala po poprzednim projekcie (G-PDBTR9809D) i po cichu
// nadpisywala wlasciwy identyfikator. Nadpisanie jest mozliwe tylko swiadomie,
// przez NEXT_PUBLIC_GOOGLE_ANALYTICS_ID.
const GA_MEASUREMENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID || "G-L2416RNY52";

const SITE_TITLE =
  "STALINK – strony WWW i automatyzacja AI | Seweryn Stalinger";

export const metadata: Metadata = {
  title: {
    default: SITE_TITLE,
    template: "%s | STALINK",
  },
  description:
    "Tworzymy nowoczesne strony internetowe i aplikacje webowe oparte o Next.js, React, TypeScript i Tailwind CSS. Szybkość, estetyka i skuteczność sprzedażowa.",
  keywords: [
    "Next.js",
    "Frontend Developer",
    "React",
    "TypeScript",
    "Tailwind CSS",
    "Strony internetowe",
    "Web Developer",
    "Stalink",
  ],
  metadataBase: new URL("https://stalink.pl"),
  openGraph: {
    title: SITE_TITLE,
    description:
      "Zobacz, jak nowoczesna technologia i estetyczny design mogą zwiększyć sprzedaż Twojej firmy.",
    url: "https://stalink.pl",
    siteName: "STALINK",
    locale: "pl_PL",
    images: [
      {
        url: "/images/heroimg.png",
        width: 1200,
        height: 630,
        alt: "STALINK – strony internetowe i automatyzacja AI",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description:
      "Tworzymy nowoczesne i zoptymalizowane strony www, które przyciągają klientów.",
    images: ["/images/heroimg.png"],
  },
  icons: {
    icon: "/logo.svg",
  },
  robots: {
    index: true,
    follow: true,
  },
  verification: process.env.GOOGLE_SITE_VERIFICATION
    ? { google: process.env.GOOGLE_SITE_VERIFICATION }
    : undefined,
};

// WCAG 2.1 — 1.4.4 Zmiana rozmiaru tekstu / 1.4.10 Dopasowanie do ekranu:
// nie blokujemy skalowania strony przez uzytkownika.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: "#05060f",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pl">
      <body className="w-full relative text-slate-100 min-h-screen bg-[#05060f]">
        {/* WCAG 2.4.1 Bloki do pominiecia — link pomijania nawigacji. */}
        <a href="#main-content" className="skip-link">
          Przejdź do treści głównej
        </a>
        <div
          className="fixed inset-0 -z-10 bg-gradient-to-b from-[#05060f] via-[#0a0e1f] to-[#05060f]"
          aria-hidden="true"
        />
        <div className="starfield fixed inset-0 -z-10" aria-hidden="true" />
        <Analytics />
        <div className="relative z-10 w-full">{children}</div>
        <ChatWidget />

        {/* Google Analytics 4 */}
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
          strategy="afterInteractive"
        />
        <Script
          id="ga4-init"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${GA_MEASUREMENT_ID}', { anonymize_ip: true });
            `,
          }}
        />
      </body>
    </html>
  );
}
