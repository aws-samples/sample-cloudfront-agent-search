// The indexing worker (a standard Lambda function).
//   SQS message { path, validator, moved, api, referer }  -> check the page state, fetch the page through CloudFront, embed it, write the index
//   scheduled event                  -> remove pages nobody has viewed since their re-index time
import {
  completePage, deletePageState, deletePageVectors, embed, getPage, invalidateTags, markIndexed, pagesIdleFor, putPage, releaseVariant,
  reserveVariant, unmarkIndexed,
} from './lib/aws.mjs';
import { indexPage } from './lib/indexer.mjs';
import { INDEX_TAG, pageTag } from './lib/keys.mjs';
import { basePath } from './lib/query.mjs';

const SITE_HOST = process.env.SITE_HOST; // the distribution's own domain: any origin, private ones included
const SWEEP_AFTER_SECONDS = Number(process.env.SWEEP_AFTER_SECONDS ?? 7 * 24 * 3600);
const MAX_PAGE_BYTES = 2 * 1024 * 1024;

// The marker header does two jobs. Its presence tells the CloudFront Function this fetch is the
// indexer, so it does not ping again. Its value is a random string only this function and the
// site's web ACL hold, so the web ACL can label the indexer and leave it out of bot, challenge
// and rate rules. CloudFormation puts the value into the environment at deploy time.
const INDEXER_HEADER_VALUE = process.env.INDEXER_HEADER_VALUE || '1';

async function fetchPage(path, accept = 'text/html') {
  const response = await fetch(`https://${SITE_HOST}${path}`, {
    headers: { 'x-agent-search-indexer': INDEXER_HEADER_VALUE, 'user-agent': 'agent-search-indexer', accept },
    redirect: 'manual',
    signal: AbortSignal.timeout(10_000),
  });
  const contentType = response.headers.get('content-type') ?? '';
  const noindex = /\bnoindex\b/i.test(response.headers.get('x-robots-tag') ?? '');
  const html = response.status === 200 ? (await response.text()).slice(0, MAX_PAGE_BYTES) : '';
  // AWS WAF names its action on a challenge or CAPTCHA response; a block is a plain 403.
  const wafAction = response.headers.get('x-amzn-waf-action') ?? '';
  return { status: response.status, contentType, html, noindex, wafAction };
}

async function removePage(path, chunkCount) {
  await deletePageVectors(path, chunkCount);
  await unmarkIndexed(path);
  await deletePageState(path);
  if (path.includes('?')) await releaseVariant(basePath(path));
}

// A full or throttled skip list must not fail indexing: without the entry the page just pings again.
async function markIndexedBestEffort(path, reindexAt, validator) {
  try {
    await markIndexed(path, reindexAt, validator);
  } catch (error) {
    console.log(JSON.stringify({ event: 'skip-list-write-failed', path, error: error.name }));
  }
}

const apiPrefixes = JSON.parse(process.env.API_PREFIXES ?? '[]');
const queryConfig = JSON.parse(process.env.QUERY_CONFIG ?? '{"behavior":"none","names":[]}');
const deps = { fetchPage, apiPrefixes, queryConfig, reserveVariant, embed, putPage, getPage, completePage, markIndexed: markIndexedBestEffort, removePage };

// Cached answers that went stale, as cache tags: one invalidation per invocation, not per page.
// A failure here leaves answers stale until their TTL; it must not fail the indexing.
async function invalidateStale(tags) {
  try {
    await invalidateTags([...tags]);
    if (tags.size > 0) console.log(JSON.stringify({ event: 'invalidated', tags: tags.size }));
  } catch (error) {
    console.log(JSON.stringify({ event: 'invalidation-failed', error: `${error.name}: ${error.message}` }));
  }
}

export async function handler(event) {
  const staleTags = new Set();
  const stale = (resultPath) => staleTags.add(resultPath === null ? INDEX_TAG : pageTag(resultPath));

  if (!event.Records) {
    const idle = await pagesIdleFor(SWEEP_AFTER_SECONDS);
    for (const page of idle) {
      await removePage(page.path, page.chunkCount ?? 0);
      if (page.chunkCount) stale(page.apiFor ?? page.path);
    }
    await invalidateStale(staleTags);
    console.log(JSON.stringify({ event: 'sweep', removed: idle.length }));
    return { removed: idle.length };
  }

  const batchItemFailures = [];
  for (const record of event.Records) {
    try {
      const message = JSON.parse(record.body);
      const outcome = await indexPage(message, { ...deps, stale });
      console.log(JSON.stringify({ event: 'page', path: message.path, outcome }));
    } catch (error) {
      console.log(JSON.stringify({ event: 'page-failed', messageId: record.messageId, error: `${error.name}: ${error.message}` }));
      batchItemFailures.push({ itemIdentifier: record.messageId });
    }
  }
  await invalidateStale(staleTags);
  return { batchItemFailures };
}
