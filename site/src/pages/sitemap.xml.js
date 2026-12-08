import { indexablePaths, canonicalUrl } from '../lib/site.js';

export async function GET() {
  const paths = await indexablePaths();
  const urls = paths.map((path) => `  <url><loc>${canonicalUrl(path)}</loc></url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=60, s-maxage=300',
    },
  });
}
