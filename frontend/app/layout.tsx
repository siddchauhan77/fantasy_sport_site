import type { Metadata } from "next";
import "./globals.css";
import SportNav from "@/components/SportNav";

export const metadata: Metadata = {
  title: "FantasyEdge — MLB & NBA Rankings",
  description: "Customizable fantasy sports tier boards for MLB and NBA",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col bg-[#0f1117] text-gray-100 antialiased">
        <SportNav />
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
