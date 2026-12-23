import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import "./globals.css";

// Designed by the Braille Institute for readers with low vision.
const atkinson = Atkinson_Hyperlegible_Next({
  variable: "--font-sans",
  subsets: ["latin"],
  adjustFontFallback: false, // Next has no fallback sizes for this font
});

export const metadata: Metadata = {
  title: "Margaret Care Simulator",
  description:
    "Voice practice for aged-care students: talk with Margaret, a fictional 82-year-old who doesn't want to shower.",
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
