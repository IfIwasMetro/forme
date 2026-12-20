import type { MetadataRoute } from "next";
import { SITE_URL } from "./lib/url";
import { PROJECTS } from "./lib/project";

// The folder name your project pages live in: app/work/[slug] -> "work".
// Change this if yours is called something else (e.g. "projects").
const PROJECT_PATH = "work";

// Next.js calls this function and turns the result into /sitemap.xml.
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  // The fixed pages
  const pages: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: now },
    { url: `${SITE_URL}/contact`, lastModified: now },
  ];

  // One entry per project, built from the PROJECTS list
  const projects: MetadataRoute.Sitemap = PROJECTS.map((p) => ({
    url: `${SITE_URL}/${PROJECT_PATH}/${p.slug}`,
    lastModified: now,
  }));

  return [...pages, ...projects];
}