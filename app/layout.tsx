import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "lenis/dist/lenis.css";
import "./globals.css";
import SmoothScroll from "./components/SmoothScroll";
import Header from "./components/Header";
import Footer from "./components/Footer";
import FooterGate from "./components/FooterGate";
import PageTransition from "./components/PageTransition";

// Swap this for your own domain once you have one
const SITE_URL = "https://forme-ten-brown.vercel.app";
const DESCRIPTION = "Backend and AI engineering, built like art.";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const instrument = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "forme | Backend & AI engineering",
    template: "%s | forme",
  },
  description: DESCRIPTION,
  openGraph: {
    title: "forme",
    description: DESCRIPTION,
    url: "/",
    siteName: "forme",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "forme",
    description: DESCRIPTION,
  },
};

// Colors the browser bar on phones to match the page
export const viewport: Viewport = {
  themeColor: "#000000",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${instrument.variable} antialiased`}
      >
        <SmoothScroll>
          <Header />
          {children}
          <FooterGate>
            <Footer />
          </FooterGate>
          <PageTransition />
        </SmoothScroll>
      </body>
    </html>
  );
}