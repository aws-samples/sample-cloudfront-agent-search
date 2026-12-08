// The edge function and the worker must agree on a page's address, or one pings for a page
// the other files under a different name.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { test } from 'node:test';
import { extract } from '../service/lib/extract.mjs';
import { pageAddress } from '../service/lib/query.mjs';

const source = fs.readFileSync(new URL('../edge/content-response.js', import.meta.url), 'utf8').replace(/^import .*$/gm, '');

/** The address the edge function pings for a 200 HTML response to `url`, or null when it does not ping. */
async function edgeAddress(url, config) {
  const [uri, search = ''] = url.split('?');
  const querystring = {};
  for (const pair of search.split('&').filter(Boolean)) {
    const [name, ...rest] = pair.split('=');
    const entry = { value: rest.join('=') };
    if (!querystring[name]) querystring[name] = { ...entry };
    else querystring[name].multiValue = [...(querystring[name].multiValue ?? [{ value: querystring[name].value }]), entry];
  }
  const beacons = [];
  const cf = { kvs: () => ({ get: async () => { throw new Error('KeyNotFound'); } }), beacon: (path, options) => beacons.push(JSON.parse(options.body)) };
  const code = source.replace("const QUERY = { behavior: 'none', names: [] };", `const QUERY = ${JSON.stringify(config)};`);
  const handler = new Function('cf', 'crypto', `${code}; return handler;`)(cf, crypto);
  await handler({
    request: { method: 'GET', uri, querystring, headers: {}, cookies: {} },
    response: { statusCode: 200, headers: { 'content-type': { value: 'text/html' } } },
  });
  return beacons.length ? beacons[0].path : null;
}

const allow = { behavior: 'whitelist', names: ['id', 'sort'] };
const cases = [
  ['/a', { behavior: 'none', names: [] }, '/a'],
  ['/a?utm_source=x&id=7', { behavior: 'none', names: [] }, '/a'],
  ['/a?utm_source=x&id=7', allow, '/a?id=7'],
  ['/a?sort=old&id=7', allow, '/a?id=7&sort=old'],
  ['/a?id=7&sort=old', allow, '/a?id=7&sort=old'],
  ['/a?utm_source=x', allow, '/a'],
  ['/a?id=7&id=8', allow, '/a?id=7&id=8'],
  ['/a?id', allow, '/a?id'],
  ['/a?id=7&ref=nav', { behavior: 'allExcept', names: ['ref'] }, '/a?id=7'],
  ['/a?b=2&a=1', { behavior: 'all', names: [] }, '/a?a=1&b=2'],
];

for (const [url, config, expected] of cases) {
  test(`${url} with ${config.behavior}(${config.names}) is the page ${expected}`, async () => {
    const [pathname, search = ''] = url.split('?');
    assert.equal(pageAddress(pathname, search, config), expected);
    assert.equal(await edgeAddress(url, config), expected);
  });
}

test('a kept query string that is too long is not a page', async () => {
  const url = `/a?id=${'x'.repeat(600)}`;
  assert.equal(pageAddress('/a', url.split('?')[1], allow), null);
  assert.equal(await edgeAddress(url, allow), null);
});

test('a canonical link keeps the parameters that select content and drops the rest', () => {
  const html = (href) => `<html><head><link rel="canonical" href="${href}"></head><body><main>x</main></body></html>`;
  assert.equal(extract(html('https://example.com/support/answer?id=7&utm_source=x'), '/p', allow).canonicalPath, '/support/answer?id=7');
  assert.equal(extract(html('https://example.com/journal'), '/journal?sort=oldest', allow).canonicalPath, '/journal');
  assert.equal(extract(html('https://example.com/a?id=7')).canonicalPath, '/a', 'with no setting a page is its path');
});
