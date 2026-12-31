import type { Metadata, Viewport } from "next";
import { Anek_Latin } from "next/font/google";
import { DEFAULT_OG_SITE_TITLE, DEFAULT_SEO_DESCRIPTION } from "@/lib/seo-defaults";
import "./globals.css";

const anekLatin = Anek_Latin({
  subsets: ["latin"],
  variable: "--font-anek-latin",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: DEFAULT_OG_SITE_TITLE,
  description: DEFAULT_SEO_DESCRIPTION,
  icons: {
    icon: [{ url: "/favicon.jpg", type: "image/jpeg" }],
    apple: [{ url: "/pwa/app-icon.jpg", type: "image/jpeg" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={anekLatin.variable}>
      <body>{children}</body>
    </html>
  );
}