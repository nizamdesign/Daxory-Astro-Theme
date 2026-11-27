import type { APIRoute } from 'astro';

// Indexable routes. Add new pages here (404 is intentionally excluded).
const routes = ['/', '/style-guide/'];

export const GET: APIRoute = ({ site }) => {
  const lastmod = new Date().toISOString().split('T')[0];
  const urls = routes
    .map((route) => `  <url><loc>${new URL(route, site)}</loc><lastmod>${lastmod}</lastmod></url>`)
    .join('\n');

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } }
  );
};
