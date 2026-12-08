// The HTTP app, with its AWS calls passed in so tests can run it without AWS.
//   GET /.well-known/search?q=...  the synthetic route agents call (through CloudFront, cached)
import Fastify from 'fastify';
import { formatResults, topPages } from './format.mjs';
import { INDEX_TAG, pageTag } from './keys.mjs';
import { rank } from './rank.mjs';

const MAX_QUERY_LENGTH = 500;
const MARKDOWN = 'text/markdown; charset=utf-8';

const CLIENT_CACHE_SECONDS = 60; // what an agent or a browser may keep; CloudFront keeps it longer

export function buildApp({ embed, queryIndex, cacheSeconds = 3600, emptyCacheSeconds = 60, cacheTagHeader = 'x-amz-meta-cache-tag' }) {
  const app = Fastify({ logger: true });

  app.get('/.well-known/search', async (request, reply) => {
    const query = String(request.query.q ?? '').replace(/\s+/g, ' ').trim();
    if (!query || query.length > MAX_QUERY_LENGTH) {
      return reply.code(400).header('cache-control', 'no-store').type(MARKDOWN).send(
        `# Search this site\n\nSend \`GET /.well-known/search?q={query}\` with keywords or a question `
        + `(up to ${MAX_QUERY_LENGTH} characters). Results are Markdown excerpts with the page path and a relevance score.\n`,
      );
    }
    const matches = rank(query, await queryIndex(await embed(query)));
    // CloudFront keeps the answer for `s-maxage` and drops it earlier when the worker invalidates
    // one of its tags: a page it quotes changed or left, or a new page joined the index.
    const sharedMaxAge = matches.length > 0 ? cacheSeconds : emptyCacheSeconds;
    const tags = [INDEX_TAG, ...topPages(matches).map((page) => pageTag(page.path))];
    return reply
      .header('cache-control', `public, max-age=${Math.min(CLIENT_CACHE_SECONDS, sharedMaxAge)}, s-maxage=${sharedMaxAge}`)
      .header(cacheTagHeader, tags.join(', '))
      .type(MARKDOWN)
      .send(formatResults(query, matches));
  });

  return app;
}
