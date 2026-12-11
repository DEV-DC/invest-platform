import type { Metadata, Viewport } from "next";
import "./globals.css";
import { fontHref, getSettings, themeCss } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return { title: { default: `${s.brand.name}: ${s.brand.tagline}`, template: `%s · ${s.brand.name}` }, description: s.brand.tagline };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0B3D33" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={fontHref(s.theme)} />
        <style dangerouslySetInnerHTML={{ __html: themeCss(s.theme) }} />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
