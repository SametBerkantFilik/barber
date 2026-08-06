import type { Metadata, Viewport } from "next";
import MotionProvider from "./components/MotionProvider";
import { SITE, SITE_URL } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: SITE_URL ? new URL(SITE_URL) : undefined,
  applicationName: SITE.name,
  title: {
    default: "Studio Zenit | Profesyonel Berber ve Erkek Bakımı",
    template: "%s | Studio Zenit",
  },
  description: SITE.description,
  keywords: [
    "Studio Zenit",
    "Ahmet Gözübüyük",
    "profesyonel berber",
    "erkek bakım hizmetleri",
    "saç kesimi",
    "sakal bakımı",
  ],
  creator: SITE.owner,
  publisher: SITE.name,
  alternates: SITE_URL ? { canonical: SITE_URL } : undefined,
  openGraph: {
    type: "website",
    locale: "tr_TR",
    siteName: SITE.name,
    title: "Studio Zenit | Profesyonel Berber ve Erkek Bakımı",
    description: SITE.description,
    url: SITE_URL || undefined,
    images: SITE_URL
      ? [
          {
            url: "/los.jpeg",
            width: 1200,
            height: 1600,
            alt: "Studio Zenit salonunun akşam atmosferi",
          },
        ]
      : undefined,
  },
  twitter: {
    card: "summary_large_image",
    title: "Studio Zenit | Profesyonel Berber ve Erkek Bakımı",
    description: SITE.description,
    images: SITE_URL ? ["/los.jpeg"] : undefined,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "dark",
  themeColor: "#0b0b0c",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr" data-scroll-behavior="smooth">
      <body className="grain bg-ink text-bone antialiased">
        <a className="skip-link" href="#main-content">
          Ana içeriğe geç
        </a>
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
