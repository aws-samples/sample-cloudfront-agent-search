import cf from 'cloudfront';
import crypto from 'crypto';

// Viewer-response function on the behaviors that serve pages.
//   1. Adds a Link header that tells agents where the search route is.
//   2. Reads the skip list (KeyValueStore). A page that is indexed, not due for
//      re-indexing and unchanged gets nothing more.
//   3. Otherwise fires one cf.beacon with the page path into a queue (API Gateway in
//      front of SQS FIFO). The function cannot read the response body, so the ping
//      names the page and the indexer fetches it. The queue drops repeats of the
//      same page version, so pings that arrive together index the page once.
//   4. JSON routes under an opted-in prefix are pinged the same way, with the page that
//      fetched them, so content a page renders in the browser is searchable too.
//   5. A page that is in the skip list and now answers with a redirect is pinged too,
//      so the indexer removes it.
// The response is returned whatever happens: the ping is never awaited.

const ORIGIN_ID = 'agent-search-ingest'; // the queue's API, an origin with no cache behavior
const INGEST_PATH = '/agent-search/ingest'; // the API's stage name, then its one resource
const SEARCH_LINK = '</.well-known/search?q={query}>; rel="search"; type="text/markdown"';
const INDEXER_HEADER = 'x-agent-search-indexer'; // set by the indexer's own fetch
const KEY_PREFIX = 'p:';
const KEY_HASH_LENGTH = 32;
const VALIDATOR_HASH_LENGTH = 12;
const MAX_PATH_LENGTH = 1024;
const REDIRECTS = ['301', '302', '307', '308'];
// Path prefixes of JSON routes to index, for content a page renders in the browser.
// The stack fills this in from the construct's `apiPrefixes`; empty means pages only.
const API_PREFIXES = [];
// Which query parameters select content: the same setting as the cache policy's query strings.
// The stack fills this in from the construct's `queryStrings`.
const QUERY = { behavior: 'none', names: [] };
const MAX_QUERY_LENGTH = 512;

function hash(text, length) {
  return crypto.createHash('sha256').update(text).digest('hex').slice(0, length);
}

// What tells one version of a page from the next, best first: the ETag without its weak
// marker and quotes (CloudFront makes an ETag weak when it compresses), else Last-Modified,
// else the Content-Length with its encoding (a length is only comparable within one
// encoding), else nothing (the page is then re-checked on the timer only).
function validatorOf(headers) {
  if (headers.etag) return headers.etag.value.replace(/^W\//, '').replace(/"/g, '');
  if (headers['last-modified']) return headers['last-modified'].value;
  if (headers['content-length']) {
    const encoding = headers['content-encoding'] ? headers['content-encoding'].value : 'identity';
    return 'len:' + encoding + ':' + headers['content-length'].value;
  }
  return '';
}

// A plain page view: the only kind of request that can index or un-index a page.
function isPageView(request) {
  return request.method === 'GET'
    && request.uri.length <= MAX_PATH_LENGTH
    && !request.headers[INDEXER_HEADER];
}

function keepsParameter(name) {
  if (QUERY.behavior === 'all') return true;
  if (QUERY.behavior === 'none') return false;
  const listed = QUERY.names.indexOf(name) !== -1;
  return QUERY.behavior === 'whitelist' ? listed : !listed;
}

// The page's address: its path, plus the query parameters that are part of its identity,
// sorted by name. Every other parameter is dropped, so /a?utm_source=x is a view of /a.
// null when the kept query is too long to be a page address.
function pageAddress(request) {
  const parts = [];
  Object.keys(request.querystring).filter(keepsParameter).sort().forEach(function (name) {
    const parameter = request.querystring[name];
    const values = parameter.multiValue ? parameter.multiValue : [parameter];
    values.forEach(function (entry) { parts.push(entry.value === '' ? name : name + '=' + entry.value); });
  });
  const query = parts.join('&');
  if (query.length > MAX_QUERY_LENGTH) return null;
  return query ? request.uri + '?' + query : request.uri;
}

function isHtml(response) {
  const type = response.headers['content-type'] ? response.headers['content-type'].value : '';
  return type.toLowerCase().indexOf('text/html') === 0;
}

// A JSON route that was opted in, asked for without credentials: what one visitor gets from
// it is what every visitor gets, so it is safe to index.
function isIndexableApi(request, response) {
  const type = response.headers['content-type'] ? response.headers['content-type'].value : '';
  if (type.toLowerCase().indexOf('application/json') !== 0) return false;
  if (request.headers.authorization || Object.keys(request.cookies).length > 0) return false;
  return API_PREFIXES.some(function (prefix) { return request.uri.indexOf(prefix) === 0; });
}

// The page that fetched the data: the path of a same-site Referer, or '' when there is none.
function refererPath(request) {
  const referer = request.headers.referer ? request.headers.referer.value : '';
  const host = request.headers.host ? request.headers.host.value : '';
  const match = referer.match(/^https?:\/\/([^\/]+)(\/[^?#]*)/);
  return match && match[1] === host ? match[2] : '';
}

// Skip-list value: "<re-index time, epoch seconds>|<validator hash>[,<validator hash>...]", or null when the
// page has no entry (a missing key throws).
async function skipEntry(key) {
  try {
    return await cf.kvs().get(key);
  } catch (error) {
    return null;
  }
}

function isCurrent(entry, validatorHash) {
  if (entry === null) return false;
  // The value lists every version known to be the indexed content: one page has several
  // lengths, one per encoding.
  const parts = entry.split('|');
  return Number(parts[0]) * 1000 > Date.now() && parts[1].split(',').indexOf(validatorHash) !== -1;
}

// One fire-and-forget call. page: the queue's message group, so one page is never indexed
// twice at once. version: the deduplication id, so repeats of one page version are dropped.
function ping(message) {
  try {
    cf.beacon(INGEST_PATH, {
      originId: ORIGIN_ID,
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(message),
      logDeliveryErrors: true,
    });
  } catch (error) {
    // An invalid call, or a distribution without network calls: the page is served unindexed.
  }
}

async function handler(event) {
  const request = event.request;
  const response = event.response;
  if (!isPageView(request)) return response;

  const address = pageAddress(request);
  if (address === null) return response;
  const status = String(response.statusCode);
  const page = hash(address, KEY_HASH_LENGTH);

  // A page that is in the index and now redirects has moved: ask for it to be removed.
  // (An error status never reaches a viewer-response function, so a deleted page cannot.)
  if (REDIRECTS.indexOf(status) !== -1) {
    const known = await skipEntry(KEY_PREFIX + page);
    if (known !== null) ping({ path: address, moved: true, page: page, version: page + '-moved' });
    return response;
  }
  if (status !== '200') return response;
  const api = isIndexableApi(request, response);
  if (!api && !isHtml(response)) return response;

  if (!api) {
    const existingLink = response.headers.link ? response.headers.link.value + ', ' : '';
    response.headers.link = { value: existingLink + SEARCH_LINK };
  }

  const validator = validatorOf(response.headers);
  const version = hash(validator, VALIDATOR_HASH_LENGTH);
  const entry = await skipEntry(KEY_PREFIX + page);
  if (!isCurrent(entry, version)) {
    const message = { path: address, validator: validator, page: page, version: page + '-' + version };
    if (api) {
      message.api = true;
      message.referer = refererPath(request);
    }
    ping(message);
  }
  return response;
}
