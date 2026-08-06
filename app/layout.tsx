import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

import { MeetingProvider } from "@/app/context/MeetingContext";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "MeetFlow AI",
  description: "MeetFlow AI",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} h-full antialiased`}
    >
      <body
        className={`${inter.className} min-h-full flex flex-col`}
      >
        <MeetingProvider>
          {children}
        </MeetingProvider>
      </body>
    </html>
  );
}