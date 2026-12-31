import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: "SAM • Spiritual Advance Ministry | saministry",
  description:
    "Spiritual Advance Ministry (S.A.M.) equips and empowers believers to live a Spirit-empowered life through biblical teaching, practical training, coaching, and ministry outreach.",
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <head>
        <link rel="icon" href="/cropped-logo-192.png" type="image/png" sizes="192x192" />
        <link rel="icon" href="/cropped-logo-32.png" type="image/png" sizes="32x32" />
        <link rel="shortcut icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/cropped-logo-192.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,300..900;1,300..900&family=Cinzel:wght@500;600;700;800;900&family=Cormorant+Garamond:ital,wght@0,400..700;1,400..700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#FBF9F5] text-slate-900 antialiased selection:bg-amber-600 selection:text-white max-w-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
