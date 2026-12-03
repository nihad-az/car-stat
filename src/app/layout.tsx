import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { PreferencesProvider, themeScript } from "@/components/providers/Preferences";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://carstat.net"),
  title: {
    default: "CarStat — Compare car specs, performance & running costs",
    template: "%s | CarStat",
  },
  description:
    "Compare up to four cars side by side. Weighted scores for performance, economy and practicality, a full spec table, and shareable links.",
  keywords: ["car comparison", "car specs", "compare cars", "horsepower", "0-100", "fuel economy"],
  authors: [{ name: "Nihad Ibrahimli", url: "https://github.com/nihad-az" }],
  openGraph: {
    title: "CarStat — Compare cars like a pro",
    description: "Put up to four cars side by side and get a clear, explained verdict.",
    url: "/",
    siteName: "CarStat",
    locale: "en_US",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f5fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0a10" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // The theme script changes the class before hydration.
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <PreferencesProvider>
          <Header />
          <main id="main" className="flex-1">
            {children}
          </main>
          <Footer />
        </PreferencesProvider>
      </body>
    </html>
  );
}
