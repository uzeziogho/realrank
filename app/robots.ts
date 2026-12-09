import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Keep private/authenticated surfaces and internal APIs out of the index.
        disallow: ["/dashboard", "/admin", "/api/", "/auth/", "/login", "/random"],
        // (/random also covers /random-project: robots rules match by prefix.)
      },
    ],
    sitemap: `${siteConfig.url}/sitemap.xml`,
    host: siteConfig.url,
  };
}
