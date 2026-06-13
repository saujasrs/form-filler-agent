import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OneForm",
  description: "Fill once, populate many external forms automatically.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
