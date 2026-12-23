import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import "./globals.css";

// Designed by the Braille Institute for readers with low vision.
const atkinson = Atkinson_Hyperlegible_Next({
  variable: "--font-sans",
  subsets: ["latin"],
  adjustFontFallback: false, // Next has no fallback sizes for this font
});

const description =
  "Practise a real conversation with Margaret, a fictional 82-year-old who doesn't want a shower. For aged-care students.";

export const metadata: Metadata = {
  // Share images need a full address, so set NEXT_PUBLIC_SITE_URL when the app goes online.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Margaret Care Simulator", template: "%s | Margaret Care Simulator" },
  description,
  openGraph: { title: "Margaret Care Simulator", description, type: "website", locale: "en_AU" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-AU" className={`${atkinson.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
