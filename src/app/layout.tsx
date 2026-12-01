import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const instrument = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Mindoro Medical Center-Calapan | Open 24 hours",
    template: "%s | Mindoro Medical Center-Calapan",
  },
  description:
    "Mindoro Medical Center-Calapan on the Strong Republic Nautical Highway, Masipit, Calapan City. Emergency room open 24 hours, specialist clinics, laboratory and imaging, HMO accepted.",
  icons: { icon: "/brand/mmcc-logo.webp" },
  // Concept preview: keep it out of search engines until MMCC approves it.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#13226a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} ${instrument.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
