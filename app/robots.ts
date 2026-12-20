import type { MetadataRoute } from "next";
import { SITE_URL } from "./lib/url";

// Next.js calls this function and serves the result at /robots.txt.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*", // applies to every crawler
      allow: "/", // everything is open by default...
      disallow: ["/api/"], // ...except your API routes
    },
    // Points crawlers at the sitemap you just built
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}