import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space",
  display: "swap",
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: "CRO Audits — Diagnóstico de conversión para Shopify",
  description:
    "Pegá la URL de tu tienda Shopify y en segundos recibí un diagnóstico de conversión real: health score, fugas ordenadas por impacto y un plan de acción. Datos reales, no adivinados.",
  keywords: [
    "CRO",
    "Shopify",
    "conversión",
    "auditoría",
    "PageSpeed",
    "optimización",
    "ecommerce",
  ],
  authors: [{ name: "LourDevs" }],
  openGraph: {
    title: "CRO Audits — Diagnóstico de conversión para Shopify",
    description:
      "Diagnóstico instantáneo, gratis y en español con datos reales. Descubrí qué frena tus ventas y cómo arreglarlo.",
    type: "website",
    locale: "es_ES",
    siteName: "CRO Audits",
  },
  twitter: {
    card: "summary_large_image",
    title: "CRO Audits — Diagnóstico de conversión para Shopify",
    description:
      "Diagnóstico instantáneo, gratis y en español con datos reales.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0d9488",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body>{children}</body>
    </html>
  );
}
