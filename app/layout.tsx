import type { Metadata, Viewport } from "next";
import "@fontsource-variable/instrument-sans";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import InstallListener from "./components/InstallListener";

export const metadata: Metadata = {
  title: "Folio",
  description:
    "Practise coding exercises, get them reviewed, and learn with a mentor.",
};

export const viewport: Viewport = { themeColor: "#0d2b26" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full font-sans">
        {children}
        <InstallListener />
      </body>
    </html>
  );
}
