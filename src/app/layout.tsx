import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OurFirm Document Extractor",
  description: "Extract letterhead, footer, and signature regions from documents",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
