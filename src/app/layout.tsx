import type { Metadata } from "next";
import { Geist, Geist_Mono, Patrick_Hand } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const handwriting = Patrick_Hand({
  variable: "--font-handwriting",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Storyboard Studio | Whiteboard Animation Builder",
  description:
    "Design VidScribe style whiteboard explainers with sketches, hand-drawn text, and an interactive timeline.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${handwriting.variable} font-display antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
