#!/usr/bin/env node
// Requests every page in the site's sitemap once, through CloudFront. Each request is an
// ordinary page view, so the CloudFront Function pings the pages that are not indexed yet.
// Usage: node scripts/seed.mjs https://<distribution domain> [sitemap path, default /sitemap.xml]
const [base, sitemapPath = '/sitemap.xml'] = process.argv.slice(2);
if (!base) {
  console.error('usage: node scripts/seed.mjs https://<distribution domain> [sitemap path]');
  process.exit(2);
}
const origin = new URL(base).origin;
const sitemap = await fetch(origin + sitemapPath);
if (!sitemap.ok) {
  console.error(`${origin}${sitemapPath}: ${sitemap.status}`);
  process.exit(1);
}
const paths = [...(await sitemap.text()).matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)]
  .map((m) => new URL(m[1].replaceAll('&amp;', '&')))
  .map((url) => url.pathname + url.search);
for (const path of paths) {
  const response = await fetch(origin + path);
  await response.arrayBuffer();
  console.log(response.status, path);
}
console.log(`${paths.length} pages requested`);
