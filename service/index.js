// Lambda Web Function entry point: an ordinary HTTP server on port 3000.
import { embed, queryIndex } from './lib/aws.mjs';
import { buildApp } from './lib/app.mjs';

const app = buildApp({
  embed,
  queryIndex,
  cacheSeconds: Number(process.env.SEARCH_CACHE_SECONDS ?? 3600),
  cacheTagHeader: process.env.CACHE_TAG_HEADER,
});

await app.listen({ port: 3000, host: '0.0.0.0' });
