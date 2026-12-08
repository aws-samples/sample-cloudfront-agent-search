import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildApp } from '../service/lib/app.mjs';
import { chunk } from '../service/lib/chunk.mjs';
import { extract } from '../service/lib/extract.mjs';
import { formatResults } from '../service/lib/format.mjs';
import { indexPage } from '../service/lib/indexer.mjs';
import { jsonToMarkdown } from '../service/lib/json.mjs';
import { INDEX_TAG, pageTag } from '../service/lib/keys.mjs';
import { rank } from '../service/lib/rank.mjs';

const HTML = `<html><head><title>Brewing guide | Docs</title><style>x{}</style></head><body>
<nav><a href="/">Home</a></nav><main><h1>Brewing guide</h1><p>Green tea: 80 °C.</p>
<h2>Coffee</h2><p>Pour-over: 93 °C.</p></main><footer>made up</footer><script>track()</script></body></html>`;

test('extract keeps the main content as Markdown and drops navigation, scripts and footer', () => {
  const { title, markdown } = extract(HTML);
  assert.equal(title, 'Brewing guide | Docs');
  assert.match(markdown, /^# Brewing guide/);
  assert.match(markdown, /## Coffee\n\nPour-over: 93 °C\./);
  assert.doesNotMatch(markdown, /Home|made up|track/);
});

test('extract keeps a table as a Markdown table', () => {
  const { markdown } = extract('<main><table><tr><th>Tea</th><th>Temperature</th></tr><tr><td>Green tea</td><td>80 °C</td></tr></table></main>');
  assert.match(markdown, /\| Tea \| Temperature \|\n\| --- \| --- \|\n\| Green tea \| 80 °C \|/);
});

test('chunk cuts at blank lines, respects the limit, and repeats the heading for context', () => {
  const markdown = ['# Title', 'a'.repeat(60), '## Section', 'b'.repeat(60), 'c'.repeat(60)].join('\n\n');
  const chunks = chunk(markdown, 100);
  assert.ok(chunks.length >= 3);
  for (const c of chunks) assert.ok(c.length <= 100, `chunk of ${c.length}`);
  assert.ok(chunks.at(-1).startsWith('## Section'), chunks.at(-1));
  assert.equal(chunk('x'.repeat(250), 100).length, 3);
  assert.deepEqual(chunk(''), []);
});

test('formatResults groups chunks by page, best page first', () => {
  const text = formatResults('green tea', [
    { path: '/b.html', title: 'B', text: 'b1', score: 0.5 },
    { path: '/noise.html', title: 'N', text: 'n1', score: 0.1 },
    { path: '/a.html', title: 'A', text: 'a1', score: 0.9 },
    { path: '/a.html', title: 'A', text: 'a2', score: 0.5 },
  ]);
  assert.match(text, /^# Search results for "green tea"/);
  assert.ok(text.indexOf('## /a.html (score: 0.900)') < text.indexOf('## /b.html (score: 0.500)'));
  assert.doesNotMatch(text, /noise/, 'a match under half the best score is dropped');
  assert.match(text, /a1\n\na2/);
  assert.match(formatResults('nothing', []), /^# No results for "nothing"/);

  const nested = formatResults('q', [{ path: '/a', title: 'A', text: '# Page\n\n## Section\n\nBody #1', score: 0.9 }]);
  assert.deepEqual(nested.split('\n').filter((line) => line.startsWith('## ')), ['## /a (score: 0.900)'], 'only result headings are h2');
  assert.match(nested, /^### Page$/m);
  assert.match(nested, /^#### Section$/m);
  assert.match(nested, /Body #1/);
});

function app(overrides = {}) {
  const instance = buildApp({
    embed: async () => [0.1],
    queryIndex: async () => [{ path: '/a.html', title: 'A', text: 'excerpt', score: 0.8 }],
    ...overrides,
  });
  instance.log.level = 'silent';
  return { instance };
}

test('search answers Markdown that CloudFront may cache', async () => {
  const { instance } = app();
  const response = await instance.inject({ method: 'GET', url: '/.well-known/search?q=green%20tea' });
  assert.equal(response.statusCode, 200);
  assert.match(response.headers['content-type'], /text\/markdown/);
  assert.equal(response.headers['cache-control'], 'public, max-age=60, s-maxage=3600');
  assert.equal(response.headers['x-amz-meta-cache-tag'], `${INDEX_TAG}, ${pageTag('/a.html')}`);
  assert.match(response.body, /## \/a\.html \(score: 0\.800\)/);
});

test('an empty answer is cached for less, and a missing query is not cached', async () => {
  const { instance } = app({ queryIndex: async () => [] });
  const empty = await instance.inject({ method: 'GET', url: '/.well-known/search?q=zzz' });
  assert.equal(empty.headers['cache-control'], 'public, max-age=60, s-maxage=60');
  assert.equal(empty.headers['x-amz-meta-cache-tag'], INDEX_TAG, 'a new page must be able to purge an empty answer');
  const missing = await instance.inject({ method: 'GET', url: '/.well-known/search' });
  assert.equal(missing.statusCode, 400);
  assert.equal(missing.headers['cache-control'], 'no-store');
});

function indexerDeps(overrides = {}) {
  const log = [];
  return {
    log,
    deps: {
      getPage: async () => undefined,
      fetchPage: async () => ({ status: 200, contentType: 'text/html; charset=utf-8', html: HTML }),
      embed: async (text) => [text.length],
      putPage: async (...args) => { log.push(['putPage', ...args]); },
      completePage: async (path, state) => { log.push(['completePage', path, state]); return 999; },
      markIndexed: async (...args) => { log.push(['markIndexed', ...args]); },
      removePage: async (...args) => { log.push(['removePage', ...args]); },
      reserveVariant: async () => true,
      ...overrides,
    },
  };
}

test('a new page is fetched, embedded, written, recorded and put on the skip list', async () => {
  const { deps, log } = indexerDeps();
  assert.equal(await indexPage({ path: '/guides/brewing.html', validator: 'v1' }, deps), 'indexed');
  const [put, complete, mark] = log;
  assert.equal(put[0], 'putPage');
  assert.equal(put[2], 'Brewing guide | Docs');
  assert.equal(put[3].length, put[4].length);
  assert.equal(complete[0], 'completePage');
  assert.equal(complete[1], '/guides/brewing.html');
  assert.equal(complete[2].validator, 'v1');
  assert.equal(complete[2].chunkCount, put[3].length);
  assert.match(complete[2].contentHash, /^[0-9a-f]{64}$/);
  assert.deepEqual(mark, ['markIndexed', '/guides/brewing.html', 999, ['v1']]);
});

test('a page that is due but unchanged keeps its vectors', async () => {
  const { deps, log } = indexerDeps({
    getPage: async () => ({ validator: 'v1', title: 'T', chunkCount: 3 }),
    fetchPage: async () => { throw new Error('must not fetch'); },
  });
  assert.equal(await indexPage({ path: '/a.html', validator: 'v1' }, deps), 'unchanged');
  assert.deepEqual(log.map((entry) => entry[0]), ['completePage', 'markIndexed']);
});

test('a page that is gone is removed, and a non-page is skipped', async () => {
  const gone = indexerDeps({ getPage: async () => ({ chunkCount: 4 }), fetchPage: async () => ({ status: 404, contentType: '', html: '' }) });
  assert.equal(await indexPage({ path: '/a.html', validator: 'v2' }, gone.deps), 'removed');
  assert.deepEqual(gone.log, [['removePage', '/a.html', 4]]);

  const redirect = indexerDeps({ fetchPage: async () => ({ status: 301, contentType: '', html: '' }) });
  assert.equal(await indexPage({ path: '/a.html', validator: '' }, redirect.deps), 'skipped');
  assert.deepEqual(redirect.log, []);
});

test('a ping for a page that is indexed and fresh only rewrites its skip-list entry', async () => {
  const { deps, log } = indexerDeps({
    getPage: async () => ({ validator: 'v1', reindexAt: 2000, chunkCount: 3 }),
    fetchPage: async () => { throw new Error('must not fetch'); },
  });
  assert.equal(await indexPage({ path: '/a.html', validator: 'v1' }, deps, 1000), 'fresh');
  assert.deepEqual(log, [['markIndexed', '/a.html', 2000, ['v1']]]);
});

test('a message that is not a site path is rejected before anything is read or fetched', async () => {
  const { deps, log } = indexerDeps({ getPage: async () => { throw new Error('must not read'); } });
  for (const message of [{}, { path: 'https://elsewhere.example/x' }, { path: '/a', validator: 5 }, undefined]) {
    assert.equal(await indexPage(message, deps), 'rejected');
  }
  assert.deepEqual(log, []);
});

test('there is no ingest route on the web function', async () => {
  const { instance } = app();
  const response = await instance.inject({ method: 'POST', url: '/ingest', payload: { path: '/a.html' } });
  assert.equal(response.statusCode, 404);
});

const page = (main, head = '') => `<html><head><title>T</title>${head}</head><body><main>${main}</main><footer>rendered ${Math.random()}</footer></body></html>`;

test('a page without an ETag whose HTML changed but whose content did not is not embedded again', async () => {
  let state;
  const embedded = [];
  const { deps } = indexerDeps({
    getPage: async () => state,
    fetchPage: async () => ({ status: 200, contentType: 'text/html', html: page('<p>Same words.</p>') }),
    embed: async (text) => { embedded.push(text); return [1]; },
    completePage: async (path, next) => { state = { ...next, reindexAt: 0 }; return 999; },
  });
  assert.equal(await indexPage({ path: '/a', validator: '' }, deps), 'indexed');
  assert.equal(await indexPage({ path: '/a', validator: '' }, deps), 'unchanged');
  assert.equal(embedded.length, 1);
});

test('a page reached at another address is indexed once, under its canonical path', async () => {
  const states = {};
  const { deps, log } = indexerDeps({
    getPage: async (path) => states[path],
    fetchPage: async () => ({ status: 200, contentType: 'text/html', html: page('<p>Guide.</p>', '<link rel="canonical" href="https://example.com/guide">') }),
    completePage: async (path, next) => { states[path] = { ...next, reindexAt: 5000 }; return 5000; },
  });
  assert.equal(await indexPage({ path: '/guide/', validator: '' }, deps, 1000), 'indexed');
  const puts = log.filter((entry) => entry[0] === 'putPage');
  assert.deepEqual(puts.map((entry) => entry[1]), ['/guide'], 'vectors are written for the canonical path only');
  assert.equal(states['/guide/'].aliasOf, '/guide');
  assert.deepEqual(log.filter((entry) => entry[0] === 'markIndexed').map((entry) => entry[1]).sort(), ['/guide', '/guide/']);

  log.length = 0;
  assert.equal(await indexPage({ path: '/guide/index.html', validator: '' }, deps, 1000), 'alias');
  assert.deepEqual(log.filter((entry) => entry[0] === 'putPage'), [], 'a second address embeds nothing');
});

test('a noindex page is not indexed, loses what it had, and stops pinging', async () => {
  const { deps, log } = indexerDeps({
    getPage: async () => ({ chunkCount: 3 }),
    fetchPage: async () => ({ status: 200, contentType: 'text/html', html: page('<p>Internal.</p>', '<meta name="robots" content="noindex, nofollow">') }),
  });
  assert.equal(await indexPage({ path: '/styleguide', validator: '' }, deps), 'noindex');
  assert.deepEqual(log[0], ['putPage', '/styleguide', '', [], [], 3]);
  assert.equal(log[1][2].noindex, true);
  assert.equal(log[2][0], 'markIndexed');

  const header = indexerDeps({ fetchPage: async () => ({ status: 200, contentType: 'text/html', html: page('<p>x</p>'), noindex: true }) });
  assert.equal(await indexPage({ path: '/x', validator: '' }, header.deps), 'noindex');
});

test('extract reads the canonical path and the robots meta', () => {
  assert.equal(extract(page('x', '<link rel="canonical" href="https://example.com/docs/a">'), '/docs/a/').canonicalPath, '/docs/a');
  assert.equal(extract(page('x'), '/docs/a/').canonicalPath, '/docs/a/');
  assert.equal(extract(page('x', '<meta name="robots" content="NOINDEX">')).noindex, true);
  assert.equal(extract(page('x')).noindex, false);
});

test('an indexed page that now redirects is removed, even while its state says fresh', async () => {
  const { deps, log } = indexerDeps({
    getPage: async () => ({ validator: '', reindexAt: 9e9, chunkCount: 2 }),
    fetchPage: async () => ({ status: 301, contentType: '', html: '' }),
  });
  assert.equal(await indexPage({ path: '/blog/old', moved: true }, deps, 1000), 'removed');
  assert.deepEqual(log, [['removePage', '/blog/old', 2]]);
});

test('rank lifts a match that contains the query words, exact codes included', () => {
  const ranked = rank('part number KB-L6', [
    { path: '/shop', title: 'Shop', text: 'All parts and accessories.', score: 0.30 },
    { path: '/shop/lid-seal', title: 'Lid seal', text: 'Part number KB-L6. Fits every K2.', score: 0.25 },
  ]);
  assert.equal(ranked[0].path, '/shop/lid-seal');
  assert.equal(rank('KB-L6', [{ path: '/a', title: '', text: 'KB-L60 is another part', score: 0.2 }])[0].score, 0.2, 'whole words only');
});

test('rank scores a listing page below the page it lists', () => {
  const ranked = rank('green tea', [
    { path: '/journal/tag/green-tea', title: 'Green tea', text: 'Green tea articles', kind: 'listing', score: 0.40 },
    { path: '/journal/why-green-tea', title: 'Why green tea wants 80', text: 'Green tea turns bitter', kind: 'page', score: 0.375 },
  ]);
  assert.equal(ranked[0].path, '/journal/why-green-tea');
});

test('extract tells a listing page from a content page', () => {
  const listing = '<main><h1>Tag</h1>' + '<article><a href="/a">A long article title here</a><p>One line of summary text for it.</p></article>'.repeat(4) + '</main>';
  const article = '<main><h1>Title</h1><p>' + 'Body text sentence. '.repeat(60) + '<a href="/x">one link</a></p></main>';
  assert.equal(extract(listing).listing, true);
  assert.equal(extract(article).listing, false);
});

const STATUS = { updated: '2026-11-30', services: [{ name: 'Pairing relay', region: 'heron-relay-eu-west', state: 'operational' }, { name: 'Firmware', state: 'degraded' }] };

test('jsonToMarkdown keeps keys as labels and separates list items', () => {
  const markdown = jsonToMarkdown(STATUS);
  assert.match(markdown, /^- updated: 2026-11-30/);
  assert.match(markdown, /- region: heron-relay-eu-west/);
  assert.match(markdown, /- state: operational\n\n\s*- name: Firmware/);
  assert.equal(jsonToMarkdown({ partNumber: 'KB-F2', tags: ['a', 'b'] }), '- part number: KB-F2\n- tags: a, b');
});

test('a JSON route is indexed under its own path, with results pointing at the page that fetched it', async () => {
  const states = { '/status': { title: 'Service status | Kettlebird' } };
  const accepts = [];
  const { deps, log } = indexerDeps({
    apiPrefixes: ['/api/'],
    getPage: async (path) => states[path],
    fetchPage: async (path, accept) => { accepts.push(accept); return { status: 200, contentType: 'application/json; charset=utf-8', html: JSON.stringify(STATUS) }; },
  });
  assert.equal(await indexPage({ path: '/api/status.json', api: true, referer: '/status' }, deps), 'indexed');
  assert.deepEqual(accepts, ['application/json']);
  const put = log.find((entry) => entry[0] === 'putPage');
  assert.equal(put[1], '/api/status.json');
  assert.equal(put[2], 'Service status | Kettlebird');
  assert.match(put[3].join('\n'), /heron-relay-eu-west/);
  assert.equal(put[6], 'api');
  assert.equal(put[7], '/status');
  assert.equal(log.find((entry) => entry[0] === 'completePage')[2].apiFor, '/status');
});

test('a JSON route outside the opted-in prefixes is rejected, whatever the message says', async () => {
  const { deps, log } = indexerDeps({ apiPrefixes: ['/api/'], getPage: async () => { throw new Error('must not read'); } });
  assert.equal(await indexPage({ path: '/internal/users.json', api: true }, deps), 'rejected');
  const none = indexerDeps({ getPage: async () => { throw new Error('must not read'); } });
  assert.equal(await indexPage({ path: '/api/status.json', api: true }, none.deps), 'rejected');
  assert.deepEqual(log, []);
});

test('an answer says where API data came from', () => {
  const text = formatResults('status', [{ path: '/status', source: '/api/status.json', kind: 'api', title: 'Status', text: '- state: operational', score: 0.5 }]);
  assert.match(text, /## \/status \(score: 0\.500\)/);
  assert.match(text, /Data this page loads from `\/api\/status\.json`:\n\n- state: operational/);
});

test('a new address with a query string is refused once its path has all its variants', async () => {
  const reserved = [];
  const full = indexerDeps({ reserveVariant: async (base) => { reserved.push(base); return false; }, fetchPage: async () => { throw new Error('must not fetch'); } });
  assert.equal(await indexPage({ path: '/support/answer?id=99999' }, full.deps), 'rejected');
  assert.deepEqual(reserved, ['/support/answer']);

  const known = indexerDeps({ getPage: async () => ({ validator: 'old', reindexAt: 5 }), reserveVariant: async () => { throw new Error('a known page takes no new slot'); } });
  assert.equal(await indexPage({ path: '/support/answer?id=7', validator: 'new' }, known.deps, 1000), 'indexed');
});

test('the indexer reports which cached answers went stale', async () => {
  const run = async (state, response) => {
    const stale = [];
    const { deps } = indexerDeps({ getPage: async () => state, fetchPage: async () => response, stale: (path) => stale.push(path) });
    await indexPage({ path: '/a', validator: '' }, deps, 1000);
    return stale;
  };
  const ok = (main, head = '') => ({ status: 200, contentType: 'text/html', html: page(main, head) });

  assert.deepEqual(await run(undefined, ok('<p>New page.</p>')), [null], 'a new page may belong in any answer');
  assert.deepEqual(await run({ contentHash: 'old', chunkCount: 1, reindexAt: 5 }, ok('<p>Changed.</p>')), ['/a'], 'a changed page purges the answers that quote it');
  assert.deepEqual(await run({ chunkCount: 2, reindexAt: 5 }, { status: 404, contentType: '', html: '' }), ['/a'], 'a removed page too');
  assert.deepEqual(await run({ chunkCount: 2, reindexAt: 5 }, ok('<p>x</p>', '<meta name="robots" content="noindex">')), ['/a']);

  let state;
  const stale = [];
  const { deps } = indexerDeps({
    getPage: async () => state,
    fetchPage: async () => ok('<p>Same words.</p>'),
    completePage: async (path, next) => { state = { ...next, reindexAt: 0 }; return 999; },
    stale: (path) => stale.push(path),
  });
  await indexPage({ path: '/a', validator: '' }, deps);
  await indexPage({ path: '/a', validator: '' }, deps);
  assert.deepEqual(stale, [null], 'an unchanged page purges nothing');
});

test('tags are valid cache tags: visible ASCII, no commas or spaces, at most 256 characters', () => {
  for (const tag of [INDEX_TAG, pageTag('/support/answer?id=7'), pageTag('/journal/ünï, code')]) {
    assert.match(tag, /^[\x21-\x2b\x2d-\x7e]{1,256}$/);
  }
});

test('a page the web ACL refuses the indexer fails loudly instead of being skipped', async () => {
  for (const response of [
    { status: 403, contentType: 'text/html', html: '' },
    { status: 429, contentType: '', html: '' },
    { status: 202, contentType: 'text/html', html: '', wafAction: 'challenge' },
  ]) {
    const { deps, log } = indexerDeps({ fetchPage: async () => response });
    await assert.rejects(indexPage({ path: '/a', validator: '' }, deps), /the indexer was refused \/a/);
    assert.deepEqual(log, []);
  }
});

test('a new Content-Length for unchanged content is remembered beside the others, not treated as a change', async () => {
  let state;
  const embedded = [];
  const marks = [];
  const { deps } = indexerDeps({
    getPage: async () => state,
    fetchPage: async () => ({ status: 200, contentType: 'text/html', html: page('<p>Same words.</p>') }),
    embed: async (text) => { embedded.push(text); return [1]; },
    completePage: async (path, next) => { state = { ...next, reindexAt: 5000 }; return 5000; },
    markIndexed: async (path, reindexAt, validators) => { marks.push(validators); },
  });
  assert.equal(await indexPage({ path: '/shop', validator: 'len:br:2100' }, deps, 1000), 'indexed');
  assert.equal(await indexPage({ path: '/shop', validator: 'len:gzip:2300' }, deps, 1000), 'unchanged');
  assert.equal(await indexPage({ path: '/shop', validator: 'len:br:2100' }, deps, 1000), 'fresh', 'the first encoding is still known');
  assert.equal(embedded.length, 1);
  assert.deepEqual(marks.at(-1), ['len:br:2100', 'len:gzip:2300']);
});

test('a new validator with changed content replaces the old ones', async () => {
  let state = { validators: ['len:br:2100', 'len:gzip:2300'], validator: 'len:gzip:2300', contentHash: 'old', chunkCount: 1, reindexAt: 5000 };
  const { deps } = indexerDeps({
    getPage: async () => state,
    completePage: async (path, next) => { state = { ...next, reindexAt: 5000 }; return 5000; },
  });
  assert.equal(await indexPage({ path: '/shop', validator: 'len:br:2150' }, deps, 1000), 'indexed');
  assert.deepEqual(state.validators, ['len:br:2150']);
});
