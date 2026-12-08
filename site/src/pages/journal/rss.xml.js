import { authorBySlug } from '../../data/authors.js';
import { canonicalUrl, sortedArticles } from '../../lib/site.js';

const escape = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// RSS 2.0 feed of every journal article: title, standfirst and link, not the full text.
export async function GET() {
  const articles = await sortedArticles();
  const items = articles
    .map((article) => {
      const url = canonicalUrl(`/journal/${article.id}`);
      return [
        '    <item>',
        `      <title>${escape(article.data.title)}</title>`,
        `      <link>${url}</link>`,
        `      <guid isPermaLink="true">${url}</guid>`,
        `      <pubDate>${article.data.date.toUTCString()}</pubDate>`,
        `      <category>${escape(article.data.category)}</category>`,
        `      <dc:creator>${escape(authorBySlug(article.data.author).name)}</dc:creator>`,
        `      <description>${escape(article.data.description)}</description>`,
        '    </item>',
      ].join('\n');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>The Steep, the Kettlebird journal</title>
    <link>${canonicalUrl('/journal')}</link>
    <description>Tea and coffee craft, water chemistry, kettle engineering and firmware release notes.</description>
    <language>en</language>
${items}
  </channel>
</rss>
`;
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=60, s-maxage=300',
    },
  });
}
