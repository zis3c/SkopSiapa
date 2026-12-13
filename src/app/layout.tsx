import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";

// Plus Jakarta Sans for clean UI readability; Space Grotesk exclusively for the SkopSiapa brand mark.
const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const logo = Space_Grotesk({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-logo",
  display: "swap",
});

const SITE_URL = "https://skopsiapa.zis3c.dev";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "SkopSiapa",
    template: "%s - SkopSiapa",
  },
  description:
    "Ask who should handle any task. SkopSiapa matches responsibilities to MT or EXCO roles based on the official Persatuan STEM USAS Sem 1 2026/2027 charter.",
  keywords: [
    "SkopSiapa",
    "Persatuan STEM USAS",
    "USAS",
    "MT",
    "EXCO",
    "skop kerja",
    "pembahagian tugas",
    "AI assistant",
  ],
  authors: [{ name: "zis3c", url: "https://github.com/zis3c" }],
  creator: "zis3c",
  robots: { index: true, follow: true },
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "SkopSiapa",
    locale: "ms_MY",
    alternateLocale: ["en_MY"],
    url: "/",
    title: "SkopSiapa",
    description:
      "Need help with a task? Find out which MT or EXCO of Persatuan STEM USAS handles it.",
    images: [{ url: "/stem-logo.png", width: 512, height: 512, alt: "SkopSiapa logo" }],
  },
  twitter: {
    card: "summary",
    title: "SkopSiapa",
    description:
      "Need help with a task? Find out which MT or EXCO of Persatuan STEM USAS handles it.",
    images: ["/stem-logo.png"],
  },
  appleWebApp: {
    capable: true,
    title: "SkopSiapa",
    statusBarStyle: "black-translucent",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "SkopSiapa",
  url: SITE_URL,
  applicationCategory: "UtilitiesApplication",
  operatingSystem: "Web",
  description:
    "Task and role routing AI assistant for Persatuan STEM USAS (Sem 1 2026/2027).",
  author: { "@type": "Person", name: "zis3c", url: "https://github.com/zis3c" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf9f6" },
    { media: "(prefers-color-scheme: dark)", color: "#181816" },
  ],
};

const themeInitScript = `try{var t=localStorage.getItem("skopsiapa_theme");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${logo.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
