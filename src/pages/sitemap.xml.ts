// Plan du site pour Google (https://zanith.be/sitemap.xml).
// Généré à chaque visite : les nouveaux projets ajoutés dans Supabase y
// apparaissent automatiquement.
import type { APIRoute } from "astro";
import { getProjects } from "../lib/supabase";

export const prerender = false;

const staticPages = ["/", "/projets", "/competences", "/contact", "/mentions-legales"];

export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL("https://zanith.be");
  const projects = await getProjects();
  const paths = [...staticPages, ...projects.map((project) => `/projets/${project.slug}`)];

  const urls = paths
    .map((path) => `  <url><loc>${new URL(path, base).href}</loc></url>`)
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};