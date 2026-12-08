// Runs edge/content-response.js with a fake `cloudfront` module.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { test } from 'node:test';
import { pageKey, skipValue } from '../service/lib/keys.mjs';

const source = fs.readFileSync(new URL('../edge/content-response.js', import.meta.url), 'utf8')
  .replace(/^import .*$/gm, '');

function load(store = {}, apiPrefixes = []) {
  const beacons = [];
  const cf = {
    kvs: () => ({ get: async (key) => { if (!(key in store)) throw new Error('KeyNotFound'); return store[key]; } }),
    beacon: (path, options) => { beacons.push({ path, options }); },
  };
  const code = source.replace('const API_PREFIXES = [];', `const API_PREFIXES = ${JSON.stringify(apiPrefixes)};`);
  const handler = new Function('cf', 'crypto', `${code}; return handler;`)(cf, crypto);
  return { handler, beacons };
}

const page = (overrides = {}) => ({
  request: { method: 'GET', uri: '/guides/brewing.html', querystring: {}, headers: {}, cookies: {}, ...overrides.request },
  response: {
    statusCode: 200,
    headers: { 'content-type': { value: 'text/html; charset=utf-8' }, etag: { value: 'W/"abc123"' } },
    ...overrides.response,
  },
});
const future = () => Math.floor(Date.now() / 1000) + 3600;

test('a page that is not in the skip list is pinged and advertises the search route', async () => {
  const { handler, beacons } = load();
  const response = await handler(page());
  assert.match(response.headers.link.value, /\/\.well-known\/search\?q=\{query\}>; rel="search"/);
  assert.equal(beacons.length, 1);
  assert.equal(beacons[0].path, '/agent-search/ingest');
  assert.equal(beacons[0].options.originId, 'agent-search-ingest');
  assert.equal(beacons[0].options.method, 'POST');
  const ping = JSON.parse(beacons[0].options.body);
  assert.equal(ping.path, '/guides/brewing.html');
  assert.equal(ping.validator, 'abc123');
  assert.equal('p:' + ping.page, pageKey('/guides/brewing.html'));
  assert.equal(ping.version, ping.page + '-' + skipValue(0, 'abc123').split('|')[1]);
});

test('an indexed, unchanged page is not pinged; the keys match what the service writes', async () => {
  const store = { [pageKey('/guides/brewing.html')]: skipValue(future(), 'abc123') };
  const { handler, beacons } = load(store);
  const response = await handler(page());
  assert.equal(beacons.length, 0);
  assert.ok(response.headers.link);
});

test('a changed ETag pings even before the re-index time', async () => {
  const store = { [pageKey('/guides/brewing.html')]: skipValue(future(), 'old-version') };
  const { beacons, handler } = load(store);
  await handler(page());
  assert.equal(beacons.length, 1);
});

test('a passed re-index time pings', async () => {
  const store = { [pageKey('/guides/brewing.html')]: skipValue(Math.floor(Date.now() / 1000) - 1, 'abc123') };
  const { beacons, handler } = load(store);
  await handler(page());
  assert.equal(beacons.length, 1);
});

test('a strong and a weak form of the same ETag are one version', async () => {
  const store = { [pageKey('/guides/brewing.html')]: skipValue(future(), 'abc123') };
  const { beacons, handler } = load(store);
  await handler(page({ response: { statusCode: 200, headers: { 'content-type': { value: 'text/html' }, etag: { value: '"abc123"' } } } }));
  assert.equal(beacons.length, 0);
});

const lengthPage = (length, encoding) => page({ response: { statusCode: 200, headers: {
  'content-type': { value: 'text/html' }, 'content-length': { value: String(length) },
  ...(encoding ? { 'content-encoding': { value: encoding } } : {}),
} } });

test('with no ETag or Last-Modified the Content-Length and its encoding are the version', async () => {
  const fresh = load();
  await fresh.handler(lengthPage(2100, 'br'));
  assert.equal(JSON.parse(fresh.beacons[0].options.body).validator, 'len:br:2100');

  const key = pageKey('/guides/brewing.html');
  const both = { [key]: skipValue(future(), ['len:br:2100', 'len:gzip:2300']) };
  for (const [length, encoding, pings] of [[2100, 'br', 0], [2300, 'gzip', 0], [2150, 'br', 1], [9000, undefined, 1]]) {
    const { handler, beacons } = load(both);
    await handler(lengthPage(length, encoding));
    assert.equal(beacons.length, pings, `${encoding ?? 'identity'} ${length}`);
  }
});

test('an ETag wins over a Content-Length', async () => {
  const { handler, beacons } = load();
  await handler(page({ response: { statusCode: 200, headers: { 'content-type': { value: 'text/html' }, etag: { value: '"v9"' }, 'content-length': { value: '10' } } } }));
  assert.equal(JSON.parse(beacons[0].options.body).validator, 'v9');
});

test('non-pages are left alone: no header, no ping', async () => {
  const cases = [
    page({ response: { statusCode: 200, headers: { 'content-type': { value: 'image/png' } } } }),
    page({ response: { statusCode: 304, headers: { 'content-type': { value: 'text/html' } } } }),
    page({ request: { method: 'HEAD' } }),
    
    page({ request: { headers: { 'x-agent-search-indexer': { value: '1' } } } }),
  ];
  for (const event of cases) {
    const { handler, beacons } = load();
    const response = await handler(event);
    assert.equal(beacons.length, 0);
    assert.equal(response.headers.link, undefined);
  }
});

test('an indexed page that now redirects is pinged as moved; an unknown redirect is not', async () => {
  const redirect = () => page({ response: { statusCode: 301, headers: { location: { value: '/journal' } } } });
  const known = load({ [pageKey('/guides/brewing.html')]: skipValue(future(), '') });
  const response = await known.handler(redirect());
  assert.equal(response.statusCode, 301);
  assert.equal(response.headers.link, undefined);
  assert.equal(known.beacons.length, 1);
  const ping = JSON.parse(known.beacons[0].options.body);
  assert.equal(ping.moved, true);
  assert.equal(ping.path, '/guides/brewing.html');
  assert.match(ping.version, /-moved$/);

  const unknown = load();
  await unknown.handler(redirect());
  assert.equal(unknown.beacons.length, 0);
});

const api = (request = {}) => page({
  request: { uri: '/api/status.json', headers: { host: { value: 'site.example' }, referer: { value: 'https://site.example/status?tab=1' } }, ...request },
  response: { statusCode: 200, headers: { 'content-type': { value: 'application/json; charset=utf-8' } } },
});

test('a JSON route under an opted-in prefix is pinged with the page that fetched it', async () => {
  const { handler, beacons } = load({}, ['/api/']);
  const response = await handler(api());
  assert.equal(response.headers.link, undefined, 'the search route is advertised on pages only');
  assert.equal(beacons.length, 1);
  const ping = JSON.parse(beacons[0].options.body);
  assert.equal(ping.api, true);
  assert.equal(ping.path, '/api/status.json');
  assert.equal(ping.referer, '/status');
});

test('a JSON route is left alone without the opt-in, with credentials, or outside the prefix', async () => {
  const cases = [
    [[], api()],
    [['/api/'], api({ headers: { authorization: { value: 'Bearer x' } } })],
    [['/api/'], api({ cookies: { session: { value: 'abc' } } })],
    [['/api/'], api({ uri: '/internal/data.json' })],
  ];
  for (const [prefixes, event] of cases) {
    const { handler, beacons } = load({}, prefixes);
    await handler(event);
    assert.equal(beacons.length, 0);
  }
});

test('a Referer from another site is not taken as the page', async () => {
  const { handler, beacons } = load({}, ['/api/']);
  await handler(api({ headers: { host: { value: 'site.example' }, referer: { value: 'https://elsewhere.example/status' } } }));
  assert.equal(JSON.parse(beacons[0].options.body).referer, '');
});

test('a beacon that throws still returns the response', async () => {
  const { handler } = load();
  const broken = new Function('cf', 'crypto', `${source}; return handler;`)(
    { kvs: () => ({ get: async () => { throw new Error('none'); } }), beacon: () => { throw new TypeError('not supported'); } },
    crypto,
  );
  const response = await broken(page());
  assert.equal(response.statusCode, 200);
  assert.ok(handler);
});

test('the function avoids syntax the CloudFront Functions runtime rejects', () => {
  assert.doesNotMatch(source, /for\s*\([^)]*\sof\s/, 'for...of is rejected at run time');
  assert.doesNotMatch(source, /\(\s*await\s/, 'await inside call arguments is rejected at publish');
  assert.ok(Buffer.byteLength(source) < 10 * 1024, 'CloudFront Functions are limited to 10 KB');
});
