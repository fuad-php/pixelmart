import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  display: "swap",
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "PixelMart — Digital products with a spec sheet",
    template: "%s · PixelMart",
  },
  description:
    "PixelMart is a multi-vendor marketplace for website templates, UI kits, source code, graphics, illustrations, e-books and more — with secure Stripe checkout, instant downloads and AI-powered product discovery.",
  keywords: [
    "digital products",
    "marketplace",
    "website templates",
    "UI kits",
    "source code",
    "illustrations",
    "e-books",
    "PixelMart",
  ],
  openGraph: {
    title: "PixelMart — Digital products with a spec sheet",
    description:
      "Launch-ready templates, UI kits, source code and design assets from independent creators. Secure checkout, instant downloads, AI-powered discovery.",
    type: "website",
    siteName: "PixelMart",
    url: appUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "PixelMart — Digital products with a spec sheet",
    description: "Launch-ready templates, UI kits, source code and design assets from independent creators.",
  },
};

export const viewport: Viewport = {
  themeColor: "#F6F4EE",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${inter.variable} ${jetbrains.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
