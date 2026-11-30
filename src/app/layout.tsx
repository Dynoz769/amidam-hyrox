import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Archivo_Black } from "next/font/google";
import { ServiceWorker } from "@/components/service-worker";
import "./globals.css";

const sans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const display = Archivo_Black({ variable: "--font-display", subsets: ["latin"], weight: "400" });

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "FITSYNC",
  description: "Private fitness tracker for our crew.",
  applicationName: "FITSYNC",
  appleWebApp: { capable: true, title: "FITSYNC", statusBarStyle: "black-translucent" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#07080a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${sans.variable} ${mono.variable} ${display.variable} min-h-dvh antialiased`}>
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
