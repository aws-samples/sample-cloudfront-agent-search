// Indexes one page, with every outside call passed in so tests can run it without AWS.
import { createHash } from 'node:crypto';
import { chunk } from './chunk.mjs';
import { extract } from './extract.mjs';
import { jsonToMarkdown } from './json.mjs';
import { basePath } from './query.mjs';

const GONE = new Set([404, 410]);
const BLOCKED = new Set([403, 429]);
const MAX_PATH_LENGTH = 1024;
const INDEX_VERSION = 2; // raise it when what is stored per page changes: every page is then embedded again when due

/**
 * deps: fetchPage(path, accept) -> { status, contentType, html, noindex }, apiPrefixes, queryConfig,
 *       reserveVariant(basePath) -> boolean, embed, putPage, getPage, completePage,
 *       markIndexed, removePage(path, chunkCount)
 * Returns what happened: 'indexed' | 'unchanged' | 'alias' | 'noindex' | 'fresh' |
 * 'removed' | 'skipped' | 'rejected'.
 *
 * deps.stale(resultPath) is called when cached answers that quote a page are out of date (its
 * content changed, or it left the index), and deps.stale(null) when a page joined the index and
 * so may belong in any answer.
 */
export async function indexPage({ path, validator = '', moved = false, api = false, referer = '' } = {}, deps, nowSeconds = Math.floor(Date.now() / 1000)) {
  // The queue accepts whatever the edge sends: only a site path gets fetched.
  if (typeof path !== 'string' || !path.startsWith('/') || path.length > MAX_PATH_LENGTH || typeof validator !== 'string') {
    return 'rejected';
  }
  // A JSON route is indexed only under a prefix the stack opted in, whatever the message says.
  if (api && !(deps.apiPrefixes ?? []).some((prefix) => path.startsWith(prefix))) return 'rejected';
  const previous = (await deps.getPage(path)) ?? {};

  // Indexed already, same version, not due. The queue drops repeats for 5 minutes only, and a
  // ping for a fresh page means its skip-list entry is missing or late: write it again.
  const known = knownValidators(previous);
  if (!moved && known.includes(validator) && previous.reindexAt > nowSeconds) {
    await deps.markIndexed(path, previous.reindexAt, known);
    return 'fresh';
  }

  // Due for a refresh, but the edge reports the same version: keep the vectors, restart the timer.
  if (!moved && validator && known.includes(validator)) {
    return finish(path, { ...previous, validator, validators: known }, deps, 'unchanged');
  }

  // A new address with a query string takes one of its path's variant slots. A parameter that
  // selects content can take any value, so the number of pages under one path is capped.
  if (path.includes('?') && !previous.reindexAt && !(await deps.reserveVariant(basePath(path)))) return 'rejected';

  const page = await deps.fetchPage(path, api ? 'application/json' : 'text/html');
  // Gone, or moved: a page that now redirects is no longer a page of its own.
  if (GONE.has(page.status) || (page.status >= 300 && page.status < 400 && previous.reindexAt)) {
    await deps.removePage(path, previous.chunkCount ?? 0);
    if (previous.chunkCount) deps.stale?.(previous.apiFor ?? path);
    return 'removed';
  }
  // The edge saw a 200 for this address, so a refusal now is the site's web ACL stopping the
  // indexer: fail the message, so it is retried and then lands in the dead-letter queue where
  // someone will see it. See the README on letting the indexer through AWS WAF.
  if (page.wafAction || BLOCKED.has(page.status)) {
    throw new Error(`the indexer was refused ${path}: status ${page.status}${page.wafAction ? `, AWS WAF ${page.wafAction}` : ''}`);
  }
  if (page.status !== 200) return 'skipped';
  if (api) return indexApi({ path, validator, referer }, page, previous, deps);
  if (!page.contentType.toLowerCase().startsWith('text/html')) return 'skipped';

  const doc = extract(page.html, path, deps.queryConfig);

  // The page asks not to be indexed: keep nothing, but stop the pings.
  if (doc.noindex || page.noindex) {
    await deps.putPage(path, '', [], [], previous.chunkCount ?? 0);
    if (previous.chunkCount) deps.stale?.(path);
    return finish(path, { validator, title: doc.title, chunkCount: 0, noindex: true }, deps, 'noindex');
  }

  // Index under the page's canonical path, so /guide, /guide/ and /guide/index.html are one result.
  const target = doc.canonicalPath;
  const targetState = target === path ? previous : (await deps.getPage(target)) ?? {};

  // Compare content, not bytes: a server-rendered page has no ETag and its HTML can differ on
  // every request (a timestamp, a nonce) while what it says stays the same.
  const kind = doc.listing ? 'listing' : 'page';
  const contentHash = createHash('sha256').update(`${INDEX_VERSION}\n${kind}\n${doc.title}\n${doc.markdown}`).digest('hex');
  let chunkCount = targetState.chunkCount ?? 0;
  const changed = targetState.contentHash !== contentHash;
  if (changed) {
    const chunks = chunk(doc.markdown);
    const embeddings = [];
    for (const text of chunks) embeddings.push(await deps.embed(text));
    await deps.putPage(target, doc.title, chunks, embeddings, chunkCount, kind);
    deps.stale?.(targetState.contentHash ? target : null);
    chunkCount = chunks.length;
  }
  const outcome = changed ? 'indexed' : 'unchanged';
  const validators = changed ? [validator] : sameContent(known, validator);
  if (target === path) return finish(path, { validator, validators, title: doc.title, chunkCount, contentHash }, deps, outcome);

  // `path` is another address of `target`: drop what it had of its own, and record both.
  if (previous.chunkCount) {
    await deps.putPage(path, '', [], [], previous.chunkCount);
    deps.stale?.(path);
  }
  await finish(target, { validator: targetState.validator ?? '', title: doc.title, chunkCount, contentHash }, deps);
  return finish(path, { validator, validators, title: doc.title, chunkCount: 0, aliasOf: target }, deps, changed ? 'indexed' : 'alias');
}

/**
 * Indexes the data of a JSON route. It is stored under the route's own path, but its results
 * point at the page that fetched it: that is where a reader, or an agent, finds this content.
 */
async function indexApi({ path, validator, referer }, response, previous, deps) {
  if (!response.contentType.toLowerCase().includes('json')) return 'skipped';
  let data;
  try {
    data = JSON.parse(response.html);
  } catch {
    return 'skipped';
  }
  if (response.noindex) {
    await deps.putPage(path, '', [], [], previous.chunkCount ?? 0);
    if (previous.chunkCount) deps.stale?.(previous.apiFor ?? path);
    return finish(path, { validator, chunkCount: 0, noindex: true }, deps, 'noindex');
  }

  const validReferer = typeof referer === 'string' && referer.startsWith('/') && referer.length <= MAX_PATH_LENGTH;
  const pagePath = previous.apiFor ?? (validReferer ? referer : path);
  const title = (pagePath !== path && (await deps.getPage(pagePath))?.title) || path;
  const markdown = jsonToMarkdown(data);
  const contentHash = createHash('sha256').update(`${INDEX_VERSION}\napi\n${pagePath}\n${title}\n${markdown}`).digest('hex');

  let chunkCount = previous.chunkCount ?? 0;
  const changed = previous.contentHash !== contentHash;
  if (changed) {
    const chunks = chunk(markdown);
    const embeddings = [];
    for (const text of chunks) embeddings.push(await deps.embed(text));
    await deps.putPage(path, title, chunks, embeddings, chunkCount, 'api', pagePath);
    deps.stale?.(previous.contentHash ? pagePath : null);
    chunkCount = chunks.length;
  }
  const validators = changed ? [validator] : sameContent(knownValidators(previous), validator);
  return finish(path, { validator, validators, title, chunkCount, contentHash, apiFor: pagePath }, deps, changed ? 'indexed' : 'unchanged');
}

const MAX_VALIDATORS = 4;

/** Every validator recorded as meaning the content that is indexed now. */
function knownValidators(state) {
  if (state.validators) return state.validators;
  return state.validator === undefined ? [] : [state.validator];
}

/**
 * The page was fetched and its content is what is already indexed, so `validator` is one more
 * name for the same content: another encoding's Content-Length, or a new ETag after a deploy
 * that changed nothing. Keep the most recent few.
 */
function sameContent(known, validator) {
  return [...new Set([...known, validator])].slice(-MAX_VALIDATORS);
}

/** Records the page's state and writes its skip-list entry. */
async function finish(path, state, deps, outcome) {
  const reindexAt = await deps.completePage(path, state);
  await deps.markIndexed(path, reindexAt, state.validators ?? [state.validator ?? '']);
  return outcome;
}
