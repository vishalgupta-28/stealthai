import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "StealthAI Overlay",
  description: "Invisible real-time AI assistant overlay",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
