import type { MetadataRoute } from "next";
import { getSettings } from "@/lib/settings";

/** Lets phones install the investor app from the browser ("Add to Home screen"), no app store needed. */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const s = await getSettings();
  return {
    name: s.brand.name,
    short_name: s.brand.name,
    description: s.brand.tagline,
    start_url: "/app",
    display: "standalone",
    background_color: s.theme.bg,
    theme_color: s.theme.primaryDark,
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
