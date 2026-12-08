// Which query parameters are part of a page's identity. It is the same setting the site's
// CloudFront cache policy has, because both answer one question: which parameters change the
// response. edge/content-response.js has the same logic for the runtime that cannot import this;
// test/query.test.mjs checks that the two agree.

const MAX_QUERY_LENGTH = 512;

/** config: { behavior: 'none' | 'whitelist' | 'allExcept' | 'all', names: string[] } */
function keeps(name, config) {
  if (config.behavior === 'all') return true;
  if (config.behavior === 'none') return false;
  const listed = config.names.includes(name);
  return config.behavior === 'whitelist' ? listed : !listed;
}

/**
 * The content part of a raw query string: kept parameters, sorted by name, values untouched.
 * '' when nothing is kept; null when what is kept is too long to be a page address.
 */
export function contentQuery(search, config) {
  const pairs = search.replace(/^\?/, '').split('&').filter(Boolean)
    .map((pair) => ({ name: pair.split('=')[0], pair }))
    .filter(({ name }) => keeps(name, config));
  const names = [...new Set(pairs.map(({ name }) => name))].sort();
  const query = names.flatMap((name) => pairs.filter((p) => p.name === name).map((p) => p.pair)).join('&');
  return query.length > MAX_QUERY_LENGTH ? null : query;
}

/** A page address: the path, plus its content query when there is one. */
export function pageAddress(pathname, search, config) {
  const query = contentQuery(search, config);
  if (query === null) return null;
  return query ? `${pathname}?${query}` : pathname;
}

export const basePath = (address) => address.split('?')[0];
