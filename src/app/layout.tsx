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

// Applies the visitor's saved theme (header toggle) before first paint. Public site only:
// the CSS reads data-site-theme inside .site-root, so the admin stays light.
// It also adds .js to <html>; the scroll-reveal hidden state applies only then,
// so content stays visible when scripts fail or are off.
const THEME_SCRIPT = `(function(){document.documentElement.classList.add("js");try{var t=localStorage.getItem("mmcc-theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-site-theme",t)}catch(e){}})()`;

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f8fc" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1220" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} ${instrument.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
